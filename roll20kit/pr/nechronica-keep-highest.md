<!-- 제목: [nechronica] Bugfix: Use the highest die instead of the sum in Talk, Madness and Attack rolls
     #15896 (nechronica-dice-fix) 위에 쌓은 가지 — #15896 이 머지된 뒤 master 를 들여오고 연다
     링크: https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:nechronica-keep-highest?expand=1 -->
## Title

[nechronica] Bugfix: Use the highest die instead of the sum in Talk, Madness and Attack rolls

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

- With a dice count of 2 or more, the Talk, Madness and Attack buttons added the dice together (`2d10`), so for example 4 and 7 became 11, a critical success.
- In the core rulebook (p. 96-97) each die is checked on its own and extra dice are never added together. The buttons now keep the highest die (`kh1`). The Action button already checks each die separately.
- Rolls with one die are unchanged. No attribute names, CSS or translations are changed.
- Not yet tested in a live game.
