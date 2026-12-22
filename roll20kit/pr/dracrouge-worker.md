<!-- 제목: [Dracrouge] Bugfix: Buttons save values once, minimum width for zoomed sheets
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:dracrouge-worker?expand=1 -->
## Title

[Dracrouge] Bugfix: Buttons save values once, minimum width for zoomed sheets

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- Action roll, clear dice, action and full-bond buttons now save all their values in one silent write. Before, each changed cell started its own handler and another save (up to 19 saves for one action roll). Results are the same.
- Opening a sheet no longer saves values that did not change.
- The sheet keeps a minimum width of 620px. With Roll20's zoom control at 50% or less, or in a narrow window, action labels used to overlap. Now the sheet scrolls sideways instead. Nothing changes at the default window size.
- Removed CSS that never takes effect. No visual change.
