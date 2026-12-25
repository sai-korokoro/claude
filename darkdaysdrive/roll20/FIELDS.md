# 다크 데이즈 드라이브 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.
시트 종류 세 가지: 종자 `pc` · 주인과 차 `mc` · 임무 `ms`.

| 속성 | 뜻 | 값 | 시트 |
|---|---|---|---|
| `sheet_type` | 시트 종류 | `pc` · `mc` · `ms` | 모두 |
| `character_name` · `gender` · `age` | 이름 · 성별 · 연령 | 글 | pc · mc |
| `rank` · `setting` | 계급 · 그 외 설정 | 글 | pc |
| `A2` … `F12` | 특기 습득 (열 A~F = 배경 · 일 · 수색 · 취미 · 분위기 · 전투법, 줄 2~12) | `1` / 빈칸 | pc |
| `A2_value` … | 목표치 (워커가 계산) | 숫자 / 빈칸 | pc |
| `gap_a` … `gap_e` | 공백 칠하기 (a = 배경 \| 일 … e = 분위기 \| 전투법) | `1` / 빈칸 | pc |
| `rel1`~`rel5` `_used` · `_name` · `_attr` · `_depth` | 관계 (협력 사용 · 이름 · 속성 · 심도) | `_attr` 는 `경멸` · `반감` · `혼란` · `흥미` · `공감` · `동경` | pc |
| `ab1`~`ab3` `_used` · `_name` · `_effect` | 어빌리티 | `1` · 글 | pc |
| `it1`~`it3` `_name` · `_effect` | 아이템 | 글 | pc |
| `dmg1_1` · `dmg1_2` … `dmg6_2` | 대미지 (피로 · 통증 · 초조 · 부진 · 쇼크 · 부상, 두 칸씩) | `1` / 빈칸 | pc |
| `down` | 무력화 (워커가 계산) | `0` · `1` | pc |
| `money` | 소지금 랭크 (처음 4) | 숫자 | pc |
| `law` · `law_used` | 미남의 법칙 · 사용함 | 글 · `1` | pc |
| `judge` | 판정 종류 (보통 · S · 공격 S) | `n` · `s` · `a` | pc |
| `m_show` · `m_talk` · `mod` | 대미지 연출 +1 · 주인 험담 +1 · 수정치 | `1` · `1` · 숫자 | pc |
| `look` · `tone` · `merit` · `budget` | 용모 · 말투 · 공적 · 예산 | 글 · 글 · 숫자 · 숫자 | mc |
| `aes_name` · `aes_trouble` | 미학 · 일으키는 트러블 | 글 | mc |
| `vice_name` · `vice_trouble` | 악벽 · 일으키는 트러블 | 글 | mc |
| `blood1`~`blood3` | 혈계 사용함 (매료 · 괴력 · 변신) | `1` / 빈칸 | mc |
| `blood1`~`blood3` `_effect` · `_force` · `_cost` | 혈계의 효과 · 강제 사용 · 대가 | 글 | mc |
| `car_name` · `car_type` · `car_year` | 차 이름 · 차종 · 연식 | 글 | mc |
| `car_power` · `car_handle` · `car_comfort` | 출력 · 조작성 · 거주성 (처음 1 · 2 · −1) | 숫자 | mc |
| `car_seats` · `car_trunk` | 좌석 수 · 트렁크 (처음 4 · 1) | 숫자 | mc |
| `cu1`~`cu7` `_name` · `_effect` | 커스터마이즈 | 글 | mc |
| `seat1`~`seat7` · `load1`~`load7` | 승객 · 짐 | 글 | mc |
| `scenario` | 시나리오명 | 글 | ms |
| `state` · `days` · `time` · `level` | 상황 · 일수 · 시간 · 표적 레벨 | `move`/`duty` · 숫자 · `1`~`3`(낮 · 밤 · 심야) · `0`~`6` | ms |
| `ms1`~`ms3` `_name` · `_gist` · `_omen` · `_reach` · `_done` | 미션 (이름 · 개요 · 예감 · 도달 · 달성) | 글 · `1` | ms |
| `tr1`~`tr9` `_name` · `_effect` · `_omen` · `_solved` | 트러블 (이름 · 출현 효과 · 예감 · 해결) | 글 · `1` | ms |
| `memo` | 메모 | 글 (여러 줄) | 모두 |
| `roll_display_to` | 공개 범위 | `" "` 모두에게 · `"/w gm "` GM 에게 | 모두 |

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.165.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 넣는 칸 | 시트 |
|---|---|---|
| `darkdays_ability` | `ab1`~`ab3` | pc |
| `darkdays_item` | `it1`~`it3` (`price` 는 칸이 없어 효과 첫 줄 `가격 랭크 n`) | pc |
| `darkdays_custom` | `cu1`~`cu7` (`budget` 은 효과 첫 줄 `필요 예산 n`) | mc |
| `darkdays_car` | `car_type`(= `kind`) · `car_year` · `car_power` · `car_handle` · `car_comfort` · `car_seats` · `car_trunk` | mc |
| `darkdays_trouble` | `tr1`~`tr9` `_name` · `_effect`(= `appear`) · `_omen` | ms |
| `darkdays_enemy` | 칸이 없음 → 데이터 고르기에서 `memo` 끝에 한 줄로 | ms |

`darkdays_ref` (표 — `group` 이 표 이름, `dice` 가 눈)는 표마다:

| 표 | 넣는 칸 |
|---|---|
| 미남 / 보통 성씨표 · 미남 / 보통 이름표 | `character_name` (성은 새로 적고 이름은 뒤에 이음 · 괄호 속 한자는 뗌 · 데이터 고르기에서만) |
| 관계 속성표 | `rel1`~`rel5` `_attr` (데이터 고르기에서만) |
| 주인 이명표 A · B · 일본 / 일본 이외 주인 이름표 | `character_name` (이명 A 는 새로 적고 나머지는 뒤에 이음, 데이터 고르기에서만) |
| 주인 성별표 · 연령표 · 용모표 · 말투표 | `gender` · `age` · `look` · `tone` |
| 주인 미학표 · 악벽표 | `aes_name` · `vice_name` + `effect` 의 `트러블 …` 줄을 `aes_trouble` · `vice_trouble` 에 |
| 차 이름표 A ~ E | `car_name` (표마다 하나씩 이어 적음, 데이터 고르기에서만) |
| 그 밖 | 시트에 칸이 없음 → 일괄 편집기의 새 굴림표에서 |

여러 칸 표의 `effect` 는 `칸 이름 값 · 칸 이름 값` 꼴. D66 은 작은 눈을 앞에 둔 21줄(11 · 12 … 66).
