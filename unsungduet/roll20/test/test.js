// 언성듀엣 시트 워커 시험: node unsungduet/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/unsungduet.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 500)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 500)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [], seq = n => Array.from({ length: n }, (_, i) => i + 1);
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b) => { s.click(b); await s.settle(); return s.rolls[s.rolls.length - 1]; };
const LINK = '{{plus=[프래그먼트 효과 +2](~@{character_id}|plus)}}';
(async () => {
  // ── 새 시트 · 금지 사항 · 칸 수
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'p1_role', 'p2_role', 'depth', 'last_sum'), ['1', 'b', 's', '', '']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  const inputs = [...HTML.matchAll(/<(?:input|textarea)[^>]*name="attr_([^"]+)"/g)].map(m => m[1]), cnt = re => new Set(inputs.filter(k => re.test(k))).size;
  eq('fields', [cnt(/^p[12]_frag[1-6]_name$/), cnt(/^p[12]_frag[1-6]_var$/), cnt(/^p[12]_frag[1-6]_lost$/), cnt(/^feff\d+$/)], [12, 12, 12, 18]);
  eq('buttons and handlers match', [...new Set([...HTML.matchAll(/name="act_([^"]+)"/g)].map(m => m[1]))].sort(), ['judge1', 'judge2', 'plus', 'resist', ...seq(6).flatMap(i => [`say1${i}`, `say2${i}`])].sort());

  // ── 바인더 판정 2D6 · 이계심도 이상이면 성공
  s = await start({ dice: [2, 4, 5, 3, 1, 1] }, { depth: '8', p1_name: '예시', p2_name: '짝' });
  r = await click(s, 'judge1'); eq('6 < 8', r.computed, { ok: 2, total: 6 }); has('computed first', r.macro, '&{template:unsungduet} {{ok=[[0]]}} {{total=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}}');
  has('title', r.macro, '{{title=바인더 판정}} {{sub=예시}} {{depth=8}}'); has('+2 button', r.macro, LINK); not('white card', r.macro, '{{night=');
  r = await click(s, 'judge1'); eq('8 ≥ 8', r.computed, { ok: 1, total: 8 });
  s.set('depth', ''); await s.settle(); r = await click(s, 'judge1'); eq('no depth → no stamp', r.computed, { ok: 0, total: 2 }); not('no depth line', r.macro, '{{depth=');

  // ── 시프터 판정 1D10: +2 단추 없음, 앞선 바인더 값을 건드리지 않음
  s = await start({ dice: [2, 3, 9, 7] }, { depth: '8' });
  await click(s, 'judge1'); r = await click(s, 'judge2'); eq('9 ≥ 8', r.computed, { ok: 1, total: 9 });
  has('1D10', r.macro, '{{t1=[[1d10]]}} {{night=1}}{{title=시프터 판정}}'.replace('}}{{title', '}} {{title')); has('role as the name', r.macro, '{{sub=시프터}}'); not('no +2 for the shifter', r.macro, '{{plus='); eq('binder sum kept', g(s, 'last_sum', 'last_p'), ['5', '1']);

  // ── 프래그먼트 효과 +2: 이어서 누르기 · 칸 채우기
  r = await click(s, 'plus'); eq('5 → 7', r.computed, { ok: 2, total: 7 }); has('first use', r.macro, '{{sub=1번째}} {{who=바인더}} {{before=5}} {{depth=8}}'); has('again', r.macro, LINK); eq('box 1', g(s, 'feff1', 'feff2', 'last_sum'), ['1', '0', '7']);
  r = await click(s, 'plus'); eq('7 → 9', r.computed, { ok: 1, total: 9 }); eq('box 2', g(s, 'feff2', 'last_sum'), ['1', '9']);
  s.set('feff1', '0'); await s.settle(); r = await click(s, 'plus'); has('fills the gap', r.macro, '{{sub=2번째}}'); eq('gap filled', g(s, 'feff1', 'feff3'), ['1', '0']);
  s = await start({ dice: [1, 1] }, Object.fromEntries(seq(6).map(i => [`feff${i}`, '1'])));
  await click(s, 'judge1'); r = await click(s, 'plus'); has('7th', r.macro, '{{sub=이계화 7번째}}'); eq('box 7', g(s, 'feff7'), ['1']);
  seq(18).forEach(i => s.set(`feff${i}`, '1')); await s.settle(); r = await click(s, 'plus'); has('nothing left', r.macro, '{{plain=남은 횟수 없음}}'); eq('sum kept', g(s, 'last_sum'), ['4']);
  s = await start(); const before = s.rolls.length; await click(s, 'plus'); eq('no roll yet → nothing', s.rolls.length, before);

  // ── 역할 바꾸기: 오른쪽이 바인더
  s = await start({ dice: [6, 5, 4] }, { p1_role: 's', p2_role: 'b', p1_name: '왼쪽', p2_name: '오른쪽', depth: '12' });
  r = await click(s, 'judge2'); has('right binder', r.macro, '{{title=바인더 판정}} {{sub=오른쪽}}'); r = await click(s, 'plus'); has('right name', r.macro, '{{who=오른쪽}} {{before=11}}'); eq('11 → 13', r.computed, { ok: 1, total: 13 });
  r = await click(s, 'judge1'); has('left shifter', r.macro, '{{night=1}} {{title=시프터 판정}} {{sub=왼쪽}}');

  // ── 프래그먼트 · 변이 출력
  s = await start({}, { p1_frag1_name: '예시 {{x}}\n둘째', p1_frag1_var: '숨은 글', p2_frag6_name: '여섯째', p2_frag6_var: '드러난 글', p2_frag6_lost: '1' });
  r = await click(s, 'say11'); has('escaped', r.macro, '{{title=프래그먼트}} {{sub=바인더}} {{frag=예시 ｛｛x｝｝%NEWLINE%둘째}}'); not('variant stays hidden', r.macro, '숨은 글');
  r = await click(s, 'say26'); has('lost', r.macro, '{{night=1}} {{title=변이}} {{sub=시프터}} {{lost=여섯째}} {{vari=드러난 글}}');
  const n = s.rolls.length; await click(s, 'say12'); eq('empty row posts nothing', s.rolls.length, n);

  // ── 변이에 대한 저항
  s = await start({ dice: [5] }); r = await click(s, 'resist'); eq('1D6', r.computed, { total: 5 }); has('gray card', r.macro, '{{r1=[[1d6]]}} {{dusk=1}} {{title=변이에 대한 저항}}');

  eq('no worker errors or warnings', sims.flatMap(x => x.log.filter(l => l[0] === 'ERROR' || l[0] === 'WARN')).map(e => e[1].split('\n')[0]), []);
  console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);
})();
