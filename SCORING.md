# Scoring baseline

The optimizer evaluated 5,798,474 affordable settings per animal, including 2,178 pit eyes, 2,926 compound eyes and 5,793,370 camera eyes. Counts refer to distinct control settings. Several settings can produce identical vision. These counts do not estimate how often players will find a design.

Every answer key costs 45, scores 100 and spots prey. Every other design scoring 100 also spots prey. Requiring prey detection would eliminate many passes but leave every current perfect score intact.

## Current game

| Animal | Perfect scores | Perfect with wrong type or switches | Cheapest perfect cost | Passing settings that miss prey |
|---|---:|---:|---:|---:|
| Cat | 69,175 | 42,766 | 24 | 997,096 |
| Falcon | 14,602 | 5,571 | 28 | 1,173,169 |
| Dragonfly | 21,573 | 21,570 | 29 | 1,332,441 |
| Dragonfish | 10,723 | 4,809 | 35 | 588,321 |

Switches include tapetum, bioluminescence and, for compound eyes, multizonality. Matching these and eye type still allows large slider differences.

### Highest scores by eye type and by flipping one required switch

Switch columns fix the correct eye type and invert the named switch. All other controls are free to vary.

| Animal | Pit | Camera | Compound | Opposite tapetum | Opposite bioluminescence | Opposite multizonality |
|---|---:|---:|---:|---:|---:|---:|
| Cat | 40 | 100 | 50 | 100 | 100 | — |
| Falcon | 45 | 100 | 66 | 100 | 100 | — |
| Dragonfly | 69 | 100 | 100 | 100 | 96 | 100 |
| Dragonfish | 17 | 100 | 55 | 100 | 67 | — |

### Settings that appear in perfect designs with the correct eye type

| Animal | Aperture | Variability | Density | Rod share | Rod length | Color classes | Position |
|---|---|---|---|---|---|---|---|
| Cat | 0–10 | 0–6 | 4–8 | 0%, 1/6, 50%, 80% | 0–8 | 2–5 | 2 |
| Falcon | 0–10 | 0–6 | 4–8 | 0%, 1/6, 50% | 0–8 | 4–5 | 5 |
| Dragonfly | 0–10 | Locked | 2–8 | — | — | 5 | 10 |
| Dragonfish | 0–10 | 0–6 | 1–8 | All | 0–8 | 0–4 | 6 |

Each range describes one control independently. Combining arbitrary values from a row may exceed the budget or reduce performance.

## Experiment with a 35-token incompatible eye and mandatory prey detection

The experiment replaces the base cost of an incompatible camera or compound eye with 35. Pit eyes retain their original cost. It filters out designs that miss prey and keeps the existing numerical score.

| Animal | Perfect scores remaining | Wrong type or switches remaining | Best incompatible type that spots prey |
|---|---:|---:|---|
| Cat | 69,175 | 42,766 | None |
| Falcon | 14,602 | 5,571 | None |
| Dragonfly | 54 | 51 | Camera, 87 |
| Dragonfish | 10,723 | 4,809 | None |

### Why the remaining ties matter

- A 24-token cat scores 100 with aperture 0, variability 5, density 5, 80% rods, length 0, two colors, position 2 and both switches off. Aperture 0 still admits light in the simulation. Variability can boost dim exposure into the full-credit range without the tapetum.
- A 39-token compound dragonfly scores 100 with aperture 3, density 7, five colors and all switches off. Density alone can reach the sharpness target. The score has no separate requirement for multizonality.
- The falcon reaches 100 at density 6 with aperture, variability and rod length all at zero, 1/6 rods, four colors, position 5 and both switches off. The sharpness calculation saturates once there are enough effective cones.
- The dragonfish can earn full searchlight credit with bioluminescence and two pigment classes even without a tapetum. The code checks selected pigments on that path even when the retina has no cones.

Prioritize testing the reward for each defining adaptation within the correct eye type. Tightening the budget for incompatible eye types alone cannot remove these examples.

## Reproduction

Run `node tools/optimize.mjs > report.json` with Node 22.13 or newer. The JSON includes the cheapest example at each maximum in `best` and the best prey-spotting examples by eye type in `proposed`. A missing type in `proposed` means no affordable build of that type spots prey. The script checks that each reference design remains affordable, scores 100 and spots prey.

## Cat after tuning

The tables above describe the original game. Running `node tools/optimize.mjs cat` after the moonlight and dusk changes finds two perfect designs among 5,798,474 settings. Both spend 45 tokens. The alternative changes aperture from 10 to 9 and rod length from 4 to 5. All other controls match the reference.

The highest scores for pit and compound eyes are 45 and 46. Among camera eyes, the highest score without a tapetum is 91, with bioluminescence 71, with a different receptor mix 92 and with a different color count 92. Missing the mouse always fails. Eye prices remain unchanged.

## Dragonfly after tuning

Of 5,798,474 affordable settings, only the 45-token reference scores 100. All scores of 95 or higher spot the gnats and match the reference architecture, switches and five color classes. Missing prey always fails. The level now scores specialized zones and gives color more weight. Prices are unchanged.

| Constraint | Best score |
|---|---:|
| Pit eye | 46 |
| Camera eye | 79 |
| Compound without multizonality | 79 |
| Compound with bioluminescence | 81 |
| Compound with tapetum | 89 |
| Compound with fewer than five color classes | 94 |

Run `node tools/optimize.mjs dragonfly` to reproduce the search.

## Final four-level verification

Run `node tools/optimize.mjs` to check all 5,798,474 settings per level. Counts include different slider settings that produce equivalent images. They do not measure player difficulty.

| Level | Passing | Scores ≥95 | Perfect | Passing without prey |
|---|---:|---:|---:|---:|
| Cat | 42,826 | 21 | 2 | 0 |
| Falcon | 321,301 | 78 | 2 | 0 |
| Dragonfly | 422,619 | 2 | 1 | 0 |
| Dragonfish | 6,068 | 40 | 1 | 0 |

All four reference designs score 100. The falcon's only other perfect eye moves one token from aperture to rod length (7 and 3). The dragonfish reference is its sole optimum. Every score of at least 95 matches the reference type, switches, color count and receptor mix where available. The optimizer checks each perfect slider against a one-step tolerance.

| Highest score under constraint | Falcon | Dragonfish |
|---|---:|---:|
| Pit eye | 36 | 13 |
| Compound eye | 57 | 35 |
| Camera with opposite tapetum setting | 89 | 51 |
| Camera with opposite bioluminescence setting | 82 | 70 |
| Camera with different receptor mix | 93 | 70 |
| Camera with different color count | 94 | 91 |

A dragonfish without bioluminescence can score 70 but always fails the prey check. The results panel and home cards both apply the same rule.
