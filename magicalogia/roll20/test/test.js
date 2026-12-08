// 마기카로기아 시트 워커 시험: node magicalogia/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/magicalogia.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
(async () => {
  // ── 새 캐릭터 · 금지 꼴
  let s = makeSim(HTML); s.open(); await s.settle();
  eq('new: version', g(s, 'sheet_version'), ['1']);
  eq('new: type pc · 2D6 · archetype closed · 1 release box', g(s, 'sheet_type', 'nd_n', 'ui_jk', 'true_slots'), ['pc', '2', '0', '1']);
  eq('new: empty stats → 0', g(s, 'atk_final', 'def_final', 'src_final', 'atk_bonus'), ['0', '0', '0', '+0']);
  eq('no placeholder', /placeholder=/.test(HTML), false);
  eq('no table tags', /<table/i.test(HTML), false);
  eq('one worker script', (HTML.match(/<script/g) || []).length, 1);
  eq('fixed fields are not auto height', /class="mir[^"]*" name="attr_duty"/.test(HTML), false);

  // ── 능력치: 순수 + 보정 = 최종치
  s.set('atk', '2'); s.set('def', '1'); s.set('src', '3'); await s.settle();
  eq('pure only', g(s, 'atk_bonus', 'atk_final', 'def_final', 'src_final'), ['+0', '2', '1', '3']);
  s.set('cond_weak', '1'); s.set('cond_sick', '1'); s.set('cond_cut', '1'); await s.settle();
  eq('weak · sick · cut −1', g(s, 'atk_bonus', 'atk_final', 'def_final', 'src_bonus', 'src_final'), ['−1', '1', '0', '−1', '2']);
  s.set('wl_battle', '1'); await s.settle();
  eq('battle on cancels on atk · def, not src', g(s, 'atk_bonus', 'atk_final', 'def_final', 'src_final'), ['+0', '2', '1', '2']);
  s.set('def', ''); s.set('wl_battle', '0'); await s.settle();
  eq('never below 0', g(s, 'def_final'), ['0']);

  // ── 봉인 · 불운 개수 → 테두리 거울
  s.set('seal_n', '2'); await s.settle();
  eq('seal count on', g(s, 'seal_on', 'misfortune_on'), ['1', '0']);
  s.set('misfortune_n', '1'); s.set('seal_n', '0'); await s.settle();
  eq('seal 0 off · misfortune on', g(s, 'seal_on', 'misfortune_on'), ['0', '1']);

  // ── 회복: 고른 것만 · 전체
  s.set('cond_drain', '1'); s.set('seal_n', '1'); await s.settle();
  s.set('rec_pick', 'weak'); s.click('recover'); await s.settle();
  eq('recover weak only', g(s, 'cond_weak', 'cond_sick', 'cond_drain', 'seal_n', 'atk_final'), ['0', '1', '1', '1', '2']);
  s.set('rec_pick', 'misfortune'); s.click('recover'); await s.settle();
  eq('recover misfortune count', g(s, 'misfortune_n', 'misfortune_on', 'seal_n'), ['', '0', '1']);
  s.set('rec_pick', 'all'); s.click('recover'); await s.settle();
  eq('recover all', g(s, 'cond_sick', 'cond_cut', 'cond_drain', 'seal_n', 'seal_on', 'def_final', 'src_final'), ['0', '0', '0', '', '0', '0', '3']);

  // ── 다시 열어도 기본값을 덮어쓰지 않음
  s.set('nd_n', '5'); s.open(); await s.settle();
  eq('reopen keeps values', g(s, 'sheet_version', 'nd_n', 'atk'), ['1', '5', '2']);

  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
