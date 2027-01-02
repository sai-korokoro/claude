# 블랙자켓 RPG (한국어) 시트 칸 목록 — 홈페이지 짝표 · 올인원 자동완성용

만드는 곳 `src/` → `python3 src/build.py` → `sheet/`. 시험 `node test/test.js` · 화면 `node ../../roll20kit/view.js sheet /tmp/v.html test/samples.json`.
홈페이지 짝표는 homepage 저장소 `import.roll20.lib.php` 의 `r20i_map_blackjacket`.

## 공통

| 칸 | 뜻 |
|---|---|
| `sheet_type` | `pc` 캐릭터 시트 · `fd` 전장 시트 |
| `sheet_version` | 1 (새 시트에 빈 파워 줄 여섯을 만든 뒤) |
| `roll_display_to` | `" "` 모두에게 · `/w gm ` GM에게 |

## 캐릭터 시트 (pc)

| 칸 | 뜻 |
|---|---|
| `character_name` | 빌런 네임 |
| `real_name` `bj_origin` `age` `gender` `trait` `essence` `look` `bj_group` | 본명 · 오리진 · 연령 · 성별 · 특징 · 본질 · 외견 · 소속 |
| `growth` `growth_used` | 성장점(미사용) · (사용함) |
| `remark_done` | 리마크 체크 (1) |
| `karma_level` | 0~10 |
| `life` `sanity` `credit` (+ `_max`) | 라이프 · 새니티 · 크레딧 현재치 / 최대치 |
| `move_ground` `move_fly` `move_water` `move_space` | 이동 적성 (1) |
| `power_slot` `mod` `memo` | 파워 슬롯 · 판정 수정(%) · 메모 |
| `body` `mind` `env` | 육체 · 정신 · 환경 |
| `lv_*` | 기능 레벨 |
| `rt_*` | 성공률 = 능력치 + 레벨. **워커가 쓴다 — 채우지 말 것.** 적처럼 성공률만 아는 경우 `lv_* = 성공률 − 능력치` 로 넣는다 |

`*` = `melee` 백병 · `shoot` 사격 · `motion` 운동 · `survive` 생존 · `pilot` 조종 / `psychic` 영능 · `mental` 심리 · `will` 의지 · `sense` 지각 · `memory` 추억 / `tactics` 작전 · `stealth` 은밀 · `talk` 교섭 · `science` 과학 · `money` 경제

`repeating_power`: `name` 명칭 · `type` 속성 · `judge` 판정 · `timing` 타이밍 · `range` 사정거리 · `target` 목표 · `cost` 대가 · `effect` 효과 · `ref` 참조(`p.27`) · `flavor` 설명(숨은 칸 — 홈페이지로 되돌릴 때만)

`judge` 는 워커가 읽는다: `백병+30%` · `백병 or 사격`(높은 쪽) · `작전 80%`(부호 없음 = 성공률 그대로) · `-`(판정 없음).

## 전장 시트 (fd)

`scn_title` `gm_name` `play_date` · `ev_challenge` `ev_lethal` `ev_query` `ev_share` `ev_track`(횟수) · `retry1~5` `bonus1~5`(체크) · `area1~4` `area_hide`(글) · `turn1~20` `turn_over`(글)

## 올인원이 받는 목록 (홈페이지 데이터)

| 목록 | 시트 칸 |
|---|---|
| `blackjacket_power` · `blackjacket_action` | `repeating_power` 한 줄. `name` `type` `judge` `timing` `range` `target` `cost` `effect` `flavor` 그대로, `src` 의 `NN쪽` → `ref` = `p.NN`. 액션은 `type` = `액션`, `timing` = `행동` |
| `blackjacket_origin` | `bj_origin` = `name` |
| `blackjacket_enemy` | `character_name` `body` `mind` `env`, `life` `sanity` `credit` 은 현재치와 최대치 둘 다, `move`(쉼표) → `move_*`, `skills`(`백병 70%, …`) → `lv_* = 성공률 − 능력치`, `group` → `bj_group`, `powers[]` → `repeating_power`, `flavor` → `memo` |
| `blackjacket_ref` | `group` = `특징 차트 · 가로트` … → `trait` · `본질 차트 · …` → `essence` · `외견 차트 N · …` → `look`(` / ` 로 이어 적음) · `빌런 네임 차트` → `character_name` · `리얼 네임 차트 · …`(`성 … · 이름(남) … · 이름(여) …`, 서양은 이름이 먼저) → `real_name`. 눈이 있는 표는 새 굴림표로도 (데스 차트 셋은 `20 이상` 때문에 빠짐) |
| `blackjacket_state` | 칸 없음 |
