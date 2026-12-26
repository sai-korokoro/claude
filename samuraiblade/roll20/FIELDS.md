# 사무라이 블레이드 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

| 속성 | 뜻 | 값 |
|---|---|---|
| `character_name` · `gender` · `age` · `player` · `created` | 이름 · 성별 · 연령 · 플레이어 명 · PC 작성일 | 글 |
| `konpaku` · `level` · `main_school` · `sub_school` | 혼백 · 레벨 · 주류파 · 부류파 | 글 |
| `career` · `career_skill` · `job` · `origin` · `origin_skill` | 경력(+특기) · 직업 · 출신(+특기) | 글 |
| `awaken` · `awaken_skill` · `blade_name` · `incarnation` | 각성(目覚め, +특기) · 무령도 이름 · 화신 | 글 |
| `hp` · `hp_base` · `hp_equip` · `hp_max` | 생명력 현재 · 기본치(레벨이 바뀌면 레벨로) · 장비품 · 총합(워커가 계산) | 숫자 |
| `awakened` | 【각성】 상태 (판정 부스트 +1) | `1` / 빈칸 |
| `merit` | 공적점 | 글 |
| `A2` … `F12` | 특기 습득 (열 A~F = 재능 · 숙달 · 이지 · 신체 · 감성 · 심연, 줄 2~12) | `1` / 빈칸 |
| `A2_value` … | 기본 목표치 (워커가 계산, 난이도 전) | 숫자 / 빈칸 |
| `dif` · `boost` · `mod` | 난이도 (0 · 5 · 10 · 15) · 부스트 · 수정치 | 숫자 |
| `ab1`~`ab7` `_name` · `_cond` · `_timing` · `_skill` · `_range` · `_target` · `_count` · `_effect` | 어빌리티 레벨 1~7 | 글 (기능은 《》 있어도 됨) |
| `ab1`~`ab7` `_u1` · `_u2` · `_u3` | 사용함 | `1` / 빈칸 |
| `mis1` · `life` · `mis2` · `mis3` · `mis4` · `mis1_done` … `mis4_done` | 사명 · 삶 · 달성 | 글 · `1` |
| `en1`~`en6` `_name` · `_emo` · `_bond` | 인연 · 감정 · 유대 | 글 · `1` |
| `gs1`~`gs6` · `bs1`~`bs6` | GS (고양 · 축복 · 가속 · 철벽 · 신격 · 무쌍) · BS (맹독 · 주박 · 발묶임 · 공포 · 부상 · 혼란) | `1` / 빈칸 |
| `eq1`~`eq5` `_name` · `_type` · `_range` · `_effect` | 장비품 (무기 · 보조무기 · 방어구 · 보조방어구 · 장식품) · 효과 | 글 |
| `it1`~`it6` `_n` | 아이템 개수 (방진 · 병기 · 영측 · 약품 · 탈것 · 호부) | 0~3 |
| `roll_display_to` | 공개 범위 | `" "` 모두에게 · `"/w gm "` GM 에게 |
| `gap_a` … `gap_e` | 분야 사이 공백 칠하기 (a = 재능\|숙달 … e = 감성\|심연) | `1` / 빈칸 |
| `defense` | 방어 판정 (GS 축복 부스트 +1) | `1` / 빈칸 |
| `last_dice` · `last_roll` | 마지막 판정의 눈과 다시 계산할 정보 (주사위 고치기) | 글 · JSON |

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.166.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 넣는 칸 |
|---|---|
| `samurai_ability` | `ab1`~`ab7` `_name` · `_cond` · `_timing`(= `type`) · `_skill` · `_range` · `_target` · `_count` · `_effect` |
| `samurai_equip` | `eq1`~`eq5` `_name` · `_type`(= `kind`) · `_range` · `_effect`(= `effect` · 【`ability`】). 줄마다 `group` 이 정해져 있다: 무기 · 보조무기 · 방어구 · 보조방어구 · 장식품 |
| `samurai_item` · `samurai_enemy` · `samurai_enemy_ability` | 시트에 칸이 없음 (안 씀) |

`samurai_ref` (표 — `group` 이 표 이름, `dice` 가 눈)는 표마다:

| 표 | 넣는 칸 |
|---|---|
| 경력 표 · 출신 표 · 각성 표 | `career` · `origin` · `awaken` + `rel` 의 《…》 를 `_skill` 칸에 |
| 삶 표 | `life` + `rel` 의 사명을 `mis1` |
| 무령도의 화신 표 · NPC 표 | `incarnation` · `en1`~`en6` `_name` `_emo`(= `rel` 의 감정) |
| 성 표 · 남성 / 여성 이름 표 · 무령도명 표 | `character_name` · `blade_name` (이어 적음 · 괄호 속 한자는 뗌 · 데이터 고르기에서만) |

표의 `effect` 는 `칸 이름 값 · 칸 이름 값` 꼴. 넣을 칸이 없는 표는 일괄 편집기의 새 굴림표에서 고른다.
