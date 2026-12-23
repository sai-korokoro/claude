// 다크 데이즈 드라이브 sheet worker — 자동 계산 (굴림은 아래 "굴림" 구역). 바탕: killdeath/roll20 · yankee/roll20 의 worker.js
'use strict';

// ── 특기: 열 A~F = 배경 · 일 · 수색 · 취미 · 분위기 · 전투법, 특기 칸 A2~F12, 목표치 A2_value~
const COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
const FIELD_NAMES = ['배경', '일', '수색', '취미', '분위기', '전투법'];
const SK = [
  ['저주', '절망', '고아', '사별', '일반인', '사냥감', '동경', '친구', '도전자', '혈연', '영원'],
  ['협박', '버리기', '납치', '훔치기', '해킹', '침입', '변장', '속이기', '숨기기', '엿보기', '캐내기'],
  ['화장실', '식사', '자연', '운동 시설', '거리', '우애회', '어둠', '사적', '문화 시설', '온천', '숙박'],
  ['술', '미식', '댄스', '스포츠', '건강', '패션', '연애', '페스티벌', '음악', '이야기', '학문'],
  ['칠칠맞음', '느긋함', '따뜻함', '밝음', '달콤함', '평범함', '세련됨', '중후함', '조용함', '성실함', '차가움'],
  ['인술', '고무술', '검술', '봉술', '권법', '싸움', '종합격투기', '레슬링', '군대격투술', '사격', '궁술']];
const GAPS = ['gap_a', 'gap_b', 'gap_c', 'gap_d', 'gap_e'];   // k 번째 공백 = k 번째 분야 오른쪽
const SKILL_IDS = COLS.flatMap(c => SK[0].map((_, r) => `${c}${r + 2}`));
const seq = n => Array.from({ length: n }, (_, i) => i + 1);

const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
const pos = id => ({ f: COLS.indexOf(id[0]), r: +id.slice(1) - 2 });
// 특기 표기 《특기/분야n》
const skTag = s => `《${SK[s.f][s.r]}/${FIELD_NAMES[s.f]}${s.r + 2}》`;

// ── 목표치 = 5 + 거리 (세로 한 칸 1, 옆 분야 2 · 칠한 공백을 건너면 1). 협력 · 차 같은 플러스 수정이 붙으므로 상한 없이 그대로 보인다
function dist(a, b, gap) {
  let d = Math.abs(a.r - b.r);
  for (let k = Math.min(a.f, b.f); k < Math.max(a.f, b.f); k++) d += gap[k];
  return d;
}
const TKEYS = [...SKILL_IDS, ...GAPS];
function targets(v) {
  const gap = GAPS.map(g => (on1(v[g]) ? 1 : 2));
  const src = SKILL_IDS.filter(id => on1(v[id])).map(pos);
  const out = {};
  SKILL_IDS.forEach(id => { const p = pos(id); out[id] = src.length ? 5 + Math.min(...src.map(s => dist(s, p, gap))) : null; });
  return out;
}
const calcTargets = () => getAttrs(TKEYS, v => {
  const T = targets(v);
  setAttrs(Object.fromEntries(SKILL_IDS.map(id => [`${id}_value`, T[id] == null ? '' : String(T[id])])), { silent: true });
});
on([...TKEYS.map(k => `change:${k.toLowerCase()}`), 'sheet:opened'].join(' '), calcTargets);

// ── 대미지: 같은 대미지를 두 번 받으면 무력화 (down = 1 이면 표시가 켜진다)
const DAMAGES = ['피로', '통증', '초조', '부진', '쇼크', '부상'];
const DKEYS = seq(6).flatMap(i => [`dmg${i}_1`, `dmg${i}_2`]);
const hits = (v, i) => (on1(v[`dmg${i}_1`]) ? 1 : 0) + (on1(v[`dmg${i}_2`]) ? 1 : 0);
const calcDown = () => getAttrs(DKEYS, v => setAttrs({ down: seq(6).some(i => hits(v, i) === 2) ? '1' : '0' }, { silent: true }));
on([...DKEYS.map(k => `change:${k}`), 'sheet:opened'].join(' '), calcDown);
on('sheet:opened', () => setAttrs({ sheet_version: 1 }, { silent: true }));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다. 공개: roll_display_to 가 "/w gm " 이면 GM 에게 귓속말

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const prefix = v => (String(v.roll_display_to || '').trim() ? '/w gm ' : '');
const TPL = '&{template:darkdays}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
const info = (v, { title, sub, warn, eff, kv = [] }) => post(`${prefix(v)}${TPL}${field('title', title)}${field('sub', sub)}${field('warn', warn)}`
  + kv.map(([k, x], i) => (x ? field(`k${i + 1}`, k) + field(`v${i + 1}`, x) : '')).join('') + field('eff', eff));

const sgn = n => (n > 0 ? `+${n}` : String(n));
const FAIL = ['아이템 1개를 잃음', '1대미지', '소지금 랭크 −1', '2대미지', '소지금 랭크 −2', '표적 레벨 +1'];
const GREAT = ['주인의 칭찬', '대미지 1 회복', '대미지 1 회복', '관계 체크 1개 지움', '대미지 2 회복', '소지금 랭크 +1'];
const RELATION = ['경멸', '반감', '혼란', '흥미', '공감', '동경'];

// 판정 (룰북 2·01~2·04): 눈 2 → 펌블, 12 → 스페셜, 아니면 눈 + 수정이 목표치 이상이면 성공
//   보통 판정: 실패해도 실패표를 쓰고 성공으로 처리 (펌블이면 두 번). S 판정: 실패는 실패 (펌블이면 실패표 한 번). 스페셜은 대성공표
//   공격 S 판정: 성공 = 적에게 1대미지, 실패 = 종자에게 1대미지, 스페셜 · 펌블은 +2
const JUDGE = { n: '보통 판정', s: 'S 판정', a: '공격 S 판정' };
const JNOTE = {
  n: field => field('afa', '실패표 사용 — 판정은 성공으로 처리') + field('afb', '실패표 2회 사용 — 판정은 성공으로 처리'),
  s: () => '',
  a: field => field('asp', '적에게 3대미지') + field('asu', '적에게 1대미지') + field('afa', '1대미지를 받음') + field('afb', '3대미지를 받음'),
};
on(SKILL_IDS.map(id => `clicked:r${id.toLowerCase()}`).join(' '), e => {
  const m = (e.triggerName || '').match(/clicked:r([a-f])(\d+)$/i);
  if (!m) return;
  const id = m[1].toUpperCase() + m[2];
  getAttrs([...TKEYS, 'judge', 'm_show', 'm_talk', 'mod', 'roll_display_to'], v => {
    const k = JUDGE[v.judge] ? v.judge : 'n', target = targets(v)[id];
    const list = [on1(v.m_show) && ['대미지 연출', 1], on1(v.m_talk) && ['주인 험담', 1], num(v.mod) && ['수정치', num(v.mod)]].filter(Boolean);
    const add = list.reduce((a, x) => a + x[1], 0);
    const sub = [JUDGE[k], target != null && `목표치 ${target}`, ...list.map(([n, x]) => `${n} ${sgn(x)}`)].filter(Boolean).join(' · ');
    post(`${prefix(v)}${TPL} {{ok=[[0]]}} {{total=[[0]]}} {{sux=[[0]]}} {{fbx=[[0]]}}${k === 'n' ? ' {{fax=[[0]]}}' : ''} {{d1=[[1d6]]}} {{d2=[[1d6]]}} {{su=[[1d6]]}} {{fb=[[1d6]]}}${k === 'n' ? ' {{fa=[[1d6]]}}' : ''}`
      + `${add ? field('add', sgn(add)) : ''}${field('title', `${skTag(pos(id))} 판정`)}${field('sub', sub)}${JNOTE[k](field)}`, R => {
      const n = R.d1.result + R.d2.result, tot = n + add;
      return { total: tot, ok: n === 2 ? 2 : n === 12 ? 1 : target == null ? 0 : tot >= target ? 3 : 4,
        sux: GREAT[R.su.result - 1], fbx: FAIL[R.fb.result - 1], ...(k === 'n' ? { fax: FAIL[R.fa.result - 1] } : {}) };
    });
  });
});

// 관계 — 협력: 체크하고 심도만큼 수정 (이미 체크돼 있으면 못 쓴다)
seq(5).forEach(i => {
  const [used, name, attr, depth] = ['used', 'name', 'attr', 'depth'].map(x => `rel${i}_${x}`);
  on(`clicked:co${i}`, () => getAttrs([used, name, attr, depth, 'roll_display_to'], v => {
    const nm = String(v[name] || '').trim(), n = num(v[depth]) || 0, title = `협력${nm ? ` — ${nm}` : ''}`;
    if (on1(v[used])) return info(v, { title, warn: '관계에 이미 체크 — 쓸 수 없음' });
    if (n <= 0) return info(v, { title, warn: '심도 0' });
    setAttrs({ [used]: '1' });
    info(v, { title, sub: v[attr], kv: [['판정', sgn(n)]] });
  }));
});

// 어빌리티 · 아이템 · 혈계: 채팅에 출력
seq(3).forEach(i => {
  on(`clicked:ao${i}`, () => getAttrs([`ab${i}_name`, `ab${i}_effect`, `ab${i}_used`, 'roll_display_to'], v => info(v, { title: `【${v[`ab${i}_name`] || '어빌리티'}】`, warn: on1(v[`ab${i}_used`]) ? '이미 사용함' : '', eff: v[`ab${i}_effect`] })));
  on(`clicked:io${i}`, () => getAttrs([`it${i}_name`, `it${i}_effect`, 'roll_display_to'], v => info(v, { title: v[`it${i}_name`] || '아이템', eff: v[`it${i}_effect`] })));
});
const BLOOD = [['매료', '캐릭터에 대한 판정 성공 / 한 명의 소지금 랭크 6', '미학 트러블'], ['괴력', '전투 승리', '악벽 트러블'], ['변신', '캐릭터 외에 대한 판정 성공 / 한 명의 대미지 전부 회복', '랜덤 트러블']];
BLOOD.forEach(([name, eff, cost], i) => on(`clicked:bo${i + 1}`, () => getAttrs([`blood${i + 1}`, 'roll_display_to'], v => info(v, { title: `혈계 【${name}】`, warn: on1(v[`blood${i + 1}`]) ? '이미 사용함' : '', kv: [['효과', eff], ['대가', cost]] }))));

// 미남의 법칙: 세션에 한 번, 판정에 예산만큼 수정
on('clicked:law', () => getAttrs(['law', 'law_used', 'roll_display_to'], v => {
  if (on1(v.law_used)) return info(v, { title: '미남의 법칙', warn: '이미 사용함' });
  setAttrs({ law_used: '1' });
  info(v, { title: '미남의 법칙', kv: [['판정', '+예산']], eff: v.law });
}));

// 차를 사용한다: 이동 중 = 출력, 임무 중 = 조작성만큼 수정하고 거주성 −1 (거주성 −2 이하면 못 쓴다)
[['carm', '이동 중', '출력', 'car_power'], ['cart', '임무 중', '조작성', 'car_handle']].forEach(([b, when, name, key]) => on(`clicked:${b}`, () => getAttrs([key, 'car_comfort', 'car_name', 'roll_display_to'], v => {
  const c = v.car_comfort == null || v.car_comfort === '' ? -1 : num(v.car_comfort), title = `차를 사용한다${v.car_name ? ` — ${v.car_name}` : ''}`;
  if (c <= -2) return info(v, { title, sub: when, warn: '거주성 −2 이하 — 쓸 수 없음' });
  setAttrs({ car_comfort: c - 1 });
  info(v, { title, sub: `${when} · ${name}`, kv: [['판정', sgn(num(v[key]) || 0)], ['거주성', `${c} → ${c - 1}`]] });
})));

// 임무: 시간 진행 (낮 → 밤 → 심야 → 다음 날 낮) · 표적 레벨 판정 (1D6 이 표적 레벨 이하면 트러블, 미션 수 + 3 이면 임무 실패)
const TIMES = ['낮', '밤', '심야'];
on('clicked:next', () => getAttrs(['time', 'days', 'roll_display_to'], v => {
  const t = num(v.time) || 1, d = num(v.days) || 1, nt = t >= 3 ? 1 : t + 1, nd = t >= 3 ? d + 1 : d;
  setAttrs({ time: String(nt), days: nd });
  info(v, { title: `${nd}일째 ${TIMES[nt - 1]}` });
}));
on('clicked:aim', () => getAttrs(['level', 'state', 'ms1_name', 'ms2_name', 'ms3_name', 'roll_display_to'], v => {
  const lv = num(v.level) || 0, n = seq(3).filter(i => String(v[`ms${i}_name`] || '').trim()).length;
  post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}}${field('title', '표적 레벨 판정')}${field('sub', `표적 레벨 ${lv}`)}${n && lv >= n + 3 ? field('warn', `미션 ${n}개 + 3 — 임무 실패`) : ''}`,
    R => ({ tres: R.te1.result <= lv ? `${v.state === 'duty' ? '임무' : '이동'} 트러블 발생` : '트러블 없음' }));
}));

// 표 · 주사위
const simple = (btn, cb, keys = []) => on(`clicked:${btn}`, () => getAttrs(['roll_display_to', ...keys], cb));
const table = (btn, title, list) => simple(btn, v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}}${field('title', title)}`, R => ({ tres: list[R.te1.result - 1] })));
table('rfd', '분야', FIELD_NAMES);
table('tfa', '실패표', FAIL);
table('tsu', '대성공표', GREAT);
table('rat', '관계 속성', RELATION);
simple('dmg', v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}}${field('title', '대미지')}`, R => {
  const i = R.te1.result, h = hits(v, i);
  return { tres: `${DAMAGES[i - 1]}${h === 1 ? ' — 두 번째, 무력화' : h ? ' — 이미 무력화' : ''}` };
}), DKEYS);
simple('rsk', v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}} {{te2=[[1d6]]}} {{te3=[[1d6]]}}${field('title', '랜덤 특기')}`,
  R => ({ tres: skTag({ f: R.te1.result - 1, r: R.te2.result + R.te3.result - 2 }) })));
simple('nd1', v => post(`${prefix(v)}${TPL} {{total=[[0]]}} {{n1=[[1d6]]}}${field('title', '1D6')}`, R => ({ total: R.n1.result })));
simple('nd2', v => post(`${prefix(v)}${TPL} {{total=[[0]]}} {{n1=[[1d6]]}} {{n2=[[1d6]]}}${field('title', '2D6')}`, R => ({ total: R.n1.result + R.n2.result })));
simple('nd66', v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}} {{te2=[[1d6]]}}${field('title', 'D66')}`,
  R => ({ tres: String(Math.min(R.te1.result, R.te2.result) * 10 + Math.max(R.te1.result, R.te2.result)) })));

// GM 귓속말은 시트의 롤 단추(value 가 /w gm 으로 시작)로 보낸다 — 워커를 거치지 않는 Roll20 기본 방식
