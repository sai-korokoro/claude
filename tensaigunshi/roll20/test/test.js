// 천재군사가 되자 시트 워커 시험: node tensaigunshi/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/tensaigunshi.html'), 'utf8'), [GUNSHI, HERO, NATION, BATTLE] = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8')).map(x => x.attrs);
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
const SEC = ['skill', 'ally', 'talent', 'unit'], made = s => SEC.map(x => rows(s, x).length);
// 카드에 나올 것: 판정 | 스페셜 · 펌블 | 여러 개의 눈 | 합
const J = r => [`${r.computed.j1},${r.computed.j2}`, ['', '성공', '실패'][r.computed.ok], (r.computed.sp ? 'S' : '') + (r.computed.fm ? 'F' : '')].join('|');
const D = r => [Array.from({ length: 21 }, (_, i) => (r.computed[`f${i + 1}`] ? r.computed[`d${i + 1}`] : '')).filter(x => x !== '').join(','), r.computed.sum].join('|');
const P = r => [r.computed.fr, r.computed.to, r.computed.df].join('|');
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new character: gunshi rows', made(s), [3, 4, 0, 0]);
  eq('new sheet is empty', [...s.attrs.entries()].filter(([k, v]) => v !== '' && !['sheet_version', 'rows_made'].includes(k)), []);
  s.open(); await s.settle(); eq('opened again: no more rows', made(s), [3, 4, 0, 0]);
  await set(s, { sheet_type: 'nation' }); eq('nation has no rows', made(s), [3, 4, 0, 0]); await set(s, { sheet_type: 'hero' }); eq('hero adds talents, keeps skills', made(s), [3, 4, 4, 0]); await set(s, { sheet_type: 'battle' }); eq('battle adds units', made(s), [3, 4, 4, 6]);
  for (const x of SEC) await click(s, `add${x}`); eq('plus buttons', made(s), [4, 5, 5, 7]); for (const x of SEC) await click(s, `cut${x}`); eq('cut buttons', made(s), [3, 4, 4, 6]);
  for (let i = 0; i < 9; i++) await click(s, 'cuttalent'); eq('the last row stays', made(s), [3, 4, 1, 6]);
  rows(s, 'talent').forEach(x => s.remove(x)); await s.settle(); await set(s, { sheet_type: 'hero' }); s.open(); await s.settle(); eq('rows cleared by hand do not come back', made(s), [3, 4, 0, 6]);
  s = await start([], { ...GUNSHI }); const [a0, a1, a2, a3] = rows(s, 'ally').slice(-4); s.attrs.set('_reporder_repeating_ally', [a3, a0, a2, a1].map(x => x.split('_')[2].toUpperCase()).join(','));
  rows(s, 'ally').slice(0, -4).forEach(x => s.remove(x)); await s.settle(); await click(s, 'cutally'); eq('cut follows the order on screen', rows(s, 'ally'), [a0, a2, a3]);
  eq('no placeholder / table / svg / page tags', [/placeholder=/, /<table/i, /<svg/i, /<(html|head|body)[\s>]/i].map(x => x.test(HTML)), [false, false, false, false]);
  eq('one script, no unfilled marks', [(HTML.match(/<script/g) || []).length, /@[A-Z]+[\d]*(-->|\*\/)/.test(HTML)], [1, false]);
  const FIX = BODY.replace(/<fieldset[\s\S]*?<\/fieldset>/g, '');
  const acts = h => [...h.matchAll(/<button type="action"[^>]*name="act_([^"]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons: names and titles', acts(BODY).filter(a => !a[1] || !/^[a-z0-9]+$/.test(a[0])), []); eq('no button twice (rows aside)', acts(FIX).length, new Set(acts(FIX).map(a => a[0])).size);
  const names = [...FIX.matchAll(/<(?:input type="(?!hidden|radio)[a-z]+"|select|textarea)[^>]*name="attr_([^"]+)"/g)].map(m => m[1]);
  eq('fields shared by sheet types only', names.filter((n, i) => names.indexOf(n) !== i), ['character_name', 'character_name', 'base_hp']);
  eq('every field has a title', [...BODY.matchAll(/<(?:input type="(?!hidden)[a-z]+"|select|textarea)([^>]*)>/g)].filter(m => !/title="[^"]+"/.test(m[1]) && !/type="(checkbox|radio)"/.test(m[0])).length, 0);
  // 단추마다 듣는 곳이 있고, 없는 단추를 기다리는 곳은 없다
  const heard = new Set(); require('vm').runInNewContext(HTML.match(/<script type="text\/worker">([\s\S]*?)<\/script>/)[1], { on: ev => ev.split(/\s+/).forEach(e => heard.add(e)), console });
  const all = [...acts(FIX).map(a => `clicked:${a[0]}`), ...[...BODY.matchAll(/<fieldset class="repeating_([a-z0-9]+)">([\s\S]*?)<\/fieldset>/g)].flatMap(m => acts(m[2]).map(a => `clicked:repeating_${m[1]}:${a[0]}`))];
  eq('every button is heard, nothing else', [all.filter(a => !heard.has(a)), [...heard].filter(e => /^clicked:/.test(e) && !all.includes(e))], [[], []]);
  // 워커가 읽고 쓰는 칸은 모두 시트에 있다
  const known = new Set([...BODY.matchAll(/name="attr_([^"]+)"/g)].map(m => m[1]));
  eq('samples only use real fields', [GUNSHI, HERO, NATION, BATTLE].flatMap(x => Object.keys(x)).filter(k => !known.has(k.replace(/^repeating_[a-z]+_-exm\d+_/, ''))), []);

  // ── 판정: 나올 수 있는 눈을 모두 룰 서머리와 견준다 (6면체 36 + 10면체 100)
  s = await start([], GUNSHI); let bad = 0, n = 0;
  for (const f of [6, 10]) for (let a = 1; a <= f; a++) for (let b = 1; b <= f; b++) {
    s.dice.push(a, b); r = await click(s, f === 6 ? 'rollsix' : 'rollten'); n++;
    const T = [a, b], want = [T.join(), T.some(x => x >= 4) ? '성공' : '실패', (T.some(x => x === 6 || x === 10) ? 'S' : '') + (T.includes(1) ? 'F' : '')].join('|');
    if (J(r) !== want || !r.macro.includes(`[[2d${f}]]`)) bad++;
  }
  eq('every pair of dice', [n, bad], [136, 0]);
  eq('dice marks', [r.computed.s1, r.computed.s2], [3, 3]); s.dice.push(3, 1); r = await click(s, 'rollsix'); eq('dice marks low', [r.computed.s1, r.computed.s2], [2, 4]); s.dice.push(5, 6); r = await click(s, 'rollsix'); eq('dice marks high', [r.computed.s1, r.computed.s2], [1, 3]);
  s.dice.push(8, 4); r = await click(s, 'strat2'); has('learned skill rolls D10', r.macro, '{{jd=[[2d10]]}} {{title=지형 판정}} {{who=세이라 휘트모어}} {{ten=1}} {{note=유리}}'); has('computed first', r.macro, '&{template:tensaigunshi} {{j1=[[0]]');
  s.dice.push(2, 4); r = await click(s, 'tech1'); has('other skill rolls D6', r.macro, '{{jd=[[2d6]]}} {{title=무예 판정}} {{who=세이라 휘트모어}} {{six=1}}'); ok(!/note=/.test(r.macro), 'no note without an advantage');
  const SK = ['무예', '마술', '기승', '기계', '은밀', '천리안', '체력', '통솔', '생활', '문화', '보급', '지형', '날씨', '돌파', '방위', '말재간', '약학', '역사', '상업', '악행'], KEY = ['tech', 'human', 'strat', 'wit'].flatMap(k => [1, 2, 3, 4, 5].map(i => k + i));
  const said = []; for (const k of KEY) { s.dice.push(1, 1); said.push((await click(s, k)).macro.match(/title=(\S+) 판정/)[1]); } eq('twenty skills', said, SK);
  const ALLY = 'repeating_ally_-exm0', LAST = 'repeating_ally_-exm3'; s.dice.push(4, 1); r = await click(s, 'aid', ALLY); has('ally helps', r.macro, '{{title=방위 판정}} {{who=세이라 휘트모어}} {{ten=1}} {{note=유리 · 원호 마르타}}'); eq('and is marked', [J(r), ...g(s, `${ALLY}_used`)], ['4,1|성공|F', '1']);
  s.dice.push(2, 3); r = await click(s, 'aid', LAST); has('nameless ally', r.macro, '{{title=판정}} {{who=세이라 휘트모어}} {{ten=1}} {{note=유리 · 원호}}');

  // ── 전략 포인트
  const point = async (act, from, dice = [], more = {}) => { s = await start(dice, { ...GUNSHI, strategy: from, ...more }); r = await click(s, act); return r ? [P(r), ...g(s, 'strategy')].join(' ') : null; };
  eq('open', await point('spopen', '9'), '9|15|+6 15'); has('up', r.macro, '{{title=전략 포인트}} {{who=게임 개시}} {{up=1}}'); eq('open from blank', await point('spopen', ''), '0|6|+6 6'); eq('special', await point('spspecial', '9'), '9|10|+1 10');
  eq('force', await point('spforce', '9'), '9|6|−3 6'); has('down', r.macro, '{{who=강제 성공}} {{down=1}}'); eq('damage', [await point('spdamage', '9', [5]), D(r)], ['9|7|−2 7', '5|5']); eq('save', [await point('spsave', '9', [4]), D(r)], ['9|5|−4 5', '4|4']); eq('not below zero', await point('spsave', '2', [6]), '2|0|−6 0');
  eq('cost', await point('spcost', '9'), '9|7|−2 7'); eq('no cost, no card', [await point('spcost', '9', [], { next_cost: '' }), ...g(s, 'strategy')], [null, '9']);
  s = await start([3, 6], GUNSHI); r = await click(s, 'reverse'); has('reversal', r.macro, '{{dd=[[2d6]]}} {{title=역전계략}} {{who=세이라 휘트모어}} {{irregulars=2}} {{pool=1}} {{gain=전략 포인트}} {{expr=2D6}}'); eq('reversal adds', [D(r), ...g(s, 'strategy reverse_used')], ['3,6|+9', '18', '1']);
  s = await start([], { ...GUNSHI, irregulars: '' }); r = await click(s, 'reverse'); has('no irregulars, no dice', r.macro, '{{dd=[[0]]}}'); eq('and nothing added', [D(r), ...g(s, 'strategy')], ['|+0', '9']);

  // ── 대미지 · 일기당천
  s = await start([2, 6], GUNSHI); r = await click(s, 'hit', ALLY); has('ally hits', r.macro, '{{dd=[[2d6]]}} {{title=공격}} {{who=마르타}} {{pool=1}} {{total=대미지}} {{expr=2D6}}'); eq('sum', D(r), '2,6|8'); r = await click(s, 'hit', LAST); eq('no attack power', D(r), '|0');
  await set(s, { [`${ALLY}_attack`]: '99' }); r = await click(s, 'hit', ALLY); has('at most 20 dice', r.macro, '{{dd=[[20d6]]}}'); eq('all shown', D(r).split('|')[0].split(',').length, 20);
  s = await start([10, 3, 2, 5, 4, 6], HERO); r = await click(s, 'solo'); has('solo', r.macro, '{{jd=[[2d10]]}} {{dd=[[3d6]]}} {{xd=[[1d6]]}} {{title=일기당천}} {{who=레온 하르트}} {{skill=무예}} {{attack=3}} {{ten=1}} {{note=유리}} {{pool=1}} {{total=대미지}} {{expr=3D6}}');
  eq('special adds a die', [J(r), D(r), r.computed.ex], ['10,3|성공|S', '2,5,4,6|17', 1]); await set(s, { solo_skill: '약학' }); s.dice.push(1, 3, 1, 1, 1, 6); r = await click(s, 'solo'); has('unlearned', r.macro, '{{jd=[[2d6]]}}'); eq('damage after a failure too', [J(r), D(r), r.computed.ex], ['1,3|실패|F', '1,1,1|3', 0]);
  await set(s, { solo_skill: '', attack: '20' }); s.dice.push(6, 6, ...Array(21).fill(1)); r = await click(s, 'solo'); has('no skill chosen', r.macro, '{{six=1}}'); eq('twenty and one dice', D(r), `${Array(21).fill(1).join()}|21`);

  // ── 변조 · 원호 · 신뢰 · 스킬
  for (const [i, name] of ['가중', '독', '폭주', '격앙', '폭염', '추위'].entries()) { s = await start([i + 1], HERO); r = await click(s, 'status'); eq(`status ${i + 1}`, [r.computed.nm, ...g(s, `status${i + 1}`)], [name, '1']); }
  s = await start([7], HERO); r = await click(s, 'boost'); has('trust', r.macro, '{{dd=[[1d10]]}} {{title=신뢰 부스트}} {{who=레온 하르트}} {{text=모두가 도망치자고 한 밤에, 혼자 지도를 펴고 있었기 때문에.}} {{poolten=1}} {{gain=방어력}} {{expr=이번 라운드}}'); eq('trust adds', [D(r), ...g(s, 'trust_open')], ['7|+7', '1']);
  const TAL = 'repeating_talent_-exm0'; s.dice.push(2, 2); r = await click(s, 'aid', TAL); has('talent helps', r.macro, '{{title=기계 판정}} {{who=레온 하르트}} {{ten=1}} {{note=유리 · 원호 대장장이 노라}}'); eq('talent marked', g(s, `${TAL}_used`), ['1']);
  r = await click(s, 'say', 'repeating_skill_-exm1'); has('skill to chat', r.macro, '{{title=먼저 가라}} {{who=레온 하르트}} {{timing=보조}} {{cost=1}} {{text=예시 효과. 같은 에리어의 아군 대신 대미지를 받는다.}}'); eq('empty skill stays silent', await click(s, 'say', 'repeating_skill_-exm2'), null);
  await set(s, { 'repeating_skill_-exm0_name': '{{이상}} [[1d6]]', 'repeating_skill_-exm0_cost': '0' }); r = await click(s, 'say', 'repeating_skill_-exm0'); has('unsafe text', r.macro, '{{title=｛｛이상｝｝ [ [1d6] ]}}'); has('cost 0 is shown', r.macro, '{{cost=0}}');

  // ── 결전: 에리어 집계 · 진군 판정
  const A = s => ['1', '2', '3', '4'].map(p => s.get(`area${p}_result`)).join('/'), U = i => `repeating_unit_-exm${i}`;
  s = await start([], BATTLE); eq('defense', A(s), '패배 -3/승리/대패 -6/'); eq('states', g(s, 'area1_state area2_state area3_state area4_state'), ['lose', 'win', 'lose', '']);
  eq('names and counts', g(s, 'area1_ally area1_ally_names area1_enemy area1_enemy_names areahq_ally areahq_ally_names'), ['1', '레온 하르트', '2', '중장 보병대, 궁병대', '1', '세이라 휘트모어']);
  r = await click(s, 'march'); has('march card', r.macro, '{{title=진군 판정}} {{who=방위전}} {{march=1}} {{c1=아군 1 : 적군 2}} {{l1=패배 −3}} {{c2=아군 2 : 적군 0}} {{r2=승리}} {{c3=아군 0 : 적군 2}} {{l3=대패 −6}} {{c4=아군 0 : 적군 0}} {{r4=없음}} {{hploss=−9 (20 → 11)}}'); eq('phase moves, base HP by hand', g(s, 'phase base_hp'), ['5', '20']);
  await set(s, { war: 'invasion', [`${U(2)}_area`]: '4' }); eq('invasion, no enemy is a win', A(s), '패배 -3/승리/대패 -6/승리'); await set(s, { [`${U(5)}_area`]: '2' }); eq('a tie loses in an invasion', A(s), '패배 -3/패배 -2/대패 -6/승리'); await set(s, { war: 'defense' }); eq('a tie wins in a defense', A(s), '승리/승리/대패 -6/승리');
  await set(s, { [`${U(6)}_area`]: 'out' }); eq('defeated units do not count', A(s), '승리/승리/대패 -4/승리'); await set(s, { [`${U(7)}_attack`]: '7' }); eq('attack power changes', A(s), '승리/승리/대패 -7/승리'); s.remove(U(7)); await s.settle(); eq('row removed', A(s), '승리/승리//승리'); r = await click(s, 'march'); has('nothing lost', r.macro, '{{hpsame=그대로}}');
  await set(s, { base_hp: '2', [`${U(4)}_area`]: '3' }); r = await click(s, 'march'); has('HP stops at zero', r.macro, '{{hploss=−3 (2 → 0)}}');
  await set(s, { round: '2', [`${U(1)}_done`]: '1' }); await click(s, 'next'); eq('next round', g(s, `round phase ${U(0)}_done ${U(1)}_done`), ['3', '1', '0', '0']);
  s = await start([], { sheet_type: 'battle' }); await click(s, 'next'); eq('first round', g(s, 'round phase'), ['1', '1']); r = await click(s, 'march'); has('empty battle', r.macro, '{{c1=아군 0 : 적군 0}} {{r1=없음}}');
  s = await start([], BATTLE); s.dice.push(1, 2, 3); r = await click(s, 'hit', U(4)); has('unit hits', r.macro, '{{who=중장 보병대}}'); eq('unit damage', D(r), '1,2,3|6');
  // 수와 공격력을 바꿔 가며 규칙을 따로 써서 견준다
  bad = 0; n = 0;
  for (const war of ['defense', 'invasion']) for (let a = 0; a < 4; a++) for (let e = 0; e < 4; e++) {
    s = await start([], { sheet_type: 'battle', war }); const pw = [3, 5, 2].slice(0, e), v = {};
    rows(s, 'unit').forEach((x, i) => { const al = i < 3; if (al ? i < a : i - 3 < e) Object.assign(v, { [`${x}_side`]: al ? 'ally' : 'enemy', [`${x}_name`]: `n${i}`, [`${x}_area`]: '1', [`${x}_attack`]: al ? '9' : String(pw[i - 3]) }); }); await set(s, v);
    const top = Math.max(0, ...pw), all2 = pw.reduce((x, y) => x + y, 0), want = !a && !e ? '' : !a ? `대패 -${all2}` : a < e ? `패배 -${top}` : a > e ? '승리' : war === 'invasion' ? `패배 -${top}` : '승리'; n++; if (s.get('area1_result') !== want) bad++;
  }
  eq('every count', [n, bad], [32, 0]);

  // ── 매크로의 칸은 모두 틀에 있다
  const tpl = new Set([...TPL.matchAll(/\{\{(?:[#^/])?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/g)].map(m => m[1])), used = new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...used].filter(k => !tpl.has(k) && !['jd', 'dd', 'xd'].includes(k)), []);
  eq('cards are balanced', TPL.split('{{#').length, TPL.split('{{/').length);
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`pass ${pass} · fail ${fail}`); process.exit(fail ? 1 : 0);
})();
