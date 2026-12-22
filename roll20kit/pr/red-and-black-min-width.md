<!-- 제목: [Red and Black] Bugfix: Minimum width for zoomed sheets, line breaks in chat cards, text boxes grow while typing
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:red-and-black-min-width?expand=1 -->
## Title

[Red and Black] Bugfix: Minimum width for zoomed sheets, line breaks in chat cards, text boxes grow while typing

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- The sheet keeps a minimum width of 700px. With Roll20's zoom control at 75% or less, or in a narrow window, inputs used to overlap or stick out of the sheet. Now the sheet scrolls sideways instead. Nothing changes at the default window size.
- Line breaks typed in text fields now reach the chat card. They used to become spaces.
- Text boxes grow while typing, not only after leaving the field.
- Removed CSS and class names that never take effect. No visual change.
- Preview image re-taken as an empty sheet.
