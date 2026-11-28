// 블러드패스 sheet worker — 카드 패드 · 조사 · 특기 / 혈위 / 에너미 특기 말풍선 · 강도 · 조사 진행도 · 정보 개시 · 생명 카드 (주사위 없음)
'use strict';

const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
const on1 = v => v === '1' || v === 1 || v === 'on';
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// ── 카드: 코드 = 모양(s ♠ · c ♣ · h ♥ · d ♦) + 값(a 2~10 j q k), 조커 = jx.
//    값 (235쪽): 숫자 = 숫자 · 그림 카드 J Q K = 10 · A = 11 · 조커 = 임의의 카드 (레코드 시트) → A 로 셈
const RANKS = ['a', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'j', 'q', 'k'];
const SLOTS = 10, JOKERS = 2;
const SUIT = { s: '♠', c: '♣', h: '♥', d: '♦' };
const val = k => (k === 'x' || k === 'a' ? 11 : /^[jqk]$/.test(k) ? 10 : +k);
const label = k => (k === 'x' ? 'JK' : k.toUpperCase());
const PC = Array.from({ length: SLOTS }, (_, i) => `pc${i + 1}`);
const parse = code => {
  const t = String(code || '');
  if (t === 'jx') return { s: 'j', k: 'x' };
  const m = t.match(/^([schd])(a|10|[2-9]|j|q|k)$/);
  return m ? { s: m[1], k: m[2] } : null;
};
const played = v => PC.map(k => parse(v[k])).filter(Boolean);
const total = cards => cards.reduce((a, c) => a + val(c.k), 0);

function writeHand(cards) {
  const out = {};
  PC.forEach((k, i) => {
    const c = cards[i];
    out[k] = c ? c.s + c.k : '';
    out[`${k}_k`] = c ? label(c.k) : '';
    out[`${k}_s`] = c ? (c.s === 'j' ? '★' : SUIT[c.s]) : '';
  });
  out.sum_v = total(cards);
  out.sum_n = cards.length;
  setAttrs(out);
}
RANKS.forEach(k => on(`clicked:k${k}`, () => getAttrs([...PC, 'suit'], v => {
  const cards = played(v), s = SUIT[v.suit] ? v.suit : 's';
  if (cards.length < SLOTS) writeHand([...cards, { s, k }]);
})));
on('clicked:kjk', () => getAttrs(PC, v => {
  const cards = played(v);
  if (cards.length < SLOTS && cards.filter(c => c.s === 'j').length < JOKERS) writeHand([...cards, { s: 'j', k: 'x' }]);
}));
PC.forEach((_, i) => on(`clicked:pcx${i + 1}`, () => getAttrs(PC, v => {
  const cards = PC.map(k => parse(v[k]));
  if (!cards[i]) return;
  cards.splice(i, 1);
  writeHand(cards.filter(Boolean));
})));
on('clicked:clr', () => writeHand([]));

// ── 시트 종류를 고르면 캐릭터 시트 탭으로 (에너미는 레코드 탭이 없다)
on('change:sheet_type', () => setAttrs({ tab: 'c' }));

// ── 블러드패스 강도 (233쪽 · 레코드 시트): 1 = 시나리오 테마 설정 (늘), 2 = 턴 테마 1 달성 (손패 4 · 혈위 1), 3 = 턴 테마 2 달성 (손패 5 · 혈위 2 · 3)
on('change:bp2 change:bp3', () => getAttrs(['bp2', 'bp3'], v => {
  const b2 = on1(v.bp2), b3 = b2 && on1(v.bp3), lv = b3 ? 3 : b2 ? 2 : 1;
  const out = { bp_lv: lv, hand_n: lv + 2, bl_n: lv === 1 ? '—' : lv === 2 ? '1' : '1~3' };
  if (!b2 && on1(v.bp3)) out.bp3 = 0;
  setAttrs(out);
}));

// ── 조사 진행도 1~15: 칸을 누르면 거기까지, 같은 칸을 다시 누르면 하나 아래로
for (let i = 1; i <= 15; i++) on(`clicked:pg${i}`, () => getAttrs(['prog'], v => setAttrs({ prog: (num(v.prog) || 0) === i ? i - 1 : i })));

// ── 정보 1 · 2 (254 · 255쪽): 진행도 ≥ 개시치 → 「개시」, 아니면 「개시까지 n」
on('change:prog change:info1_thr change:info2_thr', () => getAttrs(['prog', 'info1_thr', 'info2_thr'], v => {
  const p = num(v.prog) || 0, out = {};
  [1, 2].forEach(i => {
    const t = num(v[`info${i}_thr`]);
    out[`info${i}_o`] = t == null ? '' : p >= t ? 'on' : 'wait';
    out[`info${i}_b`] = t == null ? '' : p >= t ? '개시' : `개시까지 ${t - p}`;
  });
  setAttrs(out);
}));

// ── 에너미 생명력: 남은 생명 카드 (그림 칸은 최대 20 장까지)
on('change:life change:life_max', () => getAttrs(['life', 'life_max'], v => {
  const mx = clamp(num(v.life_max) || 0, 0, 20);
  setAttrs({ life_mv: mx, life_v: clamp(num(v.life) || 0, 0, mx) });
}));
for (let i = 1; i <= 20; i++) on(`clicked:lf${i}`, () => getAttrs(['life', 'life_max'], v => {
  const cur = num(v.life) || 0, mx = num(v.life_max);
  if (mx != null && i > mx) return;
  setAttrs({ life: cur === i ? i - 1 : i });
}));

// ── 에너미 특기 줄 수 (기본 6 · 최대 12)
[['ekadd', 1], ['ekdel', -1]].forEach(([b, d]) => on(`clicked:${b}`, () => getAttrs(['ek_n'], v => setAttrs({ ek_n: clamp((num(v.ek_n) || 6) + d, 1, 12) }))));

// ── 새 시트
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  if ((num(v.sheet_version) || 0) < 1) setAttrs({ sheet_version: 1, bp_lv: 1, hand_n: 3, bl_n: '—', sum_n: 0, sum_v: 0, ek_n: 6, prog: 0 }, { silent: true });
}));

// ════════ 채팅 카드 — startRoll 로 보낸다 (굴림 없음) ════════
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const prefix = v => (v.roll_vis === 'gm' ? '/w gm ' : '');
const TPL = '&{template:bloodpath}';
const post = s => startRoll(s, r => finishRoll(r.rollId, {}));
const vmark = v => (v.sheet_type === 'v' || v.sheet_type === 'e' ? ' {{v=1}}' : '');
function chips(cards) {
  return cards.map((c, i) => (c.s === 'j' ? ` {{jk${i + 1}=1}}` : ` {{${c.s === 'h' || c.s === 'd' ? 'r' : 'b'}k${i + 1}=${label(c.k)}}} {{${c.s === 'h' || c.s === 'd' ? 'r' : 'b'}s${i + 1}=${SUIT[c.s]}}}`)).join('');
}
const kv = pairs => (pairs.some(([, x]) => String(x || '').trim()) ? ' {{kv=1}}' + pairs.map(([k, x]) => field(k, String(x || '').trim())).join('') : '');

// 조사 (230쪽): 낸 카드 1장 + 그 모양에 대응하는 【능력치】 = 조사력. 인간 기 ♠ · 정 ♣ / 흡혈귀 혈 ♥ · 상 ♦.
//   모양이 맞지 않는 카드도 낼 수 있지만 능력치는 더하지 않는다. 조커 = A + 높은 쪽 능력치.
//   조사력 15 이상 성공 (진행도 +2), 그 밖 실패 (+1) — 진행도는 혈맹 공통 값이라 자동으로 올리지 않는다
const ABL = { h: [['s', '기'], ['c', '정']], v: [['h', '혈'], ['d', '상']] };
on('clicked:inv', () => getAttrs([...PC, 'sheet_type', 'ab_s', 'ab_c', 'ab_h', 'ab_d', 'roll_vis'], v => {
  const cards = played(v), head = `${prefix(v)}${TPL} {{title=조사}}${vmark(v)}`;
  if (!cards.length) { post(`${head} {{note1=카드 패드에서 낼 카드를 고르세요}}`); return; }
  const c = cards[0], abl = ABL[v.sheet_type === 'v' ? 'v' : 'h'], score = x => num(v[`ab_${x[0]}`]) || 0;
  const a = c.s === 'j' ? (score(abl[1]) > score(abl[0]) ? abl[1] : abl[0]) : abl.find(x => x[0] === c.s);
  const add = a ? score(a) : 0, tot = val(c.k) + add, ok = tot >= 15;
  post(`${head}${field('head', a ? `【${a[1]}】 ${SUIT[a[0]]}` : '')}${chips([c])} {{sn=1}} {{inv=1}} {{cv=${val(c.k)}}} {{av=${add}}} {{tot=${tot}}} ${ok ? '{{ok=1}}' : '{{ng=1}}'}`
    + field('note1', [a ? '' : '대응하는 능력치 없음', cards.length > 1 ? `첫 카드만 셈 (${cards.length}장 중)` : ''].filter(Boolean).join(' · '))
    + field('note2', ok ? '조사 진행도 +2' : '조사 진행도 +1'));
  writeHand([]);
}));

// 특기 · 혈위 · 에너미 특기 말풍선: 낸 카드(대가)와 함께 올리고 낸 카드를 비운다. 이름이 없으면 아무것도 안 함
function useRow(v, { name, head, pairs, eff, note }) {
  if (!String(name || '').trim()) return;
  const cards = played(v);
  post(`${prefix(v)}${TPL}${field('title', name)}${field('head', head)}${vmark(v)}`
    + (cards.length ? `${chips(cards)} {{sn=${cards.length}}} {{sum=1}} {{sv=${total(cards)}}}` : '')
    + kv(pairs) + field('note1', note) + field('eff', eff));
  if (cards.length) writeHand([]);
}
for (let i = 1; i <= 3; i++) {
  const k = `bl${i}`;
  on(`clicked:${k}`, () => getAttrs([...PC, `${k}_name`, `${k}_timing`, `${k}_target`, `${k}_text`, 'bp_lv', 'sheet_type', 'roll_vis'], v => {
    const lv = num(v.bp_lv) || 1, lock = lv < 2 || (i > 1 && lv < 3);
    useRow(v, { name: v[`${k}_name`], head: '혈위', pairs: [['timing', v[`${k}_timing`]], ['target', v[`${k}_target`]]], eff: v[`${k}_text`], note: lock ? '블러드패스 강도가 모자람' : '' });
  }));
}
for (let i = 1; i <= 6; i++) {
  const k = `sk${i}`;
  on(`clicked:${k}`, () => getAttrs([...PC, `${k}_name`, `${k}_timing`, `${k}_target`, `${k}_cost`, `${k}_cond`, `${k}_text`, 'sheet_type', 'roll_vis'], v => {
    useRow(v, { name: v[`${k}_name`], head: '특기', pairs: [['timing', v[`${k}_timing`]], ['target', v[`${k}_target`]], ['cost', v[`${k}_cost`]], ['cond', v[`${k}_cond`]]], eff: v[`${k}_text`] });
  }));
}
for (let i = 1; i <= 12; i++) {
  const k = `ek${i}`;
  on(`clicked:${k}`, () => getAttrs([...PC, `${k}_name`, `${k}_timing`, `${k}_target`, `${k}_cond`, `${k}_text`, 'sheet_type', 'roll_vis'], v => {
    useRow(v, { name: v[`${k}_name`], head: '에너미 특기', pairs: [['timing', v[`${k}_timing`]], ['target', v[`${k}_target`]], ['cond', v[`${k}_cond`]]], eff: v[`${k}_text`] });
  }));
}

// GM 귓속말은 시트의 롤 단추(value 가 /w gm 으로 시작)로 보낸다 — 워커를 거치지 않는 Roll20 기본 방식
