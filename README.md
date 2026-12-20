# Lunchi Cameroon — Lunch Break Scheduler / Planning des pauses déjeuner

A bilingual (**French / English**) web app for scheduling staff lunch breaks across three shifts, set up for **Cameroon** (time zone `Africa/Douala`). Employees pick their name and a 30‑minute slot; supervisors approve, manage capacity and staff; every approved break is synced to a formatted Google Sheet.

> 🇫🇷 **En bref :** application bilingue de planification des pauses déjeuner. Les employés choisissent leur nom et un créneau de 30 minutes ; les superviseurs approuvent, gèrent la capacité et l'équipe ; chaque pause approuvée est synchronisée vers Google Sheets. La langue (FR/EN) se change avec le bouton en haut de chaque écran et reste mémorisée sur l'appareil.

- **Frontend:** React 18 + TypeScript + Vite + Tailwind + shadcn/ui → hosted on **Netlify**
- **Backend:** **Supabase** — Postgres (RLS + triggers), Auth, Realtime, one Edge Function (`sync-to-sheets`)
- No custom server. The browser talks to Supabase with the public key; the database enforces every rule.

---

## 1. Quick start (local)

```bash
npm install
cp .env.example .env      # then fill in the two Supabase values
npm run dev               # http://localhost:8080
```

| Script | What it does |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the build locally |
| `npm run test` | Vitest (shift/date logic, translations, error mapping, password rules) |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint |

Without the two environment variables the app shows a setup screen instead of a blank page.

---

## 2. Backend setup (Supabase)

Create a **new** Supabase project for Cameroon, then:

### 2.1 Database

```bash
npm i -g supabase            # or: brew install supabase/tap/supabase
supabase login
supabase link --project-ref <your-project-ref>
supabase db push             # runs supabase/migrations/*.sql
```

(Or paste `supabase/migrations/20261220000000_lunchi_cameroon_schema.sql` into the SQL editor.)

### 2.2 First supervisor

Nobody can promote themselves from the app. To create the owner account:

1. Open the app → **Supervisor** → **Sign up** with the owner's email and password.
2. In the Supabase SQL editor run:

```sql
select public.bootstrap_admin('owner@example.com');
```

That account is now a supervisor and a *protected owner* (cannot be revoked or deleted from the app). Every later supervisor signs up and is approved in **Team → Manage Supervisors**.

### 2.3 Auth settings

Supabase dashboard → Authentication → URL Configuration: set **Site URL** to your Netlify URL and add `https://<your-site>/login` to **Redirect URLs**.

### 2.4 Google Sheets sync (Edge Function)

1. In Google Cloud, create a **service account**, enable the **Google Sheets API**, and download its JSON key.
2. Share your spreadsheet with the service account's email as **Editor**.
3. Deploy:

```bash
supabase secrets set GOOGLE_SERVICE_ACCOUNT_KEY="$(cat service-account.json)"
supabase functions deploy sync-to-sheets
```

4. In the app: **Settings → Google Sheets Sync** → paste the sheet link → **Save**. Choose the **sheet language** (French tabs like `21 décembre` / `Équipe du matin`, or English `December 21` / `Morning Shift`).

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided to Edge Functions automatically.

### 2.5 Optional: sample data and housekeeping

- `supabase/seed.sql` adds 15 fictional employees for local development (`supabase db reset`).
- To delete requests older than 60 days automatically, enable `pg_cron` and run:
  `select cron.schedule('purge-lunch-requests', '0 3 * * *', 'select public.purge_old_lunch_requests()');`

---

## 3. Frontend deployment (Netlify)

1. Netlify → **Add new site → Import from Git** → pick this repository.
2. Build settings are read from `netlify.toml` (`npm run build`, publish `dist`, Node 20).
3. **Site configuration → Environment variables**, add:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | the project's anon / publishable key |

4. Deploy. `netlify.toml` also sets the SPA fallback (so `/login` and `/admin` work on refresh), security headers and long-term caching for hashed assets.

The variables are baked in at build time: after changing them, trigger a new deploy.

---

## 4. How it works

| Route | Who | Purpose |
|---|---|---|
| `/` | Everyone (no login) | Pick your name, choose a slot, submit, see today's schedule |
| `/login` | Supervisors | Sign in, or sign up (needs approval) |
| `/admin#requests` · `#schedule` · `#settings` · `#team` | Supervisors | Approve, review, configure, manage people |

| Shift | Hours | Lunch window | Slots |
|---|---|---|---|
| Night / Nuit | 00:00–08:00 | 01:00–07:00 | 12 × 30 min |
| Morning / Matin | 08:00–16:00 | 09:00–15:00 | 12 × 30 min |
| Afternoon / Après‑midi | 16:00–24:00 | 17:00–23:00 | 12 × 30 min |

Night-shift bookings made after 08:00 are filed on the next day's date. All dates are computed in **Africa/Douala** in the browser, the database and the Edge Function — not in the device's zone or UTC.

### Languages

- Strings live in `src/i18n/en.ts` and `src/i18n/fr.ts`. TypeScript refuses to build if French is missing a key, and a test checks that both use the same placeholders.
- Default language: the saved choice → the browser language → French.
- Plurals follow each language's rule (`0 employé` / `0 employees`).
- Database error messages are mapped to translated messages in `src/lib/errors.ts`.
- The supervisor training tour is written in both languages.

### Project layout

```text
src/
  i18n/            en.ts, fr.ts, LanguageContext, tests
  config.ts        brand name, logo, time zone
  context/         AppContext (data + realtime), AuthContext (session, role, presence)
  pages/           EmployeePage, LoginPage, AdminPage, NotFound
  components/      SlotGrid, ScheduleView, PendingRequests, managers, LanguageSwitcher, ui/ (shadcn)
  lib/             shifts (slots + Douala dates), errors, excel, password-change
supabase/
  migrations/      one consolidated schema: tables, RLS, triggers, functions
  functions/sync-to-sheets/   Edge Function → Google Sheets
  seed.sql         optional sample employees
netlify.toml       build, SPA redirect, headers
```

To re-brand, edit `src/config.ts`, replace the logo in `public/`, and change the colour variables in `src/index.css`.

---

## 5. What changed compared with the original project

**New**

- Full French/English interface with a FR | EN switch on every screen; French sheet tabs and headings as an option.
- Cameroon time zone everywhere (the original used the device clock in the browser and UTC in the Edge Function, which put night-shift sheets on the wrong day around midnight).
- One clean migration for a fresh project, a first-supervisor bootstrap, `.env.example`, a complete `netlify.toml`.

**Gaps closed (security)**

| Gap in the original | Now |
|---|---|
| Anyone could insert a request with `status = 'approved'` through the API and skip the supervisor | Public inserts are always stored as `pending` |
| Booking could be done through the API while slots were hidden, for any shift, any date, any made-up time | The database checks booking is open, the shift is the active one, the date is today/tomorrow, and the slot is a real slot of that shift |
| Two people could take the last place at the same instant | Per-slot lock plus a unique index (one live request per employee per shift) |
| Renaming an employee left their booking under the old name | Rename carries over to current requests |
| Settings accepted any key/value | Only known keys with valid values |
| A supervisor could be left with no admins, or delete themselves | Last supervisor and protected owners cannot be removed; no self-delete |
| `has_role` let any signed-in user check whether someone else is an admin | Only answers about the caller |
| A name starting with `=` could be run as a formula when appended to the sheet | Names are written as plain text |
| `.env` with project keys committed | Not committed; `.env` is git-ignored |

**Gaps closed (behaviour)**

- **Copy Link** copies the sheet saved in Settings (it was a fixed link).
- **Regenerate Sheet** rebuilds from the database instead of appending duplicate rows and a placeholder row.
- **Reset** and removing the last person now clear the sheet too.
- Supervisor list refreshes on focus, every minute, and when someone comes online (it never updated before).
- Screens refresh when a phone comes back from the background or the connection returns, and roll over at midnight / 08:00 without a reload.
- Failed setting changes roll back on screen; the chosen slot resets when the supervisor switches shift.
- Excel library loads only when importing/exporting (smaller first load); French headers (`Nom`, `Employé`) are recognised on import.
- Removed unused scaffolding: Lovable tagger and preview auth storage, Drizzle, React Query, Vercel config, template leftovers.

**Known limits (by design)**

- Employees do not log in, so anyone who can open the page can book under any listed name. Supervisors approve every request, which is the control. Requiring employee PINs or logins would close this fully.
- The interface language is per device; the sheet language is one setting for the whole team.
- A new supervisor's email is confirmed when they are approved, not by email link.

---

## 6. Design

Charcoal `#26292E` and lime `#99E401` with white; lime-coloured text on light backgrounds uses ink lime `#497A00` for contrast. Fonts: Inter (body) and Space Grotesk (headings). Tokens are CSS variables in `src/index.css`, mapped to Tailwind in `tailwind.config.ts`.
