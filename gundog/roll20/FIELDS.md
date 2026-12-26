# 건독 리바이스드 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

## Character Sheet
| 속성 | 뜻 | 값 |
|---|---|---|
| `character_name` · `player_name` | NAME(차량 시트의 PC이름과 같은 칸) · NAME PLAYER | 글 |
| `nationality` · `occupation` · `sex` · `age` · `blood` · `height` · `weight` · `hair` · `eyes` · `skin` | NATIONALITY · OCCUPATION · SEX · AGE · BLOOD TYPE · HEIGHT · WEIGHT · COLOR HAIR · EYES · SKIN | 글 |
| `lang1` ~ `lang6` | LANGUAGE (영어 말고) | 글 |
| `pow` · `dex` · `agi` · `int` · `sen` · `cha` · `con` · `app` | 근력 · 재주 · 민첩 · 지력 · 감각 · 매력 · 체격 · 외견 (기본) | 숫자 |
| `pow_now` · `dex_now` · `agi_now` · `int_now` · `sen_now` · `cha_now` · `app_now` | 현재 (체격은 없다). 적으면 기본 대신 이것으로 센다 | 숫자 |
| `class_main` · `class_sub` | 메인 · 서브 클래스 | 글 |
| `career1` ~ `career5`, `career1_a` · `career1_b` … | 경력 Ⅰ ~ Ⅴ, 그 스킬 둘 | 글 |
| `bs1` · `bs2` · `bs3` | BS 스킬 | 글 |
| `art1_name` · `art1_effect` · `art1_used` … `art8_…` | 클래스 아츠: 이름 · 효과 · 사용함 | 글, 글 (여러 줄), `1` 체크 |
| `<계>_main` · `<계>_sub` | 메인 · 서브 클래스 수정. 계 = `shoot` 사격 · `melee` 격투 · `motion` 운동 · `percept` 지각 · `negot` 교섭 · `culture` 교양 · `tech` 기술 | 숫자 |
| `sk_<스킬>` · `sk_<스킬>_note` | 스킬 LV · 비고 (`-10` · `+10` 은 판정에 더해진다) | 숫자, 글 |
| `hp` · `damage_log` · `penalty_log` | 내구력 · 대미지 기록란 · 페널티 기록란 | 숫자, 글, 글 |
| `rp_max` · `rp` · `exp_total` · `exp_left` | 리워드 포인트 상한치 · 현재치, 경험점 누계 · 미사용 | 숫자 |
| `rp1_effect` · `rp2_effect` · `rp3_effect` | 리워드 포인트 1 · 2 · 3포인트의 효과 | 글 (여러 줄) |
| `mod_rate` · `mod_dmg` · `mod_mode` | 다음 판정의 성공률 ±, 다음 대미지의 ±D6, `1` DR · `2` 달성치 판정 (굴리면 지워짐) | 숫자 |

`<스킬>`: `handgun` 핸드건 · `rifle` 라이플 · `smg` SMG · `heavy` 중화기 · `snipe` 저격 / `brawl` 격투 · `armed` 무기전투 · `throw` 투척 · `tough` 강인함 / `athletics` 운동 · `urban` 시가지행동 · `field` 국지행동 / `aware` 상황파악 · `sense` 감지 · `mental` 정신력 / `bargain` 교섭술 · `psych` 심리학 · `procure` 조달 / `tactics` 전술 · `info` 정보처리 · `survival` 서바이벌 · `knowledge` 지식 · `language` 언어 · `art` 예술 / `sleight` 손감각 · `mechanic` 메카닉 · `explosive` 폭발물 · `medical` 의료 · `comm` 통신 · `drive` 조종

## Item Sheet · Vehicle Sheet
| 속성 | 뜻 | 값 |
|---|---|---|
| `repeating_weapons_…_` `name` · `desc` · `skill` · `mode` · `rel` · `range` · `ammo` · `ammo_max` · `str` · `cp` · `noise` | 무장: 이름 · 설명 · 사용 스킬 · 사격 모드 · 신뢰성 · 사정거리 · 남은 탄 · 장탄수 · 필요근력 · 휴대치 · 소음레벨 | 글. `skill` 은 핸드건 · 라이플 · SMG · 중화기 · 저격 · 격투 · 무기전투 · 투척 · 폭발물 가운데 하나, `rel` 은 `99[98]` 꼴 |
| 〃 `m0` ~ `m3` · `pen` · `nd` · `pd` | 지근 · 근 · 중 · 장거리 수정, 관통력, 비관통D, 관통D | `-20` · `±0(+20)` · `×`, `+5`, `2D6+2` |
| `vw1_…` · `vw2_…` | 차량의 무장 둘 (칸은 위와 같다) | 〃 |
| `armor1_…` · `armor2_…` `name` · `desc` · `armor` · `guard` · `part` · `str` | 방어구: 이름 · 설명 · 장갑치 · 방어치 · 장비부위 · 필요근력 | 글 · 숫자 |
| `i1_name` · `i1_w` · `i1_s` · `i1_loc` … `i26_…` | 아이템 A ~ Z: 이름 · 무게 · 크기 · 보관장소 (`백팩` 이라 적으면 백팩 표에 들어간다) | 글, 숫자, 숫자, 글 |
| `j1_name` · `j1_w` · `j1_s` … `j26_…` | 차량 아이템 A ~ Z | 〃 |
| `backpack` · `v_backpack` | 백팩 사이즈 | `소` · `중` · `대` · 빈칸 |
| `life_rank` · `life_cost` · `life_memo`, `upkeep1_name` · `upkeep1_cost` · `upkeep1_memo` … `upkeep16_…` | 생활 랭크, 유지 아이템: 이름 · 유지 코스트 · 메모 | 글 · 숫자 · 글 |
| `money` · `deposit` · `memo` | 소지금 · 저금 · 메모 | 글 |
| `v_name` · `v_size` · `v_size_mod` · `v_category` · `v_crew` · `v_load` | 차량 이름 · 사이즈 · 사이즈 수정 · 카테고리 · 정원 · 적재량 (`1V` · `5×10` 이면 CP 틀이 그려진다) | 글 |
| `v_hp` · `v_hp_max` · `v_armor` · `v_guard` · `v_handling` · `v_limit` · `v_speed` | 내구력 · 최대 · 장갑치 · 방어치 · 조작성 · 제한 스피드 · 일반 스피드 | 숫자 |
| `v_price` · `v_price_memo`, `convert1_name` · `convert1_cost` · `convert1_memo` … `convert9_…`, `v_memo` | 차량 가격 · 그 메모, 개조: 개조명 · 유지 코스트 · 메모, 메모 | 숫자, 글 |

## NPC
| 속성 | 뜻 | 값 |
|---|---|---|
| `n_name` · `n_level` · `n_desc` · `n_memo` | 이름 · NPC 레벨 · 설명 · 메모 | 글, 숫자, 글, 글 |
| `n_hp` · `n_hp_max` · `n_damage` · `n_penalty` | 내구력 · 최대 · 대미지 · 페널티 | 숫자, 숫자, 글, 글 |
| `n_pow` … `n_app` | 능력치 여덟 (위와 같은 이름) | 숫자 |
| `n_shoot` … `n_tech` | 기본% 일곱 | 숫자 |
| `n_shoot1_s` · `n_shoot1_lv` … `n_tech3_…` | 개별 스킬: 계마다 셋, 스킬 이름 · LV | 글 (한글 이름), 숫자 |
| `n_qtactics` · `n_qaware` · `n_qtough` · `n_qmental` · `n_armor` · `n_guard` | 전술 · 상황 파악 · 강인함 · 정신력(%) · 장갑치 · 방어치 | 숫자 |
| `n_move_slow` · `n_move` · `n_move_full` · `n_wear` | 신중 · 일반 · 전력 이동, 방어구 | 숫자, 글 |
| `nw1_…` ~ `nw3_…` `name` · `mode` · `range` · `rel` · `m0` ~ `m3` · `pen` · `nd` · `pd` · `ammo` · `memo` | 무기: 이름 · 사격 모드 · 사정거리 · 신뢰성 · 거리별 명중률(%) · 관통 · 비관통D · 관통D · 장탄수×예비 탄창 · 메모 | 글 |

## 워커가 쓰는 칸 (넣지 않는다)
`<계>_base` · `<계>_rate` · `rt_<스킬>` · `move` · `move_slow` · `move_full` · `hp_max` · 무장의 `r0`~`r3` · `q0`~`q3` · `pent` · `cp_mod` · `cp_text` · `upkeep_total` · `v_cost` · `convert_total` · `n_<계>1_r` … · `i1_at` … `j26_at` · `i_pick` · `i_fm` · `i_fb` · `j_pick` · `j_fm` · `j_fb` · `sheet_version`

아이템은 이름 · 무게 · 크기만 넣고, CP 관리표에 놓는 것은 시트에서 글자(A ~ Z)를 눌러서 한다.
