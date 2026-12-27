# 엔젤기어 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다. 두 화면이 한 시트에 있고 `screen` 이 고른 화면이다. 목록의 원본은 `src/build.py`.

## 캐릭터
| 속성 | 뜻 | 값 |
|---|---|---|
| `screen` | 고른 화면 | `character` · `gear` |
| `character_name` · `class1` · `class2` · `navigator` · `player_name` | 이름 · 클래스 둘 · 내비게이터 · 플레이어 | 글 |
| `hp` · `armor` · `dead` · `logos` | 지금 HP · 지금 장갑 · 사망 게이지 · 로고스 (HP 최대 `hp_max` 는 저절로) | 숫자 · `1` 체크 |
| `agape` · `agape_peak` | 아가페 · 최고 아가페 (아가페가 오르면 저절로 따라 오름) | 숫자 |
| `body` · `sense` · `reason` · `spirit` · `rank` | 육체 · 감각 · 이지 · 성령 · 계급의 기본 | 숫자 |
| `skill_` + 아래 열쇠 | 기능 레벨 | 1 ~ 5 (빈칸은 1) |
| ↳ 열쇠 | `athletics` 운동 · `evade` 회피 · `grapple` 격투 · `melee` 백병 · `shoot` 사격 · `mechanic` 정비 · `detect` 탐지 · `artillery` 포술 · `data` 정보 처리 · `guide` 유도 · `informant` 소식통 · `procure` 조달 · `will` 의지력 · `ether` 에테르 · `art` 기예 · `talk` 화술 · `tactics` 군략 · `petition` 진정 · `free1` · `free2` 계급의 빈 기능 | |
| `free1_name` · `free2_name` | 계급의 빈 기능 이름 | 글 |
| `mod_pool` · `mod_success` · `mod_diff` | 다음 판정: 판정치 수정 · 성공 수 수정 · 난이도 (굴리면 지워짐) | 숫자 |
| `riding` | 탑승 중 | `1` 체크 |
| `repeating_dasein` | 다자인: `name` · `emotion` · `level`(1 ~ 5) · `sublimated` 승화 | 글 · 숫자 · `1` 체크 |
| `augment1_` ~ `augment3_` + `name` · `timing` · `effect` · `ref` | 오그먼트 | 글 |
| `path_origin` · `path_situation` | 라이프패스: 출신 · 처지 | 글 |
| `repeating_weapon` | 무장: `name` · `kind` · `skill` · `slot` 장비 부위 · `hit` 명중 수정 · `power` · `versus` 대(對)천사 · `range` · `ref` · `effect` (`hit_total` 은 저절로) | 글 · 숫자 |
| `age` · `sex` · `agape_start` · `exp_used` · `hair` · `eyes` · `skin` · `height` · `weight` · `feature` · `memo` | 나이 · 성별 · 초기 아가페 · 소비 경험점 · 머리색 · 눈색 · 피부색 · 키 · 몸무게 · 외견적 특징 · 메모 | 글 (둘은 숫자) |

사용 기능 `skill` 의 값은 기능 이름이다. 계급의 빈 기능은 `추가 기능 1` · `추가 기능 2`.

## 특기 · 비클
| 속성 | 뜻 | 값 |
|---|---|---|
| `repeating_talent` | 특기: `name` · `timing` · `skill` · `mod` 수정치 · `difficulty` · `target` · `range` · `agape` · `ref` · `effect` | 글 (수정치는 숫자) |
| `repeating_vehicle` | 비클: `name` · `kind` · `body` · `sense` · `reason` · `spirit` · `armor` · `upkeep` 정비성 · `hdp` · `carry` 휴행 · `move` · `dash` · `effect` · `ref` | 글 · 숫자 |
| `base_armor` · `navi_` + 능력치 · `etc_` + 비클 칸 | 기본 장갑 · 내비게이터 수정 · 기타 | 숫자 |
| `gear1` ~ `gear5` · `gear_points` · `gear_memo` | 기타 장비 · 상비화 포인트 · 메모 | 글 · 숫자 · 글 |

저절로 나오는 값: `action` · `move` · `dash` · `dasein_bonus` · `dasein_max` · `agape_step`, `sub_` · `sum_` + 비클 칸, `action_ride`. 장갑 최대는 `sum_armor`.
