# 천재군사가 되자 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다. 목록의 원본은 `src/build.py`.

| 속성 | 뜻 | 값 |
|---|---|---|
| `sheet_type` | 시트 종류 | `gunshi` 천재군사 (기본) · `hero` 전략급 영걸 · `nation` 소속 국가 · `battle` 결전 |
| `character_name` | 이름 · 국가 이름 · 전투 이름 (종류마다 같은 칸) | 글 |
| `level` · `career` · `gear` | 군사 / 영걸 레벨 · 경력 · 특징적인 장비 | 글 (레벨은 숫자) |
| `skill_tech1`~`5` | 기술: 무예 · 마술 · 기승 · 기계 · 은밀 | `1` 습득 |
| `skill_human1`~`5` | 인간: 천리안 · 체력 · 통솔 · 생활 · 문화 | `1` 습득 |
| `skill_strat1`~`5` | 전략: 보급 · 지형 · 날씨 · 돌파 · 방위 | `1` 습득 |
| `skill_wit1`~`5` | 지략: 말재간 · 약학 · 역사 · 상업 · 악행 | `1` 습득 |
| `bond1_`~`bond4_` + `name` · `bond` · `check` | 인간관계: 이름 · 관계 · 체크 | 글 · `1` |
| `repeating_skill` | 군사 스킬 · 영걸 스킬: `name` · `timing`(보조 · 공격 · 상시) · `cost` · `effect` | 글 · 숫자 |

## 천재군사

| 속성 | 뜻 | 값 |
|---|---|---|
| `strategy` · `next_cost` · `base_hp` | 전략 포인트 · 뺄 코스트 · 거점 HP | 숫자 |
| `irregulars` · `reverse_used` | 역전계략: 공개된 이레귤러 수 · 세션 1회 씀 | 숫자 · `1` |
| `repeating_ally` | 준영걸: `used` 원호에 씀 · `name` · `skill` 소지 기능 · `ability` 영걸 스킬 · `attack` · `defense` · `hp` | 글 · 숫자 · `1` |

## 전략급 영걸

| 속성 | 뜻 | 값 |
|---|---|---|
| `hero_class` | 영걸 클래스 | 글 |
| `attack` · `defense` · `hp` · `hp_start` · `defeated` | 공격력 · 방어력 · HP · 세션 개시 때의 HP · 격파 | 숫자 · `1` |
| `status1`~`6` | 변조: 가중 · 독 · 폭주 · 격앙 · 폭염 · 추위 | `1` |
| `solo_skill` | 일기당천의 판정에 쓸 기능 | 기능 이름 |
| `repeating_talent` | 인재: `used` 원호에 씀 · `name` · `skill` 소지 기능 | 글 · `1` |
| `trust` · `trust_open` | 신뢰: 이유 · 공개 | 글 · `1` |

## 소속 국가 · 결전

| 속성 | 뜻 | 값 |
|---|---|---|
| `place` · `feature1`~`4` · `memo` | 국가의 위치 · 특징 · 세션 메모 | 글 |
| `war` · `round` · `phase` · `base_hp` | 전투 종류(`defense` 방위전 · `invasion` 침공전) · 라운드 · 라운드 진행(`1`~`6`) · 거점 HP | |
| `area1_name`~`area4_name` | 에리어 이름 | 글 |
| `repeating_unit` | 부대: `done` 행동 끝 · `side`(`ally` 아군 · `enemy` 적군) · `name` · `area`(`1`~`4` · `hq` 사령부 · `out` 격파) · `attack` · `defense` · `hp` | |

저절로 나오는 값: `area1_`~`area4_` · `areahq_` + `ally` · `ally_names` · `enemy` · `enemy_names`, `area1_`~`area4_` + `state` · `result`.
`rows_made` 는 처음 줄을 이미 만든 반복 묶음의 이름이다 (다 지운 줄이 되살아나지 않게).
