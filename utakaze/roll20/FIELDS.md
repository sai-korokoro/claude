# 우타카제 (한국어) 시트 칸 목록 — 홈페이지 짝표 · 올인원 자동완성용

만드는 곳 `src/` → `python3 src/build.py` → `sheet/`. 시험 `node test/test.js` · 화면 `node ../../roll20kit/view.js sheet /tmp/v.html test/samples.json`.
홈페이지 짝표는 homepage 저장소 `import.roll20.lib.php` 의 `r20i_map_utakaze`. 시트의 뿌리 클래스는 `.uk`.

## 공통

| 칸 | 뜻 |
|---|---|
| `sheet_type` | `pc` 캐릭터 · `mate` 동료 · `memory` 모험의 추억 |
| `roll_display_to` | `" "` 모두에게 · `/w gm ` GM에게 |
| `last_roll` | 마지막 굴림 (희망으로 다시 굴릴 때 워커가 씀) |
| `scn_title` | 시나리오 이름 (동료 · 추억 시트) |

## 캐릭터 (pc)

| 칸 | 뜻 |
|---|---|
| `character_name` `age` `height` `gender` | 이름 · 나이 · 키(cm) · 성별 |
| `courage` `wisdom` `love` | 용기 · 지혜 · 애정 |
| `lv_*` | 기능 레벨 |
| `dp_*` | 다이스 수 = 능력치 + 기능. **워커가 쓴다 — 채우지 말 것** |
| `uta_dragon` | 용의 다이스 1~6 (바람 · 비 · 구름 · 그림자 · 달 · 노래) |
| `hope` `hope_max` | 희망 현재치 · 최댓값 |
| `look_hair` `look_eye` `look_skin` | 머리색 · 눈동자 색 · 피부색 |
| `gear_head` `gear_body` `gear_melee` `gear_shoot` `gear_inst` | 머리 장식 · 몸 장식 · 근접 무기 · 비행 도구 · 악기 |
| `fr1~6_name` `fr1~6_val`(+ `_max`) | 우정 상대 · 우정 현재치(최대치) |
| `item1~5_name` `item1~5_effect` | 소지품 |

`*` = `fight` 싸움 · `explore` 모험 · `ride` 기승 / `hunt` 사냥 · `sense` 감각 · `study` 학문 / `song` 노래 · `talk` 설득 · `mindtalk` 마음말

## 동료 카드 (mate) — `mt1_` ~ `mt4_`

`name` `hope` `hope_max` `kind` 종별 · `size` 크기 · `courage` `wisdom` `love` `lv_*` `dp_*`(워커) · `ride_kind` 셋째 기능(기승 · 질주 · 비행 · 도약 · 기어가기 · 잠수) · `fight` `hunt` `song` 공격 방법 · `trait` 특성 · `memo`

## 모험의 추억 (memory)

`mem1~6_name` `mem1~6_pc`(체크) · `uta_power1` `uta_power2` `uta_mission` · `npc1~7_name` `_kind` `_note` · `uta_memo`

## 올인원이 받는 목록 (홈페이지 데이터)

| 목록 | 시트 칸 |
|---|---|
| `utakaze_item` | `item#_name` = `name`, `item#_effect` = `effect`(비었으면 `flavor`) |
| `utakaze_enemy` | `mt#_*` 카드 하나. `hope` → `hope` · `hope_max`, `skills`(`싸움 0, … / …`) → `lv_*` · `ride_kind`, `effect` → `trait`, `flavor` → `memo` |
| `utakaze_ref` | `group` = `나이(살)` → `age` · `키(cm)` → `height` · `머리색` `눈동자 색` `피부색` → `look_*` · `머리 장식` `몸 장식` `근접 무기` `비행 도구` `악기` → `gear_*` · `이름표: …` → `character_name`. 눈이 있는 표는 모두 새 굴림표로도 |
| `utakaze_curse` · `utakaze_quest` | 칸 없음 (홈페이지에서 봄) |
