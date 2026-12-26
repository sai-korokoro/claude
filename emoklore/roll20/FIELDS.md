# 에모크로아 TRPG — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

## 캐릭터
| 속성 | 뜻 | 값 |
|---|---|---|
| `character_name` · `player_name` | 이름 · PL | 글 |
| `age` · `sex` · `job` · `memo` | 나이 · 성별 · 직업 · 메모 | 글 (직업 · 메모는 여러 줄) |
| `body` · `dex` · `spirit` · `sense` · `intel` · `charm` · `social` · `luck` | 신체 · 재주 · 정신 · 오감 · 지력 · 매력 · 사회 · 운세 | 숫자 |
| `hp` · `mp` | 지금 HP · MP (최대는 저절로) | 숫자 |
| `emo_outer` · `emo_inner` · `emo_root` | 공명 감정: 겉 · 속 · 근원 | 감정 이름 (`호기심` 꼴) 또는 빈칸 |

## ∞공명
| 속성 | 뜻 | 값 |
|---|---|---|
| `resonance` · `res_up` | ∞공명 레벨 · 영구 상승 | 숫자 |
| `res_power` · `res_rise` | 공명 판정의 강도 · 상승 | 숫자, 숫자 또는 `1D3` 꼴 |
| `res_match` | 매칭 | `0` 없음 · `1` 근원 속성 일치 · `2` 완전 일치 |

## 기능
| 속성 | 뜻 | 값 |
|---|---|---|
| `sk_<기능>` | 레벨. 기본 기능(＊)은 늘 1 이라 칸이 없다 | `0` ~ `3` |
| `ab_<기능>` | 판정에 쓰는 능력. 고를 수 있는 기능만: `mapping` · `intuition` · `appraise` · `danger` · `psychic` · `psychology` · `informed` · `industry` · `acrobat` · `shooting` · `secret` · `medicine` · `revive` · `art` · `pilot` · `conceal` | 능력치의 속성 이름 (`dex` 꼴) |
| `kind_<기능>` | 종류. `expert` · `industry` · `martial` · `shooting` · `secret` · `technique` · `art` · `pilot` | 글 |
| `mod_dice` · `mod_target` | 다음 판정의 주사위 ± · 판정치 ± (굴리면 지워짐) | 숫자 |

`<기능>` (＊ 기본 · ★ EX):
- 조사계: `investigate` 조사＊ · `search` 검색 · `insight` 통찰 · `mapping` 지리 · `intuition` 직감 · `appraise` 감정
- 지각계: `perceive` 지각＊ · `observe` 관찰안 · `listen` 청각 · `taste` 감선 · `danger` 위기 감지 · `psychic` 영감★
- 교섭계: `negotiate` 교섭＊ · `manners` 사교술 · `debate` 논쟁 · `allure` 매료 · `psychology` 심리
- 지식계: `knowledge` 지식＊ · `expert` 전문 지식 · `news` 뉴스＊ · `informed` 정보통 · `industry` 업계
- 운동계: `athletics` 운동＊ · `speed` 속도 · `strength` 힘 · `acrobat` 곡예 · `dive` 다이빙 · `brawl` 격투＊ · `martial` 무술 · `throwing` 투척＊ · `shooting` 사격★ · `secret` 오의★
- 생존계: `survival` 생존＊ · `endure` 내구 · `ego` 자아＊ · `grit` 끈기 · `firstaid` 응급처치＊ · `medicine` 의술 · `revive` 소생★
- 특수: `craft` 세공＊ · `technique` 기교 · `art` 예술 · `pilot` 조종 · `cipher` 암호 · `computer` 전뇌 · `conceal` 은폐 · `fortune` 행운＊ · `greatluck` 강운★

## 반복 줄
| 속성 | 뜻 | 값 |
|---|---|---|
| `repeating_extra_…_` `skill` · `kind` · `level` · `ability` | 그 밖의 기능: 기능 · 종류 · 레벨 · 능력 | `expert` · `industry` · `martial` · `shooting` · `secret` · `technique` · `art` · `pilot` 가운데 하나, 글, `0` ~ `3`, 능력치의 속성 이름 |
| `repeating_echo_…_` `name` · `emotion` · `used` | 잔향의 기록: 시나리오 이름 · 감정 · 소비 | 글, 글, `1` 체크 |

## 워커가 쓰는 칸 (넣지 않는다)
`hp_max` · `mp_max` · `tg_<기능>` · `ab_points` · `ab_over` · `sk_points` · `sk_over` · `emo_outer_kind` · `emo_inner_kind` · `emo_root_kind` · `repeating_extra` 의 `name` · `target` · `sheet_version`
