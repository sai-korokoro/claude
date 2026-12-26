<!-- 제목: [nechronica] Bugfix: Restore missing brackets on the 3rd and 4th action dice
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:nechronica-dice-fix?expand=1 -->
## Title

[nechronica] Bugfix: Restore missing brackets on the 3rd and 4th action dice

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- In the Action roll button, `roll3` and `roll4` were missing the opening `[[`, so they were not inline rolls. The 3rd and 4th dice (dice count 3 or more) were not rolled or counted in the result.
- This adds `[[` back in those two places. Nothing else is changed: no attribute names, CSS or translations.
- The brackets were present in [b15b5833](https://github.com/Roll20/roll20-character-sheets/commit/b15b5833d511f56c39ad6e8edd1a78e2c1a5a2e7) and have been missing since [a7b2f3af](https://github.com/Roll20/roll20-character-sheets/commit/a7b2f3af3abe7ff5e501ad4dee76858fe8ddc1e4).
- Found by reading the code; not yet tested in a live game.
