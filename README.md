# Build an eye

An educational web game about how eyes are adapted to the places animals live. The player picks an animal, lands in its habitat, spends 45 tokens designing an eye, and sees the habitat redrawn through that eye. Then they test the design, get a score with a tip, and compare it with the real animal's eye.

The game uses native JavaScript modules and Canvas. No install or build step is needed. With Node 22.13+ run `node server/start.mjs` and open [the game](http://127.0.0.1:8049/). Opening the HTML directly can block module loading. Only the optional Google Fonts need internet access.

---

## Shared statistics and exit survey

Run `node server/start.mjs --report` on the database host for a JSON summary. Run `node --test server/test.mjs` for isolated tests. Node 22 may print an experimental SQLite warning.

- Each player test counts as one attempt, including retries. Restoring a saved result and testing an unchanged answer preview are excluded. Counts measure attempts, not unique people.
- SQLite stores grouped counts by animal (`dragon` means dragonfish), eye type, score, tokens, pass and prey detection in `results`. The `animal_stats` view reports weighted averages, passes, prey spotted and perfect scores. The server validates the design and recalculates the result before discarding the submitted design.
- The `survey` table counts each letter A through D. D is currently correct. The game sends the first choice per completed run. No identifier links survey responses to game results. Archive the database before changing the question or scoring if you want separate cohorts.
- Each submission has a random retry ID. Receipts contain only that ID and the UTC date. Writes purge receipts older than yesterday. The client retries transient failures twice while open. Offline or interrupted submissions may be lost. The application stores no player IDs, IP addresses or names.
- The default file is `.data/game.sqlite`, ignored by Git. Back it up using SQLite's backup feature or stop the server before copying. Keep it outside any public static directory. Do not expose the repository through a generic file server.
- Static-only hosting runs the game without collection. For shared collection, run one Node service behind HTTPS with a persistent writable disk, set `EYE_DB` to a private absolute path on that disk and configure `HOST` and `PORT` for the host. The report is available from the command line only. The public submission endpoint accepts anonymous events. Apply rate limits at the proxy before public deployment. A client can fabricate submissions, so treat totals as informal gameplay statistics.

## What the player sees

1. **Home screen** — Start begins with the domestic cat, followed by the peregrine falcon, dragonfly and stoplight loosejaw dragonfish. Cards remain available for direct access. Keep playing resumes the current draft, or the next unattempted level after a grade. A green check or red X shows the last result on each graded card.
2. **Animal screen** — The URL hash changes to `#cat`, `#falcon`, `#dragonfly` or `#dragon`, so each animal can be linked to directly.
   - A large picture of the habitat with two view buttons: **"Through the [animal]'s eye"** (the player's design) and **"Through the human eye"** (for comparison).
   - Four readout tiles under the picture: Light, Sharpness, Color, View.
   - The control panel with the token meter (tokens left out of 45) and all the eye parameters. Each parameter has a "What is this?" dropdown with the biology description.
   - A **Test my eye** button.
3. **Results:** shown after Test my eye.
   - The score out of 100, a grade, whether the animal found its target, and a bar for each scoring factor.
   - A tip about the weakest factor.
   - A card about the real animal's eye: its settings, its token cost and score, and facts about it.
   - Any grade counts as an attempt. Retry resets the current animal’s drafts and keeps the last grade until the next submission. Next animal goes to the next unattempted level, wrapping around for out-of-order play.
4. **Exit survey** — After all four animals have been tested, regardless of pass or fail, the results button links to `#survey` and the home button reads Take exit survey. Choosing an answer returns home with feedback. Play again clears progress and starts the cat level.

`engine/progress.js` stores the current and attempted level IDs, each animal’s active eye type, drafts, most recent submitted design and a survey completion flag in browser local storage under `build-an-eye.progress.v1`. Local progress omits the survey answer and correctness. The database server counts survey answers separately. Older saves keep their attempt history, but need a new submission to display a grade if the old version saved no design. If storage is unavailable, progress lasts until the page reloads.

Changing any control hides the results, because the design has changed and needs testing again.

---

## The four animals

| Key (URL hash) | Animal | Habitat | Light level `L` | Target to find |
|---|---|---|---|---|
| `cat` | Domestic cat | Backyard at night | 0.0457 | Mouse hiding by the fence |
| `falcon` | Peregrine falcon | High above farmland | 2.44 | Tiny pigeon far below |
| `dragonfly` | Dragonfly | Sunny pond | 1.0 | Gnats, some at the far edges of the view |
| `dragon` | Stoplight loosejaw dragonfish | Deep sea | 0.05 | Shrimp visible only in its red searchlight |

The dragonfly replaced a box jellyfish that was in the first version.

---

## Eye parameters and token costs (45-token budget)

| Parameter | Control | Cost |
|---|---|---|
| Type of eye | Buttons | Pit & pinhole 2, Compound 13, Camera 10 |
| Aperture | Slider 0–10 | 1 per step |
| Aperture variability | Slider 0–6 | 1 per step |
| Photoreceptor density (all eyes) | Slider 0–8 | 1 per step |
| Rod-to-cone ratio (camera) | All Cones, Low, Medium, High, All Rods | Free |
| Rod length | Slider 0–8 | 1 per step |
| Color vision | Buttons | None 0, Mono 0, Di 4, Tri 8, Tetra 12, 5 or more 16 |
| Eye position | Slider 0 (facing forward) to 10 (on the sides) | Free (a trade-off) |
| Tapetum lucidum | Buttons | None 0, Yes 5 |
| Bioluminescence | Buttons on all eye types | No 0, Yes 10 |
| Multizonality | Compound only | No 0, Yes 12 |

Each animal starts with a Pit & pinhole eye and 43 of 45 tokens remaining. Changes are saved per animal and eye type, including untested designs. Returning to an animal restores its active draft and shows the most recent submission separately. Previewing the real eye leaves the draft intact until the player edits or tests the preview. Play again clears all drafts and attempts.

Pit & pinhole has only aperture, photoreceptor density, eye position and bioluminescence. It sees in grayscale and uses a fixed even split of density between rods and cones in the simulation. Compound eyes use density as the receptor count, with fixed aperture variability (0) and a fixed wide view (position 10). In bright habitats, the game approximates the benefit of multizonality by doubling light gathering and effective receptor count for the compound eye. This is a gameplay adjustment to the baseline formulas below.

All eyes convert density to receptor count by multiplying by 2.5. At Medium, density 8 reproduces 10 rods and 10 cones. Camera rod shares are 0%, 1/6, 1/2, 4/5 and 100%. Rod length remains independent.

Everything at maximum adds up to well over 45, which forces trade-offs. The game won't let the player go over budget: sliders stop at the remaining amount, and parameter buttons the player can't afford are greyed out.

By request, the parameter descriptions explain **only the biology**. All instructions about tokens are in the home page's "How to play" section. Please keep it that way.

---

## How the simulation works

All of this is in the `stats()` function. The numbers are tuned for gameplay and are not physically exact.

**Light (exposure `E`)**
```
S  = gather[type] × (0.4 + aperture×0.16) × (0.3 + rods×0.35 + cones×0.12) × (1 + rodLength×0.12) × (tapetum ? 1.6 : 1)
E0 = L × S / 1.5
```
gather: pinhole 0.15, compound 0.5, camera 1.

**Aperture variability** then pulls `E0` toward a comfortable 1.3, by up to a factor of `2^(variability×0.5)` (up to 8× at 6).

Exposure ranges:
- Below 0.35: nearly black.
- 0.35 to 0.7: dim and grainy (the picture gets darker and noisier).
- 0.7 to 3: good.
- Above 3: washed out (the picture fades toward white).

**Sharpness `A`** (0–1)
```
A = sharp[type] × min(1, 0.25 + 0.075 × receptors)
```
sharp: pinhole 0.12, compound 0.35, camera 1.

`receptors` depends on the light. In bright scenes (`L ≥ 0.3`) it is the number of cones. In dim scenes it is (cones + rods) × 0.3, because cones barely work in the dark and rods pool their signals.

What sharpness looks like:
- Blur is drawn by shrinking the picture and enlarging it again.
- Compound eyes are drawn as a mosaic of dots instead.

**Color**
- With **zero cones the player sees in gray**, whatever color vision they chose. The one exception is red light (below).
- Monochromacy shows grayscale.
- Dichromacy uses a red-green colorblindness filter.
- Trichromacy shows normal color.
- Tetrachromacy and "5 or more" increase saturation and reveal a hidden **ultraviolet layer** in violet (UV patterns on the falcon's pigeon and on the dragonfly's lily flowers).
- Rod-heavy eyes and dark scenes reduce saturation.

**Red light (dragonfish):** The red searchlight requires bioluminescence plus either cones with two or more pigment classes or an all-rod eye with a tapetum. With no color vision the beam reveals the shrimp in grayscale.

**Eye position**
- Facing forward narrows the view, with black edges at the sides, but gives more depth vision.
- On the sides shows the full width, with a faint dark strip in the middle where the two eyes overlap only a little.
- The readout converts this into rough degrees of view and of depth vision.

**Through the human eye:** a sharp trichromat view, with brightness set by the scene's real light level.

---

## Scoring

### Cat tuning

The cat preview shows moonlight with the pupil fully open. An additional dusk test uses 34 times the moonlight level and allows constriction according to aperture variability. In this game model, each receptor beyond 15 contributes a quarter of the usual additional light capture. This represents limited collecting area. Night brightness quality is cubed to emphasize low-light performance. Color credit requires two effective classes. The dusk factor rewards keeping exposure within 0.7–3. These are tuning choices for the game.

Run `node tools/optimize.mjs cat` to check the full cat design space. The optimizer asserts that every score of at least 95 spots the mouse and matches the reference type, switches, mix and color count. Perfect scores also have to stay within one step of each reference slider.

### Dragonfly tuning

A compound eye with multizonality earns credit for specialized upper and lower zones. The score uses the lower of upper-facet aperture relative to 0.72 and sharpness relative to 0.30, capped at full credit. Both are game tuning targets. Color carries 0.45 of the 1.45 total weight and zones carry 0.30. Run `node tools/optimize.mjs dragonfly` to verify the unique optimum and check all scores of 95 or higher.

### Falcon and dragonfish tuning

The falcon preview uses sunlight at 2.44. The shadow test uses 0.101 at full aperture. Shadow credit is the cube of exposure divided by 0.7, capped at full credit. A reflective layer reduces sharpness by 25% in this level.

The dragonfish uses full aperture, a receptor crowding threshold of 12.5, and a 0.58 exponent on the aperture factor for diminishing returns. Its brightness quality is cubed. An all-rod eye with a tapetum and no conventional color classes earns full credit for detecting its own beam.

These values are game balance parameters. Run `node tools/optimize.mjs` to check all four levels.

### Shared scoring rules

The `score()` function computes factors from 0 to 1 and weights them differently for each animal (the `w` field in `ANIMALS`):

- **bright:** 1 if exposure is in the good range, falling off on either side.
- **sharp:** sharpness divided by the sharpness the animal needs (`need.A`).
- **color:** color classes divided by what the animal needs (`need.col`).
- **red:** dragonfish only. Full credit requires a working searchlight and zero selected color classes. Other working searchlights receive 70% credit. In other habitats bioluminescence only affects the budget.
- **view:** how close eye position is to the animal's ideal (`need.pos`).

The score is the weighted average of these factors on a 100-point scale. The 45-token budget limits the design. Unspent tokens have no effect on the score.

Grades:

| Score | Grade | Result |
|---|---|---|
| 85 or more | "Evolution approves" | Pass |
| 65 to 84 | "A survivor" | Pass |
| 40 to 64 | "Struggling" | Fail |
| Below 40 | "Wouldn't last a day" | Fail |

For all four animals, missing prey overrides a passing score and gives a failing grade. The yes/no message about finding the target comes from each animal's `spot()` rule.

The real animals' settings, which are also the "See through the real eye" presets:

| Animal | Type | Ap | Ap. var. | Density | Rod-to-cone ratio | Rod length | Color | Position | Tapetum | Bioluminescence | Multizonality | Cost |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Cat | Camera | 10 | 6 | 6 | High | 4 | Di | 2 | Yes | No | — | 45 |
| Dragonfly | Compound | 2 | 0 | 2 | — | — | 5+ | 10 | No | No | Yes | 45 |
| Dragonfish | Camera | 7 | 0 | 5 | All Rods | 8 | None | 6 | Red-reflecting | Far-red and blue | — | 45 |
| Falcon | Camera | 8 | 5 | 8 | Medium | 2 | Tetra | 5 | No | No | — | 45 |

The comparison cards use the numeric settings in each animal's `real` object and descriptive labels under `answer` in [animals.md](copy/animals.md). Scores are calculated using the same rules as player designs.

Insects have no rods or cones. In the game, the dragonfly's photoreceptors count as cones, and its facts explain this to the player.

---

## Editing the game text

Open a file in [copy/](copy/), edit the text below its `##` heading, save and refresh the game. No rebuild is needed.

| File | What to edit |
|---|---|
| [parameters.md](copy/parameters.md) | Every “What is this?” description, parameter labels, slider endpoints and eye and color options |
| [animals.md](copy/animals.md) | Names, habitats, missions, success and failure messages and facts |
| [feedback.md](copy/feedback.md) | Grades, tips, scoring labels and real-eye comparisons |
| [general.md](copy/general.md) | Home page, instructions, buttons, readouts, accessibility labels and metadata |

Keep the `##` headings and placeholders such as `{animal}` intact. The headings identify each field, including numbered items such as `cat.facts.0`. You can edit the text without quotes or JavaScript escaping.

```markdown
## descriptions.aperture

The **aperture** controls how much *light* enters the eye.

- First point
- Second point
```

Use `**bold**`, `*italic*` or `***both***`. For descriptions, introductions, instructions, facts and tips, blank lines separate paragraphs and lines beginning with `- ` make bullet lists. Keep labels and buttons to a single line. Use Markdown when pasting formatted text. Raw HTML displays literally.

The camera ratio uses `{rods} {cones}` to combine the two separate descriptions in `parameters.md`. You can replace that whole expression with independent wording. Compound eyes share the aperture and photoreceptor density descriptions.

[COPY_REVIEW.md](COPY_REVIEW.md) tracks editorial decisions. The game loads the four Markdown files through `ui/copy.js` and renders the supported formatting with `ui/markdown.js`.

## Code map

- `index.html` and `style.css` hold the page structure and responsive styles.
- `main.js` registers animals, handles URL hashes, drafts and optional Claude hot snapshots, and schedules rendering.
- `animals/*.js` each define one habitat drawing, its objective, scoring weights, real eye and facts. Add its text to `copy/animals.md`. Import a new animal in `main.js` and add its URL key to `ANIMALS`.
- `eyes/*.js` define base cost, optical properties, available parameter keys, optional control overrides and drawing effects. Register new types in `engine/simulation.js` and update the eye type description.
- `engine/simulation.js` holds defaults, costs and vision math. Keep real presets within budget when changing costs.
- `engine/rendering.js` caches scene layers and applies visual effects. `engine/scoring.js` evaluates the design.
- `ui/controls.js` builds the panel and readouts. `ui/results.js` handles grades, tips and comparisons.

## History of requests so far

1. Built the original game: four animals (cat, box jellyfish, loosejaw dragonfish, peregrine falcon), 50 tokens, the parameters from the original brief, live view, scoring and real eyes.
2. Replaced the box jellyfish with a dragonfly.
3. Removed token instructions from the parameter descriptions and moved them to a How to play section on the home page.
4. Added the aperture variability parameter.
5. Renamed the view buttons to "Through the [animal]'s eye" and "Through the human eye".
6. Added a fifth color vision option, "5 or more", and gave it to the dragonfly.

---

## Open questions and things to check

- **Eye position description:** the original brief had this as "Eye position?" with no text, so the current description was written from scratch. Check that it matches what the team wants.
- **Eye types:** the original brief said there are 10 fundamentally different eye types but was cut off there. The game offers three (camera, compound, pit & pinhole) and says there are about 10 in total.
- **Color vision request:** the request for more than four color classes said "dragonfish". It was taken to mean the **dragonfly**, since the loosejaw dragonfish sees few colors. Confirm this with whoever asked.
- **Science checks before students use it:**
  - Whether the loosejaw dragonfish has a tapetum (the game says it has "a reflective layer behind the retina").
  - The exact number of dragonfly opsins and ommatidia (the game keeps these vague on purpose).
  - The settings chosen for each real eye, which are judgment calls for the game.
- **Simplifications:** the pictures are drawn with code, the light and sharpness math is invented for gameplay, and "Through the human eye" is approximate.
- **Possible next steps:**
  - More animals.
  - A side-by-side split view of the animal's eye and the human eye.
  - A teacher or answer page.
  - Sound.
  - Saving designs.

## Scoring analysis

Run `node tools/optimize.mjs > report.json` with Node 22.13 or newer to enumerate affordable settings and compare them with the [scoring baseline](SCORING.md). The script uses the game's controls, costs, simulation and scoring functions. It runs locally without dependencies or a browser.
