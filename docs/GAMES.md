# Interactive mini-games — full technical reference

Handover document for asset work and game-quality improvements. All educational copy is Russian; identifiers are English.

## 1. Pipeline overview

```
backend/app/games.json        flat JSON array, the single source of truth (41 games)
        │
backend/app/catalog.py        GAMES = {id: game}; ACTIVITIES = {**MISSIONS, **GAMES}
        │                     PUBLIC_CATALOG: public_item() strips answer fields
        │
GET /api/catalog              → modules, missions, games, achievements (solutions hidden)
        │
frontend/src/model.ts         MiniGame / Option / MapNode / BuildRules types
        │
frontend/src/features/game-board.tsx     mode dispatch + Sort/Build boards
frontend/src/features/visual-games.tsx   five visual boards (see §6)
frontend/src/features/training.tsx       GamePage, GameTraining, Review, BuildReview
        │
POST /api/attempts            Submission {request_id, item_id, answers: {itemId: [optionIds]}}
        │
backend/app/learning.py       grade() → result; record() → idempotent XP + achievements
```

Key invariants:

- **The server is the grader.** Solutions (`correct`, `rationales`, `explanation`, build `example`) never reach the browser. `public_item()` in `catalog.py` strips: `correct`, `explanation`, `rationales`, `example`. Everything else — including build part `value`, hotspot coordinates `x/y/w/h`, `nodes`, `rules`, `zones` — **is public**; never put answers into those fields.
- Attempts are idempotent by `request_id` (UUID). Replaying the same answers returns the stored result; different answers with the same id → 409.
- XP is awarded **once per game** (`UserProgress` unique by user+item). Replays give `xp_awarded: 0`.
- The module quiz is gated: `quiz_locked()` in `learning.py` requires every game of the module (by `module` field) to be completed before `quiz-<module>` can be submitted.
- No Alembic migrations are needed for content changes: `games.json` is loaded at import and `python -m app.seed` mirrors catalog rows by stable ID.

## 2. Game record schema

Common fields for every game:

| Field | Required | Public | Notes |
| --- | --- | --- | --- |
| `id` | yes | yes | Stable, prefixed `game-`, pattern `^[a-z0-9-]{1,48}$` |
| `mode` | yes | yes | Drives the board and the grader (§3) |
| `kind` | yes | yes | Underlying answer shape: `single`, `multiple`, `ordered` |
| `module`, `section` | yes | yes | Lesson section index is zero-based; the quiz gate uses `module` only |
| `title`, `scene`, `setup`, `prompt`, `hint` | yes | yes | `hint` is shown behind "Спросить Пико" |
| `xp` | yes | yes | Reward for the first pass (10–15 typical) |
| `options` | yes | partially | Array; per-mode fields below |
| `correct` | for all modes except `build` | **stripped** | Array of option IDs the player should select |
| `explanation` | recommended | **stripped** | One-paragraph takeaway shown in the review |
| `rationales` | recommended | **stripped** | `{optionId: explanation}` rendered per choice in the review |
| `example` | `build` only | **stripped** | A valid selection used by tests |
| `rules` | `build` only | yes | Build criteria (§3.5) |
| `zones` | `sort` only | yes | `[leftZoneTitle, rightZoneTitle]` |
| `nodes` | `network-map` only | yes | Node list for the map (§3.10) |

Per-option fields:

| Field | Public | Used by |
| --- | --- | --- |
| `id`, `label` | yes | all modes |
| `icon` (emoji) | yes | visual modes, card faces |
| `value` | yes | `build` — the actual text fragment (visible in the palette by design) |
| `x`, `y`, `w`, `h` (percent) | yes | `privacy-reveal` hotspots |
| `nodes: [fromId, toId]` | yes | `network-map` connections |

## 3. Modes and grading contracts

All modes except `build` grade through the generic `multiple`/`single`/`ordered` path in `learning.py::grade`: the selected ID set (or exact order for `ordered`) must equal `correct`. `passed` for quizzes is ≥80 % of items; for games it is equality of the selection with `correct` (or all build rules satisfied).

| Mode | Kind | Board file | Player action | Passed when |
| --- | --- | --- | --- | --- |
| `scan` | `multiple` | `game-board.tsx` | tick detail cards | selection == `correct` |
| `choice` | `single` | `game-board.tsx` | pick one action | selection == `correct` |
| `route` | `ordered` | `game-board.tsx` | arrange steps in order | selection == `correct` exactly |
| `sort` | `multiple` | `SortBoard` | click or drag cards between `zones`; right zone = selected | selection == `correct` |
| `build` | `ordered` | `BuildBoard` | assemble password from parts | all `rules` satisfied (many valid answers) |
| `friend-catch` | `multiple` | `visual-games.tsx` | click falling cards to accept; let suspicious slip past | accepted set == `correct` |
| `profile-builder` | `multiple` | `visual-games.tsx` | place stickers on the profile card | selection == `correct` |
| `banner-defense` | `multiple` | `visual-games.tsx` | close dangerous banners via their `X` | closed set == `correct` |
| `privacy-reveal` | `multiple` | `visual-games.tsx` | click hotspots to cover them | covered set == `correct` |
| `network-map` | `multiple` | `visual-games.tsx` | toggle connection chips (SVG lines light up) | selection == `correct` |

### 3.5 Build rules

```json
"rules": {"min_length": 12, "min_parts": 3, "require_digit": true,
          "require_symbol": true, "forbid_ids": ["5", "6"]}
```

`grade_build()` concatenates the selected parts' `value` in order, evaluates every rule, and returns one feedback item per rule with a `requirement` label and `explanation`; `result.assembled` carries the combined string. `forbid_ids` are the trap parts (predictable fragments). Feedback ids are rule names (`min_length`, …) — **not** option IDs, which is why the build review is a separate component (`BuildReview`), not the generic `Review`.

## 4. Current inventory (41 games)

| Module | Section | Games (mode · id suffix) |
| --- | --- | --- |
| accounts · 9 | 0 | `scan` unique-lockers, `choice` unique-vault, `build` build-mail-password |
| accounts · 9 | 1 | `scan` phrase-sort, `route` manager-route, `build` build-phrase |
| accounts · 9 | 2 | `choice` second-factor, `route` recover-account, `sort` sort-recovery |
| phishing · 10 | 0 | `scan` mail-trace, `choice` trusted-reminder, `sort` sort-mail-triage |
| phishing · 10 | 1 | `choice` known-number, `route` order-shortcut, `sort` sort-verify-channels, **`friend-catch`** |
| phishing · 10 | 2 | `choice` report-mail, `scan` shared-error, `route` route-incident-steps |
| privacy · 11 | 0 | `scan` video-panel, `choice` weather-city, `sort` sort-permissions |
| privacy · 11 | 1 | `scan` frame-audit, `route` share-audience, `sort` sort-photo-details, **`profile-builder`**, **`privacy-reveal`** |
| privacy · 11 | 2 | `scan` permissions-revisit, `choice` delivery-address, `route` route-audit-steps |
| devices · 11 | 0 | `choice` update-origin, `route` backup-restore, `sort` sort-update-sources, **`banner-defense`** |
| devices · 11 | 1 | `scan` tls-signs, `choice` certificate-stop, `sort` sort-link-check |
| devices · 11 | 2 | `choice` cafe-network, `scan` lockdown, `route` route-public-wifi, **`network-map`** |

Every game has ≥1 correct option, so the generic "submit enabled when `selected.length > 0`" rule in `GameTraining` is safe.

## 5. Frontend contract

`GameTraining` (training.tsx) owns `selected: string[]` and passes it down:

```
GameBoard → mode dispatch → <Board game selected onChange>
```

- `onChange(newSelection)` replaces the whole selection; boards are controlled components with no internal answer state (only animation state).
- Submit button: enabled when `selected.length > 0` (`route`: full length). Games with legitimate empty selections do not exist — keep it that way.
- Review: games reuse the generic `Review` (rationales render per choice automatically); `build` uses `BuildReview` because its feedback ids are rule names.
- Retry remounts the board via `key={`${id}-${run}`}` — all animation state resets.
- Mode labels/icons: `gameModeNames`, `gameModeIcons` in `game-board.tsx`; the lesson page renders game links with `gameModeIcons[game.mode]` — adding a mode without an icon entry breaks the academy page.

## 6. Visual boards (visual-games.tsx)

Shared conventions:

- `VISUAL_MODES` list; `VisualBoard` is the dispatcher.
- Boards use emoji (`option.icon`) as art. Colors come from CSS variables (`--accent`, `--danger`, `--panel-raised`, `--accent-wash`); all styles live in `styles.css` under the `/* Visual games */` block, classes prefixed `vg-`.
- Animations are pure CSS keyframes; React state tracks spawn/arrival:
  - `FriendCatchBoard`: one card spawns every 650 ms (`animationDuration: 5–7 s`, `@keyframes friend-fall` translates 620 px). `onAnimationEnd` marks the card `slipped` (not accepted). Accepted cards leave the sky immediately.
  - `BannerDefenseBoard`: banners spawn every 850 ms from four edges (`banner-to-center`, 5–7 s). `onAnimationEnd` marks `arrived` → the cat (`CatSvg`, inline SVG) shakes (`cat-shake`). The `X` button (`banner-close`) closes a banner; closing a safe banner is a mistake by design.
  - `PrivacyRevealBoard`: hotspots are absolutely positioned buttons (percent coords); covered state overlays a 🩹 layer. Scene props are decorative emojis.
  - `NetworkMapBoard`: SVG `viewBox 0 0 100 100` with `preserveAspectRatio="none"`; `net-line.is-on` is drawn for selected connections; `net-danger` styles Shum's node.
  - `ProfileBuilderBoard`: selected stickers render inside `.profile-card`.

## 7. Assets — what exists and what Codex should add

Existing:

- `frontend/public/mascots/{lira,piko,shum}.webp` — transparent portraits (prompts in `docs/CONTENT.md`).
- Cat hero: **inline SVG** in `visual-games.tsx` (image generation was unavailable — invalid credential). Replace with a generated WebP when possible.

Suggested generated assets (place under `frontend/public/games/`, keep files <150 KB, WebP preferred):

1. `cat-hero.webp` — cute kitten mascot, sticker style, transparent or flat pale background (currently replaced by SVG).
2. `scene-photo.webp` — colorful child-friendly room/street scene for `privacy-reveal`; hotspots are percent-positioned, so the generated scene must visually align with the coordinates in `game-privacy-reveal` (or regenerate the coordinates after seeing the image).
3. `feed-bg.webp` — soft social-network backdrop for `friend-catch` and `profile-builder`.
4. `net-bg.webp` — subtle map backdrop for `network-map`.
5. Optional: banner art set for `banner-defense` (one per option).

Constraints: fictional services only (current names: соцсеть «Лента», «Магазин блестяшек»), no real brands/domains, no text inside images (copy is Russian and rendered by React), keep the lavender/mint/apricot palette from `docs/CONTENT.md`.

## 8. Tests

Backend (`backend/tests/test_platform.py`, run `pytest` in `backend/`, 17 tests):

- `test_mini_games_cover_every_lesson_and_hide_solutions` — 41 games, mode set, per-module counts (`accounts 9, phishing 10, privacy 11, devices 11`), answer fields stripped, every game passes with the stored `correct`/`example`.
- `test_password_builder_rejects_traps_and_scores_rules` — build traps fail, `example` passes and awards XP.
- `test_visual_games_hide_answers_and_explain_choices` — five visual modes hide `correct`/`rationales`, wrong network pick explains the connection, correct pick passes.
- Any new mode must be added to the mode set assertion and pass the stored-answer loop.

E2E (`frontend/e2e/learning.spec.ts`, run from `frontend/` with `E2E_BASE_URL` or the built-in dev server):

- `lesson games…` — academy page link counts (`accounts` → 9 links), VN dialogue, scan/route flows.
- `visual games…` — one full pass through all five new boards. Two gotchas encoded there: use `dispatchEvent('click')` for moving targets (banner `X`), and never use `exact: true` when the button name contains an emoji (accessible name includes it).
- `module test stays locked…` — quiz gate still closed before games.

Commands: backend `pytest && ruff check app tests`; frontend `npm run lint && npm run build && npx playwright test` (e2e needs a backend with `DEMO_ENABLED=true` + a seeded DB; the docker dev stack or the sqlite recipe in git history both work).

## 9. How to add or improve a game

1. Append a record to `backend/app/games.json` (stable new `game-*` id, existing module/section).
2. Fill `correct` (+ `rationales`, `explanation`; `example` for build). Remember: anything you want hidden must live in those stripped fields.
3. If a new mode is needed: extend `MiniGame['mode']` and `Option` in `model.ts`, add a board component in `visual-games.tsx`, register it in `VisualBoard`, `gameModeNames`, `gameModeIcons`, `VISUAL_MODES`, and `GameBrief`; grading usually stays `multiple` — extend `learning.py` only for non-set semantics (like `build`).
4. Run: seed + pytest + ruff; lint + build + Playwright; visually verify in the browser (docker compose on port 28839).
5. Update `docs/CONTENT.md` if the schema grew.

Checklist for game quality (used for the current set): ≤2 short sentences per scene; every wrong choice has a rationale; at least one trap option; first pass awards XP; replay shows `Награда за эту активность уже получена.`; quiz gate reflects the new game.

## 10. Known limitations / improvement backlog for Codex

1. **Assets**: all art is emoji + CSS + one inline SVG. Generate the assets in §7, keep coordinates aligned with content.
2. **Premature submit**: `friend-catch` and `banner-defense` allow submitting while animations run (submit unlocks at `selected.length > 0`). Consider a `ready` callback from boards or disabling submit until all spawned/resolved.
3. **Difficulty ramp**: spawn intervals and flight times are constants; expose per-game `pace` in JSON if needed.
4. **Drag & drop**: `sort` has HTML5 DnD on cards, but zones have no drop-target hover state wired to real drag events on touch devices; click-to-move is the primary path. Add pointer-events based dragging for mobile.
5. **Sound**: none; keep optional and muted by default if added.
6. **Keyboard accessibility**: visual boards are button-based (OK), but `privacy-reveal` hotspots lack arrow-key traversal hints and the falling/banners animations ignore `prefers-reduced-motion`.
7. **Review depth**: `Review` shows rationales for games but solutions as ID labels; consider richer per-mode summaries.
8. **Localization**: all copy is Russian; keep it that way per repo rules.
