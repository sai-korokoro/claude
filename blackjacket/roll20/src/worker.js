// 블랙자켓 RPG 시트 워커 — 성공률 계산 · 1D100 판정 · 파워 출력
const ABIL = { body: ['melee', 'shoot', 'motion', 'survive', 'pilot'], mind: ['psychic', 'mental', 'will', 'sense', 'memory'], env: ['tactics', 'stealth', 'talk', 'science', 'money'] };
const SK = { melee: '백병', shoot: '사격', motion: '운동', survive: '생존', pilot: '조종', psychic: '영능', mental: '심리', will: '의지', sense: '지각', memory: '추억', tactics: '작전', stealth: '은밀', talk: '교섭', science: '과학', money: '경제' };
const KEYS = Object.keys(SK), ABS = Object.keys(ABIL), RATES = KEYS.map(k => `rt_${k}`);
const num = x => { const s = String(x == null ? '' : x).trim(); return /^[+-]?\d+$/.test(s) ? parseInt(s, 10) : null; };

// ── 성공률 = 능력치 + 기능 레벨. 바뀐 칸만 쓴다
const SRC = [...ABS, ...KEYS.map(k => `lv_${k}`)];
const rates = () => getAttrs([...SRC, ...RATES], v => {
  const out = {};
  for (const a of ABS) for (const k of ABIL[a]) {
    const b = num(v[a]), l = num(v[`lv_${k}`]), r = b === null && l === null ? '' : String((b || 0) + (l || 0));
    if (String(v[`rt_${k}`] == null ? '' : v[`rt_${k}`]) !== r) out[`rt_${k}`] = r;
  }
  if (Object.keys(out).length) setAttrs(out, { silent: true });
});
on(SRC.map(k => `change:${k}`).join(' '), rates);

// ── 새 시트: 빈 파워 줄 여섯(한 번만)
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  if ((num(v.sheet_version) || 0) >= 1) return rates();
  getSectionIDs('power', ids => {
    const out = { sheet_version: 1 };
    if (!ids.length) for (let i = 0; i < 6; i++) out[`repeating_power_${generateRowID()}_name`] = '';
    setAttrs(out, { silent: true }, rates);
  });
}));

// ════════ 굴림 — startRoll → finishRoll. computed 칸(ok)은 매크로 맨 앞에 둔다 ════════
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const CTX = ['roll_display_to', 'character_name', 'mod'];
const head = v => `${String(v.roll_display_to || '').trim() ? '/w gm ' : ''}&{template:blackjacket}`;
const sgn = n => (n > 0 ? `+${n}` : String(n));

// 1D100: 100 은 늘 미저리. 성공률 0 이하는 자동 실패. 눈 ≤ 성공률이면 성공 — 조로눈이면 크리티컬(실패면 펌블), 성공률이 100 을 넘으면 (성공률 − 100) 이하도 크리티컬
const judge = (r, t) => {
  if (r === 100) return 5;
  const same = r % 11 === 0, win = t > 0 && r <= t;
  if (!win) return same ? 4 : 2;
  return same || r <= t - 100 ? 3 : 1;
};
const post = (v, { title, rate, text, tail = '' }) => startRoll(
  `${head(v)}${rate == null ? '' : ' {{ok=[[0]]}}'}${field('title', title)}${field('who', v.character_name)}${rate == null ? '' : ` {{rl=[[1d100]]}}${field('rt', text)}`}${tail}`,
  r => finishRoll(r.rollId, rate == null ? {} : { ok: judge(r.results.rl.result, rate) }));

KEYS.forEach(k => on(`clicked:s${k}`, () => getAttrs([...CTX, `rt_${k}`], v => {
  const m = num(v.mod) || 0, t = (num(v[`rt_${k}`]) || 0) + m;
  post(v, { title: `〈${SK[k]}〉 판정`, rate: t, text: `성공률 ${t}%${m ? ` (수정 ${sgn(m)}%)` : ''}` });
})));

// 파워의 판정 칸: '백병+30%' · '백병 or 사격'(높은 쪽) · '작전 80%'(부호가 없으면 성공률 그대로) · '-'(판정 없음)
function parse(s, v) {
  const hit = KEYS.filter(k => String(s).includes(SK[k]));
  const all = /임의/.test(s) ? KEYS : hit;
  if (!all.length) return null;
  const k = all.reduce((a, b) => ((num(v[`rt_${b}`]) || 0) > (num(v[`rt_${a}`]) || 0) ? b : a));
  const m = /([+＋\-−－])?\s*(\d+)\s*[%％]/.exec(s), n = m ? parseInt(m[2], 10) : 0;
  return { k, rate: m && !m[1] ? n : (num(v[`rt_${k}`]) || 0) + (m && !/[+＋]/.test(m[1]) ? -n : n) };
}
const PF = ['name', 'type', 'judge', 'timing', 'range', 'target', 'cost', 'effect', 'ref'];
const onPower = (act, roll) => on(`clicked:repeating_power:${act}`, e => {
  const at = /repeating_power_([^_\s]+)_/i.exec(`${e.sourceAttribute || ''} ${e.triggerName || ''}`);
  if (!at) return;
  const row = `repeating_power_${at[1]}_`;
  getAttrs([...PF.map(f => row + f), ...CTX, ...RATES], v => {
    const p = f => String(v[row + f] || '').trim();
    const j = roll ? parse(p('judge'), v) : null, m = num(v.mod) || 0, t = j ? j.rate + m : null;
    const dice = roll ? /(\d+)\s*[DdＤ]\s*6(?:\s*([+\-−])\s*(\d+))?/.exec(p('effect').replace(/\]\s*D6/, '')) : null;
    const ex = dice ? `${dice[1]}d6${dice[3] ? (dice[2] === '+' ? '+' : '-') + dice[3] : ''}` : '';
    const kv = ['type', 'timing', 'range', 'target', 'cost', 'ref'].map((f, i) => field(`k${i + 1}`, p(f))).join('');
    post(v, { title: p('name') || '파워', rate: t, text: j ? `〈${SK[j.k]}〉 성공률 ${t}%${m ? ` (수정 ${sgn(m)}%)` : ''}` : '',
      tail: `${kv ? ' {{pow=1}}' : ''}${kv}${field('eff', p('effect'))}${ex ? ` {{dt=${ex.toUpperCase()}}} {{dm=[[${ex}]]}}` : ''}` });
  });
});
onPower('pw', true);    // 판정과 주사위
onPower('po', false);   // 글만
