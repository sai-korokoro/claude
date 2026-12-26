# 블러드패스 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 합쳐진 시트(`Bloodpath/`)와 같다 — 고치면 Roll20 PR 도 같이.

| 속성 | 뜻 | 값 |
|---|---|---|
| `sheet_type` | 시트 종류 | `h` 인간 · `v` 흡혈귀 · `e` 에너미 |
| `character_name` · `player` · `gender` · `affil` | 이름 · 플레이어 · 성별 · 소속 | 글 |
| `age` / `age_look` · `age_real` | 나이 (인간) / 외견 · 실제 나이 (흡혈귀) | 글 |
| `past` · `circ` · `loss` · `look` · `home` · `weapon` | 과거 · 경위 · 상실(결락) · 외견적 특징 · 거처 · 사용 무기 | 글 |
| `free` | 자유란 | 글 (여러 줄) |
| `f1` · `f2` | 팩터: 신념(기원) · 직능(유의) | 글 |
| `mastery` | 숙련도 | 숫자 |
| `ab_s` · `ab_c` / `ab_h` · `ab_d` | 기 ♠ · 정 ♣ (인간) / 혈 ♥ · 상 ♦ (흡혈귀) | 숫자 |
| `dur_max` · `dur` · `ini` | 내구치 최대 · 지금 · 선제치 | 숫자 |
| `p1_` · `p2_` + `name` `fac` `age_look` `age_real` `loss` `note` | 파트너 · 셋째 혈맹 | 글 |
| `m1_` · `m2_` + `pos` `emo1` `shape` `emo2` `promise` | 흔인의 위치 · 감정 1 · 형상 · 감정 2 · 약속(협정) | 글 |
| `scar_name` · `scar_text` | 상호 | 글 |
| `bl1`~`bl3` `_name` · `_timing` · `_target` · `_text` | 혈위 (1 종족 · 2 신념/기원 · 3 직능/유의) | 글 |
| `sk1`~`sk6` `_name` · `_timing` · `_target` · `_cost` · `_cond` · `_text` | 특기 | 글 |
| `memo1`~`memo4` `_kind` · `_mod` · `_always` · `_end` | 특기 효과 메모란 | 글 · `1` |
| `e_class` · `e_origin` · `e_threat` · `e_type` | 에너미 분류 · 근원 · 위협도 · 타입 | 글 |
| `life` · `life_max` · `e_ini` | 생명력 지금 · 최대 · 선제치 | 숫자 |
| `e_guide` · `e_note` | 행동 지침 · 해설 | 글 (여러 줄) |
| `ek1`~`ek12` `_name` · `_timing` · `_target` · `_gain` · `_cond` · `_text` · `_ov` | 에너미 특기 (`_ov` 개요) | 글 |
| `ek_n` | 보이는 에너미 특기 줄 수 (기본 6, 단추 `act_ekadd` · `act_ekdel`) | 1~12 |
| `gm` · `scenario` · `bp1_text` · `bp2` `bp2_text` · `bp3` `bp3_text` | 레코드 시트: GM · 시나리오 · 시나리오 테마 · 턴 테마 1 · 2 | 글 · `1` |
| `info1_` · `info2_` + `name` `thr` `memo` | 정보 항목명 · 개시치 · 메모 | 글 |

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.167.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.
묶음(`group`)에 `인간` · `흡혈귀` 가 적힌 줄은 그 종류의 시트에서만 나온다 (`인간 · 팩터` 꼴, 표는 `○○표: 인간`).

| 목록 | 넣는 칸 | 시트 |
|---|---|---|
| `bloodpath_skill` | `sk1`~`sk6`: `type` → `_timing`, `effect` → `_text`. 개요는 칸이 없어 안 넣음 | h · v |
| `bloodpath_blood` | `bl1`~`bl3`: 묶음이 종족뿐이면 1, 신념 · 기원이면 2, 직능 · 유의면 3 (데이터 고르기) | h · v |
| `bloodpath_factor` | `kind` 가 신념 · 기원 → `f1`, 직능 · 유파 → `f2`. 두 팩터가 다 있으면 `ab_*` = 둘의 합, 종족과 그 팩터의 혈위를 제 줄에 (비었거나 다른 팩터의 혈위일 때만). 내구치 · 선제치는 안 건드림 | h · v |
| `bloodpath_enemy_skill` | `ek1`~`ek12` (개요는 `_ov`) | e |
| `bloodpath_enemy` | 이름 칸에서 골라 시트 통째로 (GM). `life` 가 `[PC 인원수×2]+1` 꼴이면 인원을 묻고 셈해 `life` · `life_max` 에, `skills` 의 〈이름〉은 `bloodpath_enemy_skill` 에서 찾아 빈 줄에 | e |

`bloodpath_ref` (표 — `group` 이 표 이름, `card` 가 카드: `스페이드` … `Joker` / `2-3` … `A-Joker` / `2` … `A`, `rel` 이 팩터나 감정)는 표마다:

| 표 | 넣는 칸 |
|---|---|
| 과거표 (`rel` = 팩터 — 시트에 적은 팩터 것만) · 경위표 | `past` · `circ` |
| 상실표 · 결핍표 · 외견적 특징표 · 거처표 | `loss` · `look` · `home` |
| 사용 무기 예 (`name` = 팩터, `effect` 의 무기마다 따로) | `weapon` |
| ○○ 이름표 (`name` = 성, `effect` = `이름(남성) … · 이름(여성) …`, 괄호 속 한자는 뗌) | `character_name` (데이터 고르기에서만, 성 · 이름을 이어서) |
| 흔인 위치표 · 흔인 형태표 (`rel` = 감정) | `m1_pos` + `m1_emo1` · `m1_shape` + `m1_emo2` (둘째 흔인은 칸에 쳐서) |
| 약속표 · 협정표 | `m1_promise` (인간은 `m2_promise` 도) · 흡혈귀의 `m2_promise` |
| 턴 테마표 | `bp2_text` · `bp3_text` |

일괄 편집기의 새 굴림표에서도 고른다. 과거표처럼 한 표에 같은 카드가 `rel` 마다 있으면 `rel` 마다 한 표.
