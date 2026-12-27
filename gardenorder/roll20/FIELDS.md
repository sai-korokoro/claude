# 가든 오더 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다. 두 화면이 한 시트에 있고 `screen` 이 고른 화면이다. 목록의 원본은 `src/build.py`.

## 캐릭터
| 속성 | 뜻 | 값 |
|---|---|---|
| `screen` | 고른 화면 | `character` · `gear` |
| `callsign` · `character_name` · `player_name` · `rank` · `esp` · `org` | 콜사인 · 이름 · 플레이어 · 랭크 · 특성 능력 · 소속 | 글 (랭크는 숫자) |
| `exp_total` · `exp_used` | 누적 경험점 · 사용 경험점 | 숫자 |
| `body` · `sense` · `intellect` · `will` · `charm` | 신체 · 감각 · 지력 · 의지 · 매력 (`…_rate` 성공률은 저절로) | 숫자 |
| `fatigue` · `light` · `heavy` · `fatal` · `death` + `_mod` | 피로 · 경상 · 중상 · 치명상 · 사망의 현재 · 최대 수정 (`…_max` 는 저절로) | 숫자 |
| `skill_` + 아래 열쇠 | 기능의 할당 (`_base` 기본 · `_rate` 성공률 · `_crit` C값은 저절로) | 숫자 |
| ↳ 열쇠 | `trait` 특성 능력 · `unarmed` 비무장 공격 · `melee` 근접 무기 · `gun` 총기 · `missile` 원거리 무기 · `dodge` 회피 · `menace` 위압 · `drive` 운전 · `athletics` 운동 · `firstaid` 응급 처치 · `stealth` 은밀 · `lock` 열쇠공 · `observe` 관찰 · `repair` 기계 수리 · `negotiate` 교섭 · `computer` 컴퓨터 · `search` 수색 · `investigate` 조사 · `chase` 추적/도주 · `resist` 저항력 · `operate` 특수 기계 조작 | |
| `mod_rate` · `mod_crit` · `repeat` | 다음 판정: 성공률 수정 · C값 수정 · 연속 공격 횟수 (굴리면 지워짐) | 숫자 |
| `wound_type` · `wound_damage` · `soul_encoder` | 부상표: 속성 · 대미지 · 소울 인코더 | 속성 이름 · 숫자 · `1` 체크 |
| `action_mod` · `move` | 행동치 수정 (`action` 은 저절로) · 이동치 | 숫자 |
| `guard` · `haste` · `dot` · `slow` + `_note` | 대미지 경감 · 헤이스트 · DOT · 슬로우와 그 값 | `1` 체크 · 글 |
| `daze` · `stun` · `palsy` · `weak` · `boost1` ~ `boost5` | 방심 · 스턴 · 마비 · 쇠약 · 오버 부스트 | `1` 체크 |
| `body_replacer` · `color` · `color_place` · `age` · `sex` · `height` · `hair` · `eyes` · `skin` | 바디 리플레이서 · 스펙 컬러 · 위치 · 나이 · 성별 · 키 · 머리색 · 눈색 · 피부색 | `1` 체크 · 글 |
| `path_` + `career` · `origin` · `experience` · `circumstance` (+ `_note`) | 라이프패스: 경력 · 출신 · 경험 · 경우와 비고 | 글 |
| `repeating_talent` | 특기: `name` · `effect` | 글 |
| `repeating_connection` | 커넥션: `name` · `relation` | 글 |
| `repeating_implant` | 임플란트: `name` · `part` · `grade` · `note` | 글 (그레이드는 숫자) |

## 장비
방어력 여섯은 어디서나 `cut` 절단 · `shot` 총탄 · `shock` 충격 · `burn` 작열 · `cold` 냉각 · `volt` 전격.

| 속성 | 뜻 | 값 |
|---|---|---|
| `repeating_weapon` · `repeating_iweapon` | 장비품 · 임플란트 무기: `name` · `kind` · `type` 속성 · `power` 공격력(`2D6+7` 꼴) · `target` · `range` · `act` 행동 · `suppress` 제압 · `note` · `skill` 사용 기능 · 방어력 · `shots_max` · `shots` | 글 · 숫자 |
| ↳ `equipped` | 장비 중 (장비품만. 켠 것만 합계에 들어간다) | `1` 체크 |
| `armor_` + `name` · 방어력 · `act` · `note` | 방어구 | 글 · 숫자 |
| `repeating_plating` | 임플란트 장갑: `name` · 방어력 · `act` · `note` | 글 · 숫자 |
| `repeating_vehicle` | 비클: `name` · `kind` · `hp` · `power` · 방어력 · `dodge` · `move` · `seats` · `note` | 글 · 숫자 |
| `repeating_carry` · `repeating_own` | 휴대품 · 소지품: `name` · `count` · `note` | 글 · 숫자 |
| `memo` | 메모 | 글 |

저절로 나오는 값: `total_` + 방어력 · `total_act`, `grade_total`.
