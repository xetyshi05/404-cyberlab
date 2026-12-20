# Interactive mini-games

The academy has 41 mini-games across Accounts (9), Phishing (10), Privacy (11), and Devices (11). The Vite SPA renders the boards, FastAPI grades submissions and records attempts, and PostgreSQL stores account progress.

## Catalog and grading

- `backend/app/games.json` is the game catalog. Keep existing game and option IDs stable. Each record belongs to a module and a zero-based lesson section.
- The public catalog includes the scene, setup, prompt, hint, options, game mode, XP, and board layout. It omits `correct`, `rationales`, `explanation`, build `example`, and the build rule's `forbid_ids`. Build clients receive an `avoid_predictable` flag for the instruction.
- A game option carries an `art` filename stem. The React board renders `/games/<art>.webp` and keeps the Russian clue as accessible HTML. The privacy photo options also carry a `detail` caption and percentage hotspot bounds. Network nodes carry their own artwork and position. Connection options identify their endpoints with a two-element `nodes` array.
- `POST /api/attempts` receives a request UUID, the game ID, and a map from the game ID to selected option IDs. Ordered modes preserve the selected order. A fully reviewed decision round may submit an empty array when the player chose the left action for every card.
- The server grants XP once per user and game, and replaying the same request UUID and answers returns the original attempt. The module quiz unlocks after all games in that module pass. Build submissions send fixed fragment IDs. The board keeps its assembled preview in React, and the server evaluates the rules without adding the assembled string to the attempt result.

## Boards

| Mode | Play | Submit begins when |
| --- | --- | --- |
| `scan` | Select the illustrated details that match the goal. Tap again to unselect. | A detail is selected. |
| `choice` | Compare illustrated action cards and select one. | An action is selected. |
| `route` | Place step cards on a numbered track by selecting them in order. Remove any step to correct the track. | All steps are placed. |
| `sort` | Send each object or message to one of two destinations by tapping or dragging. Return to a card by number to change it. | All cards have a destination. |
| `build` | Assemble fixed fragments in a lock preview. Remove the last fragment or reset the lock. | A fragment has been added. |
| `friend-catch` | Review illustrated profiles one by one. Accept verified contacts or decline the request. | Every request has a decision. |
| `profile-builder` | Add or remove illustrated stickers on a live public-page preview. | A sticker is selected. |
| `banner-defense` | Review pop-ups in the kitten's inbox. Close suspect pop-ups and leave ordinary notices. | Every pop-up has a decision. |
| `privacy-reveal` | Tap objects directly on the illustrated photo. The cover hides both artwork and caption. Tap again to uncover. | A detail is covered. |
| `network-map` | Tap an origin and a destination to draw a line. Each origin has one outgoing line. Pick it again to replace or remove the link. | Every origin has a link. |

`GameTraining` owns the current answer and the decision round. `GameBoard` dispatches the shared layouts. A retry remounts the game, and each completed round leads to review, replay, and the lesson or the next game in its section. The friend and banner rounds wait for the player on every card. Keyboard and touch use the same controls.

## Artwork

Built-in ImageGen produced the artwork in `frontend/public/games/`. The object and avatar sheets were sliced into individual WebP files. The fair backdrop is `fair.webp`.

The generation prompts used these five asset briefs:

1. Square 4×4 sheet of isolated clay objects on warm ivory. Padlock, envelope, phone, laptop, router, café cup, globe, school, house plaque, student ID, keys, bear, cactus, gift, debit card, and bell.
2. Matching 4×4 sheet. Waving kitten, rover, headphones, dinosaur doodle, browser, folders, clock, calendar, checklist, gear, eye, shield, chip, camera, picture frame, and treasure chest.
3. Matching 4×2 avatar sheet. Girl with pigtails, bearded adult, character in star glasses, scarf-wearing cat, boy with round glasses, grandma, gift-shop mascot, and curly-haired girl. All faces are equally friendly so the clue remains in the request.
4. Landscape 3:2 clay school-fair backdrop. Clear center, lavender wall, beige table, peach pavement, mint shrubs, and bunting at the edges. The seven foreground props are positioned by the board.
5. Matching 4×4 sheet of play and password-fragment props. Whale, astronaut lamp, tram, flashlight, gaming cat, nuts, dice, puzzle pieces, cloud, bucket, compass, popcorn, puppy, star, location pin, and microphone.

The sheets use pastel lavender, mint, and peach, generous space around each cell, and no embedded words, links, or logos. Add Russian clues as HTML. Use fictitious domains under `.invalid` and inert props. Keep each exported image under 150 KB.

## Validation

1. Play the game with the hint closed and confirm there is a clear action, a visible result and a way to undo a mistake. Check Russian prompts and feedback together with the illustrated clues.
2. Run `ruff check app tests` and `pytest` inside `backend/`. The catalog tests check every stored solution, failed builds, hidden answers, and retry idempotency.
3. Run `npm run lint` and `npm run build` inside `frontend/`.
4. Run `npx playwright test` with a seeded FastAPI instance. Playwright registers accounts, plays every game through the UI, checks XP and quiz unlocking, and exercises changes to decisions and connections. Set `VITE_API_TARGET` if FastAPI uses a port other than 8000, or set `E2E_BASE_URL` to an existing stack.
# auto-deploy marker 1797768191
