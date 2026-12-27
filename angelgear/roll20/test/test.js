// 엔젤기어 시트 워커 시험: node angelgear/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/angelgear.html'), 'utf8'), [HERO] = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8')).map(x => x.attrs);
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
const looks = r => Array.from({ length: 20 }, (_, i) => r.computed[`s${i + 1}`]).join('').replace(/0+$/, '');
const START = { dasein: 7, weapon: 3, talent: 4, vehicle: 3 }, SEC = Object.keys(START);
const W0 = 'repeating_weapon_-exm0', T0 = 'repeating_talent_-exm0', D0 = 'repeating_dasein_-exm0', D3 = 'repeating_dasein_-exm3';
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new rows', SEC.map(x => rows(s, x).length), Object.values(START));
  eq('new sheet is empty', [...s.attrs.entries()].filter(([k, v]) => v !== '' && k !== 'sheet_version'), []);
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

  // ── 화면 · 레벨
  s = await start(); await click(s, 'tabgear'); eq('gear tab', g(s, 'screen'), ['gear']); await click(s, 'tabcharacter'); eq('character tab', g(s, 'screen'), ['character']);
  await click(s, 'lvshoot3'); eq('level 3', g(s, 'skill_shoot'), ['3']); await click(s, 'lvshoot3'); eq('one back', g(s, 'skill_shoot'), ['2']); await click(s, 'lvshoot1'); await click(s, 'lvshoot1'); eq('never below 1', g(s, 'skill_shoot'), ['1']); await click(s, 'lvfree25'); eq('free skill', g(s, 'skill_free2'), ['5']);
  s = await start([], HERO); await click(s, 'lv4', D3); eq('dasein level of that row only', g(s, `${D3}_level ${D0}_level`), ['4', '3']); await click(s, 'lv1', D3); await click(s, 'lv1', D3); eq('row level stays 1', g(s, `${D3}_level`), ['1']);

  // ── 계산
  s = await start([], HERO);
  eq('hp 6+10 · action (9+8)/2 · move', g(s, 'hp_max action move dash'), ['16', '8', '13', '26']);
  eq('ride: vehicle + own + navigator', g(s, 'sum_body sum_sense sum_reason sum_spirit action_ride'), ['10', '14', '11', '13', '12']);
  eq('vehicle totals', g(s, 'sub_armor sum_armor sum_upkeep sum_hdp sum_carry sum_move sum_dash'), ['9', '11', '2', '4', '4', '30', '80']);
  eq('hit totals', g(s, `${W0}_hit_total repeating_weapon_-exm1_hit_total repeating_weapon_-exm2_hit_total`), ['10', '5', '']);
  await set(s, { riding: '1', etc_sense: '-1' }); eq('riding', g(s, `${W0}_hit_total sum_sense action_ride`), ['14', '13', '12']); await set(s, { riding: '0' }); eq('on foot', g(s, `${W0}_hit_total`), ['10']);
  s.remove('repeating_vehicle_-exm1'); await s.settle(); eq('part removed', g(s, 'sum_armor sum_move'), ['10', '20']);
  s = await start(); const at = async n => { await set(s, { agape_peak: '' }); await set(s, { agape: String(n) }); return g(s, 'agape_step dasein_bonus dasein_max agape_peak').join(' '); };
  for (const [n, w] of [[540, '0 +0 1'], [550, '0 +0 1'], [551, '1 +1 2'], [560, '2 +2 2'], [561, '2 +2 3'], [574, '4 +4 3'], [575, '4 +4 4'], [664, '26 +26 4'], [665, '27 +27 4'], [666, '27 +27 4'], [667, '28 천사화 4']]) eq(`agape ${n}`, await at(n), `${w} ${n}`);
  await set(s, { agape: '600' }); eq('sublimation keeps the peak', g(s, 'agape_peak dasein_bonus'), ['667', '천사화']); await set(s, { agape_peak: '600' }); eq('peak can be corrected', g(s, 'dasein_bonus'), ['+8']);

  // ── 판정
  s = await start([1, 3, 4, 6, 3, 5, 2, 6, 6], HERO); r = await click(s, 'rshoot'); has('computed first', r.macro, '&{template:angelgear} {{d1=[[0]]}}'); has('macro', r.macro, '{{ds=[[9d6]]}} {{title=사격 판정}} {{who=유리아 벨}} {{sub=감각}} {{pool=9}} {{level=3}} {{res=성공 수}} {{dice=1}}');
  eq('3 or less counts', [res(r), looks(r)], [[1, '성공', '4'], '112212122']);
  s = await start([6, 6, 6], { ...HERO, mod_pool: '-6', mod_success: '1', mod_diff: '2' }); r = await click(s, 'rshoot'); has('mods', r.macro, '{{sub=감각 · 난이도 2}} {{pool=3}} {{level=3}} {{plus=+ 1}}'); eq('short of the difficulty', res(r), [2, '실패', '1']); eq('fields cleared', g(s, 'mod_pool mod_success mod_diff'), ['', '', '']);
  s = await start([6, 6, 1], { ...HERO, mod_pool: '-6', mod_diff: '1' }); r = await click(s, 'rshoot'); eq('reaches the difficulty', res(r), [1, '성공', '1']);
  s = await start([6], { ...HERO, mod_pool: '-8' }); r = await click(s, 'rshoot'); eq('none', res(r), [2, '실패', '0']);
  s = await start([], { ...HERO, mod_pool: '-50', mod_success: '-2' }); r = await click(s, 'rshoot'); has('no dice', r.macro, '{{ds=[[0]]}}'); eq('minus', res(r), [2, '실패', '−2']);
  s = await start([], { ...HERO, mod_success: '91' }); r = await click(s, 'rshoot'); eq('gospel at 100', res(r), [1, '복음 발생', '100']); s = await start([], { ...HERO, mod_success: '90' }); r = await click(s, 'rshoot'); eq('99', res(r), [1, '성공', '99']);
  s = await start([], { ...HERO, riding: '1' }); r = await click(s, 'rshoot'); has('riding', r.macro, '{{pool=14}} {{level=3}} {{ride=○}}'); eq('riding stays', g(s, 'riding'), ['1']); r = await click(s, 'rtactics'); has('rank does not ride', r.macro, '{{sub=계급}} {{pool=2}} {{level=1}} {{res='); ok(!r.macro.includes('{{ride='), 'no ride mark');
  s = await start([1, 1, 1, 2, 5, 5, 6], { ...HERO, mod_pool: '12' }); s.dice.push(...Array(14).fill(4)); r = await click(s, 'rshoot'); eq('more than twenty are grouped', [[1, 2, 3, 4, 5, 6].map(i => `${r.computed[`g${i}`]}x${r.computed[`c${i}`]}`).join(' '), looks(r), r.computed.ach], ['1x3 1x1 0x0 2x14 2x2 2x1', '', '4']);
  s = await start([], { ...HERO, mod_pool: '500' }); r = await click(s, 'rshoot'); has('at most 100 dice', r.macro, '{{ds=[[100d6]]}}');
  s = await start([1, 4]); r = await click(s, 'rshoot'); has('empty sheet', r.macro, '{{pool=0}} {{level=1}}'); eq('free skill without a name', await click(s, 'rfree1'), null);
  s = await start([1, 2], { ...HERO, free1_name: '낚시', skill_free1: '2', [`${W0}_skill`]: '추가 기능 1' }); eq('free skill in a weapon', g(s, `${W0}_hit_total`), ['3']); r = await click(s, 'rfree1'); has('free skill', r.macro, '{{title=낚시 판정}} {{who=유리아 벨}} {{sub=계급}} {{pool=2}} {{level=2}}'); r = await click(s, 'say', W0); has('its own name', r.macro, '{{skill=낚시}}');

  // ── 무장 · 특기 · 다자인 · 오그먼트
  s = await start([], HERO); r = await click(s, 'atk', W0); has('attack', r.macro, '{{ds=[[10d6]]}} {{title=우편용 신호총}} {{who=유리아 벨}} {{sub=사격}} {{pool=10}} {{level=3}} {{power=12}} {{versus=+4}}');
  r = await click(s, 'roll', T0); has('talent', r.macro, '{{ds=[[11d6]]}} {{title=구름 가르기}} {{who=유리아 벨}} {{sub=사격 · 난이도 3}} {{pool=11}} {{level=3}} {{agape=5}}');
  await set(s, { mod_diff: '9' }); r = await click(s, 'roll', T0); has('typed difficulty first', r.macro, '난이도 9');
  r = await click(s, 'say', W0); has('say weapon', r.macro, '{{title=우편용 신호총}} {{who=유리아 벨}} {{sub=무장}} {{kind=사격}} {{skill=사격}} {{slot=오른손}} {{hit=1}} {{power=12}} {{versus=+4}} {{range=200m}} {{text=불빛이 멀리서도 보인다}}');
  r = await click(s, 'say', T0); has('say talent', r.macro, '{{sub=특기}} {{timing=행동}} {{skill=사격}} {{mod=2}} {{difficulty=3}} {{target=단일}} {{range=시야}} {{agape=5}}');
  r = await click(s, 'sayaugment1'); has('augment', r.macro, '{{title=종소리 신호}} {{who=유리아 벨}} {{sub=오그먼트}} {{timing=셋업}} {{text=들은 아군의 행동치 +2}}');
  await set(s, { augment2_name: '{{이상}} [[1d6]]' }); r = await click(s, 'sayaugment2'); has('unsafe text', r.macro, '{{title=｛｛이상｝｝ [ [1d6] ]}}');
  eq('empty rows stay silent', [await click(s, 'sayaugment3'), await click(s, 'say', 'repeating_talent_-exm3'), await click(s, 'atk', 'repeating_weapon_-exm2'), await click(s, 'roll', 'repeating_talent_-exm3')], [null, null, null, null]);
  for (const [a, b, w] of [[1, 1, '호기심'], [2, 6, '신뢰'], [4, 3, '모멸'], [6, 6, '지배']]) { s = await start([a, b], HERO); r = await click(s, 'emotion', D3); has('emotion macro', r.macro, '{{ds=[[2d6]]}} {{title=감정표}} {{who=유리아 벨}} {{emo=1}} {{dice=1}}'); eq(`emotion ${a}${b}`, [r.computed.nm, looks(r), g(s, `${D3}_emotion ${D0}_emotion`)], [w, '33', [w, '신뢰']]); }

  // ── 매크로의 칸은 모두 틀에 있다
  const known = new Set([...TPL.matchAll(/\{\{(?:[#^/])?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/g)].map(m => m[1])), used = new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...used].filter(k => !known.has(k) && k !== 'ds'), []);
  eq('cards are balanced', TPL.split('{{#').length, TPL.split('{{/').length);
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`pass ${pass} · fail ${fail}`); process.exit(fail ? 1 : 0);
})();
