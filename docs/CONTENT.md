# Adding educational content

Edit `backend/app/content.json` and keep existing IDs stable. All educational copy is Russian. The current material uses [CISA Secure Our World](https://www.cisa.gov/sites/default/files/2024-02/CISA%20Community%20Bulletin%20January%202024.pdf#page=3), [FTC phishing guidance](https://consumer.ftc.gov/articles/how-recognize-avoid-phishing-scams), [FTC privacy guidance](https://consumer.ftc.gov/articles/how-websites-and-apps-collect-and-use-your-information) and [FTC Wi-Fi guidance](https://consumer.ftc.gov/are-public-wi-fi-networks-safe-what-you-need-know).

- Each module has a title, subtitle, icon, tone, lesson blocks, source link and quiz questions.
- Each lesson section is an object: `title`, `body` (several paragraphs separated by a blank line) and `dialogue` — a novel-style scene of 8–13 mascot replicas. Each replica is `{speaker, text}` with `speaker` being `lira` (explains and asks leading questions), `piko` (the learner who asks what the user would ask) or `shum` (plants plausible traps that the others debunk). Keep section titles stable: lesson anchors, e2e checks and grader routing rely on them.
- Each question has a unique ID, prompt, `kind` (`single`, `multiple`, or `situation`), selectable options, solution IDs, a concise explanation and, for quiz questions, a rationale keyed by each option ID.
- Each mission adds a module ID for its theory link, difficulty, unlock XP, reward XP, short description, prompt and mechanic-specific data. Use `mail`, `chat`, `password`, `privacy` or `spot`. See the existing example for the fields each mechanic reads. Chat branch entries are a selectable opening response and its scripted follow-up.
- Only use fictional addresses and inert UI elements. Include representative safe cases with proportionate correct responses. In permission exercises, describe the task before deciding which permissions are necessary.
- Run the seed after edits and verify the corresponding mission and quiz in the browser. Seed updates catalog rows by stable ID. A deliberate removal or rename may need a migration for historical results and seed rows.

## Lesson mini-games

The structured entries in `backend/app/games.json` use a stable `game-` ID, module ID and zero-based lesson section index. Both the academy and grader use this catalog. Each activity has a scene, setup, prompt, Piko hint, XP, selectable option IDs, solution and explanation. The server hides the solution until the attempt is graded.

- `mode: scan` uses `kind: multiple` to identify all applicable details.
- `mode: choice` uses `kind: single` to choose an action for the scene.
- `mode: route` uses `kind: ordered` to arrange every card. List the cards in a shuffled interface order and use the exact solution order in `correct`.
- `mode: sort` uses `kind: multiple` with `zones: [left, right]` to classify each card. Players can tap or drag cards to a destination. The `correct` list contains the IDs that belong in the right zone.
- `mode: build` uses `kind: ordered` without `correct`: each option carries a `value` that gets concatenated, and grading applies `rules` (`min_length`, `min_parts`, `require_digit`, `require_symbol`, `forbid_ids`). Provide `example` — a valid selection used by tests; the public catalog omits it along with `correct` and `rules.forbid_ids`.
- Visual modes grade as `kind: multiple` with `correct` listing the IDs the player should pick. Every game option has an `art` filename stem for a WebP illustration. Provide `rationales` for option-level explanations after grading:
  - `mode: friend-catch` — one friend request at a time; `correct` lists contacts verified outside the fictional social feed.
  - `mode: profile-builder` — profile stickers; `correct` lists the publishable ones.
  - `mode: banner-defense` — a queue of pop-ups and notifications; `correct` lists the suspicious windows to close.
  - `mode: privacy-reveal` — options carry `detail` captions and percentage hotspot bounds (`x`, `y`, `w`, `h`) over the snapshot scene; `correct` lists the revealing details to cover.
  - `mode: network-map` — game carries `nodes` (`id`, `label`, `art`, `x`, `y`) and every option has `nodes: [fromId, toId]`; `correct` lists the safe connections.

Give Lira and Piko a clear task in the scene and use Shum as the fictional source of confusion or pressure. Tie each game to its section's learning objective. Check both play and review for the intended solution and ensure the wrong solution receives no reward.

## Mascot artwork

The original transparent portraits were generated with the built-in ImageGen tool and prepared as small WebP assets under `frontend/public/mascots/`.

Shared prompt: centered, waist-up transparent portraits for an original digital-safety classroom game, full silhouettes with room around them, front three-quarter view, polished 2D hand-painted animation, simplified outlines, cel shading, expressive eyes and a graphite, lavender, mint and apricot palette. No text, logo, scenery or resemblance to existing cartoon characters.

- `lira.webp` — teenage safety-club captain with warm brown skin, short side-swept navy hair and a lilac streak, a violet technical bomber, mint hairclip and small shield patch.
- `piko.webp` — cheerful golden-brown capuchin with cream muzzle, teal goggles on his forehead, mint padded vest and small scanner.
- `shum.webp` — mischievous magpie with charcoal feathers, cream chest, an apricot eye marking, cyan-tinted wings and a copper scarf, making a theatrical “who, me?” gesture.

### Story panels

New page and activity panels are in `frontend/public/mascots/scenes/`. A page renders its own panel by filename. Introductory dialogues and review callouts share text and speaker styles. The three portrait files are used in the cast introduction on the landing page.

- `welcome`, `login`, `register`, `dashboard`, `academy`, `missions`, `profile`, `security`, `loading`, and `outage` are individual scenes. Loading and error panels belong to those states regardless of the route that triggered them.
- Use `lesson-<module>-<one-based chapter number>` for lesson art, `quiz-<module>` for quizzes, `mission-<mission ID>` for missions, and the complete `game-*` ID for mini-games. Add a new WebP when adding an activity. Keep page-level artwork tied to the scene when advancing its dialogue or reviewing an attempt.
- The built-in ImageGen tool generated seven contact sheets with the three original portraits as identity references. The briefs specified distinct poses and interactions, cel-shaded storybook art, lavender, mint, apricot, and slate-blue rooms, and no embedded words. Each sheet was cropped into independently served WebP panels. Russian dialogue and all interactive controls are HTML.

| Artwork brief | Situations |
| --- | --- |
| Public and account pages | Laboratory welcome, return at the door, new member badge, star chart, library shelves, practice workshop, trophy shelf, account vault, and repair nook |
| Lesson chapters and quizzes | Locker keys, word tiles, second-factor token, quiz desk, mail inspection, phone verification, incident board, mail-card quiz, permission switches, photo curtain, permissions shelf, private scenario cards, backup drive, browser bar, café counter, and router quiz wheel |
| Missions | Envelope inspection, library parcel, order mix-up, call to a friend, code request, team meeting, combination chest, video call, paper map, torch, market stall, and arcade café |
| Accounts games | Lockers, new lock, predictable tiles, vault path, unsolicited prompt, open session, mail lock, phrase tiles, and recovery supplies |
| Phishing games | Envelope, calendar, phone verification, parcel counter, report box, reset switch, sorting mail, decoy entrance, response cards, and verified photos |
| Privacy games | Camera and microphone, weather map, photo frame, audience, keys, delivery pin, switches, censor square, app cleanup, page stickers, and school-fair photo |
| Devices games | Settings drawer, backup drives, address bar, browser warning, café counter, screen lock, update bins, suspicious addresses, Wi-Fi checklist, kitten, router map, and cable cleanup |
