# GameNation — Product Requirements Document

> **Status:** Draft v0.2 (2026-12-09). v0.1 was reverse-engineered from the codebase; v0.2
> corrects the product scope with the owner's answers.
> **Owner:** furious-fury
> **This is a living document.** Sections marked **[DECISION NEEDED]** are open questions for
> the product owner.

---

## 1. Overview

**GameNation** (by GameNationAfrica) is a gaming and esports platform for African gamers. It
does two things:

1. **Runs competitions.** GameNation organises cups and events for players today, in the
   same space as Mettlestate (see §2.1).
2. **Builds a lasting record.** Players get a public profile with verified achievements, stats,
   and leaderboard positions. The community recognises players through nominations and votes,
   and news keeps the scene connected.

The second part is what GameNation offers beyond a competition organiser: a player's results
and achievements stay with them as a credible record.

**One-line pitch:** *The home of African competitive gaming — compete in cups and events, and
build a verified record of what you achieve.*

### Current state (as-built)
- A feature-complete **REST API** (Node.js + TypeScript + Express + Prisma + PostgreSQL).
- **No frontend yet** — the product has never been visible to end users.
- **No prior PRD** — this document is the first.

---

## 2. Goals & non-goals

### Product goals
1. Give African gamers **regular competition** through cups and events.
2. Give African gamers a **credible public identity** (profile + verified achievements + stats).
3. Make results and achievements **trustworthy** through a verification workflow.
4. Drive engagement through **leaderboards, community recognition, and news**.
5. Give organisers and admins the tools to **run cups and events and curate the community**.

### 2.1 Reference: Mettlestate

[Mettlestate](https://www.mettlestate.com/) (South Africa) is the closest comparable and the
owner's main reference. Reviewed 2026-10-08.

| | Mettlestate | GameNation |
|---|---|---|
| Market | South Africa | Africa (see §9, country scope) |
| Daily cups / tournaments | Yes, with cash prizes | Cups now; cash prizes later |
| Live events | Yes | Yes, now |
| Challenge ladder (Battlegrounds) | Yes, monthly points ladder | Later |
| Rewards (Battlepass, crates, raffles, currency) | Yes | Later |
| Brand / sponsor services | Yes, separate business site | Later |
| Result reporting | Winner submits screenshot; both sides confirm | Same model proposed (§4.9) |
| Public player record of verified achievements | No | **Yes — the differentiator** |
| Leaderboards across games and events | Monthly ladder only | Yes |
| Community nominations and votes | No | Yes |
| News | Yes | Planned |

### Success metrics (proposed — **[DECISION NEEDED]** on targets)
| Metric | Why it matters |
|---|---|
| Weekly active players | Core engagement health |
| Achievement submissions / week | Supply side of the content loop |
| Approval rate & median review time | Moderation throughput & fairness |
| Votes + nominations / week | Community participation |
| Profile page views (public) | Reach / recognition value |
| Event participation | Real-world tie-in strength |
| Cup registrations and completion rate | Health of the competition side |

### Later phases (confirmed by the owner, not v1)
- Cash prizes and automatic prize payouts.
- Challenge ladders.
- Rewards: Battlepass, crates, raffles, an in-platform currency.
- Brand and sponsor services (sponsorships, activations, campaigns).

### Non-goals (for now)
- Not a game server or matchmaker. Matches are played inside the games themselves;
  GameNation organises the competition and records the result. **[DECISION NEEDED]:** confirm.
- Not a social network with DMs/feeds (commenting/voting is the interaction surface).

---

## 3. Personas & roles

The system implements a four-tier RBAC model (`Role` enum: `PLAYER`, `MODERATOR`, `ADMIN`,
`SUPER_ADMIN`). `SUPER_ADMIN` shipped in PR #11.

| Persona | Role | Needs |
|---|---|---|
| **The Gamer** | `PLAYER` | Build a profile, submit achievements, see where they rank, get recognized. |
| **The Moderator** | `MODERATOR` | Review submissions, manage soft achievements & nominations, run events. |
| **The Admin** | `ADMIN` | Full control: users, roles, games, moderation, system stats. |
| **The Super Admin** | `SUPER_ADMIN` | Everything an admin can do, plus appoint, change, and delete admins. Bootstrapped by the seed script; only a super admin can grant the role. Super admin accounts cannot be deleted through the API. |
| **The Visitor** | (unauthenticated) | Browse public profiles, share-linked achievements, game pages, and leaderboards. |

**Read-access decision (resolved):** public **profiles**, public **achievement share-links**,
**game pages**, and **leaderboards** are viewable without auth — they back both the mobile app's
public views and the web landing/share pages. Submission, voting, nominating, and all admin/mod
actions stay authenticated. Shipped in PR #10 through an `optionalAuth` middleware; anonymous
callers see only approved achievements.

---

## 4. Core features (as-built + gaps)

### 4.1 Identity & authentication ✅ built
- Email/password registration & login, JWT access tokens (1h) + DB-backed refresh tokens (7d).
- Password reset via email.
- Email verification: signup sends a verification email; submitting achievements and creating
  nominations need a verified email (PR #12).
- Secure logout with token blacklisting; logout-all-devices.
- Admin and moderator checks read the current role and account status from the database, so
  a demoted or suspended admin loses access at once (PR #10).
- **Gaps:** other routes still trust the role in the JWT until it expires (about 1 hour);
  social login not supported.

### 4.2 Player profiles ✅ built
- Public profile with bio, avatar, social links, achievements, game stats.
- Public profile reads by username (no login needed); `GET` and `PATCH /players/me` for the
  signed-in player.

### 4.3 Achievements (verified) ✅ built
- Submit → `PENDING` → moderator `APPROVED`/`REJECTED` (with reason).
- Categorized (`AchievementCategory`), tied to a `Game`, upvotable (`Vote`).
- Public listing shows only `APPROVED`.

### 4.4 Soft achievements (community) ✅ built
- Time-boxed, community-driven recognitions with **nominations** and **voting**.
- Optional link to a formal achievement.

### 4.5 Games, events & teams ⚠️ partly built
- Game catalog (admin-managed), events tied to a game, teams, and per-player stats
  (`kills/deaths/assists/wins/losses/score`).
- The `Event` model is a simple record (name, dates, location, game). It cannot run a cup:
  see §4.9.

### 4.6 Leaderboards ✅ built
- Global, per-game, per-event, per-team rankings derived from `PlayerStat`.

### 4.7 Admin & moderation ✅ built
- System stats dashboard data, user management, role changes, content moderation, audit log.

### 4.8 Notable gaps / roadmap candidates
- **Commenting** on achievements (README lists it; not in schema).
- **Notifications** (in-app + email hooks) — partial (transactional emails only).
- **Search & filtering** across players/games/tournaments/regions — partial.
- **News/announcements** hub — not built; confirmed as part of the product.
- **Analytics dashboard** — only raw stats endpoint.
- **Region/country** modeling for "African gamers" framing — **not in the schema at all**
  (no country/region field on `User`). **[DECISION NEEDED]** — likely important to the brand.

### 4.9 Cups and events ❌ to build (v1)
GameNation runs cups and events today. The platform needs to support them. Proposed scope,
modelled on how comparable platforms work:

- **Cup listing:** game, format, date and time, entry rules, prizes (non-cash for now), spots.
- **Registration** with the player's in-game ID, and **check-in** before start.
- **Brackets or groups** generated from checked-in players.
- **Score reporting:** the winner submits the result with a screenshot; the opponent confirms.
  A disagreement opens a dispute that a moderator resolves.
- **No-shows** and byes handled by rules.
- **Results feed the record:** placements become verified achievements on the player's profile
  and update leaderboards. This links the competition side to the record side (§1).
- **Events:** live or online events with a page, schedule, and linked cups.

**[DECISION NEEDED]:** how cups differ from events; formats used (single elimination,
groups, leagues); which games run first; whether cups have entry fees.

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
- Auth infra: **RefreshToken**, **BlacklistedToken**, **PasswordResetToken**,
  **EmailVerificationToken** (with `User.emailVerified`).

**Modeling gaps to resolve:** region/country; comments; notifications; cups as a first-class
entity with registration, brackets and match reports (§4.9); media/evidence attachments for
achievement verification.

---

## 6. Frontend product direction

**Decision (owner):** a **React Native (Expo)** mobile app is the primary client, plus a
**small web presence** — a marketing/landing page and public **share-link** pages for player
profiles and achievements. No Next.js; no full web app.

### Mobile app (primary) — React Native + Expo
- Cross-platform iOS/Android from one codebase; Expo for fast iteration and OTA updates.
- Consumes the `/api/v1` JSON API; data/state via TanStack Query.
- Screens: public player profile, game pages, leaderboards, achievement detail, cups and
  events, plus authenticated flows (register and check in for cups, report scores, submit
  achievement, nominate/vote, moderation, admin).
- No SEO concerns — it's a native app.

### Web presence (secondary, deliberately lightweight)
- **Landing / marketing page** — the public front door (what GameNation is, app store links).
- **Public share pages** — sharing a profile or achievement opens a real, crawlable web page
  with Open Graph / Twitter cards (rich unfurls in chat & social) plus basic JSON-LD. **This is
  the only place SEO/meta matters** — scoped to these pages, not a whole SPA.
- **Deep links** — share URLs deep-link into the app when installed, fall back to web otherwise.
- Implementation stays minimal: static/prerendered pages or a tiny SSR service reading the
  public API is enough; it must not reimplement the app.

Priority public surfaces (app views + web share pages): **player profiles, achievement pages,
game pages, leaderboards** — all reachable unauthenticated per the §3 read-access decision.

---

## 7. Release scope (proposed)

### v1 — "Public launch" (MVP)
Identity + email verification, public profiles, achievement submission + moderation, games
catalog, global + per-game leaderboards, admin moderation, region/country on `User`,
**cups and events (§4.9)** with results feeding profiles and leaderboards.
Clients: the **Expo mobile app** + a **landing page** with profile/achievement share-links.

### v1.1
Soft achievements + nominations/voting UI, per-event leaderboards, search/filter,
news/announcements hub.

### v2
Notifications (in-app), comments, analytics dashboard.

### Later (confirmed direction, not scheduled)
Cash prizes and payouts, challenge ladders, rewards (Battlepass, crates, raffles, currency),
brand and sponsor services. See §2 "Later phases".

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
1. ~~Which read surfaces are public vs. auth-gated?~~ **Resolved:** profiles, achievement
   share-links, game pages, and leaderboards are public; everything else stays authenticated.
2. ~~SUPER_ADMIN?~~ **Resolved and shipped (PR #11):** a super admin can appoint, change, and
   delete admins; super admins themselves cannot be deleted through the API.
3. ~~Frontend direction?~~ **Resolved:** RN/Expo mobile app + small web landing & share pages.
4. Success-metric targets for launch?
5. Is region/country a v1 requirement? (brand implies yes — currently assumed yes for v1)
6. How do cups differ from events? (replaces "is tournament distinct from event")
7. v1 scope line — what ships first?
8. ~~Advertiser/campaign support?~~ **Resolved:** brand and sponsor services come later.
9. ~~What does GameNation offer beyond Mettlestate?~~ **Resolved:** the verified player record
   — achievements, profiles, leaderboards, nominations — plus news.
10. **Country scope:** all of Africa from day one, or launch in certain countries first?
11. **Cups:** formats, first games, entry fees, and prizes before cash prizes arrive (§4.9).
12. **Non-goal check:** confirm GameNation does not host matches or run game servers.
