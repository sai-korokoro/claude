# 취록의 플로리아 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.
시트 종류 세 가지: 캐릭터 `pc` · 에너미 `en` · 간이 에너미 `mob`.

| 속성 | 뜻 | 값 | 시트 |
|---|---|---|---|
| `sheet_type` | 시트 종류 | `pc` · `en` · `mob` | 모두 |
| `character_name` | 이름 (에너미 시트는 에너미 이름) | 글 | pc · en |
| `player_name` · `gender` · `age` · `race` · `plant` | PL 이름 · 성별 · 나이 · 종족 · 몸에 심은 마법 식물 | 글 | pc |
| `body` · `mind` · `knack` · `wisdom` | 육체 · 정신 · 요령 · 지혜 | 숫자 | pc |
| `activity` · `agility` · `harmony` | 활동성 · 민첩성 · 조화 (처음 3) | 숫자 | pc |
| `t_look` · `t_cast` | 탐색 판정 · 마법 행사 판정 목표치 (워커가 계산) | 숫자 / 빈칸 | pc |
| `cast_stat` | 매직 스타일의 능력치 (예리한 가시 · 비호하는 잎 · 보살피는 꽃 차례) | `knack` · `body` · `wisdom` | pc |
| `act_a` · `act_b` · `act_mod` | 행위 판정의 능력치 둘 · 수정치 | `body` · `mind` · `knack` · `wisdom` · 숫자 | pc |
| `bond1`~`bond6` `_used` · `_name` · `_value` | 친밀도 (지원 체크 · 상대 이름 · 수치) | `1` · 글 · 숫자 | pc |
| `item_limit` · `it1`~`it8` `_rank` · `_name` | 소지 한계 · 소지품 (레어도 · 아이템 이름) | 글 | pc |
| `exp` · `memo` | 경험점 · 메모 | 숫자 · 글 | pc |
| `lifestyle` · `magicstyle` | 라이프 스타일 · 매직 스타일 | 글 | pc |
| `sk1`~`sk4` `_name` · `_timing` · `_effect` | 습득 스킬 | 글 | pc |
| `mg2`~`mg5` `_name` · `_cost` · `_camp` · `_effect` | 습득 마법 (첫 줄 기본 마법은 시트에 적혀 있어 칸이 없음) | 글 | pc |
| `hp` · `hp_max` | 생명점 (최대 10, 에너미 20) | 숫자 | pc · en |
| `risk` · `en_agility` | 위험도 · 에너미의 민첩성 (여러 번 행동하면 `6, 3, 1` 꼴) | 숫자 · 글 | en |
| `foe1`~`foe8` `_name` · `_cost` · `_camp` · `_effect` | 습득 스킬과 마법 (에너미 시트는 5줄까지 보임) | 글 | en · mob |
| `m1_` · `m2_` + `name` · `risk` · `agility` · `hp` | 간이 에너미 둘 (생명점 최대 5) | 글 · 숫자 · 글 · 숫자 | mob |
| `c_2x2` … `c_12x12` | 마법맥 캔버스의 칠한 칸 (`c_세로x가로`) | `1` / 빈칸 | pc · en |
| `m1_1x1` … `m1_6x6` · `m2_1x1` … | 간이 마법맥 캔버스의 칠한 칸 | `1` / 빈칸 | mob |
| `c_pts` · `m1_pts` · `m2_pts` | 한 번에 굴릴 대미지 점수 | `1`~`5` | 모두 |
| `c_cand` · `c_wait` · `c_d1y` · `c_d1x` · `c_d1t` … (`m1_` · `m2_` 도) | 확정 전 대미지 칸 (워커가 씀). `_wait` 는 `1` 확정 기다림 · `2` 모두 지우기 묻는 중 | — | 모두 |
| `fold_char` · `fold_skill` · `fold_canvas` · `fold_mini` · `fold_foe` | 구역 접기 | `1` = 접힘 | 모두 |
| `roll_display_to` | 공개 범위 | `" "` 모두에게 · `"/w gm "` GM 에게 | 모두 |
