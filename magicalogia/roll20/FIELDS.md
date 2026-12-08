# 마기카로기아 (Korean) — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. 기존 `Magica_Logia` 시트와 구조가 달라 새로 정한 이름이다 (PLAN D5).
「워커」 = 시트 워커가 계산해 쓰는 칸 (사람이 적지 않음).

## 기본 · 시트 종류

| 속성 | 뜻 | 값 |
|---|---|---|
| `sheet_type` | 시트 종류 | `pc` 일반 · `book` 서적경 · `apprentice` 예행자 · `enemy` 에너미 |
| `character_name` · `magic_name` | 임시 이름 · 마법명 | 글 |
| `social` · `daily` | 사회적 신분 (예행자는 일상) | 글 |
| `daily_skill` · `daily_target` | 예행자 일상 특기 · 목표치 | 글 · 숫자 (처음 7) |
| `true_form` · `true_eff` | 진정한 모습 · 효과 | 글 |
| `true_1` … `true_3` | 해방 체크 (보이는 칸 수 = 워커 `true_slots`) | `1` / 빈칸 |
| `gender` · `age` · `career` · `org` | 성별 · 연령 · 경력 · 기관 | 글 |
| `school` · `creed` · `notes` | 서적경: 학파 · 신조 · 특기 사항 | 글 |
| `duty` · `unhappy` · `memo` | 의무 (예행자는 불행 · 에너미는 메모) | 글 |
| `rank` · `fall` | 계제 (예행자는 타락치) | 숫자 |
| `atk` · `def` · `src` | 공격력 · 방어력 · 근원력 (순수) | 숫자 |
| `atk_bonus` · `atk_final` … | 보정 · 최종치 (워커) | `+1` 꼴 · 숫자 |
| `wl_battle` · `wl_ill` · `wl_unstable` | 세계 법칙: 전투 활성 · 흉운 공간 · 불안정 | `1` / 빈칸 |
| `cond_drain` · `cond_weak` · `cond_sick` · `cond_cut` · `cond_dead` · `cond_vanish` | 상태이상: 타짐 · 허약 · 병마 · 차단 · 사망 · 소멸 | `1` / `0` |
| `seal_n` · `misfortune_n` | 봉인 · 불운 수 | 숫자 |

## 마력 · 특기 리스트

| 속성 | 뜻 | 값 |
|---|---|---|
| `mp` · `mp_max` · `mp_tmp` | 마력 현재 · 최대 · 일시적 마력 | 숫자 |
| `merit` · `kaika` | 공적점 · 마화 | 숫자 |
| `player` | PL (플레이어 이름 — 마력 띠 아래) | 글 |
| `own_dom` | 자기 영역 (머리줄 마름모) | `1` 별 … `6` 어둠 / 빈칸 |
| `sk_star2_got` … `sk_dark12_got` | 특기 습득 (영역 `star` `beast` `force` `song` `dream` `dark` × 줄 2~12) | `1` / `0` |
| `sk_…_mis` | 불운 칸 | `1` / `0` |
| `sk_…_t` · `sk_…_f` | 목표치 · 표시 깃발 (워커 — `j` 원형 특기 · `s` 소양 특기 · `m` 장서 수정) | 숫자 · 글 |
| `gap_0` … `gap_5` | 갭 (워커 — 자기 영역 양옆) | `1` / `0` |
| `join_on` | 별·어둠 잇기 (각성 · 천은) | `1` / 빈칸 |
| `soul` · `soul_cost` | 혼의 특기 · 차감 마력 | 글 · 숫자 (처음 1) |
| `fumble_at` · `special_at` | 펌블치 · 스페셜치 | 숫자 (처음 2 · 12) |
| `rnd_dom` · `nd_n` · `rec_pick` | 랜덤 특기 영역 · nD6 개수 · 회복할 상태이상 | 고르기 |

## 관계 (10줄 고정, 예행자는 6줄)

| 속성 | 뜻 | 값 |
|---|---|---|
| `anc1_use` … `anc10_use` | 운명의 힘 사용 | `1` / 빈칸 |
| `anc1_name` · `_fate` · `_att` · `_set` · `_want` | 앵커 이름 · 운명 · 속성 · 설정 · 욕구(유물) | 글 |
| `anc1_k` | 줄 갈래 (워커 — `scar` 상흔 · `relic` 유물 · `item` 아이템) | 글 |

## 반복 줄

| 섹션 | 칸 |
|---|---|
| `repeating_spells` 장서 · 에너미 마법 | `name` · `type`(`summon` `spell` `equip`) · `skill` 지정특기 · `cost` · `target` · `charge`(0~7) · `seal` · `eff` 효과 · `jg` 주구 · `jgd` 영창함 · `img` 그림 주소 · `dan` 단장 번호 |
| `repeating_yspells` 예행자 장서 | `name` · `type` · `skill` · `cost` · `target` · `seal` · `eff` · `jg` · `jgd` · `img` · `auto`(이름이 앵커를 따라감) |
| `repeating_traits` 예행자 소양 | `att` 속성 · `set` 설정 · `str` 설정 강도 · `skill` 특기 · `help` 조력 · `eff` 효과 · `off` 사용 불능 |
| `repeating_leaders` 단장 | `name` · `mp` · `seal` · `host` 빙의 대상 |
| `repeating_archetypes` 원형 | `st`(`0` 미소환 `1` 소환중 `2` 파괴됨 `3` 소멸함) · `perm` 상시 · `name` · `skill` · `lv` · `blk` 블록 · `dmg` · `add` · `bst` · `cast` · `ward` · `mana` · `plus` · `minus` · `sg` · `memo` |
| `repeating_npcs` NPC | `name` · `set` · `dan` · `st` · `p1a` `p1v` … `p4a` `p4v` (PC 별 속성 · 운명) |
| `repeating_handouts` 핸드아웃 | `kind`(`b` 양면 · `f` 앞면 · `k` 뒷면) · `title` · `outline` 개요 · `secret` 비밀 |

## 배경 · 시나리오

| 속성 | 뜻 |
|---|---|
| `bg_name` · `bg_soul` · `bg_true` · `bg_lord` | 이름 · 혼의 특기 · 진정한 모습 · 주권에 대해 |
| `img_true` · `img_lord` | 진정한 모습 · 주권 그림 주소 (채팅 카드에 나옴) |
| `bg_social` · `bg_look` · `bg_life` · `bg_etc` | 사회적 신분 · 외견 · 생활 · 기타 |
| `bg_era` · `bg_age` · `bg_born` · `bg_event` · `bg_rel` | 태어난 시대 · 마법사가 된 나이 · 선천적 · 사건 · 관계자/물건 |
| `scn_name` · `scn_limit` · `scn_intro` · `scn_master` · `npc_pc1` … `npc_pc4` | 에너미 시나리오 칸 · NPC 표의 PC 이름 |
| `jk_sp` · `opt_easy` · `opt_inf` | 원형 저항할 주문의 지정특기 · 간이 장비 규칙 · 무한의 마소 |
