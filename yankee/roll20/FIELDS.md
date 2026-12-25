# 양키&요그=소토스 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.
시트 종류 세 가지가 같은 속성을 나눠 쓴다 (캐릭터 `pc` · 배드 양키 `by` · 시나리오 `sc`).

| 속성 | 뜻 | 값 | 시트 |
|---|---|---|---|
| `sheet_type` | 시트 종류 | `pc` · `by` · `sc` | 모두 |
| `character_name` | 이름 | 글 | pc · by |
| `yankee_class` | 양키 클래스 | 글 | pc |
| `evil_god` | 케츠모치 사신 | 글 | by |
| `battle_style` | 전투 스타일 | 글 | pc · by |
| `attack` · `grit` | 공격력 · 맷집 (바탕 값) | 숫자 | pc · by |
| `yankee_level` · `exp` | 양키 레벨 · 경험치 | 숫자 | pc |
| `bad_level` | 배드 레벨 | 숫자 | by |
| `repeat` · `fashion` · `alias` · `alias_mod` | 유급 횟수 · 패션 특징 · 이명 · 이명 수정 | 숫자 · 글 | pc · by |
| `reason` | 싸우는 이유 | 글 | pc |
| `A2` … `F12` | 특기 습득 (열 A~F = 약점 · 동아리 · 중학 시절 · 취미 · 스타일 · 취향, 줄 2~12) | `1` / 빈칸 | pc · by |
| `A2_value` … | 목표치 (워커가 계산) | 숫자 / 빈칸 | pc · by |
| `gap_a` … `gap_e` | 공백 칠하기 (a = 약점 \| 동아리 … e = 스타일 \| 취향, e 는 처음부터 `1`) | `1` / `0` | pc · by |
| `tension` | 텐션 (1 전의 상실 · 2 공포 · 3 텐션 다운 · 4 보통 · 5 텐션 업 · 6 진짜 빡침 · 7 분노 MAX) | 1~7 | pc |
| `HP` · `HP_max` | HP · 최대 (50) | 숫자 | pc · by |
| `hostility` | 적의 | 숫자 | pc · by |
| `cond1` … `cond6` | 변조 (독 · 저주 · 화상 · 골절 · 출혈 · 눈 가리기) | `1` / 빈칸 | pc · by |
| `attack_now` · `grit_now` | 지금 공격력 · 맷집 (워커가 계산) | 글 | pc · by |
| `sk1`~`sk8` `_name` · `_type` · `_skill` · `_tension` · `_effect` | 양키 스킬 (무기 줄의 주사위는 이름이 `무기 공격` 인 줄의 지정 특기를 쓴다) | `_type` 은 `공격` · `보조` · `상주`, `_skill` 은 《》 · `특기/분야n` 도 됨 | pc · by |
| `wp1`~`wp3` `_name` · `_hard` · `_power` · `_effect` | 무기 (다루기 힘듦 · 무기 위력) | `_power` 는 `2D6+4` 꼴 | pc · by |
| `it_band` · `it_up` · `it_potion` · `it_charm` | 아이템 개수 (반창고 · 텐션 업 아이템 · 포션 · 부적) | 숫자 | pc · by |
| `da1`~`da6` `_name` · `_rel` · `_resp` · `_val` | 친구 (이름 · 관계 · 리스펙트 · 우정도). 시나리오 시트는 1~5 가 꿈꾸는 NPC 의 PC 줄 | 글 · `1` · 숫자 | pc · sc |
| `gaho` | 사신의 가호 점수 | 숫자 | by |
| `gaho1`~`gaho5` | 1~5점 이상 효과 | 글 | by |
| `npc1`~`npc6` `_name` · `_kind` · `_atk` · `_grit` · `_hp` · `_out` | 병대 NPC (이름 · 종별 · 공격력 · 맷집 · HP · 격파) | 글 · 숫자 · `1` | by · sc |
| `dream_name` · `dream_wish` | 꿈꾸는 NPC 이름 · 소중한 꿈 | 글 | sc |
| `town_name` · `town_trend` · `town_people` · `town_industry` | 마을 이름 · 유행 · 인구 · 주요 산업 | 글 | sc |
| `fc1`~`fc6` `_kind` · `_effect` · `_turf` | 시설 (종별 · 효과 · 나와바리) | `_turf` 는 빈칸 · `○` · `×` | sc |
| `fc1`~`fc6` `_w1`~`_w6` · `_w1_used` … | 시설의 무기 여섯 칸 · 사용함 | 글 · `1` | sc |
| `team_name` · `team_boss` · `team_gaho` | 배드 양키 팀 이름 · 배드 양키 · 사신의 가호 | 글 · 숫자 | sc |
| `hosp1`~`hosp6` | 병원 (치료 중) | 글 | sc |
| `memo` | 메모 | 글 (여러 줄) | 모두 |
| `mod` | 다음 판정 수정치 | 숫자 | pc · by |
| `fumble_adj` · `special_adj` | 펌블치 · 스페셜치 손 수정 | 숫자 | pc · by |
| `fumble` · `special` | 펌블치 · 스페셜치 (워커가 계산, 기본 2 · 12) | 숫자 | pc · by |
| `roll_display_to` | 공개 범위 | `" "` 모두에게 · `"/w gm "` GM 에게 | 모두 |

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.165.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 넣는 칸 | 시트 |
|---|---|---|
| `yankee_skill` | `sk1`~`sk8` | pc · by |
| `yankee_weapon` | `wp1`~`wp3` | pc · by |
| `yankee_class` | `yankee_class` + `own_skill` 이름의 스킬을 빈 스킬 줄에 (이미 있으면 그대로) | pc |
| `yankee_style` | `battle_style` · `attack` · `grit` | pc · by |
| `yankee_god` | `evil_god` + `effect` 의 `가호 n점: …` 줄을 `gaho n` 에 (없는 점수는 그대로) | by |
| `yankee_facility` | `fc1`~`fc6` `_kind` · `_effect`(= `group: effect`) · `_w1`~`_w6`(= `weapons` 를 ` · ` 로 나눔) | sc |
| `yankee_npc` | `npc1`~`npc6` `_kind` | by · sc |

`yankee_ref` (표 — `group` 이 표 이름, `dice` 가 눈)는 표마다:

| 표 | 넣는 칸 |
|---|---|
| 성 표 · 연대별 / 가타카나 이름표 | `character_name` (성은 새로 적고 이름은 뒤에 이음 · 괄호 속 한자는 뗌 · 데이터 고르기에서만) |
| 유급 횟수표 · 변조표 · 병사 능력 | `repeat`(숫자만) · `cond1`~`cond6` · `npc1`~`npc6` `_hp` `_atk` `_grit` (데이터 고르기에서만) |
| 패션 특징표 · 이명표 / 극악 이명표 · 무용담표 / 가이양키 무용담표 · 싸우는 이유표 | `fashion` · `alias`(pc / by) · `alias_mod`(= `effect`) · `reason` |
| 마을 이름표 · 인구표 · 마을의 유행표 · 주요 산업표 · 소중한 꿈표 | `town_name` · `town_people` · `town_trend` · `town_industry` · `dream_wish` |
| 가이양키 이름표 1 · 2 | `dream_name` (이어 적음, 데이터 고르기에서만) |
| 그 밖 | 시트에 칸이 없음 → 일괄 편집기의 새 굴림표에서 (`dice` 가 빈 묶음 `아이템` · `병사 능력` 은 굴리는 표가 아니라 뺌) |

여러 칸 표의 `effect` 는 `칸 이름 값 · 칸 이름 값` 꼴. D66 은 작은 눈을 앞에 둔 21줄(11 · 12 … 66).
