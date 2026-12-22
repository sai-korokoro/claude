<!-- 제목: [Blood Moon (Korean)] Bugfix: Skill list marks, full-width layout, recovery check
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:blood-moon-skill-list?expand=1 -->
## Title

[Blood Moon (Korean)] Bugfix: Skill list marks, full-width layout, recovery check

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- Skill list: a learned skill shows a crescent moon in its circle and a bold name and target number. An unusable skill (part damage cross, panic) gets a thin grey hatch, a red name and one red line through the circle and the name; its target number is dimmed.
- The 15 body and mind part cells are grey, as on the paper sheet.
- Full-width layout: every block lines up with the title band. Narrower number column so long skill names fit.
- Recovery check button under the part damage total: 1D6 for hunters, 2D6 for monsters (1D6 after the weak point is hit), plus a modifier. Success when the roll is higher than the number of part damages; automatic failure when all ten body parts are hit.
- Items: at most 6 rows (the add button hides at 6). New sheets start with one empty row in abilities, happiness and relations.
- Title band is slimmer with a smaller BLOOD MOON. The skill list bar uses the same dark band, an English SKILLS title in the same font, and the same left edge. The heart before the sheet type menu is gone.
- Checkboxes are red. Text inputs no longer pick up the base 10px bottom margin. Dice icons and the title sit on whole pixels.
- Battle tab: the retreat and persuade buttons now turn red while armed, like the other check buttons.
- Opening a sheet no longer rewrites computed fields with the same values (target numbers, durability, cost totals). Only changed values are written, so reopening a sheet writes nothing.
- Removed CSS that never takes effect (overridden declarations, textarea settings from before the auto-height wrapper, unused classes). No visual change.
- The sheet keeps a minimum width of 800px. With Roll20's zoom control or a narrow window, the stats column used to collapse and cover the skill list; now the sheet scrolls sideways instead.
- Preview image re-taken.
