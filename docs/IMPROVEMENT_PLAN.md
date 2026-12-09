# GameNation — Technical Improvement & Re-platform Plan

> **Status:** Draft v0.1 (2026-08-09)
> **Scope choice (owner):** *Aggressive / re-platform.* Frontend: **React Native (Expo) app + small web presence** (landing + public share pages), no Next.js.
> **Companion doc:** [PRD.md](./PRD.md)

This plan is ordered so that **nothing risky happens before the safety net is in place**. Each
phase is a discrete, independently mergeable chunk (one PR per idea). Phases 0–2 are prerequisites
for the re-platform; do them regardless of how far the re-platform goes.

---

## Guiding principles
- **Stabilize before you modernize.** Fix data-loss/connection bugs and get migrations + secrets
  under control *first*.
- **One PR = one reviewable idea.** Bug fixes, tooling, dep upgrades, and re-platform are separate PRs.
- **Every bug fix ships with a regression test** that fails against the old code.
- **Behavior parity** during re-platform: the API contract (`/api/v1/...`) must not change unless
  the PRD says so.

---

## Phase 0 — Safety net & repo hygiene (do first)

These are cheap, high-leverage, and unblock everything else.

| # | Item | Why | Where |
|---|---|---|---|
| 0.1 | **Commit migrations** — remove `prisma/migrations/` from `.gitignore` and add the existing migration files | They are currently untracked; deploys/onboarding are not reproducible | `.gitignore`, `backend/prisma/migrations/` |
| 0.2 | **Untrack `.env.test`, rotate leaked secrets** (JWT_SECRET, SMTP creds), add `.env.test` to `.gitignore`, keep a redacted `.env.test.example` | Real secrets are committed to history | `backend/.env.test` |
| 0.3 | **Remove hardcoded SMTP fallback creds**; fail loudly if unset | Credentials in source | `backend/src/services/email.service.ts:44` |
| 0.4 | **Delete stray scripts** (`test-db.ts`, `test-db-connection.js`, `update-imports.js`, `updateAdmin.js`), the tracked `dev.db-journal`, and rename `auth.validator..ts` → `auth.validator.ts` | Dead code / confusion | `backend/` |
| 0.5 | **Add ESLint (flat config) + Prettier**, `lint`/`format` scripts | No linting exists today | `backend/` |
| 0.6 | **Add CI** (GitHub Actions): typecheck → lint → test on PR | No `.github/` exists; enables branch protection | `.github/workflows/` |

> ⚠️ Rotating secrets (0.2) is mandatory even after untracking — they remain in git history.

---

## Phase 1 — Correctness bugs (with regression tests)

| # | Bug | Fix | Location |
|---|---|---|---|
| 1.1 | **`logout` revokes the wrong token type.** It passes the access **JWT** to `revokeRefreshToken`, which queries `refreshToken` by `token` (a UUID) → `P2025` → 500. Logout silently fails. | Accept the refresh token in the body (like `refreshToken`/`resetPassword` do) and revoke that; or blacklist the access JWT. Add a test asserting the refresh token is actually revoked. | `backend/src/controllers/auth.controller.ts:163` |
| 1.2 | **`listAchievements` filters a relation as a string.** `game: { contains: game, mode: 'insensitive' }` — `game` is a relation to `Game`, not a string field. | `game: { title: { contains, mode: 'insensitive' } }`. Add a test filtering by game title. | `backend/src/services/achievement.service.ts:52` |
| 1.3 | **Blacklist expiry mismatch.** Access tokens live 1h but are blacklisted for 7 days. | Blacklist for the token's remaining TTL. | `backend/src/controllers/auth.controller.ts:244` |
| 1.4 | **Debug `console.log` in admin auth path** leaks request/user info to stdout. | Remove; rely on structured logging. | `backend/src/app.ts:108-116` |

---

## Phase 2 — Prisma singleton (connection safety)

- **Problem:** 15 files each `new PrismaClient()`. Under Supabase pooling this exhausts connections.
- **Fix:** import the existing singleton `backend/src/lib/prisma.ts` everywhere; delete all other
  instantiations. Add an ESLint rule (`no-restricted-syntax`) banning `new PrismaClient()` outside
  `lib/prisma.ts`.
- **Verify:** grep shows zero `new PrismaClient()` outside `lib/`; tests still pass.

---

## Phase 3 — Auth hardening (aligns with PRD)

| Item | Detail |
|---|---|
| **Role freshness** | JWT bakes in `role`; a demoted/banned user keeps access until expiry. Re-check role/status from DB on sensitive routes, or shorten access-token TTL + rely on refresh. |
| **Public vs. gated reads** | Per PRD (resolved): profiles, achievement share-links, game pages, and leaderboards are public; they sit behind `requireAuth` today. Add an `optionalAuth` middleware and open those read surfaces — they back the app's public views and the web share pages. |
| **Email verification** | Not enforced on signup. Add a verification token flow (mirrors password-reset infra). |
| **Blacklist TTL (bug 1.3)** | `logoutWithBlacklist` blacklists the access token for 7 days though it lives ~1h. Blacklist only for the token's remaining TTL. Fold into this PR. |
| **`SUPER_ADMIN` role** | Decided in PRD: add a `SUPER_ADMIN` value to the `Role` enum (migration) that can delete/appoint admins; wire it into `deleteUser` and the strict-admin checks. |
| **`jsonwebtoken` → `jose`** | Modern, typed, ESM-native, actively maintained. |

---

## Phase 4 — Aggressive re-platform

The owner chose the aggressive path. Recommended target stack, with rationale:

### 4.1 Server framework — **[DECISION NEEDED: Fastify vs. Hono]**
- **Fastify (recommended default):** closest migration path from Express, mature plugin ecosystem
  (rate-limit, helmet, cors, swagger all first-party), built-in JSON-schema validation & serialization
  (big perf win), great TypeScript story. Lowest-risk "aggressive" choice.
- **Hono:** lighter, faster, edge-deployable, elegant middleware. Better if you foresee edge/serverless
  deployment; smaller ecosystem for Node-specific middleware.
- Recommendation: **Fastify**, unless edge deploy is a near-term goal.

### 4.2 Runtime & language targets
- Node **22 LTS** (you're on 24), `tsconfig` target **ES2022**, `module`/`moduleResolution`
  → `NodeNext` (move to ESM), `@types/node@22`.
- Dev runner `ts-node-dev` → **tsx**.

### 4.3 Validation & API docs
- **Zod 3 → Zod 4.**
- Generate **OpenAPI** from Zod (`@asteasolutions/zod-to-openapi`, or Fastify's schema→swagger) and
  serve interactive docs. Replaces the hand-maintained endpoint list in the README.

### 4.4 Testing
- **Jest + ts-jest → Vitest** (ESM-native, faster, less config). Port the existing `__tests__`.

### 4.5 Data layer
- Stay on **Prisma** (already v6). Adopt driver adapters if moving to edge. Add DB indexes for
  leaderboard aggregation queries.

### 4.6 Structure & DX
- Consolidate duplicate route files (`event.routes.ts` vs `events.routes.ts`), remove redundant
  auth wiring in `app.ts`.
- Tighten types: eliminate `data: any` in services (use Prisma-generated input types); reduce the
  ~110 `any` usages.
- **Dockerfile + docker-compose** (API + Postgres) for reproducible local + deploy.

### Re-platform sequencing (behavior parity, one PR each)
1. ESM + tsx + ES2022 target (no framework change yet).
2. Zod 4 upgrade.
3. Framework migration (Express → Fastify) route-group by route-group, keeping `/api/v1` contract.
4. Vitest migration.
5. OpenAPI generation + docs endpoint.
6. Dockerize.

---

## Phase 5 — Frontend (React Native / Expo app + small web presence)

**Primary client — React Native (Expo):**
- Expo (managed) + TypeScript; data/state via **TanStack Query** against `/api/v1`.
- Auth: store the refresh token in secure storage (expo-secure-store); short-lived access token
  in memory. Logout hits `POST /auth/logout` with the refresh token (matches the fixed contract).
- Screens: public **player profile**, **game page**, **leaderboards**, **achievement detail**,
  then authenticated flows (submit achievement, nominate/vote, moderation, admin).
- No SEO — native app.

**Secondary — lightweight web presence:**
- **Landing/marketing page** (app store links, what GameNation is).
- **Public share pages** for profiles & achievements: real crawlable URLs with Open Graph /
  Twitter cards + basic JSON-LD, for rich unfurls when links are shared. Scoped to these pages
  only — not a full SPA. A static/prerendered build or a tiny SSR service reading the public API
  is enough.
- **Deep links** so share URLs open the app when installed, web otherwise.

- Depends on **Phase 3** (public read routes) landing first.

---

## Progress / PR order

Shipped:
1. ✅ `chore/repo-hygiene` — Phase 0 (migrations, secrets, dead code, ESLint/Prettier).
2. ✅ `fix/auth-logout-token` — Bug 1.1 (+test).
3. ✅ `fix/achievement-game-filter` — Bug 1.2 (+test).
4. ✅ `refactor/prisma-singleton` — Phase 2.
5. ✅ `fix/tsc-build-errors` — cleared all `tsc` errors; exposed the SUPER_ADMIN gap.
6. ✅ `chore/remove-debug-logs` — Bug 1.4.
7. ✅ `chore/ci-readiness` — GitHub Actions CI + repaired/de-duped route tests.
8. ✅ `docs/rn-expo-pivot` — RN/Expo + web direction, SUPER_ADMIN decision (PR #9).
9. ✅ `feat/public-reads-and-role-freshness` — `optionalAuth`, public reads, blacklist TTL
   (1.3), admin status checks (PR #10).
10. ✅ `feat/super-admin-role` — SUPER_ADMIN role, migration, seed (PR #11).
11. ✅ `feat/email-verification` — verification flow and gating (PR #12).

In progress:
12. `docs/prd-product-scope` — PRD corrected for cups and events (this PR).
13. `feat/landing-page` — web landing page (Phase 5, web part). Scaffold on the branch; design
    being redone around Mettlestate-style structure and the logo palette.

Next:
14. Cups and events backend — PRD §4.9 (registration, check-in, brackets, score reports).
15. Re-platform PRs — Phase 4 sequence above.
16. Mobile app — Phase 5 (RN/Expo).

Not done from Phase 3: `jsonwebtoken` → `jose` (optional); role freshness on routes that
read the JWT role directly.

> Put cumulative doc/status updates (counts, changelog) in the **last** PR of a batch so the numbers
> are true and the earlier PRs stay conflict-free.

---

## Quick wins vs. big rocks

| Effort | High impact |
|---|---|
| **Low** | Commit migrations (0.1), Prisma singleton (Phase 2), remove debug logs (1.4), untrack secrets (0.2) |
| **Medium** | ESLint/Prettier/CI (0.5–0.6), logout + filter bug fixes (1.1–1.2), auth hardening (Phase 3) |
| **High** | Framework re-platform (Phase 4), RN/Expo app + web landing (Phase 5) |
