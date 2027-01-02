// 우타카제 시트 워커 시험: node utakaze/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/utakaze.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 500)); };
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b) => { s.click(b); await s.settle(); return last(s); };
const c = (r, ...ks) => ks.map(k => r.computed[k]);
(async () => {
  let s = await start(), r;
  eq('new', g(s, 'sheet_type', 'hope', 'hope_max', 'fr1_val', 'look_hair'), ['pc', '0', '6', '0', '']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  // 화면의 단추마다 워커가 답하고, 이름이 같다
  s = await start({}, { courage: '2', wisdom: '2', love: '2' });
  const names = [...HTML.matchAll(/name="act_s([a-z]+)" title="([^"]+) 판정"><small>([^<]+)</g)];
  eq('9 skills', names.length, 9);
  for (const [, k, n, t] of names) { has(`skill ${k}`, (await click(s, `s${k}`)).macro, `{{title=${t}}}`); has(n, t, `＋${n}`); }
  // 고르기 표 = 워커의 1D6 표
  const opts = a => [...HTML.matchAll(new RegExp(`name="attr_${a}" value="([^"]+)"`, 'g'))].map(m => m[1]);
  for (const a of ['look_hair', 'look_eye', 'look_skin', 'gear_head', 'gear_body', 'gear_melee', 'gear_shoot', 'gear_inst']) {
    const got = [];
    for (let n = 1; n <= 6; n++) { s = await start({ dice: [n] }); await click(s, `r${a.replace('_', '')}`); got.push(s.get(a)); }
    eq(a, [...new Set(got)], opts(a));
  }

  // ── 다이스 풀
  s = await start({}, { courage: '5', lv_fight: '1', mt2_love: '4', mt2_lv_song: '2' });
  eq('pools', g(s, 'dp_fight', 'dp_ride', 'dp_hunt', 'mt2_dp_song', 'mt2_dp_talk'), ['6', '5', '', '6', '4']);
  s.set('courage', ''); s.set('lv_fight', ''); await s.settle(); eq('cleared', g(s, 'dp_fight'), ['']);

  // ── 행위 판정
  s = await start({ dice: [3, 5, 3, 3, 5, 1], queries: { '난이도': '3', '판정': '0' } }, { courage: '5', lv_fight: '1', uta_dragon: '5', hope: '2', character_name: '가' });
  r = await click(s, 'sfight');
  eq('3 of a kind, 2 sets', c(r, 'ok', 'hit', 'rest', 'res'), [1, '3 3 3 / 5 5', '1', '3성공 · 2세트']);
  has('sub', r.computed.sub, '행위 판정 · 난이도 3 · 6D6'); has('reroll button', r.macro, '{{cid=@{character_id}}}'); has('asks critical', r.macro, '크리티컬 콜,1');
  // 리롤: 희망 1 을 쓰고 같은 다이스 수와 난이도로
  s.dice && s.dice.push(1, 2, 3, 4, 5, 6);
  r = await click(s, 'rr'); eq('reroll', [g(s, 'hope')[0], /6d6/.test(r.macro), /\?\{/.test(r.macro), /리롤/.test(r.computed.sub), /난이도 3/.test(r.computed.sub)], ['1', true, false, true, true]);
  await click(s, 'rr'); r = await click(s, 'rr'); eq('no hope', [g(s, 'hope')[0], r.computed.res], ['0', '희망 없음']);
  // 난이도 미달 · 같은 눈 없음
  s = await start({ dice: [2, 2, 1], queries: { '난이도': '3' } }, { love: '3' });
  r = await click(s, 'ssong'); eq('below difficulty', c(r, 'ok', 'res'), [2, '실패 (2성공)']); eq('no dragon, no critical question', /크리티컬/.test(r.macro), false);
  s = await start({ dice: [1, 2, 3] }, { love: '3' }); r = await click(s, 'ssong'); eq('no pair', c(r, 'ok', 'res', 'hit'), [2, '실패', '-']);
  // 크리티컬 콜: 용의 다이스 눈 × 2, 세트 1
  s = await start({ dice: [6, 6, 2, 2, 2], queries: { '판정': '1', '난이도': '4' } }, { wisdom: '5', uta_dragon: '6' });
  r = await click(s, 'shunt'); eq('critical call', c(r, 'ok', 'hit', 'rest', 'res'), [1, '6 6', '2 2 2', '4성공 · 1세트']); has('critical sub', r.computed.sub, '크리티컬 콜 · 용의 다이스 6 노래');
  s = await start({ dice: [1, 1, 1], queries: { '판정': '1' } }, { wisdom: '3', uta_dragon: '6' }); r = await click(s, 'shunt'); eq('critical miss', c(r, 'ok', 'res'), [2, '실패']);
  // 동료: 셋째 기능 이름, 리롤 · 크리티컬 없음, GM에게
  s = await start({ dice: [4, 4, 4] }, { mt3_courage: '2', mt3_lv_ride: '1', mt3_ride_kind: '비행', mt3_name: '오리', roll_display_to: '/w gm ', uta_dragon: '4' });
  r = await click(s, 'm3ride'); has('mate title', r.macro, '{{title=용기＋비행}} {{who=오리}}'); eq('mate', [r.macro.startsWith('/w gm &{template:utakaze}'), /cid=/.test(r.macro), /크리티컬/.test(r.macro), r.computed.res], [true, false, false, '3성공 · 1세트']);

  // ── 희망 · 우정
  s = await start({}, { hope_max: '7', hope: '9' }); eq('hope capped', g(s, 'hope'), ['7']);
  s = await start({ dice: [3, 2, 5] }, { fr1_name: '나', fr1_val: '5' }); eq('max follows', g(s, 'fr1_val_max'), ['5']);
  r = await click(s, 'fj1'); eq('level 2 needs 3', [r.computed.ok, r.computed.res, ...g(s, 'fr1_val', 'fr1_val_max')], [1, '우정 5 → 6', '6', '6']);
  r = await click(s, 'fj1'); eq('2 fails', [r.computed.ok, ...g(s, 'fr1_val')], [2, '6']);
  r = await click(s, 'fu1'); eq('use', [r.computed.res, ...g(s, 'fr1_val', 'fr1_val_max')], ['희망 +5', '5', '6']);
  s = await start({ dice: [6] }, { fr2_val: '20' }); await click(s, 'fj2'); eq('cap 20', g(s, 'fr2_val_max'), ['20']);
  r = await click(s, 'fu3'); eq('none to use', r.computed.res, '우정 없음');
  for (const [max, need] of [[1, 2], [4, 2], [5, 3], [9, 4], [13, 5], [17, 6]]) { s = await start({ dice: [1] }, { fr1_val: String(max) }); has(`need ${max}`, (await click(s, 'fj1')).computed.sub, `${need} 이상`); }
  console.log(`test: ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
