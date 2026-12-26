// 모노톤 뮤지엄 시트 워커 시험: node monotone/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/monotone.html'), 'utf8'), KNIGHT = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8'))[0].attrs;
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(-500)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(-500)); };
const str = x => (x == null ? '' : String(x)), g = (s, ks) => ks.split(' ').map(k => str(s.get(k)));
const sims = [];
const set = async (s, attrs) => { Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); };
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); await set(s, attrs); return s; };
const click = async (s, b, row) => { const n = s.rolls.length; s.click(b, row); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const rows = (s, sec) => [...new Set([...s.attrs.keys()].map(k => (k.match(new RegExp(`^repeating_${sec}_([^_]+)_`)) || [])[1]).filter(Boolean))].map(id => `repeating_${sec}_${id}`);
const fillRow = (s, r, o) => set(s, Object.fromEntries(Object.entries(o).map(([k, v]) => [`${r}_${k}`, v])));
const faces = (r, n) => Array.from({ length: n }, (_, i) => [r.computed[`d${i + 1}`], r.computed[`s${i + 1}`]]);
const word = r => (r.computed.st === 1 ? r.computed.nm : '');   // 카드에 적히는 결과 이름 (st 1 일 때만)
const SEC = ['deviation', 'partner', 'skill', 'item'];
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new rows', SEC.map(x => rows(s, x).length), [3, 3, 5, 3]);
  eq('new values are empty', g(s, 'sheet_version level detach_rolls dev_count hit hp_max mp_max move dash stock_max wealth_max body_bonus right_power right_label def_slash hp_bar'), ['1', '', '8', '0개', '', '', '', '', '', '', '', '', '', '', '', '0']);
  eq('new skill level', s.get(`${rows(s, 'skill')[0]}_level`), '1');
  s.open(); await s.settle(); eq('opened again: no more rows', SEC.map(x => rows(s, x).length), [3, 3, 5, 3]);
  for (const x of SEC) await click(s, `add${x}`); eq('plus buttons', SEC.map(x => rows(s, x).length), [4, 4, 6, 4]);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('no unfilled marks', /@[A-Z]+[\d]*(-->|\*\/)/.test(HTML), false);
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons: 10 checks + 2 weapons + 2 omens + 4 plus + 5 in rows', [acts.length, acts.filter(a => !a[1]).length], [23, 0]);
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1]));
  const checkKnown = () => eq('macro fields are in the template', [...new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])))].filter(k => !known.has(k) && k !== 'ds'), []);

  // ── 공식 견본 캐릭터와 같은 숫자
  s = await start({}, KNIGHT);
  eq('bonus', g(s, 'body_bonus sense_bonus will_bonus empathy_bonus social_bonus sewing_bonus'), ['5', '4', '3', '3', '5', '3']);
  eq('base', g(s, 'hit_base dodge_base magic_base resist_base act_base hp_base mp_base'), ['4', '3', '3', '3', '7', '24', '10']);
  eq('without gear', g(s, 'hit_sub dodge_sub magic_sub resist_sub act_sub hp_sub mp_sub atk_sub'), ['6', '5', '4', '5', '9', '32', '16', '2']);
  eq('now', g(s, 'hit dodge magic resist act hp_max mp_max'), ['6', '7', '4', '4', '6', '42', '16']);
  eq('attack', g(s, 'right_power left_power right_label left_label'), ['10', '5', '참 +10', '타 +5']);
  eq('guard', g(s, 'def_slash def_pierce def_blunt def_spell def_sew'), ['16', '14', '12', '', '']);
  eq('move, level, points', g(s, 'move dash level detach_rolls stock_max wealth_max'), ['11', '22', '3', '8', '80', '5']);
  eq('bars', g(s, 'hp_bar mp_bar'), ['30', '30']);
  await set(s, { body: '18' }); eq('body 18', g(s, 'body_bonus hit_base hp_max'), ['6', '5', '43']);
  await set(s, { hp: '99', mp: '0', detach_base: '5' }); eq('full, empty, base detachment 5', g(s, 'hp_bar mp_bar detach_rolls'), ['40', '0', '6']);
  await set(s, { hp: '1', mp: '15' }); eq('nearly empty, nearly full', g(s, 'hp_bar mp_bar'), ['1', '38']);
  await set(s, { detach_base: '20' }); eq('no negative extra rolls', g(s, 'detach_rolls'), ['0']);
  await set(s, { atk_armor: '-4', left_atk: '-3', atk_etc: '1' }); eq('gear shared by both hands', g(s, 'right_power left_power left_label'), ['7', '-4', '타 −4']);
  await set(s, { right_type: '', right_atk: '', atk_armor: '', atk_etc: '', atk_c1: '' }); eq('empty weapon', g(s, 'atk_sub right_power right_label'), ['', '', '']);
  // 칸마다 제 줄 · 제 합에만 들어간다
  s = await start({}, { body: '9', sense: '9', will: '9', empathy: '9', social: '9', sewing: '9' });
  const TOT = { hit: 'hit', dodge: 'dodge', magic: 'magic', resist: 'resist', act: 'act', hp: 'hp_max', mp: 'mp_max' }, base = Object.values(TOT).map(k => +s.get(k));
  eq('all nines', base, [3, 3, 3, 3, 6, 19, 9]);
  for (const x of ['c1', 'c2', 'c3', 'right', 'left', 'armor', 'acc1', 'acc2', 'etc']) {
    await set(s, Object.fromEntries(Object.keys(TOT).map((k, i) => [`${k}_${x}`, String(i + 1)]))); eq(`column ${x}`, Object.values(TOT).map((k, i) => +s.get(k) - base[i]), [1, 2, 3, 4, 5, 6, 7]);
    eq(`column ${x} without gear`, +s.get('hit_sub') - 3, x[0] === 'c' ? 1 : 0); await set(s, Object.fromEntries(Object.keys(TOT).map(k => [`${k}_${x}`, '']))); }
  for (const t of ['slash', 'pierce', 'blunt', 'spell', 'sew']) { await set(s, Object.fromEntries(['right', 'left', 'armor', 'acc1', 'acc2', 'etc'].map((x, i) => [`def_${t}_${x}`, String(2 ** i)]))); eq(`guard ${t}`, s.get(`def_${t}`), '63'); }

  // ── 판정: 2D6 + 판정치 + 수정
  s = await start({ dice: [3, 5] }, KNIGHT); r = await click(s, 'rresist');
  has('computed first', r.macro, '&{template:monotone} {{d1=[[0]]}}'); has('check macro', r.macro, '{{ds=[[2d6]]}} {{dice=1}} {{title=저항}} {{who=이레네 폰 로제}} {{value=4}} {{check=1}} {{plus=+ 4}}');
  eq('plain result', [faces(r, 3), r.computed.st, r.computed.ach], [[[3, 1], [5, 1], [0, 0]], 0, '12']);
  for (const [ds, want] of [[[6, 6], [1, '크리티컬', '18', 2]], [[1, 1], [2, '', '8', 3]], [[5, 6], [0, '', '17', 1]], [[1, 2], [0, '', '9', 1]]]) { s = await start({ dice: ds }, KNIGHT); r = await click(s, 'rhit'); eq(`dice ${ds}`, [r.computed.st, word(r), r.computed.ach, r.computed.s1], want); }
  s = await start({ dice: [5, 5] }, { ...KNIGHT, mod_check: '-2', mod_crit: '10' }); r = await click(s, 'rdodge');
  has('mods', r.macro, '{{value=7}} {{mod=−2}} {{crit=10}} {{check=1}} {{plus=+ 5}}'); eq('critical at 10', [r.computed.st, r.computed.nm, r.computed.ach], [1, '크리티컬', '15']); eq('mods cleared', g(s, 'mod_check mod_crit'), ['', '']);
  s = await start({ dice: [2, 3] }, { ...KNIGHT, mod_check: '-9' }); r = await click(s, 'rresist'); has('minus', r.macro, '{{plus=− 5}}'); eq('zero', r.computed.ach, '0');
  s = await start({ dice: [2, 3] }); r = await click(s, 'rhit'); has('empty sheet still rolls', r.macro, '{{value=0}}'); not('no plus', r.macro, '{{plus=');
  // 모든 판정 단추가 제 이름 · 제 값으로 굴린다
  s = await start({}, KNIGHT);
  for (const [k, name, a] of [['hit', '명중'], ['dodge', '회피'], ['magic', '주술'], ['resist', '저항'], ...Object.entries({ body: '육체', sense: '지각', will: '의지', empathy: '감응', social: '사회', sewing: '재봉' }).map(([k, n]) => [k, n, `${k}_bonus`])]) { r = await click(s, `r${k}`); has(`roll ${k}`, r.macro, `{{title=${name}}} {{who=이레네 폰 로제}} {{value=${s.get(a || k)}}}`); }

  // ── 무기 대미지 · 징조표
  s = await start({ dice: [4] }, KNIGHT); r = await click(s, 'dmgright'); has('right', r.macro, '{{ds=[[1d6]]}} {{dice=1}} {{title=장검}} {{who=이레네 폰 로제}} {{dmg=참}} {{plus=+ 10}}'); eq('right total', [faces(r, 2), r.computed.ach], [[[4, 1], [0, 0]], '14']);
  s = await start({ dice: [4] }, { ...KNIGHT, left_name: '', left_type: '' }); r = await click(s, 'dmgleft'); has('left, unnamed', r.macro, '{{title=대미지}} {{who=이레네 폰 로제}} {{dmg=−}} {{plus=+ 5}}'); eq('left total', r.computed.ach, '9');
  const OMEN = { fight: '졸도 출신상실 육체붕괴 마비 중압 파트너상실 사독 색채박탈 방심 경험상실 신역의기적', calm: '폭주충동 출신상실 칠흑의날개 균열 빛바래는체구 파트너상실 무영 영혼포식 짐승과같이 경험상실 허무의물방울' };
  for (const [k, list] of Object.entries(OMEN)) { const got = []; for (let n = 2; n <= 12; n++) { const a = Math.max(1, n - 6); s = await start({ dice: [a, n - a] }, KNIGHT); r = await click(s, `omen${k}`); got.push(r.computed.nm.replace(/ /g, '')); } eq(`omen ${k}`, got.join(' '), list); has('omen title', r.macro, `{{title=징조표 (${k === 'fight' ? '전투' : '비전투'})}}`); has('omen field', r.macro, '{{omen=1}}'); not('omen is not a check', r.macro, '{{check='); }

  // ── 이탈능력: 채팅 + 박탈치
  s = await start({}, KNIGHT); let [a, b] = rows(s, 'deviation');
  await fillRow(s, a, { name: '되돌린 초침', timing: '오토 액션', cost: '3', limit: '없음', effect: '방금 받은 {{대미지}}를\n3D6점 줄인다' }); eq('count', g(s, 'dev_count'), ['1개']);
  r = await click(s, 'use', a); has('deviation', r.macro, '&{template:monotone} {{title=되돌린 초침}} {{who=이레네 폰 로제}} {{timing=오토 액션}} {{limit=없음}} {{eff=방금 받은 ｛｛대미지｝｝를 3D6점 줄인다}} {{dev=1}} {{from=2}} {{to=5}}'); eq('detachment', s.get('detach'), '5');
  await click(s, 'use', a); eq('again', s.get('detach'), '8'); eq('empty row does nothing', [await click(s, 'use', b), s.get('detach')], [null, '8']);
  await fillRow(s, b, { name: '값 없는 능력' }); r = await click(s, 'use', b); not('no cost, no line', r.macro, '{{dev='); eq('stays', g(s, 'detach dev_count'), ['8', '2개']);
  s.remove(b); await s.settle(); eq('row removed', g(s, 'dev_count'), ['1개']);

  // ── 특기: 판정 · 채팅으로 · 대미지
  s = await start({ dice: [6, 6] }, { ...KNIGHT, mod_check: '1' }); a = rows(s, 'skill')[0]; b = rows(s, 'skill')[1];
  await fillRow(s, a, { name: '휩쓸기', level: '2', timing: '메이저', check: 'hit', check_mod: '2', difficulty: '대결', target: '범위(선택)', range: '무기', cost: '2MP', limit: '', effect: '여러 대상을 공격한다', dmg_type: '참', dmg_dice: '3', dmg_bonus: '14' });
  r = await click(s, 'roll', a); has('skill check', r.macro, '{{title=휩쓸기}} {{who=이레네 폰 로제}} {{timing=메이저}} {{target=범위(선택)}} {{range=무기}} {{cost=2MP}} {{eff=여러 대상을 공격한다}} {{value=8}} {{mod=+1}} {{diff=대결}} {{check=1}} {{plus=+ 9}}'); eq('critical', [r.computed.st, r.computed.nm, r.computed.ach, r.computed.s1], [1, '크리티컬', '21', 2]);
  eq('costs stay by hand', g(s, 'hp mp'), ['31', '12']);
  r = await click(s, 'say', a); has('say', r.macro, '&{template:monotone} {{title=휩쓸기}} {{who=이레네 폰 로제}} {{timing=메이저}}'); not('say has no dice', r.macro, '[[');
  for (const [d, ds, st, nm] of [['15', [3, 4], 1, '성공'], ['16', [3, 4], 1, '실패'], ['99', [6, 6], 1, '크리티컬'], ['2', [1, 1], 2, ''], ['대결', [3, 4], 0, ''], ['', [3, 4], 0, '']]) { s = await start({ dice: ds }, KNIGHT); a = rows(s, 'skill')[0]; await fillRow(s, a, { name: '휩쓸기', check: 'hit', check_mod: '2', difficulty: d }); r = await click(s, 'roll', a); eq(`difficulty ${d} with ${ds}`, [r.computed.st, word(r)], [st, nm]); }
  s = await start({ dice: [1, 2, 3] }, KNIGHT); a = rows(s, 'skill')[0]; await fillRow(s, a, { name: '', check: 'sewing', dmg_type: '봉', dmg_dice: '3', dmg_bonus: '-2' });
  r = await click(s, 'dmg', a); has('skill damage', r.macro, '{{ds=[[3d6]]}} {{dice=1}} {{title=대미지}} {{who=이레네 폰 로제}} {{dmg=봉}} {{plus=− 2}}'); eq('3D6 - 2', r.computed.ach, '4');
  r = await click(s, 'roll', a); has('unnamed skill takes the check name', r.macro, '{{title=재봉}}'); eq('unnamed: nothing to say', await click(s, 'say', a), null);
  await fillRow(s, a, { check: '', dmg_type: '' }); eq('automatic success: no die, no damage', [await click(s, 'roll', a), await click(s, 'dmg', a)], [null, null]);
  s = await start({ dice: Array(24).fill(6) }, KNIGHT); a = rows(s, 'skill')[0]; await fillRow(s, a, { name: '많이', dmg_type: '술', dmg_dice: '24' }); r = await click(s, 'dmg', a);
  eq('24 dice', [r.computed.d20, r.computed.mo, r.computed.mr, r.computed.ach], [6, 4, '6, 6, 6, 6', '144']); not('no fixed value', r.macro, '{{plus='); eq('card draws 20 dice', [/computed::d20\b/.test(TPL), /computed::d21\b/.test(TPL), /const CARD_DICE = 20;/.test(HTML)], [true, false, true]);
  // ── 아이템
  s = await start({}, KNIGHT); a = rows(s, 'item')[0]; eq('empty item', await click(s, 'say', a), null); await fillRow(s, a, { name: '약초 주머니', kind: '도구', timing: '마이너', count: '3', effect: 'HP [[2d6]] 회복' });
  r = await click(s, 'say', a); has('item', r.macro, '{{title=약초 주머니}} {{who=이레네 폰 로제}} {{kind=도구}} {{timing=마이너}} {{count=3}} {{eff=HP [ [2d6] ] 회복}}');

  checkKnown();
  eq('worker log', sims.flatMap(z => z.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
