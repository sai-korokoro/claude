## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission
- [x] I have followed the [Character Sheet Standards](https://wiki.roll20.net/Building_Character_Sheets#Roll20_Character_Sheets_Repository)

## Game Details

- **Game name:** Jinki Ketsumei RPG Bloodpath (人鬼血盟RPG ブラッドパス, Korean: 인귀혈맹 RPG 블러드패스)
- **Publisher:** Shinkigensha (新紀元社), Role&Roll Books
- **System / family:** Bloodpath (its own system, played with playing cards instead of dice)
- **Where the rules can be found:** Bloodpath core rulebook (Shinkigensha, December 2019)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe: 

**Official sheet?** (leave unchecked for community sheets)
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached
- [ ] The publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm

## Description

A Korean community sheet for Bloodpath. The official character sheet (v2, left page | right page) and the record sheet are two tabs. The sheet type select in the first tab switches between human, vampire and enemy. The sheet is 800px wide by default and grows up to 1400px with the window.

**Character sheet tab**
- Profile, free field with a square portrait, factor, mastery, abilities (human: Technique ♠ and Emotion ♣, vampire: Blood ♥ and Thought ♦), durability and initiative.
- Blood pact (partner and mark), and a second blood pact that folds open for a three-person pact. Field names change with the sheet type.
- "Advanced" checkbox in the header shows the scar field and the skill effect memo of the advanced sheet.
- Blood force (3 rows) and skills (6 rows), each with a chat button.

**Record sheet tab**
- GM, scenario, current durability with a note, initiative.
- Blood path strength: 1 is always on, 2 and 3 are checked when the turn themes are achieved. The strength sets the hand size shown in the header (3 / 4 / 5) and unlocks the blood force rows (row 1 at strength 2, rows 2 and 3 at strength 3). Locked rows are dimmed.
- Investigation progress 1 to 15 (click to set) and info 1 / 2 with a disclosure value. The info header shows "open" once the progress reaches the value, otherwise how much is left.

**Enemy sheet**
- Name, class, origin, threat, type, life (current / max, with life card pictures you can click), initiative, behavior and notes.
- Enemy skills: 6 rows by default, up to 12 with − / +, each with a chat button.

**Cards** (no dice: the sheet worker sends finished values to a `bloodpath` roll template)
- Card pad: pick a suit, then a rank or a joker, to lay out the played cards; click a card to take it back. The sum counts face cards as 10 and aces as 11.
- Investigation: the first played card plus the ability that matches its suit (nothing for the other suits, the higher ability for a joker). 15 or more is a success (progress +2), otherwise a failure (+1). The progress is not raised automatically because it is shared by the whole pact.
- Skill, blood force and enemy skill buttons post the row with the played cards, then clear them. A blood force row above the current strength gets a note on the card.
- Rolls are public or whispered to the GM, and there is a GM whisper button.
- The header shows durability, strength, hand size, blood force, investigation progress (enemy: life and initiative).

**Testing**
- 55 checks in a simulated sheet-worker environment: card pad and jokers, investigation (matching suit, other suits, joker, 14 as a failure, vampire abilities), blood path strength, blood force locks, skill and enemy skill cards, progress and info disclosure, life cards, enemy rows, whisper.
- Rendered the sheet and the chat cards in a browser with the sheet CSS, in light and dark mode, at 800px and 1500px window width. Text areas keep line breaks and grow with their text.

**About rules text:** the sheet only carries the field names of the official character sheet and record sheet. Rows and text printed on them (preset blood force and skill rows, the blood force condition text, the investigation rules box, the combat flow boxes) are left out. No logos or artwork are used.

## New Character Sheet Questionnaire

- **Game name:** Jinki Ketsumei RPG Bloodpath
- **Publisher:** Shinkigensha
- **System / family:** Bloodpath
- **Where the rules can be found:** Bloodpath core rulebook (Shinkigensha, Role&Roll Books, December 2019)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Sheet Status**
- [x] This is a community or fan-made character sheet with no affiliation to the publisher.
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached and the publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm
