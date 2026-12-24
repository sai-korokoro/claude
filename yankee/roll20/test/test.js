// 양키&요그=소토스 시트 워커 시험: node yankee/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/yankee.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 500)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 500)); };
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [];
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b) => { s.click(b); await s.settle(); return last(s); };
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'sheet_type', 'tension', 'HP', 'HP_max', 'gap_e', 'fumble', 'special'), ['1', 'pc', '4', '15', '50', '1', '2', '12']);
  eq('no targets', g(s, 'A2_value', 'F12_value'), ['', '']);
  eq('no printed skills', [/<option value="" selected>/.test(HTML), /때리기|무기 공격/.test(HTML.slice(0, HTML.indexOf('<rolltemplate')).replace(/title="[^"]*"/g, '').replace(/>때리기<\/button>/g, ''))], [true, false]);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  // 화면의 특기 이름 = 워커의 특기 이름
  const names = [...HTML.matchAll(/name="act_r([a-f])(\d+)" title="([^"]+) 판정"/g)].map(m => [m[1].toUpperCase() + m[2], m[3]]);
  eq('66 skills', names.length, 66);
  s = await start({ dice: Array(200).fill(3) });
  for (const [id, n] of names) has(`skill name ${id}`, (await click(s, `r${id.toLowerCase()}`)).macro, `《${n}/`);

  // ── 목표치: 세로 1 · 옆 분야 2 · 칠한 공백 1 (E 는 처음부터 칠함)
  s = await start({}, { E4: '1' });
  eq('targets', g(s, 'E4_value', 'E6_value', 'D4_value', 'F4_value', 'C4_value'), ['5', '7', '7', '6', '9']);
  s.set('gap_d', '1'); await s.settle();
  eq('gap D painted', g(s, 'D4_value', 'C4_value'), ['6', '8']);
  s.set('gap_e', '0'); await s.settle();
  eq('gap E cleared', g(s, 'F4_value'), ['7']);

  // ── 판정: 눈으로 펌블 · 스페셜, 수정은 달성치에
  s = await start({ dice: [3, 2, 1, 6, 6, 1, 1, 1, 4, 4, 4, 1] }, { D4: '1' });   // 주사위 차례: d1 d2 fd
  r = await click(s, 'rd4');
  has('title', r.macro, '{{title=《집안일/취미4》 판정}}');
  has('computed first', r.macro, '&{template:yankee} {{ok=[[0]]}} {{total=[[0]]}}');
  eq('5 → success', r.computed, { total: 5, ok: 3, fbx: '텐션 −1' });
  r = await click(s, 'rd4'); eq('12 → special', [r.computed.ok, r.computed.total], [1, 12]);
  r = await click(s, 'rd4'); eq('2 → fumble + table 4', r.computed, { total: 2, ok: 2, fbx: '배드 양키의 사신의 가호 +1' });
  s = await start({ dice: [4, 4, 1, 6, 6, 1, 1, 1, 1] }, { D4: '1', mod: '-2', cond6: '1' });
  r = await click(s, 'rd4');
  eq('8 − 2 − 2 = 4 → failure', [r.computed.ok, r.computed.total], [4, 4]);
  has('mods listed', r.macro, '수정치 -2 · 눈 가리기 -2'); has('add', r.macro, '{{add=-4}}');
  r = await click(s, 'rd4'); eq('special by dice even with minus', r.computed.ok, 1);
  s = await start({ dice: [2, 1, 1, 2, 2, 1] }, { D4: '1', special_adj: '-10', fumble_adj: '1' });
  r = await click(s, 'rd4'); eq('fumble value beats special value (3 ≤ 3)', r.computed.ok, 2);
  r = await click(s, 'rd4'); eq('special = fumble + 1', r.computed.ok, 1);
  s = await start({ dice: [1, 2, 1] }, { D4: '1', cond4: '1' });
  r = await click(s, 'rd4'); has('fracture note', r.macro, '골절 — 【HP】 −5');

  // ── 텐션 → 지금 공격력 · 맷집
  s = await start({}, { attack: '2', grit: '1' });
  for (const [t, a, d] of [[1, '0', '0'], [2, '0', '0'], [3, '0', '1'], [4, '2', '1'], [5, '3', '1'], [6, '4', '1'], [7, '2 + 2D6', '1']]) { s.set('tension', String(t)); await s.settle(); eq(`tension ${t}`, g(s, 'attack_now', 'grit_now'), [a, d]); }
  s.set('cond3', '1'); await s.settle(); eq('burn: no attack rise', g(s, 'attack_now'), ['2']);
  s.set('tension', '7'); await click(s, 'tup'); eq('tension cap 7', g(s, 'tension'), ['7']);
  await click(s, 'tdn'); eq('tension −1', g(s, 'tension'), ['6']);

  // ── 배드 양키: 병대 NPC (격파 제외) · 사신의 가호 +2 · 화상 −2
  s = await start({}, { sheet_type: 'by', attack: '0', grit: '2', npc1_atk: '2', npc1_grit: '1', npc2_atk: '3', npc2_grit: '3', npc2_out: '1' });
  eq('soldiers', g(s, 'attack_now', 'grit_now', 'gaho_on'), ['2', '3', '0']);
  s.set('gaho', '7'); await s.settle(); eq('blessing', g(s, 'attack_now', 'grit_now', 'gaho_on'), ['4', '5', '5']);
  s.set('cond3', '1'); await s.settle(); eq('burn −2', g(s, 'attack_now'), ['2']);

  // ── 열혈 판정: 랜덤 특기 + 텐션 수정
  s = await start({ dice: [4, 1, 3, 5, 5, 4, 1, 3, 6, 6] }, { D4: '1' });
  r = await click(s, 'hot');
  eq('hot, normal +5: 10 ≥ 10', [r.computed.ok, r.computed.total], [3, 10]); has('hot text', r.computed.tgx, '《집안일/취미4》 목표치 5 + 5 = 10');
  s.set('tension', '2'); await s.settle(); r = await click(s, 'hot'); eq('fear: always fails', r.computed.ok, 4);
  s = await start({ dice: [4, 1, 3, 2, 2] }, { D4: '1', tension: '7' }); r = await click(s, 'hot'); eq('MAX −1: 4 ≥ 4', r.computed.ok, 3); has('minus', r.computed.tgx, '5 − 1 = 4');
  s = await start({ dice: [4, 1, 3, 5, 6] }, { D4: '1', cond2: '1' }); r = await click(s, 'hot'); eq('curse −2: 9 < 10', [r.computed.ok, r.computed.total], [4, 9]);

  // ── 양키 스킬
  s = await start({ dice: Array(60).fill(4), queries: { '무기 위력': '2D6+4', '다루기 힘듦': '1' } }, { B5: '1', attack: '1', tension: '5', sk1_name: '때리기', sk1_type: '공격', sk1_skill: '《가라테》', sk1_effect: '대미지 5점', sk2_name: '무기 공격', sk2_type: '공격', sk2_skill: '가라테/동아리5',
    sk3_name: '공격', sk3_type: '공격', sk3_skill: '가라테', sk3_tension: '분노 MAX', sk3_effect: '목표에게 (3D6+2)점의 대미지를 준다.', sk4_name: '상주', sk4_type: '상주', sk4_skill: '없음', sk4_effect: '글 {{x}}\n둘째', sk5_name: '보조', sk5_type: '보조', sk5_skill: '동아리' });
  r = await click(s, 'sk1'); has('punch damage 5 + 2', r.macro, '{{dmg=[[(5) + 2]]}}'); has('damage text', r.macro, '{{dms=5 + 공격력 2}}'); has('pc special', r.macro, '{{asp=텐션 +1}}'); not('tension ok', r.macro, '텐션 부족');
  r = await click(s, 'sk2'); has('weapon query', r.macro, '?{무기 위력|1D6+2}'); eq('8 − 1 = 7', [r.computed.ok, r.computed.total], [3, 7]);
  r = await click(s, 'sk3'); has('effect damage', r.macro, '{{dmg=[[(3D6+2) + 2]]}}'); has('low tension', r.macro, '텐션 부족 — 분노 MAX 이상 (지금 텐션 업)');
  r = await click(s, 'sk4'); not('no dice for constant skill', r.macro, '[[1d6]]'); has('escaped', r.macro, '글 ｛｛x｝｝%NEWLINE%둘째');
  r = await click(s, 'sk5'); has('동아리 = 중학 시절 특기', r.macro, '《동아리/중학 시절11》'); not('support has no damage', r.macro, '{{dmg=');
  r = await click(s, 'so1'); not('output only', r.macro, '[[');
  s.set('sk6_name', '예시'); s.set('sk6_tension', '텐션 업'); await s.settle(); r = await click(s, 'so6'); not('no doubled word', r.macro, '텐션 텐션');
  r = await click(s, 'so3'); has('tension label', r.macro, '텐션 분노 MAX');

  // ── 무기 줄
  s.set('wp1_name', '예시'); s.set('wp1_hard', '3'); s.set('wp1_power', '3D6 + 4'); s.set('wp2_name', '예시2'); s.set('wp2_hard', '0'); s.set('wp2_power', '없음'); await s.settle();
  r = await click(s, 'wp1'); has('weapon row', r.macro, '{{dmg=[[(3D6+4) + 2]]}}'); has('uses 무기 공격 skill', r.macro, '《가라테/동아리5》'); eq('8 − 3', r.computed.total, 5);
  r = await click(s, 'wp2'); not('no power → no damage', r.macro, '{{dmg=');

  // ── 친구: 리스펙트 체크 · 이미 체크면 불가
  s = await start({ dice: [5, 3] }, { da1_name: '예시', da1_val: '2' });
  r = await click(s, 'ff1'); has('friend mod', r.macro, '{{v1=+2}}'); eq('respect', g(s, 'da1_resp'), ['1']);
  r = await click(s, 'tp1'); has('already checked', r.macro, '이미 체크');
  s.set('da1_resp', '0'); await s.settle(); r = await click(s, 'tp1'); has('two platoon 2D6', r.macro, '{{pdm=[[2D6]]}}');
  r = await click(s, 'ff2'); has('no friendship', r.macro, '우정도 0');

  // ── 병대 NPC
  s = await start({ dice: [2, 3, 6, 2, 5, 4], queries: { '무기 위력': '1D6+2', '다루기 힘듦': '2' } }, { sheet_type: 'sc', npc1_name: '예시', npc1_kind: '곰', npc1_atk: '2' });
  r = await click(s, 'npa1'); eq('soldier 5 ≥ 5', r.computed, { total: 5, ok: 3 }); has('5 + 2', r.macro, '{{dmg=[[5 + 2]]}}');
  r = await click(s, 'npb1'); eq('soldier weapon 8 − 2 < 7', [r.computed.ok, r.computed.total], [4, 6]);

  // ── 아이템
  s = await start({}, { it_band: '2', it_up: '1', HP: '47' });
  await click(s, 'itband'); eq('band: cap 50', g(s, 'HP', 'it_band'), ['50', '1']);
  s.set('HP', '10'); s.set('cond5', '1'); await s.settle(); r = await click(s, 'itband'); eq('bleeding', g(s, 'HP', 'it_band'), ['10', '0']); has('bleeding text', r.macro, '출혈');
  r = await click(s, 'itband'); has('none left', r.macro, '남은 개수가 없음');
  await click(s, 'itup'); eq('tension item', g(s, 'tension', 'it_up'), ['5', '0']);

  // ── 표 · 귓속말
  s = await start({ dice: [6, 6, 5, 2, 6, 3] }, { roll_display_to: '/w gm ' });
  r = await click(s, 'rsk'); eq('random skill', r.computed.tres, '《돈/취향11》'); eq('whisper', r.macro.startsWith('/w gm &{template:yankee}'), true);
  r = await click(s, 'rcd'); eq('random condition', r.computed.tres, '저주');
  r = await click(s, 'nd66'); eq('D66', r.computed.tres, '36');
  eq('no worker errors', sims.flatMap(x => x.log.filter(l => l[0] === 'ERROR')).map(e => e[1].split('\n')[0]), []);
  console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);
})();
