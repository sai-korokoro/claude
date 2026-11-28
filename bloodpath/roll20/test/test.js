// 블러드패스 시트 워커 시험: node bloodpath/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/bloodpath.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 700)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 400)); };
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const play = async (s, ...cs) => { for (const c of cs) { if (c === 'jk') s.click('kjk'); else { s.set('suit', c[0]); s.click('k' + c.slice(1)); } await s.settle(); } };
(async () => {
  // ── 새 캐릭터 · 금지 사항
  let s = makeSim(HTML); s.open(); await s.settle();
  eq('new: version, type, tab, level, hand, enemy rows', g(s, 'sheet_version', 'sheet_type', 'tab', 'bp_lv', 'hand_n', 'bl_n', 'ek_n', 'mastery'), ['1', 'h', 'c', '1', '3', '—', '6', '1']);
  eq('no placeholder', /placeholder=/.test(HTML), false);
  eq('no table tags', /<table/i.test(HTML), false);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no html/head/body tags', /<(html|head|body)[\s>]/i.test(HTML), false);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('no printed rows or rule texts', /암명시|절명공격|무기 공격|조사의 룰|심플 혈전/.test(HTML), false);
  eq('rows: blood force 3, skills 6, memo 4, enemy skills 12, progress 15, life 20', [
    (HTML.match(/name="act_bl\d+"/g) || []).length, (HTML.match(/name="act_sk\d+"/g) || []).length, (HTML.match(/name="attr_memo\d+_kind"/g) || []).length,
    (HTML.match(/name="act_ek\d+"/g) || []).length, (HTML.match(/name="act_pg\d+"/g) || []).length, (HTML.match(/name="act_lf\d+"/g) || []).length], [3, 6, 4, 12, 15, 20]);

  // ── 카드 패드: 모양 + 숫자, 조커 최대 2 장, 빼기, 비우기, 합계 (그림 10 · A 11 · 조커 11)
  await play(s, 'sa', 'h10', 'dk', 'jk', 'jk', 'jk');
  eq('hand codes', g(s, 'pc1', 'pc2', 'pc3', 'pc4', 'pc5', 'pc6'), ['sa', 'h10', 'dk', 'jx', 'jx', '']);
  eq('hand labels', g(s, 'pc1_k', 'pc1_s', 'pc2_s', 'pc4_k', 'pc4_s'), ['A', '♠', '♥', 'JK', '★']);
  eq('sum', g(s, 'sum_v', 'sum_n'), ['53', '5']);
  s.click('pcx2'); await s.settle();
  eq('remove 2nd', g(s, 'pc1', 'pc2', 'pc5', 'sum_v', 'sum_n'), ['sa', 'dk', '', '43', '4']);
  s.click('clr'); await s.settle();
  eq('clear', g(s, 'pc1', 'sum_n', 'sum_v'), ['', '0', '0']);

  // ── 조사 (230쪽): 첫 카드 + 그 모양의 능력치, 15 이상 성공
  s.set('character_name', '키리시마'); s.set('ab_s', '8'); s.set('ab_c', '10'); s.set('ab_h', '3'); await s.settle();
  await play(s, 'sa'); s.click('inv'); await s.settle();
  let r = last(s).macro;
  has('inv card', r, '&{template:bloodpath} {{title=조사}} {{head=【기】 ♠}} {{bk1=A}} {{bs1=♠}} {{sn=1}} {{inv=1}} {{cv=11}} {{av=8}} {{tot=19}} {{ok=1}}');
  has('inv progress note', r, '{{note2=조사 진행도 +2}}');
  not('human card has no crimson mark', r, '{{v=1}}');
  eq('hand cleared after inv', g(s, 'pc1', 'sum_n'), ['', '0']);
  await play(s, 'd5', 'c9'); s.click('inv'); await s.settle();
  r = last(s).macro;
  has('unmatched suit adds 0, fail', r, '{{rk1=5}} {{rs1=♦}} {{sn=1}} {{inv=1}} {{cv=5}} {{av=0}} {{tot=5}} {{ng=1}}');
  has('unmatched + first only notes', r, '{{note1=대응하는 능력치 없음 · 첫 카드만 셈 (2장 중)}} {{note2=조사 진행도 +1}}');
  await play(s, 'c4'); s.click('inv'); await s.settle();
  has('14 is a fail', last(s).macro, '{{tot=14}} {{ng=1}}');
  await play(s, 'jk'); s.click('inv'); await s.settle();
  has('joker = A + higher ability (정 10)', last(s).macro, '{{head=【정】 ♣}} {{jk1=1}} {{sn=1}} {{inv=1}} {{cv=11}} {{av=10}} {{tot=21}} {{ok=1}}');
  s.click('inv'); await s.settle();
  has('no card picked', last(s).macro, '{{note1=카드 패드에서 낼 카드를 고르세요}}');
  s.set('sheet_type', 'v'); s.set('ab_d', '7'); await s.settle();
  eq('type change → character tab', g(s, 'tab'), ['c']);
  await play(s, 'h6'); s.click('inv'); await s.settle();
  r = last(s).macro;
  has('vampire ♥ uses 혈', r, '{{head=【혈】 ♥}}');
  has('vampire card crimson', r, '{{v=1}}');
  has('vampire total', r, '{{cv=6}} {{av=3}} {{tot=9}} {{ng=1}}');
  s.set('sheet_type', 'h'); await s.settle();

  // ── 블러드패스 강도 (233쪽)
  s.set('bp3', '1'); await s.settle();
  eq('strength 3 without 2 → stays 1, box cleared', g(s, 'bp_lv', 'bp3'), ['1', '0']);
  s.set('bp2', '1'); await s.settle();
  eq('strength 2', g(s, 'bp_lv', 'hand_n', 'bl_n'), ['2', '4', '1']);
  s.set('bp3', '1'); await s.settle();
  eq('strength 3', g(s, 'bp_lv', 'hand_n', 'bl_n'), ['3', '5', '1~3']);
  s.set('bp2', '0'); await s.settle();
  eq('turn theme 1 unchecked → 1, theme 2 cleared', g(s, 'bp_lv', 'hand_n', 'bl_n', 'bp3'), ['1', '3', '—', '0']);

  // ── 혈위 · 특기 말풍선: 낸 카드와 함께 올리고 비움, 강도가 모자라면 알림
  s.set('bl1_name', '피의 서약'); s.set('bl1_timing', '공격'); s.set('bl1_target', '단일'); s.set('bl1_text', '생명 카드를\n1장 더'); await s.settle();
  await play(s, 'sq'); s.click('bl1'); await s.settle();
  r = last(s).macro;
  has('blood force card', r, '{{title=피의 서약}} {{head=혈위}} {{bk1=Q}} {{bs1=♠}} {{sn=1}} {{sum=1}} {{sv=10}} {{kv=1}} {{timing=공격}} {{target=단일}}');
  has('locked note', r, '{{note1=블러드패스 강도가 모자람}}');
  has('newline kept', r, '{{eff=생명 카드를%NEWLINE%1장 더}}');
  eq('hand cleared after use', g(s, 'pc1'), ['']);
  s.set('bp2', '1'); await s.settle(); s.click('bl1'); await s.settle();
  not('strength 2 unlocks row 1', last(s).macro, 'note1');
  not('no cards → no chips', last(s).macro, '{{sn=');
  s.set('bl2_name', '두 번째'); await s.settle(); s.click('bl2'); await s.settle();
  has('row 2 needs strength 3', last(s).macro, '{{note1=블러드패스 강도가 모자람}}');
  s.set('sk1_name', '정밀 사격'); s.set('sk1_timing', '공격'); s.set('sk1_cost', '손패 1장'); s.set('sk1_text', '9 이하'); await s.settle();
  await play(s, 'c9', 'jk'); s.click('sk1'); await s.settle();
  r = last(s).macro;
  has('skill card', r, '{{title=정밀 사격}} {{head=특기}} {{bk1=9}} {{bs1=♣}} {{jk2=1}} {{sn=2}} {{sum=1}} {{sv=20}} {{kv=1}} {{timing=공격}} {{cost=손패 1장}} {{eff=9 이하}}');
  not('empty kv fields skipped', r, '{{target=');
  const n0 = s.rolls.length; s.click('sk2'); await s.settle();
  eq('empty skill name → no card', s.rolls.length, n0);
  s.set('roll_vis', 'gm'); await s.settle(); s.click('sk1'); await s.settle();
  has('whisper to GM', last(s).macro, '/w gm &{template:bloodpath}');
  s.set('roll_vis', ''); await s.settle();

  // ── 조사 진행도 · 정보 개시 (254 · 255쪽)
  s.set('info1_thr', '4'); s.set('info2_thr', '10'); await s.settle();
  eq('info before progress', g(s, 'info1_o', 'info1_b', 'info2_b'), ['wait', '개시까지 4', '개시까지 10']);
  s.click('pg4'); await s.settle();
  eq('progress 4 → info 1 open', g(s, 'prog', 'info1_o', 'info1_b', 'info2_b'), ['4', 'on', '개시', '개시까지 6']);
  s.click('pg4'); await s.settle();
  eq('same cell again → one down', g(s, 'prog', 'info1_b'), ['3', '개시까지 1']);
  s.set('info2_thr', ''); await s.settle();
  eq('no threshold → no badge', g(s, 'info2_o', 'info2_b'), ['', '']);

  // ── 에너미: 생명 카드 · 특기 줄 수
  s = makeSim(HTML); s.open(); await s.settle();
  s.set('sheet_type', 'e'); s.set('life_max', '9'); s.set('life', '6'); await s.settle();
  eq('life pips', g(s, 'life_mv', 'life_v'), ['9', '6']);
  s.click('lf3'); await s.settle();
  eq('click pip 3', g(s, 'life', 'life_v'), ['3', '3']);
  s.click('lf3'); await s.settle();
  eq('click pip 3 again → 2', g(s, 'life'), ['2']);
  s.click('lf12'); await s.settle();
  eq('pip past max ignored', g(s, 'life'), ['2']);
  s.set('life_max', '30'); s.set('life', '40'); await s.settle();
  eq('pips clamp to 20', g(s, 'life_mv', 'life_v'), ['20', '20']);
  for (let i = 0; i < 8; i++) { s.click('ekadd'); await s.settle(); }
  eq('enemy rows max 12', g(s, 'ek_n'), ['12']);
  for (let i = 0; i < 14; i++) { s.click('ekdel'); await s.settle(); }
  eq('enemy rows min 1', g(s, 'ek_n'), ['1']);
  s.set('character_name', '핏빛 사냥꾼'); s.set('ek1_name', '〈피의 일격〉'); s.set('ek1_timing', '공격'); s.set('ek1_gain', '작성'); s.set('ek1_text', '대미지'); await s.settle();
  await play(s, 'h7'); s.click('ek1'); await s.settle();
  r = last(s).macro;
  has('enemy skill card', r, '{{title=〈피의 일격〉}} {{head=에너미 특기}} {{v=1}} {{rk1=7}} {{rs1=♥}} {{sn=1}} {{sum=1}} {{sv=7}} {{kv=1}} {{timing=공격}} {{eff=대미지}}');
  not('gain not posted', r, '작성');

  const warn = s.log.filter(l => l[0] !== 'INFO');
  eq('no worker errors', warn, []);
  console.log(`pass ${pass} · fail ${fail}`);
  process.exit(fail ? 1 : 0);
})();
