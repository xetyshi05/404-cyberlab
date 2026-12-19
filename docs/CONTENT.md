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
- `mode: route` uses `kind: ordered` to arrange every card. List the cards in interface order and use the exact solution order in `correct`.
- `mode: sort` uses `kind: multiple` with `zones: [left, right]` (right zone is the answer): the player drags cards between two zones; `correct` lists the IDs that belong to the right zone.
- `mode: build` uses `kind: ordered` without `correct`: each option carries a `value` that gets concatenated, and grading applies `rules` (`min_length`, `min_parts`, `require_digit`, `require_symbol`, `forbid_ids`). Provide `example` — a valid selection used by tests; the field is stripped from the public catalog, as is `correct`.
- Visual modes grade as `kind: multiple` with `correct` listing the IDs the player should pick. Options may carry an `icon` emoji; `rationales` explains every choice and is stripped from the public catalog:
  - `mode: friend-catch` — falling friend requests; `correct` lists the safe ones to accept.
  - `mode: profile-builder` — profile stickers; `correct` lists the publishable ones.
  - `mode: banner-defense` — pop-up banners flying at the cat; `correct` lists the dangerous ones to close.
  - `mode: privacy-reveal` — options carry `x`, `y`, `w`, `h` (percent) hotspots over the snapshot scene; `correct` lists the revealing details to cover.
  - `mode: network-map` — game carries `nodes` (`id`, `label`, `icon`, `x`, `y`, `danger`) and every option has `nodes: [fromId, toId]`; `correct` lists the safe connections.

Give Lira and Piko a clear task in the scene and use Shum as the fictional source of confusion or pressure. Tie each game to its section's learning objective. Check both play and review for the intended solution and ensure the wrong solution receives no reward.

## Mascot artwork

The original transparent portraits were generated with the built-in ImageGen tool and prepared as small WebP assets under `frontend/public/mascots/`.

Shared prompt: centered, waist-up transparent portraits for an original digital-safety classroom game, full silhouettes with room around them, front three-quarter view, polished 2D hand-painted animation, simplified outlines, cel shading, expressive eyes and a graphite, lavender, mint and apricot palette. No text, logo, scenery or resemblance to existing cartoon characters.

- `lira.webp` — teenage safety-club captain with warm brown skin, short side-swept navy hair and a lilac streak, a violet technical bomber, mint hairclip and small shield patch.
- `piko.webp` — cheerful golden-brown capuchin with cream muzzle, teal goggles on his forehead, mint padded vest and small scanner.
- `shum.webp` — mischievous magpie with charcoal feathers, cream chest, an apricot eye marking, cyan-tinted wings and a copper scarf, making a theatrical “who, me?” gesture.
