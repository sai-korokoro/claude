<!-- 제목: [Beginning Idol] Bugfix: Minimum width for zoomed sheets, text boxes grow while typing
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:beginning-idol-min-width?expand=1 -->
## Title

[Beginning Idol] Bugfix: Minimum width for zoomed sheets, text boxes grow while typing

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- The sheet keeps a minimum width of 680px. With Roll20's zoom control at 75% or less, or in a narrow window, skill names used to spill out of their cells. Now the sheet scrolls sideways instead. Nothing changes at the default window size.
- Text boxes grow while typing, not only after leaving the field.
- Removed CSS and class names that never take effect. No visual change.
- Preview image re-taken as an empty sheet.
