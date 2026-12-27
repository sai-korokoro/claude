# 미궁 킹덤 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다. 두 화면이 한 시트에 있고 `screen` 이 고른 화면이다.

## 캐릭터 시트
| 속성 | 뜻 | 값 |
|---|---|---|
| `screen` | 고른 화면 | `character` · `kingdom` |
| `character_name` · `player_name` · `level` | 이름 · 플레이어 · 레벨 | 글 · 글 · 숫자 |
| `class` · `job` · `kingdom` · `sex` · `age` · `background` · `mission` | 클래스 · 잡 · 왕국명 · 성별 · 나이 · 배경 · 사명 | 글 |
| `wit` · `charm` · `search` · `valor` + `_class` · `_job` · `_bonus` | 재치 · 매력 · 탐색 · 무용의 클래스 · 잡 · 보너스 (합계는 저절로) | 숫자 |
| `hp` · `vigor` · `followers` | 지금 HP · 기력 · 부하 (최대 `…_max` 는 저절로) | 숫자 |
| `hp_mod` · `vigor_mod` · `dodge_mod` · `followers_mod` | HP · 그릇 · 회피치 · 부하의 수정 | 숫자 |
| `use_vigor` · `use_voice` · `mod_check` · `mod_diff` | 다음 판정: 쓸 기력 · 쓸 백성의 목소리 · 수정 · 난이도 (굴리면 지워짐) | 숫자 |
| `court` · `hostility` | 궁정 인원 · 목표에 대한 적의 | 숫자 |
| `dc_attack` · `dc_command` · `dc_flee` · `dc_trade` · `dc_room` · `dc_recruit` · `dc_craft` | 행동의 난이도에 더하는 값 | 숫자 |
| `squad1_name` ~ `squad6_name` · `squadN_count` | 부하의 이름 · 수 | 글 · 숫자 |
| `gear1_name` ~ `gear6_name` · `gearN_power` · `gearN_note` | 장비 · 위력(`1D6+3` 꼴) · 메모 | 글 |
| `held` | 부하가 든 아이템 | 여러 줄 글 |
| `skill1_name` ~ `skill6_name` · `skillN_note` | 스킬 · 메모 | 글 |
| `potential1` ~ `potential6` · `potentialN_name` | 잠재능력 체크 · 이름 | `1` 체크 · 글 |
| `mat_` + `meat` · `fang` · `iron` · `mana` · `machine` · `cloth` · `wood` · `powder` · `info` · `leather` | 소재: 고기 · 이빨 · 철 · 마소 · 기계 · 옷감 · 나무 · 화약 · 정보 · 가죽 | 숫자 |
| `like` · `dislike` · `memo` | 좋아하는 것 · 싫어하는 것 · 메모 | 글 |
| `group_class` · `group_general` · `group_other` · `group_class_name` · `group_other_name` | 스킬 그룹: 클래스 · 일반 · 기타와 그 이름 | `1` 체크 · 글 |
| `group_` + `melee` · `shoot` · `star` · `summon` · `science` · `maze` · `talk` · `handy` · `art` · `tool` · `secret` | 육탄 · 사격 · 성술 · 소환 · 과학 · 미궁 · 교섭 · 편리 · 예능 · 도구 · 오의 | `1` 체크 |
| `medals` | 훈장 수 | 0 ~ 7 |
| `status_` + `poison` · `scatter` · `obese` · `curse` · `sleep` · `rage` | 독 · 산만 · 비만 · 저주 · 수면 · 격노 | 숫자 |
| `down` | 행동불능 | `1` 체크 |
| `relation_` + `crush` · `lover` · `friend` · `loyalty` · `foe` | 짝사랑 · 연인 · 절친 · 충의 · 원수 | 글 |
| `site1_name` ~ `site6_name` · `siteN_map` · `siteN_place` | 운영: 시설명 · 맵명 · 좌표 | 글 |

## 왕국 시트
| 속성 | 뜻 | 값 |
|---|---|---|
| `kingdom_name` · `kingdom_level` · `king` · `religion` | 국명 · 왕국 레벨 · 국왕 · 국교 | 글 · 숫자 · 글 · 글 |
| `life` · `culture` · `order` · `army` + `_base` · `_talent` · `_site` · `_bonus` | 생활 · 문화 · 치안 · 군사 레벨의 기본 · 인재 · 시설 · 보너스 (합계는 저절로) | 숫자 |
| `power_voice` · `power_mod` · `power_diff` | 국력 판정: 쓸 백성의 목소리 · 수정 · 난이도 (굴리면 지워짐) | 숫자 |
| `population` · `rooms` · `conquest` · `population_mod` | 총인구 · 방 수 · 정복 보너스 · 시설 수정 | 숫자 |
| `people_home` · `people_away` · `voice` | 왕국에 남은 백성 · 부하로 나눈 백성 · 백성의 목소리 | 숫자 |
| `cash` · `upkeep` · `dead` · `environment` | 현금 · 유지비 · 누적 사망자 수 · 환경 | 숫자 · 글 |
| `map_a1` ~ `map_f6` | 주변 계역 | 글 |
| `store_` + 소재 이름 | 임시 소재 보관소 | 숫자 |
| `kingdom_memo` | 메모 | 글 |

## 반복 줄 (`repeating_<묶음>_<줄>_<칸>`)
| 묶음 | 칸 |
|---|---|
| `person` 인물 | `name` · `value` 감정치 · `loyal` 충성 · `friendly` 우정 · `love` 애정 · `anger` 분노 · `distrust` 불신 · `scorn` 모멸 (하나만 `1`) |
| `lander` 랜드메이커 · `talent` 인재 | `name` · `job` |
| `monster` 몬스터 백성 | `name` · `count` |
| `land` 토지 상세 | `place` 좌표 · `name` · `tie` (`동맹` · `우호` · `중립` · `험악` · `적대`) · `note` |
