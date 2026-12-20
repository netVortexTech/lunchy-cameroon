# Project rules for Claude

## Commits and authorship

- Every commit is authored and committed as the repository owner, never as Claude:
  `bryan kachocho <138980688+Drbrilliant360@users.noreply.github.com>`.
  Before the first commit of a session run:
  `git config user.name "bryan kachocho"` and
  `git config user.email "138980688+Drbrilliant360@users.noreply.github.com"`.
- Do not add `Co-Authored-By: Claude`, `Claude-Session:` or "Generated with Claude Code"
  lines to commit messages or pull request descriptions.

## Project

- Bilingual (French/English) lunch break scheduler for Cameroon. See README.md.
- Every user-facing string goes in both `src/i18n/en.ts` and `src/i18n/fr.ts`.
- Dates are computed in `Africa/Douala` (`src/config.ts`, `app_timezone()` in SQL, the Edge Function).
- Database changes go in a new timestamped file under `supabase/migrations/`.
- Before committing: `npm run typecheck && npm run test && npm run build`.
