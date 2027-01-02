// 블랙자켓 RPG 시트 워커 시험: node blackjacket/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/blackjacket.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 500)); };
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b, row) => { s.click(b, row); await s.settle(); return last(s); };
(async () => {
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'sheet_type', 'karma_level'), ['1', 'pc', '0']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  // 화면의 기능 이름 = 워커의 기능 이름
  const names = [...HTML.matchAll(/name="act_s([a-z]+)" title="([^"]+) 판정"/g)].map(m => [m[1], m[2]]);
  eq('15 skills', names.length, 15);
  for (const [k, n] of names) has(`skill ${k}`, (await click(s, `s${k}`)).macro, `{{title=〈${n}〉 판정}}`);

  // ── 성공률
  s = await start({}, { body: '35', lv_melee: '20', mind: '20' });
  eq('rates', g(s, 'rt_melee', 'rt_shoot', 'rt_will', 'rt_talk'), ['55', '35', '20', '']);
  s.set('lv_shoot', '-5'); await s.settle(); eq('minus level', g(s, 'rt_shoot'), ['30']);
  s.set('body', ''); s.set('lv_melee', ''); await s.settle(); eq('cleared', g(s, 'rt_melee'), ['']);

  // ── 판정 (성공률 55): 성공 1 · 실패 2 · 크리티컬 3 · 펌블 4 · 미저리 5
  s = await start({ dice: [55, 54, 56, 77, 100, 1] }, { body: '35', lv_melee: '20' });
  for (const want of [3, 1, 2, 4, 5, 1]) eq(`melee ${want}`, (await click(s, 'smelee')).computed, { ok: want });
  has('macro', last(s).macro, '&{template:blackjacket} {{ok=[[0]]}} {{title=〈백병〉 판정}}'); has('rate', last(s).macro, '{{rt=성공률 55%}}');
  // 성공률 130: 30 이하 · 조로눈은 크리티컬, 100 은 그래도 미저리
  s = await start({ dice: [30, 31, 99, 100] }, { body: '100', lv_melee: '20', mod: '10' });
  for (const want of [3, 1, 3, 5]) eq(`130% ${want}`, (await click(s, 'smelee')).computed.ok, want);
  has('mod shown', last(s).macro, '성공률 130% (수정 +10%)');
  // 성공률 0 이하 = 자동 실패
  s = await start({ dice: [1, 11] }, { body: '10', mod: '-10' });
  eq('0% fails', [(await click(s, 'smelee')).computed.ok, (await click(s, 'smelee')).computed.ok], [2, 4]);

  // ── 파워
  s = await start({ dice: [90, 3, 4, 60, 50, 2, 70, 1, 1, 1] }, { body: '35', lv_shoot: '10', env: '20', roll_display_to: '/w gm ' });
  const add = (judge, effect = '') => s.addRow('power', { name: '예시', type: '공격', judge, timing: '행동', cost: '턴 10', effect });
  let row = add('백병+30%', '[2D6+1]점의 대미지'); await s.settle();
  r = await click(s, 'pw', row);
  eq('65%: 90 fails', r.computed, { ok: 2 }); has('rate text', r.macro, '〈백병〉 성공률 65%'); has('damage', r.macro, '{{dt=2D6+1}} {{dm=[[2d6+1]]}}'); eq('whisper', r.macro.startsWith('/w gm &{template:blackjacket}'), true);
  r = await click(s, 'pw', add('백병 or 사격')); has('higher of two', r.macro, '〈사격〉 성공률 45%');
  r = await click(s, 'pw', add('작전 80%')); has('absolute', r.macro, '〈작전〉 성공률 80%');
  r = await click(s, 'pw', add('사격-20%')); has('minus', r.macro, '〈사격〉 성공률 25%');
  r = await click(s, 'pw', add('-', '1D6점의 대미지')); eq('no check', [/rl=/.test(r.macro), /1d100/.test(r.macro), /dm=\[\[1d6\]\]/.test(r.macro)], [false, false, true]);
  r = await click(s, 'pw', add('-', '[라운드 수+2]D6점의 대미지')); eq('variable dice not rolled', /dm=/.test(r.macro), false);
  r = await click(s, 'po', row); eq('print only', [/\[\[/.test(r.macro), /eff=/.test(r.macro)], [false, true]);
  console.log(`test: ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
