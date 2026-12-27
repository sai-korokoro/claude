// 가든 오더 시트 워커 시험: node gardenorder/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/gardenorder.html'), 'utf8'), [HERO] = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8')).map(x => x.attrs);
const WOUND = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/wounds.json'), 'utf8'));
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const ok = (good, ...msg) => { good ? pass++ : fail++; if (!good) console.log('FAIL', ...msg); };
const eq = (name, got, want) => ok(JSON.stringify(got) === JSON.stringify(want), name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want));
const has = (name, s, sub) => ok(String(s).includes(sub), name, '— missing', JSON.stringify(sub), 'in', String(s).slice(-400));
const g = (s, ks) => ks.split(' ').map(k => String(s.get(k)));
const sims = [];
const set = async (s, attrs) => { Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); };
const start = async (dice = [], attrs = {}) => { const s = makeSim(HTML, { dice }); sims.push(s); s.open(); await s.settle(); await set(s, attrs); return s; };
const click = async (s, b, row) => { const n = s.rolls.length; s.click(b, row); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const rows = (s, sec) => [...new Set([...s.attrs.keys()].map(k => (k.match(new RegExp(`^repeating_${sec}_([^_]+)_`)) || [])[1]).filter(Boolean))].map(id => `repeating_${sec}_${id}`);
const res = r => [r.computed.st, r.computed.nm, r.computed.ach];
const looks = r => Array.from({ length: 12 }, (_, i) => r.computed[`s${i + 1}`]).join('').replace(/0+$/, '');
const START = { talent: 5, connection: 5, implant: 4, weapon: 4, iweapon: 2, plating: 1, vehicle: 2, carry: 4, own: 4 }, SEC = Object.keys(START);
const W0 = 'repeating_weapon_-exm0', W1 = 'repeating_weapon_-exm1';
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new rows', SEC.map(x => rows(s, x).length), Object.values(START));
  eq('new sheet is empty but for the fixed skill bases and the one death box', [...s.attrs.entries()].filter(([k, v]) => v !== '' && !/^(sheet_version|death_max|skill_[a-z]+_(base|rate|crit))$/.test(k)), []);
  s.open(); await s.settle(); eq('opened again: no more rows', SEC.map(x => rows(s, x).length), Object.values(START));
  for (const x of SEC) await click(s, `add${x}`); eq('plus buttons', SEC.map(x => rows(s, x).length), Object.values(START).map(n => n + 1));
  eq('no placeholder / table / svg / page tags', [/placeholder=/, /<table/i, /<svg/i, /<(html|head|body)[\s>]/i].map(x => x.test(HTML)), [false, false, false, false]);
  eq('one script, no unfilled marks', [(HTML.match(/<script/g) || []).length, /@[A-Z]+[\d]*(-->|\*\/)/.test(HTML)], [1, false]);
  const FIX = BODY.replace(/<fieldset[\s\S]*?<\/fieldset>/g, '');
  const acts = h => [...h.matchAll(/<button type="action"[^>]*name="act_([^"]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons: names and titles', acts(BODY).filter(a => !a[1] || !/^[a-z0-9]+$/.test(a[0])), []); eq('no button twice (rows aside)', acts(FIX).length, new Set(acts(FIX).map(a => a[0])).size);
  const names = [...FIX.matchAll(/<(?:input type="(?!hidden)[a-z]+"|select|textarea)[^>]*name="attr_([^"]+)"/g)].map(m => m[1]);
  eq('no field twice', names.filter((n, i) => names.indexOf(n) !== i), []);
  eq('every field has a title', [...BODY.matchAll(/<(?:input type="(?!hidden)[a-z]+"|select|textarea)([^>]*)>/g)].filter(m => !/title="[^"]+"/.test(m[1]) && !/type="checkbox"/.test(m[0])).length, 0);
  // 단추마다 듣는 곳이 있고, 없는 단추를 기다리는 곳은 없다
  const heard = new Set(); require('vm').runInNewContext(HTML.match(/<script type="text\/worker">([\s\S]*?)<\/script>/)[1], { on: ev => ev.split(/\s+/).forEach(e => heard.add(e)), console });
  const all = [...acts(FIX).map(a => `clicked:${a[0]}`), ...[...BODY.matchAll(/<fieldset class="repeating_([a-z]+)">([\s\S]*?)<\/fieldset>/g)].flatMap(m => acts(m[2]).map(a => `clicked:repeating_${m[1]}:${a[0]}`))];
  eq('every button is heard, nothing else', [all.filter(a => !heard.has(a)), [...heard].filter(e => /^clicked:/.test(e) && !all.includes(e))], [[], []]);

  // ── 화면 · 네모
  s = await start(); await click(s, 'tabgear'); eq('gear tab', g(s, 'screen'), ['gear']); await click(s, 'tabcharacter'); eq('character tab', g(s, 'screen'), ['character']);
  await click(s, 'heavy3'); eq('three', g(s, 'heavy'), ['3']); await click(s, 'heavy3'); eq('one back', g(s, 'heavy'), ['2']);
  await set(s, { body: '6' }); eq('heavy max', g(s, 'heavy_max'), ['2']); await click(s, 'heavy5'); eq('over the max does nothing', g(s, 'heavy'), ['2']); await click(s, 'heavy1'); await click(s, 'heavy1'); eq('none', g(s, 'heavy'), ['0']);
  await click(s, 'death1'); eq('death', g(s, 'death'), ['1']);
  s = await start([], HERO); await click(s, 'shot4', W1); eq('shots of that row only', g(s, `${W1}_shots ${W0}_shots`), ['4', '']); await click(s, 'shot9', W1); eq('over the magazine', g(s, `${W1}_shots`), ['4']); await click(s, 'shot4', W1); eq('one back', g(s, `${W1}_shots`), ['3']);

  // ── 계산 (끝수 버림)
  s = await start([], HERO);
  eq('ability rates', g(s, 'body_rate sense_rate intellect_rate will_rate charm_rate'), ['70', '60', '45', '50', '40']);
  eq('gauges', g(s, 'fatigue_max light_max heavy_max fatal_max death_max'), ['5', '7', '4', '3', '1']);
  eq('skills', ['gun', 'dodge', 'menace', 'athletics', 'observe', 'negotiate', 'investigate', 'lock'].map(k => g(s, `skill_${k}_base skill_${k}_rate skill_${k}_crit`).join('/')), ['30/65/13', '30/60/12', '30/30/6', '42/52/10', '36/36/7', '24/24/4', '27/27/5', '10/10/2']);
  eq('totals: carried weapon + armor + implants', g(s, 'total_cut total_shot total_shock total_burn total_cold total_volt total_act'), ['3', '3', '3', '1', '3', '0', '-2']);
  eq('action 13 − 2', g(s, 'action grade_total'), ['11', '1']);
  await set(s, { [`${W1}_equipped`]: '1', [`${W1}_shock`]: '4', [`${W1}_act`]: '-3' }); eq('second weapon in hand', g(s, 'total_shock total_act action'), ['7', '-5', '8']);
  await set(s, { [`${W1}_equipped`]: '0', action_mod: '2' }); eq('put away', g(s, 'total_shock action'), ['3', '13']);
  s.remove('repeating_plating_-exm0'); await s.settle(); eq('row removed', g(s, 'total_shock'), ['1']);
  await set(s, { heavy_mod: '-9', light_mod: '2' }); eq('gauge mods', g(s, 'heavy_max light_max'), ['0', '9']);

  // ── 판정: 성공률 65, C값 13
  const gun = async (d, more = {}) => { const t = await start([d], { ...HERO, ...more }); return [await click(t, 'sgun'), t]; };
  [r] = await gun(65); has('computed first', r.macro, '&{template:gardenorder} {{d1=[[0]]}}'); has('macro', r.macro, '{{ds=[[1d100]]}} {{title=총기 판정}} {{who=레인코트}} {{sub=기능}} {{rate=65%}} {{crit=13}} {{res=D100}}');
  for (const [d, w] of [[1, '크리티컬'], [13, '크리티컬'], [14, '성공'], [65, '성공'], [66, '실패'], [95, '실패'], [96, '펌블'], [100, '펌블']]) { [r] = await gun(d); eq(`65%: ${d}`, res(r), [w === '성공' || w === '크리티컬' ? 1 : 2, w, String(d)]); }
  [r, s] = await gun(98, { mod_rate: '40' }); has('mod', r.macro, '{{rate=105%}} {{crit=21}} {{mod=+40}}'); eq('98 at 105%', res(r), [1, '성공', '98']); eq('fields cleared', g(s, 'mod_rate mod_crit repeat'), ['', '', '']);
  [r] = await gun(99, { mod_rate: '40' }); eq('99 at 105%', res(r), [2, '펌블', '99']);
  [r] = await gun(21, { mod_rate: '40', repeat: '2' }); has('repeat', r.macro, '{{rate=52%}} {{crit=21}} {{mod=+40}} {{rep=2회}}'); eq('critical from the undivided rate', res(r), [1, '크리티컬', '21']);
  [r, s] = await gun(21, { repeat: '2' }); has('below 50%', r.macro, '{{wound=연속 공격 불가}}'); eq('no roll, field stays', [r.macro.includes('1d100'), g(s, 'repeat')], [false, ['2']]);
  [r] = await gun(1, { mod_rate: '-200' }); has('never below 0', r.macro, '{{rate=0%}} {{crit=1}}'); eq('01 is always critical', res(r), [1, '크리티컬', '1']);
  [r] = await gun(15, { mod_crit: '2' }); has('crit mod', r.macro, '{{crit=15}}'); eq('crit mod', res(r), [1, '크리티컬', '15']);
  s = await start([50], HERO); r = await click(s, 'rbody'); has('ability', r.macro, '{{title=신체 판정}} {{who=레인코트}} {{sub=능력치}} {{rate=70%}} {{crit=14}}');
  s = await start([5]); r = await click(s, 'swill'); r = await click(s, 'smenace'); eq('empty sheet still rolls', res(r), [2, '실패', '5']);

  // ── 선제치 · 부상표
  s = await start([8], HERO); r = await click(s, 'initiative'); has('initiative', r.macro, '{{ds=[[1d10]]}} {{title=선제치}} {{who=레인코트}} {{plus=+ 11}} {{res=합계}} {{dice=1}}'); eq('8 + 11', [res(r), looks(r)], [[0, 0, '19'], '1']);
  s = await start([], { ...HERO, wound_damage: '13' }); r = await click(s, 'wound'); has('wound', r.macro, '{{title=출혈}} {{who=레인코트}} {{sub=부상표 · 절단 13}} {{wound=경상 3 · DOT: 경상 1}}'); eq('cleared', g(s, 'wound_damage'), ['']);
  eq('nothing typed, no card', await click(s, 'wound'), null);
  s = await start([], { ...HERO, wound_damage: '13', soul_encoder: '1', wound_type: '작열' }); r = await click(s, 'wound'); has('soul', r.macro, '{{sub=소울 인코더 부상표 · 작열 13}}');
  eq('tables', Object.values(WOUND).flatMap(t => Object.values(t)).map(l => [l.every((x, i) => !i || x[0] > l[i - 1][0]), l[l.length - 1][0] >= 999, l.every(x => x[1] && x[2] && !/\s\s|^\s|\s$/.test(x[1] + x[2]))].join()), Array(12).fill('true,true,true'));

  // ── 장비
  s = await start([20], HERO); r = await click(s, 'atk', W0); has('attack', r.macro, '{{title=접이식 우산 창}} {{who=레인코트}} {{sub=근접 무기}} {{rate=30%}}'); eq('attack', res(r), [1, '성공', '20']);
  s = await start([1, 3], HERO); r = await click(s, 'dmg', W0); has('damage', r.macro, '{{ds=[[2d6]]}} {{title=접이식 우산 창}} {{who=레인코트}} {{sub=대미지}} {{type=절단}} {{power=2D6+7}} {{plus=+ 7}} {{res=대미지}} {{dice=1}}'); eq('1 + 3 + 7', [res(r), looks(r)], [[0, 0, '11'], '11']);
  for (const [w, macro, total] of [['3D10-2', '[[3d10]]', '10'], ['d6', '[[1d6]]', '3'], ['5', '[[0]]', '5'], ['1d6 + 1d6 − 9', '[[2d6]]', '0'], ['2D+1', '[[2d6]]', '8']]) { s = await start([3, 4, 5], { ...HERO, [`${W1}_power`]: w }); r = await click(s, 'dmg', W1); has(`power ${w}`, r.macro, `{{ds=${macro}}}`); eq(`total ${w}`, r.computed.ach, total); }
  for (const w of ['신체+2', '1D6+1D10', '99D6', '1D6*2']) { s = await start([], { ...HERO, [`${W1}_power`]: w }); r = await click(s, 'dmg', W1); has(`cannot read ${w}`, r.macro, `{{power=${w}}}`); ok(!r.macro.includes('{{ds='), `no dice ${w}`); }
  s = await start([], HERO);
  r = await click(s, 'say', W0); has('say', r.macro, '{{title=접이식 우산 창}} {{who=레인코트}} {{sub=장비품}} {{kind=창}} {{type=절단}} {{power=2D6+7}} {{target=단일}} {{range=근접}} {{act=−1}} {{suppress=1}} {{skill=근접 무기}} {{text=펼치면 방패}}');
  r = await click(s, 'say', 'repeating_plating_-exm0'); has('plating', r.macro, '{{sub=임플란트 장갑}} {{act=0}} {{text=방어력 절단 1 · 총탄 1 · 충격 2}}');
  r = await click(s, 'sayarmor'); has('armor', r.macro, '{{title=방수 재킷}} {{who=레인코트}} {{sub=방어구}} {{act=−1}} {{text=방어력 절단 2 · 총탄 2 · 충격 1 · 작열 1 · 냉각 3 / 소매가 길다}}');
  r = await click(s, 'say', 'repeating_talent_-exm0'); has('talent', r.macro, '{{title=소나기}} {{who=레인코트}} {{sub=특기}} {{text=한 장면 동안 비를 부른다}}');
  r = await click(s, 'atk', 'repeating_iweapon_-exm0'); has('implant weapon', r.macro, '{{title=손목 와이어}} {{who=레인코트}} {{sub=원거리 무기}}');
  await set(s, { 'repeating_talent_-exm1_effect': '{{이상}} [[1d6]]' }); r = await click(s, 'say', 'repeating_talent_-exm1'); has('unsafe text', r.macro, '{{text=｛｛이상｝｝ [ [1d6] ]}}');
  eq('empty rows stay silent', [await click(s, 'say', 'repeating_talent_-exm3'), await click(s, 'dmg', 'repeating_weapon_-exm2'), await click(s, 'atk', 'repeating_weapon_-exm2')], [null, null, null]);

  // ── 매크로의 칸은 모두 틀에 있다
  const known = new Set([...TPL.matchAll(/\{\{(?:[#^/])?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/g)].map(m => m[1])), used = new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...used].filter(k => !known.has(k) && k !== 'ds'), []);
  eq('cards are balanced', TPL.split('{{#').length, TPL.split('{{/').length);
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`pass ${pass} · fail ${fail}`); process.exit(fail ? 1 : 0);
})();
