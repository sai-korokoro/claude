// CSS 덮어쓰기 보기 (회귀 묶음 밖): 먼저 테스트를 기록기와 같이 돌린다 —
//   for t in <테스트들>; do node -r ./cssover-hook.js $t.js; done   (결과 out/cssover/*.json)
// 그다음 node cssover.js → 규칙끼리 덮어쓰는 것을 세 갈래로:
//   덧댄 규칙: 같은 요소에서 다른 규칙의 값을 덮어씀 (변형 .sm · 상태 :hover .on 같은 설계된 덮어쓰기는 뺌)
//   늘 덮이는 선언: 테스트에서 맞은 모든 요소에서 다른 우리 규칙에 덮여 한 번도 안 쓰인 선언
//   같은 값 되풀이: 덮어쓰는 값이 덮이는 값과 같음 (지워도 됨)
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'out', 'cssover');
const pairs = new Map(), decls = new Map();
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), t = f.replace(/\.json$/, '');
  d.pairs.forEach(o => { const k = o.l + '\u0001' + o.w + '\u0001' + o.p; const x = pairs.get(k) || { ...o, n: 0, tests: new Set() }; x.n += o.n; x.tests.add(t); pairs.set(k, x); });
  d.decls.forEach(o => { const k = o.t + '\u0001' + o.p; const x = decls.get(k) || { t: o.t, p: o.p, win: 0, lose: 0, same: 0 }; x.win += o.win; x.lose += o.lose; x.same += o.same || 0; decls.set(k, x); });
}
const last = s => s.split('{').pop().trim().split(/\s*,\s*/).pop().split(/[\s>+~]+/).pop();       // 마지막 덩이
const STATE = /:(hover|focus|focus-visible|focus-within|active|disabled|checked|popover-open|empty|not\(:disabled\))|\.(on|sel|act|cur|hl|open|show|err|busy|drop-in|drop-before|cut|chk|warn|bad|ok|now|pri|danger|dirty|loading)\b|\[(aria-[\w-]+|hidden|disabled|data-state)/;
const SH = p => p.replace(/^(padding|margin|inset|border-(top|right|bottom|left)?-?(width|style|color)?|border-(top|bottom)-(left|right)-radius|border|outline|font|overflow|gap|grid-(template|row|column|area)|flex|background|transition|text-decoration|list-style|place|columns)(-.*)?$/, (m, a) => a.replace(/-$/, ''))
  .replace(/^(top|right|bottom|left)$/, 'inset').replace(/^border-(top|right|bottom|left)$/, 'border').replace(/^(row|column)-gap$/, 'gap');
const kind = (l, w) => {
  const L = last(l), Wl = last(w);
  const comp = s => (s.match(/\.(aio-[\w-]+|r20[\w-]+|cs-[\w-]+|qf-[\w-]+|qe-[\w-]+)/g) || []).join('');
  if (STATE.test(Wl) && !STATE.test(L)) return 'state';
  if (STATE.test(w.split('{').pop()) && !STATE.test(l.split('{').pop())) return 'state';
  if (comp(L) && Wl.includes(comp(L).split('.')[1]) && Wl !== L) return 'variant';
  return 'patch';
};
const LOOK = /^(font|line-height|height|min-height|max-height|padding|border|background|color|box-shadow|opacity|text-decoration|letter-spacing)/;
const group = new Map();
pairs.forEach(o => {
  const k = kind(o.l, o.w); if (k !== 'patch') return;
  const g = o.l + '\u0001' + o.w; const x = group.get(g) || { l: o.l, w: o.w, props: new Map(), n: 0, tests: new Set(), el: o.el };
  const sp = SH(o.p); const prev = x.props.get(sp); x.props.set(sp, (prev && prev !== (o.lv + '→' + o.wv) ? '…' : (o.lv + '→' + o.wv)));
  if (LOOK.test(o.p) && o.lv !== o.wv) x.look = true;
  x.n = Math.max(x.n, o.n); o.tests.forEach(t => x.tests.add(t)); group.set(g, x);
});
const shared = s => /(^|[\s{(,])(\.aio-|:is\(html, #r20be\) \.aio-)/.test(s.split('{').pop()) || /aio-/.test(last(s));
const ARG = process.argv.slice(2).find(a => !a.startsWith('--')) || '';
const list = [...group.values()].filter(x => !ARG || (x.l + x.w).includes(ARG)).sort((a, b) => b.tests.size - a.tests.size || b.n - a.n);
const show = (t, arr, fmt) => { console.log(`\n== ${t}: ${arr.length}`); arr.forEach(x => console.log(fmt(x))); };
show('덧댄 모양 — 공용 부품(aio-)의 모양(크기 · 여백 · 테두리 · 색 · 글자)을 자리 규칙이 덮어씀', list.filter(x => x.look && shared(x.l) && !shared(x.w)), x => `  [${x.tests.size}] ${x.w}\n      덮음 ← ${x.l}\n      ${[...x.props].map(([p, v]) => p + ' ' + v).join(' · ')}   (${x.el})`);
show('덧댄 모양 — 자리 규칙끼리 모양을 덮어씀', list.filter(x => x.look && !(shared(x.l) && !shared(x.w))), x => `  [${x.tests.size}] ${x.w}\n      덮음 ← ${x.l}\n      ${[...x.props].map(([p, v]) => p + ' ' + v).join(' · ')}   (${x.el})`);
const dead = [...decls.values()].filter(d => d.win === 0 && d.lose > 0 && (!ARG || d.t.includes(ARG)));
const deadBy = new Map(); dead.forEach(d => { const a = deadBy.get(d.t) || new Set(); a.add(process.env.EXACT ? d.p : SH(d.p)); deadBy.set(d.t, a); });
show('늘 덮이는 선언 (테스트에서 한 번도 안 쓰임)', [...deadBy], ([t, ps]) => `  ${t}  —  ${[...ps].join(' · ')}`);
const red = [...decls.values()].filter(d => d.win > 0 && d.same === d.win && (!ARG || d.t.includes(ARG)));
const redBy = new Map(); red.forEach(d => { const a = redBy.get(d.t) || new Set(); a.add(process.env.EXACT ? d.p : SH(d.p)); redBy.set(d.t, a); });
show('같은 값 되풀이 (이 선언을 지워도 밑 규칙이 같은 값)', [...redBy], ([t, ps]) => `  ${t}  —  ${[...ps].join(' · ')}`);
// node cssover.js --dead : 늘 덮이는 선언마다 누가 덮는지 · 값
if (process.argv.includes('--dead')) {
  console.log('\n== 늘 덮이는 선언 — 덮는 규칙 · 값');
  dead.forEach(d => {
    const ws = [...pairs.values()].filter(o => o.l === d.t && o.p === d.p);
    const w = [...new Set(ws.map(o => `${o.lv === o.wv ? '=' : '≠'} ${o.lv}→${o.wv} by ${o.w}`))];
    console.log(`  ${d.t} | ${d.p}\n${w.map(x => '      ' + x).join('\n')}`);
  });
}
if (process.argv.includes('--red')) {
  console.log('\n== 같은 값 되풀이 — 밑에 같은 값을 주는 규칙');
  red.forEach(d => {
    const ls = [...new Set([...pairs.values()].filter(o => o.w === d.t && o.p === d.p && o.lv === o.wv).map(o => o.l))];
    console.log(`  ${d.t} | ${d.p} :: ${ls.join(' ;; ')}`);
  });
}
