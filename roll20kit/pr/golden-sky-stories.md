<!-- 가지 golden-sky-stories-redesign (2026-12-28 올림). PR 은 사용자가 이 링크로 연다:
     https://github.com/Roll20/roll20-character-sheets/compare/master...sai-korokoro:Blood-Moon-Korean-:golden-sky-stories-redesign?expand=1
     제목: [Golden Sky Stories] Update: New layout, dark mode, buttons and chat cards
     Roll20 방에서 직접 본 뒤에는 Testing 의 마지막 줄을 고친다 -->
## Title

[Golden Sky Stories] Update: New layout, dark mode, buttons and chat cards

## Checklist (all required)

- [x] Title follows the format above
- [x] Changes are limited to a single sheet folder
- [x] No changes to `translations/*.json` (the sheet's own `translation.json` is fine)
- [x] No publisher IP (logos, art, rules text) without documented permission

## Description

**Overhaul of an unmaintained sheet:** the last content change to this folder was on 2024-01-25 (a missing `name` on one textarea, from another contributor), and the original author last changed it in October 2019. Existing attributes are kept, so characters in running campaigns keep their data (details below).

**Review request:** @mortaine, you wrote the original sheet as @stephanieroll20 (#5606). If you see this, I would be glad to have your review, and please say so if you would rather not have this change. Your name and user ID in `sheet.json` are unchanged.

Before: the sheet is a set of plain fields with no buttons or chat output, and it has no dark mode.

After: the same fields in a new layout, with buttons for the arithmetic, chat cards for checks and powers, and Roll20 dark mode.

**What is new**
- **Checks:** the button next to each attribute asks how much Feelings to spend (a negative number lowers the result), subtracts it and posts the result.
- **Powers:** the button next to a power or an additional power subtracts its Wonder cost and posts a card. If there is not enough Wonder or Feelings, nothing is subtracted and the card says so.
- **Connections:** the strengths are clickable squares, and two arrows show the totals. Clicking an arrow adds its total to Wonder or Feelings for an interlude.
- **Dreams, Wonder, Feelings and Memories** have plus and minus buttons, and Dreams also has 20 clickable circles.
- **New optional fields:** player, portrait, true form notes and a number for each weakness.

**Existing characters**
- All 31 attributes and 4 repeating sections keep their names and value types. Opening the sheet changes none of the saved values. It only adds `sum_you` and `sum_partner` for the totals on the arrows.
- The connection strengths were radio inputs and are now a hidden input with buttons, using the same names and values.
- The default "Acceptance" in `yourtownconnection2` is now a translatable placeholder. It looks the same for characters that never changed it. If someone cleared that field on purpose, the placeholder is shown there again.

**How**
- `legacy` is now `false`, and the HTML and CSS were rewritten for it. There is one sheet worker and one roll template (`goldensky`).
- The logo image that was loaded from an external address is gone. The sheet uses no images, and `logo.png` is left in the folder. The preview image `gss.png` shows the new empty sheet.
- `translation.json` keeps the 24 existing keys and adds 9 new ones. The only changed text is a typo in `credits` ("tranlation").

**Testing**
- 148 checks of the sheet worker in a simulated Roll20 environment.
- 1,202 checks that compare what the old and the new sheet show for the same saved values, including 200 generated characters and characters with untouched fields.
- Every type of button and chat card, clicked on a simulated Roll20 page in English and Korean, light and dark.
- An earlier version of the layout was checked in Chromium for overflow (light and dark, widths from 480 to 1600px, zoom from 50% to 200%, short and long text). That check was not repeated after the last spacing and color changes. For those, text alignment was measured separately with the actual web fonts.
- Not yet tested in a live Roll20 game.
