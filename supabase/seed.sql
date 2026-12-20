-- Optional sample employees for local development (`supabase db reset` loads this file).
-- Fictional names. In production, add the real team in Team → Manage Employees or import an Excel file.
insert into public.employees (name) values
  ('Achille Mbarga'), ('Brenda Ngono'), ('Cédric Fotso'), ('Diane Tchoumi'),
  ('Emmanuel Ndongo'), ('Fadimatou Oumarou'), ('Gaëlle Kamga'), ('Hervé Essomba'),
  ('Ines Biloa'), ('Joël Tabi'), ('Kelly Enow'), ('Landry Nkeng'),
  ('Mireille Abega'), ('Nadège Mballa'), ('Olivier Atangana')
on conflict do nothing;
