# Batches — Commenluencers

Source: `PRD.md` v0.1. Loop and proof rules: `.claude/skills/build/SKILL.md`.
Status words: **planned · in progress · done · blocked**. A batch is done only with all three proofs: **source** (commit), **deploy** (Vercel id, `READY`), **behaviour** (checked on the live URL).

Supabase project: `build-day` (`pjuypnsqgpgalbzvhqdm`, ap-southeast-1) · Vercel project: `build-day` (manual deploys until GitHub is linked) · Repo: `adamahuh/build-day`

## Overview

| Batch | Working result | Status |
|---|---|---|
| B0 | Infra: repo, Supabase, Vercel, skills, PRD | **done** (placeholder live, `dpl_38d8EGNXt6PseDfQ8RNiVDyb2ZaB`) |
| B1 | Schema + RLS + seed platforms | planned |
| B2 | Auth + app shell + profile | planned |
| B3 | Post and browse creations | planned |
| B4 | Comment and react | planned |
| B5 | Scoring, leaderboard, Spotlight Wall | planned |
| B6 | Guardrails, hall of fame, polish, ANA | planned |

Order is strict except B6, whose items can slip to KIV if time runs out. Each `+1` delta from the PRD forecast is rolled into the batch listed.

## B1 — Schema + RLS

**Result:** the database exists and is locked down correctly.
**Supabase:** one migration creating `profiles`, `platforms` (seeded), `creations`, `comments`, `reactions`; trigger creating a profile on signup; RLS on every table; Storage bucket `creations`. Run `get_advisors` (security + performance) afterwards.
**Forecast deltas pulled in:** profile trigger (M1 +1), comments/creations (M2 +1), self-reaction block (M3 +1), `platforms` + fk (M4 +1), owner-only edit/delete (M2 +1).
**Done-check (SQL, as each role):**
- anon can `select` creations and comments, cannot insert.
- authenticated can insert a comment as themselves, cannot insert as someone else.
- authenticated cannot react to their own comment.
- advisors show no RLS or security errors.
**Rollback:** drop the migration's objects (new project, no real data).

## B2 — Auth + app shell + profile

**Result:** sign up, sign in, pick a handle, see your profile, on the live URL.
**Needs from you:** D1 — turn off "Confirm email" in Supabase → Authentication → Providers → Email.
**Build:** static `index.html` + modules; Supabase client with the project URL and publishable key (public by design, not a secret); sign-up and sign-in forms; handle picker; `/@handle` view; top nav.
**Done-check (live URL):** sign up a test user, set a handle, reload, still signed in, profile shows; a `profiles` row exists with that handle.

## B3 — Creations

**Result:** post a creation and see it in a feed.
**Build:** post form (title, platform picker, source link, optional image upload to Storage); feed; creation page shell.
**Done-check (live URL):** post with an image, reload, it's in the feed with the image and platform tag; a different user cannot edit it; signed-out visitor can see it.

## B4 — Comments and reactions

**Result:** comment under a creation, reply once, react 🔥.
**Build:** thread on the creation page; reply one level deep; 🔥 toggle; counts update without reload.
**Done-check (live URL, two users):** B comments on A's creation; A reacts; B's own react attempt on their comment is rejected and shows a clear message; comment length 501 is refused.

## B5 — Scoring, leaderboard, Spotlight Wall

**Result:** the product's main screen works.
**Supabase:** view `comment_points`; RPCs `leaderboard(window, platform)` and `spotlight(window)`; indexes (M3 +2, M4 +2, M5 +1).
**Build:** home = Spotlight Wall (champion card per platform + overall top 10); window toggle (this week / all-time); profile gains score and rank.
**Seed:** a clearly labelled demo seed (several fake users, creations across platforms, reactions) so the wall isn't empty. Marked `demo` in handle, trivially removable.
**Done-check:** computed ranks match a hand-calculated expectation on the seed data (creator reaction = 3, self-reactions excluded, own-creation comments excluded); wall on the live URL shows the same champions as the SQL.

## B6 — Guardrails, hall of fame, polish

**Result:** safe to show people.
**Build (in priority order, cut from the bottom):**
1. Per-user comment rate limit (trigger) — M3 +3.
2. Empty, error and loading states on every screen.
3. `champions` snapshot table + function + Hall of fame page — M5 +1/+2.
4. Platform pages.
5. Remove the demo seed or keep it behind a flag.
**Finish:** validation pass over every shipped feature on the live URL (`test`), then `ANA` for the verdict.

## Evidence log

Filled in as batches land. One row per batch.

| Batch | Commit | Deploy id | Live check | Result |
|---|---|---|---|---|
| B0 | `92c3017` | `dpl_38d8EGNXt6PseDfQ8RNiVDyb2ZaB` | placeholder returns 200 | pass |
