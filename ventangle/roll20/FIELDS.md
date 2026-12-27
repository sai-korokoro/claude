# 벤탱글 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에 같은 룰 시트가 없어 새로 정한 이름이다. 목록의 원본은 `src/build.py`.

| 속성 | 뜻 | 값 |
|---|---|---|
| `character_name` · `player_name` · `kind` · `level` | 헌터 네임 · 플레이어 · 속성 · Lv | 글 (레벨은 숫자) |
| `real_name` · `age` · `sex` · `created` | 본명 · 나이 · 성별 · 작성일 | 글 |
| `origin` · `origin_story` · `adept1` · `adept1_story` · `adept2` · `adept2_story` | 오리진 · 사정 · 아뎁트 · 경력 (둘) | 글 |
| `spirit` · `spirit_nature` · `power_line1` · `power_line2` · `home` · `outfit` · `body` | 요정 / 신 · 성질 · 파워 계통 1 · 2 · 주거 · 의상 · 보디 어레인지 | 글 |
| `karma` · `karma_base` · `pride` · `pride_base` | 카르마 · 프라이드의 현재 · 기본 | 숫자 |
| `barrier` · `advantage` · `reload` | 배리어 · 어드밴티지 · 리로드 | 숫자 |
| `karma_` + `info` 정보 · `talk` 교섭 · `sense` 감지 · `stealth` 은밀 · `move` 운동 · `luck` 행운 | 카르마 판정의 수정 | 숫자 |
| `next_advantage` · `next_mod` · `next_target` · `next_ambush` · `next_foe_fumble` | 다음 판정: 어드밴티지 · 수정 · 상대 판정치 · 기습 · 상대 펌블 (굴리면 지워짐) | 숫자 · `1` 체크 |
| `bs` · `special_mod` | BS 강도 합계 · 스페셜치 수정 | 숫자 |
| `weapon1_` ~ `weapon4_` + `name` · `range` · `damage_type` · `damage` · `upkeep` · `ref` · `note` · `mod` · `special` | 무기: 이름 · 사거리 · 대미지 속성 · 대미지 · 유지비 · 쪽 · 비고 · 판정 수정 · 스페셜치 수정 | 글 · 숫자 |
| `more_weapons` | 무기 3 · 4 펼치기 | `1` 이면 펼침 |
| `repeating_custom1` ~ `repeating_custom4` | 무기마다의 커스터마이즈: `name` · `effect` · `price` · `upkeep` · `ref` | 글 · 숫자 |
| `repeating_power` | 파워: `name` · `kind`(기프트 · 스펠 · 리추얼) · `ref` · `effect` | 글 |
| `repeating_wear` | 웨어: `name` · `price` · `upkeep` · `ref` · `effect` | 글 · 숫자 |
| `repeating_contact` | 인맥: `name` · `kind` 타입 · `relation` 관계 · `effect` | 글 |
| `repeating_item` | 아이템: `name` · `count` · `ref` · `effect` | 글 · 숫자 |
| `money` · `debt` | 소지금 · 빚 | 숫자 |

저절로 나오는 값: `pride_max` · `fumble` · `special` · `interest` 이자 · `keep_level` · `keep_weapon` · `keep_gear` · `keep_total` 유지비. `last_roll` 은 리로드가 쓰는 앞 판정.
커스터마이즈와 웨어의 `upkeep` 은 `price` 의 10분의 1 로 채워지고, 손으로 고치면 그대로 둔다.
