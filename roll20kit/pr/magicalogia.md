## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission
- [x] I have followed the [Character Sheet Standards](https://wiki.roll20.net/Building_Character_Sheets#Roll20_Character_Sheets_Repository)

## Game Details

- **Game name:** Madousho Taisen RPG Magicalogia (魔道書大戦RPG マギカロギア, Korean: 마도서대전 RPG 마기카로기아)
- **Publisher:** Adventure Planning Service (冒険企画局), published by Shinkigensha (新紀元社)
- **System / family:** Saikoro Fiction (the same family as Shinobigami)
- **Where the rules can be found:** Magicalogia core rulebook (Shinkigensha, April 2017) and the official Korean rules summary

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe: 

**Official sheet?** (leave unchecked for community sheets)
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached
- [ ] The publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm

## Description

A Korean community sheet for Magicalogia. It is a new sheet with its own field names, so it does not replace or change the existing `Magica_Logia` sheet. The select under the logo switches between the normal sheet, the bookkeeper (shokyou) sheet, the apprentice (yogyouja) sheet and the enemy sheet. The sheet is 830px wide.

**Skill list**
- 66 skills in six domains. Clicking a domain name picks the own domain (a diamond die in the domain color); clicking it again clears it. The gaps next to the own domain are painted automatically, and star and dark are joined only by the grimoire "Translation" or the awakening / grace checkbox.
- Clicking a skill name rolls 2D6 against the target number, which the sheet worker calculates from the learned skills, the gaps, the skills held by summoned archetypes and the apprentice's traits. Misfortune, scars and the misfortune count are handled on the cells.
- All dice buttons of the sheet show the face and color of the own domain.
- Soul skill (target 6, mana cost) and the apprentice's daily skill (editable target, starting at 7).
- World laws row under the conditions: unstable (mana decision), ill-omened space (a failed roll is a fumble), battle (+1 attack and defense), summon hindrance and spell hindrance (−2 to magic rolls of that type).

**Grimoire and magic**
- Grimoire rows with type, designated skill, cost, target, charge circles (up to the final source power) and aid. Rows whose cost is "none" cannot be charged.
- The magic die rolls with the designated skill and asks about the incantation once per row. Fourteen equipment grimoires are recognized by name and applied to the sheet while they are on, that is charged up to their cost or always when the cost is none (for example a third die, +1 to spell rolls, stat bonuses, the golden rule, mana from the own domain's die face).
- "Variable" designated skills roll a random skill first, then the card has a button to roll with it.
- Enemy sheet: leaders with total mana and sealing, magic rows linked to leaders, scenario, NPC table and handouts.
- Apprentice sheet: traits (3 rows; the trait skill counts as learned, the attribute follows the skill's domain, an unusable box), 6 anchors, grimoire rows named after anchors, mana decision that only sets the maximum.

**Archetypes**
- Archetype management under the logo: state, permanent, skills, level, block (click to take damage or heal), boost dice and the resistance roll against a spell's designated skill (with ward).

**Chat cards** (`magicalogia` roll template, sent with Custom Roll Parsing)
- Skill and magic rolls show the dice, the total, the target, doublets in the domain color, golden rule, manifestation (mana from the own domain's die), fumble and special. A fumble card has a button for the fumble table, a special card a button for 1D6.
- Mana decision shows the dice and the new mana. Anchors, archetypes, true form and lord post their text (true form and lord with an image address where given).
- Tables: scene, fumble, condition, event and fate change, random skill (all domains or one domain), nD6 and D66.

**Testing**
- 193 checks in a simulated sheet-worker environment: targets and gaps, own domain, misfortune and scars, soul and daily skills, equipment grimoires and charge, incantation, variable skills, archetypes and resistance, apprentice rules, world laws, enemy leaders and NPCs, tables and dice cards.
- Rendered the sheet and the chat cards in a browser with the sheet CSS, in light and dark mode. Text areas keep line breaks and grow with their text.

**About rules text:** the sheet carries the field names of the official character sheets. The text of the five rolled tables comes from the official Korean rules summary. Grimoire names are only used inside the sheet worker to recognize equipment; their rules text is not included. No logos or artwork from the books are used; the faint sigil behind the archetype area is an image drawn for this sheet (`images/sigil.png`).

## New Character Sheet Questionnaire

- **Game name:** Madousho Taisen RPG Magicalogia
- **Publisher:** Adventure Planning Service (Shinkigensha)
- **System / family:** Saikoro Fiction
- **Where the rules can be found:** Magicalogia core rulebook (Shinkigensha, April 2017)

**Publication status** (check one):
- [x] Traditionally published game
- [ ] Independently / self-published game
- [ ] Unofficial fan game, hack, or homebrew system — describe:

**Sheet Status**
- [x] This is a community or fan-made character sheet with no affiliation to the publisher.
- [ ] The publisher has authorized this as an official Roll20 sheet with their name attached and the publisher has contacted [licensing@roll20.net](mailto:licensing@roll20.net) to confirm
