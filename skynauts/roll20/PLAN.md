# 톱니바퀴 탑의 탐공사 Roll20 시트 — 구현 계획

목업: https://claude.ai/artifact/TV1KN2PF2Qfe3MBveoiXfB (배치 · 미술 확정 2026-12-27, 사본 `mockup/`)
함께 지킬 문서: [PROCESS](../../roll20kit/PROCESS.md) · [LESSONS](../../roll20kit/LESSONS.md) · [SUBMIT](../../roll20kit/SUBMIT.md)
틀은 양키 · 킬데스와 같다: `src/` 에서 쓰고 `build.py` 로 `sheet/` 를 만든다.

## 0. 정할 것

| # | 정할 것 | 추천 | 이유 |
|---|---|---|---|
| D1 | 폴더 이름 | `Skynauts` | 공식 영문 표기. `(Korean)` 은 붙이지 않는다 (SUBMIT 3장). 같은 룰의 시트는 approved.yaml 에서 못 찾음 |
| D2 | 목업에 있는 규칙 문장 (경과 라운드 · 경과 씬 · 실마리 · 내구도 설명, 전투 레인지 효과, 페이즈 액션 설명) | 뺀다. 칸 이름과 액션 이름(수리 · 교류 · 휴식 · 파츠 효과)만 둔다 | Roll20 리뷰어 요청으로 앞의 6개 시트에서도 뺐다 (SUBMIT 3장) |
| D3 | 공식의 나머지 시트 (에너미 · 이명 관리 · 탐색 · 거대 비공정 관리 · 구획) | 다음 판 | 다섯 장을 먼저 내고 시트 종류에 더한다 |
| D4 | 비공정 · 퀘스트 · 플라이트 · 트로피의 한국어 용어 | 목업 말로 만들고 한국어판이 확인되면 바꾼다 | 화면 글자만 바꾸면 되고 칸 이름(속성)은 영어라 그대로 |

**답이 있어야 확정하는 규칙** (추측으로 정하지 않는다. 4단계 전까지 필요)
- R1 두 능력이 모두 특화일 때 주사위 수
- R2 두 능력이 모두 취약일 때 펌블치
- R3 유대로 판정을 도울 때 붙는 것 (답이 없으면 「주사위 +」 칸만 두고 자동 처리 없음)

## 1. 시트 종류

- 숨은 `attr_sheet_type` (`pc` · `ship` · `quest` · `flight` · `trophy`) + 제목 판의 드롭다운 + 형제 선택자.
- 비공정 · 플라이트 · 퀘스트는 모두가 함께 쓰므로 Roll20 에서 캐릭터를 따로 만들어 종류를 고르는 방식. 한 캐릭터 안에서 다섯 장을 다 써도 값은 섞이지 않는다.
- 트로피의 선명 · 선장은 비공정과 같은 칸(`ship_name` · `captain`).

## 2. 목업 → Roll20 에서 바꿔야 하는 것

| 목업에서 쓴 것 | Roll20 에서 문제 | 바꾸는 방법 |
|---|---|---|
| 선내 맵: JS 가 같은 이름의 옆 칸을 합쳐 그림 | 워커는 화면을 못 본다 | 66칸마다 이름 · 상태(0~3) · 모양 값. 이름이 바뀌면 워커가 모양 값을 계산하고, CSS 는 숨은 입력칸의 값을 보고 테두리와 이름 크기를 그린다 (규칙은 빌드에서 생성) |
| 플라이트 지도 75칸, 비공정 위치 | 위와 같음 | 칸마다 값 하나 + 위치 값 하나 |
| 「누른 칸까지 채움」 (생명점 18 · 라운드 8 · 씬 6 · 대파 5 · 사용횟수 4) | — | 숨은 값 + `:nth-of-type(-n+v)` 규칙 생성 (킬데스 방식) |
| `border-image` (깎은 모서리 · 눈금 테두리) | 우리 시트에 전례 없음 | 크기에 맞춘 PNG 를 `background` 로 깐다 |
| `filter:invert` (다크 모드 장식) | 전례 있음 (시노비가미) | 그대로. `body.sheet-darkmode` 에서만 |
| `light-dark()` · `@media` | at-rule 은 채팅 카드 CSS 를 통째로 빠지게 한다 | 색은 변수로 두고 다크 모드 선택자에서 다시 정한다 |
| 그림 주소 `images/…` | 상대 주소 안 됨 | `https://raw.githubusercontent.com/Roll20/roll20-character-sheets/master/Skynauts/images/…`. 머지 전에는 안 뜨므로 시험 화면에서만 로컬 파일로 바꾼다 |
| 채팅 카드 (JS) | — | `rolltemplate` + `startRoll` → `finishRoll` 의 `computed::` |
| 포격 카드의 작은 맵 66칸 | class 를 계산값으로 못 붙인다 | 칸마다 `{{#rollTotal() computed::cYX 1}}` 갈래를 빌드에서 생성. 가상 Roll20 에서 무겁거나 깨지면 좌표 목록만 남긴다 |
| 클래스 이름 · 한글 CSS 주석 | Bootstrap 충돌 · ASCII | 앞에 `sn-`, CSS 는 ASCII 만 |

글꼴: Noto Serif KR · Crimson Pro · Manufacturing Consent · Noto Sans KR (`/css?family=` 옛 주소).
폭: 830px 기준, `min-width` 760px, `max-width` 1400px.

## 3. 굴림

| 단추 | 식 | 카드 |
|---|---|---|
| 판정 8종 + 능력 고르기 | `[[Nd6]]` 에서 큰 두 개 합. N = 2 + 특화 + 「주사위 +」 | 능력 · 난이도 · 펌블치 · 주사위 · 성공/실패/스페셜/펌블 · 합 |
| 무장 대미지 | `D46[화재]/2` 꼴을 읽어 한 발마다 세로 `1d6` · 가로 `2d6` | 맞은 칸 맵 · 좌표 |
| 항행표 | `[[1d6]]` | 스폿 전진 수 |
| 스킬 · 파츠 · 스테이지 | 굴림 없음 | 이름 · 타이밍 · 사용횟수 · 효과 |

굴림 결과로 시트의 값을 바꾸지 않는다 (다시 굴릴 수 있어서 — 양키와 같음).

## 4. 다시 쓰는 것

- `yankee/roll20/src/worker.js` · `killdeath/…/worker.js`: `num` · `on1` · `clean` · `field` · `prefix` · `post` · `info`
- `bloodmoon/…/worker.js`: `setChanged` (바뀐 칸만 쓰기)
- `yankee/…/build.py`: 빌드 뼈대 · 주사위 눈 · 말풍선 아이콘 · Roll20 기본 모양 지우기
- `roll20kit`: autogrow · lint · view · align · workerload · preview · snap
- 새로 쓰는 것: 선내 맵 모양 계산, 플라이트 지도, 포격 표기 읽기

## 5. 단계와 확인

| 단계 | 만드는 것 | 확인 (어긋나면 멈춤) |
|---|---|---|
| 1 뼈대 · 장식 | `art/art.js` → `sheet/images/`, `build.py`, 제목 판, 시트 종류 전환, 공통 부품, `sheet.json` | lint 0/0, 종류 5개 전환 |
| 2 캐릭터 | 캐릭터 시트 전체 | 목업과 나란히 비교, 밝은 · 다크 |
| 3 나머지 네 장 | 비공정 (맵 66칸) · 퀘스트 · 플라이트 (75칸) · 트로피 | 맵 66/66 · 지도 75/75 눌림, 합친 칸이 목업과 같음 |
| 4 굴림 · 카드 | 워커 굴림 · `rolltemplate.html` | `test/test.js` 전부 통과, 카드 폭 270px |
| 5 마무리 | `FIELDS.md` · `OPEN_QUESTIONS.md` · 빈 시트 미리보기 | 폭 480~1600px · 배율 50~200% 넘침 0, align 0, workerload 에 끝없는 고리 0 |
| 6 제출 준비 | 포크 브랜치 · `roll20kit/pr/skynauts.md` · PR 링크 | 바뀐 파일이 `Skynauts/` 뿐. PR 은 사용자가 연다 |

단계마다 화면 그림을 보여 주고 다음으로 간다. 홈페이지 짝표 · 올인원 자동완성은 시트를 낸 뒤 따로 한다 (PROCESS 4장).
이번 작업에서 public_html 에 올릴 파일은 없다.

## 6. 위험

- 프로 계정이 없어 실제 Roll20 에서 미리 볼 수 없다 → 가상 Roll20(view.js)으로만 확인한다.
- 칸 수가 많다 (맵 66 × 3 + 지도 75) → 바뀐 칸만 한 번에 쓴다.
- 장식 PNG 는 `art/art.js` 의 계산으로 그린 것이고 공식 그림을 쓰지 않는다. 도장의 글자는 OFL 글꼴 Manufacturing Consent.
