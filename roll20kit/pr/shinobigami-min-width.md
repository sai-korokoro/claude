<!-- 제목: [Shinobigami] Bugfix: Minimum width so zoomed sheets do not overlap
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:shinobigami-min-width?expand=1 -->
## Title

[Shinobigami] Bugfix: Minimum width so zoomed sheets do not overlap

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- The sheet keeps a minimum width of 800px. With Roll20's zoom control at 75% or less, or in a narrow window, skill names used to cover the next column and the headers wrapped. Now the sheet scrolls sideways instead. Nothing changes at the default window size.
- Removed CSS and class names that never take effect. No visual change.
