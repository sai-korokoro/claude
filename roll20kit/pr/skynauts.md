## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission
- [x] I have followed the [Character Sheet Standards](https://wiki.roll20.net/Building_Character_Sheets#Roll20_Character_Sheets_Repository)

## Game Details

- **Game name:** Skynauts (歯車の塔の探空士, Korean: 톱니바퀴 탑의 탐공사)
- **Publisher:** KADOKAWA. By 中西詠介 / Adventure Planning Service (冒険企画局). Korean edition by TRPG Club
- **System / family:** Skynauts (its own 2D6 system)
- **Where the rules can be found:** core rulebook (KADOKAWA, February 2021, ISBN 978-4-04-073915-1); Korean core rulebook (TRPG Club, April 2024, ISBN 979-11-88546-47-3)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Official sheet?** (leave unchecked for community sheets)
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached
- [ ] The publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm

## Description

A Korean community sheet for Skynauts. The sheet type select in the title bar switches between five sheets: character, airship, quest, flight and trophy. The layout is made for the small popup window (830px) and stretches up to 1400px.

**Character sheet**
- Profile with a portrait, four abilities with strong and weak marks, 18 clickable hit points, conditions, skills with clickable uses, and bonds.
- The dice of the eight listed checks follow the ability marks.

**Airship sheet**
- Ship map of 66 cells. In design mode the player types part names and neighbouring cells with the same name are drawn as one part. In play mode a click marks a cell as damaged or on fire.
- Phlogiston, battle range, durability and lists of parts and weapons.

**Quest, flight and trophy sheets**
- Five quest stages with a round counter, a flight area map of 75 cells with event marks and the position of the ship, a scene counter with clues, and four trophies.

**Rolls** (a `skynauts` roll template)
- Checks roll 2D6 or more, keep the two highest dice and show success, failure, special or fumble against the target number. Extra dice and a raised fumble value can be typed in.
- Weapon damage reads the printed notation (for example `D46[...]/2`), rolls a place for every shot and shows the cells that were hit on a small map.
- The navigation roll (1D6) and speech bubble buttons that post skills, parts and stages to chat.
- No roll changes a value on the sheet.

**Testing**
- 141 checks in a simulated sheet-worker environment. 600 random rolls were worked out again separately and all of them matched.
- Rendered the five sheets in a browser with the sheet CSS, in light and dark mode, in windows from 760px to 1400px wide and with long texts in every field. Every roll and chat button was clicked in a simulated Roll20 page in light and dark mode, and no chat card overflowed. The cards were also checked by layout calculation at 220px to 340px. The final text centering was checked by layout calculation, also with a phone text size of 80% to 115%.

**About rules text:** the sheet carries field names, the names of the steps and event types of the official flight sheet and the short results of its 1D6 navigation roll. Descriptions are left out: skill, part, weapon, stage and trophy fields are blank inputs for the player. No logos or artwork are used.

## New Character Sheet Questionnaire

- **Game name:** Skynauts
- **Publisher:** KADOKAWA
- **System / family:** Skynauts (its own 2D6 system)
- **Where the rules can be found:** core rulebook (KADOKAWA, February 2021, ISBN 978-4-04-073915-1); Korean core rulebook (TRPG Club, April 2024, ISBN 979-11-88546-47-3)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Sheet Status**
- [x] This is a community or fan-made character sheet with no affiliation to the publisher.
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached and the publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm
