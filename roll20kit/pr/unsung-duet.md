## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission
- [x] I have followed the [Character Sheet Standards](https://wiki.roll20.net/Building_Character_Sheets#Roll20_Character_Sheets_Repository)

## Game Details

- **Game name:** Unsung Duet (アンサング・デュエット, Korean: 언성듀엣)
- **Publisher:** KADOKAWA (Fujimi Shobo). By 瀧里フユ / どらこにあん
- **System / family:** Unsung Duet (its own system)
- **Where the rules can be found:** core rulebook (KADOKAWA, October 2020, ISBN 978-4-04-073848-2): https://www.kadokawa.co.jp/product/322006000813/

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe: 

**Official sheet?** (leave unchecked for community sheets)
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached
- [ ] The publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm

## Description

A Korean community sheet for Unsung Duet, a game for two characters. Like the official character sheet, one sheet holds both of them side by side. Each side picks its role, binder or shifter: the binder side is white and the shifter side is black, and the colors follow the role. The sheet follows the window width from 740px up to 1400px.

**Sheet**
- Role, name, age, sex, organization, setting notes and a portrait for each character. The left portrait is the Roll20 avatar, the right one is an image URL field.
- Six fragments per character with a variant field and an oblivion check. Checking oblivion dims the fragment and highlights the variant. A chat button posts the line.
- The otherworld depth in the middle, 6 fragment effect boxes and 12 more boxes for uses gained later.
- Lost fragments, story fragment and precious memory.

**Rolls** (custom roll parsing, cards in an `unsungduet` roll template)
- Binder check (2D6) and shifter check (1D10) against the depth, with success or failure.
- The binder card has a "fragment effect +2" chat button. It posts a new card with the raised result and checks the next free box on the sheet. It can be used several times in a row.
- Resistance roll (1D6) after the session.

**Testing**
- 43 checks in a simulated sheet-worker environment: both checks, results against the depth, repeated fragment effects and box counting, swapped roles, fragment output, resistance roll.
- Rendered the sheet and the chat cards in a browser with the sheet CSS, in light and dark mode, in windows from 480px to 1600px wide. Text areas grow with their text.

**About rules text:** the sheet carries the field names of the official character sheet and two short labels printed on it (check +2, from the 7th on). No descriptions or tables from the rulebook are included, and the fragment and variant fields are blank inputs. No logos, artwork or image files are used.

## New Character Sheet Questionnaire

- **Game name:** Unsung Duet
- **Publisher:** KADOKAWA (Fujimi Shobo)
- **System / family:** Unsung Duet
- **Where the rules can be found:** ISBN 978-4-04-073848-2 (https://www.kadokawa.co.jp/product/322006000813/)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Sheet Status**
- [x] This is a community or fan-made character sheet with no affiliation to the publisher.
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached and the publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm
