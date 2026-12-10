# AGENTS.md — Commenluencers (build-day)

Read this first if you are an AI agent (ChatGPT, Codex, Claude, anything else) picking this project up. It is the shared source of truth for state, facts and gotchas. Then read `PREFERENCES.md` (how Adam works) and `PRD.md` / `BATCHES.md` (what and in what order).

Last updated: 2026-12-10 · by: Claude · after: B3 server side + design plan

## What this is

**Commenluencers**: "The comment section is the main stage." A web app where people post creations, comment on each other's, react 🔥 (score) and 😂 (funniest), and compete to be the top commenluencer overall and per arena (platform tags like YouTube, niche tags like #supabase). Built in one day for a Supabase Builder Day hackathon, with a live room for everyone at the event. Solo builder: Adam. Personal project.

## Status (see `BATCHES.md` for evidence)

| Batch | State |
|---|---|
| B0 infra (repo, Supabase, Vercel) | done |
| B1 database, RLS, storage, seeds | done, 33 role checks passed |
| B3 auth: `signup` Edge Function | server side done and tested; sign-up/sign-in screens not built |
| B2 design system + public shell (look, logo easter egg, "say hi") | **next**, blocked on 3 inputs from Adam (below) |
| B4 creations · B5 comments/reactions · B6 scoring + Wall · B7 live room · B8 polish | planned |

**Waiting on Adam (D6):** (1) email address for the "say hi" link, (2) confirm Instagram handle is exactly `cognoscene`, (3) a Supabase logo file (otherwise use a plain text wordmark). Do not use any email you happen to know about; ask.
**Waiting on Adam:** reaction to the design direction (`design/spotlight-wall-sketch.html`).

## Where things live

| Thing | Where |
|---|---|
| Source | GitHub `adamahuh/build-day` (private), branch `main` |
| Supabase | project `build-day`, ref `pjuypnsqgpgalbzvhqdm`, region ap-southeast-1, URL `https://pjuypnsqgpgalbzvhqdm.supabase.co` |
| Public (publishable) client key | `sb_publishable_JPwzVCuAkoxU6W7GNSQ2nw_rTQBhbHG` (designed to be in browser code; safe to commit) |
| Vercel | team `adamahuh` (`team_rT1Xt7V6NJhDP0iR2AYCnF2N`), project `build-day` (`prj_mjvU5P1uMwBdAUReAIC8xTK7PzL9`) |
| Live URL | `https://build-day-adamahuh.vercel.app` (currently the grey placeholder, to be replaced in B2) |
| DB migrations | `supabase/migrations/` (001 schema + RLS + seeds, 002 signup log) |
| Edge Function | `supabase/functions/signup/index.ts` (deployed as `signup`, `verify_jwt` off) |
| Design sketch | `design/spotlight-wall-sketch.html` (proposal, sample data) |

## Stack and architecture

Plain static site, no build step: `index.html`, `css/`, `js/` (hash router), `supabase-js` loaded in the browser. Row-level security protects data; scoring runs in SQL (views/RPCs, B6); Realtime for the live room (B7). Full file plan: `PRD.md` section 8b.

## Data model (public schema, RLS on every table)

`profiles` · `arenas` (kind: platform | niche; 12 seeded) · `events` (seed `build-day`) · `creations` · `comments` (≤500 chars, replies one level deep) · `reactions` (pk comment+user+kind; kind `fire`|`lol`; cannot react to own comment) · `logo_clicks` and `startup_replies` (anon insert-only, not readable via API) · `signup_log` (service role only). Storage bucket `creations` (public by URL, 5 MB, images only, owner-folder writes).

**Scoring (B6, not built yet):** per comment, points = distinct 🔥 from others + 3 if the creator reacted 🔥. Own-creation comments and self-reactions excluded. 😂 never affects score; it drives the Funniest award. Default window: this week.

## Auth model

No email. Sign-up calls the `signup` Edge Function with `{handle, password, display_name?}`; it creates an already-confirmed user with the synthetic email `<handle>@users.commenluencers.invalid` (never mailed). The client signs in with `supabase.auth.signInWithPassword({ email: '<handle>@users.commenluencers.invalid', password })`. A database trigger creates the `profiles` row from the handle in user metadata. No password recovery (build day only).

## Gotchas (learned the hard way)

- **Adam cannot open the Supabase dashboard for this project.** It lives in a different Supabase account from the one he is logged into. Do not tell him to change dashboard settings. Do everything through SQL, migrations and Edge Functions, and read data out for him on request (e.g. `startup_replies`, `logo_clicks`).
- **Vercel is not linked to GitHub**, so a push does not deploy. Deploys are uploaded directly (Vercel `create_deployment` with inline files, target production). Linking needs Adam to connect GitHub at Vercel's account login connections.
- A Claude cloud session's container only reaches hosts on its allowlist. Added so far: the GitHub plugin host and this Supabase project host. `vercel.app` is not reachable from it; verify live pages with Vercel's fetch tool.
- New GitHub repos created after a session starts are not visible to that session's repo tools. The GitHub REST API from the container can create repos when the request sets `Content-Type: application/json`.
- Edge Functions: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically. Never print, log or commit the service role key.
- Test data convention: accounts named `zz_test_*`, deleted after each test, database checked back to clean.

## Rules for any agent working here

1. Follow `PREFERENCES.md`. Short version: lead with the outcome, label fact vs assumption, confirm before anything destructive or external, never commit secrets.
2. Schema changes go through a migration file in `supabase/migrations/` plus applying it; every new table gets RLS and explicit policies; run security and performance advisors after.
3. A batch is done only with three proofs: source commit, Vercel deploy `READY`, behaviour checked on the live page. Record them in `BATCHES.md`.
4. Plan with the forecast method in `.claude/skills/forecast/SKILL.md` (after each interpretation, forecast 1–3 moves ahead: ADD / REMOVE / ENHANCE, cumulative). Put forecasts in `PRD.md` section 12.
5. **Keep this file and `PREFERENCES.md` current.** At every checkpoint, and whenever a decision, constraint or preference changes, update both in the same commit as the work. Update "Last updated", Status, Waiting-on, Gotchas, and add a Handoff log line.
6. Don't invent product scope. Park ideas in `KIV.md`.

## Open decisions (defaults in `PRD.md` section 11)

D5 😂 not in score (default) · D6 email/handle/logo inputs (blocking B2) · D7 show a one-line reveal before the Instagram redirect (default yes) · D8 title and tagline adopted · D9 Impact-style system font stack.

## Handoff log (newest first)

- 2026-12-10 · Claude · B1 database done and verified; `signup` Edge Function deployed and tested; design direction, title/tagline and delivery plan written (PRD v0.4); `AGENTS.md` and standing update rule added. Next: B2, once Adam supplies the three inputs.
