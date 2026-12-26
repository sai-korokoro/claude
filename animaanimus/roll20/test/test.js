// 아니마 아니무스 시트 워커 시험: node animaanimus/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/animaanimus.html'), 'utf8');
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const str = x => (x == null ? '' : String(x)), g = (s, ...ks) => ks.map(k => str(s.get(k)));
const sims = [];
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b, row) => { const n = s.rolls.length; s.click(b, row); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const rows = (s, sec) => [...new Set([...s.attrs.keys ? s.attrs.keys() : Object.keys(s.attrs)].map(k => (k.match(new RegExp(`^repeating_${sec}_([^_]+)_`)) || [])[1]).filter(Boolean))];
const dice = (r, n) => Array.from({ length: n }, (_, i) => [r.computed[`d${i + 1}`], r.computed[`s${i + 1}`]]);
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'soul_max', 'sp_grit', 'hp_max', 'initiative', 'sk_brawl'), ['1', '30', '', '', '', '3']);
  eq('two empty rows each', [rows(s, 'memoria').length, rows(s, 'powers').length], [2, 2]);
  s.open(); await s.settle(); eq('opened again: no more rows', [rows(s, 'memoria').length, rows(s, 'powers').length], [2, 2]);
  await click(s, 'addmemoria'); await click(s, 'addpower'); await click(s, 'addpower'); eq('plus buttons', [rows(s, 'memoria').length, rows(s, 'powers').length], [3, 4]);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('15 skills, radios', [(BODY.match(/name="act_r[a-z]+"/g) || []).length, (BODY.match(/name="attr_sk_[a-z]+" value="[731]"/g) || []).length, (BODY.match(/value="3" checked/g) || []).length], [15, 45, 15]);
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons', [acts.length, acts.filter(a => !a[1]).length], [20, 0]);
  s = await start(); const first = rows(s, 'powers')[0];
  for (const [a] of acts) { const before = s.rolls.length + s.attrs.size; a === 'use' ? await click(s, a, `repeating_powers_${first}`) : await click(s, a); eq(`act ${a} does something`, s.rolls.length + s.attrs.size > before, true); }
  // 매크로의 칸은 모두 템플릿에 있다
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1]));
  const checkKnown = () => eq('macro fields are in the template', [...new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])))].filter(k => !known.has(k)), []);

  // ── 혼백치 = 합 ÷ 10 버림, 내구력 최대 = 20 − 합
  const AB = { str: '9', agi: '15', int: '13', sen: '17', wil: '13', cha: '11' };
  s = await start({}, AB); eq('spirit', g(s, 'sp_grit', 'sp_reason', 'sp_desire', 'hp_max'), ['2', '3', '2', '13']);
  s.set('str', ''); await s.settle(); eq('one ability only', g(s, 'sp_grit', 'hp_max'), ['1', '14']);
  s.set('agi', ''); await s.settle(); eq('both empty', g(s, 'sp_grit', 'hp_max'), ['', '15']);
  s.set('str', '5'); s.set('agi', '4'); await s.settle(); eq('0 is shown', g(s, 'sp_grit', 'hp_max'), ['0', '15']);

  // ── 기능 판정: 혼백치 D10, 성공치 이하의 수 = 달성치, 1 은 크리티컬 (+2)
  s = await start({ dice: [7, 8, 3] }, { ...AB, character_name: '윤재하', initiative: '1', sk_perceive: '7' });
  r = await click(s, 'rperceive');
  has('computed first', r.macro, '&{template:anima} {{d1=[[0]]}}'); has('dice', r.macro, '{{ds=[[3d10]]}}'); has('head', r.macro, '{{col=[[1]]}} {{title=지각}} {{who=윤재하}}');
  has('kv', r.macro, '{{k1=이지}} {{v1=3D}} {{k2=능숙}} {{v2=7}}'); not('no weapon rows', r.macro, '{{atk=');
  eq('skilled', [dice(r, 4), r.computed.res, r.computed.ach], [[[7, 2], [8, 1], [3, 2], [0, 0]], 1, 2]);
  s = await start({ dice: [1, 9, 4] }, { ...AB, initiative: '2' }); r = await click(s, 'rmedicine');
  has('default is normal', r.macro, '{{k2=보통}} {{v2=3}}'); eq('critical', [dice(r, 3), r.computed.res, r.computed.ach], [[[1, 3], [9, 1], [4, 1]], 2, 3]);
  s = await start({ dice: [2, 10] }, { ...AB, sk_brawl: '1' }); r = await click(s, 'rbrawl');
  has('unskilled', r.macro, '{{k2=서툶}} {{v2=1}}'); eq('fail', [r.computed.res, r.computed.ach], [0, 0]);
  s = await start({ dice: [5] }); r = await click(s, 'rart'); has('empty sheet rolls one die', r.macro, '{{ds=[[1d10]]}}');
  // 수정: 한 번 쓰면 지운다. 주사위는 1 아래로, 성공치는 1~9 밖으로 안 나간다
  s = await start({ dice: [9, 9, 10, 9, 10, 10] }, { ...AB, sk_perceive: '7', mod_dice: '+3', mod_target: '5' }); r = await click(s, 'rperceive');
  has('mods', r.macro, '{{ds=[[6d10]]}}'); has('mods shown', r.macro, '{{v1=6D (3 + 3)}} {{k2=능숙}} {{v2=12 (7 + 5)}}'); eq('limit 9', [r.computed.ach, r.computed.s3], [3, 1]); eq('mods cleared', g(s, 'mod_dice', 'mod_target'), ['', '']);
  s = await start({ dice: [1] }, { ...AB, sk_brawl: '1', mod_dice: '-5', mod_target: '-3' }); r = await click(s, 'rbrawl');
  has('at least one die', r.macro, '{{ds=[[1d10]]}}'); has('minus', r.macro, '(2 − 5)'); eq('1 always hits', [r.computed.res, r.computed.ach], [2, 3]);
  // 주사위가 많으면 14개까지 그리고 나머지는 숫자로
  s = await start({ dice: Array(17).fill(6) }, { atk_total: '17', pow_total: '3' }); r = await click(s, 'weapon');
  eq('17 dice', [r.computed.d14, r.computed.mo, r.computed.mr, r.computed.ach, r.computed.dmg], [6, 3, '6, 6, 6', 17, 20]);
  eq('card draws 14 dice', [/computed::d14\b/.test(TPL), /computed::d15\b/.test(TPL), /const CARD_DICE = 14;/.test(HTML)], [true, false, true]);

  // ── 소울 웨폰: 공격치 합계 D10, 성공치 7, 대미지 = 달성치 + 위력치 (주박만큼 내림, 1 아래로는 안 내려감)
  const W = { weapon_name: '검은 우산', weapon_target: '단일', atk_total: '3', pow_total: '4' };
  s = await start({ dice: [1, 7, 8] }, W); r = await click(s, 'weapon');
  has('weapon head', r.macro, '{{title=검은 우산}}'); has('weapon kv', r.macro, '{{k1=대상}} {{v1=단일}} {{k2=공격치}} {{v2=3D}} {{k3=성공치}} {{v3=7}}'); has('power', r.macro, '{{atk=1}} {{pow=4}}'); eq('damage', [r.computed.ach, r.computed.dmg], [4, 8]);
  for (const [bind, pow] of [['1', 3], ['3', 1], ['9', 1], ['0', 4], ['', 4]]) { s = await start({ dice: [7, 7, 7] }, { ...W, bs_bind: bind }); r = await click(s, 'weapon'); has(`bind ${bind}`, r.macro, `{{pow=${pow}}}`); }
  s = await start({ dice: [9] }); r = await click(s, 'weapon'); has('empty weapon', r.macro, '{{title=소울 웨폰}}'); not('no empty target', r.macro, '{{k3='); has('one die', r.macro, '{{ds=[[1d10]]}}');

  // ── 메모리아 사용 → 다음 판정에 주사위 하나, 풀면 아직 안 굴린 것만 되돌린다
  s = await start({ dice: [5, 5, 5, 5] }, AB); const m = rows(s, 'memoria')[0];
  s.set(`repeating_memoria_${m}_used`, '1'); await s.settle(); eq('memoria used', g(s, 'mod_dice'), ['1']);
  s.set('partner_used', '1'); await s.settle(); eq('partner too', g(s, 'mod_dice'), ['2']);
  s.set('partner_used', '0'); await s.settle(); eq('take back', g(s, 'mod_dice'), ['1']);
  r = await click(s, 'rperceive'); has('one more die', r.macro, '{{ds=[[4d10]]}}'); eq('spent', g(s, 'mod_dice'), ['']);
  s.set(`repeating_memoria_${m}_used`, '0'); await s.settle(); eq('clearing after the roll', g(s, 'mod_dice'), ['']);

  // ── 이능력 사용: 카드 + 대가를 혼에서
  s = await start({}, { character_name: '윤재하', initiative: '1', soul: '10' }); const p = rows(s, 'powers')[0], P = `repeating_powers_${p}_`;
  const fill = async o => { Object.entries(o).forEach(([k, v]) => s.set(P + k, v)); await s.settle(); };
  await fill({ name: '유리 파편', timing: '명중 판정 직전', target: '자신', cost: '2', effect: '첫 줄 {{x}} [[1d6]]\n둘째 줄' });
  r = await click(s, 'use', `repeating_powers_${p}`);
  has('power head', r.macro, '{{title=유리 파편}} {{who=윤재하}}'); has('power kv', r.macro, '{{k1=타이밍}} {{v1=명중 판정 직전}} {{k2=대상}} {{v2=자신}} {{k3=대가}} {{v3=2}}');
  has('text is safe', r.macro, '{{eff=첫 줄 ｛｛x｝｝ [ [1d6] ]%NEWLINE%둘째 줄}}'); has('soul', r.macro, '{{soul=8}} {{from=10}}'); not('enough', r.macro, '{{lack='); eq('soul paid', g(s, 'soul'), ['8']);
  for (const [cost, left, shown] of [['각 3', '5', true], ['편 4', '5', false], ['0', '5', false], ['', '5', false], ['지폐 1장', '5', false], ['각3', '2', true]]) { await fill({ cost }); r = await click(s, 'use', `repeating_powers_${p}`); eq(`cost ${cost}`, [g(s, 'soul')[0], r.macro.includes('{{soul=')], [left, shown]); }
  await fill({ cost: '5' }); r = await click(s, 'use', `repeating_powers_${p}`); has('not enough', r.macro, '{{soul=2}} {{lack=1}}'); eq('nothing paid', g(s, 'soul'), ['2']);
  s.set('soul', ''); await s.settle(); r = await click(s, 'use', `repeating_powers_${p}`); has('blank soul = 30', r.macro, '{{soul=25}} {{from=30}}');
  await fill({ name: '', timing: '', target: '', cost: '', effect: '' }); r = await click(s, 'use', `repeating_powers_${p}`); has('empty power', r.macro, '{{title=이능력}}'); not('empty kv', r.macro, '{{k1=');

  // ── 합체 이능력: 쓰면 사용 체크
  s = await start({}, { fuse_name: '하나의 그림자', fuse_cost: '각 2', soul: '9' }); r = await click(s, 'usefuse');
  has('fused', r.macro, '{{title=하나의 그림자}}'); eq('fused used', g(s, 'fuse_used', 'soul'), ['1', '7']);
  s = await start({}, { fuse_cost: '각 2', soul: '1' }); r = await click(s, 'usefuse'); eq('not enough: not used', g(s, 'fuse_used', 'soul'), ['0', '1']);
  s = await start({}, { fuse_cost: '편 5', soul: '1' }); r = await click(s, 'usefuse'); eq('one side pays: used, by hand', g(s, 'fuse_used', 'soul'), ['1', '1']);

  checkKnown();
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
