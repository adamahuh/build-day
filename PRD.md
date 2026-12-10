# PRD — Commenluencers

Status: draft v0.1 · 2026-12-10 · owner: Adam (solo builder, build day only)

## 1. One-line

A platform where the **commenter is the star**. People post creations, comment on each other's work, and compete to be crowned the top **commenluencer**, overall and per platform (YouTube, TikTok, Reddit…).

## 2. Interpretation

The source idea has three bullets. This is how each is read.

| Source bullet | Interpretation | Label |
|---|---|---|
| Celebrates commenters as "commenluencers", highlighting the top commenters for platforms | Commenters get profiles, ranks and a stage. The ranking is the product. | assumption |
| Comment on each other's creations and compete for the top | Creations are posted natively here. Comments sit under them. Reactions on your comments earn your score. | assumption |
| Spotlight the top commenluencer from each other platform | A creation is tagged with the platform it lives on. Each platform tag gets its own champion: the top-scoring commenter on creations with that tag. **No scraping of other sites in v1.** | assumption, biggest call in this doc |

**The call that matters most:** "other platforms" could mean pulling real comment sections from YouTube, TikTok and others. That needs per-site APIs, terms-of-service review and rate limits, and it isn't a build-day job. v1 reads it as *platform = where the creation lives*, which delivers the same spotlight with data we own. External ingestion goes to `KIV.md`.

## 3. Users

| Who | Wants | v1 |
|---|---|---|
| Commenter | To be seen, ranked and crowned | core |
| Creator | Thoughtful comments on their work | core (posts creations, reacts to comments) |
| Visitor (signed out) | To see who's winning | read-only Spotlight Wall |

## 4. Scope

**In v1**
- Sign up, sign in, pick a `@handle`.
- Post a creation: title, platform tag, link to where it lives, optional image.
- Comment on a creation (≤ 500 chars) and reply one level deep.
- React 🔥 to someone else's comment.
- Scoring, overall leaderboard, per-platform spotlight, weekly seasons.
- Spotlight Wall home page, public profile page, hall of fame.

**Not in v1** (→ `KIV.md`)
- Importing or scraping comments from other sites.
- Claiming or verifying an external-platform identity.
- Follows, DMs, notifications, moderation tooling, share cards.

## 5. Scoring (draft, change in D3)

For each comment: `points = (distinct reactors, excluding the commenter) + 3 if the creator reacted`.
Excluded from score: comments on your own creations, and reactions from yourself.
A commenluencer's score = sum of points on their comments within the window (default: this week; tab for all-time).
Volume alone earns nothing, so spamming doesn't climb.

## 6. Screens

1. **Spotlight Wall** (home): one champion card per platform plus the overall top 10. Defaults to "this week".
2. **Creation page**: the creation, then the comment thread with 🔥.
3. **Profile `/@handle`**: score, rank, best comments, platforms they win on.
4. **Post a creation** form.
5. **Hall of fame**: past weekly champions.
6. **Sign in / up**.

## 7. Data model (Supabase, all tables RLS-on)

| Table | Key columns | Notes |
|---|---|---|
| `profiles` | `id` (= auth user), `handle` unique, `display_name`, `avatar_url`, `bio` | auto-created by trigger on signup |
| `platforms` | `slug` pk, `name`, `sort` | seeded: youtube, tiktok, instagram, reddit, x, twitch, other |
| `creations` | `id`, `author_id`, `platform_slug` fk, `title`, `source_url`, `media_path`, `created_at` | public read, owner write |
| `comments` | `id`, `creation_id`, `author_id`, `parent_id` null, `body` (1–500), `created_at` | public read, authed insert as self |
| `reactions` | pk (`comment_id`, `user_id`), `created_at` | policy: cannot react to own comment |
| `champions` | pk (`season_start`, `platform_slug`), `user_id`, `score` | weekly snapshot; platform `all` = overall |

Views or RPCs: `comment_points`, `leaderboard(window, platform)`, `spotlight(window)`.
Storage: bucket `creations` (public read, owner write, 5 MB cap).

## 8. Stack (draft, change in D2)

Plain static site (HTML + ES modules + `supabase-js` from a CDN), no build step. Reason: until Vercel is linked to GitHub, each deploy is uploaded through the agent, and a small no-build site keeps that cheap and fast. Revisit (Next.js) once Git deploys are on.

## 9. Done means (build day)

All of this works on the live Vercel URL, signed in as two different test users:
1. User A posts a creation tagged YouTube.
2. User B comments; User A reacts 🔥 (counts 3 points).
3. The Spotlight Wall shows User B as YouTube champion with the right score.
4. User B reacting to their own comment changes nothing (rejected).
5. A signed-out visitor can see the wall but can't post.

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Fake accounts farm reactions | Leaderboard is meaningless | only distinct reactors count; per-user comment rate limit (B6); manual hide |
| Supabase built-in email is heavily rate-limited | Signups stall during the demo | email + password with "Confirm email" off (D1) |
| Empty wall looks dead | Weak first impression | labelled demo seed data, easy to wipe |
| Free plan: 2 active projects | No room to spare | note only |

## 11. Open decisions (defaults let us start now)

| # | Decision | Default |
|---|---|---|
| D1 | Auth method | Email + password. You turn off "Confirm email" in Supabase → Auth → Providers → Email (10 seconds; I can't change it from here). |
| D2 | Stack | Plain static site, no build |
| D3 | Score weights | 1 per other reactor, 3 for creator reaction, weekly window |
| D4 | Public or private product | Public read, signup to participate |

## 12. Forecast log

Each move is one interpretation. After each, the forecast looks 1–3 moves ahead from **all moves so far**. `✓` = absorbed into the plan and assigned to a batch.

### M1 — The commenter is the star: profiles and ranks centre on commenters, not creators
Cumulative: M1

| Horizon | ADD | REMOVE | ENHANCE |
|---|---|---|---|
| +1 | `profiles` (handle, avatar, bio) + signup trigger; public page `/@handle` | creator-centric features (follower counts, creator dashboards): never build | — |
| +2 | `comments` table; commenter stats on profile | — | handle uniqueness + format check |
| +3 (speculative) | rank badges ("Top 3 this week") | — | — |

Next move: M2 — where do comments live?

### M2 — Creations are posted natively here, and comments live under them
Cumulative: M1 + M2

Reconcile
- ✓ `profiles` and trigger → B1/B2
- → `comments` table → B1

| Horizon | ADD | REMOVE | ENHANCE |
|---|---|---|---|
| +1 | `creations` (title, source_url, media_path); `comments` (≤500, `parent_id`); Storage bucket `creations` | "my creations" as the main profile content (M1: commenter is the star, so demote to a tab) | RLS: owner-only edit/delete on creations |
| +2 | `reactions`; feed of creations | — | comments index on `(creation_id, created_at)` |
| +3 (speculative) | reply notifications; report/hide comment | — | — |

Collisions: none. Next move: M3 — what makes someone *top*?

### M3 — Rank = reactions your comments earn from others (creator's counts 3×), not volume; self-reactions and own-creation comments excluded
Cumulative: M1 + M2 + M3

Reconcile
- ✓ `creations`, `comments`, `reactions`, bucket → B1, B3, B4
- → feed → B3

| Horizon | ADD | REMOVE | ENHANCE |
|---|---|---|---|
| +1 | view `comment_points`; RLS policy blocking self-reactions | comment count as a *ranking* field (keep as a stat only) | `comments` insert policy: authed as self only |
| +2 | `leaderboard(window)` RPC; indexes on `comments(author_id)`, `reactions(comment_id)` | — | — |
| +3 (speculative) | per-user comment rate limit trigger; time-decay on old reactions | — | — |

Collisions: none. Next move: M4 — what are the "platforms"?

### M4 — A platform is a tag for where a creation lives; each platform's spotlight is its top-scoring commenter; no scraping in v1
Cumulative: M1 + M2 + M3 + M4

Reconcile
- ✓ `comment_points`, `leaderboard` → B5
- → rate limit → B6

| Horizon | ADD | REMOVE | ENHANCE |
|---|---|---|---|
| +1 | `platforms` seeded; `creations.platform_slug` NOT NULL fk; platform picker on post form | external comment scraping / ingestion (parked to KIV) | `leaderboard(window, platform)` gets a platform filter |
| +2 | `spotlight(window)` (rank 1 per platform, window function); platform pages | global-only board as the sole board (becomes the "Overall" tab) | index on `creations(platform_slug)` |
| +3 (speculative) | external-handle claiming; YouTube/Reddit comment import | — | — |

Collisions: **M4 narrows source bullet 3.** The literal reading (champions of other sites' own comment sections) loses and is parked. Next move: M5 — how does the competition stay fresh?

### M5 — Competition runs in weekly seasons; the home page is the Spotlight Wall; past champions are kept
Cumulative: M1 + M2 + M3 + M4 + M5

Reconcile
- ✓ `spotlight`, platform filter → B5
- → platform pages → B5/B6

| Horizon | ADD | REMOVE | ENHANCE |
|---|---|---|---|
| +1 | `champions` snapshot table; Spotlight Wall home; `window` = `date_trunc('week', reaction.created_at)` | all-time-only default (default becomes "this week", all-time is a tab) | index on `reactions(created_at)` |
| +2 | Hall of fame page; weekly snapshot job (pg_cron if available, otherwise an on-demand function) | — | — |
| +3 (speculative) | share card per champion; streaks | — | — |

Collisions: none. Horizon exhausted. Next: confirm D1–D4, then batch.
