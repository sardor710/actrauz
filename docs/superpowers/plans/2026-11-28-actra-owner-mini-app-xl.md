# Actra owner mini app (Telegram) + weekly owner report — XL Plan

> Managed by `/vibe`. This file is the single spec and progress tracker. Execute with `superpowers:executing-plans` / `superpowers:subagent-driven-development`. Update the markers and Progress block on every state change.

## Progress
| Status | Wave | Done | Last updated | Next action |
|---|---|---|---|---|
| Done – partial (T8 waits for the founder's go) | 8 | 8/9 | 2026-11-28 | Founder's go for T8: deploy, live check, tunnel, phone test |

Status values: `Draft – requirement` → `Draft – plan` → `Executing` → `Done` | `Done – partial` | `Blocked`
Markers: `[ ]` pending · `[~]` in progress · `[x]` done (+evidence) · `[!]` blocked (+reason) · `[-]` dropped

## 0. Why (founder, 2026-11-28)
Before the apps are in the stores, Actra wants to win venue owners by showing how easy it is to control a venue — with nothing to install. Owners open the @actraapp bot, tap a button, and run their venue inside Telegram. Every week the bot sends each owner a performance report. This also lets the iOS launch come later without losing owners. The mini app is an **alternative** to the app, not a replacement; the full app keeps getting extra features the mini app will not have.

## 1. Requirement
- **Goal:** A Telegram Mini App for venue owners, opened from the @actraapp bot, that gives the existing owner panel (bookings calendar, dashboard, manual booking, slot blocking, cancel/mark booking, opening hours, prices) without installing the app; plus a weekly performance report sent by the bot to every owner.
- **Deliverables:**
  1. **Owner mini app web build** — a second Flutter entry point (e.g. `app/lib/main_owner_bot.dart`) that shows only the owner screens already in `app/lib/features/owner/` (venues list → calendar, dashboard, walk-in/phone booking & block sheet, booking details with cancel/mark, hours editor, pricing editor, owner settings), built with `flutter build web -t …` into its own output folder. Same theme, same four languages (uz/ru/kk/en; language from the owner's profile, falling back to Telegram's `language_code`).
  2. **Telegram integration in that build** — loads `telegram-web-app.js`, calls `ready()`/`expand()`, maps Telegram's BackButton to in-app back navigation, reads `initData`. Look stays Actra's (light theme); Telegram theme colours are not adopted (founder's call recorded: same look as app).
  3. **Mini app sign-in** — new edge function `telegram-webapp-login`: receives `initData`, verifies Telegram's HMAC signature with the bot token (key = HMAC-SHA256("WebAppData", bot_token)) and rejects `auth_date` older than 24 h; finds the account with that `telegram_user_id` (column on `profile_contacts`, unique, filled by every bot sign-in); returns a one-time `token_hash` via the existing `issueSessionToken` path; the build exchanges it with `verifyOTP(type: magiclink)` just like the app. Pure logic lives in `_shared/` with `node --test` tests, like `login_core.ts`.
  4. **Landing page for everyone else** — someone with no Actra account for this Telegram account, an unlinked account, or an account that owns no venue sees a localized landing page about Actra (see Settled below). Deleted or banned accounts see the same page and get no session.
  5. **Bot entry points** — `/panel` command (also offered to owners in the bot's reply to `/start` without a token) that answers owners with an inline `web_app` button "Open venue panel"; non-owners get a short text about Actra with the same button (it opens the landing page). A per-chat menu button (`setChatMenuButton` with `web_app`) is set for owners' chats; the global default menu button stays unchanged. Bot command list updated with `/panel` in four languages.
  6. **Weekly owner report** — every Monday 09:00 local (Tashkent and Almaty are both UTC+5 → one job at 04:00 UTC), for each owner with a linked Telegram account: one message listing each of their venues with **revenue** and **number of bookings** for the previous Monday–Sunday (venue local dates), each with the change vs. the week before (e.g. `+12%`, `−5%`, `new` when the prior week was 0), a total line when the owner has more than one venue, and a `web_app` button that opens the panel. Written in the owner's profile language. Numbers use the same revenue/booking definitions as `app.owner_dashboard` so the report matches the dashboard. Sent at most once per owner per week (a sent-log table with a unique key), safe to re-run.
  7. **Scheduling** — pg_cron (already used by earlier migrations, guarded so tests on plain Postgres skip it) triggers the report; the report sender is an edge function `owner-weekly-report` called with a shared secret (via pg_net or equivalent — builder's call, see §5), or an equivalent all-SQL + edge pattern the builder picks, as long as the bot token never lands in SQL.
  8. **Test hosting via tunnel** — a script that builds the mini app and serves it from this PC through a temporary public HTTPS tunnel (Cloudflare quick tunnel `cloudflared`, no account needed; installing it is a download that needs the founder's yes at that moment), then points the bot's `/panel` button, owners' menu buttons and the report button at that URL (URL kept in `supabase/.env` as `OWNER_PANEL_URL`). Later the founder moves the static files to their VPS and only `OWNER_PANEL_URL` changes.
  9. **Live check script** `supabase/scripts/e2e-owner-bot.mjs` — signs a test `initData` with the bot token, signs in through `telegram-webapp-login`, calls owner RPCs as that owner on a throw-away venue, runs the report for a throw-away owner in dry-run mode, cleans up.
- **Constraints:**
  - Reuse the existing owner screens, repositories and RPCs; do not fork them. Changes to shared owner widgets must keep the app's behaviour and tests green.
  - Every new UI string in all four ARB files (uz, ru, kk, en) — a test enforces it; bot texts in four languages in `_shared/bot_texts.ts`.
  - Secrets only in git-ignored `supabase/.env` / function secrets; the repo is public.
  - Schema changes through `node scripts/deploy.mjs migrations` (not `db`, which reloads the seed). Deploying, pushing and merging only when the founder says so.
  - Work in a worktree `D:\actra\.worktrees\owner-bot` (branch `owner-bot` from main 4626f59), like earlier milestones.
  - Flutter 3.32.6 (do not upgrade); Windows dev box; Python not installed (use node).
  - Telegram Mini App rules: page must be HTTPS; initData validated server-side only.
- **Non-goals:**
  - No player features in the mini app (no booking as a player, no games, tournaments, social).
  - No admin screens in the mini app.
  - No new owner features beyond what the app already has (new features go to the app first).
  - No empty-slot / occupancy / no-show analysis in the weekly report — performance only (revenue, bookings).
  - No per-booking Telegram notifications to owners (spec keeps notifications in-app); only the weekly report.
  - No report opt-out setting in this milestone (an owner can mute or block the bot in Telegram).
  - No VPS setup; no permanent hosting; no BotFather "main Mini App" listing.
  - No Telegram theme adoption, no Telegram payments.
- **Assumptions:**
  - Every owner already has an Actra account (admins assign owners by user id) and has signed in through the bot at least once, so `profiles.telegram_user_id` is set. An owner who signed in from a different Telegram account sees the not-linked page.
  - A private chat's `chat_id` equals the user's Telegram id, so the bot can message any owner who has started the bot.
  - Flutter web's first load (a few MB) is acceptable inside Telegram (founder accepted when choosing approach A).
  - Kazakhstan and Uzbekistan both on UTC+5 (true since 2024); the job still computes week bounds in each venue's city time zone.
- **Settled after the builder check (my calls unless marked):**
  - **Currency:** amounts shown with the venue's currency (UZS/KZT), never converted; the total line is per currency (one line per currency when an owner has venues in both countries).
  - **Who is an owner:** a row in `venue_owners`. The report goes only to them. Sign-in's owner check uses `venue_owners`, so an admin with no venue of their own gets the not-owner page (admins use the app). Inside the mini app the venue list is whatever `my_venue_ids` returns, same as the app.
  - **One bot:** @actraapp only; `telegram-webapp-login` verifies with the same `TELEGRAM_BOT_TOKEN` secret the webhook uses.
  - **Language:** profile language → Telegram `language_code` → `ru`. The mini app never shows the app's onboarding; an owner with an unfinished profile goes straight to their venues.
  - **Report rules:** "bookings" = number of bookings (not slots), with the same statuses and revenue rule as `app.owner_dashboard`; change shown as `+12%` / `−5%`, `new` when the prior week was 0, `–` when both weeks are 0; every venue is listed, and the report is sent even in a quiet week.
  - **Delivery failures:** if Telegram refuses for good (bot blocked, chat not found), the sent-log records it and that owner is not retried that week; other failures retry. The job runs hourly on Mondays from 04:00 to 18:00 UTC and only sends to owners with no log row for that week.
  - **Not-owner page (founder, 2026-11-28):** anyone who is not an owner (no account, not linked, or no venue) gets a short landing page about Actra instead of an error: what Actra is (book courts, find games, tournaments in Tashkent/Almaty/Astana), that the app is coming, and that venue owners can run their venue from this panel. Built as a Flutter screen in the mini app, four languages, texts based on site/index.html (my call).
- **Open questions:** none blocking.

## 2. Acceptance
| ID | Criterion (verifiable) | Mode | Check |
|---|---|---|---|
| A1 | initData verification accepts a correctly signed payload and rejects wrong signature, missing hash, tampered field, `auth_date` > 24 h old | auto | `npm test` in `supabase/` (new `webapp_login_core.test.ts`) |
| A2 | Sign-in returns a session for an owner's Telegram id; returns `not_linked` for an unknown id and `not_owner` for a non-owner; refuses deleted accounts | auto | `npm test` (core) + `node scripts/e2e-owner-bot.mjs` (live) |
| A3 | Weekly report data: revenue and bookings per venue for last Mon–Sun and the week before match `app.owner_dashboard` for the same ranges | auto | `npm test` (SQL test on embedded Postgres) |
| A4 | Report text in uz/ru/kk/en: per venue lines, % change, `new` for zero prior week, total line for >1 venue, panel button | auto | `npm test` (formatter tests) |
| A5 | Report is sent at most once per owner per week; re-running the job sends nothing new | auto | `npm test` + e2e dry-run |
| A6 | Mini app entry builds for web and shows the owner venues list after Telegram sign-in; the landing page renders for non-owners | auto | `flutter test` (new widget tests) + `flutter build web -t lib/main_owner_bot.dart` succeeds |
| A7 | Existing suites still pass; analyzer clean | auto | `npm test` (supabase), `flutter test`, `flutter analyze` |
| A8 | All new strings exist in the four ARB files and four bot-text languages | auto | existing ARB parity test; bot_texts test |
| A9 | `/panel` gives owners a working web_app button and non-owners the refusal text | manual + auto | webhook core test; live in Telegram |
| A10 | Through the tunnel, the founder opens the panel from the bot on a phone, sees their bookings, makes a manual booking, blocks a slot, changes hours | manual | founder on phone (screens via tunnel) |

Manual spot checks:
- Open the panel in Telegram on Android (and iOS Telegram if available): load time, back button, keyboard over forms, scrolling in the calendar.
- Trigger one report to the founder's own chat (dry-run to a single owner) and read it in each language.

## 3. Anti-drift
- **Primary objective:** a venue owner can run their venue (see bookings, dashboard, manual booking, block slots, change hours/prices) from the Telegram bot with nothing installed, and gets a correct weekly revenue/bookings report from the bot.
- **Proxy signals (not success by themselves):** `flutter build web` succeeding; tests passing; the page loading in a desktop browser; the edge function deploying. Success means it works opened from Telegram on a phone, signed in as a real owner, against the live backend.
- **Intended scope:** owner side only, reusing existing owner screens; one new sign-in function; bot command/menu/report; tunnel test hosting. Nothing for players or admins.
- **Completion target:** full delivery built, tested and reviewed in the worktree; deploy, tunnel run, merge and push only on the founder's go.

## 4. Modules and skill map
| Module | Outcome | Skill / agent (role) | Write scope | Depends on |
|---|---|---|---|---|
| T0 | Worktree `owner-bot` with env files, preview entry | `superpowers:using-git-worktrees` (owner) | `.worktrees/owner-bot`, `D:\actra\.claude\launch.json` (local only) | – |
| T1 | Mini app sign-in: initData check + `telegram-webapp-login` function | `backend-architect` (owner), `superpowers:test-driven-development` (support) | `supabase/functions/_shared/webapp_login_*`, `supabase/functions/telegram-webapp-login/`, `supabase_deps.ts`, `config.toml` | T0 |
| T2 | Mini app shell: Telegram bridge, sign-in client, boot + landing, router reusing owner routes | `mobile-app-builder` (owner), TDD (support) | `app/lib/miniapp/`, `app/lib/main_owner_bot.dart`, `app/lib/features/owner/owner_routes.dart`, `app/lib/router.dart` (owner block only), `app/web/index.html`, `app/lib/l10n/*.arb`, `app/test/miniapp/` | T0 |
| T3 | Weekly report data in SQL + sent log | `database-optimizer` (owner), TDD (support) | `supabase/migrations/20261129100000_owner_reports.sql`, `supabase/tests/owner_reports.test.mjs` | T1 merged (serial backend) |
| T4 | Report texts + sender core + `owner-weekly-report` function | `backend-architect` (owner), TDD (support) | `_shared/owner_report_*`, `functions/owner-weekly-report/`, `supabase_deps.ts`, `config.toml` | T3 |
| T5 | Bot: `/panel`, `/start` for owners, per-chat menu button | `backend-architect` (owner), TDD (support) | `_shared/login_core.ts` (handleUpdate), `_shared/bot_texts.ts`, `login_core.test.ts`, `supabase_deps.ts` | T4 |
| T6 | Web build + tunnel + panel URL + scheduling wiring + live check script | `devops-automator` (owner) | `app/tool/build_owner_panel.cmd`, `supabase/scripts/{panel-url,serve-panel,e2e-owner-bot}.mjs`, `supabase/scripts/deploy.mjs` | T2, T5 |
| T7 | Whole-branch review + sample-mode walkthrough | `code-reviewer` (verifier), `superpowers:requesting-code-review`, `evidence-collector` (verifier) | review notes, fixes | T6 |
| T8 | Deploy, tunnel, live checks, founder phone test (founder's go only) | lead (`superpowers:verification-before-completion`) | live project, `.env` | T7 + founder go |

Gaps (no fitting skill): none. Telegram Mini App specifics are covered by the task text (no dedicated skill installed).

Waves (at most 2 parallel units, disjoint write scopes; parallel agents use their own worktrees under the `owner-bot` branch, lead merges):
- Wave 1: T0
- Wave 2: T1 ‖ T2 (backend vs app — disjoint)
- Wave 3: T3
- Wave 4: T4
- Wave 5: T5
- Wave 6: T6
- Wave 7: T7 (review, fix wave, re-review)
- Wave 8: T8 — **only on the founder's go** (deploy / tunnel install / bot changes are outward-facing)

## 5. Tasks

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Owners run their venue from a Telegram Mini App and get a weekly revenue/bookings report from @actraapp.
**Architecture:** A second Flutter entry point (`main_owner_bot.dart`) reuses the owner routes and screens; it signs in by sending Telegram `initData` to a new edge function that verifies it and issues the same one-time magic-link hash the app already uses. The weekly report is computed in SQL from `app.owner_dashboard` (so it equals the dashboard), and an edge function formats and sends it through the bot; pg_cron + pg_net call it hourly on Mondays.
**Tech stack:** Flutter 3.32.6 web (`dart:js_interop`), Riverpod, go_router; Supabase Postgres + Deno edge functions; `node --test` + embedded Postgres; Telegram Bot API / Web Apps.
**Spec:** sections 0–3 of this file.

### Global Constraints
- Every new UI string in `app_uz.arb`, `app_ru.arb`, `app_kk.arb`, `app_en.arb`; every bot text in all four languages of `bot_texts.ts`-style records.
- Language fallback: profile language → Telegram `language_code` → `ru` (`pickLanguage`).
- Owner = row in `public.venue_owners`; Telegram link = `public.profile_contacts.telegram_user_id`.
- initData max age: 24 h (`86400` s).
- Report: previous Monday–Sunday in venue time; bookings = `bookings_app + bookings_walk_in`, revenue = `revenue_paid` from `app.owner_dashboard`; change `+N%` / `−N%` (rounded to whole %), `new` when prior = 0 and current > 0, `–` when both 0; money via the venue currency, never converted; per-currency totals when the owner has >1 venue.
- Cron: `0 4-20 * * 1` (UTC) (was 4-18; widened in the final fix wave so a stale claim is retried). Permanent Telegram refusals (HTTP 403, or 400 "chat not found") logged as `failed`, not retried that week.
- No secrets in git; bot token never in SQL. New secrets: `OWNER_PANEL_URL`, `OWNER_REPORT_SECRET` in `supabase/.env` and function secrets.
- Schema via `node scripts/deploy.mjs migrations`. Nothing deployed, pushed or sent to real owners without the founder's go.

### Review Focus
1. **Owner signed in from another Telegram account / account deleted** → landing page, no session issued (T1 tests `not_linked`, deleted → `visitor`).
2. **Replayed or stale initData** (old link forwarded) → refused after 24 h; a tampered `user` field fails the hash (T1 tests).
3. **Owner with venues in UZ and KZ** → two total lines, no mixed sum (T4 formatter test).
4. **Job re-run or two overlapping cron runs** → each owner gets one message per week (T3 log uniqueness test; T4 core test "second run sends nothing").
5. **Deep link / refresh inside the mini app on `/owner/<id>/dashboard` with no session yet** → boot signs in first, then lands on the requested page or `/owner` (T2 router test).

---

### Task 0: Worktree
- [x] Create worktree `D:\actra\.worktrees\owner-bot` on new branch `owner-bot` from `main` (4626f59) via `superpowers:using-git-worktrees`; copy git-ignored `supabase/.env` and `app/env/dev.json` from `D:\actra`; run `npm install` in `supabase/` (or reuse node_modules) and `flutter pub get` in `app/`.
- [x] Baseline: `cd supabase && npm test` → 534 pass; `cd app && flutter test` → 850 pass. Record actual numbers here.
- [x] Add preview entry `actra-owner-bot` (port 5691) to `D:\actra\.claude\launch.json` only (main checkout, uncommitted, like earlier entries), running the mini app on sample data (T2 adds `app/tool/run_web_owner_bot_sample.cmd`).

### Task 1: Mini app sign-in (backend)
**Files:** Create `supabase/functions/_shared/webapp_login_core.ts`, `supabase/functions/_shared/webapp_login_core.test.ts`, `supabase/functions/telegram-webapp-login/index.ts`. Modify `supabase/functions/_shared/http.ts` (add `handleWebAppLoginRequest`), `supabase/functions/_shared/supabase_deps.ts` (add `makeWebAppDeps`), `supabase/config.toml` (`[functions.telegram-webapp-login] verify_jwt = false`).

**Interfaces — Produces:**
```ts
export const INIT_DATA_MAX_AGE_SECONDS = 86400;
export type InitDataUser = { id: number; language_code?: string; first_name?: string };
/** null when the hash is missing/wrong, auth_date is missing or older than max age, or user is absent. */
export async function verifyInitData(initData: string, botToken: string, now: Date): Promise<InitDataUser | null>;
export interface WebAppDeps {
  botToken: string;
  now(): Date;
  /** Account linked to this Telegram id that is not deleted: user id, phone, profile language, full name. */
  findByTelegram(telegramUserId: number): Promise<{ userId: string; phone: string; language: string | null; fullName: string | null } | null>;
  ownsVenue(userId: string): Promise<boolean>;   // venue_owners row exists
  issueSessionToken(userId: string, phone: string): Promise<string>;
}
export type WebAppLoginResult =
  | { status: 'owner'; token_hash: string; language: Language; full_name: string | null }
  | { status: 'visitor'; language: Language }   // not linked, deleted, or no venue
  | { status: 'invalid' };                        // bad / stale initData
export async function webAppLogin(deps: WebAppDeps, initData: string): Promise<WebAppLoginResult>;
```
HTTP: `POST {init_data}` → 200 with the result JSON (400 `{error:'bad_request'}` for a non-JSON body); CORS as in `http.ts`.

- [x] **Step 1: failing tests** in `webapp_login_core.test.ts` (test helper signs a payload with Node `crypto` exactly as Telegram does: `secret = HMAC_SHA256(key="WebAppData", msg=botToken)`; `hash = hex(HMAC_SHA256(key=secret, msg=data_check_string))`, data_check_string = `key=value` pairs except `hash`, sorted by key, joined with `\n`):
  - `verifyInitData accepts a correctly signed payload` → returns `{id: 42, language_code: 'uz', …}`
  - `rejects a wrong hash`, `rejects a missing hash`, `rejects a tampered user field`, `rejects auth_date older than 86400 s`, `rejects a payload signed with another bot token` → `null`
  - `webAppLogin returns owner with token_hash and profile language` (profile `kk`, Telegram `en` → `language: 'kk'`)
  - `falls back to Telegram language_code, then ru` (profile null + `uz` → `uz`; profile null + `de` → `ru`)
  - `returns visitor for an unlinked Telegram id` (no token issued — assert `issueSessionToken` not called)
  - `returns visitor for a linked account with no venue`
  - `returns invalid for bad initData`
- [x] **Step 2:** `cd supabase && npm test` → the new tests FAIL (module missing).
- [x] **Step 3:** implement `verifyInitData` with Web Crypto (`crypto.subtle`, works in Deno and Node ≥ 20) using constant-time comparison of the hex digests; `webAppLogin` per the interface; `handleWebAppLoginRequest(deps, req)` in `http.ts`; `makeWebAppDeps()` in `supabase_deps.ts` (`findByTelegram`: `profile_contacts` join `profiles` where `deleted_at is null`; reuse existing `issueSessionToken`); function `index.ts` mirrors `telegram-login/index.ts`; reads `TELEGRAM_BOT_TOKEN`.
- [x] **Step 4:** `npm test` → all pass (534 + new).
- [x] **Step 5:** commit `M9 T1: Telegram mini app sign-in (initData check, telegram-webapp-login)`.

### Task 2: Mini app shell (Flutter)
**Files:** Create `app/lib/miniapp/telegram_bridge.dart` (interface + `createTelegramBridge()` via conditional import), `app/lib/miniapp/telegram_bridge_web.dart` (`dart:js_interop` on `window.Telegram.WebApp`), `app/lib/miniapp/telegram_bridge_stub.dart` (no-op, empty initData), `app/lib/miniapp/miniapp_auth.dart`, `app/lib/miniapp/miniapp_router.dart`, `app/lib/miniapp/miniapp_app.dart`, `app/lib/miniapp/boot_screen.dart`, `app/lib/miniapp/landing_screen.dart`, `app/lib/main_owner_bot.dart`, `app/lib/features/owner/owner_routes.dart`, `app/tool/run_web_owner_bot_sample.cmd`, tests under `app/test/miniapp/`. Modify `app/lib/router.dart` (use `ownerRoutes()` for the `/owner` block — no behaviour change), `app/web/index.html` (add `<script src="https://telegram.org/js/telegram-web-app.js"></script>` before `flutter_bootstrap.js`), the four ARB files.

**Interfaces — Consumes:** T1's HTTP contract (`telegram-webapp-login`, body `{init_data}`, result `status` `owner|visitor|invalid`).
**Produces:**
```dart
abstract class TelegramBridge {
  String get initData;            // '' outside Telegram
  String? get languageCode;       // initDataUnsafe.user.language_code
  void ready(); void expand();
  void setBackButtonVisible(bool visible);
  void onBackButton(void Function() callback);
}
final telegramBridgeProvider = Provider<TelegramBridge>((ref) => createTelegramBridge());

sealed class MiniAppSignIn {}
class MiniAppOwner extends MiniAppSignIn { MiniAppOwner({required this.language, this.fullName}); final String language; final String? fullName; }
class MiniAppVisitor extends MiniAppSignIn { MiniAppVisitor({required this.language}); final String language; }
/// Calls telegram-webapp-login, verifies the OTP hash for owners. Sample backend: owner, language from Telegram or 'ru'.
final miniAppSignInProvider = FutureProvider<MiniAppSignIn>(...);

List<RouteBase> ownerRoutes();          // the existing '/owner' GoRoute tree, moved verbatim
final miniAppRouterProvider = Provider<GoRouter>(...);   // '/', '/landing', ...ownerRoutes(); '/home' redirects to '/owner'
class OwnerMiniApp extends ConsumerWidget {}              // MaterialApp.router, same theme/locales as ActraApp
```
Boot (`/`): watches `miniAppSignInProvider`; owner → `SessionController.setLanguage(language)` then `signIn(fullName ?? l.ownerPanelDefaultName)` (needed: repositories key on `userName`), then `go(requested ?? '/owner')`; visitor → `setLanguage` then `go('/landing')`; invalid/error → landing with a retry line. Onboarding is never shown. Telegram BackButton visible when `router.canPop()`, pressing it pops.
Landing (`/landing`): Actra name, one-paragraph pitch (from `site/index.html`: book courts and pitches, join games, find players, tournaments in Tashkent, Almaty and Astana), "the app is coming soon", "venue owners manage their venue right here — ask Actra to connect your venue". New ARB keys (all four files): `miniLandingTitle`, `miniLandingPitch`, `miniLandingSoon`, `miniLandingOwners`, `miniSigningIn`, `miniSignInFailed`, `ownerPanelDefaultName`.

- [x] **Step 1: failing tests** `app/test/miniapp/miniapp_test.dart` with a fake `TelegramBridge` and overridden `miniAppSignInProvider`:
  - `owner sign-in lands on the owner venues list` (finds `OwnerVenuesScreen`)
  - `visitor lands on the landing page in the visitor's language` (language `uz` → Uzbek `miniLandingTitle`)
  - `invalid sign-in shows the landing page with the failure line`
  - `deep link /owner/v1/dashboard opens after sign-in` (initial location `/owner/v1/dashboard`, sample backend → `OwnerDashboardScreen`)
  - `/home redirects to /owner`
  - `Telegram back button pops from calendar to venues` (fake bridge records visibility true on calendar, invoking callback returns to `OwnerVenuesScreen`)
  - existing router tests keep passing after `ownerRoutes()` extraction (no edits to them).
- [x] **Step 2:** `cd app && flutter test test/miniapp` → FAIL.
- [x] **Step 3:** implement per Interfaces; `main_owner_bot.dart` mirrors `main.dart` (prefs, `initializeDateFormatting`, `Supabase.initialize` when `AppConfig.hasBackend`) and runs `OwnerMiniApp` after `bridge.ready(); bridge.expand();`. Keep `city_locator.dart` / geolocator out of the mini app import graph if it breaks the web build (check with Step 5). `run_web_owner_bot_sample.cmd` mirrors `run_web_sample.cmd` with `-t lib/main_owner_bot.dart` and port arg.
- [x] **Step 4:** `flutter test` (all) → pass; `flutter analyze` → no issues.
- [x] **Step 5:** `flutter build web -t lib/main_owner_bot.dart --dart-define-from-file=env/dev.json` → succeeds (record output size of `build/web/main.dart.js`).
- [x] **Step 6:** commit `M9 T2: owner mini app shell (Telegram bridge, sign-in, landing, shared owner routes)`.

### Task 3: Weekly report data (SQL)
**Files:** Create `supabase/migrations/20261129100000_owner_reports.sql`, `supabase/tests/owner_reports.test.mjs`.
**Produces:**
- table `app.owner_report_log (owner_id uuid references auth.users on delete cascade, week_start date, status text check (status in ('sending','sent','failed')), detail text, updated_at timestamptz default now(), primary key (owner_id, week_start))`; no grants to anon/authenticated.
- `app.owner_weekly_report(p_week_start date) returns jsonb` — array, one element per owner in `venue_owners` whose `profile_contacts.telegram_user_id` is not null, profile not deleted, and with **no** log row for `p_week_start` (or a row with status `sending` older than 30 min): `{owner_id, telegram_user_id, language, venues: [{venue_id, name_uz, name_ru, name_en, currency, bookings, revenue, prev_bookings, prev_revenue}]}` where the numbers come from `app.owner_dashboard(owner_id, venue_id, null, from, to)` for `[p_week_start, p_week_start+6]` and the week before.
- `app.owner_report_claim(p_owner uuid, p_week_start date) returns boolean` — inserts/refreshes a `sending` row only if none is `sent`/`failed`/fresh `sending`; true when this caller won.
- `app.owner_report_finish(p_owner uuid, p_week_start date, p_status text, p_detail text)`.
- `public.owner_weekly_report_service(date)`, `public.owner_report_claim_service(uuid, date)`, `public.owner_report_finish_service(uuid, date, text, text)` — security definer wrappers, `execute` granted to `service_role` only.
- `app.job_settings (key text primary key, value text)` (no grants) and `app.run_owner_report()` that `net.http_post`s to `job_settings['owner_report_url']` with header `x-actra-cron-secret: job_settings['owner_report_secret']`; scheduled `actra-owner-weekly-report` at `0 4-18 * * 1`, guarded like `20261122100400_jobs.sql` (skip when `pg_cron`/`pg_net` unavailable; skip the HTTP call when settings are missing).

- [x] **Step 1: failing tests** in `owner_reports.test.mjs` (fixtures from `helpers/fixtures.mjs`; week of `2026-11-23`):
  - `report numbers equal owner_dashboard for the same weeks` (bookings app + walk-in, paid revenue; a `cancelled` booking and an `unverified` one present to prove the status rule)
  - `owner without telegram id is left out`; `deleted owner is left out`; `admin without venue_owners row is left out`
  - `owner with two venues gets both, each with its own currency` (one UZS city venue, one KZT city venue)
  - `claim is won once; a second claim the same week returns false; claim after sent returns false`
  - `stale sending row (>30 min) can be claimed again`; `owner with a log row is not listed again`
  - `service wrappers are not executable by authenticated`
- [x] **Step 2:** `npm test` → FAIL. **Step 3:** write the migration. **Step 4:** `npm test` → all pass.
- [x] **Step 5:** commit `M9 T3: weekly owner report data, claim log and Monday job`.

### Task 4: Report texts, sender, `owner-weekly-report` function
**Files:** Create `supabase/functions/_shared/owner_report_texts.ts`, `supabase/functions/_shared/owner_report_core.ts`, `supabase/functions/_shared/owner_report_core.test.ts`, `supabase/functions/owner-weekly-report/index.ts`. Modify `http.ts` (`handleOwnerReportRequest`), `supabase_deps.ts` (`makeReportDeps`), `config.toml` (`verify_jwt = false`).
**Consumes:** T3 service RPCs.
**Produces:**
```ts
export type ReportVenue = { venue_id: string; name_uz: string|null; name_ru: string|null; name_en: string|null; currency: 'UZS'|'KZT'; bookings: number; revenue: number; prev_bookings: number; prev_revenue: number };
export type ReportOwner = { owner_id: string; telegram_user_id: number; language: string|null; venues: ReportVenue[] };
export function changeLabel(current: number, previous: number, language: Language): string; // '+12%', '−5%', new-word, '–'
export function formatOwnerReport(owner: ReportOwner, weekStart: string, language: Language): string;  // HTML parse mode, names escaped
export interface ReportDeps { report(weekStart: string): Promise<ReportOwner[]>; claim(ownerId: string, weekStart: string): Promise<boolean>; finish(ownerId: string, weekStart: string, status: 'sent'|'failed', detail?: string): Promise<void>; telegram: { sendReport(chatId: number, html: string, panelUrl: string, buttonText: string): Promise<{ ok: true } | { ok: false; permanent: boolean; detail: string }>; setMenuButton(chatId: number, text: string, url: string): Promise<void> }; panelUrl: string; now(): Date }
export function previousWeekStart(now: Date): string;   // Monday of last week, UTC+5 wall clock, 'YYYY-MM-DD'
export async function runOwnerReport(deps: ReportDeps, opts: { weekStart?: string; onlyOwner?: string; dryRun?: boolean }): Promise<{ sent: number; failed: number; skipped: number; previews?: string[] }>;
```
Venue name: the owner's language field (`name_uz` for uz, `name_ru` for ru and kk, `name_en` for en), falling back to any non-null name. Money formatting: thousands separated by a thin space, then currency code (`1 250 000 UZS`). HTTP: `POST` with header `x-actra-cron-secret` equal to env `OWNER_REPORT_SECRET` (else 401); body `{week_start?, only_owner?, dry_run?}`; dry run formats but sends and logs nothing.

- [x] **Step 1: failing tests** `owner_report_core.test.ts`:
  - `changeLabel: 120 vs 100 → +20%`, `95 vs 100 → −5%`, `5 vs 0 → new word per language`, `0 vs 0 → –`
  - `formats one venue in each of uz/ru/kk/en` (week range line, venue name, bookings and revenue with change labels, no total line)
  - `two venues same currency → one total line`; `UZS + KZT venues → two total lines, no mixed sum`
  - `escapes HTML in venue names`
  - `previousWeekStart(2026-11-30T04:00Z) → 2026-11-23`; `(2026-11-29T18:59Z, a Sunday 23:59 local) → 2026-11-16`
  - `runOwnerReport sends once per owner and finishes as sent`; `second run sends nothing` (claim false); `permanent refusal finishes failed`; `transient failure leaves it retryable (finish not called with failed)`; `dryRun returns previews, calls neither claim nor send`; `onlyOwner limits to one owner`; `sets the owner's menu button after a successful send`
- [x] **Step 2:** FAIL. **Step 3:** implement; add report texts in four languages to `owner_report_texts.ts` (title "Weekly report", range, "Bookings", "Revenue", "Total", new-word, button "Open venue panel"). **Step 4:** `npm test` → pass.
- [x] **Step 5:** commit `M9 T4: weekly owner report sender and owner-weekly-report function`.

### Task 5: Bot entry points
**Files:** Modify `supabase/functions/_shared/login_core.ts` (`handleUpdate`, `Deps`), `bot_texts.ts`, `login_core.test.ts`, `supabase_deps.ts`.
**Produces:** `Deps` gains `owners: { byTelegram(telegramUserId: number): Promise<{ language: string | null } | null> }` (owner = linked, not deleted, has `venue_owners` row) and `panelUrl: string` (env `OWNER_PANEL_URL`, may be empty); `Telegram` gains `setMenuButton(chatId, text, url)`. `BotTexts` gains `panelIntroOwner`, `panelIntroVisitor`, `panelButton`.
Behaviour: `/panel` → owner: `panelIntroOwner` + inline keyboard `[[{text: panelButton, web_app: {url: panelUrl}}]]`, and `setMenuButton`; non-owner: `panelIntroVisitor` + the same button (opens the landing page). `/start` with no token → owner: as `/panel`; others: unchanged `openApp` text. Empty `panelUrl` → fall back to today's texts with no button. Login flow unchanged.
- [x] **Step 1: failing tests** in `login_core.test.ts`: `/panel from an owner sends the web_app button in the owner's language and sets the menu button`; `/panel from a non-owner sends the visitor text with the button`; `/start without token from an owner offers the panel`; `/start without token from a stranger still sends openApp`; `no panelUrl → no button`; all existing login tests unchanged and passing.
- [x] **Step 2:** FAIL. **Step 3:** implement. **Step 4:** `npm test` → pass.
- [x] **Step 5:** commit `M9 T5: /panel and owner menu button in the bot`.

### Task 6: Build, tunnel, panel URL, scheduling wiring, live check
**Files:** Create `app/tool/build_owner_panel.cmd` (`flutter build web -t lib/main_owner_bot.dart --release --dart-define-from-file=env/dev.json --output build/owner_panel`; if Flutter 3.32's `build web` lacks `--output`, copy `build/web` to `build/owner_panel` after the build), `supabase/scripts/panel-url.mjs`, `supabase/scripts/serve-panel.mjs`, `supabase/scripts/e2e-owner-bot.mjs`. Modify `supabase/scripts/deploy.mjs`.
- `panel-url.mjs <https-url>`: saves `OWNER_PANEL_URL` to `.env`, sets it as a function secret, calls `setMyCommands` (adds `/panel` with a description per language via `language_code`), and re-sets the menu button for every owner chat that already has one (owners from `owner_weekly_report_service`-style query: `venue_owners` + linked telegram id).
- `serve-panel.mjs [--port 5690]`: serves `app/build/owner_panel` (static, correct MIME for `.wasm`/`.js`, SPA fallback to `index.html`) and starts `cloudflared tunnel --url http://localhost:<port>`; reads the `https://*.trycloudflare.com` URL from its output and runs `panel-url.mjs` with it; prints the URL. Stops both on Ctrl+C. Fails with a clear message when `cloudflared` is not on PATH (install: `winget install Cloudflare.cloudflared`, **founder's yes first**).
- `deploy.mjs`: deploy the two new functions; push secrets `OWNER_REPORT_SECRET` (generate + save to `.env` if missing, like `TELEGRAM_WEBHOOK_SECRET`) and `OWNER_PANEL_URL` (when set); upsert `app.job_settings` (`owner_report_url` = `${SUPABASE_URL}/functions/v1/owner-weekly-report`, `owner_report_secret`) via the existing `sql()` helper.
- `e2e-owner-bot.mjs`: creates a throw-away owner + venue + linked fake Telegram id (pattern of `e2e-owner.mjs`), signs initData with the bot token, calls `telegram-webapp-login` (expects `owner`), exchanges the hash, calls `owner_calendar` and `owner_create_walk_in` as that owner, calls `telegram-webapp-login` with a stranger id (expects `visitor`) and with a 2-day-old auth_date (expects `invalid`), calls `owner-weekly-report` with `{dry_run: true, only_owner}` and checks the preview mentions the venue, then deletes everything it made. Never messages real owners.
- [x] Steps: write each script; `node --check` each; run `build_owner_panel.cmd` → `app/build/owner_panel/index.html` exists; run `serve-panel.mjs --no-tunnel` locally and load `http://localhost:5690` in the preview browser (sample build) → landing/owner shell renders. Commit `M9 T6: owner panel build, tunnel and URL scripts, deploy wiring, live check`.

### Task 7: Review and walkthrough
- [x] Whole-branch review in two halves (backend: T1/T3/T4/T5/T6 scripts; app: T2) by fresh `code-reviewer` agents per `superpowers:requesting-code-review`; fix wave; re-review until clean.
- [x] Walkthrough in sample mode via preview `actra-owner-bot`: owner list → calendar → walk-in booking → block → booking details cancel → hours → prices → dashboard; landing page in uz/ru/kk/en; screenshots kept under `.superpowers/` (git-ignored).
- [x] Full suites: `npm test`, `flutter test`, `flutter analyze` → record numbers.

### Task 8: Go-live test (only on the founder's go)
- [ ] Founder's yes to: install `cloudflared` (winget download), deploy (`node scripts/deploy.mjs migrations` then `node scripts/deploy.mjs functions` or the script's equivalent), changing the bot's commands/menu.
- [ ] Deploy; `node scripts/e2e-owner-bot.mjs` passes and cleans up; `e2e-owner.mjs` still passes.
- [ ] `build_owner_panel.cmd` with live env; `node scripts/serve-panel.mjs` → tunnel URL set.
- [ ] Founder opens `/panel` on their phone (their account must be an owner of a venue — founder decides which, or assigns one in the app's admin screen), checks A10; then a dry-run report for the founder only (`only_owner`), then one real send to the founder only.

## 6. Verification
- `cd supabase && npm test`
- `cd app && flutter test && flutter analyze`
- `cd app && flutter build web -t lib/main_owner_bot.dart --dart-define-from-file=env/dev.json`
- `node supabase/scripts/e2e-owner-bot.mjs` (live, after deploy)

## 7. Rollback
All changes are additive (new entry point, new edge functions, new migration with a new table and job). Rollback = unschedule the cron job, drop the sent-log table, delete the two functions, reset owners' menu buttons to default; the app is untouched.

## Blockers
| Task | Reason | Question / needed | Since |
|---|---|---|---|

## Revisions
- 2026-11-28: requirement drafted (approach A chosen by founder: reuse Flutter owner screens as a separate web build).
- 2026-11-28: requirement approved by founder; non-owners get an Actra landing page (founder). Plan (sections 4–5) drafted.
- 2026-11-28: plan approved, subagent-driven execution chosen (founder). Waves ran one at a time (SDD forbids parallel implementers). Final fix wave added migration 20261129110000_owner_reports_fix.sql (finish returns boolean, Monday-only week, cron `0 4-20 * * 1`).

## Result
**Delivered** on branch `owner-bot` (worktree `D:\actra\.worktrees\owner-bot`); not merged, not pushed, nothing deployed:
- T1 `telegram-webapp-login`: initData HMAC check, 24 h max age, ≤ 60 s future skew, session only for owners (75296b5).
- T2 mini app entry `app/lib/main_owner_bot.dart` + `app/lib/miniapp/`: Telegram bridge, boot, landing page, shared `ownerRoutes()`, BackButton (fec22e1, 38bca6b).
- T3 migration 20261129100000_owner_reports.sql: report data from `owner_dashboard`, claim log, service RPCs, Monday job driven by `app.job_settings` (4600833).
- T4 `owner-weekly-report`: uz/ru/kk/en texts, claim → send → finish (3fa91d6).
- T5 bot `/panel`, bare `/start` offer for owners, per-chat menu button (9a7a761).
- T6 `build_owner_panel.cmd` (Telegram script injected only into the panel build), `panel-url.mjs`, `serve-panel.mjs` (`--point-bot` gated), `deploy.mjs` wiring (`jobs` opt-in arming, `--disarm`), `e2e-owner-bot.mjs` (1ad5e59, 92018b1, 07a22e6).
- Final fix wave after a two-half whole-branch review, re-review clean (5bfbdee, fab54e4, f093cd7, f20f377, 8acf80f, 5075587). It caught a real launch bug: go_router asserted on Telegram's slash-less `#tgWebAppData=…` fragment; fixed and tested.

**Checks run by the lead, 2026-11-28:** `ACTRA_TEST_PG_PORT=54339 npm test` → 613 pass, 0 fail (baseline 534). `flutter test` → 874 pass (baseline 850). `flutter analyze` → no issues. `app\tool\build_owner_panel.cmd` → `app/build/owner_panel` built (main.dart.js 3,449,528 bytes; Telegram script present in the panel's index.html, absent from `app/web/index.html`). Sample-mode walkthrough at 400×800 (preview `actra-owner-bot`, port 5691): owner list → calendar → manual booking saved → slot blocked → dashboard → hours & prices → landing page.

**Gaps (not verified):** nothing has run against the live project or inside a real Telegram client (A2 live, A9 live, A10 belong to T8). The uz/kk texts now use the app's vocabulary but no native speaker has read them. The Supabase/Telegram wiring in `supabase_deps.ts` is covered only by `e2e-owner-bot.mjs` (T8); the pg_cron/pg_net blocks cannot run in the test Postgres.

**Known small leftovers (deferred):** the back arrow on the owners list does nothing in the mini app; the failure page falls back to the device language, not ru; regional language tags (en-US) fall to ru; a report claimed by the 20:00 UTC run that fails transiently is not retried that week; the "sent but not recorded" log line can be a false alarm; the Flutter path is hard-coded in `build_owner_panel.cmd`; % rounding is asymmetric at exact halves.

**Follow-ups:** T8 go-live (below); move the panel to the VPS, run `panel-url.mjs` with the VPS address, and only then arm the reports; native-speaker check of the uz/kk texts.

### T8 go-live sequence
Each step needs the founder's go. Arming the reports and pointing the bot are separate gos. Run from `D:\actra\.worktrees\owner-bot\supabase` (or main after merge):
1. `node scripts/deploy.mjs migrations`: the two new migrations (the job is installed but does nothing until armed).
2. `node scripts/deploy.mjs functions`: generates OWNER_REPORT_SECRET, sets secrets, deploys functions; ends with "Monday reports are NOT armed".
3. `node scripts/e2e-owner-bot.mjs`: must end "OWNER BOT END TO END: PASSED"; then `node scripts/e2e-owner.mjs`.
4. `app\tool\build_owner_panel.cmd` (from `app`).
5. `winget install Cloudflare.cloudflared`: a download, needs the founder's yes.
6. `node scripts/serve-panel.mjs`: tunnel up, prints the URL, bot unchanged.
7. Separate go: `node scripts/panel-url.mjs https://<printed>.trycloudflare.com/` points every owner's menu button and `/panel` at the tunnel.
8. The founder makes their own account the owner of a test venue, sends `/panel` to @actraapp on their phone, and checks A10.
9. Separate go, only once the address is stable (VPS): `node scripts/deploy.mjs jobs` arms the Monday reports (`jobs --disarm` undoes it). Before that, send a dry-run report for the founder only: `owner-weekly-report` with `{dry_run: true, only_owner}`.

### T8 progress (2026-11-28, founder's go "Yes, deploy and test")
- [x] Step 1 `deploy.mjs migrations`: applied 20261129100000_owner_reports.sql and 20261129110000_owner_reports_fix.sql.
- [x] Step 2 `deploy.mjs functions`: five functions deployed (incl. telegram-webapp-login, owner-weekly-report); printed "Monday reports are NOT armed".
- [x] Step 3 `e2e-owner-bot.mjs` → "OWNER BOT END TO END: PASSED", 0 leftovers; `e2e-owner.mjs` → "OWNER AND ADMIN END TO END: PASSED", 0 leftovers.
- [x] Step 4 panel built against the live backend (main.dart.js 3,449,528 bytes).
- [x] Step 5 `cloudflared` 2026.11.2 installed by winget (`C:\Program Files (x86)\cloudflared`; not on this shell's PATH until a new terminal opens).
- [x] Step 6 `serve-panel.mjs` running; public address serves the panel (page, main.dart.js and deep paths return 200; outside Telegram it shows the landing page with "couldn't sign you in", as expected). First load took ~30 s uncompressed, so serve-panel now gzips text assets and answers ETag revalidation with 304: main.dart.js 990,874 bytes in 3.2 s through the tunnel (was 3,449,528 bytes in 12.6 s).
- [x] Step 7 (founder's go "Yes, point the bot"): `panel-url.mjs https://vacations-mesa-changed-effective.trycloudflare.com/` set OWNER_PANEL_URL (.env + function secret) and added /panel to the bot's commands (default, uz, ru, kk, en); 0 owner chats were linked, so no menu buttons changed (dry run first, same result).
- [ ] Step 8 founder phone test. [ ] Step 9 arm reports (separate go, after VPS).

## Handoff
T0–T7 are built, reviewed (per task, then a two-half whole-branch review and a fix wave with a clean re-review) and verified locally on branch `owner-bot` in `D:\actra\.worktrees\owner-bot`. Not merged, not pushed, not deployed. Next action: founder go for T8, following the go-live sequence in Result; arming the reports and pointing the bot are separate gos. Backend tests must run with `ACTRA_TEST_PG_PORT=54339` (plain `npm test` silently runs nothing on this PC). SDD ledger with every ruling: `.superpowers/sdd/2026-11-28-actra-owner-mini-app-xl/progress.md` (git-ignored).
