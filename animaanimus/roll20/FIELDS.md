# 아니마 아니무스 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다.

| 속성 | 뜻 | 값 |
|---|---|---|
| `character_name` · `player_name` · `level` | 캐릭터 이름 · 플레이어 이름 · 캐릭터 레벨 | 글, 글, 숫자 |
| `exp_used` · `exp_total` | 사용 경험점 · 누계 경험점 | 숫자 |
| `str` · `agi` · `int` · `sen` · `wil` · `cha` | 근력 · 민첩 · 지능 · 감각 · 의지 · 매력 | 숫자 |
| `sk_brawl` · `sk_athletics` · `sk_chase` · `sk_coerce` · `sk_pilot` | 기개: 격투 · 운동 · 추적/도주 · 위압 · 조종 | `7` 능숙 · `3` 보통 (처음 값) · `1` 서툶 |
| `sk_computer` · `sk_medicine` · `sk_stealth` · `sk_perceive` · `sk_culture` | 이지: 컴퓨터 · 의학 · 은밀 · 지각 · 교양 | 〃 |
| `sk_negotiate` · `sk_procure` · `sk_crime` · `sk_ego` · `sk_art` | 욕망: 교섭 · 조달 · 범죄 · 자아 · 예술 | 〃 |
| `mod_dice` · `mod_target` | 다음 판정의 주사위 ± · 성공치 ± (굴리면 지워짐) | 숫자 |
| `omen` · `loss_on` · `loss` | 죽음의 예감 · 상실 · 상실한 것 | `1` 체크, `1` 체크, 글 |
| `works` · `origin` · `tragedy` · `wish` | 워크스 · 출신 · 비극 · 소망 | 글 |
| `ring` · `ring_hand` · `ring_finger` | 반지의 보석 · 형태 (여러 줄), [ ] 손 [ ] 손가락 | 글 |
| `look` · `look_etc` · `age` · `sex` · `height` · `weight` | 특징적인 외견 · 그 밖의 외견 (여러 줄) · 나이 · 성별 · 키 · 몸무게 | 글 |
| `repeating_memoria_…_` `name` · `target` · `pos` · `neg` · `emo` · `used` | 메모리아: 이름 · 대상 · 감정(긍정) · 감정(부정) · 표출 감정 · 사용 | 글 넷, `p` 긍정 · `n` 부정 · 빈칸, `1` 체크 |
| `partner_target` · `partner_pos` · `partner_neg` · `partner_emo` · `partner_used` | 메모리아의 파트너 줄 (고정) | 〃 |
| `initiative` | 주도권 | `1` 주 · `2` 종 · 빈칸 |
| `relation` · `conflict` · `relation_etc` | 릴레이션: 관계 · 갈등 · 기타 | 글 (여러 줄) |
| `fuse_name` · `fuse_timing` · `fuse_target` · `fuse_cost` · `fuse_effect` · `fuse_page` · `fuse_used` | 합체 이능력: 이름 · 타이밍 · 대상 · 대가 · 효과 · 쪽 · 사용 | 글 여섯, `1` 체크 |
| `repeating_powers_…_` `name` · `timing` · `target` · `cost` · `effect` · `page` | 이능력: 이름 · 타이밍 · 대상 · 대가 · 효과 · 쪽 | 글 |
| `weapon_name` · `weapon_target` · `weapon_atk` · `weapon_pow` · `weapon_def` · `weapon_effect` · `weapon_page` | 소울 웨폰: 이름 · 대상 · 공격치 · 위력치 · 방어치 · 효과 · 쪽 | 글 · 숫자 셋 · 글 |
| `atk_total` · `pow_total` · `def_total` · `cost_total` | 공격치 · 위력치 · 방어치 · 대가 합계 | 숫자 |
| `hp` · `soul` | 내구력 · 혼 | 숫자 |
| `bs_exhaust` · `bs_bind` · `bs_collapse` | 배드 스테이터스: 소모 · 주박 · 붕괴 | 숫자 |
| `memo` | 메모 | 글 (여러 줄) |
| `sp_grit` · `sp_reason` · `sp_desire` · `hp_max` · `soul_max` · `sheet_version` | 워커가 쓰는 칸 (혼백치 셋 · 내구력 최대 · 혼 최대 30) | 넣지 않는다 |

`cost` · `fuse_cost` 가 `2` 나 `각 2` 꼴이면 이능력을 쓸 때 내 혼에서 뺀다. `편 4` 는 빼지 않는다 (누가 낼지 둘이 정한다).
