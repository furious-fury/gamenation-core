# GameNation — Product Requirements Document

> **Status:** Draft v0.1 (reverse-engineered from the existing codebase, 2026-08-09)
> **Owner:** furious-fury
> **This is a living document.** It was reconstructed from the current Prisma schema and API
> surface so that further development has a product spec to steer by. Sections marked
> **[DECISION NEEDED]** are open questions for the product owner.

---

## 1. Overview

**GameNation** is a community-driven platform by GameNationAfrica for tracking, showcasing, and
celebrating the achievements of African gamers. Players build public profiles, submit gaming
achievements for verification, compete on leaderboards, and participate in community-driven
recognition through nominations and voting. Admins and moderators curate content and run events.

**One-line pitch:** *The home of African competitive gaming — where achievements are verified,
celebrated, and ranked.*

### Current state (as-built)
- A feature-complete **REST API** (Node.js + TypeScript + Express + Prisma + PostgreSQL).
- **No frontend yet** — the product has never been visible to end users.
- **No prior PRD** — this document is the first.

---

## 2. Goals & non-goals

### Product goals
1. Give African gamers a **credible public identity** (profile + verified achievements + stats).
2. Make achievements **trustworthy** through a moderation/verification workflow.
3. Drive engagement through **leaderboards, events, and community voting**.
4. Give organizers/admins the tools to **run events and curate the community**.

### Success metrics (proposed — **[DECISION NEEDED]** on targets)
| Metric | Why it matters |
|---|---|
| Weekly active players | Core engagement health |
| Achievement submissions / week | Supply side of the content loop |
| Approval rate & median review time | Moderation throughput & fairness |
| Votes + nominations / week | Community participation |
| Profile page views (public) | Reach / recognition value |
| Event participation | Real-world tie-in strength |

### Non-goals (for now)
- Not a matchmaking or game-hosting platform (we track results, we don't run matches).
- Not a payments/wallet product (advertiser/campaign support is a *future* consideration, not v1).
- Not a social network with DMs/feeds (commenting/voting is the interaction surface).

---

## 3. Personas & roles

The system implements a three-tier RBAC model (`Role` enum: `PLAYER`, `MODERATOR`, `ADMIN`).

| Persona | Role | Needs |
|---|---|---|
| **The Gamer** | `PLAYER` | Build a profile, submit achievements, see where they rank, get recognized. |
| **The Moderator** | `MODERATOR` | Review submissions, manage soft achievements & nominations, run events. |
| **The Admin** | `ADMIN` | Full control: users, roles, games, moderation, system stats. |
| **The Visitor** | (unauthenticated) | Browse public profiles, games, leaderboards, and approved achievements. |

**[DECISION NEEDED]:** Which surfaces are truly public vs. auth-gated? Today the API gates most
read routes (leaderboard, events, players) behind `requireAuth`, which conflicts with the goal of
public recognition/SEO. See Improvement Plan §Auth.

---

## 4. Core features (as-built + gaps)

### 4.1 Identity & authentication ✅ built
- Email/password registration & login, JWT access tokens (1h) + DB-backed refresh tokens (7d).
- Password reset via email; welcome email on signup.
- Secure logout with token blacklisting; logout-all-devices.
- **Gaps:** role changes don't take effect until token expiry; email verification on signup is
  not enforced; social login not supported.

### 4.2 Player profiles ✅ built
- Public profile with bio, avatar, social links, achievements, game stats.
- `GET /players/:userId` (currently auth-gated — see decision above), `PUT /players/me`.

### 4.3 Achievements (verified) ✅ built
- Submit → `PENDING` → moderator `APPROVED`/`REJECTED` (with reason).
- Categorized (`AchievementCategory`), tied to a `Game`, upvotable (`Vote`).
- Public listing shows only `APPROVED`.

### 4.4 Soft achievements (community) ✅ built
- Time-boxed, community-driven recognitions with **nominations** and **voting**.
- Optional link to a formal achievement.

### 4.5 Games, events & teams ✅ built
- Game catalog (admin-managed), events tied to a game, teams, and per-player stats
  (`kills/deaths/assists/wins/losses/score`).

### 4.6 Leaderboards ✅ built
- Global, per-game, per-event, per-team rankings derived from `PlayerStat`.

### 4.7 Admin & moderation ✅ built
- System stats dashboard data, user management, role changes, content moderation, audit log.

### 4.8 Notable gaps / roadmap candidates
- **Commenting** on achievements (README lists it; not in schema).
- **Notifications** (in-app + email hooks) — partial (transactional emails only).
- **Search & filtering** across players/games/tournaments/regions — partial.
- **News/events/announcements** hub — not built.
- **Analytics dashboard** — only raw stats endpoint.
- **Region/country** modeling for "African gamers" framing — **not in the schema at all**
  (no country/region field on `User`). **[DECISION NEEDED]** — likely important to the brand.

---

## 5. Data model (current)

Core entities (see `backend/prisma/schema.prisma`):

- **User** — identity, role, profile (bio/avatar), `Social[]`. *(No region/country field.)*
- **Game** — catalog entry with metadata (genre, platform, developer, releaseYear, isActive).
- **Achievement** — user + game + category, status workflow, verifiedBy/verifiedAt, `Vote[]`.
- **AchievementCategory** — grouping.
- **SoftAchievement / SoftNomination / SoftVote** — community recognition layer.
- **Event / Team / PlayerStat** — competitive results & stats.
- **AuditLog** — action tracking (CREATE/UPDATE/DELETE/LOGIN/APPROVE/…).
- Auth infra: **RefreshToken**, **BlacklistedToken**, **PasswordResetToken**.

**Modeling gaps to resolve:** region/country; comments; notifications; tournament as a
first-class entity (currently only "event"); media/evidence attachments for achievement
verification.

---

## 6. Frontend product direction

**Decision (owner):** **Vite + React SPA.** No Next.js. SEO handled manually.

Because public recognition and discoverability are core goals, the SPA must still be
crawlable. Manual SEO approach:
- Per-route `<title>`/meta via a head manager (e.g. `react-helmet-async`).
- Pre-render key public routes (profiles, leaderboards, approved achievements) — e.g. a
  build-time/prerender step or a lightweight SSR shim for bot user-agents.
- Structured data (JSON-LD) for player profiles and achievements.
- Sitemap generation from the API.

Priority public/SEO surfaces: **player profiles, game pages, leaderboards, approved
achievement pages.** These need real URLs and server-emitted meta even in an SPA.

---

## 7. Release scope (proposed)

### v1 — "Public launch" (MVP)
Identity, profiles (public + SEO), achievement submission + moderation, games catalog,
global + per-game leaderboards, admin moderation. Region/country added to `User`.

### v1.1
Soft achievements + nominations/voting UI, events & per-event leaderboards, search/filter.

### v2
Notifications (in-app), comments, news/announcements hub, analytics dashboard,
advertiser/campaign support exploration.

**[DECISION NEEDED]:** confirm what must be in v1 vs. deferred.

---

## 8. Non-functional requirements
- **Security:** RBAC enforced server-side on every mutation; secrets never in VCS; migrations
  in VCS; rate limiting (already present, tiered).
- **Performance:** single shared DB connection pool; indexed leaderboard queries.
- **Reliability:** graceful shutdown (present), health endpoint (present), structured logging.
- **Observability:** request logging + audit log (present); add error tracking + metrics.
- **API:** versioned (`/api/v1`), documented via generated OpenAPI.

---

## 9. Open questions (consolidated)
1. Which read surfaces are public vs. auth-gated? (affects SEO goal)
2. Success-metric targets for launch?
3. Is region/country a v1 requirement? (brand implies yes)
4. Is "tournament" distinct from "event"?
5. v1 scope line — what ships first?
6. Advertiser/campaign support — in scope this cycle or parked?
