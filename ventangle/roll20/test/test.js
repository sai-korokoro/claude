// 벤탱글 시트 워커 시험: node ventangle/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/ventangle.html'), 'utf8'), [HERO] = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8')).map(x => x.attrs);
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
const START = { custom1: 3, custom2: 3, custom3: 3, custom4: 3, power: 3, wear: 3, contact: 2, item: 2 }, SEC = Object.keys(START);
const W0 = 'repeating_weapon_-exm0', T0 = 'repeating_talent_-exm0', D0 = 'repeating_dasein_-exm0', D3 = 'repeating_dasein_-exm3';
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new rows', SEC.map(x => rows(s, x).length), Object.values(START));
  eq('new sheet is empty', [...s.attrs.entries()].filter(([k, v]) => v !== '' && !['sheet_version', 'fumble', 'special'].includes(k)), []);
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
  const all = [...acts(FIX).map(a => `clicked:${a[0]}`), ...[...BODY.matchAll(/<fieldset class="repeating_([a-z0-9]+)">([\s\S]*?)<\/fieldset>/g)].flatMap(m => acts(m[2]).map(a => `clicked:repeating_${m[1]}:${a[0]}`))];
  eq('every button is heard, nothing else', [all.filter(a => !heard.has(a)), [...heard].filter(e => /^clicked:/.test(e) && !all.includes(e))], [[], []]);

  // ── 계산
  s = await start([], HERO);
  eq('made values', g(s, 'pride_max fumble special interest keep_level keep_weapon keep_gear keep_total'), ['16', '3', '12', '12', '30', '5', '27', '62']);
  await set(s, { debt: '121', bs: '4', special_mod: '-2' }); eq('interest rounds up, BS and special', g(s, 'interest fumble special'), ['13', '6', '10']);
  const C = 'repeating_custom2_-exm1', E0 = 'repeating_wear_-exm0';
  await set(s, { [`${C}_price`]: '100' }); eq('price fills the upkeep', g(s, `${C}_upkeep keep_gear`), ['10', '37']);
  await set(s, { [`${C}_price`]: '200' }); eq('and follows it', g(s, `${C}_upkeep keep_gear`), ['20', '47']);
  await set(s, { [`${E0}_upkeep`]: '0' }); eq('upkeep by hand', g(s, 'keep_gear'), ['42']); await set(s, { [`${E0}_price`]: '80' }); eq('stays by hand', g(s, `${E0}_upkeep keep_gear`), ['0', '42']);
  await set(s, { [`${C}_price`]: '' }); eq('price cleared', g(s, `${C}_upkeep keep_gear`), ['', '22']);
  s.remove('repeating_wear_-exm1'); await s.settle(); eq('row removed', g(s, 'keep_gear'), ['12']);
  await click(s, 'more'); eq('weapons 3 and 4', g(s, 'more_weapons'), ['1']); await click(s, 'more'); eq('and back', g(s, 'more_weapons'), ['']);

  // ── 카르마 판정
  const K = r => [r.computed.nm, r.computed.ach, r.computed.st, r.computed.kn, r.computed.cf ? r.computed.cr : '', r.computed.lf ? r.computed.ln : ''].join('|');
  s = await start([3, 4, 2], HERO); r = await click(s, 'karmainfo'); has('computed first', r.macro, '&{template:ventangle} {{d1=[[0]]'); has('macro', r.macro, '{{ds=[[2d6]]}} {{fd=[[1d6]]}} {{title=정보 판정}} {{who=네온 까마귀}} {{sub=카르마 판정}} {{target=4}} {{karma=4}} {{mod=+1}} {{plus=+ 1}} {{dice=1}}');
  eq('success, credit, karma up', [K(r), ...g(s, 'karma')], ['성공|8|1|5|+1|', '5']);
  const karma = async (dice, attrs, act = 'karmamove') => { s = await start(dice, { ...HERO, bs: '', ...attrs }); r = await click(s, act); return [K(r), ...g(s, 'karma')].join(' '); };
  eq('equal is a success', await karma([1, 3, 1], {}), '성공|4|1|5|| 5'); eq('short', await karma([1, 2, 1], {}), '실패|3|3|5|| 5');
  eq('fumble', await karma([1, 1, 4], {}), '펌블|2|2|5||프라이드 대미지 4점 5'); eq('special: karma stays', await karma([6, 6, 1], {}), '스페셜|12|1|4|| 4');
  eq('fumble before special', await karma([5, 6, 2], { bs: '9' }), '펌블|11|2|5||프라이드 대미지 2점 5');
  eq('karma stops at ten', await karma([3, 3, 1], { karma: '10' }), '실패|6|3|10|| 10'); eq('blank karma uses the base', await karma([1, 2, 1], { karma: '' }), '성공|3|1|3|| 3');
  eq('no credit for 7 or less', await karma([3, 4, 1], {}, 'karmatalk'), '성공|7|1|5|| 5'); eq('no credit for the others', await karma([5, 6, 1], {}, 'karmaluck'), '성공|11|1|5|| 5');
  s = await start([2, 5, 1, 5, 1], { ...HERO, next_advantage: '9', next_mod: '-1' }); r = await click(s, 'karmamove'); has('advantage: only what you have', r.macro, '{{ds=[[4d6]]}}'); has('shown', r.macro, '{{mod=−1}} {{adv=2}} {{plus=− 1}}');
  eq('best two', [K(r), looks(r)], ['성공|9|1|5||', '2121']); eq('used up', g(s, 'advantage next_advantage next_mod'), ['0', '', '']);
  s = await start([], { ...HERO, advantage: '40', next_advantage: '40' }); r = await click(s, 'karmamove'); has('at most 20 dice', r.macro, '{{ds=[[20d6]]}}'); eq('the rest stays', g(s, 'advantage'), ['22']);

  // ── 레벨 판정
  const L = r => [r.computed.nm, r.computed.ach, r.computed.st, r.computed.lf ? r.computed.ln : ''].join('|');
  const level = async (dice, attrs = {}, act = 'attack1') => { s = await start([...dice, 1], { ...HERO, bs: '', ...attrs }); r = await click(s, act); return L(r); };
  eq('no target', await level([3, 4]), '판정치|11|3|기절 대미지 2점'); has('level macro', r.macro, '{{title=블레이드}} {{who=네온 까마귀}} {{sub=레벨 판정}} {{level=3}} {{mod=+1}} {{plus=+ 4}} {{dice=1}}');
  eq('higher', await level([3, 4], { next_target: '10' }), '성공|11|1|기절 대미지 2점'); eq('the same', await level([3, 4], { next_target: '11' }), '같은 값|11|3|'); eq('lower', await level([3, 4], { next_target: '12' }), '실패|11|3|');
  eq('gap 4', await level([3, 4], { next_target: '7' }), '성공|11|1|기절 대미지 2점'); eq('gap 5', await level([3, 4], { next_target: '6' }), '성공|11|1|기절 대미지 4점 (갭 보너스 +2)');
  eq('target 0 counts', await level([1, 2], { next_target: '0' }), '성공|7|1|기절 대미지 4점 (갭 보너스 +2)');
  eq('all three', await level([6, 6], { next_target: '8', next_foe_fumble: '1' }), '스페셜|16|1|기절 대미지 8점 (스페셜 +2, 상대 펌블 +2, 갭 보너스 +2)'); eq('switches off again', g(s, 'next_target next_foe_fumble next_ambush'), ['', '0', '0']);
  eq('special below the target', await level([6, 6], { next_target: '30' }), '스페셜|16|1|기절 대미지 4점 (스페셜 +2)'); eq('fumble', await level([1, 1], { next_target: '0' }), '펌블|6|2|');
  eq('weapon special', await level([5, 6], {}, 'attack2'), '스페셜|14|1|기절 대미지 4점 (스페셜 +2)'); eq('ambush', await level([3, 4], { next_ambush: '1' }), '판정치|13|3|기절 대미지 2점');
  eq('no damage written', await level([3, 4], {}, 'attack3'), '판정치|10|3|'); has('no name', r.macro, '{{title=무기 3}}');

  // ── 리로드
  s = await start([1, 2, 1, 6, 6, 1, 3, 3, 1], { ...HERO, bs: '', reload: '2' }); eq('nothing to reroll', await click(s, 'reroll'), null); eq('and nothing is spent', g(s, 'reload'), ['2']);
  await click(s, 'karmamove'); eq('first', g(s, 'karma'), ['5']); r = await click(s, 'reroll'); has('reroll', r.macro, '{{sub=카르마 판정 · 리로드}} {{target=4}}'); eq('special takes the karma back', [K(r), ...g(s, 'karma reload')], ['스페셜|12|1|4||', '4', '1']);
  r = await click(s, 'reroll'); eq('again from the same karma', [K(r), ...g(s, 'karma reload')], ['성공|6|1|5||', '5', '0']); eq('no reload left', await click(s, 'reroll'), null);
  s = await start([1, 2, 5, 1, 4, 4, 4, 1], { ...HERO, next_advantage: '1', next_target: '9', next_foe_fumble: '1' }); await click(s, 'attack1'); r = await click(s, 'reroll'); has('same dice', r.macro, '{{ds=[[3d6]]}}'); eq('same conditions', [L(r), ...g(s, 'advantage')], ['성공|12|1|기절 대미지 4점 (상대 펌블 +2)', '1']);

  // ── 채팅으로
  s = await start([], HERO); r = await click(s, 'say1'); has('weapon', r.macro, '{{title=블레이드}} {{who=네온 까마귀}} {{sub=무기}} {{range=제로 레인지}} {{damage=기절 2}} {{text=레인지 플러스 / 균형추: 레벨 판정 +1 / 접이식 자루}}');
  r = await click(s, 'say', 'repeating_power_-exm1'); has('power', r.macro, '{{title=두 번째 숨}} {{who=네온 까마귀}} {{sub=파워}} {{kind=기프트}} {{text=세션을 시작할 때 리로드 1점}}');
  r = await click(s, 'say', 'repeating_contact_-exm0'); has('contact', r.macro, '{{sub=인맥}} {{kind=정보상}} {{relation=오래된 단골}}'); r = await click(s, 'say', 'repeating_item_-exm0'); has('item', r.macro, '{{sub=아이템}} {{count=2}}'); r = await click(s, 'say', 'repeating_wear_-exm0'); has('wear', r.macro, '{{sub=웨어}} {{text=은밀 +1}}');
  await set(s, { weapon2_name: '{{이상}} [[1d6]]' }); r = await click(s, 'say2'); has('unsafe text', r.macro, '{{title=｛｛이상｝｝ [ [1d6] ]}}');
  eq('empty rows stay silent', [await click(s, 'say3'), await click(s, 'say', 'repeating_wear_-exm2')], [null, null]);

  // ── 매크로의 칸은 모두 틀에 있다
  const known = new Set([...TPL.matchAll(/\{\{(?:[#^/])?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/g)].map(m => m[1])), used = new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...used].filter(k => !known.has(k) && !['ds', 'fd'].includes(k)), []);
  eq('cards are balanced', TPL.split('{{#').length, TPL.split('{{/').length);
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`pass ${pass} · fail ${fail}`); process.exit(fail ? 1 : 0);
})();
