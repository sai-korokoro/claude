// Golden Sky Stories sheet worker: connection strength, totals, dreams, plus and minus, row removal, chat cards
'use strict';

const seq = n => Array.from({ length: n }, (_, i) => i + 1);
const num = v => { const n = parseInt(v, 10); return Number.isNaN(n) ? 0 : n; };
// 비어 있으면(한 번도 안 건드린 칸) 시트의 기본값으로 본다
const or = (v, d) => (v === undefined || v === null || v === '' ? d : num(v));
// 바뀐 칸만 쓴다
const setChanged = out => getAttrs(Object.keys(out), cur => {
  const diff = {};
  Object.keys(out).forEach(k => { if (String(cur[k]) !== String(out[k])) diff[k] = out[k]; });
  if (Object.keys(diff).length) setAttrs(diff, { silent: true });
});
// 반복 줄에서 온 이벤트의 줄 이름: repeating_목록_줄
const rowOf = e => String(e.sourceAttribute || '').split('_').slice(0, 3).join('_');

// ── 인연 강도: 누른 네모까지 칠하고, 마지막 네모를 다시 누르면 하나 줄인다
const toggle = (key, n, def) => getAttrs([key], v => setAttrs({ [key]: String(or(v[key], def) === n ? n - 1 : n) }));
seq(5).forEach(n => {
  on(`clicked:townyou${n}`, () => toggle('conxyou', n, 2));
  on(`clicked:townpartner${n}`, () => toggle('conxpartner', n, 2));
  on(`clicked:repeating_connections:you${n}`, e => toggle(`${rowOf(e)}_repconxyou`, n, 1));
  on(`clicked:repeating_connections:partner${n}`, e => toggle(`${rowOf(e)}_repconxpartner`, n, 0));
});

// ── 강도 합계 (마을 + 모든 인연 줄). 지우는 중인 줄은 skip 으로 뺀다
const totals = (cb, skip) => getSectionIDs('connections', ids => {
  const rows = ids.map(id => `repeating_connections_${id}`).filter(r => r.toLowerCase() !== String(skip || '').toLowerCase());
  getAttrs(['conxyou', 'conxpartner', ...rows.flatMap(r => [`${r}_repconxyou`, `${r}_repconxpartner`])], v => cb({
    you: rows.reduce((a, r) => a + or(v[`${r}_repconxyou`], 1), or(v.conxyou, 2)),
    partner: rows.reduce((a, r) => a + or(v[`${r}_repconxpartner`], 0), or(v.conxpartner, 2)),
  }));
});
const showTotals = skip => totals(t => setChanged({ sum_you: String(t.you), sum_partner: String(t.partner) }), skip);
on('sheet:opened change:conxyou change:conxpartner change:repeating_connections', () => showTotals());
on('remove:repeating_connections', e => showTotals(rowOf(e)));

// ── 꿈: 누른 칸까지 칠한다
seq(20).forEach(n => on(`clicked:dream${n}`, () => toggle('dreams', n, 0)));

// ── 빼기 · 더하기 (0 밑으로는 내려가지 않는다)
['dreams', 'wonder', 'feelings', 'memories'].forEach(key => [['down', -1], ['up', 1]].forEach(([dir, d]) =>
  on(`clicked:${key}${dir}`, () => getAttrs([key], v => setAttrs({ [key]: String(Math.max(0, num(v[key]) + d)) })))));

// ── 줄 지우기
['powers', 'weaknesses', 'connections', 'threads'].forEach(sec => on(`clicked:repeating_${sec}:del`, e => {
  const row = rowOf(e);
  removeRepeatingRow(row);
  if (sec === 'connections') showTotals(row);
}));

// ════════ 채팅 카드 (src/rolltemplate.html). computed 칸은 매크로 앞쪽에 둔다.
// done 은 합이 0 일 때도 보이게 하는 표시 (0 은 {{#…}} 에서 빈 값으로 볼 수 있다) ════════
const tr = key => getTranslationByKey(key) || key;
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다 (양키 시트의 clean 과 같음, 줄바꿈은 빈칸으로)
const clean = s => String(s == null ? '' : s).replace(/\s*\r?\n\s*/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const head = (v, kind, title) => field('name', v.character_name) + field('kind', tr(kind)) + field('title', title);
const post = s => startRoll(`&{template:goldensky}${s}`, r => finishRoll(r.rollId, {}));

// ── 막간: 합계 화살표. 당신 쪽 합계는 신비에, 상대 쪽 합계는 마음에 더한다
[['wonder', 'you'], ['feelings', 'partner']].forEach(([key, side]) => on(`clicked:pour${key}`, () =>
  totals(t => getAttrs([key, 'character_name'], v => {
    const now = num(v[key]), sum = now + t[side];
    setAttrs({ [key]: String(sum) });
    post(head(v, 'interlude', tr(key)) + field('calc', `${now} + ${t[side]}`) + field('done', 1) + field('sum', sum));
  }))));

// ── 특기: 신비를 쓴다. 모자라면 빼지 않는다
const usePower = (row, name, cost) => getAttrs([`${row}_${name}`, `${row}_${cost}`, 'wonder', 'character_name'], v => {
  const title = clean(v[`${row}_${name}`]), c = Math.max(0, num(v[`${row}_${cost}`])), w = num(v.wonder);
  if (!title) return;
  const h = head(v, 'power', title) + field('wonder', tr('wonder'));
  if (w < c) { post(h + field('calc', `${w} / ${c}`) + field('lack', tr('notenough'))); return; }
  if (c) setAttrs({ wonder: String(w - c) });
  post(h + field('calc', `${w} − ${c}`) + field('done', 1) + field('sum', w - c));
});
on('clicked:repeating_powers:usepower', e => usePower(rowOf(e), 'powername', 'powercost'));
on('clicked:repeating_weaknesses:useadditional', e => usePower(rowOf(e), 'additional', 'additionalpower'));

// ── 판정: 능력치 ± 마음. 쓸 마음을 묻고 그만큼 뺀다 (낮추는 데에도 쓴다). 모자라면 빼지 않는다
['henge', 'animal', 'adult', 'child'].forEach(a => on(`clicked:check${a}`, () => getAttrs([`${a}attribute`, 'character_name'], v => {
  const base = num(v[`${a}attribute`]), f = tr('feelings');
  startRoll(`&{template:goldensky} {{ok=[[0]]}} {{sign=[[0]]}} {{have=[[0]]}} {{total=[[0]]}} {{m=[[?{${tr(a)} ${tr('check')} : ${f}|0}]]}}`
    + head(v, 'check', tr(a)) + field('check', 1) + field('v', base) + field('label', f) + field('short', tr('notenough')), r => {
    const m = num(r.results.m.result), n = Math.abs(m);
    getAttrs(['feelings'], w => {
      const have = num(w.feelings), ok = n === 0 || have >= n;
      if (ok && n) setAttrs({ feelings: String(have - n) });
      finishRoll(r.rollId, { ok: ok ? 1 : 2, sign: m < 0 ? '−' : '+', have, m: n, total: base + m });
    });
  });
})));
