// 쿠라야미쿠라인 시트 워커 시험: node kurayamicrying/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path'), vm = require('vm');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(path.join(__dirname, '../sheet/kurayamicrying.html'), 'utf8'), [PC, RU] = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8')).map(x => x.attrs);
const BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0; const sims = [];
const eq = (name, got, want) => { const good = JSON.stringify(got) === JSON.stringify(want); good ? pass++ : fail++; if (!good) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const g = (s, ks) => ks.split(' ').map(k => String(s.get(k)));
const start = async (dice = [], attrs = {}) => { const s = makeSim(HTML, { dice }); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b) => { const n = s.rolls.length; s.click(b); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const look = r => [1, 2, 3].map(i => `${r.computed[`d${i}`]}:${r.computed[`s${i}`]}`).join(' ');
const roll = async (dice, attrs, act) => { const s = await start(dice, { ...PC, ...attrs }); return click(s, act); };
(async () => {
  let s = await start(), r;
  eq('new sheet', g(s, 'sheet_type sanity erosion madness_open'), ['pc', '10', '', '']);
  eq('one script, no unfilled marks, no table / svg / placeholder', [(HTML.match(/<script/g) || []).length, /@[A-Z]+\d*(-->|\*\/)/.test(HTML), /<(table|svg)|placeholder=/i.test(HTML)], [1, false, false]);
  // 단추마다 듣는 곳이 있고, 없는 단추를 기다리는 곳은 없다
  const heard = new Set(); vm.runInNewContext(HTML.match(/<script type="text\/worker">([\s\S]*?)<\/script>/)[1], { on: ev => ev.split(/\s+/).forEach(e => heard.add(e)), console });
  const acts = [...BODY.matchAll(/name="act_([^"]+)"/g)].map(m => `clicked:${m[1]}`);
  eq('buttons and listeners match', [acts.filter(a => !heard.has(a)), [...heard].filter(e => /^clicked/.test(e) && !acts.includes(e)), acts.length - new Set(acts).size], [[], [], 0]);
  // 눈금 · 접기
  await click(s, 'er7'); eq('erosion to 7', g(s, 'erosion'), ['7']); await click(s, 'er7'); eq('again: 6', g(s, 'erosion'), ['6']);
  await click(s, 'sa1'); await click(s, 'sa1'); eq('sanity 0', g(s, 'sanity'), ['0']);
  s.open(); await s.settle(); eq('opened again: sanity stays', g(s, 'sanity'), ['0']);
  await click(s, 'fold'); eq('open', g(s, 'madness_open'), ['1']); s.open(); await s.settle(); eq('folded on opening', g(s, 'madness_open'), ['']);
  // 능력치 판정
  r = await roll([1, 7], {}, 'mind'); eq('calm: 2 dice, 1 great, equal is a success', look(r), '1:1 7:2 0:0'); eq('macro', /\{\{ds=\[\[2d10\]\]\}\}.*\{\{title=정신 판정\}\} \{\{who=서이안\}\} \{\{info=목표치 7 이하\}\}/.test(r.macro), true);
  eq('failure and fumble', look(await roll([8, 10], {}, 'mind')), '8:3 10:4 0:0'); eq('10 fumbles at any target', look(await roll([10, 9], { mind: '12' }, 'mind')), '10:4 9:2 0:0');
  r = await roll([1, 4, 5], { mad: '1' }, 'body'); eq('mad: 3 dice', [look(r), /\{\{info=목표치 4 이하 · 발광\}\} \{\{red=1\}\}/.test(r.macro)], ['1:1 4:2 5:3', true]);
  eq('disordered: all fail but 10', look(await roll([1, 10], { body_bad: '1' }, 'body')), '1:3 10:4 0:0');
  eq('ruined never uses the mad switch', look(await roll([2, 3, 4], { ...RU, mad: '1' }, 'body')), '2:2 3:2 0:0');
  // 파멸 판정: 책의 예 (침식 18 · 이성 10 · 인연 5 → 3)
  const five = Object.fromEntries([1, 2, 3, 4, 5].map(i => [`tie${i}_name`, 'x'])), B = { ...five, erosion: '18', sanity: '10' };
  r = await roll([3], B, 'doom'); eq('doom at the target', [look(r), /목표치 3 = 침식 18 − \(이성 10 \+ 인연 5\)/.test(r.macro)], ['3:5 0:0 0:0', true]);
  eq('doom over', look(await roll([4], B, 'doom')), '4:6 0:0 0:0'); eq('1 always', look(await roll([1], { erosion: '0' }, 'doom')), '1:5 0:0 0:0'); eq('10 never', look(await roll([10], { erosion: '20', sanity: '0' }, 'doom')), '10:6 0:0 0:0');
  // 채팅으로
  r = await roll([], {}, 'saymedicine'); eq('medicine', /침식을 2점 줄인다/.test(r.macro), true); r = await roll([], RU, 'saymedicine'); eq('medicine of the ruined', /존재점을 2점 회복한다/.test(r.macro), true);
  r = await roll([], RU, 'taint1r'); eq('taint', /\{\{title=\(부정 이름\)\}\}.*타이밍 공격 · 대상 1명 · 회피 【정신】 · 금칙 없음 · 효과의 중복 없음/.test(r.macro), true);
  r = await roll([], { kurayami: '가 {{x}} [[1d6]]\n나' }, 'saykurayami'); eq('macro-safe text', [/｛｛x｝｝ \[ \[1d6\] \] \/ 나/.test(r.macro), /\{\{name=【능력 이름】\}\}/.test(r.macro)], [true, true]);
  eq('blank says nothing', await roll([], {}, 'saytokoyami'), null);
  eq('no errors', sims.flatMap(x => (x.log || []).filter(l => l[0] !== 'INFO')), []);
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
