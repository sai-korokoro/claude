// 건독 리바이스드 시트 워커 시험: node gundog/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/gundog.html'), 'utf8');
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate')), WORKER = HTML.slice(HTML.indexOf('<script'));
const SAMPLE = JSON.parse(fs.readFileSync(path.join(__dirname, 'samples.json'), 'utf8'))[0];
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k) == null ? '' : s.get(k)));
const sims = [];
const start = async (attrs = {}, dice = [], rows = []) => {
  const s = makeSim(HTML, { dice }); sims.push(s); s.rowNames = rows.map(r => s.addRow('weapons', r)); s.open(); await s.settle();
  Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s;
};
const click = async (s, b, row) => { const n = s.rolls.length; s.click(b, row); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const set = async (s, o) => { Object.entries(o).forEach(([k, v]) => s.set(k, v)); await s.settle(); };
const rowIds = s => [...new Set([...s.attrs.keys()].map(k => (k.match(/^repeating_weapons_([^_]+)_/) || [])[1]).filter(Boolean))];
const c = (r, ...ks) => ks.map(k => r.computed[k]);

(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new sheet is blank', g(s, 'sheet_version', 'shoot_rate', 'rt_handgun', 'move', 'hp_max', 'upkeep_total', 'cp_mod', 'cp_text', 'i_fm'), ['1', '', '', '', '', '', '0', '±0%', '']);
  eq('two empty weapons', rowIds(s).length, 2); s.open(); await s.settle(); eq('opened again', rowIds(s).length, 2);
  await click(s, 'addweapon'); eq('plus', rowIds(s).length, 3);
  eq('no placeholder / table / page tags / act with _', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML), /name="act_[^"]*_/.test(HTML)], [false, false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)], cell = a => /^[ij][mb]\d{4}$/.test(a);
  eq('grid cells', acts.filter(a => cell(a[1])).length, 232); eq('buttons have a title', acts.filter(a => !cell(a[1]) && !/title="[^"]+"/.test(a[2])).map(a => a[1]), []);
  const names = new Set([...WORKER.matchAll(/CARD_DICE = (\d+)/g)].map(m => m[1])); eq('card dice', [[...names], (TPL.match(/\{\{#rollGreater\(\) computed::d\d+ 0/g) || []).length], [['12'], 12]);

  // ── 견본 캐릭터: 공식 시트의 셈
  s = await start(SAMPLE.attrs, [], SAMPLE.rows.weapons); const [W1, W2] = s.rowNames;
  eq('bases', g(s, 'shoot_base', 'melee_base', 'motion_base', 'percept_base', 'negot_base', 'culture_base', 'tech_base'), ['27', '29', '31', '30', '21', '23', '24']);
  eq('rates', g(s, 'shoot_rate', 'melee_rate', 'motion_rate', 'percept_rate', 'negot_rate', 'culture_rate', 'tech_rate'), ['67', '54', '66', '55', '36', '38', '44']);
  eq('skills', g(s, 'rt_handgun', 'rt_rifle', 'rt_heavy', 'rt_tough', 'rt_athletics', 'rt_aware', 'rt_tactics', 'rt_drive'), ['77', '87', '67', '64', '86', '75', '48', '54']);
  eq('move and hp', g(s, 'move', 'move_slow', 'move_full', 'hp_max'), ['10', '5', '40', '42']);
  eq('upkeep', g(s, 'upkeep_total', 'v_cost', 'convert_total'), ['600', '180', '205']);
  eq('cp', g(s, 'cp_mod', 'cp_text', 'i_fm', 'i_fb', 'j_fm', 'j_fb'), ['-10', '−10%', 'h04 w07', 'h03 w03', 'h05 w10', '']);
  eq('weapon 1 hit rates', g(s, ...['r0', 'r1', 'r2', 'r3', 'q0', 'q2', 'pent'].map(k => `${W1}_${k}`)), ['47', '62', '67', '42', '', '87', '7']);
  eq('weapon 2 hit rates', g(s, ...['r0', 'r1', 'r2', 'r3', 'pent'].map(k => `${W2}_${k}`)), ['62', '57', '22', '', '2']);
  eq('npc skills', g(s, 'n_shoot1_r', 'n_melee1_r', 'n_melee2_r', 'n_percept1_r', 'n_tech1_r'), ['47', '52', '52', '48', '']);
  // 현재 칸이 있으면 그것으로, 큰 금액은 쉼표
  await set(s, { pow_now: '5', agi_now: '6', life_cost: '1,300' });
  eq('current values', g(s, 'shoot_base', 'melee_base', 'move', 'hp_max', 'i_fm', 'upkeep_total'), ['25', '21', '8', '36', 'h03 w07', '1,600']);
  await set(s, { pow_now: '', agi_now: '' }); eq('back', g(s, 'melee_base', 'move'), ['29', '10']);

  // ── 스킬 판정: 비고 · CP · 수정, 배어리 · 펌블 · 크리티컬
  s = await start(SAMPLE.attrs, [38, 96, 40, 1, 100, 65, 66, 10, 90]);
  r = await click(s, 'raware'); has('kv', r.macro, '{{k1=성공률}} {{v1=65%}} {{k2=비고}} {{v2=−10}} {{k3=LV}} {{v3=2}}'); has('title', r.macro, '{{title=상황파악}} {{who=한도윤}}'); eq('38 hits', c(r, 'a', 'b', 'st', 'res', 'ach', 'btn'), [3, 8, 1, 1, '13', 0]);
  r = await click(s, 'rhandgun'); has('cp shown', r.macro, '{{v1=57%}} {{k2=비고}} {{v2=−10}} {{k3=CP}} {{v3=−10}}'); eq('96 misses', c(r, 'a', 'b', 'st', 'res'), [9, 6, 0, 0]);
  r = await click(s, 'rtough'); not('no cp on 강인함', r.macro, '{{k2=CP}}'); eq('40 crits', c(r, 'st', 'res', 'ach', 'btn'), [2, 2, '21', 0]); eq('no weapon, no bonus', g(s, 'mod_dmg'), ['']);
  await set(s, { mod_rate: '-200' }); r = await click(s, 'rmental'); has('minus rate', r.macro, '{{v1=−135%}} {{k2=수정}} {{v2=−200}}'); eq('01 always hits', c(r, 'a', 'b', 'st', 'res', 'ach'), [0, 1, 1, 4, '2']); eq('spent', g(s, 'mod_rate'), ['']);
  await set(s, { mod_rate: '100' }); r = await click(s, 'raware'); eq('00 fumbles even at 165%', c(r, 'a', 'b', 'st', 'res', 'btn'), [0, 0, 0, 3, 0]);
  r = await click(s, 'raware'); eq('65 = rate hits', c(r, 'st', 'res', 'ach'), [1, 1, '13']); r = await click(s, 'raware'); eq('66 misses', c(r, 'st'), [0]);
  r = await click(s, 'raware'); eq('10 crits', c(r, 'a', 'b', 'st', 'ach'), [1, 0, 2, '22']); r = await click(s, 'raware'); eq('90 over the rate: miss', c(r, 'st', 'res'), [0, 0]);
  // 달성치 판정: 2D9(0~9) + LV, 수정은 10 의 자리로
  s = await start(SAMPLE.attrs, [8, 10, 9, 9, 3, 3]); await set(s, { mod_mode: '2' }); r = await click(s, 'rmental'); has('two dice', r.macro, '{{ds=[[2d10]]}}'); eq('8 + 0 + LV1', c(r, 'a', 'b', 'ach'), [8, 0, '9']); eq('back to DR', g(s, 'mod_mode'), ['1']);
  await set(s, { mod_mode: '2', mod_rate: '-20' }); r = await click(s, 'raware'); has('to tens', r.macro, '{{k2=수정}} {{v2=−3}}'); eq('note and mod', c(r, 'ach'), ['17']); eq('both cleared', g(s, 'mod_mode', 'mod_rate'), ['1', '']);

  // ── 공격 → 대미지 → 표
  s = await start(SAMPLE.attrs, [36, 6, 5, 4, 7, 3, 30, 6, 5, 4, 2, 100, 2, 9, 99, 62, 3, 3, 10, 10], SAMPLE.rows.weapons); const [A, B] = s.rowNames;
  r = await click(s, 'h1', A); has('attack', r.macro, '{{title=솔개 카빈}} {{who=한도윤}} {{k1=근거리}} {{v1=−5}} {{k2=성공률}} {{v2=62%}}'); has('pen', r.macro, '{{pen=+ 5}}'); eq('hit', c(r, 'st', 'ach', 'tot', 'btn'), [1, '11', '16', 1]);
  has('chat button', r.macro, `{{nd=[비관통D](~@{character_id}|${A}_nd)}} {{ndt=2D6+2}} {{pd=[관통D](~@{character_id}|${A}_pd)}} {{pdt=3D6+4}}`); has('fumble button', r.macro, '{{fb=[사격 펌블표](~@{character_id}|fshoot)}} {{fbn=사격 펌블표}}');
  r = await click(s, 'pd', A); has('damage dice', r.macro, '{{ds=[[3d6]]}}'); has('penalty', r.macro, '{{tb=[사격 대미지 페널티표](~@{character_id}|tshoot)}} {{tbn=사격 대미지 페널티표}} {{tbt=2D9}}'); eq('19', c(r, 'd1', 'd2', 'd3', 'd4', 'mo', 'dt', 'btn'), [6, 5, 4, 0, 0, 19, 4]);
  r = await click(s, 'tshoot'); eq('2D9', c(r, 'a', 'b', 'ach'), [7, 3, 10]);
  r = await click(s, 'h1', A); eq('crit', c(r, 'st', 'res', 'ach', 'tot', 'btn'), [2, 2, '22', '27', 2]); has('one more die on the button', r.macro, '{{pct=3D6+4 +1D6}}'); eq('bonus kept', g(s, 'mod_dmg'), ['1']);
  r = await click(s, 'pd', A); has('4 dice', r.macro, '{{ds=[[4d6]]}}'); has('shown', r.macro, '{{k2=대미지 보너스}} {{v2=+1D6}}'); eq('21', c(r, 'dt', 'btn'), [21, 4]); eq('bonus spent', g(s, 'mod_dmg'), ['']);
  r = await click(s, 'h1', A); eq('00', c(r, 'res', 'btn'), [3, 3]); r = await click(s, 'fshoot'); eq('fumble table', c(r, 'ach'), [11]);
  r = await click(s, 'h0', B); eq('신뢰성 99: 99 도 펌블', c(r, 'res', 'btn'), [3, 3]);
  r = await click(s, 'h0', B); eq('62 at 62', c(r, 'st', 'tot'), [1, '10']);
  r = await click(s, 'nd', B); has('+5 on 비관통', r.macro, '|tshootn)}}'); has('+5 shown', r.macro, '{{tbt=2D9+5}}'); eq('1D6+2', c(r, 'dt', 'btn'), [5, 0]);
  const n0 = s.rolls.length; await click(s, 'h3', B); eq('× cannot shoot', s.rolls.length, n0);
  r = await click(s, 'k2', A); has('bracket', r.macro, '{{k1=중거리}} {{v1=+20}} {{k2=성공률}} {{v2=87%}}');
  r = await click(s, 'tshootn'); has('+5', r.macro, '{{v1=+5}}');
  // 달성치 판정으로 골라 두어도 공격은 D%, 골라 둔 것은 지운다
  s = await start(SAMPLE.attrs, [50], SAMPLE.rows.weapons); await set(s, { mod_mode: '2' }); r = await click(s, 'h0', s.rowNames[1]); has('attack is d100', r.macro, '{{ds=[[1d100]]}}'); eq('mode back', g(s, 'mod_mode'), ['1']);
  // 무기에 따른 표: 격투 · 투척 · 폭발물
  for (const [skill, fb, tb] of [['무기전투', 'fmelee', 'tmelee'], ['격투', 'fmelee', 'tmelee'], ['투척', 'fthrow', 'tmelee'], ['폭발물', 'fthrow', 'tany'], ['저격', 'fshoot', 'tshoot']]) {
    await set(s, { vw1_name: '시험', vw1_skill: skill, vw1_m0: '0', vw1_pd: '2d6', vw1_nd: '-', vw1_pen: '3' }); r = await click(s, 'vxh0'); has(skill, r.macro, `|${fb})}}`); not(`${skill} no 비관통`, r.macro, '{{nd='); r = await click(s, 'vxpd'); has(`${skill} table`, r.macro, `|${tb})}}`);
  }
  eq('no dice, no damage', await click(s, 'vxnd'), null);
  await set(s, { vw1_pd: '14D6-3', mod_dmg: '-1' }); r = await click(s, 'vxpd'); has('13 dice', r.macro, '{{ds=[[13d6]]}}'); eq('12 drawn, 1 as text', c(r, 'd12', 'mo', 'mr', 'dt'), [1, 1, '1', 10]);

  // ── CP 관리표: 넣기 · 빼기 · 옮기기 · 백팩 · 틀 밖 · 크기 바꾸기
  s = await start({ pow: '7', con: '7', i1_name: '가', i1_w: '2', i1_s: '4', i2_w: '2', i2_s: '3', i3_w: '1', i3_s: '2', i3_loc: '백팩', i4_w: '9', i4_s: '9', i5_name: '크기 없음' });
  await click(s, 'iput1'); await click(s, 'iput2'); eq('first free places', g(s, 'i1_at', 'i2_at'), ['gm r01 c01 h02 w04', 'gm r01 c05 h02 w03']);
  await click(s, 'iput5'); eq('no size, not placed', g(s, 'i5_at'), ['']); await click(s, 'iput3'); eq('no backpack yet', g(s, 'i3_at'), ['']);
  await set(s, { backpack: '중' }); await click(s, 'iput3'); eq('in the backpack', g(s, 'i3_at', 'i_fb', 'cp_mod'), ['gb r01 c01 h01 w02', 'h03 w03', '0']);
  await click(s, 'im0808'); eq('no pick, no move', g(s, 'i2_at'), ['gm r01 c05 h02 w03']);
  await click(s, 'ipick2'); eq('picked', g(s, 'i_pick', 'i2_at'), ['2', 'gm r01 c05 h02 w03 sel']); await click(s, 'im0101'); eq('taken place refused', g(s, 'i_pick', 'i2_at'), ['2', 'gm r01 c05 h02 w03 sel']);
  await click(s, 'im0406'); eq('out by a row and a column', g(s, 'i_pick', 'i2_at', 'cp_mod', 'cp_text'), ['', 'gm r04 c06 h02 w03 out', '-20', '−20%']);
  s.dice.push(50); r = await click(s, 'rhandgun'); has('goes to the roll', r.macro, '{{k2=CP}} {{v2=−20}}');
  await click(s, 'ipick3'); await click(s, 'im0301'); eq('backpack → table', g(s, 'i3_at', 'i3_loc'), ['gm r03 c01 h01 w02', '']);
  await click(s, 'ipick3'); await click(s, 'ib0202'); eq('table → backpack', g(s, 'i3_at', 'i3_loc'), ['gb r02 c02 h01 w02', '백팩']);
  await set(s, { i1_s: '7' }); eq('grown in place', g(s, 'i1_at', 'cp_mod'), ['gm r01 c01 h02 w07', '-20']); await set(s, { i1_w: '4' }); eq('no room beside 나 (rows 4-5, columns 6-8): five rows out', g(s, 'i1_at'), ['gm r06 c01 h04 w07 out']);
  await click(s, 'iput2'); eq('taken out', g(s, 'i2_at', 'cp_mod'), ['', '-50']); await click(s, 'iput1'); await click(s, 'iput1'); eq('put again: fits', g(s, 'i1_at', 'cp_mod'), ['gm r01 c01 h04 w07', '0']);
  await set(s, { pow: '4' }); eq('weaker: now two rows out', g(s, 'i_fm', 'i1_at', 'cp_mod'), ['h02 w07', 'gm r01 c01 h04 w07 out', '-20']);
  await click(s, 'iput4'); eq('too big for what is left', g(s, 'i4_at'), ['']); await click(s, 'ipick1'); await click(s, 'ipick1'); eq('pick twice = put down', g(s, 'i_pick'), ['']);
  s = await start({ v_load: '0.5V', j1_w: '1', j1_s: '1' }); eq('0.5V', g(s, 'j_fm'), ['h05 w05']); for (const [v, w] of [['2V', 'h10 w10'], ['5×10', 'h05 w10'], ['', '']]) { await set(s, { v_load: v }); eq(`load ${v}`, g(s, 'j_fm'), [w]); }
  await click(s, 'jput1'); eq('vehicle table', g(s, 'j1_at', 'cp_mod'), ['gm r01 c01 h01 w01 out', '0']);

  // ── 차량 조종 · NPC · 클래스 아츠
  s = await start(SAMPLE.attrs, [12, 44, 1, 52, 6, 53, 20, 38, 9, 35, 36, 47]);
  r = await click(s, 'vspeed'); has('조작성', r.macro, '{{v1=44%}} {{k2=조작성}} {{v2=−10}} {{k3=LV}} {{v3=1}} {{k4=일반 스피드}} {{v4=−2}}'); eq('speed', c(r, 'ach'), ['2']); r = await click(s, 'vhandling'); eq('handling', c(r, 'st', 'ach'), [1, '9']);
  r = await click(s, 'nw1h0'); has('npc', r.macro, '{{title=까치 권총}} {{who=항구 경비원}} {{k1=거리}} {{v1=지근거리}} {{k2=성공률}} {{v2=52%}}'); not('no LV', r.macro, '=LV}}'); eq('01', c(r, 'res', 'ach', 'tot', 'btn'), [4, '1', '3', 1]); has('npc button', r.macro, '|nw1nd)}}');
  r = await click(s, 'nw1h0'); eq('52', c(r, 'st'), [1]); r = await click(s, 'nw1nd'); eq('npc damage', c(r, 'dt'), [8]); has('who', r.macro, '{{who=항구 경비원}}');
  r = await click(s, 'nw2h0'); has('club', r.macro, '|fmelee)}}'); eq('53 of 62', c(r, 'st'), [1]); eq('- cannot', await click(s, 'nw2h2'), null);
  r = await click(s, 'nbshoot'); has('base', r.macro, '{{title=사격계}}'); eq('crit without LV', c(r, 'ach'), ['20']); r = await click(s, 'nspercept1'); has('own skill', r.macro, '{{title=감지}}'); eq('LV1', c(r, 'ach'), ['12']);
  eq('blank slot', await click(s, 'nsshoot2'), null); r = await click(s, 'nqtough'); has('tough', r.macro, '{{v1=52%}} {{k2=LV}} {{v2=1}}'); r = await click(s, 'nqtactics'); has('tactics', r.macro, '{{v1=35%}} {{k2=LV}} {{v2=0}}');
  r = await click(s, 'art1'); has('art', r.macro, '{{title=엄호 사격}} {{who=한도윤}} {{eff='); eq('used', g(s, 'art1_used'), ['1']); eq('empty art', [await click(s, 'art8'), g(s, 'art8_used')[0]], [null, '0']);
  await set(s, { art2_effect: '첫 줄 {{x}} [[1d6]]\n둘째 줄' }); r = await click(s, 'art2'); has('text is safe', r.macro, '첫 줄 ｛｛x｝｝ [ [1d6] ]%NEWLINE%둘째 줄');

  // 단추는 모두 이어져 있다: 워커에 듣는 곳이 있다
  s = makeSim(HTML); const heard = new Set(); { const vm = require('vm'), on = ev => ev.split(/\s+/).forEach(e => heard.add(e)); vm.runInNewContext(WORKER.replace(/<\/?script[^>]*>/g, ''), { on, console, getAttrs() {}, setAttrs() {}, getSectionIDs() {}, generateRowID() {}, startRoll() {}, finishRoll() {} }); }
  const inRow = new Set([...HTML.slice(HTML.indexOf('<fieldset'), HTML.indexOf('</fieldset>')).matchAll(/name="act_([a-z0-9]+)"/g)].map(m => m[1])), all = [...new Set(acts.map(a => a[1]))];
  eq('every button is wired', all.filter(a => !heard.has(inRow.has(a) ? `clicked:repeating_weapons:${a}` : `clicked:${a}`)), []);
  // 워커가 듣는 칸은 시트에 있다 · 쓰는 단추는 시트에 있다
  const fields = new Set([...BODY.matchAll(/name="attr_([^"]+)"/g)].map(m => m[1])); eq('listened fields exist', [...heard].filter(e => e.startsWith('change:')).map(e => e.replace(/^change:(repeating_weapons:)?/, '')).filter(k => !fields.has(k)), []);
  const have = new Set(all); eq('listened buttons exist', [...heard].filter(e => e.startsWith('clicked:')).map(e => e.replace(/^clicked:(repeating_weapons:)?/, '')).filter(k => !have.has(k)), []);
  // 매크로의 칸은 모두 템플릿에 있고, 채팅 단추는 시트에 있다
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1])), macros = sims.flatMap(x => x.rolls).map(x => x.macro);
  eq('macro fields are in the template', [...new Set(macros.flatMap(m => [...m.matchAll(/\{\{([a-z]+\d*)=/g)].map(x => x[1])))].filter(k => !known.has(k) && k !== 'ds'), []);
  eq('chat buttons exist', [...new Set(macros.flatMap(m => [...m.matchAll(/\(~@\{character_id\}\|(?:repeating_weapons_[^_]+_)?([a-z0-9]+)\)/g)].map(x => x[1])))].filter(k => !have.has(k)), []);
  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
