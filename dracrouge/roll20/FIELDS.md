# 드라크루쥬 — 칸 이름 · 자동완성 목록

홈페이지 · 올인원 자동완성이 쓰는 속성 목록. 이단 시트(`sheet_type` = `h`)는 칸 이름표만 다르고 속성은 같다.

## 시트 칸

| 속성 | 뜻 (이단 시트) | 값 |
|---|---|---|
| `sheet_type` | 시트 종류 | `k` 기사 · `h` 이단 |
| `epithet` · `character_name` | 이명 · 이름 | 글 |
| `bloodline` · `house` | 혈통 · 가문 (이름 없는 칸) | 글 |
| `road` · `symbol` | 길 · 상징 (상징은 기사만) | 글 |
| `color` · `eye` · `hair` · `gender` | 색채 · 눈동자 색 · 머리카락 색 · 성별 | 글 |
| `trait1` · `trait2` | 특징 1 · 2 | 글 |
| `sign` | 타락의 조짐 (이상) | 글 |
| `origin` | 원풍경 (원죄) | 글 |
| `dub` · `dub_age` | 서훈 · 서훈연령 (수난 · 외견연령) | 글 |
| `after` · `years` | 서훈 후 · 기사력 (경력 · 활동햇수) | 글 |
| `crest_url` | 문장 (각인) 그림 주소 | 주소 |
| `ep1`~`ep5` `_name` · `_content` · `_effect` | 일화 · 내용 · 효과 | 글 |
| `a1r1`~`a1r6` `_name` · `_goal` · `_range` · `_target` · `_effect` | 전투의 행위: 명칭 · 목표치 · 간격 · 대상 · 효과 | 글 |
| `a2r1`~`a2r6` (칸은 위와 같음) | 일상의 행위 | 글 |
| `ep_n` · `a1_n` · `a2_n` · `bond_n` | 보이는 줄 수 (단추 `act_epadd` · `act_a1add` … 가 워커로 바꿈 · 숨긴 줄의 값은 남음) | 숫자 |
| `b1`~`b8` `_n1`~`_n5` · `_r1`~`_r5` · `_in` · `_ir`, `b2`~`b8` `_t` | 유대: 누아르 · 루주 · 지워지지 않는 유대, 대상 (첫 줄은 「자신」이라 칸이 없음) | 표시 · 글 |
| `cheer` · `thirst` · `relief` | 갈채점 (외포점) · 갈증 · 해갈 | 숫자 |

나머지(`t1`~`t18` · `last_n` · `tray_n` · `tsum` · `road_i` · `thirst_hi` 등)는 굴림과 표시에만 쓰는 칸이다.

## 올인원이 받는 목록 (홈페이지 데이터 주소)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 레코드 | 넣는 칸 |
|---|---|---|
| `dracurouge_battle` | `name` `title` `group` `kind` `goal` `range` `target` `effect` `flavor` `src` `enemy` | `a1r1`~`a1r6` |
| `dracurouge_daily` | 위와 같음 | `a2r1`~`a2r6` |
| `dracurouge_episode` | `name` `fame` `content` `effect` `crest` `src` | `ep1`~`ep5` |
| `dracurouge_heresy` | `name` `mark` `power` `base` `src` | 아직 안 씀 |
| `dracurouge_ref` | `name` `group` `dice` `rel` `effect` `src` | 아직 안 씀 |

- `title`: 이름이 겹치는 NPC 행위에만 있다 (`name` 은 `이름 (NPC)`). 있으면 시트에는 `title` 을 적는다.
- `group`: `혈통 · 가문` 또는 `길 · 상징`, 적 NPC 는 NPC 이름. 데이터 고르기의 「내 혈통 · 길만」은 앞쪽을 시트의 `bloodline` · `road` 와 견준다.
- `kind`: 기본의 행위 / 혈통 / 길 / 이단의 기본의 행위 / 이단의 혈통 / 이단의 길 / 적 NPC. `enemy: 1` = 적 NPC 전용.
- `flavor`: 넣을 칸이 없어 시트에 안 적고, 데이터 고르기에서 「개요」로만 보인다.
