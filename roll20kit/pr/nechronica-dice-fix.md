<!-- PR #15896 (가지 nechronica-dice-fix). 2026-12-26 합산 · 대실패 수정을 합치며 제목 · 본문을 바꿈
     제목: [nechronica] Bugfix: Fix dice rolls and critical failure results -->
## Title

[nechronica] Bugfix: Fix dice rolls and critical failure results

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- **Action roll, 3rd and 4th dice:** `roll3` and `roll4` were missing the opening `[[`, so these dice were not rolled or counted. The brackets were present in [b15b5833](https://github.com/Roll20/roll20-character-sheets/commit/b15b5833d511f56c39ad6e8edd1a78e2c1a5a2e7) and have been missing since [a7b2f3af](https://github.com/Roll20/roll20-character-sheets/commit/a7b2f3af3abe7ff5e501ad4dee76858fe8ddc1e4).
- **Talk, Madness and Attack rolls:** with a dice count of 2 or more the dice were added together, so 4 and 7 became 11, a critical success. In the core rulebook (p. 96-97) dice are never added together, so these buttons now keep the highest die (`kh1`). Rolls with one die are unchanged.
- **Critical failure:** it is now decided by the modified result (1 or less, p. 96) in all four roll templates. Before, it looked only at a natural 1, so 1+1 was shown as a critical failure and 2-1 as a normal failure. Nine CSS rules that this made unnecessary are removed.
- No attribute names or translations are changed, so existing characters keep their data.
- Checked by rendering the templates with the sheet's CSS in a browser; not yet tested in a live game.
