// 도쿄 노바 시트 워커 시험: node tokyonova/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/tokyonova.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 700)); };
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const start = async (attrs = {}) => { const s = makeSim(HTML, { queries: {} }); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const play = async (s, b, [f, su, n, m = 0], row) => { Object.assign(s.queries, { 카드: f, 수트: su, 숫자: n, 수정치: m }); s.click(b, row); await s.settle(); const c = last(s).computed; return [c.ok, c.tv, c.ex]; };
const rows = (s, sec) => new Set([...s.attrs.keys()].filter(k => k.startsWith(`repeating_${sec}_`)).map(k => k.split('_')[2])).size;
(async () => {
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'tab', 'persona', 'keystyle'), ['1', '1', '', '']);
  eq('rows', ['skill', 'weapon', 'armor', 'cyber', 'tron', 'vehicle', 'house', 'item'].map(x => rows(s, x)), [10, 3, 3, 7, 4, 2, 2, 8]);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  // 공식 시트에 인쇄된 수트와 이름
  const on = k => ['s', 'c', 'h', 'd'].filter(x => s.get(`sk_${k}_${x}`) === '1').join('');
  eq('printed suits', ['medical', 'shoot', 'sense', 'brain', 'psych', 'ego', 'talk', 'motion', 'dodge', 'melee', 'press', 'credit', 'stealth', 'g1', 'g2'].map(on), ['s', 's', 's', 's', 'c', 'c', 'c', 'h', 'h', 'h', 'd', 'd', 'd', '', '']);
  eq('printed names', g(s, 'sk_g1_name', 'sk_g2_name', 'sk_g3_name', 'sk_g8_name', 'sk_g11_name', 'sk_g4_name'), ['예술:', '사회:N◎VA', '커넥션:', '★조종:', '제작:', '']);
  // 화면의 기능 이름 = 워커의 기능 이름, 단추 32개가 모두 답한다
  const btn = [...HTML.matchAll(/name="act_(k[a-z0-9]+)" title="([^"]+)"/g)].map(m => [m[1], m[2]]);
  eq('32 skills', btn.length, 32);
  for (const [b, t] of btn) { await play(s, b, [0, 0, 5]); const n = b.startsWith('kg') && /\d$/.test(b) ? String(s.get(`sk_${b.slice(1)}_name`)).replace('★', '') || '기능' : t.replace('★', '').replace(' 판정', ''); has(`button ${b}`, last(s).macro, `{{title=〈${n}〉 판정}}`); }

  // ── CS (끝수 버림) · 수정 · 레코드 시트
  s = await start({ reason: 8, passion: 1, life: 6 });
  eq('cs', g(s, 'cs', 'cs_now'), ['7', '7']);
  s.set('cs_now', 0); s.set('mundane', 6); await s.settle(); eq('cs_now kept', g(s, 'cs', 'cs_now'), ['7', '0']);
  s.set('cs_mod', -2); await s.settle(); eq('cs mod', g(s, 'cs', 'cs_now'), ['5', '5']);
  s.open(); await s.settle(); eq('rows once', rows(s, 'skill'), 10);

  // ── 수트 → 레벨
  s = await start({ sk_melee_c: 1 }); eq('suit raises level', g(s, 'sk_melee_lv'), ['2']);
  s.set('sk_melee_c', 0); await s.settle(); eq('suit lowers level', g(s, 'sk_melee_lv'), ['1']);
  s.set('sk_melee_lv', 6); for (const x of ['s', 'c', 'd']) s.set(`sk_melee_${x}`, 1); await s.settle(); eq('level 6 kept', g(s, 'sk_melee_lv'), ['6']);
  s.set('sk_g3_c', 1); s.set('con1_h', 1); await s.settle(); eq('slot / connection', g(s, 'sk_g3_lv', 'con1_lv'), ['1', '1']);

  // ── 판정: [카드(0 손패 · 1 패산), 수트, 숫자(1 = A, 11~13 그림패), 수정치]
  s = await start({ character_name: '예시', reason: 8, reason_ctl: 13, passion: 1, passion_ctl: 12, life: 7, life_ctl: 14, mundane: 12, mundane_ctl: 9, sk_stealth_s: 1 });
  eq('hand 9', await play(s, 'kmelee', [0, 2, 9, 2]), [1, '18', '생명 7 + 카드 9, 수정 +2']);
  eq('hand K = 10', await play(s, 'kmelee', [0, 2, 13]), [1, '17', '생명 7 + 카드 10']);
  eq('wrong suit', await play(s, 'kmelee', [0, 0, 9]), [2, '', '수트가 다르다']);
  eq('ace 21', await play(s, 'kmelee', [0, 2, 1, -3]), [1, '21', 'A는 21']);
  eq('ace 11 when higher', await play(s, 'kstealth', [0, 3, 1]), [1, '23', '외계 12 + 카드 11']);
  eq('deck face', await play(s, 'kmelee', [1, 2, 12]), [3, '', '패산에서 그림패']);
  eq('deck face, wrong suit', await play(s, 'kmelee', [1, 0, 11]), [3, '', '패산에서 그림패']);
  eq('deck 10', await play(s, 'kmelee', [1, 2, 10]), [1, '17', '생명 7 + 카드 10']);
  eq('card shown', [last(s).computed.cn, last(s).computed.cm, last(s).computed.fr, last(s).computed.rd], ['10', '♥', '패산', 1]);
  eq('control ok', await play(s, 'creason', [0, 0, 5]), [4, '13', '이성 8 + 카드 5, 제어치 13']);
  eq('control over', await play(s, 'creason', [0, 0, 6]), [5, '14', '이성 8 + 카드 6, 제어치 13']);
  eq('control ace = 11', await play(s, 'cpassion', [0, 1, 1]), [4, '12', '감정 1 + 카드 11, 제어치 12']);
  eq('control wrong suit', await play(s, 'creason', [0, 1, 2]), [5, '', '수트가 다르다']);
  eq('control asks no modifier', /수정치/.test(last(s).macro), false);

  // ── 스타일 기능 줄
  let row = s.addRow('skill', { name: '예시 특기', s: 1, c: 1, gskill: '〈백병〉', timing: '메이저', diff: '대결', vs: '〈회피〉', effect: '첫 줄\n{{둘째}} [[1d6]]', ref: '204' }); await s.settle();
  eq('row level', s.get(`${row}_lv`), 2);
  eq('row judge', await play(s, 'sk', [0, 1, 4], row), [1, '5', '감정 1 + 카드 4']);
  has('row info', last(s).macro, '{{info=레벨 2　기능 〈백병〉　타이밍 메이저　목표치 대결　대결 〈회피〉　참조 204}}'); has('row text safe', last(s).macro, '첫 줄%NEWLINE%｛｛둘째｝｝ [ [1d6] ]');
  s.click('po', row); await s.settle(); eq('print only', [/\[\[/.test(last(s).macro), /jd=/.test(last(s).macro)], [false, false]);
  row = s.addRow('skill', { name: '상시 특기', lv: 2, gskill: '없음' }); await s.settle(); s.click('sk', row); await s.settle(); eq('no suit = print', /jd=/.test(last(s).macro), false);

  // ── 아웃핏 · 방어구 합계
  eq('armor empty', g(s, 'def_sum', 'pen_sum'), ['／　／', '']);
  const a = s.addRow('armor', { name: 'A', def: '1/1/1', pen: '-1' }); s.addRow('armor', { name: 'B', def: '0／2／3', pen: '－2' }); await s.settle(); eq('armor sum', g(s, 'def_sum', 'pen_sum'), ['1／3／4', '-3']);
  s.remove(a); await s.settle(); eq('armor removed', g(s, 'def_sum', 'pen_sum'), ['0／2／3', '-2']);
  for (const sec of ['weapon', 'armor', 'cyber', 'tron', 'vehicle', 'house', 'item']) { s.click('po', s.addRow(sec, { name: `${sec}!`, part: '한 손', effect: '글' })); await s.settle(); has(`print ${sec}`, last(s).macro, `{{title=${sec}!}} {{who=예시}} {{info=부위 한 손}} {{eff=글}}`); }

  // ── 경험점
  for (const k of ['xp1', 'xp3', 'xp7', 'xp_scene1', 'xp_scene2']) s.set(k, 1); s.set('xp_divine', 3); await s.settle(); eq('exp', g(s, 'xp_scene', 'xp_total'), ['2', '16']);
  eq('worker log', s.log, []);
  console.log(`test: ${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
