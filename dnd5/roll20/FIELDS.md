# 던전앤드래곤 5판 (Roll20 공식 시트 D&D 5E Classic) — 올인원이 채우는 칸

시트는 Roll20 것이라 이 저장소에 없다. 칸 이름은 `Roll20/roll20-character-sheets` 의 `DD5thEditionLegacy`(공식 시트를 떠 놓은 것)에서 확인했다. 알아보는 칸은 `npc_hpformula`, `npc` 칸이 켜져 있으면 NPC 시트.
새 시트(D&D Fifth Edition, 5E & 5.5E)는 맞추지 않는다.

## 올인원이 받는 목록 (홈페이지 데이터 주소, 올인원 1.168.0 부터)

값이 없는 칸은 빈 글자(`""`)로 온다 → 올인원은 시트의 그 칸을 비운다. 룰북 글은 이 저장소에 두지 않는다.

| 목록 | 넣는 칸 |
|---|---|
| `dnd5_spell` | `level` 로 묶음을 정한다: 소마법 → `repeating_spell-cantrip`, N레벨 → `repeating_spell-N`. `effect` 의 앞 세 줄을 나눠 `spellcastingtime` `spellrange` · `spellcomp_v` `_s` `_m` `_materials` `spellduration` `spellconcentration` · `spellclass` `spellritual`, `고레벨: …` → `spellathigherlevels`, 나머지 → `spelldescription`. `school` → `spellschool`(영어 값) |
| `dnd5_feature` | `repeating_traits`: `name` · `source`(`group` 으로: 종족 특성 · 클래스 요소와 섬뜩한 영창 · 재주 · 배경 요소) · `source_type`(`from`) · `description` |
| `dnd5_weapon` · `_armor` · `_item` · `_magic` · 표 `잡동사니` | `repeating_inventory` 한 목록으로: `itemname` · `itemweight`(수만) · `itemproperties` · `itemmodifiers` · `itemcontent`(설명 + 가격). 무기는 `hasattack` 을 켜서 시트가 공격 줄을 만들게 한다 |
| `dnd5_race` | `race` · `size` · `speed`(수만) + 언어 줄. 하플링은 `halflingluck_flag` |
| `dnd5_class` | `class`(영어 값) + 갑옷 · 무기 · 도구 숙련 줄 |
| `dnd5_background` | `background` + 기술(`…_prof`) + 도구 · 언어 숙련 줄 |
| `dnd5_trait` · `_ideal` · `_bond` · `_flaw` | `personality_traits`(이어서) · `ideals` · `bonds` · `flaws`. 시트에 적은 배경의 것만 |
| `dnd5_enemy` | 이름 칸(`character_name` · `npc_name`)에서 골라 NPC 시트로 통째 (GM). 아래 |
| `dnd5_ref` | `성향` → `alignment`, `표준 언어` · `특이한 언어` → `repeating_proficiencies`, `오대 조직` → `allies_and_organizations`. 주사위가 있는 표는 일괄 편집기의 새 굴림표에서 |

안 쓰는 목록(시트에 칸이 없음): `dnd5_state` · `dnd5_god`.

- 숙련 · 언어 줄 = `repeating_proficiencies` 의 `prof_type`(언어 · 무기 · 갑옷 · 기타 차례) · `name`. 같은 이름이 있으면 그대로, `선택 1` 처럼 골라야 하는 것은 넣지 않고 알림으로.
- `itemmodifiers` 는 시트가 읽는 영어: `Item Type: Melee Weapon, Damage: 1d4, Damage Type: 타격, Range: 5/10ft` · `Item Type: Medium Armor, AC: 12`. 교묘함은 `itemproperties` 에 `교묘함(finesse)`.

### 괴물 (`dnd5_enemy`)

| 데이터 | 칸 |
|---|---|
| `kind` · `speed` · `sense` · `lang` · `cr` · `xp` | `npc_type` · `npc_speed` · `npc_senses` · `npc_languages` · `npc_challenge` · `npc_xp` |
| `ac` `11 (밀짚)` · `hp` `9 (2d8)` | `npc_ac` + `npc_actype` · `hp_max` + `npc_hpformula` |
| `ability` `근력 12(+1) · …` | `strength_base` … `charisma_base` |
| `save` `내성 민첩 +1 · 기술 은신 -1` | `npc_dex_save_base` … · `npc_stealth_base` … (없는 것은 비움) |
| `resist` `취약 · 저항 · 피해 면역 · 상태 면역` | `npc_vulnerabilities` · `_resistances` · `_immunities` · `_condition_immunities` |
| `effect` 한 줄 `이름: 글` | `repeating_npctrait` `name` · `desc` |
| `act` 한 줄 `이름: 근접 +3, 간격 5ft, 4(1d6+1) 타격 + 2(1d4) 냉기. 글` | `repeating_npcaction` `name` · `attack_flag` · `attack_type` · `attack_tohit` · `attack_range` · `attack_target` · `attack_damage` `_damagetype` · `attack_damage2` `_damagetype2` · 나머지 `description` |
| `반응행동 — 이름: 글` · `전설적 행동(3회, …) — 이름: 글 / 이름: 글` · `본거지 행동 — 글` | `repeating_npcreaction` · `repeating_npcaction-l` + `npc_legendary_actions` · 특성 줄 |
