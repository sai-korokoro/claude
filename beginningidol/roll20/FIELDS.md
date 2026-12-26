# 비기닝 아이돌 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

| 속성 | 뜻 | 값 |
|---|---|---|
| `route` | 시트 종류 · 노선 | `tiara` 티아라 · `crown` 크라운 · `unit` 유닛 시트 |
| `pc_role` | PC 역할 | `side` 사이드 PC · `center` 센터 PC · `support` 서포터 |
| `idol_class` · `background` | 아이돌 클래스 · 배경 | 글 |
| `character_name` · `age` · `player` | 이름 · 나이 · 플레이어 | 글 |
| `image_color` · `feature1` · `feature2` · `likes` · `dislikes` | 이미지 컬러 · 특징 1 · 2 · 좋아하는 것 · 싫어하는 것 | 글 |
| `voice` · `physical` · `visual` | 보이스 · 피지컬 · 비주얼 | 숫자 |
| `kosei_skill` · `kosei_target` | 개성 특기 · 개성 목표치 | 글 |
| `A2` … `F12` | 특기 습득 (열 A~F = 신장 · 속성 · 재능 · 캐릭터 · 취미 · 출신, 줄 2~12) | `1` / 빈칸 |
| `D7_name` · `E7_name` | 캐릭터 7 · 취미 7 (직접 적는 특기) | 글 |
| `A2_value` … | 목표치 (워커가 계산) | 숫자 / 빈칸 |
| `gap_a` … `gap_e` | 공백 칠하기 (a = 신장 \| 속성 … e = 취미 \| 출신) | `1` / 빈칸 |
| `acting` | 아이돌 스킬에 【연기파 아이돌】이 있음 (워커가 이름을 보고 켬) — 공백을 모두 메우고 신장 · 출신이 이어짐 | `1` / `0` |
| `link1_used` … `link6_used` | 아이돌 링크 사용함 | `1` / 빈칸 |
| `link1_name` · `link1_text` … `link6_*` | 아이돌 링크 이름 · 효과 | 글 |
| `sk1`~`sk6` `_name` · `_type` · `_skill` · `_effect` | 아이돌 스킬 (타입 `보조` / `상주`) | 글 |
| `re1` … `re6` | 리액션 표 1~6 | 글 |
| `un1_name` … `un6_name` · `un1` … `un6` | 이해 대상 · 이해 | 글 · `1` |
| `mem1` … `mem3` · `mem1_used` … | 추억 · 사용함 | 글 · `1` |
| `mental` · `mental80` | 멘탈 · 상한 80 (의상 「80s」) | 0~50 (상한 80 이면 0~80) · `1` / 빈칸 |
| `plan_goal` · `plan_task` · `plan_task_done` | 마이 플랜: 목표 · 과제 · 과제 달성 | 글 · 글 · `1` |
| `plan_goalv` · `plan_vol_done` · `idol_voltage` | 목표 볼티지 · 달성 · 【아이돌 볼티지】 | 숫자 · `1` · 숫자 |
| `plan_card` | 센터 PC 프로듀스 카드 내용 | 글 |
| `cos1`~`cos3` `_brand` · `_effect` | 의상 코디 (브랜드 · 효과) | 글 |
| `unit_name` · `unit_theme` · `world_setting` · `unit_members` | 유닛 시트: 유닛명 · 유닛 테마 · 월드 세팅 · 유닛 멤버 | 글 |
| `up1`~`up5` `_name` · `_type` · `_effect` | 유닛 파워 (타입 `보조` / `상주`) | 글 |
| `cond1` … `cond6` | 변조 1~6 받는 중 | `1` / 빈칸 |
| `mod` · `fumble_adj` · `special_adj` | 수정치 · 펌블치 · 스페셜치 손 수정 | 숫자 |
| `fumble` · `special` | 펌블치 · 스페셜치 (워커가 계산, 기본 2 · 12) | 숫자 |
| `last_left` | 마지막 퍼포먼스의 남은 눈 (심포니 기본값) | 눈을 이어 적은 글 (예 `216`) |
| `last_dice` · `last_roll` | 마지막 판정 · 퍼포먼스 · 심포니의 눈과 다시 계산할 정보 (주사위 고치기) | 글 · JSON |
| `roll_display_to` | 공개 범위 | `" "` 모두에게 · `"/w gm "` GM 에게 |

퍼포먼스 판정의 주사위는 최대 6개 (능력치 7 이상은 익스텐션 +능력치−6) — OPEN_QUESTIONS.md.

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.166.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 넣는 칸 | 시트 (`route`) |
|---|---|---|
| `idol_skill` | `sk1`~`sk6` `_name` · `_type` · `_skill` · `_effect` | tiara · crown |
| `idol_class` | `idol_class` · `kosei_target`(= `goal`, 숫자가 아니면 비움) · 멘탈을 아직 안 골랐으면 `mental` | tiara · crown |
| `idol_background` | `background`(= `title`, 없으면 `name`) | tiara · crown |
| `idol_link` | `link1`~`link6` `_name` · `_text` | tiara · crown |
| `idol_costume` | `cos1`~`cos3` `_brand` · `_effect` | tiara · crown |
| `idol_power` | `up1`~`up5` `_name` · `_type` · `_effect`(= `조건: cond` · `effect` · `특수 룰: rule` 줄마다) | unit |

`idol_ref` (표 — `group` 이 표 이름, `dice` 가 눈)는 표마다:

| 표 | 넣는 칸 |
|---|---|
| 이미지 컬러 결정표 · 특징 결정표 · 좋아하는 것 · 싫어하는 것 표 | `image_color` · `feature1` `feature2` · `likes` `dislikes` (빈 칸부터) |
| 공백표 | `D7_name`(캐릭터) · `E7_name`(취미) |
| 나이표 | `age` (데이터 고르기에서만) |
| 유닛 이름 낱말표 | `unit_name` 에 이어 적음 (unit, 데이터 고르기에서만) |

값 하나에 `／` 로 여럿이면 따로 고른다. 좋아하는 것 · 싫어하는 것 표의 `effect` 는 줄마다 `칸 이름: 글`.

표의 `effect` 는 `칸 이름 값 · 칸 이름 값` 꼴. 넣을 칸이 없는 표는 일괄 편집기의 새 굴림표에서 고른다.
