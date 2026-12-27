// 탐공사 시트 워커 시험: node skynauts/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(path.join(__dirname, '../sheet/skynauts.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [];
const start = async (attrs = {}) => { const s = makeSim(HTML, {}); sims.push(s); s.open(); await s.settle(); await put(s, attrs); return s; };
const put = async (s, a) => { for (const [k, v] of Object.entries(a)) { s.set(k, v); await s.settle(); } };
const click = async (s, b) => { s.click(b); await s.settle(); };
const DICE = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `dice${i}`);
(async () => {
  let s = await start();
  eq('새 시트', g(s, 'sheet_type', 'hp', 'hp_on', 'hp_cap', ...DICE), ['pc', '', '0', '', ...Array(8).fill('2')]);
  // 화면의 판정 이름 · 능력 = 워커의 CHECKS
  const AB = ['기술', '감각', '교양', '신체'];
  const shown = [...HTML.matchAll(/name="act_ro\d" title="([^"]+) 판정">.*?<u class="a(\d)">([^<]+)<\/u>·<u class="a(\d)">([^<]+)</g)].map(m => { eq(`능력 이름 ${m[1]}`, [AB[m[2] - 1], AB[m[4] - 1]], [m[3], m[5]]); return [m[1], +m[2], +m[4]]; });
  eq('판정 8종', shown, JSON.parse(HTML.match(/const CHECKS = (\[\[.*?\]\]);/)[1].replace(/'/g, '"')));
  // 주사위 수
  await put(s, { good1: '1' }); eq('기술 특화', g(s, ...DICE), ['3', '3', '2', '3', '3', '2', '2', '2']);
  await put(s, { dice_add: '1' }); eq('주사위 +1', g(s, ...DICE), ['4', '4', '3', '4', '4', '3', '3', '3']);
  await put(s, { dice_add: '-3' }); eq('2개 밑으로 안 내려감', g(s, 'dice1', 'dice3'), ['2', '2']);
  // 특화 · 취약은 하나만
  await put(s, { bad1: '1' }); eq('취약 → 특화 꺼짐', g(s, 'good1', 'bad1'), ['0', '1']);
  await put(s, { good1: '1' }); eq('특화 → 취약 꺼짐', g(s, 'good1', 'bad1'), ['1', '0']);
  // 생명점
  await click(s, 'hp11'); eq('11', g(s, 'hp', 'hp_on'), ['11', '11']);
  await click(s, 'hp11'); eq('다시 누르면 10', g(s, 'hp', 'hp_on'), ['10', '10']);
  await click(s, 'hp1'); await click(s, 'hp1'); eq('0', g(s, 'hp', 'hp_on'), ['0', '0']);
  await put(s, { hp: '30', hp_max: '25' }); eq('넘친 값의 그림', g(s, 'hp', 'hp_on', 'hp_cap'), ['30', '18', '18']);
  await put(s, { hp: '-2', hp_max: '' }); eq('모자란 값의 그림', g(s, 'hp_on', 'hp_cap'), ['0', '']);
  // 사용횟수
  await click(s, 'u4n1'); eq('최대가 없으면 그대로', g(s, 'sk4_used'), ['0']);
  await put(s, { sk4_max: '2' });
  await click(s, 'u4n3'); eq('최대를 넘으면 그대로', g(s, 'sk4_used'), ['0']);
  await click(s, 'u4n2'); eq('2', g(s, 'sk4_used'), ['2']);
  await put(s, { sk4_max: '1' }); eq('최대를 줄이면 같이', g(s, 'sk4_used'), ['1']);
  await click(s, 'u4n1'); eq('다시 누르면 0', g(s, 'sk4_used'), ['0']);
  // 금지 사항
  eq('table · placeholder · act 의 _', [/<table/i.test(HTML), /placeholder=/.test(HTML), /name="act_[^"]*_/.test(HTML)], [false, false, false]);
  sims.forEach((x, i) => eq(`워커 오류 ${i}`, x.log.filter(l => l[0] === 'ERROR'), []));
  console.log(`통과 ${pass} · 실패 ${fail}`);
  process.exit(fail ? 1 : 0);
})();
