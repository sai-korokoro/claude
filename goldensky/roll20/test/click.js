// 가상 Roll20 화면에서 단추를 실제로 눌러 본다: node goldensky/roll20/test/click.js [그림 파일]
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '../../..'); let pass = 0, fail = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; if (!ok) console.log('FAIL', n, JSON.stringify(a), '≠', JSON.stringify(b)); };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), out = path.join(tmp, 'v.html');
  execFileSync('node', [path.join(root, 'roll20kit/view.js'), path.join(__dirname, '../sheet'), out, path.join(__dirname, 'samples.json')]);
  fs.writeFileSync(out, '<!doctype html><meta charset=utf-8>' + fs.readFileSync(out, 'utf8'));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 1300 }, deviceScaleFactor: 2 }); p.setDefaultTimeout(5000); p.on('pageerror', e => eq('오류', e.message, ''));
  await p.goto('file://' + out); await p.addStyleTag({ content: '.frame-wrap{max-height:none!important}' }); await p.waitForTimeout(600);
  const F = async () => (await p.$('#sheet')).contentFrame(), click = async s => { await (await F()).click(s); await p.waitForTimeout(150); };
  const lit = async sel => (await F()).$$eval(sel, a => a.filter(x => getComputedStyle(x, '::before').backgroundColor !== 'rgba(0, 0, 0, 0)').length);
  const get = k => p.evaluate(k => R20.cur.get(k), k), text = async s => (await (await F()).textContent(s)).trim(), rows = async n => (await F()).$$eval(`.repcontainer[data-groupname=repeating_${n}] .repitem`, a => a.length);
  eq('처음 칠한 네모', [await lit('.cn .b > .cg .me button'), await lit('.cn .b > .cg .yo button')], [2, 2]);
  await click('[name=act_townyou4]'); eq('당신 4', [await lit('.cn .b > .cg .me button'), await text('.pour.a [name=attr_sum_you]')], [4, '4']);
  await click('[name=act_townpartner5]'); eq('상대 5', [await lit('.cn .b > .cg .yo button'), await text('.pour.z [name=attr_sum_partner]')], [5, '5']);
  await click('[name=act_townpartner5]'); eq('상대 다시', await lit('.cn .b > .cg .yo button'), 4);
  for (const n of ['powers', 'weaknesses', 'connections', 'threads']) { await click(`.repcontrol[data-groupname=repeating_${n}] .repcontrol_add`); await click(`.repcontrol[data-groupname=repeating_${n}] .repcontrol_add`); eq(`${n} 더하기`, await rows(n), 2); }
  await click('.repitem:nth-child(1) [name=act_you3]'); await click('.repitem:nth-child(2) [name=act_partner2]');
  eq('줄마다 따로', [await lit('.cn .repitem:nth-child(1) .me button'), await lit('.cn .repitem:nth-child(2) .me button'), await lit('.cn .repitem:nth-child(1) .yo button'), await lit('.cn .repitem:nth-child(2) .yo button')], [3, 1, 0, 2]);
  eq('합계', [await get('sum_you'), await get('sum_partner')], ['8', '6']);
  await click('.cn .st input'); eq('별', await get('starstatic'), '10');
  await click('[name=act_pourwonder]'); await click('[name=act_pourfeelings]'); await click('[name=act_feelingsdown]'); eq('신비 · 마음', [await get('wonder'), await get('feelings')], ['8', '5']);
  await click('[name=act_dream7]'); eq('꿈 7', await lit('.pips button'), 7); await click('[name=act_dreamsup]'); eq('꿈 +', await lit('.pips button'), 8); await click('[name=act_memoriesup]'); eq('추억', await get('memories'), '1');
  if (process.argv[2]) await (await (await F()).$('.gs')).screenshot({ path: process.argv[2] });
  for (const n of ['powers', 'weaknesses', 'connections', 'threads']) { await click(`.repcontainer[data-groupname=repeating_${n}] .repitem:nth-child(1) [name=act_del]`); eq(`${n} 지우기`, await rows(n), 1); }
  eq('지운 뒤 합계', [await get('sum_you'), await get('sum_partner')], ['5', '6']);
  await b.close(); fs.rmSync(tmp, { recursive: true }); console.log(`누르기 통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
