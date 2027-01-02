# 시라누이 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.
시트 종류 셋: 시라누이 `pc` (장 둘: 인별첩 `tab` 1 · 통타 기록첩 `tab` 2) · 적역 `foe` · 거미의 몸을 가진 적역 `spider`. 통타 기록 칸은 세 종류가 나눠 쓴다.

| 속성 | 뜻 | 값 | 시트 |
|---|---|---|---|
| `sheet_type` · `tab` | 시트 종류 · 펼친 장 | `pc` · `foe` · `spider` / `1` · `2` | 모두 |
| `character_name` · `player_name` | 이름 · 연기자의 이름 | 글 | 모두 · pc |
| `god` | 계약한 신 (그림용 번호 `god_pick` 은 워커가 맞춤) | `스사노오` · `아마테라스` · `츠쿠요미` | pc |
| `crest_name` · `crest_design` | 가문 명칭 · 도안 | 글 | pc |
| `dragon` · `wit` · `human` | 용 · 지 · 인 행동력 | 숫자 | 모두 |
| `spirit` | 영력 | 숫자 | pc |
| `fire` · `fire_max` / `fate` · `fate_max` | 도깨비불 / 명운 (현재값 · 최댓값) | 숫자 | pc |
| `word_X` · `word_X_hwa` | 언령 한 글자 · 화조풍월. X = `shl` 왼어깨 · `bkl` 왼등 · `bk` 등 · `bkr` 오른등 · `shr` 오른어깨 · `arl` 왼팔 · `arr` 오른팔 · `hnl` 왼손 · `chl` 왼가슴 · `ch` 가슴 · `chr` 오른가슴 · `hnr` 오른손 | 글 · `화` `조` `풍` `월` | pc |
| `bless1`~`bless20` | 가호 칸 | 빈칸 · `/` (얻음) · `×` (씀) | pc |
| `merit` | 공덕 | 숫자 | pc |
| `art1` · `art2` 뒤에 `_name` · `_power` · `_ratk` · `_rdef` | 무예명 · 무력 · 리의 자세 공격력 · 방어력 | 글 · 숫자 | pc |
| `art1_now` · `art2_now` | 통타 수정을 더한 무력 = 수의 방어력 · 파의 공격력 (워커가 계산) | 숫자 | pc |
| `hwa1`~`hwa4` | 화 · 조 · 풍 · 월 개수 | 숫자 | pc |
| `hair` · `eye` · `body` 와 뒤에 `_hwa` · `_style` | 머리 · 눈동자 · 몸의 색 · 화조풍월 · (머리 모양 · 인상 · 체격). 그림용 번호 `_pick` 은 워커가 맞춤 | 글 | pc |
| `gender` · `age` · `height` · `kimono1` · `kimono2` | 성별 · 외견 연령 · 키 · 기모노 색 상 · 하 | 글 | pc |
| `wp1`~`wp3` 뒤에 `_name` · `_kind` · `_hit` · `_ammo` · `_mod` | 무기의 명칭 · 종별 · 통타표 · 장탄 · 수정 | 글 (`_hit` 은 `참` 도 `참격` 도 됨 — 시트에 `격` 이 인쇄돼 있어 한 글자가 맞다) | pc · foe |
| `wp1`~`wp3` 뒤에 `_brk` · `_drop` | 무기 파괴 단계 · 무기 낙하 | 0~5 · `1` | pc · foe |
| 부위 K 뒤에 `_wound` · `_brk` | 부위 통타 (경상~절단) · 장갑 파괴 (소파~붕괴) | 0~5 | 기록첩 |
| 부위 K 뒤에 `_eq` · `_armor` · `_mod` · `_note` | 장비함 · 갑주(장갑) 이름 · 수정 · 비고 (거미형은 `_armor` · `_mod` 없음) | `1` · 글 · 숫자 · 글 | 기록첩 |
| `order_mod` | 장비 갑주에 의한 행동순 수정의 합계치 (워커가 계산) | 숫자 | pc |
| `bleed` · `down` · `numb` | 출혈 · 전도 · 마비 | 숫자 · `1` · `1` | 기록첩 |
| `foe_power` · `foe_fate` · `foe_times` · `foe_memory` | 무력 · 명운 · 공격 횟수 · 기억 | 글 | foe · spider |
| `foe_arm` · `foe_kind` · `foe_hit` · `foe_guard` · `foe_effect` | 무장 · 종별 · 통타표 · 장갑 · 특수 능력 | 글 | foe · spider |
| `foe_su` · `foe_pa` · `foe_ri` 뒤에 `_dice` · `_atk` · `_def` | 수 · 파 · 리의 자세: 1D6 눈 · 공격력 · 방어력 | 글 · 숫자 | foe · spider |
| `roll_display_to` | 굴림 공개 | `" "` 모두에게 · `"/w gm "` 좌장에게만 | 모두 |

부위 K = `hd` 머리 · `bd` 몸통 · `ar` 오른팔 · `al` 왼팔 · `lr` 오른다리 (거미형은 오른다리 1) · `ll` 왼다리 (왼다리 1), 거미형만 `lr2` · `lr3` · `ll2` · `ll3`.

## 굴림

- 단추 이름: `pdragon` `pwit` `phuman` (시라누이) · `fdragon` `fwit` `fhuman` (적역) · `spirit` · `art1pa` `art1ri` `art2pa` `art2ri` · `foesu` `foepa` `foeri` · `wp1hit`~ (통타표) · `wp1pick`~ · `down` · `numb`
- 행위 판정은 통타 · 전도의 마이너스 수정 합계를 물음 창의 처음 값으로 내놓는다.
- 도깨비불은 `pc` 이고 현재값이 있을 때만 묻고, 굴린 뒤 현재값에서 뺀다. 두 눈은 기대값이 가장 큰 짝으로 고른다.
