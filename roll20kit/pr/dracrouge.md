## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission
- [x] I have followed the [Character Sheet Standards](https://wiki.roll20.net/Building_Character_Sheets#Roll20_Character_Sheets_Repository)

## Game Details

- **Game name:** Jouyakoku Kishitan RPG Dracrouge (常夜国騎士譚RPG ドラクルージュ, also romanized Dracurouge, Korean: 상야국 RPG 드라크루주)
- **Publisher:** KADOKAWA. Game design by Ryo Kamiya and Incog Lab (神谷涼 / インコグ・ラボ). Korean edition by Mixberry Lab.
- **System / family:** Dracrouge (its own system)
- **Where the rules can be found:** Dracrouge core rulebook (KADOKAWA, March 2016, ISBN 978-4-04-070852-2): https://www.kadokawa.co.jp/product/321511000454/

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe: 

**Official sheet?** (leave unchecked for community sheets)
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached
- [ ] The publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm

## Description

A Korean community sheet for Dracrouge. It follows the two pages of the official character sheet in one portrait column (830px). A switch in the header turns it into the heretic sheet from Heretica Noir; only the field names change, so a character keeps its values.

**Sheet**
- Portrait and crest squares (the crest is an image URL field), epithet, name, bloodline, house, road, symbol and color, then appearance and past.
- Episodes (1 to 5 rows), bonds (4 to 8 rows), battle actions and daily actions (3 to 6 rows each), each with − / + buttons. Hidden rows keep their values.
- Bonds: five noir boxes and five rouge boxes per row, each picked from the six emotions of that side, and the indelible bond marks on both sides of the target. When one side has all five boxes filled, a "full" button appears. It raises thirst (noir) or relief (rouge) by 1 and clears the boxes; an indelible bond keeps its first box.
- Thirst turns red at 3 or more. Cheer points (dread points on the heretic sheet) and the action order, with the character's own road highlighted.

**Rolls** (custom roll parsing, cards in a `dracrouge` roll template)
- Action check: 4D6, plus the cheer points spent and any other modifier (asked in queries). Spent cheer points are taken off the sheet, capped at what the character has. Every pair of 1s or 6s adds a glory die worth 10, and thirst is added to the highest die. The results stay in a dice tray on the sheet.
- Using an action: pick dice in the tray, then press ▶ on an action row. The card shows the picked dice and their sum against the target number (activated or short), with range, target and effect. Used dice are dimmed, and each action can be used once per check.
- Reroll (same number of dice, no cheer points), resist check (resist power dice against the opposing target number: equal or more when the action targets oneself, more when it targets another), fall table roll (2D6 − thirst; the table itself is not included) and quench (relief −1, thirst −1).
- Rolls are public or whispered to the GM (DR).

**Testing**
- 47 checks in a simulated sheet-worker environment: row counts, full bonds, action check dice with glory dice and thirst, cheer point cap, tray and action use, resist, fall table, quench, whisper.
- Rendered the sheet and the chat cards in a browser with the sheet CSS, in light and dark mode. Text areas keep line breaks and grow with their text.

**About rules text:** the sheet only carries the field names of the official character sheets. Text printed on the sheets (default actions, thirst and relief explanations) is left out, and the fall table is not included. No logos or artwork are used.

## New Character Sheet Questionnaire

- **Game name:** Jouyakoku Kishitan RPG Dracrouge
- **Publisher:** KADOKAWA
- **System / family:** Dracrouge
- **Where the rules can be found:** ISBN 978-4-04-070852-2 (https://www.kadokawa.co.jp/product/321511000454/)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Sheet Status**
- [x] This is a community or fan-made character sheet with no affiliation to the publisher.
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached and the publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm
