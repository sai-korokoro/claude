// 로스트 레코드 시트 워커 시험: node lostrecord/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/lostrecord.html'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '../sheet/lostrecord.css'), 'utf8');
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const c = (r, ...ks) => ks.map(k => r.computed[k]);
const sims = [];
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, ...bs) => { const n = s.rolls.length; for (const b of bs) { s.click(b); await s.settle(); } return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
const PC = { character_name: '한서윤', fight: '2', harmony: '4', survival: '3', power: '5', power_max: '8' };
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'sheet_type', 'power', 'power_max', 'mod', 'diff', 'rec', 'rec_name', 'class', 'love_n', 'love_ok', 'hate_ok', 'u1_type', 'r1_type'), ['1', 'ch', '', '', '0', '', '0', '', '', '0', '0', '0', '0', '0']);
  eq('no placeholder / table / page tags / label', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML), /<label/.test(HTML)], [false, false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('nothing is prefilled', [...BODY.matchAll(/<textarea[^>]*>([^<]+)<\/textarea>/g)].length, 0);
  // 보이는 칸은 이름이 겹치지 않는다 (제목 줄의 시트 종류 말고 거울은 모두 hidden)
  const shown = [...BODY.matchAll(/<(input|textarea|select)\b([^>]*)>/g)].filter(m => !/type="hidden"/.test(m[2])).map(m => /name="attr_([^"]+)"/.exec(m[2])[1]);
  eq('visible fields are unique', shown.filter((k, i) => shown.indexOf(k) !== i), []);
  eq('visible fields', shown.length, 169);
  eq('fields have titles', [...BODY.matchAll(/<(input|textarea|select)\b([^>]*)>/g)].filter(m => !/type="hidden"/.test(m[2]) && !/title="[^"]+"/.test(m[2])).length, 0);
  // 단추마다 title 이 있고 무언가를 한다
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons', [acts.length, new Set(acts.map(a => a[0])).size, acts.filter(a => !a[1]).length], [109, 109, 0]);
  s = await start({}, { ...PC, power_max: '20', u1: '가', u2: '나', r1: '다', r1_type: '1', r1_fbe: '라', r2: '마', r2_type: '2', r2_fbe: '바', q_name: '사' });
  await click(s, 'fight');
  for (const [a] of acts) {
    s.set('power', '7'); if (/^fbe/.test(a)) { s.set('fbe_used', '0'); s.set('r1_type', a === 'fbelove' ? '1' : '2'); } if (a === 'recoff') s.set('rec', '1');
    if (/^u\droll$/.test(a)) s.set(`${a.slice(0, 2)}_re`, '1');
    await s.settle();
    const before = JSON.stringify([...s.attrs]) + s.rolls.length; await click(s, a);
    not(`act ${a} does something`, JSON.stringify([...s.attrs]) + s.rolls.length === before, 'true');
  }
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1]));
  const INNER = ['ds', 'cost'];   // 카드에 안 그리는 굴림
  eq('macro fields are in the template', [...new Set(s.rolls.flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])))].filter(k => !known.has(k) && !INNER.includes(k)), []);
  eq('computed fields are in the template', [...new Set(s.rolls.flatMap(x => Object.keys(x.computed || {})))].filter(k => !new RegExp(`computed::${k}\\b`).test(TPL)), []);
  eq('every roll is finished', s.rolls.filter(x => !x.computed).length, 0);
  eq('battery cells', [(BODY.match(/name="act_p\d+"/g) || []).length, /\.xc\[value="20"\]/.test(CSS), /\.xc\[value="21"\]/.test(CSS)], [20, true, false]);

  // ── 판정: 2D6 + 능력치 + 수정치
  s = await start({ dice: [3, 4, /**/ 2, 1, /**/ 6, 6, /**/ 5, 5, /**/ 4, 4] }, { ...PC, mod: '-1', diff: '10' });
  r = await click(s, 'harmony');
  has('computed first', r.macro, '&{template:lostrecord} {{d1=[[0]]}}'); has('2D6', r.macro, '{{ds=[[2d6]]}}');
  has('card', r.macro, '{{title=조화 판정}} {{who=한서윤}} {{k1=조화}} {{v1=4}} {{k2=수정치}} {{v2=-1}} {{k3=난이도}} {{v3=10}} {{chk=1}}');
  eq('10 >= 10', c(r, 'tot', 'ok', 'got', 'd1', 'd2', 'd3'), [10, 1, 0, 3, 4, 0]); eq('modifier and difficulty reset', g(s, 'mod', 'diff', 'power'), ['0', '', '5']);
  s.set('diff', '6'); await s.settle(); r = await click(s, 'fight'); eq('5 < 6', c(r, 'tot', 'ok'), [5, 2]);
  r = await click(s, 'fightatk'); has('attack', r.macro, '{{title=공격 · 투쟁}}'); not('no difficulty', r.macro, '난이도'); eq('double six', c(r, 'tot', 'ok'), [14, 3]);
  r = await click(s, 'harmonyask'); has('offer', r.macro, '{{title=제안 · 조화}}'); eq('no difficulty: total only', c(r, 'tot', 'ok'), [14, 0]);
  r = await click(s, 'survivalrun'); has('escape', r.macro, '{{title=이탈 · 생존}}');
  // 발굴: 난이도 고정, 일반 발굴은 달성치로 아이템 표 횟수
  for (const [d, w] of [[[1, 2], [6, 2, 0]], [[1, 3], [7, 1, 1]], [[3, 3], [9, 1, 1]], [[3, 4], [10, 1, 2]], [[4, 5], [12, 1, 2]], [[5, 5], [13, 1, 3]], [[6, 6], [15, 3, 3]]]) { s = await start({ dice: [...d] }, { ...PC, diff: '99' }); r = await click(s, 'survivaldig'); eq(`dig ${d}`, c(r, 'tot', 'ok', 'got'), w); }
  has('dig difficulty', r.macro, '{{k2=난이도}} {{v2=7}}');
  s = await start({ dice: [6, 6] }, { survival: '-3' }); r = await click(s, 'survivaldig'); eq('double six digs at least once', c(r, 'tot', 'ok', 'got'), [9, 3, 1]);
  s = await start({ dice: [4, 4] }, PC); r = await click(s, 'fightdig'); has('weapon dig', r.macro, '{{title=무기 발굴 · 투쟁}}'); has('weapon difficulty', r.macro, '{{v2=10}}'); eq('weapon dig has no table', c(r, 'ok', 'got'), [1, 0]);

  // ── 레코드를 쓰면 3D6 중 높은 2개, 전력 1
  s = await start({ dice: [2, 5, 4, /**/ 1, 1, /**/ 6, 1, 6] }, { ...PC, r2: '정전된 밤', r3_fbe: '엽서' });
  await click(s, 'r2use'); eq('picked', g(s, 'rec', 'rec_name', 'power'), ['2', '정전된 밤', '5']);
  s.set('r2', '긴 밤'); await s.settle(); eq('name follows', g(s, 'rec_name'), ['긴 밤']);
  r = await click(s, 'fight'); has('3D6', r.macro, '{{ds=[[3d6]]}}'); has('record on the card', r.macro, '{{k2=레코드}} {{v2=긴 밤}}');
  eq('keep the best two', c(r, 'tot', 'd1', 'd2', 'd3'), [11, 12, 5, 4]); eq('power spent, record cleared', g(s, 'power', 'rec', 'rec_name'), ['4', '0', '']);
  r = await click(s, 'fight'); has('back to 2D6', r.macro, '{{ds=[[2d6]]}}'); eq('no power', g(s, 'power'), ['4']);
  await click(s, 'r3use'); eq('name falls back to the FBE', g(s, 'rec_name'), ['엽서']); r = await click(s, 'fight'); eq('6 1 6 is a double six', c(r, 'ok', 'd2'), [3, 11]);
  await click(s, 'r2use', 'r2use'); eq('toggle', g(s, 'rec'), ['0']); await click(s, 'r2use', 'recoff'); eq('cancel', g(s, 'rec', 'rec_name'), ['0', '']);
  await click(s, 'r2use'); s.set('power', '0'); await s.settle(); eq('no power: record is dropped', g(s, 'rec', 'rec_name'), ['0', '']); await click(s, 'r2use'); eq('no power: cannot pick', g(s, 'rec'), ['0']);
  s = await start({ dice: [1, 2, 3] }, { fight: '1', r1: '비' }); await click(s, 'r1use'); r = await click(s, 'fight'); has('power not tracked: still 3D6', r.macro, '3d6'); eq('power stays blank', g(s, 'power'), ['']);

  // ── 미련으로 리롤 · 회상 · 고별
  s = await start({ dice: [1, 2, 1, /**/ 5, 6, 3] }, { ...PC, mod: '2', diff: '12', u1: '오르골의 주인', u1_type: '2', u3: '두고 온 우산', u3_type: '3', r1: '빗소리', r2_fbe: '등불', r3_sv: '1' });
  await click(s, 'r1use'); await click(s, 'fight');
  eq('reroll needs the mark', await click(s, 'u1roll'), null);
  r = await click(s, 'u1re'); has('recall card', r.macro, '{{title=회상}} {{who=한서윤}} {{tgt=오르골의 주인}} {{recall=1}} {{k1=미련}} {{v1=확인}}'); eq('recall marks', g(s, 'u1_re', 'recall'), ['1', '1']);
  r = await click(s, 'u1roll'); has('same roll again', r.macro, '{{ds=[[3d6]]}}'); has('same values', r.macro, '{{v1=2}} {{k2=수정치}} {{v2=+2}} {{k3=난이도}} {{v3=12}} {{k4=레코드}} {{v4=빗소리}} {{k5=미련으로 리롤}} {{v5=오르골의 주인}}');
  eq('reroll', [...c(r, 'tot', 'ok'), ...g(s, 'power')], [15, 1, '4']);
  eq('unmark is silent', [await click(s, 'u1re'), ...g(s, 'u1_re', 'recall')], [null, '0', '1']);
  r = await click(s, 'u3bye'); has('farewell card', r.macro, '{{title=고별}} {{who=한서윤}} {{tgt=두고 온 우산}} {{bye=1}} {{k1=미련}} {{v1=구제}}'); eq('becomes a record in the first empty line', g(s, 'u3_bye', 'farewell', 'r2', 'r3', 'r3_sv'), ['1', '1', '', '두고 온 우산', '0']);
  await click(s, 'u3bye', 'u3bye'); eq('not twice', g(s, 'r3', 'r4'), ['두고 온 우산', '']);
  eq('empty line: mark only', [await click(s, 'u5bye'), ...g(s, 'u5_bye', 'r4')], [null, '1', '']);
  await click(s, 'u1t2'); eq('type toggles', g(s, 'u1_type'), ['0']); await click(s, 'u1t6'); eq('type', g(s, 'u1_type'), ['6']);
  s = await start({}, { u1_re: '1' }); eq('nothing to reroll', await click(s, 'u1roll'), null);

  // ── FBE: 고른 속성의 것이 모두 발동, 그 수만큼 전력
  const F = { ...PC, r1_type: '1', r1_fbe: '우산 하나', r1_effect: '주사위 1개를\n다시 굴린다.', r2_type: '2', r2_fbe: '가로등', r3_type: '1', r3_fbe: '엽서', r4_type: '1', r5_fbe: '이름만' };
  s = await start({}, F); eq('counts', g(s, 'love_n', 'love_names', 'love_ok', 'hate_n', 'hate_names', 'hate_ok'), ['2', '우산 하나 · 엽서', '1', '1', '가로등', '1']);
  r = await click(s, 'fbelove'); has('fbe card', r.macro, '{{title=사랑 FBE}} {{who=한서윤}} {{k1=전력}} {{v1=5 → 3}} {{f1=우산 하나}} {{e1=주사위 1개를%NEWLINE%다시 굴린다.}} {{f2=엽서}}');
  eq('used', g(s, 'power', 'fbe_used', 'love_ok', 'hate_ok'), ['3', '1', '0', '0']); eq('once a turn', [await click(s, 'fbehate'), ...g(s, 'power')], [null, '3']);
  s.set('fbe_used', '0'); s.set('power', '1'); await s.settle(); eq('not enough power for two', g(s, 'love_ok', 'hate_ok'), ['0', '1']); eq('blocked', await click(s, 'fbelove'), null);
  await click(s, 'r3love'); eq('type off', g(s, 'r3_type', 'love_n', 'love_ok'), ['0', '1', '1']); await click(s, 'r3hate'); eq('type on', g(s, 'r3_type', 'hate_names'), ['2', '가로등 · 엽서']);
  s = await start({}, { r1_type: '1', r1_fbe: '비' }); r = await click(s, 'fbelove'); not('power not tracked', r.macro, '전력'); eq('blank power', g(s, 'power', 'fbe_used'), ['', '1']);

  // ── 전력
  s = await start({}, PC); await click(s, 'powup', 'powup', 'powup', 'powup'); eq('max', g(s, 'power'), ['8']); await click(s, 'p3'); eq('cell', g(s, 'power'), ['3']); await click(s, 'p3'); eq('same cell', g(s, 'power'), ['2']);
  await click(s, 'powdn', 'powdn', 'powdn'); eq('min', g(s, 'power'), ['0']); r = await click(s, 'rest'); has('rest', r.macro, '{{title=휴식}} {{who=한서윤}} {{k1=전력}} {{v1=0 → 8}}'); eq('full', g(s, 'power'), ['8']);
  s = await start(); eq('no maximum: no rest', await click(s, 'rest'), null); await click(s, 'powup'); eq('no maximum: up', g(s, 'power'), ['1']);

  // ── 세이브 · 로드
  s = await start({}, { ...PC, u1: '가', r2: '나', r3_fbe: '다', m7: '라', u2: ' ' });
  r = await click(s, 'save'); has('save asks', r.macro, '{{cost=[[?{세이브|전력 1 소비,1|재생 · 종료 페이즈 (전력 없이),0}]]}}'); has('save shows the abilities', r.macro, '{{k1=투쟁}} {{v1=2}} {{k2=조화}} {{v2=4}} {{k3=생존}} {{v3=3}} {{sav=1}}'); eq('cost', c(r, 'pc', 'pa', 'pb'), [1, 5, 4]);
  eq('saved', g(s, 'power', 'fight_save', 'harmony_save', 'survival_save', 'u1_sv', 'u2_sv', 'r1_sv', 'r2_sv', 'r3_sv', 'm7_sv'), ['4', '2', '4', '3', '1', '0', '0', '1', '1', '1']);
  s.set('fight', '4'); s.set('harmony', '1'); s.set('u3', '새 미련'); s.set('m1', '새 메모'); s.set('m2', '또'); await s.settle();
  r = await click(s, 'load'); has('load card', r.macro, '{{title=로드}} {{who=한서윤}} {{k1=투쟁}} {{v1=4 → 2}} {{k2=조화}} {{v2=1 → 4}} {{k3=생존}} {{v3=3}} {{l1=미련}} {{w1=1}} {{l2=메모}} {{w2=2}}');
  eq('loaded: abilities only', g(s, 'fight', 'harmony', 'survival', 'power', 'u3', 'm1'), ['2', '4', '3', '4', '새 미련', '새 메모']);
  s = await start({ queries: { 세이브: 0 } }, { ...PC, power: '0' }); r = await click(s, 'save'); has('no power: free phases only', r.macro, '?{세이브|재생 · 종료 페이즈 (전력 없이),0}'); eq('free', [...c(r, 'pc'), ...g(s, 'power', 'fight_save')], [0, '0', '2']);
  s = await start({}, { fight: '2' }); r = await click(s, 'save'); not('power not tracked: no question', r.macro, '?{'); eq('blank power', [...c(r, 'pc'), ...g(s, 'power', 'fight_save')], [0, '', '2']);
  s = await start({}, { fight: '2' }); await click(s, 'load'); eq('never saved: keeps the value', g(s, 'fight'), ['2']);

  // ── 퀘스트 · 글 안전
  s = await start({}, { character_name: '한서윤', q_name: '라디오 {{x}}', q_summary: '[[1d6]]\n둘째 줄', q_related: '순찰대' });
  r = await click(s, 'quest'); has('quest', r.macro, '{{title=퀘스트}} {{tgt=라디오 ｛｛x｝｝}} {{qst=1}} {{f1=개요}} {{e1=[ [1d6] ]%NEWLINE%둘째 줄}} {{f2=관계자}} {{e2=순찰대}}');

  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
