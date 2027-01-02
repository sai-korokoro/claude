# 쿠라야미쿠라인 — 칸 이름

홈페이지 짝표 · 올인원 자동완성이 쓰는 속성 목록. Roll20 에서 같은 룰 시트를 찾지 못해 새로 정한 이름이다.
시트 종류(`sheet_type`)가 셋이고, 이름이 같은 칸은 종류가 달라도 같은 값을 쓴다.

| 속성 | 뜻 | 값 |
|---|---|---|
| `sheet_type` | 시트 종류 | `pc` 캐릭터 · `ruin` 파멸자 · `odd` 괴이 |
| `author` · `character_name` · `sex` · `age` | 작성자 · 이름 · 성별 · 나이 | 글 |
| `job` · `experience` · `darkness` | 인생 경력: 직업 · 체험 · 마음의 어둠 | 글 |
| `brain` · `mind` · `body` | 두뇌 · 정신 · 육체 | 숫자 |
| `brain_bad` · `mind_bad` · `body_bad` | 실조 | `1` 이면 실조 |
| `tie1_` ~ `tie5_` + `name` · `feel` · `help` | 인연: 대상 · 감정 · 원호 | 글 · 글 · `1` 이면 씀 |
| `interlude1` · `interlude2` | 막간 작성(캐릭터) · 막간 개입(파멸자) | `1` 이면 씀 |
| `erosion` · `erosion_base` · `sanity` · `keep` | 침식(0~20) · 침식의 초기치 · 이성(0~10) · 다이스 킵 | 숫자 |
| `mad` | 발광 | `1` 이면 발광, 아니면 평정 |
| `medicine` · `charm` · `weapon` | 약 · 부적 · 무기의 개수 | 숫자 |
| `setting` | 설정(소지품) | 글 |
| `madness` | 광기: 형질 | 글 |
| `kurayami_name` · `kurayami` · `tokoyami_name` · `tokoyami` · `taboo` | 쿠라야미의 이름 · 효과, 토코야미의 이름 · 효과, 금기 | 글 |
| `exist_base` · `exist` | 존재점의 초기치 · 현재치 (파멸자 · 괴이) | 숫자 |
| `odd_name` | 괴이 이름 (파멸자 · 괴이) | 글 |
| `sync_level` | 동조 레벨 (파멸자) | 숫자 |
| `trait` · `culprit` · `odd_level` · `basic_attack` | 속성 · 파멸자/원흉 · 괴이 레벨 · 기본 공격 (괴이) | 글 · 글 · 숫자 · 글 |
| `taint1_` ~ `taint5_` + `name` · `timing` · `target` · `dodge` · `ban` · `effect` | 부정: 명칭 · 타이밍 · 대상 · 회피 · 금칙 · 효과. 파멸자는 1 · 2 만 쓴다 | 글 |
| `taint1_stack` · `taint2_stack` | 효과의 중복 (파멸자) | 글 |
| `arch1` ~ `arch5` | 부정마다의 원형 (괴이) | 글 |

`madness_open` 은 광기 칸을 펼친 표시이고 시트를 열 때마다 지워진다.
