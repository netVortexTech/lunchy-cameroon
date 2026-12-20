-- =============================================================================
-- Lunchi Cameroon — complete schema for a NEW Supabase project.
--
-- One file instead of the 16 incremental migrations of the original project, with
-- the gaps closed (see "Security notes" in README.md). Safe to run once on an empty
-- project: `supabase db push`, or paste into the SQL editor.
--
-- After it has run:
--   1. Sign up once in the app (/login → Sign up) with the owner's email.
--   2. In the SQL editor:  select public.bootstrap_admin('owner@example.com');
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Cameroon is on West Africa Time (UTC+1, no daylight saving). Every "today" in the
-- database is computed here, never in UTC. Keep in sync with APP_TIMEZONE in the app.
create or replace function public.app_timezone()
returns text language sql immutable
as $$ select 'Africa/Douala'::text $$;

create or replace function public.app_today()
returns date language sql stable
as $$ select (now() at time zone public.app_timezone())::date $$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('admin');

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now(),
  constraint employees_name_length check (char_length(name) between 2 and 100)
);
-- "Amina" and "amina" are the same person.
create unique index employees_name_lower_key on public.employees (lower(name));

create table public.app_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value text not null,
  updated_at timestamptz not null default now()
);

create table public.lunch_requests (
  id uuid primary key default gen_random_uuid(),
  employee_name text not null,
  shift text not null check (shift in ('morning', 'afternoon', 'night')),
  lunch_time text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  date date not null default public.app_today(),
  created_at timestamptz not null default now()
);
create index lunch_requests_date_shift_idx on public.lunch_requests (date, shift);
-- Hard guarantee (not just a trigger) that nobody holds two live requests in one shift,
-- even when two requests arrive at the same instant.
create unique index one_active_request_per_shift
  on public.lunch_requests (employee_name, shift, date)
  where status in ('pending', 'approved');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

-- Owner accounts that can never be revoked or deleted from the app.
create table public.super_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.employees enable row level security;
alter table public.app_settings enable row level security;
alter table public.lunch_requests enable row level security;
alter table public.user_roles enable row level security;
alter table public.super_admins enable row level security;  -- no policies: service role only

-- ---------------------------------------------------------------------------
-- Role helpers
-- ---------------------------------------------------------------------------

-- SECURITY DEFINER so RLS policies can use it without recursing into user_roles.
-- A caller can only ask about their own account, so it cannot be used to probe
-- which other users are supervisors.
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql stable security definer set search_path = public
as $$
  select _user_id is not null
    and (_user_id = auth.uid() or coalesce(auth.role(), '') = 'service_role')
    and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_super_admin(_user_id uuid)
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.super_admins where user_id = _user_id) $$;

-- True for supervisors, the service role and direct SQL (dashboard / migrations).
create or replace function public.is_privileged()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce(public.has_role(auth.uid(), 'admin'), false)
      or coalesce(auth.role(), '') = 'service_role'
      or session_user in ('postgres', 'supabase_admin')
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

-- employees: everyone reads the name list; only supervisors change it.
create policy "Anyone can read employees" on public.employees
  for select using (true);
create policy "Admins can insert employees" on public.employees
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update employees" on public.employees
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete employees" on public.employees
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- app_settings: the Google Sheet link is supervisors-only; the rest is public.
create policy "Public can read non-sensitive settings" on public.app_settings
  for select using (key <> 'spreadsheet_id');
create policy "Admins can read all settings" on public.app_settings
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can insert settings" on public.app_settings
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update settings" on public.app_settings
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- lunch_requests: employees book without an account; triggers below validate every insert.
create policy "Anyone can read requests" on public.lunch_requests
  for select using (true);
create policy "Anyone can create requests" on public.lunch_requests
  for insert with check (true);
create policy "Admins can update requests" on public.lunch_requests
  for update to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete requests" on public.lunch_requests
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- user_roles: supervisors only.
create policy "Admins can read all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can insert roles" on public.user_roles
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete roles" on public.user_roles
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- ---------------------------------------------------------------------------
-- employees triggers
-- ---------------------------------------------------------------------------

create or replace function public.normalize_employee_name()
returns trigger language plpgsql set search_path = public
as $$
begin
  new.name := regexp_replace(btrim(new.name), '\s+', ' ', 'g');
  return new;
end;
$$;

create trigger normalize_employee_name_trg
  before insert or update of name on public.employees
  for each row execute function public.normalize_employee_name();

-- Renaming an employee carries over to their current requests, so a booking is never
-- orphaned under the old spelling (and the old name cannot be used to book twice).
create or replace function public.cascade_employee_rename()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if new.name is distinct from old.name then
    update public.lunch_requests
       set employee_name = new.name
     where employee_name = old.name
       and date >= public.app_today() - 1;
  end if;
  return new;
end;
$$;

create trigger cascade_employee_rename_trg
  after update of name on public.employees
  for each row execute function public.cascade_employee_rename();

-- ---------------------------------------------------------------------------
-- app_settings validation
-- ---------------------------------------------------------------------------

create or replace function public.validate_app_setting()
returns trigger language plpgsql set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.key is distinct from old.key then
    raise exception 'Setting keys cannot be renamed';
  end if;

  if new.key = 'active_shift' then
    if new.value not in ('morning', 'afternoon', 'night') then
      raise exception 'Invalid shift: %', new.value;
    end if;
  elsif new.key = 'slots_visible' then
    if new.value not in ('true', 'false') then
      raise exception 'slots_visible must be true or false';
    end if;
  elsif new.key in ('max_per_slot_night', 'max_per_slot_morning', 'max_per_slot_afternoon') then
    if new.value !~ '^\d{1,2}$' then
      raise exception 'Slot capacity must be between 1 and 10';
    end if;
    if new.value::int not between 1 and 10 then
      raise exception 'Slot capacity must be between 1 and 10';
    end if;
  elsif new.key = 'sheet_language' then
    if new.value not in ('fr', 'en') then
      raise exception 'sheet_language must be fr or en';
    end if;
  elsif new.key = 'spreadsheet_id' then
    new.value := btrim(new.value);
    if char_length(new.value) > 300 then
      raise exception 'Spreadsheet link is too long';
    end if;
  else
    raise exception 'Unknown setting: %', new.key;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger validate_app_setting_trg
  before insert or update on public.app_settings
  for each row execute function public.validate_app_setting();

-- ---------------------------------------------------------------------------
-- lunch_requests validation
-- ---------------------------------------------------------------------------

create or replace function public.slot_capacity(_shift text)
returns integer language sql stable security definer set search_path = public
as $$
  select least(10, greatest(1, coalesce(
    (select nullif(value, '')::int from public.app_settings where key = 'max_per_slot_' || _shift),
    3)))
$$;

-- Every rule for a new booking lives here, in one place and one order:
--   pending-only for the public → booking open → right shift and date → real slot →
--   known employee → drop old rejected rows → no duplicate → capacity.
-- The messages are matched by the app (src/lib/errors.ts) to show a translated toast.
create or replace function public.validate_lunch_request()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  privileged boolean := public.is_privileged();
  parts text[];
  start_min integer;
  end_min integer;
  shift_start integer;
  cap integer;
  taken integer;
begin
  new.employee_name := regexp_replace(btrim(coalesce(new.employee_name, '')), '\s+', ' ', 'g');
  new.created_at := now();

  if not privileged then
    -- The public can only ever create a *pending* request. Without this, anyone could
    -- insert status = 'approved' straight through the API and skip the supervisor.
    new.status := 'pending';

    if not exists (select 1 from public.app_settings where key = 'slots_visible' and value = 'true') then
      raise exception 'Booking is closed';
    end if;
    if not exists (select 1 from public.app_settings where key = 'active_shift' and value = new.shift) then
      raise exception 'This shift is not open for booking';
    end if;
  end if;

  -- Only today's shifts and tonight's night shift exist; nobody can park requests on other dates.
  if new.date is null or new.date not between public.app_today() and public.app_today() + 1 then
    raise exception 'Invalid booking date';
  end if;

  -- A slot is exactly "HH:MM – HH:MM", 30 minutes, on the half hour, and inside the
  -- shift's lunch window (the first and last hour of each 8-hour shift are excluded).
  parts := regexp_match(new.lunch_time, '^(\d{2}):(\d{2}) – (\d{2}):(\d{2})$');
  if parts is null then
    raise exception 'Invalid time slot';
  end if;
  start_min := parts[1]::int * 60 + parts[2]::int;
  end_min := parts[3]::int * 60 + parts[4]::int;
  shift_start := case new.shift when 'night' then 0 when 'morning' then 8 else 16 end;
  if parts[2] not in ('00', '30')
     or end_min <> start_min + 30
     or start_min < (shift_start + 1) * 60
     or end_min > (shift_start + 7) * 60 then
    raise exception 'Invalid time slot';
  end if;

  if not exists (select 1 from public.employees where name = new.employee_name) then
    raise exception 'Invalid employee name: %', new.employee_name;
  end if;

  -- One request at a time per slot: without the lock, two people booking the last place
  -- in the same millisecond would both pass the count below.
  perform pg_advisory_xact_lock(hashtextextended(new.shift || '|' || new.date::text || '|' || new.lunch_time, 0));

  -- A rejected employee may book again; their old rejected rows are cleared first.
  delete from public.lunch_requests
   where employee_name = new.employee_name
     and shift = new.shift
     and date = new.date
     and status = 'rejected';

  if new.status in ('pending', 'approved') then
    if exists (
      select 1 from public.lunch_requests
       where employee_name = new.employee_name
         and shift = new.shift
         and date = new.date
         and status in ('pending', 'approved')
    ) then
      raise exception 'Employee % already has a request for this shift', new.employee_name;
    end if;

    cap := public.slot_capacity(new.shift);
    select count(*) into taken
      from public.lunch_requests
     where lunch_time = new.lunch_time
       and shift = new.shift
       and date = new.date
       and status in ('pending', 'approved');
    if taken >= cap then
      raise exception 'This time slot is full (maximum % people allowed)', cap;
    end if;
  end if;

  return new;
end;
$$;

create trigger validate_lunch_request_trg
  before insert on public.lunch_requests
  for each row execute function public.validate_lunch_request();

-- Supervisors change the status (and a rename may change the name); a request can never be
-- moved to another slot, shift or date, and un-rejecting respects capacity.
create or replace function public.guard_lunch_request_update()
returns trigger language plpgsql security definer set search_path = public
as $$
declare
  cap integer;
  taken integer;
begin
  if new.shift is distinct from old.shift
     or new.date is distinct from old.date
     or new.lunch_time is distinct from old.lunch_time then
    raise exception 'A request cannot be moved. Remove it and book again.';
  end if;
  new.created_at := old.created_at;

  if old.status = 'rejected' and new.status in ('pending', 'approved') then
    perform pg_advisory_xact_lock(hashtextextended(new.shift || '|' || new.date::text || '|' || new.lunch_time, 0));
    cap := public.slot_capacity(new.shift);
    select count(*) into taken
      from public.lunch_requests
     where lunch_time = new.lunch_time
       and shift = new.shift
       and date = new.date
       and status in ('pending', 'approved')
       and id <> new.id;
    if taken >= cap then
      raise exception 'This time slot is full (maximum % people allowed)', cap;
    end if;
  end if;
  return new;
end;
$$;

create trigger guard_lunch_request_update_trg
  before update on public.lunch_requests
  for each row execute function public.guard_lunch_request_update();

-- ---------------------------------------------------------------------------
-- Supervisor accounts
-- ---------------------------------------------------------------------------

-- Approving a supervisor also confirms their email, so they can sign in straight away.
create or replace function public.confirm_user_on_admin_grant()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  update auth.users
     set email_confirmed_at = coalesce(email_confirmed_at, now()), updated_at = now()
   where id = new.user_id and email_confirmed_at is null;
  return new;
end;
$$;

create trigger confirm_user_on_admin_grant_trg
  after insert on public.user_roles
  for each row execute function public.confirm_user_on_admin_grant();

-- Protected owners cannot be revoked, and the dashboard can never be left with no supervisor.
create or replace function public.guard_user_role_delete()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if public.is_super_admin(old.user_id) then
    raise exception 'This account cannot be modified';
  end if;
  if old.role = 'admin' and not exists (
    select 1 from public.user_roles where role = 'admin' and user_id <> old.user_id
  ) then
    raise exception 'Cannot remove the last supervisor';
  end if;
  return old;
end;
$$;

create trigger guard_user_role_delete_trg
  before delete on public.user_roles
  for each row execute function public.guard_user_role_delete();

-- Accounts for the Team section. Returns nothing unless the caller is a supervisor.
create or replace function public.get_all_users()
returns table (id uuid, email text, created_at timestamptz, is_admin boolean, is_protected boolean)
language sql stable security definer set search_path = public
as $$
  select au.id,
         au.email::text,
         au.created_at,
         exists (select 1 from public.user_roles r where r.user_id = au.id and r.role = 'admin'),
         public.is_super_admin(au.id)
    from auth.users au
   where public.has_role(auth.uid(), 'admin')
   order by au.created_at
$$;

create or replace function public.delete_user(_user_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only admins can delete users';
  end if;
  if _user_id = auth.uid() then
    raise exception 'You cannot delete your own account';
  end if;
  if public.is_super_admin(_user_id) then
    raise exception 'This account cannot be deleted';
  end if;
  delete from public.user_roles where user_id = _user_id;
  delete from auth.users where id = _user_id;
end;
$$;

-- First supervisor. Callable only from the SQL editor / service role — never from the app,
-- so nobody can promote themselves on a freshly deployed site.
create or replace function public.bootstrap_admin(_email text, _protected boolean default true)
returns text language plpgsql security definer set search_path = public
as $$
declare
  uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(btrim(_email));
  if uid is null then
    raise exception 'No account with email %. Sign up in the app first (/login → Sign up).', _email;
  end if;
  insert into public.user_roles (user_id, role, granted_by) values (uid, 'admin', null)
    on conflict (user_id, role) do nothing;
  if _protected then
    insert into public.super_admins (user_id) values (uid) on conflict do nothing;
  end if;
  return format('%s is now a supervisor%s', _email, case when _protected then ' (protected owner)' else '' end);
end;
$$;

-- Housekeeping: requests older than 60 days. Schedule with pg_cron if you want it automatic:
--   select cron.schedule('purge-lunch-requests', '0 3 * * *', 'select public.purge_old_lunch_requests()');
create or replace function public.purge_old_lunch_requests(_keep_days integer default 60)
returns integer language plpgsql security definer set search_path = public
as $$
declare
  removed integer;
begin
  if not public.is_privileged() then
    raise exception 'Only admins can purge requests';
  end if;
  delete from public.lunch_requests where date < public.app_today() - greatest(_keep_days, 2);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges: nothing is callable by the public unless listed here.
-- ---------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.app_timezone() to anon, authenticated;
grant execute on function public.app_today() to anon, authenticated;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
grant execute on function public.get_all_users() to authenticated;
grant execute on function public.delete_user(uuid) to authenticated;
grant execute on function public.purge_old_lunch_requests(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime. user_roles is deliberately NOT published.
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.lunch_requests;
alter publication supabase_realtime add table public.app_settings;
alter publication supabase_realtime add table public.employees;

-- ---------------------------------------------------------------------------
-- Default settings. Booking starts closed until a supervisor opens it.
-- ---------------------------------------------------------------------------

insert into public.app_settings (key, value) values
  ('active_shift', 'morning'),
  ('slots_visible', 'false'),
  ('max_per_slot_night', '3'),
  ('max_per_slot_morning', '3'),
  ('max_per_slot_afternoon', '3'),
  ('sheet_language', 'fr')
on conflict (key) do nothing;
