// 드라크루주 시트 워커 시험: node dracrouge/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/dracrouge.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 700)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 400)); };
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const D12 = (...first) => [...first, ...Array(12 - first.length).fill(1)];
(async () => {
  // ── 새 캐릭터 · 금지 사항
  let s = makeSim(HTML); s.open(); await s.settle();
  eq('new: version, counts, type', g(s, 'sheet_version', 'ep_n', 'bond_n', 'a1_n', 'a2_n', 'sheet_type', 'thirst'), ['1', '1', '4', '3', '3', 'k', '0']);
  eq('no placeholder', /placeholder=/.test(HTML), false);
  eq('no table tags', /<table/i.test(HTML), false);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no html/head/body tags', /<(html|head|body)[\s>]/i.test(HTML), false);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('no printed default actions', /기사의 소양|나의 이름을 알라|감싸는 포옹|감미로운 입맞춤|피에 젖은 기술|칭송의 목소리|괴물을 보는 눈|그저 탐식할/.test(HTML), false);
  eq('8 bond rows, 5 episodes, 6+6 actions', [(HTML.match(/class="brow"/g) || []).length, (HTML.match(/class="er"/g) || []).length, (HTML.match(/name="act_a1r\d"/g) || []).length, (HTML.match(/name="act_a2r\d"/g) || []).length], [8, 5, 6, 6]);
  eq('indelible marks spell the phrase', [...HTML.matchAll(/attr_b\d_in" value="1"[^>]*><span>(.)<\/span>/g)].map(m => m[1]).join(''), '지워지지않는유대');

  // ── 줄 수 − + (최대 = 공식 칸 수, 최소 1)
  for (let i = 0; i < 7; i++) { s.click('epadd'); await s.settle(); }
  s.click('a1del'); await s.settle(); s.click('a1del'); await s.settle(); s.click('a1del'); await s.settle();
  s.click('bondadd'); await s.settle();
  eq('counts clamp', g(s, 'ep_n', 'a1_n', 'bond_n'), ['5', '1', '5']);

  // ── 행동순 · 갈증 표시
  s.set('road', '영주'); await s.settle();
  eq('knight road → 5th', g(s, 'road_i'), ['5']);
  s.set('sheet_type', 'h'); s.set('road', '장군'); await s.settle();
  eq('heretic road shares slot 4 (편력, 장군)', g(s, 'road_i'), ['4']);
  s.set('sheet_type', 'k'); s.set('road', ''); await s.settle();
  s.set('thirst', '3'); await s.settle();
  eq('thirst 3 → warn', g(s, 'thirst_hi'), ['1']);
  s.set('thirst', '1'); await s.settle();

  // ── 유대 가득 참: 루주 다섯 칸 + 지워지지 않는 유대 → 해갈 +1, 첫 칸만 남김 / 누아르 → 갈증 +1, 모두 비움
  ['우', '신', '신', '애', '경'].forEach((x, j) => s.set(`b2_r${j + 1}`, x)); s.set('b2_ir', '1'); await s.settle();
  eq('rouge full flag', g(s, 'b2_rf', 'b2_nf'), ['1', '0']);
  s.click('bfr2'); await s.settle();
  eq('rouge full → relief +1, indelible keeps first', g(s, 'relief', 'b2_r1', 'b2_r2', 'b2_r5', 'b2_rf'), ['1', '우', '', '', '0']);
  ['멸', '질', '욕', '노', '살'].forEach((x, j) => s.set(`b3_n${j + 1}`, x)); await s.settle();
  s.click('bfn3'); await s.settle();
  eq('noir full → thirst +1, cleared', g(s, 'thirst', 'b3_n1', 'b3_n5'), ['2', '', '']);
  s.click('bfn4'); await s.settle();
  eq('not full → nothing', g(s, 'thirst'), ['2']);
  // 가득 단추 한 번에 갈증 표시 · 가득 표시까지 (연쇄로 다시 쓰지 않음)
  ['멸', '질', '욕', '노', '살'].forEach((x, j) => s.set(`b3_n${j + 1}`, x)); await s.settle();
  s.click('bfn3'); await s.settle();
  eq('noir full → thirst 3 also marks the box', g(s, 'thirst', 'thirst_hi', 'b3_nf', 'b3_n1'), ['3', '1', '0', '']);
  s.set('thirst', '1'); await s.settle();

  // ── 행위 판정: 갈채점 1 사용 → 5D6. 6 · 6 · 3 · 2 · 5 → 영광의 눈 1, 갈증 1 은 가장 큰 눈(6 → 7)
  s = makeSim(HTML, { dice: D12(6, 6, 3, 2, 5), queries: { '갈채점 사용': 1, '주사위 증감': 0 } }); s.open(); await s.settle();
  s.set('cheer', '2'); s.set('thirst', '1'); await s.settle();
  s.click('act'); await s.settle();
  let r = last(s);
  has('act card', r.macro, '&{template:dracrouge} {{title=행위 판정}} {{act=1}}');
  has('dice pool rolled', r.macro, '{{dice=[[12d6]]}}');
  eq('computed dice', [r.computed.s1, r.computed.s2, r.computed.s3, r.computed.s4, r.computed.s5, r.computed.s6, r.computed.th, r.computed.gl], [7, 6, 5, 3, 2, 0, 1, 1]);
  eq('computed head', r.computed.ch, '5D6 · 갈채점 1 사용 · 영광의 눈 1 · 갈증 +1');
  eq('cheer spent, tray', g(s, 'cheer', 'last_n', 'tray_n', 't1', 't1_k', 't1_a', 't2', 't6', 't6_k', 't7'), ['1', '5', '6', '7', 't', '+1', '6', '10', 'g', '']);
  // 눈 고르기 → 합
  s.set('t2_s', '1'); s.set('t6_s', '1'); await s.settle();
  eq('selected sum', g(s, 'tsum'), ['16']);
  // 행위 ▶: 6 + 10 = 16 ≥ 6 → 발동, 쓴 눈 흐리게
  s.set('a1r1_name', '《무한성벽》'); s.set('a1r1_goal', '6'); s.set('a1r1_range', '0'); s.set('a1r1_target', '에어리어 경계'); s.set('a1r1_effect', '경계 구현화'); await s.settle();
  s.click('a1r1'); await s.settle();
  r = last(s);
  has('use card', r.macro, '{{title=《무한성벽》}} {{head=전투의 행위}} {{p1=6}} {{p2=10}} {{pg2=1}} {{us=16}} {{ug=6}} {{aok=1}}');
  has('use card kv', r.macro, '{{range=0}} {{target=에어리어 경계}}');
  eq('dice used, row done', g(s, 't2_u', 't6_u', 't2_s', 'a1r1_done', 'tsum'), ['1', '1', '0', '1', '0']);
  // 같은 행위 또 → 경고, 눈은 그대로
  s.set('t3_s', '1'); await s.settle();
  s.click('a1r1'); await s.settle();
  has('same action twice', last(s).macro, '{{note=같은 행위는 한 판정에 한 번만}}');
  not('no dice on repeat', last(s).macro, '{{us=');
  eq('t3 not used', g(s, 't3_u', 't3_s'), ['0', '1']);
  // 일상의 행위: 2 < 3 → 미달
  s.set('t3_s', '0'); s.set('t5_s', '1'); s.set('a2r1_name', '《희미한 한숨》'); s.set('a2r1_goal', '3'); await s.settle();
  s.click('a2r1'); await s.settle();
  has('under goal', last(s).macro, '{{p1=2}} {{us=2}} {{ug=3}} {{ang=1}}');
  // 고른 눈 없이 ▶
  s.set('a2r2_name', '《당당한 자태》'); await s.settle();
  s.click('a2r2'); await s.settle();
  has('no dice picked', last(s).macro, '{{note=고른 눈 없음');
  // 빈 이름은 아무것도 안 함
  const n0 = s.rolls.length; s.click('a2r3'); await s.settle();
  eq('empty action name → no card', s.rolls.length, n0);
  // 다시 굴림: 지난 수(5)로 · 갈채점 안 씀 · 행 표시 풀림
  s.dice.push(...D12(1, 1, 4, 4, 2)); s.click('reroll'); await s.settle();
  r = last(s);
  has('reroll flag', r.macro, '{{rr=1}}');
  eq('reroll: 5 dice, two 1s → glory, cheer unchanged, rows reset', [r.computed.gl, g(s, 'cheer')[0], g(s, 'a1r1_done')[0], g(s, 't2_u')[0]], [1, '1', '0', '0']);
  // 비우기
  s.click('tclr'); await s.settle();
  eq('clear tray', g(s, 'tray_n', 't1', 't1_k', 'tsum'), ['0', '', '', '0']);
  // 갈채점보다 많이 쓰려 하면 가진 만큼만 · 주사위 수도 그만큼
  s = makeSim(HTML, { dice: D12(3, 3, 3, 3, 3, 3), queries: { '갈채점 사용': 3, '주사위 증감': 0 } }); s.open(); await s.settle();
  s.set('cheer', '1'); await s.settle(); s.click('act'); await s.settle();
  r = last(s);
  eq('cheer capped', [g(s, 'cheer')[0], g(s, 'last_n')[0], r.computed.s5, r.computed.s6], ['0', '5', 3, 0]);
  has('cheer short note', r.computed.ch, '갈채점 모자람 (1)');
  // 이단 시트는 외포점
  s.set('sheet_type', 'h'); await s.settle(); s.click('act'); await s.settle();
  has('heretic query', last(s).macro, '?{외포점 사용');

  // ── 저항 판정: 2개 4 · 3 = 7, 상대 목표치 7, 다른 이 → 초과가 아니라 실패 / 자신 → 이상이라 타파
  s = makeSim(HTML, { dice: [4, 3, 1, 1, 1, 1, 4, 3, 1, 1, 1, 1], queries: { '저항할 힘': 2, '상대 행위의 목표치': 7 } }); s.open(); await s.settle();
  s.click('res'); await s.settle();
  r = last(s);
  eq('resist other', [r.computed.rs, r.computed.rok, r.computed.r1, r.computed.r2, r.computed.r3], [7, 2, 4, 3, 0]);
  s.queries['그 행위의 대상'] = 1; s.click('res'); await s.settle();
  r = last(s);
  eq('resist self', [r.computed.rs, r.computed.rok], [7, 1]);
  has('resist head', r.computed.ch, '대상 자신 · 목표치 7 이상');

  // ── 타락표 · 해갈
  s = makeSim(HTML, { dice: [5, 5] }); s.open(); await s.settle();
  s.set('thirst', '3'); s.set('relief', '1'); await s.settle();
  s.click('fall'); await s.settle();
  r = last(s);
  eq('fall: 2D6 − thirst', [r.computed.f1, r.computed.f2, r.computed.fv, r.computed.ch], [5, 5, 7, '2D6 − 갈증 3']);
  s.click('quench'); await s.settle();
  eq('quench', g(s, 'thirst', 'relief'), ['2', '0']);
  has('quench card', last(s).macro, '{{note=해갈 1 소비 → 갈증 3 → 2}}');
  const n1 = s.rolls.length; s.click('quench'); await s.settle();
  eq('no relief → nothing', s.rolls.length, n1);
  // 공개 범위 DR
  s.set('roll_vis', 'gm'); await s.settle(); s.click('fall'); await s.settle();
  has('whisper to DR', last(s).macro, '/w gm &{template:dracrouge}');

  const warn = s.log.filter(l => l[0] !== 'INFO');
  eq('no worker errors', warn, []);
  console.log(`pass ${pass} · fail ${fail}`);
  process.exit(fail ? 1 : 0);
})();
