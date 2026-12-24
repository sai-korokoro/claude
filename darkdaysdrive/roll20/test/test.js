// 다크 데이즈 드라이브 시트 워커 시험: node darkdaysdrive/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/darkdays.html'), 'utf8');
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
  eq('new', g(s, 'sheet_version', 'sheet_type', 'judge', 'money', 'down', 'days', 'time', 'level', 'state'), ['1', 'pc', 'n', '4', '0', '1', '1', '0', 'move']);
  eq('first car', g(s, 'car_power', 'car_handle', 'car_comfort', 'car_seats', 'car_trunk', 'merit', 'budget'), ['1', '2', '-1', '4', '1', '0', '1']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  const names = [...HTML.matchAll(/name="act_r([a-f])(\d+)" title="([^"]+) 판정"/g)].map(m => [m[1].toUpperCase() + m[2], m[3]]);
  eq('66 skills', names.length, 66);
  s = await start({ dice: Array(400).fill(3) });
  for (const [id, n] of names) has(`skill name ${id}`, (await click(s, `r${id.toLowerCase()}`)).macro, `《${n}/`);

  // ── 목표치
  s = await start({}, { C5: '1' });
  eq('targets', g(s, 'C5_value', 'C3_value', 'D5_value', 'A5_value'), ['5', '7', '7', '9']);
  s.set('gap_c', '1'); await s.settle(); eq('gap painted', g(s, 'D5_value', 'E5_value'), ['6', '8']);

  // ── 보통 판정: 주사위 차례 d1 d2 su fb fa
  s = await start({ dice: [3, 3, 1, 1, 1, 1, 2, 1, 3, 4, 1, 1, 1, 5, 6, 6, 6, 5, 1, 1] }, { C5: '1' });
  r = await click(s, 'rc5'); eq('6 ≥ 5', [r.computed.ok, r.computed.total], [3, 6]); has('kind', r.macro, '{{sub=보통 판정 · 목표치 5}}');
  has('computed first', r.macro, '&{template:darkdays} {{ok=[[0]]}} {{total=[[0]]}}');
  r = await click(s, 'rc5'); eq('3 < 5 → failure table', r.computed, { total: 3, ok: 4, sux: '주인의 칭찬', fbx: '소지금 랭크 −1', fax: '2대미지' }); has('counts as success', r.macro, '성공으로 처리');
  r = await click(s, 'rc5'); eq('fumble twice', [r.computed.ok, r.computed.fbx, r.computed.fax], [2, '소지금 랭크 −2', '표적 레벨 +1']); has('twice', r.macro, '실패표 2회');
  r = await click(s, 'rc5'); eq('special', [r.computed.ok, r.computed.sux], [1, '대미지 2 회복']);
  // ── S 판정 · 공격: 실패표는 펌블 한 번, 대미지 안내
  s = await start({ dice: Array(20).fill(1) }, { C5: '1', judge: 's', m_show: '1', m_talk: '1', mod: '2' });
  r = await click(s, 'rc5'); not('no failure table for S', r.macro, '{{fa='); eq('2 always fumble even with +4', [r.computed.ok, r.computed.total], [2, 6]); has('mods', r.macro, '대미지 연출 +1 · 주인 험담 +1 · 수정치 +2');
  s.set('judge', 'a'); await s.settle(); r = await click(s, 'rc5'); has('attack', r.macro, '{{asp=적에게 3대미지}} {{asu=적에게 1대미지}} {{afa=1대미지를 받음}} {{afb=3대미지를 받음}}');
  s = await start({ dice: Array(10).fill(3) }); r = await click(s, 'ra2'); eq('no skills → no stamp', r.computed.ok, 0);

  // ── 대미지 · 무력화
  s = await start({ dice: [4, 4, 1] }, { dmg4_1: '1' });
  r = await click(s, 'dmg'); eq('second hit', r.computed.tres, '부진 — 두 번째, 무력화');
  s.set('dmg4_2', '1'); await s.settle(); eq('down', g(s, 'down'), ['1']);
  r = await click(s, 'dmg'); eq('already down', r.computed.tres, '부진 — 이미 무력화');
  r = await click(s, 'dmg'); eq('first hit', r.computed.tres, '피로');
  s.set('dmg4_1', '0'); await s.settle(); eq('up again', g(s, 'down'), ['0']);

  // ── 협력 · 법칙 · 출력
  s = await start({}, { rel1_name: '예시', rel1_attr: '흥미', rel1_depth: '2', law: '예시 문장', ab1_name: '예시', ab1_effect: '글 {{x}}\n둘째', ab1_used: '1' });
  r = await click(s, 'co1'); has('depth', r.macro, '{{v1=+2}}'); eq('checked', g(s, 'rel1_used'), ['1']);
  r = await click(s, 'co1'); has('already', r.macro, '이미 체크'); r = await click(s, 'co2'); has('depth 0', r.macro, '심도 0');
  r = await click(s, 'law'); has('law', r.macro, '+예산'); eq('law used', g(s, 'law_used'), ['1']); r = await click(s, 'law'); has('law once', r.macro, '이미 사용함');
  r = await click(s, 'ao1'); has('escaped', r.macro, '글 ｛｛x｝｝%NEWLINE%둘째'); has('ability used', r.macro, '이미 사용함');

  // ── 차: 거주성 −1, −2 이하면 불가
  s = await start({}, { sheet_type: 'mc', car_power: '3' });
  r = await click(s, 'carm'); has('power', r.macro, '{{v1=+3}}'); has('comfort', r.macro, '{{v2=-1 → -2}}'); eq('comfort −2', g(s, 'car_comfort'), ['-2']);
  r = await click(s, 'cart'); has('cannot', r.macro, '쓸 수 없음'); eq('unchanged', g(s, 'car_comfort'), ['-2']);
  s.set('blood2_effect', '예시 효과'); s.set('blood2_cost', '예시 대가'); await s.settle();
  r = await click(s, 'bo2'); has('blood', r.macro, '{{title=혈계 【괴력】}} {{k1=대가}} {{v1=예시 대가}} {{eff=예시 효과}}');
  r = await click(s, 'bo1'); not('empty blood row', r.macro, '{{k1=');

  // ── 임무: 시간 · 표적 레벨
  s = await start({ dice: [3, 4, 1] }, { sheet_type: 'ms', level: '3', state: 'duty' });
  await click(s, 'next'); await click(s, 'next'); eq('late night', g(s, 'days', 'time'), ['1', '3']);
  r = await click(s, 'next'); eq('next day', g(s, 'days', 'time'), ['2', '1']); has('time card', r.macro, '2일째 낮');
  r = await click(s, 'aim'); eq('3 ≤ 3', r.computed.tres, '임무 트러블 발생'); r = await click(s, 'aim'); eq('4 > 3', r.computed.tres, '트러블 없음');
  s.set('ms1_name', '예시'); s.set('level', '4'); await s.settle(); r = await click(s, 'aim'); has('mission failed at missions + 3', r.macro, '임무 실패');

  // ── 표 · 귓속말
  s = await start({ dice: [2, 3, 4, 6, 6, 3, 5, 2] }, { roll_display_to: '/w gm ' });
  r = await click(s, 'rsk'); eq('random skill', r.computed.tres, '《침입/일7》'); eq('whisper', r.macro.startsWith('/w gm &{template:darkdays}'), true);
  r = await click(s, 'rat'); eq('relation', r.computed.tres, '동경'); r = await click(s, 'rfd'); eq('field', r.computed.tres, '전투법');
  r = await click(s, 'tfa'); eq('failure table', r.computed.tres, '소지금 랭크 −1'); r = await click(s, 'nd66'); eq('D66', r.computed.tres, '25');
  eq('no worker errors', sims.flatMap(x => x.log.filter(l => l[0] === 'ERROR')).map(e => e[1].split('\n')[0]), []);
  console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);
})();
