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
  eq('own domain: diamond dice · mirror before .mg', [(HTML.match(/class="dd"/g) || []).length, HTML.indexOf('class="t-dom" name="attr_own_dom"') < HTML.indexOf('<div class="mg">')], [6, true]);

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
  // 갭 = 자기 영역(머리줄 마름모) 양옆: 노래 → 갭 3 · 4
  s.set('own_dom', '4'); await s.settle();
  eq('own domain song paints gaps 3 4', g(s, 'gap_2', 'gap_3', 'gap_4', 'gap_5'), ['0', '1', '1', '0']);
  eq('same as mockup (song 2 · gaps 3 4)', g(s, 'sk_force2_t', 'sk_star2_t', 'sk_dream2_t', 'sk_dark2_t'), ['6', '10', '6', '8']);
  s.set('sk_song2_got', '0'); s.set('sk_star2_got', '1'); s.set('own_dom', '1'); await s.settle();
  eq('star: gaps 0 1 · star and dark not joined', [...g(s, 'gap_0', 'gap_1', 'gap_5'), ...g(s, 'sk_beast2_t', 'sk_dark2_t')], ['1', '1', '0', '6', '12']);
  s.set('own_dom', '6'); await s.settle();
  eq('dark: gaps 5 and 0 (left of star) · still not joined', [...g(s, 'gap_0', 'gap_1', 'gap_5'), ...g(s, 'sk_dark2_t', 'sk_beast2_t')], ['1', '0', '1', '12', '7']);
  s.set('sk_star2_got', '0'); s.set('sk_song2_got', '1'); s.set('own_dom', '4'); await s.settle();
  // 머리줄 영역 단추: 누르면 그 영역 · 같은 영역을 다시 누르면 해제(갭도 지움)
  s.click('dom3'); await s.settle();
  eq('domain button → force · gaps 2 3', g(s, 'own_dom', 'gap_2', 'gap_3', 'gap_4'), ['3', '1', '1', '0']);
  s.click('dom3'); await s.settle();
  eq('same domain again → cleared', g(s, 'own_dom', 'gap_2', 'gap_3'), ['', '0', '0']);
  s.click('dom4'); await s.settle();
  eq('song again', g(s, 'own_dom'), ['4']);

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
  eq('plain roll', last().computed, { tot: 7, col: 0, dbl: 0, gold: 0, bad: 0, btn: 0, tags: 0, hwa: 0 });
  has('computed fields first', last().macro.slice(0, 140), '{{tot=[[0]]}} {{col=[[0]]}}');
  s.set('misfortune_n', '1'); s.set('sk_force3_mis', '1'); await s.settle();
  s.dice.push(6, 6); s.click('rforce4'); await s.settle();
  has('misfortune −1 shown', last().macro, '{{modt=−1}}');
  has('misfortune note', last().macro, '{{dn=불운 −1}}');
  eq('special on natural dice even with −1 · doublet dark', last().computed, { tot: 11, col: 6, dbl: 6, gold: 0, bad: 0, btn: 2, tags: 1, hwa: 0 });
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

  // ── 혼의 특기: 목표치 6 · 차감 마력만큼 마력을 뺀다
  s.set('soul', '이야기'); s.set('mp', '9'); s.set('mp_max', '14'); s.set('soul_cost', '2'); s.dice.push(3, 2); s.click('soul'); await s.settle();
  has('soul card', last().macro, '{{title=혼의 특기 《이야기》}} {{sub=목표치 6}}');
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

  // ════════ 4단계: 관계 · 장서 · 마법 · 단장 · 소양 ════════
  s = makeSim(HTML); s.open(); await s.settle();
  const L = () => s.rolls[s.rolls.length - 1];
  const rows = sec => { const ids = []; for (const k of s.attrs.keys()) { const m = k.match(new RegExp(`^repeating_${sec}_([^_]+)_`)); if (m && !ids.includes(m[1])) ids.push(m[1]); } return ids.map(id => `repeating_${sec}_${id}`); };
  eq('new pc: rank empty → 5 grimoire rows · no trait rows', [rows('spells').length, rows('traits').length], [5, 0]);
  s.set('rank', '5'); await s.settle();
  eq('rank 5 → 7 rows', rows('spells').length, 7);
  s.set('rank', '3'); await s.settle();
  eq('rank down: rows kept', rows('spells').length, 7);
  const sp = rows('spells'), put = (r, o) => Object.entries(o).forEach(([k, v]) => s.set(`${r}_${k}`, v));
  // 장비 자동 반영: 이름 · 장비 타입 · 충전 ≥ 코스트 숫자
  s.set('atk', '2'); s.set('src', '3'); put(sp[0], { name: '공격 수칙', type: 'equip', skill: '없음', cost: '별1', charge: '0' }); await s.settle();
  eq('equipment off without charge', g(s, 'atk_bonus', 'atk_final', `${sp[0]}_mode`), ['+0', '2', 'say']);
  s.click('c1', sp[0]); await s.settle();
  eq('charge 1 → on', g(s, `${sp[0]}_charge`, 'atk_bonus', 'atk_final'), ['1', '+1', '3']);
  s.set(`${sp[0]}_charge`, '0'); s.set('opt_easy', '1'); await s.settle();
  eq('simple equipment rule → on without charge', g(s, 'atk_final'), ['3']);
  s.set('opt_easy', '0'); s.set(`${sp[0]}_type`, 'spell'); await s.settle();
  eq('not equipment type → off', g(s, 'atk_final', `${sp[0]}_mode`), ['2', 'roll']);
  put(sp[0], { type: 'equip', charge: '1' });
  put(sp[1], { name: '마족', type: 'equip', skill: '없음', cost: '없음' });
  put(sp[2], { name: '공각', type: 'equip', skill: '없음', cost: '없음' });
  put(sp[3], { name: '은의 화살', type: 'spell', skill: '빛', cost: '별1', target: '1체', eff: '목표 1체에게 1점의 대미지를 준다.', jg: '빛이여, 은의 깃이 되어라' });
  await s.settle();
  eq('source +1 → cap 4 · kuukaku → 2 release boxes', g(s, 'src_final', 'src_cap', 'true_slots'), ['4', '4', '2']);
  eq('spell row: dice, no badge', g(s, `${sp[3]}_mode`, `${sp[3]}_badge`), ['roll', '']);
  put(sp[4], { name: '괴완', type: 'equip', skill: '없음', cost: '짐승2', charge: '1' }); await s.settle();
  eq('kaiwan needs charge 2', g(s, `${sp[3]}_badge`), ['']);
  s.click('c2', sp[4]); await s.settle();
  eq('kaiwan on → badge 3', g(s, `${sp[3]}_badge`), ['3']);
  put(sp[5], { name: '압창', type: 'equip', skill: '없음', cost: '없음' }); await s.settle();
  eq('assault chant → badge 3 +1', g(s, `${sp[3]}_badge`), ['3 +1']);
  // 코스트 「없음」: 충전 못 함 (누르면 무시 · 남은 충전은 비움) · 지정특기 없는 장비면 💬
  s.click('c1', sp[5]); await s.settle();
  eq('skill none: no charge · say mode', g(s, `${sp[5]}_charge`, `${sp[5]}_nochg`, `${sp[5]}_mode`), ['0', '1', 'say']);
  s.set(`${sp[5]}_charge`, '2'); await s.settle();
  eq('skill none: leftover charge cleared', g(s, `${sp[5]}_charge`), ['0']);
  // 충전 동그라미: 근원력 밖은 못 누름 · 찬 칸 누르면 비움
  s.click('c6', sp[3]); await s.settle();
  eq('charge beyond source cap ignored', g(s, `${sp[3]}_charge`), ['0']);
  s.click('c3', sp[3]); await s.settle(); s.click('c3', sp[3]); await s.settle();
  eq('charge 3 then click 3rd → 2', g(s, `${sp[3]}_charge`), ['2']);
  // 에이드: 충전 1 → 마력 1 (최대치까지)
  s.set('mp', '5'); s.set('mp_max', '6'); await s.settle();
  s.click('aid', sp[3]); await s.settle();
  eq('aid: charge −1, mana +1', g(s, `${sp[3]}_charge`, 'mp'), ['1', '6']);
  eq('aid: no chat card', s.rolls.some(r => /에이드/.test(r.macro)), false);
  const nr = s.rolls.length; s.click('aid', sp[3]); await s.settle();
  eq('aid at max: nothing', [g(s, `${sp[3]}_charge`)[0], s.rolls.length], ['1', nr]);
  // 괴완: 주문 판정은 주사위 3개 · 합계 없음
  s.set('sk_force11_got', '1'); s.dice.push(2, 5, 6); s.click('roll', sp[3]); await s.settle();
  eq('kaiwan roll: 3 dice', [/\{\{e1=\[\[1d6\]\]\}\} \{\{e2=\[\[1d6\]\]\}\} \{\{e3=\[\[1d6\]\]\}\}/.test(L().macro), L().macro.includes('{{d3l=괴완}}')], [true, true]);
  has('spell card: skill target · meta', L().macro, '{{sub=《빛》 목표치 5}} {{dn=주문 · 코스트 별1 · 목표 1체 · 압창 +1}}');
  s.set(`${sp[4]}_charge`, '1'); await s.settle();
  // 주구 영창: 주구가 있고 아직 안 썼으면 묻는다 → 판정 +1 · 체크 · 두 번째는 안 물음
  s.queries['주구 영창'] = '1'; s.dice.push(3, 3); s.click('roll', sp[3]); await s.settle();
  eq('incantation +1 on top of assault chant +1', [L().computed.tot, /\{\{jc=\[\[\?\{주구 영창/.test(L().macro), L().macro.includes('{{modt1=+2}}')], [8, true, true]);
  eq('incantation marked used', g(s, `${sp[3]}_jgd`), ['1']);
  s.dice.push(3, 3); s.click('roll', sp[3]); await s.settle();
  eq('second time: not asked', [/jc=/.test(L().macro), L().computed.tot], [false, 7]);
  s.queries['주구 영창'] = '0';
  // 세계 법칙 주문 저해: 주문 판정 −2 (압창 +1 과 합쳐 −1) · 소환은 그대로
  s.set('wl_splblk', '1'); await s.settle(); s.dice.push(3, 3); s.click('roll', sp[3]); await s.settle();
  eq('spell hindrance −2', [L().computed.tot, L().macro.includes('압창 +1 · 주문 저해 −2')], [5, true]);
  s.set('wl_splblk', '0'); s.set('wl_sumblk', '1'); await s.settle(); s.dice.push(3, 3); s.click('roll', sp[3]); await s.settle();
  eq('summon hindrance: spell untouched', [L().computed.tot, /저해/.test(L().macro)], [7, false]);
  s.set('wl_sumblk', '0');
  eq('world laws: one row, each box once', ['unstable', 'ill', 'battle', 'sumblk', 'splblk'].map(k => (HTML.match(new RegExp(`name="attr_wl_${k}"`, 'g')) || []).length), [1, 1, 1, 1, 1]);
  // 봉인 고르기 · 봉인 수 0 → 풀림 · 카드 알림
  s.set('seal_n', '1'); await s.settle();
  eq('seal picking on', g(s, 'seal_pick'), ['1']);
  s.set(`${sp[3]}_seal`, '1'); await s.settle();
  eq('sealed → picking off', g(s, 'seal_pick'), ['0']);
  s.dice.push(2, 4); s.click('roll', sp[3]); await s.settle();
  has('sealed note', L().macro, '봉인 — 【마력】 2점을 써서 사용');
  s.set('seal_n', ''); await s.settle();
  eq('seal count cleared → unsealed', g(s, `${sp[3]}_seal`), ['0']);
  // 장비 💬
  s.click('say', sp[0]); await s.settle();
  has('equipment card', L().macro, '{{title=《공격 수칙》}} {{sub=장비 · 코스트 별1}} {{dn=충전 1 / 1 — 켜짐}}');
  // 성냥 · 백화사전 · 황금률 · 화현 · 장정 · 야수 변화 · 특약
  put(sp[6], { name: '성냥', type: 'equip', skill: '없음', cost: '없음' }); await s.settle();
  eq('match: fire target −2 underlined', g(s, 'sk_force10_t', 'sk_force10_f', 'sk_force9_t'), ['4', 'm', '7']);
  // 번역: 별 · 어둠이 이어진 것으로 (경계 = 갭 0)
  s.set('sk_star2_got', '1'); s.set('own_dom', '1'); s.set(`${sp[6]}_name`, '번역'); await s.settle();
  eq('honyaku joins star and dark (gap 0 painted → 1)', g(s, 'sk_dark2_t', 'sk_dream2_t'), ['6', '8']);
  s.set('own_dom', '3'); await s.settle();
  eq('joined but gap 0 unpainted → 2', g(s, 'sk_dark2_t'), ['7']);
  // 각성 · 천은: 장서에 있으면 「별·어둠 잇기」 체크칸 → 체크하면 이어짐
  s.set(`${sp[6]}_name`, '천은'); s.set('own_dom', '1'); await s.settle();
  eq('ten-in: join box shown, not joined yet', g(s, 'join_avail', 'sk_dark2_t'), ['1', '12']);
  s.set('join_on', '1'); await s.settle();
  eq('join box checked → joined', g(s, 'sk_dark2_t'), ['6']);
  s.set(`${sp[6]}_name`, '각성'); await s.settle();
  eq('kakusei too', g(s, 'join_avail', 'sk_dark2_t'), ['1', '6']);
  s.set(`${sp[6]}_name`, '압창'); await s.settle();
  eq('no kakusei / ten-in → box hidden, box ignored', g(s, 'join_avail', 'sk_dark2_t'), ['0', '12']);
  s.set('join_on', '0'); s.set('sk_star2_got', '0'); s.set('own_dom', ''); await s.settle();
  s.set(`${sp[6]}_name`, '백화사전'); await s.settle();
  eq('hyakka jiten: half distance (rounded up)', g(s, 'sk_force10_t', 'sk_star2_t', 'sk_star12_t'), ['6', '12', '8']);
  s.set(`${sp[6]}_name`, '황금률'); s.dice.push(3, 4); s.click('rforce12'); await s.settle();
  eq('golden rule: 7 → gold', [L().computed.gold, L().computed.col, L().computed.tags], [1, 7, 1]);
  s.set(`${sp[6]}_name`, '화현'); s.set('soul', '빛'); await s.settle(); s.dice.push(3, 5); s.click('rforce12'); await s.settle();
  eq('kagen: soul skill is not the own domain', L().computed.hwa, 0);
  s.set('own_dom', '3'); await s.settle(); s.dice.push(3, 5); s.click('rforce12'); await s.settle();
  eq('kagen: own domain number (force = 3) → mana', [L().computed.hwa, L().macro.includes('{{hwad=힘}}')], [1, true]);
  s.dice.push(2, 5); s.click('rforce12'); await s.settle();
  eq('kagen: no 3', L().computed.hwa, 0);
  s.set(`${sp[6]}_name`, '장정'); s.dice.push(2); s.click('mpreset'); await s.settle();
  eq('choutei: max +2', g(s, 'mp', 'mp_max'), ['6', '8']);
  has('choutei note', L().macro, '{{mpnote=장정 최대치 +2}}');
  s.set(`${sp[6]}_name`, '야수 변화'); await s.settle(); s.set('true_1', '1'); await s.settle();
  eq('beast change: release → mana +2 / +2', g(s, 'mp', 'mp_max'), ['8', '10']);
  s.set('true_1', '0'); await s.settle();
  eq('beast change: unrelease → back', g(s, 'mp', 'mp_max'), ['6', '8']);
  s.set(`${sp[6]}_name`, '특약'); s.set('mp', '3'); s.set('mp_tmp', '1'); await s.settle();
  eq('tokuyaku: mana + temporary ≤ half max → shown', g(s, 'tyak_show'), ['1']);
  s.set('mp', '4'); await s.settle();
  eq('tokuyaku: above half → hidden', g(s, 'tyak_show'), ['0']);

  // ── 랜덤 특기: 로고 단추 = 영역 1D6 · 특기 2D6 → 카드 [판정] / 지정특기 「가변」 · 「가변(별)」 · 「가변(자기 영역)」
  s.dice.push(3, 5, 3); s.click('rskill'); await s.settle();
  eq('random skill: force 8', [L().computed.rsk, ...g(s, 'rnd_cell', 'rnd_row')], ['힘 · 《충격》', 'sk_force8', '']);
  eq('random card button', HTML.includes('|vroll)') && HTML.includes('name="act_vroll"'), true);
  s.dice.push(4, 4); s.click('vroll'); await s.settle();
  has('judge with the random skill', L().macro, '{{title=《충격》}}');
  s.set('rnd_dom', '2'); s.dice.push(5, 5); s.click('rskill'); await s.settle();
  eq('random skill: chosen domain beast → 2D6 only', [/rd=/.test(L().macro), L().computed.rsk], [false, '짐승 · 《분노》']);
  has('random skill: domain in sub', L().macro, '{{sub=짐승}}');
  s.set('rnd_dom', '');
  put(sp[2], { name: '긴급 소환', type: 'summon', skill: '가변(별)', cost: '없음', jg: '' }); await s.settle();
  s.dice.push(6, 6); s.click('roll', sp[2]); await s.settle();
  eq('variable (star): 2D6 only → star 12', [/rd=/.test(L().macro), L().computed.rsk, g(s, 'rnd_row')[0]], [false, '별 · 《이계》', sp[2] + '_']);
  s.dice.push(2, 3); s.click('vroll'); await s.settle();
  has('variable spell judged with that skill', L().macro, '{{title=《긴급 소환》}} {{sub=《이계》 목표치');
  s.set(`${sp[2]}_skill`, '가변'); s.dice.push(6, 1, 1); s.click('roll', sp[2]); await s.settle();
  eq('variable (all): domain 1D6', L().computed.rsk, '어둠 · 《심연》');
  s.set(`${sp[2]}_skill`, '가변(자기 영역)'); s.set('own_dom', '5'); s.dice.push(1, 1); s.click('roll', sp[2]); await s.settle();
  eq('variable (own domain): dream', L().computed.rsk, '꿈 · 《추억》');
  s.set('own_dom', '');

  // ── 관계: 상흔 · 유물 · 아이템 · 💬
  s.set('anc3_fate', '상흔'); s.set('anc3_att', '꿈'); s.set('anc4_att', '유물'); s.set('anc5_att', '아이템'); await s.settle();
  eq('anchor kinds · scar domain', g(s, 'anc3_k', 'anc4_k', 'anc5_k', 'scars'), ['scar', 'relic', 'item', '|5|']);
  s.set('anc1_fate', '어둠'); s.set('anc1_att', '상흔'); await s.settle();
  eq('two scars', g(s, 'scars'), ['|5|6|']);
  s.set('anc2_name', '레이 선생님'); s.set('anc2_fate', '2'); s.set('anc2_att', '존경'); s.set('anc2_use', '1'); s.set('anc2_set', '스승'); s.click('anc2'); await s.settle();
  has('anchor card', L().macro, '{{title=레이 선생님}} {{sub=운명 2 · 존경}} {{dn=운명의 힘 사용}} {{fx=스승}}');

  // ── 예행자: 관계 속성 「장서」 · 「마법」 수만큼 장서 줄 · 이름은 앵커 이름 (직접 고치면 그대로)
  s = makeSim(HTML); s.set('sheet_type', 'apprentice'); s.open(); await s.settle();
  eq('apprentice: no grimoire rows without anchors', rows('yspells').length, 0);
  eq('apprentice: 3 basic trait rows', rows('traits').length, 3);
  s.set('rank', '4'); s.open(); await s.settle();
  eq('apprentice: trait rows not added twice', rows('traits').length, 3);
  s.set('anc1_name', '《잿빛 손》'); s.set('anc1_att', '장서'); s.set('anc2_name', '책갈피'); s.set('anc2_att', '마법'); await s.settle();
  const ys = rows('yspells');
  eq('apprentice: rows follow anchors', [ys.length, ...ys.map(r => g(s, `${r}_name`)[0])], [2, '잿빛 손', '책갈피']);
  s.set(`${ys[1]}_name`, '내 책갈피'); await s.settle(); s.set('anc1_name', '재의 손'); s.set('anc2_name', '다른 이름'); await s.settle();
  eq('auto names follow · edited stays', ys.map(r => g(s, `${r}_name`)[0]), ['재의 손', '내 책갈피']);
  s.set('atk', '1'); s.set(`${ys[0]}_name`, '공격 수칙'); s.set(`${ys[0]}_type`, 'equip'); s.set(`${ys[0]}_cost`, '별1'); await s.settle();
  eq('apprentice equipment: always on', g(s, 'atk_final'), ['2']);
  // 소양: 특기 = 습득 (리스트에 동그라미 · 목표치 5) · 속성 = 그 특기의 영역 · 사용 불능이면 빠짐
  const tr = s.addRow('traits', { set: '요리 솜씨', str: '2', skill: '미소', help: '1' }); await s.settle();
  eq('trait skill: held · attribute from domain', [...g(s, 'sk_song6_got', 'sk_song6_f', 'sk_song6_t'), g(s, `${tr}_att`)[0]], ['0', 's', '5', '노래']);
  s.dice.push(4, 4); s.click('roll', tr); await s.settle();
  has('trait roll: skill check', L().macro, '{{title=《미소》}} {{sub=목표치 5}} {{dn=소양 · 노래 · 요리 솜씨 · 설정 강도 2 · 조력 1}}');
  s.set(`${tr}_off`, '1'); await s.settle();
  eq('trait unusable: skill not held (no other skills → no target)', g(s, 'sk_song6_f', 'sk_song6_t'), ['', '']);
  s.dice.push(4, 4); s.click('roll', tr); await s.settle();
  has('trait unusable: card note', L().macro, '조력 1 · 사용 불능');
  s.set(`${tr}_off`, '0'); await s.settle();
  // 일상 특기: 목표치 칸 (처음 7)
  s.set('daily_skill', '요리'); s.dice.push(3, 4); s.click('daily'); await s.settle();
  has('daily skill: target 7', L().macro, '{{title=일상 특기 《요리》}} {{sub=목표치 7}}');
  s.set('daily_target', '6'); s.dice.push(3, 4); s.click('daily'); await s.settle();
  has('daily skill: lowered target', L().macro, '{{sub=목표치 6}}');
  // 마력 결정: 예행자는 최대치만 (현재치 그대로 · 비었으면 1 · 최대치를 넘으면 최대치)
  s.set('src', '2'); s.set('mp', ''); await s.settle(); s.dice.push(3); s.click('mpreset'); await s.settle();
  eq('apprentice mana decision: max only', [...g(s, 'mp', 'mp_max'), L().computed.mpv], ['1', '5', '1 / 5']);
  s.set('mp', '9'); await s.settle(); s.dice.push(2); s.click('mpreset'); await s.settle();
  eq('apprentice mana: clamp to max', g(s, 'mp', 'mp_max'), ['4', '4']);

  // ── 에너미: 단장 합계 · 마법의 단장 이름 · 봉인된 단장 · 무한의 마소
  s = makeSim(HTML); s.set('sheet_type', 'enemy'); s.open(); await s.settle();
  eq('enemy: no automatic rows', rows('spells').length, 0);
  const d1 = s.addRow('leaders', { name: '재의 표지', mp: '9' }), d2 = s.addRow('leaders', { name: '잿빛 손', mp: '8', seal: '1' }); await s.settle();
  eq('leader sum', g(s, 'dan_sum_list', 'dan_sum'), ['9 + 8 =', '17']);
  const m1 = s.addRow('spells', { dan: '2', name: '망각의 장', type: 'spell', skill: '추억', cost: '꿈2' }); await s.settle();
  eq('spell leader tag (sealed)', g(s, `${m1}_dan_name`, `${m1}_dan_off`), ['잿빛 손', '1']);
  s.set('sk_dream2_got', '1'); s.dice.push(2, 3); s.click('roll', m1); await s.settle();
  has('enemy spell card: leader', L().macro, '단장 2 · 잿빛 손');
  s.set('def', '1'); s.addRow('spells', { name: '영장', type: 'equip', skill: '없음', cost: '별1' }); await s.settle();
  eq('enemy equipment needs charge', g(s, 'def_final'), ['1']);
  s.set('opt_inf', '1'); await s.settle();
  eq('infinite mana → on', g(s, 'def_final'), ['2']);

  // ════════ 5단계: 원형 관리 ════════
  s = makeSim(HTML); s.open(); await s.settle();
  s.set('src', '1'); await s.settle();
  const a1 = s.addRow('archetypes', { name: '바람의 정령', skill: '바람', lv: '1', blk: '2', st: '1', perm: '1' }); await s.settle();
  eq('held skill of a permanent summoned archetype → source · dashed ring', g(s, 'sk_force3_f', 'sk_force3_t', 'sk_force4_t'), ['j', '5', '6']);
  eq('summoned 1 / source 1 · durability 2', g(s, 'jk_on', 'jk_over', `${a1}_hp_n`, `${a1}_hp_rem`), ['1', '0', '2', '2']);
  s.set(`${a1}_perm`, '0'); await s.settle();
  eq('not permanent → not held', g(s, 'sk_force3_f', 'sk_force3_t'), ['', '']);
  s.set(`${a1}_perm`, '1'); s.set('sk_force3_got', '1'); await s.settle();
  eq('learned too → flag kept, css draws the plain ring', g(s, 'sk_force3_f'), ['j']);
  s.set('sk_force3_got', '0');
  // 내구력 ◆: 찬 칸 → 대미지, 다 깎이면 소멸함, 회복하면 소환중
  s.click('hp2', a1); await s.settle();
  eq('damage 1', g(s, `${a1}_dmg`, `${a1}_hp_rem`, `${a1}_st`), ['1', '1', '1']);
  s.click('hp1', a1); await s.settle();
  eq('durability 0 → lost', g(s, `${a1}_dmg`, `${a1}_hp_rem`, `${a1}_st`, 'jk_on'), ['2', '0', '3', '0']);
  s.click('hp1', a1); await s.settle();
  eq('heal → summoned again', g(s, `${a1}_dmg`, `${a1}_hp_rem`, `${a1}_st`), ['1', '1', '1']);
  const a2 = s.addRow('archetypes', { name: '이계의 처녀', skill: '이계', lv: '2', blk: '1', cast: '1', ward: '7', st: '1' }); await s.settle();
  eq('2 summoned over source 1', g(s, 'jk_on', 'jk_over'), ['2', '1']);
  // 저항 목표치: 5 + 원형 특기 → 주문 지정특기 (원형 영역 양옆 갭) · 워드
  s.set('jk_sp', '흐름'); await s.settle();
  eq('resist: same domain', g(s, `${a1}_res_t`, `${a1}_res_w`), ['6', '0']);
  s.set('jk_sp', '눈물'); await s.settle();
  eq('resist: archetype domain side gap counts 1', g(s, `${a1}_res_t`), ['7']);
  s.set('jk_sp', '대지'); await s.settle();
  eq('ward 7 in own domain lowers 12 → 7', g(s, `${a2}_res_t`, `${a2}_res_w`), ['7', '1']);
  s.set('jk_sp', '파문'); await s.settle();
  eq('ward only for its own domain', g(s, `${a2}_res_t`, `${a2}_res_w`), ['12', '0']);
  s.set('jk_sp', '없는말'); await s.settle();
  eq('unknown spell skill → no target', g(s, `${a1}_res_t`), ['']);
  s.set('jk_sp', '대지'); s.dice.push(5, 3); s.click('resist', a2); await s.settle();
  has('resist card', L().macro, '{{title=《이계의 처녀》}} {{sub=목표치 7 · 워드}}');
  eq('resist roll', [L().computed.tot, L().computed.gold], [8, 0]);
  // 부스트 · 스펙 💬
  eq('no boost → no dice', g(s, `${a1}_bst_on`), ['0']);
  s.set(`${a1}_bst`, '2'); await s.settle(); s.dice.push(4, 6); s.click('boost', a1); await s.settle();
  eq('boost 2D6 listed · no note', [g(s, `${a1}_bst_on`)[0], /\{\{q1=\[\[1d6\]\]\}\} \{\{q2=\[\[1d6\]\]\}\}/.test(L().macro), L().macro.includes('{{sub=2D6}}'), /dn=/.test(L().macro)], ['1', true, true, false]);
  s.set(`${a1}_memo`, '선도자 정령 — 늘 곁에'); s.click('spec', a1); await s.settle();
  has('spec card', L().macro, '{{title=《바람의 정령》}} {{sub=레벨 1 · 바람}} {{dn=소환중 · 상시 · 블록 1 / 2}} {{fx=【블록2】 【부스트2】}} {{bg=선도자 정령 — 늘 곁에}}');
  s.click('spec', a2); await s.settle();
  has('spec card: cast without number', L().macro, '{{fx=【블록1】 【캐스트】 【워드7】}}');
  // 예행자: 소환 장서가 있을 때만 원형 관리
  s.set('sheet_type', 'apprentice'); await s.settle();
  eq('apprentice without summon spell: hidden', g(s, 'jk_show'), ['0']);
  s.addRow('yspells', { name: '잿빛 손', type: 'summon' }); await s.settle();
  eq('apprentice with summon spell: shown', g(s, 'jk_show'), ['1']);
  s.set('sheet_type', 'pc'); await s.settle();

  // ════════ 6단계: 배경 · 시나리오 · NPC · 핸드아웃 ════════
  eq('background: only lord and true form have card · image tools', [/name="act_bg(social|look|life|etc)"/.test(HTML), /name="attr_img_(name|soul|social|look|life|etc|event|rel)"/.test(HTML)], [false, false]);
  s.set('bg_lord', '은빛 깃털 책'); s.set('img_lord', 'https://i.example.com/a'); s.click('bglord'); await s.settle();
  has('lord card: text, image (#.png added)', L().macro, '{{title=주권}} {{bg=은빛 깃털 책}} {{img=[ㅤ](https://i.example.com/a#.png)}}');
  s.set('true_form', '은빛 날개'); s.set('true_eff', '마력 해방'); s.set('bg_true', '등에서 날개가 돋았다.'); s.set('true_1', '1'); s.click('true'); await s.settle();
  has('true form card with background text', L().macro, '{{title=진정한 모습 · 은빛 날개}} {{fx=효과 — 마력 해방}} {{bg=등에서 날개가 돋았다.}}');
  s.set('sheet_type', 'enemy'); await s.settle();
  const h1 = s.addRow('handouts', { title: '시라토리 유키', outline: '추천 경력: 서경', secret: '언니는 단장에 빙의되어 있다.' }); await s.settle();
  eq('handout default: both sides', g(s, `${h1}_kind`), ['b']);
  s.click('hof', h1); await s.settle();
  has('handout outline card', L().macro, '{{title=시라토리 유키}} {{hd=1}} {{hlab=개요}} {{fx=추천 경력: 서경}}');
  s.click('hok', h1); await s.settle();
  has('handout secret card', L().macro, '{{hlab=비밀}} {{fx=언니는 단장에 빙의되어 있다.}}');
  const before = rows('handouts').length; s.click('hoaddf'); await s.settle(); s.click('hoaddk'); await s.settle();
  const hs = rows('handouts');
  eq('+front only · +back only', [hs.length - before, ...hs.slice(-2).map(r => g(s, `${r}_kind`)[0])], [2, 'f', 'k']);
  const ld = s.addRow('leaders', { name: '재의 표지', mp: '9' }), n1 = s.addRow('npcs', { name: '잿빛 남자', dan: '1' }); await s.settle();
  eq('npc possessed leader name', g(s, `${n1}_dan_name`, `${n1}_dan_off`), ['재의 표지', '0']);
  s.set(`${ld}_seal`, '1'); await s.settle();
  eq('npc leader sealed → struck', g(s, `${n1}_dan_off`), ['1']);
  s.set('sheet_type', 'pc'); await s.settle();

  // ════════ 7단계: 표 · 주사위 카드 ════════
  const TBL = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/tables.json'), 'utf8'));
  s.dice.push(3, 5); s.click('tscene'); await s.settle();
  eq('scene table 2D6 → row 8 · small number, no 2D6', [L().computed.ttot, L().computed.tres, L().macro.includes('{{tsm=1}} {{title=장면 표}}'), /sub=/.test(L().macro)], [8, TBL.scene.rows['8'], true, false]);
  s.dice.push(6); s.click('tfumble'); await s.settle();
  eq('fumble table 1D6 (card button target) · small, no 1D6', [L().computed.tres, /t2=/.test(L().macro), /tsm=1/.test(L().macro), /sub=/.test(L().macro)], [TBL.fumble.rows['6'], false, true, false]);
  for (const [b, k] of [['tcond', 'cond'], ['tfate', 'fate']]) { s.dice.push(2); s.click(b); await s.settle(); eq(`${k} table`, L().computed.tres, TBL[k].rows['2']); }
  eq('fate small · cond keeps dice', /tsm=1/.test(L().macro), true);
  s.dice.push(2); s.click('tcond'); await s.settle();
  eq('condition table keeps dice and 1D6', [/tsm=1/.test(L().macro), L().macro.includes('{{sub=1D6}}')], [false, true]);
  s.set('sheet_type', 'enemy'); const nn = s.addRow('npcs', { name: '사서 레이' }); await s.settle();
  s.dice.push(6, 6); s.click('ev', nn); await s.settle();
  eq('npc event table: target in the subtitle', [L().macro.includes('{{tsm=1}} {{title=사건표}} {{sub=목표 사서 레이}}'), L().computed.tres], [true, TBL.event.rows['12']]);
  s.set('sheet_type', 'pc');
  s.set('nd_n', '3'); s.click('nd'); await s.settle();
  eq('nD6: 3 dice listed', [L().macro.includes('{{title=3D6}}'), (L().macro.match(/\{\{q\d+=\[\[1d6\]\]\}\}/g) || []).length], [true, 3]);
  s.click('d1'); await s.settle();
  eq('1D6 card', [L().macro.includes('{{title=1D6}}'), (L().macro.match(/q\d+=/g) || []).length], [true, 1]);
  s.dice.push(5, 3); s.click('d66'); await s.settle();
  eq('D66: low die is tens', L().computed.d66v, 35);
  s.set('atk', '3'); s.set('cond_weak', '0'); s.set('wl_battle', '0'); await s.settle(); s.click('ratk'); await s.settle();
  eq('attack dice = final', [L().macro.includes('{{title=공격력}} {{sub=3D6}}'), (L().macro.match(/q\d+=/g) || []).length], [true, 3]);
  s.set('def', ''); await s.settle(); s.click('rdef'); await s.settle();
  has('defense 0 → no dice', L().macro, '{{dn=굴릴 주사위 없음}}');

  // ── 다시 열어도 기본값을 덮어쓰지 않음
  s.set('nd_n', '5'); s.set('atk', '2'); s.open(); await s.settle();
  eq('reopen keeps values', [...g(s, 'sheet_version', 'nd_n', 'src'), rows('archetypes').length], ['1', '5', '1', 2]);

  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
