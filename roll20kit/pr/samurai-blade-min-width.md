<!-- 제목: [Samurai Blade] Bugfix: Minimum width so zoomed sheets do not overlap
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:samurai-blade-min-width?expand=1 -->
## Title

[Samurai Blade] Bugfix: Minimum width so zoomed sheets do not overlap

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- The sheet keeps a minimum width of 640px. With Roll20's zoom control at 67% or less, or in a narrow window, the profile fields used to overlap the life box. Now the sheet scrolls sideways instead. Nothing changes at the default window size.
- Removed CSS that never takes effect. No visual change.
