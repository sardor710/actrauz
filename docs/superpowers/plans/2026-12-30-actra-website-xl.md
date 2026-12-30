# Actra Website — XL Plan

> Managed by `/vibe`. This file is the single spec and progress tracker. Execute with `superpowers:executing-plans`. Update the markers and Progress block on every state change.

## Progress
| Status | Wave | Done | Last updated | Next action |
|---|---|---|---|---|
| Built and checked, waiting for the user | 6 | 8/8 tasks | 2026-12-30 | User looks at the site and decides on merge/push; publishing is a separate yes |

Status values: `Draft – requirement` → `Draft – plan` → `Executing` → `Done` | `Done – partial` | `Blocked`
Markers: `[ ]` pending · `[~]` in progress · `[x]` done (+evidence) · `[!]` blocked (+reason) · `[-]` dropped

## 1. Requirement

**Goal:** Turn `actra.uz` from one landing page into a high-end, animated website that tells Actra's story by scrolling, so venue owners ask to be connected and players look forward to the app.

**Asked for by the user (2026-12-30)**
- Study real sites: Playo, Hudle, PlaySpots and similar.
- Three top menu buttons: For players, For venue owners, About us.
- Behind each button: images and different app screens that describe the app.
- Animations and transitions everywhere, "story mode", high-end look.
- Use different UI and frontend skills.
- Story mode means a **scroll story** (chosen over tap-through slides).

**Deliverables**

1. **Opening page (`/`)** — short: one full-screen action photo, one large line, two ways in (players, venue owners), the three cities, "the app is coming soon". *My call: the logo leads here, so the first visit has a beginning before the visitor picks a side.*
2. **For players (`/players`)** — one evening, in seven chapters. A phone stays in view and its screen changes with each chapter.

   | # | Chapter | Actra screen |
   |---|---|---|
   | 1 | "Who's in tonight?" | Home |
   | 2 | Find a court | Venues list, venue page |
   | 3 | Pick a time, pay at the venue | Slot picker, booking summary |
   | 4 | Fill the last spot | Open game, Game Request |
   | 5 | Play people at your level | Player profile: level, reliability |
   | 6 | The final score | Score, rating, leaderboard |
   | 7 | Go bigger | Tournament and bracket |
   | End | The app is coming soon | Link to the bot |

3. **For venue owners (`/owners`)** — one day at a venue, in six chapters.

   | # | Chapter | Actra screen |
   |---|---|---|
   | 1 | The paper schedule and the ringing phone | Illustrated paper schedule |
   | 2 | The paper turns into one calendar | Booking calendar |
   | 3 | A walk-in takes the 19:00 slot, so the app can't sell it again | New booking form |
   | 4 | Your hours, your prices | Hours and price rules |
   | 5 | See how the month is going | Dashboard |
   | 6 | All of it inside Telegram | Owner panel in Telegram |
   | End | Connect my venue | Button to the bot |

4. **About us (`/about`)** — why Actra exists (games arranged in chat groups, schedules on paper), an animated map of Tashkent, Almaty and Astana, the five sports, what we promise (we do not sell your data, pay at the venue, one hour never sold twice), contact `@actraapp`.
5. **Shared parts** — menu with language switch, mobile menu, page-to-page transitions, footer with contact, privacy policy and account deletion.
6. **Real app screens** captured from the current app with sample data, in each of the four languages.
7. **Image credits file** listing the source and licence of every photo.

**What the other sites taught us**
- Hudle: full-screen action hero, sections that slide over each other, app cards floating on photos, court lines as decoration. Closest to the wish.
- Playtomic: players/clubs menu and one bold brand shape used everywhere.
- PlaySpots: one huge line on dark, then a map of cities.
- Playo: a booking directory, little story.
- They lean on large numbers and testimonials. Actra has none yet, so the story and the product carry the page.
- We take ideas only: no text, photos, logos or layouts are copied.

**Approaches considered**

| Approach | For | Against |
|---|---|---|
| **Scroll story (chosen by the user)** | Most high-end; works on computers and phones; room to explain | More work to keep smooth on cheap phones |
| Tap story (full-screen slides) | Familiar and quick on phones | Weak on computers; little room to explain |

**Constraints**
- Four languages (uz, ru, kk, en) with no mixed-language screens. The chosen language follows the visitor across pages. Old links such as `actra.uz/#ru` keep working.
- Every claim matches what the app does today. No invented customers, numbers, team members, reviews or store badges. Sample data is labelled as an example.
- `Connect my venue` keeps opening `https://t.me/actraapp?start=venue_<language>`.
- `privacy.html` and `delete-account.html` keep their addresses and text.
- Light on the phone: at most 1.5 MB to first view of a page, later images load as the visitor approaches them.
- People who turn animations off, and browsers without the newer effects, get the full content in a calm version.
- Readable contrast, keyboard access, no trapped scrolling.
- The font must cover Kazakh letters; Manrope does not.
- Free-licence photos only, stored on our own server. No trackers, no cookies, no outside scripts.
- The repository is public: no secrets, no private contact details.
- Brand stays Actra green and lime.
- `.claude/launch.json` has the user's own edits and is not touched.

**Non-goals**
- Changes to the app, bot, database or owner panel.
- Booking on the website, a blog, prices for owners, store links.
- A new logo. The Actra wordmark is used as it is today.
- Finishing the legal text or opening the site to search engines.
- Video filming.

**Assumptions**
- Main aim today: owners tap `Connect my venue`; second: players remember Actra until launch.
- Stock photos show generic players, not Actra customers, and are not presented as such.
- Uzbek and Kazakh texts are written by Claude and still need a native check.

- The new pages do not say "no ads": the app has a banner feature that admins can point at any web address (spec §12.4). The privacy page still says it; that is for the legal review.

**Open questions:** none that block the plan. If the user wants people or a founding story on About us, they must supply the facts.

## 2. Acceptance
| ID | Criterion (verifiable) | Mode (auto/manual) | Check |
|---|---|---|---|
| A1 | `/`, `/players`, `/owners`, `/about`, `/privacy.html`, `/delete-account.html` open, with no broken link or missing image | auto | link and asset check script |
| A2 | Every text exists in all four languages and the language survives moving between pages | auto | text check script + browser run |
| A3 | No sideways scrolling at 360, 768, 1280 and 1920 px wide, in four languages | auto | browser measurement |
| A4 | `Connect my venue` opens the bot with the page's language | auto | link check in four languages |
| A5 | Each page needs at most 1.5 MB for its first view and calls no outside server | auto | browser network list |
| A6 | With animations turned off, every chapter's text and picture is visible | auto + manual | browser run with reduced motion |
| A7 | Scrolling the story stays smooth: at least 50 frames per second on average with a 4× slowed processor | auto | performance trace |
| A8 | No serious accessibility problem | auto + manual | automated audit + keyboard walk-through |
| A9 | Each chapter shows its own Actra screen, in the language of the page | manual | screenshots per chapter |
| A10 | An independent design review finds no blocking problem and does not judge the pages generic | manual | `ui-finish-gate-reviewer` report |

Manual spot checks: the user opens all pages on their own phone and approves the look **before** anything goes live.

## 3. Anti-drift
- **Primary objective:** a visitor feels they are on a premium product site and, by the end of each page, can say what Actra does for them.
- **Proxy signals (not success by themselves):** the number of animations, passing checks, small file size, resemblance to Hudle.
- **Intended scope:** the `site/` folder, its images and this plan.
- **Completion target:** full delivery, tested on this PC. Commit, push and publishing on `actra.uz` each need the user's yes.

## 4. Modules and skill map

**Architecture:** Plain static pages, no framework. Each page's HTML holds its Russian text, so it works before scripts run; a small script swaps the language. Chapters are ordinary sections with their own picture; a second script gathers those pictures into one pinned phone and reports scroll progress to CSS. Without that script, or with animations off, the pictures simply stay in their chapters. `site/` stays exactly what the VPS serves; tools and tests live outside it in `site-tools/`.

**Tech:** HTML, CSS (sticky positioning, custom properties, cross-page view transitions), vanilla JS. Dev-only: Node 24, `playwright-core` with the installed Chrome, `axe-core`, `subset-font`, the installed ffmpeg.

**Design direction — "one line".** A single lime line runs through the whole site: the flight of a ball on the opening page, court markings under the players' evening, the grid of the owners' calendar, the route between the three cities. It draws itself as the visitor scrolls. This is Actra's own brand shape, so the site does not look like a template.
- Type: **Onest** (OFL; checked: it has every Kazakh and Uzbek letter used). Headlines very large and tight, body 17–19 px.
- Colour: night court `#06263b`, ink `#1d2a2f`, Actra green `#10b560`, lime `#c8f542` for the line and main buttons only, chalk `#f1f3f2`.
- Time of day carries the story: players go from sunset to floodlights; owners from morning to closing time.
- Motion: movement follows the finger; nothing plays for longer than 0.7 s by itself; no scroll-jacking.
- Avoid: gradient blobs, glass cards, icon-in-circle feature grids, fake counters, fade-up on every element.

| Module | Outcome | Skill / agent (role) | Write scope | Depends on |
|---|---|---|---|---|
| M1 Foundation | Test tools, font, colours, language switch, menu, footer, page transitions | `ux-architect` (support), `frontend-developer` (owner) | `site-tools/`, `site/assets/{css/base.css,js/i18n.js,js/nav.js,i18n/common.js,fonts/}` | – |
| M2 App screens | 16 real screens × 4 languages | `agent_direct` (owner), `evidence-collector` (verifier) | `site-tools/capture/`, `site/assets/screens/` | M1 |
| M3 Photos | About 8 free-licence photos, cropped, credited | `ui-designer` (owner) | `site/assets/photos/`, `site/assets/CREDITS.md` | M1 |
| M4 Players story | Scroll engine and the full players page | `ui-designer` (support), `frontend-developer` (owner) | `site/players.html`, `site/assets/{js/story.js,css/story.css,css/players.css,i18n/players.js}` | M2, M3 |
| **Look check** | **User sees the players page and approves the style, before the other pages are built** | user | – | M4 |
| M5 Owners story | The owners page | `frontend-developer` (owner) | `site/owners.html`, `site/assets/{css/owners.css,i18n/owners.js}` | Look check |
| M6 Opening and About | The opening page and About us with the map | `frontend-developer` (owner) | `site/index.html`, `site/about.html`, `site/assets/{css/home.css,css/about.css,js/map.js,i18n/home.js,i18n/about.js}` | Look check |
| M7 Finishing touches | The lime line, page transitions and small delights tuned as one | `whimsy-injector` (support), `frontend-developer` (owner) | `site/` | M5, M6 |
| M8 Review | Evidence for A1–A10 | `accessibility-auditor`, `performance-benchmarker`, `i18n-engineer`, `ui-finish-gate-reviewer` (verifiers) | reports only | M7 |

Gaps (no fitting skill): native Uzbek and Kazakh proofreading. It needs a person.

Waves (at most 2 parallel units, separate files; parallel agents use their own worktrees):
- Wave 1: M1, and the T2 probe (first step of M2)
- Wave 2: M2 ‖ M3
- Wave 3: M4, then **stop for the look check**
- Wave 4: M5 ‖ M6. `base.css`, `story.js`, `story.css`, `i18n.js`, `nav.js` and `common.js` are frozen; a needed change goes to the lead.
- Wave 5: M7
- Wave 6: M8, one targeted repair round, delivery

**Global constraints:** everything under Constraints in section 1. Also: work in worktree `D:\actra\.worktrees\website`, branch `website`, with local commits there. Merging into `main`, pushing and publishing wait for the user's yes.

**Downloads this plan approves** (nothing else without asking): Onest font 0.2 MB from the google/fonts repository; about 8 Unsplash photos, 10 MB in total before cropping; dev tools from npm: `playwright-core` 1.66.1 (14 MB), `axe-core` 4.14.1 (3 MB), `subset-font` 2.10.0 and its dependencies. Dev tools are never served to visitors.

**Review focus** (each has a test in the task named)
1. Visitor opens `/owners#kk`, then the menu → next page must still be Kazakh (T1).
2. Browser blocks storage → language still works from the address or browser setting, no error (T1).
3. Very fast scroll, or a jump with End/Home → the phone shows the screen of the chapter in view, never a blank one (T4).
4. Phone turned sideways, or a 360×640 screen → text and phone do not cover each other (T4).
5. A screen image fails to load → its description shows and the text still makes sense (T4).

## 5. Tasks

### T1 — Foundation (wave 1, M1)
**Produces** (used by every page):
- `window.Actra.add(dict: {uz,ru,kk,en: Record<string,string>})`, `Actra.lang(): 'uz'|'ru'|'kk'|'en'`, `Actra.setLang(code)`, `Actra.t(key): string`; event `actra:lang` on `document` after each change.
- Markup: `data-t="key"` for text, `data-t-alt="key"` for image descriptions, `data-screen="name"` → `assets/screens/<lang>/<name>.webp`, `data-bot="venue"` → `https://t.me/actraapp?start=venue_<lang>`.
- Language order: address hash, saved choice (`localStorage` key `actra-lang`), browser language, `ru`.
- Language before first paint: a small inline script in `<head>` sets `<html lang>`; if it is not Russian the text stays hidden until the translated text is in place, for at most 1 second.
- `site-tools/serve.mjs`: `serve({port = 0, host = '127.0.0.1'}): Promise<{url, close}>`; finds files in the same order as the VPS (`path`, `path.html`, `path/`, else 404). Port 0 takes a free one, so parallel runs do not clash.
- Tests: one browser test file per page, `site-tools/test/<page>.browser.mjs`, with shared helpers in `test/helpers.mjs`. Commands: `npm test` (static), `npm run test:browser [page]`, `test:weight`, `test:a11y`.

- [x] Create the worktree. Evidence: `D:/actra/.worktrees/website`, branch `website` from cbadb9a.
- [x] Write `site-tools/test/static.test.mjs`: every `data-t` key exists and is non-empty in four languages; no unused keys; every local `href`/`src` exists; header and footer are identical on all four pages; no resource loaded from another server (links to `t.me/actraapp` and the share tags `og:url`, `og:image` are allowed); every character in the texts exists in the font; no "Playo", "Hudle", "Playtomic" or "PlaySpots" in `site/`. Run → fails, files missing.
- [x] Write `serve.mjs`, `test/helpers.mjs` and `test/shell.browser.mjs`: review-focus 1 and 2; `/players#uz` never shows a Russian word, checked from the first painted frame; `/#ru`, `/#uz`, `/#kk`, `/#en` open in that language; language switch keeps the page; mobile menu opens, closes with Escape and returns focus; menu marks the current page. Run → fails.
- [x] Write `test:weight` (bytes for the first view, other servers contacted) and `test:a11y` (axe on all pages in four languages). Verify: each reports a failure on a deliberately bad test page.
- [x] Add the Onest variable font as subset `site/assets/fonts/Onest.woff2` (Latin, Cyrillic, Kazakh, `ʻ ʼ`) with its licence. Verify: at most 90 KB, character test passes.
- [x] Build `base.css` (tokens above, type scale, buttons, focus style, menu, footer), `i18n.js`, `nav.js`, `common.js`, and the four page shells `index.html`, `players.html`, `owners.html`, `about.html` with title, description and share image. Privacy and account-deletion pages stay unchanged.
- [x] Turn on page transitions with `@view-transition { navigation: auto }`; the wordmark and menu stay still while the page changes.
- [x] Verify: all four test commands pass. Commit.
- Evidence: static 16/16, shell 11/11, tools 2/2 (both checks proven to fail on a bad page), accessibility clean on 4 pages × 4 languages, 49 KB per shell page, Onest 33 KB.
- Ruling: privacy and deletion links carry the language with `data-doc`, menu links with `data-page`, always as `#<lang>`, so the language also survives blocked storage.

### T2 — App screens (wave 2, M2)
**Produces:** `site/assets/screens/<lang>/<name>.webp`, 780×1688, at most 70 KB each. Names: `home`, `venues`, `venue`, `slots`, `summary`, `game`, `request`, `profile`, `score`, `leaderboard`, `tournament`, `bracket`, `calendar`, `walkin`, `prices`, `dashboard`.

- [x] **Probe first (during wave 1).** The app draws on a canvas, `summary`, `score`, `walkin` and `prices` have no address of their own, and the language is not in the address. Try: one screen with an address, one bottom sheet, one Kazakh screen, and whether a reload keeps the sample sign-in. Turn on Flutter's accessibility layer to find buttons by name. If that is not reliable, render the screens from a Flutter test with the real fonts instead; if that fails too, shorten the list to the screens that work and tell the user before T4.
- [x] Look at the Kazakh probe: the app's font lacks some Kazakh letters, so words may mix two fonts. Show the user and let them decide; fixing the app is outside this plan.
- [x] Build the app with **no** project settings, so it uses sample data and cannot reach the live database. Verify: the built files do not contain the live project address.
- [x] Write `site-tools/capture/capture.mjs`: opens the build in Chrome at 390×844, signs in as the sample player or owner, walks to each screen in each language and saves it. No change to app code.
- [x] Add `test/screens.test.mjs`: 64 files, right size and weight. Run → passes.
- [x] Look at all 64 on a contact sheet: right language, no overflow, no test wording, no real person's phone number, no real business name. A screen that fails is retaken or replaced by a neighbouring one; report any that cannot be fixed without changing the app.
- [x] Commit.
- Evidence: 64 screens (16 × 4 languages), `screens.test.mjs` 4/4, merged as defae8c.
- Ruling: `request` shows the Game Request page, because `game` already has the join button.
- Known flaws: `tournament` shows a Manage button and a racket brand in uz, ru, en; `game` shows two free spots in ru while the chapter says one; `kk/bracket` and `kk/score` use Tashkent sample data; `dashboard` says App 1, walk-in 34. Retake `tournament` and `dashboard` before T5 to T7 use them.

### T3 — Photos (wave 2, M3)
**Produces:** `site/assets/photos/{hero,sunset-court,floodlights,five-a-side,racket,venue-morning,courts-above,city-night}.webp`, each in widths 800 and 1800 (`-800`, `-1800`), at most 90 KB and 260 KB.

- [x] Reuse suitable photos already in the project first; then choose from Unsplash. Take only photos under the free Unsplash licence, never Unsplash+. Reject: visible brand logos, faces of children, badminton shown as padel, snow or palm trees that do not fit the region.
- [x] Give all photos one common colour grade so they look like one shoot.
- [x] List file, photo address, photographer and licence in `CREDITS.md`. `test/photos.test.mjs`: every photo is listed. Commit.
- Evidence: 10 photos in two widths, `photos.test.mjs` passes, 2.2 MB downloaded, every one checked as free licence.
- Ruling: `net` replaces `racket` (racket photos show brand logos), and `tashkent`, `almaty`, `astana` replace `city-night`, because the opening page and About need the real cities. Unsplash names no place for the Tashkent photo; the user should confirm it at the About step.

### T4 — Players story (wave 3, M4)
**Produces:** `story.js` — reads `[data-story]` with `[data-chapter]` sections, each holding one `<figure>`; builds `.stage` with the pinned phone; sets `data-active="<index>"` on the story and `--p` (0–1) on each chapter. Adds nothing when animations are off.

- [x] Write `test/players.browser.mjs`: review-focus 3, 4 and 5; seven chapters show their own screen at their middle; with reduced motion all seven pictures are visible in the page and there is no `.stage`; Tab never lands on something hidden; no sideways scroll at 360, 768, 1280, 1920 in four languages. Run → fails.
- [x] Write `test:motion`: average frames per second while scrolling a page from top to bottom with a 4× slowed processor. Verify: a deliberately heavy test page scores under 50.
- [x] Write the texts in four languages in `players.js`. At most 14 words per headline and 35 per paragraph; every claim checked against the app; sample data labelled as an example.
- [x] Build `story.js`, `story.css` and `players.html` with the seven chapters from section 1. The light moves from sunset to floodlights; the lime line draws the court under the phone; chapter 3 lets the visitor tap a time.
- [x] Verify: all test commands pass for this page, including weight, accessibility and motion; screenshots of all chapters at 390 and 1440 px in `ru` and `kk`. Commit.
- [x] **Stop. Show the user the page** (screenshots, plus an address they can open on this PC). A phone on the same Wi-Fi can open it too if the user allows the Windows firewall prompt; otherwise they get phone-size screenshots. Continue after their yes.
- Evidence: static 21/21, players page 14/14, accessibility clean, 1.2 MB, 118 to 133 fps at 4x slower processor. Waiting for the look check.
- Ruling: chapters show home, venue, slots, game, profile, leaderboard, bracket; one screen each keeps the pinned phone calm.
- Ruling: times on the page are 90-minute slots, as on the app screen beside them.

### T5 — Owners story (wave 4, M5)
- [x] Write `test/owners.browser.mjs`: six chapters, the T4 checks, and `Connect my venue` opens the right bot link in four languages. Run → fails.
- [x] Write the texts in `owners.js`; build the page. The paper schedule is drawn in HTML/SVG, and its rows straighten into the calendar grid as the visitor scrolls. The walk-in chapter shows the 19:00 slot closing in both the owner's calendar and the player's app. The Telegram chapter frames the calendar screen as a mini app.
- [x] `Connect my venue` appears at the start and the end, and as a small bar on phones after the first chapter.
- [x] Verify: tests pass; screenshots as in T4. Commit.

Evidence: owners tests failed first (13), then 15/15. Rulings: (1) the small button sits in the header on phones, not in a bottom bar, so it never covers text; (2) the statistics chapter speaks of the week, as its screen does.

### T6 — Opening and About (wave 4, M6)
- [x] Write `test/home.browser.mjs` and `test/about.browser.mjs`: both ways in work, city names and promises are readable text, the T4 width and reduced-motion checks. Run → fails.
- [x] Opening page: full-screen photo, one line, the ball's flight draws the lime line toward the two choices; then the three cities and "coming soon".
- [x] About: why Actra exists, map of the three cities as our own SVG with true relative positions, five sports, promises, contact. No borders drawn on the map, to avoid mistakes on a political subject.
- [x] Verify: tests pass; screenshots as in T4. Commit.

Evidence: home 3/3, about 9/9. Rulings: (1) the ball's line is off on upright phones and low screens, where it crossed the text; (2) the About map takes the phone's place in the story.

### T7 — Finishing touches (wave 5, M7)
- [x] Merge both branches; full tests pass.
- [x] Tune the line, timing and page transitions so the four pages feel like one piece. Remove any effect that does not help the story.
- [x] Remove files of the old page that nothing uses (`Manrope.ttf`, `court.jpg`, `courts-above.jpg`) after checking that the privacy and deletion pages do not need them.
- [x] Verify: tests pass. Commit.
Evidence: old font and photos and five unused screens removed after a search; privacy.html and delete-account.html are unchanged. Page changes lost their animation in 18 of 40 tries because Chrome read the rule too late; the rule now stands in each page's head: 0 of 40.

### T8 — Review and delivery (wave 6, M8)
- [x] Run every check in section 6 and record the results here. Evidence on e138fa2: static 22/22; browser: players 14, owners 15, about 9, home 3, shell 12, tools 3, use 14, all pass (one About check failed once under load, because it read a colour before it was drawn; the test now waits for it); accessibility clean on all pages; first view 327 to 1177 KB; 87 to 144 frames per second at a 4x slower processor.
- [x] Independent reviews: accessibility, speed, language consistency, design. Fix confirmed blocking findings in one round, then rerun the checks they touch. Evidence: language review (25 findings) and design/access/code review (20, none critical); `test/use.browser.mjs` failed 12 of 13 first, then passed.
  - Ruling: Uzbek city names stay "Almati, Astana" as in the bot and the store text; the app says "Olmaota, Ostona". Cost if wrong: two words.
  - Ruling: "write to the bot" removed, because the bot answers free text with a fixed message and nobody reads it.
  - Ruling: iPhone strip under the story: same dark colour behind it; not seen on a device.
  - Deferred: the players' game screen says "tomorrow"; old addresses `/#players` and `/#owners` open the top of the opening page; no map without scripts.
  - Ruling: the sample tournament fee was set to 0 for the draw screen, which now says "Free"; the Kazakh app would show soum otherwise. The app file is unchanged.
  - Ruling: tiny or very low windows and old browsers get the calm page without the pinned story.
  - Measured again after the fixes: menu text over photos at least 12:1 (was 2 to 4); the owners closing text 4.2:1 at its worst spot, 9.6:1 typical. The bot reads the button's link (`venueCommand`).
- [x] Give the user the preview address for their phone. Then ask separately about merging and pushing, and about publishing.

## 6. Verification
- `cd site-tools && npm test` → all pass (A1, A2, A4)
- `npm run test:browser` → all pass (A1–A4, A6)
- `npm run test:weight` → each page at most 1.5 MB for its first view, no outside servers (A5)
- `npm run test:motion` → at least 50 frames per second on average with a 4× slowed processor (A7)
- `npm run test:a11y` → no serious or critical finding (A8), plus a keyboard walk-through
- Screenshots per chapter, looked at one by one (A9); design review report (A10)
- Not covered by tests here: Safari on iPhone. The user's own phone check covers the phone they have; anything else is reported as untested.

## 7. Rollback
All work stays on branch `website` until the user approves, so the live site cannot change by accident. After publishing: `git revert` the merge, push, and pull on the VPS brings the present page back. `.claude/launch.json` is left alone.

## Blockers
| Task | Reason | Question / needed | Since |
|---|---|---|---|

## Revisions
- 2026-12-30: requirement (sections 1–3) approved by the user.
- 2026-12-30: look check passed: the user said to build the owners, About us and opening pages; nothing is published.
- 2026-12-30: plan approved by the user, including downloads and local commits. Work stops at the look check; nothing is published.

## Handoff
All four pages are built on branch `website` (worktree `.worktrees/website`); app screens come from branch `website-screens`. Preview: `cd site-tools && npm run serve`, http://localhost:5733. Nothing is merged, pushed or published; each needs the user's own yes. Before publishing: the user confirms that the owner calendar opens from the bot, and that the Tashkent photo is Tashkent. Uzbek and Kazakh still need a native reader. Tested only in Chrome.
