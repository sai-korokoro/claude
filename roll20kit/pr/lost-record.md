## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission
- [x] I have followed the [Character Sheet Standards](https://wiki.roll20.net/Building_Character_Sheets#Roll20_Character_Sheets_Repository)

## Game Details

- **Game name:** Lost Record (ロストレコード, Korean: 로스트 레코드)
- **Publisher:** KADOKAWA (富士見書房 / Fujimi Shobo). By 齋藤高吉 / 冒険企画局 (Bouken Kikaku Kyoku)
- **System / family:** Lost Record (its own system)
- **Where the rules can be found:** core rulebook ロストレコード (KADOKAWA, November 2019), https://fujimi-trpg-online.jp/game/lostrecord.html

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe: 

**Official sheet?** (leave unchecked for community sheets)
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached
- [ ] The publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm

## Description

A Korean community sheet for Lost Record, a game about people brought back for one last day in a world that has already ended. The select in the title bar switches between the three sheets of the game: Character, Quest and Area. The sheet follows the window width from 760px up to 1400px.

**Character sheet**
- Profile, three abilities with their saved values, electric power with a battery, and the modifier and difficulty of the next roll.
- Six regrets, six records with their FBE, memos and items. Each line shows whether it has been saved.

**Quest sheet**
- The outline of a quest and three tables of steps and methods.

**Area sheet**
- Seven areas with their characters, items and notes.

Every section of the character sheet folds, and the folded line still shows its main values.

**Rolls** (a `lostrecord` roll template)
- Ability rolls: 2D6 plus the ability and the modifier, against the difficulty if there is one. A double six is an automatic success. When a record is picked, the roll spends one power and keeps the best two of 3D6.
- Regrets: the die next to a regret rolls the last roll again. Recalling a regret or saying goodbye to it posts a card. A goodbye also copies its target into the first empty record.
- FBE: one button per attribute fires every FBE of that attribute and spends as much power.
- Save and load: save keeps the abilities and marks every written line. Load brings the abilities back and tells how many lines were not saved. It never deletes anything.

**Testing**
- 207 checks in a simulated sheet-worker environment: rolls, records, rerolls, regrets, FBE, power, save and load, the quest card.
- Rendered in a browser with the sheet CSS, in light and dark mode, with the sheet from 778px to 1400px wide. Text areas grow with their text.

**About rules text:** the sheet carries field labels only. Records, FBE and quests are blank inputs for the player. No logos or artwork are used.

## New Character Sheet Questionnaire

- **Game name:** Lost Record
- **Publisher:** KADOKAWA (Fujimi Shobo)
- **System / family:** Lost Record (its own system)
- **Where the rules can be found:** core rulebook ロストレコード (KADOKAWA, November 2019), https://fujimi-trpg-online.jp/game/lostrecord.html

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Sheet Status**
- [x] This is a community or fan-made character sheet with no affiliation to the publisher.
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached and the publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm
