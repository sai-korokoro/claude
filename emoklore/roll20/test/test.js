// 에모크로아 시트 워커 시험: node emoklore/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/emoklore.html'), 'utf8');
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(-600)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(-600)); };
const str = x => (x == null ? '' : String(x)), g = (s, ...ks) => ks.map(k => str(s.get(k)));
const sims = [];
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b, row) => { const n = s.rolls.length; s.click(b, row); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const rows = (s, sec) => [...new Set([...s.attrs.keys()].map(k => (k.match(new RegExp(`^repeating_${sec}_([^_]+)_`)) || [])[1]).filter(Boolean))];
const dice = (r, n) => Array.from({ length: n }, (_, i) => [r.computed[`d${i + 1}`], r.computed[`s${i + 1}`]]);
const AB = { body: '3', dex: '3', spirit: '4', sense: '5', intel: '4', charm: '3', social: '3', luck: '4' };
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'resonance', 'res_rise', 'hp_max', 'mp_max', 'ab_points', 'sk_points', 'ab_over', 'sk_over', 'tg_investigate', 'tg_search'), ['1', '1', '1', '', '', '0', '0', '0', '0', '', '']);
  eq('rows', [rows(s, 'echo').length, rows(s, 'extra').length], [5, 2]);
  s.open(); await s.settle(); eq('opened again: no more rows', [rows(s, 'echo').length, rows(s, 'extra').length], [5, 2]);
  await click(s, 'addecho'); await click(s, 'addextra'); eq('plus buttons', [rows(s, 'echo').length, rows(s, 'extra').length], [6, 3]);
  const added = `repeating_extra_${rows(s, 'extra')[2]}_`; eq('added skill', g(s, `${added}name`, `${added}ability`, `${added}level`, `${added}target`, 'sk_points'), ['전문 지식', 'intel', '1', '1', '1']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('no unfilled marks', /@[A-Z]+[\d]*(-->|\*\/)/.test(HTML), false);
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons: 48 skills + roll + resonate + two plus', [acts.length, new Set(acts.map(a => a[0])).size, acts.filter(a => !a[1]).length], [52, 52, 0]);
  eq('35 skills have levels', new Set([...BODY.matchAll(/type="radio" name="attr_(sk_[a-z]+)"/g)].map(m => m[1])).size, 35);
  eq('47 emotions, three times', (BODY.match(/<optgroup/g) || []).length + '/' + (BODY.match(/<select name="attr_emo_outer"[\s\S]*?<\/select>/)[0].match(/<option/g) || []).length, '15/48');
  // 매크로의 칸은 모두 템플릿에 있다
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1]));
  const checkKnown = () => eq('macro fields are in the template', [...new Set(sims.flatMap(x => x.rolls).flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])))].filter(k => !known.has(k) && k !== 'ds' && k !== 'ri'), []);

  // ── HP = 신체 + 10, MP = 정신 + 지력, 포인트 합계 (운세는 안 셈)
  s = await start({}, AB); eq('max', g(s, 'hp_max', 'mp_max', 'ab_points', 'ab_over'), ['13', '8', '25', '0']);
  s.set('body', '6'); await s.settle(); eq('over 25', g(s, 'hp_max', 'ab_points', 'ab_over'), ['16', '28', '1']);
  s.set('body', ''); s.set('spirit', ''); await s.settle(); eq('blank', g(s, 'hp_max', 'mp_max'), ['', '4']);

  // ── 판정치: 기본 = 능력치, 나머지 = 능력치 + 레벨, 응급처치 · 소생 = 능력치 ÷ 2 올림
  s = await start({}, { ...AB, intel: '5' });
  eq('base skills', g(s, 'tg_investigate', 'tg_perceive', 'tg_negotiate', 'tg_news', 'tg_athletics', 'tg_fortune', 'tg_firstaid'), ['3', '5', '3', '3', '3', '4', '3']);
  eq('not learned', g(s, 'tg_search', 'tg_revive'), ['', '']);
  for (const [k, v] of Object.entries({ sk_search: '1', sk_observe: '2', sk_intuition: '3', ab_intuition: 'luck', sk_revive: '2', ab_revive: 'intel', sk_psychic: '1' })) s.set(k, v);
  await s.settle(); eq('learned', g(s, 'tg_search', 'tg_observe', 'tg_intuition', 'tg_revive', 'tg_psychic'), ['6', '7', '7', '3', '5']);
  eq('points 1 + 5 + 15 + 5x2 + 1x2', g(s, 'sk_points', 'sk_over'), ['33', '1']);
  s.set('ab_revive', 'spirit'); s.set('sk_intuition', '0'); await s.settle(); eq('change ability, drop level', g(s, 'tg_revive', 'tg_intuition', 'sk_points', 'sk_over'), ['2', '', '18', '0']);
  // 그 밖의 기능
  const x = `repeating_extra_${rows(s, 'extra')[0]}_`;
  s.set(`${x}level`, '2'); await s.settle(); eq('extra row', g(s, `${x}name`, `${x}target`, 'sk_points'), ['전문 지식', '7', '23']);
  s.set(`${x}skill`, 'shooting'); await s.settle(); eq('skill change picks its ability, EX costs double', g(s, `${x}name`, `${x}ability`, `${x}target`, 'sk_points'), ['사격', 'dex', '5', '28']);
  s.set(`${x}ability`, 'sense'); await s.settle(); eq('second ability', g(s, `${x}ability`, `${x}target`), ['sense', '7']);
  s.remove(x.slice(0, -1)); await s.settle(); eq('row removed', g(s, 'sk_points'), ['18']);
  // 감정 속성
  s = await start({}, { emo_outer: '호기심', emo_inner: '고독', emo_root: '동경' }); eq('emotions', g(s, 'emo_outer_kind', 'emo_inner_kind', 'emo_root_kind'), ['(욕망)', '(상처)', '(이상)']);
  s.set('emo_inner', ''); await s.settle(); eq('emotion cleared', g(s, 'emo_inner_kind'), ['']);

  // ── 기능 판정: 성공수 = 판정치 이하 + 1 의 개수 − 10 의 개수
  s = await start({ dice: [7, 1, 10] }, { ...AB, character_name: '서유진', sk_observe: '3' }); r = await click(s, 'robserve');
  has('computed first', r.macro, '&{template:emoklore} {{d1=[[0]]}}'); has('dice', r.macro, '{{ds=[[3d10]]}} {{title=관찰안}} {{who=서유진}} {{k1=주사위}} {{v1=3D}} {{k2=판정치}} {{v2=8}} {{k3=능력}} {{v3=오감}}'); not('not resonance', r.macro, '{{reso=');
  eq('faces', [dice(r, 4), r.computed.su, r.computed.nm], [[[7, 2], [1, 3], [10, 4], [0, 0]], '2', '더블']);
  for (const [ds, su, nm] of [[[10, 10, 9], '−2', '펌블'], [[9, 9, 10], '−1', '펌블'], [[9, 9, 9], '0', '실패'], [[1, 10, 9], '1', '싱글'], [[1, 10, 10], '0', '실패'], [[8, 8, 8], '3', '트리플'], [[1, 8, 8], '4', '미라클'], [[1, 1, 1], '6', '미라클']]) {
    s = await start({ dice: ds }, { ...AB, sk_observe: '3' }); r = await click(s, 'robserve'); eq(`result ${ds}`, [r.computed.su, r.computed.nm], [su, nm]);
  }
  s = await start({}, AB); eq('level 0 does not roll', await click(s, 'robserve'), null); eq('extra level 0 does not roll', await click(s, 'roll', `repeating_extra_${rows(s, 'extra')[0]}`), null);
  s = await start({ dice: [2] }, AB); r = await click(s, 'rfirstaid'); has('first aid', r.macro, '{{ds=[[1d10]]}}'); has('half', r.macro, '{{v2=2}}'); eq('single', r.computed.nm, '싱글');
  s = await start({ dice: [2] }, { ...AB, sk_art: '1', ab_art: 'sense', kind_art: '사진 {{x}} [[1d6]]\n인화' }); r = await click(s, 'rart'); has('kind in the title, safe text', r.macro, '{{title=예술: 사진 ｛｛x｝｝ [ [1d6] ] 인화}}'); has('chosen ability', r.macro, '{{v2=6}} {{k3=능력}} {{v3=오감}}');
  // 모든 기능 단추가 제 이름 · 제 판정치로 굴린다
  s = await start({}, { ...AB, ...Object.fromEntries([...new Set([...BODY.matchAll(/type="radio" name="attr_(sk_[a-z]+)"/g)].map(m => m[1]))].map(k => [k, '1'])) });
  for (const [, k, name] of BODY.matchAll(/name="act_r([a-z]+)" title="([^"]+) 판정"/g)) { if (k === 'esonate') continue; r = await click(s, `r${k}`); eq(`roll ${k}`, [r.macro.includes(`{{title=${name}}}`), r.macro.includes(`{{v2=${s.get(`tg_${k}`)}}}`)], [true, true]); }
  // 수정: 한 번 쓰면 지운다
  s = await start({ dice: [9, 9, 9] }, { ...AB, sk_observe: '2', mod_dice: '+1', mod_target: '2' }); r = await click(s, 'robserve');
  has('mods', r.macro, '{{v1=3D (2 + 1)}} {{k2=판정치}} {{v2=9 (7 + 2)}}'); eq('mods hit', r.computed.su, '3'); eq('mods cleared', g(s, 'mod_dice', 'mod_target'), ['', '']);
  s = await start({ dice: [5] }, { ...AB, sk_observe: '1', mod_dice: '-3', mod_target: '-2' }); r = await click(s, 'robserve'); has('at least one die', r.macro, '{{ds=[[1d10]]}}'); has('minus', r.macro, '{{v2=4 (6 − 2)}}'); eq('miss', r.computed.nm, '실패');
  // 그 밖의 기능 판정
  s = await start({ dice: [3, 4] }, AB); const y = `repeating_extra_${rows(s, 'extra')[1]}`; s.set(`${y}_level`, '2'); s.set(`${y}_ability`, 'charm'); s.set(`${y}_kind`, '방송국'); await s.settle();
  r = await click(s, 'roll', y); has('extra roll', r.macro, '{{ds=[[2d10]]}} {{title=업계: 방송국}}'); has('extra target', r.macro, '{{v2=5}} {{k3=능력}} {{v3=매력}}');

  // ── 공명 판정: 레벨만큼, 완전 일치 두 배, 근원 속성 일치 하나 더. 성공하면 상승만큼 오른다
  for (const [m, n, label] of [['0', 3, '없음'], ['1', 4, '근원 속성 일치'], ['2', 6, '완전 일치']]) {
    s = await start({ dice: Array(n).fill(9) }, { resonance: '3', res_power: '5', res_match: m }); r = await click(s, 'resonate');
    has(`match ${label}`, r.macro, `{{ds=[[${n}d10]]}}`); has('kv', r.macro, `{{k1=강도}} {{v1=5}} {{k2=상승}} {{v2=1}} {{k3=매칭}} {{v3=${label}}}`); eq('fail: stays', [r.computed.nm, r.computed.up, r.computed.to, r.computed.hw, s.get('resonance')], ['실패', 0, 3, 0, '3']);
  }
  s = await start({ dice: [5, 6] }, { resonance: '2', res_power: '5', res_rise: '2' }); r = await click(s, 'resonate'); has('from', r.macro, '{{reso=1}} {{from=2}}'); eq('success: up by the rise', [r.computed.nm, r.computed.up, r.computed.to, r.computed.hw, s.get('resonance')], ['싱글', 1, 4, 0, '4']);
  s = await start({ dice: [5, 5, 1, 2, 2] }, { resonance: '3', res_power: '5', res_match: '1', res_rise: '1D3' }); r = await click(s, 'resonate'); has('dice rise', r.macro, '{{ri=[[1d3]]}}'); has('shown', r.macro, '{{v2=1D3}}'); eq('howling', [r.computed.nm, r.computed.hw, r.computed.to, s.get('resonance')], ['미라클', 1, 5, '5']);
  s = await start({ dice: [9] }, { resonance: '', res_power: '', res_rise: '' }); r = await click(s, 'resonate'); has('empty resonance rolls one die', r.macro, '{{ds=[[1d10]]}}');
  s = await start({ dice: [4, 4, 9] }, { resonance: '2', res_power: '4', mod_dice: '1' }); r = await click(s, 'resonate'); has('bonus die', r.macro, '{{k4=주사위}} {{v4=3D (2 + 1)}}'); eq('mods cleared', g(s, 'mod_dice'), ['']);
  // 주사위가 많으면 20개까지 그리고 나머지는 숫자로
  s = await start({ dice: Array(24).fill(9) }, { resonance: '12', res_power: '9', res_match: '2' }); r = await click(s, 'resonate');
  eq('24 dice', [r.computed.d20, r.computed.mo, r.computed.mr, r.computed.su, r.computed.nm], [9, 4, '9, 9, 9, 9', '24', '카타스트로프']);
  eq('card draws 20 dice', [/computed::d20\b/.test(TPL), /computed::d21\b/.test(TPL), /const CARD_DICE = 20;/.test(HTML)], [true, false, true]);

  checkKnown();
  eq('worker log', sims.flatMap(z => z.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
