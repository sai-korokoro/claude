// 워커 시험: node goldensky/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const TR = JSON.parse(fs.readFileSync(path.join(__dirname, 'ko.json'), 'utf8'));
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(path.join(__dirname, '../sheet/goldenskystories.html'), 'utf8');
let pass = 0, fail = 0; const sims = [], used = new Set();
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k))), sums = s => g(s, 'sum_you', 'sum_partner');
const start = async (attrs = {}) => { const s = makeSim(HTML, { tr: TR }); sims.push(s); Object.entries(attrs).forEach(([k, v]) => s.attrs.set(k.toLowerCase(), v)); s.open(); await s.settle(); return s; };
const click = async (s, b, row) => { used.add(b); s.click(b, row); await s.settle(); };
(async () => {
  let s = await start();
  eq('새 시트 합계', sums(s), ['2', '2']); eq('새 시트를 열어도 저장하지 않음', s.attrs.size, 0);
  // 마을 인연: 1~5 를 차례로, 다시 누르면 하나 줄어 0 까지
  for (const [b, k, i] of [['townyou', 'conxyou', 0], ['townpartner', 'conxpartner', 1]]) {
    for (const n of [1, 3, 4, 5, 2]) { await click(s, b + n); eq(`${b}${n}`, [g(s, k)[0], sums(s)[i]], [String(n), String(n)]); }
    await click(s, b + 2); eq(`${b} 다시`, g(s, k), ['1']); await click(s, b + 1); eq(`${b} 0`, [g(s, k)[0], sums(s)[i]], ['0', '0']);
  }
  // 기본값 2 를 바로 누르면 1
  s = await start(); await click(s, 'townyou2'); eq('기본값에서 2', g(s, 'conxyou'), ['1']);
  // 인연 줄: 이름만 적은 줄도 기본값 1 로 센다
  s = await start(); const a = s.addRow('connections', { partner: '가' }); await s.settle(); eq('줄 하나', sums(s), ['3', '2']);
  const b = s.addRow('connections', { partner: '나' }); await s.settle();
  for (const n of [1, 2, 3, 4, 5]) { await click(s, `partner${n}`, a); eq(`상대 ${n}`, g(s, `${a}_repconxpartner`, 'sum_partner'), [String(n), String(n + 2)]); }
  for (const n of [2, 3, 4, 5]) { await click(s, `you${n}`, b); eq(`당신 ${n}`, g(s, `${b}_repconxyou`, 'sum_you'), [String(n), String(n + 3)]); }
  await click(s, 'you1', a); eq('기본값 1 을 누르면 0', [g(s, `${a}_repconxyou`)[0], ...sums(s)], ['0', '7', '7']);
  s.set(`${a}_star`, '10'); await s.settle(); eq('별은 합계와 무관', sums(s), ['7', '7']);
  // 화살표
  await click(s, 'pourwonder'); eq('기본값이 글자인 신비에 더함', g(s, 'wonder', 'feelings'), ['7', '']);
  await click(s, 'pourwonder'); await click(s, 'pourfeelings'); eq('두 번째 막간', g(s, 'wonder', 'feelings'), ['14', '7']);
  // 줄 지우기: 단추와 Roll20 의 Modify 둘 다
  await click(s, 'del', b); eq('지운 줄은 빠짐', sums(s), ['2', '7']); eq('줄이 없음', [...s.attrs.keys()].some(k => k.startsWith(b)), false); eq('다른 줄은 남음', g(s, `${a}_partner`), ['가']);
  s.remove(a); await s.settle(); eq('Modify 로 지움', sums(s), ['2', '2']);
  for (const [sec, f] of [['powers', 'powername'], ['weaknesses', 'weakness'], ['threads', 'threadpartner']]) {
    const x = s.addRow(sec, { [f]: '1' }), y = s.addRow(sec, { [f]: '2' }); await s.settle(); await click(s, 'del', x);
    eq(`${sec} 지우기`, [[...s.attrs.keys()].some(k => k.startsWith(x)), ...g(s, `${y}_${f}`)], [false, '2']);
  }
  // 꿈 · ±
  s = await start();
  for (let n = 1; n <= 20; n++) { await click(s, `dream${n}`); eq(`꿈 ${n}`, g(s, 'dreams'), [String(n)]); }
  await click(s, 'dream20'); eq('꿈 다시', g(s, 'dreams'), ['19']);
  s = await start();
  for (const k of ['dreams', 'wonder', 'feelings', 'memories']) {
    await click(s, k + 'down'); eq(`${k} 빈칸 −`, g(s, k), ['0']); await click(s, k + 'up'); await click(s, k + 'up'); await click(s, k + 'down'); eq(`${k} ±`, g(s, k), ['1']);
  }
  // 옛 캐릭터: 저장된 값은 여는 것만으로 바뀌지 않는다 (합계만 더해짐)
  const old = { character_name: '단풍', wonder: '9', conxyou: '4', yourtownconnection2: '수용', 'repeating_connections_-abc_partner': '하루', 'repeating_connections_-abc_repconxyou': '3', 'repeating_connections_-abc_repconxpartner': '5', 'repeating_connections_-abc_star': '10' };
  s = await start(old); eq('옛 값 그대로', Object.fromEntries(Object.keys(old).map(k => [k, s.get(k)])), old); eq('옛 캐릭터 합계', sums(s), ['7', '7']);
  eq('새로 생긴 값', [...s.attrs.keys()].filter(k => !(k in old)), ['sum_you', 'sum_partner']);
  // 채팅 카드. 매크로의 칸을 읽는다
  const card = s => { const r = s.rolls[s.rolls.length - 1]; return { ...Object.fromEntries([...r.macro.matchAll(/\{\{([a-z]+)=([^{}\[]*)\}\}/g)].map(m => [m[1], m[2]])), c: r.computed }; };
  // 판정: 능력치 ± 마음
  for (const [a, ko] of [['henge', '요괴'], ['animal', '동물'], ['adult', '어른'], ['child', '아이']]) for (const [m, ok, left, sign, total] of [[0, 1, 4, '+', 3], [2, 1, 2, '+', 5], [4, 1, 0, '+', 7], [-1, 1, 3, '−', 2], [5, 2, 4, '+', 8], [-5, 2, 4, '−', -2]]) {
    s = await start({ character_name: '단풍', [`${a}attribute`]: '3', feelings: '4' }); s.queries[`${ko} 판정 : 마음`] = String(m); await click(s, 'check' + a); const k = card(s);
    eq(`${ko} 판정 ${m}`, [k.name, k.kind, k.title, k.v, k.c, g(s, 'feelings')[0], s.rolls.length], ['단풍', '판정', ko, '3', { ok, sign, have: 4, m: Math.abs(m), total }, String(left), 1]);
  }
  s = await start(); await click(s, 'checkhenge'); eq('빈 시트 판정', [card(s).c, g(s, 'feelings')], [{ ok: 1, sign: '+', have: 0, m: 0, total: 0 }, ['']]);
  // 특기: 신비가 남을 때 · 딱 맞을 때 · 모자랄 때 · 값이 없을 때
  for (const [sec, btn, n, c] of [['powers', 'usepower', 'powername', 'powercost'], ['weaknesses', 'useadditional', 'additional', 'additionalpower']]) for (const [cost, calc, left, sum] of [['4', '6 − 4', '2', '2'], ['6', '6 − 6', '0', '0'], ['8', '6 / 8', '6', undefined], ['', '6 − 0', '6', '6']]) {
    s = await start({ wonder: '6' }); const r = s.addRow(sec, { [n]: '꼬리 흔들기', [c]: cost }); await s.settle(); await click(s, btn, r); const k = card(s);
    eq(`${sec} ${cost}`, [k.kind, k.title, k.wonder, k.calc, k.sum, k.lack, g(s, 'wonder')[0]], ['특기', '꼬리 흔들기', '신비', calc, sum, cost === '8' ? '부족' : undefined, left]);
  }
  s = await start({ wonder: '6' }); let r = s.addRow('powers', { powercost: '2' }); await s.settle(); await click(s, 'usepower', r); eq('이름 없는 특기는 그대로', [s.rolls.length, g(s, 'wonder')], [0, ['6']]);
  s.set(`${r}_powername`, 'a}} {{x=[[1d6]]\n@{b}'); await s.settle(); await click(s, 'usepower', r); eq('카드를 깨뜨리는 글자', [s.rolls[0].macro.split('{{').length, card(s).x, Object.keys(s.rolls[0].results)], [s.rolls[0].macro.split('}}').length, undefined, []]);
  // 막간
  s = await start({ wonder: '5', conxyou: '4' }); await click(s, 'pourwonder'); eq('막간 카드', [card(s).kind, card(s).title, card(s).calc, card(s).sum, g(s, 'wonder')[0]], ['막간', '신비', '5 + 4', '9', '9']);
  // 화면의 단추와 워커가 맞는지: 모든 단추를 눌러 봤다
  eq('안 눌러 본 단추', [...new Set([...HTML.matchAll(/name="act_([^"]+)"/g)].map(m => m[1]))].filter(x => !used.has(x)), []);
  sims.forEach((x, i) => eq(`워커 오류 ${i}`, x.log, []));
  console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
