# 킬데스 비즈니스 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

| 속성 | 뜻 | 값 |
|---|---|---|
| `sheet_type` | 시트 종류 | `pc` 회수인 · `tg` 표적/호위천사 |
| `character_name` · `player` · `gender` · `age` | 이름 · 플레이어 · 성별 · 나이 | 글 |
| `wish` | 소원 | 글 (여러 줄) |
| `char_attr` | 캐릭터 속성 (회수인) | 글 |
| `strength` | 강함 (표적) | 글 |
| `battle_style` | 전투 스타일 | 글 |
| `A2` … `F12` | 특기 습득 (열 A~F = 직업 · 동작 · 소품 · 의상 · 정동 · 소망, 줄 2~12) | `1` / 빈칸 |
| `A2_value` … | 목표치 (워커가 계산) | 숫자 / 빈칸 |
| `gap_a` … `gap_e` | 공백 칠하기 (a = 직업 \| 동작 … e = 정동 \| 소망) | `1` / 빈칸 |
| `ab7_name` · `ab7_effect` · `ab7_skill` | 리스크 7 (킬러 트릭, 레벨 없음) | 글 |
| `ab1`~`ab6` `_name` · `_level` · `_effect` · `_skill` | 리스크 1~6 어빌리티 | 글 (지정특기는 《》 있어도 됨) |
| `rel1`~`rel6` `_used` · `_name` · `_attr` · `_depth` | 관계 (사용함 · 이름 · 속성 · 심도) | `1` / 글 / 숫자 |
| `cy1`~`cy5` `_name` · `_effect` | 헬 사이버 (회수인) | 글 |
| `sub_name` · `sub_clear` · `sub_reward` | 서브플롯 (회수인) | 글 |
| `charge` · `block` | 차지 · 블록 | 0~3 |
| `deaths` | 사망 횟수 (회수인) | 0~6 |
| `soul` · `hell_slug` | 소울 · 헬 슬러그 (회수인, 사망 처리 단추가 바꿈) | 숫자 · 숫자 |
| `life` | 라이프 (표적) | 숫자 |
| `memo` | 메모 | 글 |
| `mod` | 다음 판정 수정치 | 숫자 |
| `fumble_adj` · `special_adj` | 펌블치 · 스페셜치 손 수정 | 숫자 |
| `fumble` · `special` | 펌블치 · 스페셜치 (워커가 계산, 기본 2 · 12) | 숫자 |
| `roll_display_to` | 공개 범위 | `" "` 모두에게 · `"/w gm "` GM 에게 |

공격 판정(어빌리티 주사위)의 펌블치는 그 어빌리티의 리스크 + `fumble_adj` (룰북 확인, 2026-11-22).

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.166.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 넣는 칸 | 시트 |
|---|---|---|
| `killdeath_ability` | `ab1`~`ab7` `_name` · `_effect`. 줄 번호가 리스크라 `risk` 가 맞는 것만: `1~2` → 1 · 2, `3~4` → 3 · 4, `5~6` → 5 · 6, `7` → 7 | 모두 (`호위천…` 묶음은 데이터 고르기에서 tg 에만 보임) |
| `killdeath_cyber` | `cy1`~`cy5` `_name` · `_effect` (`cost` 는 칸이 없어 효과 첫 줄 `소비 헬 슬러그 n`) | pc |
| `killdeath_subplot` | `sub_name` · `sub_clear` · `sub_reward` (`detail` · `field` · `rel` 은 데이터 고르기에서 보기만) | pc |
| `killdeath_style` · `killdeath_attr` | `battle_style` · `char_attr`(pc). 스타일의 `dice` 는 `홀수 11` 꼴 (1D6 홀짝 + D66) | 모두 |

`killdeath_ref` (표 — `group` 이 표 이름, `dice` 가 눈)는 표마다 (모두 데이터 고르기에서만):

| 표 | 넣는 칸 |
|---|---|
| 이름표 · 호위천사 이름표 | `character_name` (pc · tg) |
| 소원표 · ○○ | `wish` |

표의 `effect` 는 `칸 이름 값 · 칸 이름 값` 꼴. 넣을 칸이 없는 표는 일괄 편집기의 새 굴림표에서 고른다.
