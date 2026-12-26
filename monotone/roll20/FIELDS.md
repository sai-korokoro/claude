# 모노톤 뮤지엄 RPG 개정판 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

## 캐릭터
| 속성 | 뜻 | 값 |
|---|---|---|
| `character_name` · `player_name` | 이름 · 플레이어 | 글 |
| `sex` · `age` · `exp_used` | 성별 · 나이 · 사용 경험점 | 글 |
| `background` · `memo` · `bag` | 배경 · 메모 · 소지품 | 여러 줄 글 (소지품은 한 줄에 하나) |
| `race` · `job` · `home` · `feature` | 종족 · 직업 · 출신지 · 특징 | 글 |
| `eyes` · `hair` · `skin` · `physique` | 외견: 눈 · 머리 · 피부 · 체격 | 글 |
| `class1` ~ `class3` · `class1_level` ~ `class3_level` | 클래스 · 레벨 | 글 · 숫자 |
| `detach_base` · `detach` | 기본 박탈치 · 박탈치 | 숫자 |
| `body` · `sense` · `will` · `empathy` · `social` · `sewing` | 육체 · 지각 · 의지 · 감응 · 사회 · 재봉의 기본치 | 숫자 |
| `hp` · `mp` | 지금 HP · MP (최대는 저절로) | 숫자 |
| `mod_check` · `mod_crit` | 다음 판정의 수정 · 크리티컬치 (굴리면 지워짐) | 숫자 |
| `bs_pressure` · `bs_dismay` · `bs_poison` · `bs_paralysis` · `bs_offguard` · `bs_stall` | 배드 스테이터스: 중압 · 낭패 · 사독 · 마비 · 방심 · 실속 | `1` 체크 |
| `bs_poison_level` | 사독 LV | 숫자 |

## 전투치
칸 = 줄 이름 + `_` + 자리 이름.

| 자리 | 뜻 |
|---|---|
| `c1` · `c2` · `c3` | 클래스 1 · 2 · 3 |
| `right` · `left` · `armor` · `acc1` · `acc2` · `etc` | 무기 우 · 무기 좌 · 방어구 · 액세서리 1 · 액세서리 2 · 기타 |

| 속성 | 뜻 | 값 |
|---|---|---|
| `right_name` · `left_name` · `armor_name` · `acc1_name` · `acc2_name` · `etc_name` | 장비 이름 | 글 |
| `hit_<자리>` · `dodge_<자리>` · `magic_<자리>` · `resist_<자리>` · `act_<자리>` · `hp_<자리>` · `mp_<자리>` | 명중 · 회피 · 주술 · 저항 · 행동 · 내구 · 정신의 수정 | 숫자 |
| `atk_c1` ~ `atk_c3` · `atk_armor` · `atk_acc1` · `atk_acc2` · `atk_etc` | 공격력의 수정 (두 손에 함께) | 숫자 |
| `right_atk` · `left_atk` | 무기 우 · 좌의 공격력 | 숫자 |
| `right_type` · `left_type` | 무기의 대미지 속성 | `참` · `관` · `타` · `술` · `봉` 또는 빈칸 |
| `right_range` · `left_range` | 무기의 사정거리 | 글 |
| `def_slash_<자리>` · `def_pierce_<자리>` · `def_blunt_<자리>` · `def_spell_<자리>` · `def_sew_<자리>` | 방어 수정: 참 · 관 · 타 · 술 · 봉 (클래스 자리는 없음) | 숫자 |

## 배역 · 포인트
| 속성 | 뜻 | 값 |
|---|---|---|
| `origin_name` · `origin_effect` · `origin_lost` | 출신: 이름 · 특성 / 효과 · 상실 | 글 · 글 · `1` 체크 |
| `experience_name` · `experience_effect` · `experience_lost` | 경험: 위와 같음 | 글 · 글 · `1` 체크 |
| `stock_used` · `stock_bonus` | 상비화 포인트 · 상비화 추가 | 숫자 |
| `wealth` | 재산 포인트 | 숫자 |

## 반복 줄
| 속성 | 뜻 | 값 |
|---|---|---|
| `repeating_deviation_…_` `name` · `timing` · `cost` · `limit` · `effect` | 이탈능력: 이름 · 타이밍 · 코스트 · 제한 · 효과 | 글. 코스트가 숫자면 쓸 때 박탈치에 더해진다 |
| `repeating_partner_…_` `name` · `fixed` · `emotion` · `lost` | 파트너: 이름 · 고정 · 감정 · 상실 | 글 · `1` 체크 · 글 · `1` 체크 |
| `repeating_skill_…_` `name` · `level` · `kind` · `timing` · `target` · `range` · `cost` · `limit` · `effect` | 특기: 이름 · LV · 종별 · 타이밍 · 대상 · 사정거리 · 코스트 · 제한 · 효과 | 글 |
| `repeating_skill_…_` `check` · `check_mod` · `difficulty` | 특기: 판정치 · 수정 · 난이도 | 빈칸(자동 성공) · `hit` · `dodge` · `magic` · `resist` · 능력치의 속성 이름, 숫자, 숫자 또는 `대결` 꼴의 글 |
| `repeating_skill_…_` `dmg_type` · `dmg_dice` · `dmg_bonus` | 특기: 대미지 속성 · D6 개수 · 더하는 값 | `참` · `관` · `타` · `술` · `봉` 또는 빈칸, 숫자, 숫자 |
| `repeating_item_…_` `name` · `kind` · `timing` · `count` · `limit` · `effect` | 아이템: 이름 · 종별 · 타이밍 · 개수 · 제한 · 효과 | 글 |

## 워커가 쓰는 칸 (넣지 않는다)
`level` · `<능력치>_bonus` · `<전투치>_base` · `<전투치>_sub` · `hit` · `dodge` · `magic` · `resist` · `act` · `hp_max` · `mp_max` · `hp_bar` · `mp_bar` · `atk_sub` · `right_power` · `left_power` · `right_label` · `left_label` · `def_slash` · `def_pierce` · `def_blunt` · `def_spell` · `def_sew` · `move` · `dash` · `detach_rolls` · `stock_max` · `wealth_max` · `dev_count` · `sheet_version`
