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

  // ── 특기 리스트 목표치: 5 + 세로 1 · 옆 영역 2 (칠한 갭 1) · 최대 12 · 습득 없으면 빈칸
  s = makeSim(HTML); s.open(); await s.settle();
  eq('new: fumble 2 special 12 · soul cost 1', g(s, 'fumble_at', 'special_at', 'soul_cost'), ['2', '12', '1']);
  eq('no learned skill → empty targets', g(s, 'sk_star2_t', 'sk_dark12_t'), ['', '']);
  s.set('sk_song2_got', '1'); await s.settle();
  eq('learned 5 · down 1 · next domain 2', g(s, 'sk_song2_t', 'sk_song3_t', 'sk_force2_t', 'sk_dream2_t', 'sk_star2_t'), ['5', '6', '7', '7', '11']);
  eq('cap 12', g(s, 'sk_star12_t', 'sk_dark12_t'), ['12', '12']);
  s.set('gap_3', '1'); await s.settle();
  eq('gap between force | song painted', g(s, 'sk_force2_t', 'sk_star2_t', 'sk_dream2_t'), ['6', '10', '7']);
  s.set('sk_song2_got', '0'); s.set('gap_3', '0'); s.set('sk_star2_got', '1'); await s.settle();
  eq('star → dark without gap 0: far', g(s, 'sk_dark2_t', 'sk_beast2_t'), ['12', '7']);
  s.set('gap_0', '1'); await s.settle();
  eq('gap 0 wraps star ↔ dark', g(s, 'sk_dark2_t', 'sk_dream2_t', 'sk_dark4_t'), ['6', '8', '8']);
  s.set('gap_0', '0'); s.set('sk_star2_got', '0'); s.set('sk_song2_got', '1'); s.set('gap_3', '1'); s.set('gap_4', '1'); await s.settle();
  eq('same as mockup (song 2 · gaps 3 4)', g(s, 'sk_star2_t', 'sk_dream2_t', 'sk_dark2_t'), ['10', '6', '8']);

  // ── 불운: 수가 체크한 칸보다 많으면 고르기 · 불운 칸 목표치 = 스페셜치 · 수 0 이면 모두 풀림
  s.set('misfortune_n', '1'); await s.settle();
  eq('pick mode on', g(s, 'mis_pick', 'misfortune_on'), ['1', '1']);
  s.set('sk_force3_mis', '1'); await s.settle();
  eq('picked: target = special · pick off', g(s, 'sk_force3_t', 'mis_pick', 'sk_force4_t'), ['12', '0', '8']);
  s.set('special_at', '11'); await s.settle();
  eq('special 11 → misfortune target 11', g(s, 'sk_force3_t'), ['11']);
  s.set('special_at', '12'); s.set('misfortune_n', '2'); await s.settle();
  eq('second misfortune opens picking again', g(s, 'mis_pick'), ['1']);
  s.set('misfortune_n', ''); await s.settle();
  eq('count cleared → marks cleared', g(s, 'sk_force3_mis', 'sk_force3_t', 'mis_pick'), ['0', '7', '0']);

  // ── 특기 판정 카드: 수정 전 눈으로 펌블 · 스페셜 · 더블릿, 같은 영역 불운 −1
  const last = () => s.rolls[s.rolls.length - 1];
  const has = (name, str, sub) => eq(name, String(str).includes(sub), true);
  s.dice.push(4, 3); s.click('rforce4'); await s.settle();
  has('skill card title · target', last().macro, '{{title=《흐름》}} {{sub=목표치 8}}');
  eq('plain roll', last().computed, { tot: 7, col: 0, dbl: 0, gold: 0, bad: 0, btn: 0, tags: 0 });
  has('computed fields first', last().macro.slice(0, 140), '{{tot=[[0]]}} {{col=[[0]]}}');
  s.set('misfortune_n', '1'); s.set('sk_force3_mis', '1'); await s.settle();
  s.dice.push(6, 6); s.click('rforce4'); await s.settle();
  has('misfortune −1 shown', last().macro, '{{modt=−1}}');
  has('misfortune note', last().macro, '{{dn=불운 −1}}');
  eq('special on natural dice even with −1 · doublet dark', last().computed, { tot: 11, col: 6, dbl: 6, gold: 0, bad: 0, btn: 2, tags: 1 });
  s.dice.push(1, 1); s.click('rforce4'); await s.settle();
  eq('fumble · doublet star', [last().computed.btn, last().computed.dbl, last().computed.tot], [1, 1, 1]);
  s.dice.push(5, 6); s.click('rforce3'); await s.settle();
  has('misfortune skill: target = special', last().macro, '{{sub=목표치 12}}');
  has('misfortune skill note', last().macro, '{{dn=불운 — 6, 6으로 성공}}');
  eq('misfortune skill has no −1 from itself', last().macro.includes('modt'), false);
  s.set('fumble_at', '3'); s.dice.push(1, 2); s.click('rsong2'); await s.settle();
  eq('fumble value 3', last().computed.btn, 1);
  s.set('fumble_at', '2'); s.set('wl_ill', '1'); s.dice.push(2, 3); s.click('rforce4'); await s.settle();
  eq('ill-luck space: failure becomes fumble', [last().computed.bad, last().computed.btn], [1, 1]);
  s.dice.push(5, 5); s.click('rforce4'); await s.settle();
  eq('ill-luck space: success stays', [last().computed.bad, last().computed.btn, last().computed.dbl, last().computed.tot], [0, 0, 5, 9]);
  s.set('scars', '|3|'); s.dice.push(2, 4); s.click('rforce5'); await s.settle();
  has('scar note', last().macro, '상흔 — 이 영역의 마소는 쓸 수 없음');
  s.set('wl_ill', '0'); s.set('scars', ''); s.set('misfortune_n', '');

  // ── 혼의 특기: 목표치 5 · 차감 마력만큼 마력을 뺀다
  s.set('soul', '이야기'); s.set('mp', '9'); s.set('mp_max', '14'); s.set('soul_cost', '2'); s.dice.push(3, 2); s.click('soul'); await s.settle();
  has('soul card', last().macro, '{{title=혼의 특기 《이야기》}} {{sub=목표치 5}}');
  has('soul cost note', last().macro, '{{dn=【마력】 −2 → 7 / 14}}');
  eq('soul: mana reduced', g(s, 'mp'), ['7']);
  s.set('mp', ''); s.dice.push(3, 2); s.click('soul'); await s.settle();
  eq('soul: empty mana stays empty', g(s, 'mp'), ['']);
  eq('card buttons call sheet buttons', ['tfumble', 'd1'].every(b => HTML.includes(`|${b})`) && HTML.includes(`name="act_${b}"`)), true);

  // ── 마력 띠: 최대 ≤ 10 → 10칸 · 그 위 20칸, 칠할 칸 0~20, 찬 칸 누르면 거기부터 비움 · 빈 칸 누르면 거기까지
  s.set('mp', ''); s.set('mp_max', ''); await s.settle();
  eq('mana: empty → 10 slots, nothing filled', g(s, 'mp_slots', 'mp_fill', 'tmp_slots', 'tmp_fill'), ['10', '0', '10', '0']);
  s.set('mp_max', '14'); s.set('mp', '9'); await s.settle();
  eq('mana: max 14 → 20 slots, 9 filled', g(s, 'mp_slots', 'mp_fill'), ['20', '9']);
  s.click('mpd5'); await s.settle();
  eq('click filled 5th → 4', g(s, 'mp', 'mp_fill'), ['4', '4']);
  s.click('mpd12'); await s.settle();
  eq('click empty 12th → 12', g(s, 'mp', 'mp_fill'), ['12', '12']);
  s.click('mpd12'); await s.settle();
  eq('click the last filled → one less', g(s, 'mp'), ['11']);
  s.set('mp', '25'); await s.settle();
  eq('over 20 → 20 filled, number kept', g(s, 'mp', 'mp_fill'), ['25', '20']);
  s.set('mp_max', '10'); await s.settle();
  eq('max 10 → 10 slots', g(s, 'mp_slots'), ['10']);
  s.click('tmpd3'); await s.settle();
  eq('temporary mana diamonds', g(s, 'mp_tmp', 'tmp_fill', 'tmp_slots'), ['3', '3', '10']);
  s.set('mp_tmp', '12'); await s.settle();
  eq('temporary mana 12 → 20 slots', g(s, 'tmp_slots', 'tmp_fill'), ['20', '12']);

  // ── 마력 결정: 최종 근원력 + 1D6 → 현재 · 최대. 아방궁(희박한 존재) · 불안정이면 하나씩 더 굴려 가장 낮은 눈
  s.set('src', '3'); s.set('cond_cut', '0'); await s.settle();
  s.dice.push(4); s.click('mpreset'); await s.settle();
  eq('determine: 3 + 4', g(s, 'mp', 'mp_max'), ['7', '7']);
  eq('determine card: one face, not inked', [last().computed.tot, last().computed.mch, last().computed.mpv, last().computed.f1, last().computed.f2], [7, 4, '7 / 7', 4, 0]);
  eq('one die only', [/m2=/.test(last().macro), /mpsrc=3/.test(last().macro)], [false, true]);
  s.set('org', '아방궁'); s.set('wl_unstable', '1'); s.dice.push(5, 2, 4); s.click('mpreset'); await s.settle();
  eq('thin existence + unstable: lowest of 3', g(s, 'mp', 'mp_max'), ['5', '5']);
  eq('chosen face inked', [last().computed.f1, last().computed.f2, last().computed.f3, last().computed.mch], [5, 12, 4, 2]);
  has('reason note', last().macro, '{{mpnote=희박한 존재 · 불안정 — 가장 낮은 눈}}');
  s.set('cond_cut', '1'); await s.settle(); s.set('wl_unstable', '0'); s.set('sheet_type', 'book'); s.dice.push(6); s.click('mpreset'); await s.settle();
  eq('book: no organization rule · cut −1 → source 2', [g(s, 'mp')[0], /m2=/.test(last().macro)], ['8', false]);
  s.set('sheet_type', 'pc'); s.set('cond_cut', '0'); s.set('org', '');

  // ── 다시 열어도 기본값을 덮어쓰지 않음
  s.set('nd_n', '5'); s.set('atk', '2'); s.open(); await s.settle();
  eq('reopen keeps values', g(s, 'sheet_version', 'nd_n', 'atk', 'sk_song2_got'), ['1', '5', '2', '1']);

  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
