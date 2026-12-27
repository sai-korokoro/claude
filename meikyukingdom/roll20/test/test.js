// 미궁 킹덤 시트 워커 시험: node meikyukingdom/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/meikyukingdom.html'), 'utf8'), [HERO, KING] = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8')).map(x => x.attrs);
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const ok = (good, ...msg) => { good ? pass++ : fail++; if (!good) console.log('FAIL', ...msg); };
const eq = (name, got, want) => ok(JSON.stringify(got) === JSON.stringify(want), name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want));
const has = (name, s, sub) => ok(String(s).includes(sub), name, '— missing', JSON.stringify(sub), 'in', String(s).slice(-400));
const g = (s, ks) => ks.split(' ').map(k => String(s.get(k)));
const sims = [];
const set = async (s, attrs) => { Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); };
const start = async (dice = [], attrs = {}) => { const s = makeSim(HTML, { dice }); sims.push(s); s.open(); await s.settle(); await set(s, attrs); return s; };
const click = async (s, b) => { const n = s.rolls.length; s.click(b); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const rows = (s, sec) => [...new Set([...s.attrs.keys()].map(k => (k.match(new RegExp(`^repeating_${sec}_([^_]+)_`)) || [])[1]).filter(Boolean))].map(id => `repeating_${sec}_${id}`);
const res = r => [r.computed.st, r.computed.nm, r.computed.ach, r.computed.xt];
const looks = (r, n) => Array.from({ length: n }, (_, i) => r.computed[`s${i + 1}`]).join('');
const SEC = ['person', 'lander', 'talent', 'monster', 'land'];
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new rows', SEC.map(x => rows(s, x).length), [8, 5, 5, 5, 5]);
  eq('new sheet is empty', [...s.attrs.entries()].filter(([k, v]) => v !== '' && k !== 'sheet_version').length, 0);
  s.open(); await s.settle(); eq('opened again: no more rows', SEC.map(x => rows(s, x).length), [8, 5, 5, 5, 5]);
  for (const x of SEC) await click(s, `add${x}`); eq('plus buttons', SEC.map(x => rows(s, x).length), [9, 6, 6, 6, 6]);
  eq('no placeholder / table / svg / page tags', [/placeholder=/, /<table/i, /<svg/i, /<(html|head|body)[\s>]/i].map(x => x.test(HTML)), [false, false, false, false]);
  eq('one script, no unfilled marks', [(HTML.match(/<script/g) || []).length, /@[A-Z]+[\d]*(-->|\*\/)/.test(HTML)], [1, false]);
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([^"]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons: names · titles · no repeats', [acts.length, acts.filter(a => !a[1] || !/^[a-z0-9]+$/.test(a[0])).length, new Set(acts.map(a => a[0])).size], [56, 0, 56]);
  const JS = HTML.slice(HTML.indexOf('text/worker')); // 화면의 칸 이름은 한 번씩만 (같이 보여 주는 거울은 빼고)
  const names = [...BODY.matchAll(/<(?:input type="(?!hidden)[a-z]+"|select|textarea)[^>]*name="attr_([^"]+)"/g)].map(m => m[1]), twice = names.filter((n, i) => names.indexOf(n) !== i);
  eq('no field twice (row fields aside)', [...new Set(twice)], ['name', 'job']);
  eq('every field has a title', [...BODY.matchAll(/<(?:input type="(?!hidden)[a-z]+"|select|textarea)([^>]*)>/g)].filter(m => !/title="[^"]+"/.test(m[1]) && !/type="checkbox"/.test(m[0])).length, 0);

  // ── 화면 · 훈장 · 감정
  s = await start(); await click(s, 'tabkingdom'); eq('kingdom tab', g(s, 'screen'), ['kingdom']); await click(s, 'tabcharacter'); eq('character tab', g(s, 'screen'), ['character']);
  await click(s, 'medal3'); eq('three medals', g(s, 'medals'), ['3']); await click(s, 'medal3'); eq('one back', g(s, 'medals'), ['2']); await click(s, 'medal1'); await click(s, 'medal1'); eq('none', g(s, 'medals'), ['0']);
  const p = rows(s, 'person')[0], p2 = rows(s, 'person')[1], feel = r => g(s, 'loyal friendly love anger distrust scorn'.split(' ').map(k => `${r}_${k}`).join(' ')).map(x => (x === '1' ? 1 : 0)).join('');
  await set(s, { [`${p}_loyal`]: '1', [`${p2}_love`]: '1' }); await set(s, { [`${p}_scorn`]: '1' }); eq('one feeling in a row, others untouched', [feel(p), feel(p2)], ['000001', '001000']); await set(s, { [`${p}_scorn`]: '0' }); eq('can be cleared', feel(p), '000000');

  // ── 계산 (끝수 올림)
  s = await start([], HERO);
  eq('abilities', g(s, 'wit charm search valor'), ['1', '4', '3', '4']);
  eq('derived: hp 3+4+5+3 · vessel ceil(5/2)-1 · dodge 3+7+1 · followers 4+3+6 · carry ceil(12/5)', g(s, 'hp_max vigor_max dodge followers_max carry'), ['15', '2', '11', '13', '3']);
  await set(s, { down: '1' }); eq('down: dodge 7', g(s, 'dodge'), ['7']); await set(s, { down: '0', status_scatter: '9' }); eq('scatter never below 0', g(s, 'vigor_max dodge'), ['0', '11']);
  await set(s, { status_scatter: '', vigor_mod: '2', hp_mod: '-3' }); eq('mods', g(s, 'vigor_max hp_max'), ['5', '12']);
  await set(s, { followers: '10' }); eq('carry 10', g(s, 'carry'), ['2']); await set(s, { followers: '11' }); eq('carry 11', g(s, 'carry'), ['3']);
  s = await start([], KING);
  eq('kingdom', g(s, 'life culture order army population_max voice_max voice_start lander_count talent_count monster_count'), ['3', '1', '2', '2', '65', '12', '7', '3', '2', '7']);
  await set(s, { order_bonus: '9' }); eq('start voice not over the max', g(s, 'order voice_start'), ['11', '12']);
  s.remove('repeating_monster_-exm0'); await s.settle(); eq('row removed', g(s, 'monster_count'), ['1']);
  s = await start([], { level: '1' }); eq('only a level', g(s, 'hp_max vigor_max dodge followers_max population_max voice_max'), ['6', '', '', '1', '', '']);

  // ── 판정
  s = await start([3, 5], HERO); r = await click(s, 'rvalor');
  has('computed first', r.macro, '&{template:meikyukingdom} {{d1=[[0]]}}'); has('check macro', r.macro, '{{ds=[[2d6]]}} {{title=무용 판정}} {{who=모모 등불지기}} {{abn=무용}} {{abv=4}} {{plus=+ 4}} {{res=달성치}} {{dice=1}}');
  eq('plain', [res(r), looks(r, 3)], [[0, 0, '12', 0], '110']); eq('vigor unchanged', g(s, 'vigor'), ['1']);
  s = await start([2, 6, 4], { ...HERO, use_vigor: '3', mod_check: '-1', mod_diff: '13' }); r = await click(s, 'rvalor');
  has('only the vigor in hand', r.macro, '{{ds=[[3d6]]}}'); has('spent', r.macro, '{{sub=난이도 13}} {{abn=무용}} {{abv=4}} {{spent=−1}} {{mod=−1}} {{plus=+ 3}}');
  eq('two best, success', [res(r), looks(r, 3)], [[1, '성공', '13', '기력 +1'], '211']); eq('1 − 1 + 1, fields cleared', g(s, 'vigor use_vigor use_voice mod_check mod_diff'), ['1', '', '', '', '']);
  s = await start([6, 6, 6, 6], { ...HERO, use_vigor: '1', use_voice: '1' }); r = await click(s, 'rwit'); has('voice', r.macro, '{{spent=−1}} {{voice=−1}}'); eq('critical', res(r), [1, '절대성공', '13', '기력 +4']); eq('vigor up to the vessel', g(s, 'vigor'), ['2']);
  s = await start([1, 1], { ...HERO, mod_diff: '2' }); r = await click(s, 'rcharm'); eq('fumble is 0', res(r), [2, '절대실패', '0', '백성의 목소리 −1']);
  s = await start([1, 3], { ...HERO, status_curse: '4' }); r = await click(s, 'rcharm'); eq('curse 4', res(r), [2, '절대실패', '0', '백성의 목소리 −1']);
  s = await start([1, 4], { ...HERO, status_curse: '4' }); r = await click(s, 'rcharm'); eq('curse 4, rolled 5', res(r), [0, 0, '9', 0]);
  s = await start([6, 2, 3], { ...HERO, status_rage: '1', use_vigor: '1' }); r = await click(s, 'rcharm'); has('rage', r.macro, '{{rage=작은 둘}}'); eq('rage keeps the two worst', [res(r), looks(r, 3)], [[0, 0, '9', '기력 +1'], '211']);
  s = await start([6, 2], { ...HERO, status_rage: '1' }); r = await click(s, 'rcharm'); eq('rage with two dice', [r.computed.ach, r.macro.includes('{{rage')], ['12', false]);
  s = await start([], { ...HERO, use_voice: '99' }); r = await click(s, 'rwit'); has('never more than the card shows', r.macro, '{{ds=[[20d6]]}}');
  s = await start([5, 5], { ...HERO, vigor: '9', use_vigor: '-3' }); r = await click(s, 'rwit'); has('no negative spending', r.macro, '{{ds=[[2d6]]}}'); eq('vigor over the vessel stays', g(s, 'vigor'), ['9']);
  s = await start([2, 3]); r = await click(s, 'rwit'); has('empty sheet still rolls', r.macro, '{{abv=0}}'); eq('empty', res(r), [0, 0, '5', 0]);

  // ── 행동: 단추마다 이름 · 능력치 · 난이도
  s = await start([], { ...HERO, mod_diff: '' });
  for (const [b, name, ab, diff] of [['attackvalor', '공격', '무용', 9], ['commandwit', '호령', '재치', 11], ['commandcharm', '호령', '매력', 11], ['focusvalor', '집중', '무용', 9], ['fleesearch', '도주', '탐색', 10], ['explorewit', '수색', '재치', 9], ['exploresearch', '수색', '탐색', 9], ['tradecharm', '소재 교환', '매력', 7],
    ['roomcharm', '방 정보', '매력', 9], ['recruitcharm', '권유', '매력', 11], ['craftsearch', '아이템 작성', '탐색', 9], ['inspectwit', '시찰', '재치', 9], ['inspectcharm', '시찰', '매력', 9], ['gatherwit', '정보 수집', '재치', 9], ['gathersearch', '정보 수집', '탐색', 9]]) {
    s.dice.push(2, 3); r = await click(s, `go${b}`); has(b, r.macro, `{{title=${name} 판정}} {{who=모모 등불지기}} {{sub=난이도 ${diff}}} {{abn=${ab}}}`); }
  s = await start([2, 3], { ...HERO, dc_attack: '', mod_diff: '8' }); r = await click(s, 'goattackvalor'); has('empty extra uses the typed difficulty', r.macro, '{{sub=난이도 8}}');
  s = await start([2, 3], { ...HERO, court: '' }); r = await click(s, 'goexplorewit'); eq('no difficulty at all', [r.macro.includes('{{sub='), r.computed.st], [false, 0]);

  // ── 판정 뒤 부하 2 명으로 +1
  s = await start([2, 3], { ...HERO, mod_diff: '11' }); r = await click(s, 'rvalor'); eq('short by two', res(r), [2, '실패', '9', 0]);
  r = await click(s, 'men'); has('men', r.macro, '{{title=무용 판정}} {{who=모모 등불지기}} {{sub=난이도 11}} {{men=−2}} {{res=달성치}}'); eq('+1', [res(r), g(s, 'followers carry')], [[2, '실패', '10', 0], ['10', '2']]);
  r = await click(s, 'men'); eq('+1 again', [res(r), g(s, 'followers')], [[1, '성공', '11', 0], ['8']]);
  await set(s, { followers: '1' }); eq('not enough followers', await click(s, 'men'), null);
  for (const ds of [[1, 1], [6, 6]]) { s = await start([2, 3, ...ds], HERO); await click(s, 'rvalor'); await click(s, 'rvalor'); eq(`none after ${ds}`, await click(s, 'men'), null); }
  s = await start([], HERO); eq('none before a check', await click(s, 'men'), null);

  // ── 국력 판정
  s = await start([6, 6, 2], { ...KING, power_voice: '1', power_diff: '9', power_mod: '1' }); r = await click(s, 'rlife');
  has('power', r.macro, '{{ds=[[3d6]]}} {{title=생활 레벨 판정}} {{who=등불골}} {{sub=난이도 9}} {{abn=생활}} {{abv=3}} {{voice=−1}} {{mod=+1}} {{plus=+ 4}}'); eq('critical', res(r), [1, '절대성공', '16', '백성의 목소리 +2']); eq('voice 7 − 1 + 2', g(s, 'voice power_voice power_mod power_diff'), ['8', '', '', '']);
  s = await start([6, 6, 6], { ...KING, voice: '12' }); await click(s, 'rarmy'); eq('voice not over the max', g(s, 'voice'), ['12']);
  s = await start([1, 1, 1], { ...KING, power_voice: '1' }); r = await click(s, 'rlife'); eq('kingdom fumble: 7 − 1 − 1', [res(r), g(s, 'voice')], [[2, '절대실패', '0', '백성의 목소리 −1'], ['5']]);
  s = await start([1, 1], { ...KING, voice: '0' }); await click(s, 'rlife'); eq('voice never below 0', g(s, 'voice'), ['0']);
  for (const [k, n] of [['culture', '문화'], ['order', '치안'], ['army', '군사']]) { s = await start([2, 3], KING); r = await click(s, `r${k}`); has(k, r.macro, `{{title=${n} 레벨 판정}} {{who=등불골}} {{abn=${n}}} {{abv=${s.get(k)}}}`); }

  // ── 대미지
  s = await start([4, 5], { ...HERO, use_vigor: '1', hostility: '2' }); r = await click(s, 'dmg1'); has('damage', r.macro, '{{ds=[[2d6]]}} {{title=식칼 검}} {{who=모모 등불지기}} {{sub=대미지}} {{power=1D6+2}} {{spent=−1}} {{foe=+2}} {{plus=+ 4}} {{res=대미지}} {{dice=1}}');
  eq('4 + 5 + 2 + 2', [res(r), looks(r, 3), g(s, 'vigor use_vigor hostility')], [[0, 0, '13', 0], '330', ['0', '', '2']]);
  s = await start([], { ...HERO, valor_class: '1', valor_bonus: '0', vigor: '9', use_vigor: '5' }); r = await click(s, 'dmg1'); has('hope up to the valor', r.macro, '{{ds=[[2d6]]}}'); eq('only one spent', g(s, 'vigor'), ['8']);
  for (const [w, n, plus, total] of [['2D6-2', 2, '− 2', '7'], ['1D6-1', 1, '− 1', '3'], ['3', 0, '+ 3', '3'], ['d6', 1, '', '4'], ['2D+1', 2, '+ 1', '10'], ['1d6 + 1d6 − 1', 2, '− 1', '8']]) {
    s = await start([4, 5], { ...HERO, gear3_power: w }); r = await click(s, 'dmg3'); has(`power ${w}`, r.macro, n ? `{{ds=[[${n}d6]]}} {{title=공격}}` : '{{ds=[[0]]}} {{title=공격}}'); eq(`total ${w}`, [r.computed.ach, (r.macro.match(/\{\{plus=([^}]*)/) || [, ''])[1]], [total, plus]); }
  for (const w of ['1D10', '무용', '1D6+무용', '99D6']) { s = await start([4], { ...HERO, gear3_power: w, use_vigor: '1' }); r = await click(s, 'dmg3'); has(`cannot read ${w}`, r.macro, `{{power=${w}}}`); eq(`no dice ${w}`, [r.macro.includes('d6]]'), g(s, 'vigor use_vigor')], [false, ['1', '1']]); }
  eq('no power, no card', await click(s, 'dmg2'), null);

  // ── 채팅으로
  s = await start([], { ...HERO, skill4_name: '이상한 {{이름}} [[1d6]]' }); r = await click(s, 'saygear1'); has('gear', r.macro, '{{title=식칼 검}} {{who=모모 등불지기}} {{sub=장비}} {{power=1D6+2}} {{text=한 손}}');
  r = await click(s, 'sayskill1'); has('skill', r.macro, '{{sub=스킬}} {{text=옆 사람이 받을 대미지를 대신 받는다}}'); r = await click(s, 'sayskill4'); has('unsafe text', r.macro, '{{title=이상한 ｛｛이름｝｝ [ [1d6] ]}}');
  eq('empty rows stay silent', [await click(s, 'saygear3'), await click(s, 'sayskill6')], [null, null]);

  // ── 모든 단추에 듣는 곳이 있고, 매크로의 칸은 모두 틀에 있다
  const known = new Set([...TPL.matchAll(/\{\{(?:[#^/])?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/g)].map(m => m[1])), used = new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...used].filter(k => !known.has(k) && k !== 'ds'), []);
  eq('cards are balanced', TPL.split('{{#').length, TPL.split('{{/').length);
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`pass ${pass} · fail ${fail}`); process.exit(fail ? 1 : 0);
})();
