# 저녁노을 어스름 (Golden Sky Stories) Roll20 시트 다시 만들기

목업: https://claude.ai/artifact/1bwfBGK64ud4a1GMigEZjQ (디자인 확정, 사본 `mockup.html`)
고치는 시트: `Roll20/roll20-character-sheets` 의 `Golden Sky Stories` (원제작자 Stephanie Bryant)
함께 지킬 문서: [PROCESS](../../roll20kit/PROCESS.md) · [LESSONS](../../roll20kit/LESSONS.md) · [SUBMIT](../../roll20kit/SUBMIT.md) 8장
틀은 탐공사와 같다: `src/` 에서 쓰고 `python3 src/build.py` 로 `sheet/` 를 만든다.

## 정한 것

- 판정 · 특기를 쓰면 마음 · 신비를 자동으로 뺀다. 모자라면 빼지 않고 카드에 '부족'
- '정체' 큰 칸은 글 칸. 룰북의 '인연 관리 시트' 는 다음 판
- 그림 파일 없음 (CSS 선 · 무늬 · 색 · 글꼴만). 시트의 글은 칸 이름뿐. 능력치 옆 설명도 넣지 않는다
- 검은 화살표(꿈 → 인연, 인연 → 실)는 장식

## 옛 캐릭터 이어 쓰기

- 원본의 칸 31개 · 반복 목록 4개의 이름 · 값의 종류 · 기본값을 그대로 쓴다. `test/fields.js` 가 `test/original-fields.json`(원본에서 뽑은 것)과 견준다
- 인연 강도: 원본은 라디오, 새 시트는 같은 이름 · 기본값의 숨은 칸 + 단추. 별은 체크 값 `10`
- `yourtownconnection2` 의 기본값 `Acceptance` 만 언어마다 바뀌는 자리 글자로 바꿨다
- 새 칸: `player_name` · `weaknesscost`(repeating_weaknesses) · `trueform_note`. 화살표 숫자용 `sum_you` · `sum_partner`
- 4단계에서 시험할 것
  - 안 건드린 `wonder`(원본 기본값 `@{conxyou}`)와 `yourtownconnection2` 가 어떻게 보이는지
  - 안 건드린 `repconxpartner`: 원본 라디오에 checked 가 없다. LESSONS 4장대로라면 Roll20 이 첫 라디오(`5`)를 기본값으로 봤을 수 있다. 새 시트는 비어 있음

## 동작 (`src/worker.js`)

- 네모 · 동그라미: 누른 칸까지 칠하고, 마지막 칸을 다시 누르면 하나 줄인다. ± 는 0 밑으로 내려가지 않는다
- 합계 = 마을 + 모든 인연 줄의 강도. 별은 합계에 넣지 않는다 (목업과 같음). 화살표를 누를 때마다 더한다
- 안 건드린 강도는 기본값(마을 2 · 2, 줄 1 · 0)으로 센다. 숫자가 아닌 `wonder` 는 화면에 빈칸이므로 0 으로 센다
- 판정: 쓸 마음을 묻고(음수면 낮춤) 그만큼 마음을 뺀다. 모자라면 빼지 않고 카드에 '부족'
- 특기 · 추가 특기: 수치만큼 신비를 뺀다. 모자라면 '부족', 이름이 비면 아무 일도 없음
- 막간: 합계 화살표를 누르면 더하고 카드를 낸다
- 카드의 말은 누른 사람의 언어 (`getTranslationByKey`)

## 언어

- 이름은 모두 `data-i18n`. 원래 키 24개(`src/original-translation.json`)는 그대로, 새 키 9개는 `src/i18n.json`. 둘을 합쳐 `sheet/translation.json`
- `translations/*.json` 은 만들지 않는다 (번역은 Crowdin 으로만). `test/ko.json` 은 시험용
- 제목은 `.lang-ko` 일 때 일곱 글자, 나머지는 세 낱말

## 목업과 다른 곳

- 반복 목록 머리의 연필: Roll20 의 Modify 단추(줄 순서 바꾸기 · 지우기). 더하기는 Roll20 의 +Add 를 옮긴 것
- 최소 폭 740 → 800px, 영어 능력치 이름 20 → 18px (영어 이름이 칸을 넘쳐서)
- 이름을 뺀 글 칸은 긴 글에서 줄이 바뀌며 늘어난다. `character_name` 은 한 줄

## 단계

| 단계 | 내용 | 상태 |
|---|---|---|
| 1 뼈대 | 모양 · 한국어/영어 · 다크 모드 · `legacy: false` · 번역 키 | 끝남 2026-12-27 |
| 2 동작 | 인연 강도 · 합계 화살표 · 꿈 · ± · 줄 지우기(×) · 워커 시험 | 끝남 2026-12-27 |
| 3 채팅 카드 | 판정(능력치 ± 마음) · 특기(신비 소비) · 막간 | 끝남 2026-12-27, 사용자 확인 기다림 |
| 4 마무리 | 옛 캐릭터 시험 · 미리보기 그림 · sheet.json 설명 · 제출 글(원제작자에게 검토 부탁) | |

## 검사

    python3 roll20kit/lint.py goldensky/roll20/sheet
    node goldensky/roll20/test/fields.js
    node goldensky/roll20/test/look.js [그림 폴더]
    node goldensky/roll20/test/test.js      # 워커
    node goldensky/roll20/test/click.js     # 가상 Roll20 에서 단추를 실제로 누름
    node goldensky/roll20/test/cards.js [그림 폴더]   # 채팅 카드

제출은 4단계 뒤에 사용자가 직접 한다. public_html 에 올릴 파일은 없다.
