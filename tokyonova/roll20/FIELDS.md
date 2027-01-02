# 도쿄 노바 THE AXLERATION (한국어) 시트 칸 목록 — 홈페이지 짝표 · 올인원 자동완성용

만드는 곳 `src/` → `python3 src/build.py` → `sheet/`. 시험 `node test/test.js` · 화면 `node ../../roll20kit/view.js sheet /tmp/v.html test/samples.json`.
`tab` 1 프로필 · 2 아웃핏 · 3 레코드 시트. `sheet_version` 1 = 빈 줄을 만든 뒤.

## 프로필

| 칸 | 뜻 |
|---|---|
| `character_name` `post` `rank` `exp_used` | 이름 · 소속 · 시민 랭크 · 소비 경험점 |
| `age` `gender` `height` `weight` `eyes` `hair` `skin` | 나이 · 성별 · 키 · 체중 · 눈동자 색 · 머리 색 · 피부색 |
| `lp_birth` `lp_career` `lp_meet` `lp_note` | 라이프패스 출신 · 경험 · 해후 · 설정 |
| `st1~3_name` `st1~3_divine` `st1~3_used` | 스타일 · 신업 · 신업 사용(1). 레코드 시트의 신업도 같은 칸 |
| `persona` `keystyle` | ◎ · ● 가 붙은 스타일 번호 (1~3, 없으면 빈 칸) |
| `reason` `passion` `life` `mundane` (+ `_ctl`) | 이성 · 감정 · 생명 · 외계 능력치 / 제어치 |
| `cs_mod` | CS 수정. `cs` 는 **워커가 쓴다**(끝수 버림). CS 만 아는 적은 `cs_mod = CS − (이성+감정+생명)÷2` |

### 일반 기능 — `sk_<열쇠>_lv`(레벨) · `_s` ♠ `_c` ♣ `_h` ♥ `_d` ♦ (1)

`medical` 의료 · `shoot` 사격 · `sense` 지각 · `brain` 전뇌 · `psych` 심리 · `ego` 자아 · `talk` 교섭 · `motion` 운동 · `dodge` 회피 · `melee` 백병 · `press` 압력 · `credit` 신용 · `stealth` 은밀 — 무조건 취득하는 수트와 레벨 1 이 기본값.

`g1`~`g19` 는 이름을 적는 칸 `sk_gN_name` 이 더 있다. 처음 글: `g1` 예술: · `g2` 사회:N◎VA · `g3` 커넥션: · `g8` ★조종: · `g11` 제작: · 나머지 빈 칸. 콜론은 반각.

수트를 칠하면 레벨이 그 수만큼 오른다. 레벨이 수트 수보다 크면 그대로 둔다 — 채우는 차례는 상관없다.

### `repeating_skill` 스타일 기능

`name` · `lv` `s` `c` `h` `d` · `gskill` 기능 · `cap` 상한 · `timing` · `target` · `range` · `diff` 목표치 · `vs` 대결 · `effect` 해설 · `ref` 참조(쪽 숫자만)

## 아웃핏 — 모두 `name` · `effect` · `ref`, 그리고

| 반복 표 | 칸 |
|---|---|
| `repeating_weapon` 무기 | `hide` `atk` `guard` `range` `ctl` `part` |
| `repeating_armor` 방어구 | `hide` `def`(`S/P/I`) `pen` `ctl` `part`. 합계 `def_sum` `pen_sum` 은 워커가 쓴다 |
| `repeating_cyber` 사이버웨어 · `repeating_item` 기타 | `hide` `ctl` `part` |
| `repeating_tron` 트론 | `hide` `slot` `ctl` `part` |
| `repeating_vehicle` 비클 | `hide` `atk` `sf` `def` `pen` `crew` `slot` `ctl` `part` |
| `repeating_house` 주거 | `entry` 등장 목표치 `sec` 시큐리티 `part` |

## 레코드 시트

`ruler` `player` `play_date` · `cs_now`(CS 가 바뀌면 워커가 새로 적고, 액트 중에는 손으로) `ar` · `con1~5_name` `_lv` `_s` `_c` `_h` `_d` · `addr1~5` · `ps1~4` · `reward` · `dmg1~7_chart` `_no` `_note` · `memo` · `xp1~7`(체크) `xp_divine` `xp_scene1~5` (`xp_scene` `xp_total` 은 워커)

## 올인원이 받는 룰 데이터 (1.178.0)

| 목록 | 넣는 칸 |
|---|---|
| `tokyonova_style` (name · divine · reason · emotion · life · outside) | `st1~3_name` · `_divine`, 셋이 다 차면 능력치 · 제어치에 합 |
| `tokyonova_skill` | `repeating_skill` (skill → gskill, src 의 쪽 번호 → ref) |
| `tokyonova_weapon` · `armor` · `cyber` · `tron` · `vehicle` · `house` · `item` | 같은 이름의 반복 줄 |
| `tokyonova_ref` 의 출신표 · 경험표 · 해후표 | `lp_birth` · `lp_career` · `lp_meet` |
| `tokyonova_ref` 의 육체 · 정신 · 사회 대미지 차트 | `dmg1~7_chart` · `_no` · `_note` |
| `tokyonova_enemy` | 이름 칸에서 고르면 시트 통째 (GM 만) |
