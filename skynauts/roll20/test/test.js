// 탐공사 시트 워커 시험: node skynauts/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(path.join(__dirname, '../sheet/skynauts.html'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [];
const start = async (attrs = {}) => { const s = makeSim(HTML, {}); sims.push(s); s.open(); await s.settle(); await put(s, attrs); return s; };
const put = async (s, a) => { for (const [k, v] of Object.entries(a)) { s.set(k, v); await s.settle(); } };
const click = async (s, b) => { s.click(b); await s.settle(); };
const DICE = [1, 2, 3, 4, 5, 6, 7, 8].map(i => `dice${i}`);
(async () => {
  let s = await start();
  eq('새 시트', g(s, 'sheet_type', 'hp', 'hp_on', 'hp_cap', ...DICE), ['pc', '', '0', '', ...Array(8).fill('2')]);
  // 화면의 판정 이름 · 능력 = 워커의 CHECKS
  const AB = ['기술', '감각', '교양', '신체'];
  const shown = [...HTML.matchAll(/name="act_ro\d" title="([^"]+) 판정">.*?<u class="a(\d)">([^<]+)<\/u>·<u class="a(\d)">([^<]+)</g)].map(m => { eq(`능력 이름 ${m[1]}`, [AB[m[2] - 1], AB[m[4] - 1]], [m[3], m[5]]); return [m[1], +m[2], +m[4]]; });
  eq('판정 8종', shown, JSON.parse(HTML.match(/const CHECKS = (\[\[.*?\]\]);/)[1].replace(/'/g, '"')));
  // 주사위 수
  await put(s, { good1: '1' }); eq('기술 특화', g(s, ...DICE), ['3', '3', '2', '3', '3', '2', '2', '2']);
  await put(s, { dice_add: '1' }); eq('주사위 +1', g(s, ...DICE), ['4', '4', '3', '4', '4', '3', '3', '3']);
  await put(s, { dice_add: '-3' }); eq('2개 밑으로 안 내려감', g(s, 'dice1', 'dice3'), ['2', '2']);
  // 특화 · 취약은 하나만
  await put(s, { bad1: '1' }); eq('취약 → 특화 꺼짐', g(s, 'good1', 'bad1'), ['0', '1']);
  await put(s, { good1: '1' }); eq('특화 → 취약 꺼짐', g(s, 'good1', 'bad1'), ['1', '0']);
  // 생명점
  await click(s, 'hp11'); eq('11', g(s, 'hp', 'hp_on'), ['11', '11']);
  await click(s, 'hp11'); eq('다시 누르면 10', g(s, 'hp', 'hp_on'), ['10', '10']);
  await click(s, 'hp1'); await click(s, 'hp1'); eq('0', g(s, 'hp', 'hp_on'), ['0', '0']);
  await put(s, { hp: '30', hp_max: '25' }); eq('넘친 값의 그림', g(s, 'hp', 'hp_on', 'hp_cap'), ['30', '18', '18']);
  await put(s, { hp: '-2', hp_max: '' }); eq('모자란 값의 그림', g(s, 'hp_on', 'hp_cap'), ['0', '']);
  // 사용횟수
  await click(s, 'u4n1'); eq('최대가 없으면 그대로', g(s, 'sk4_used'), ['0']);
  await put(s, { sk4_max: '2' });
  await click(s, 'u4n3'); eq('최대를 넘으면 그대로', g(s, 'sk4_used'), ['0']);
  await click(s, 'u4n2'); eq('2', g(s, 'sk4_used'), ['2']);
  await put(s, { sk4_max: '1' }); eq('최대를 줄이면 같이', g(s, 'sk4_used'), ['1']);
  await click(s, 'u4n1'); eq('다시 누르면 0', g(s, 'sk4_used'), ['0']);
  // 항행 불능 · 리미트
  await put(s, { ship_dura: '2' }); await click(s, 'wr1'); eq('대파 1', g(s, 'ship_wreck', 'ship_dead'), ['1', '0']);
  await click(s, 'wr2'); eq('대파 2 = 항행 불능', g(s, 'ship_wreck', 'ship_dead'), ['2', '1']);
  await click(s, 'rd3'); eq('리미트가 비면 그대로', g(s, 'quest_round', 'quest_over'), ['3', '0']);
  await put(s, { quest_limit: '3' }); eq('3 = 리미트', g(s, 'quest_over'), ['0']);
  await click(s, 'rd4'); eq('4 > 리미트', g(s, 'quest_over'), ['1']);
  await put(s, { flight_limit: '1' }); await click(s, 'scn2'); eq('씬 2 > 1', g(s, 'flight_scene', 'flight_over'), ['2', '1']);
  // 선내 맵: 2×2 창고와 옆의 포
  await put(s, { cell_1_2: '창고', cell_1_3: '창고', cell_2_2: '창고', cell_2_3: ' 창고 ', cell_1_4: '포' });
  eq('맵 모양', g(s, 'cellsh_1_2', 'cellsh_1_3', 'cellsh_2_2', 'cellsh_2_3', 'cellsh_1_4', 'cellsh_1_5', 'cellsh_3_2', 'cellsh_2_4', 'cellsh_6_12'), ['p f w2 h2', 'p l', 'p t', 'p l t', 'p f w1 h1', 'r', 'b', 'r b', '']);
  await put(s, { cell_1_2: '' }); eq('지우면 다시 계산', g(s, 'cellsh_1_2', 'cellsh_1_3', 'cellsh_2_2'), ['', 'p f w1 h2', 'p f w2 h1']);
  await click(s, 'm1x3'); await put(s, { map_tool: '2' }); await click(s, 'm1x3'); eq('파손 + 화재', g(s, 'cellst_1_3'), ['3']);
  await click(s, 'm1x3'); eq('화재만 끔', g(s, 'cellst_1_3'), ['1']);
  // 플라이트 에리어도
  await click(s, 'sp7'); eq('비공정', g(s, 'flight_at', 'spot7'), ['7', '0']);
  await put(s, { flight_tool: '2' }); await click(s, 'sp7'); eq('조우계', g(s, 'flight_at', 'spot7', 'spott7'), ['7', '2', '◎']);
  await click(s, 'sp7'); eq('다시 누르면 지움', g(s, 'spot7', 'spott7'), ['0', '']);
  eq('놓는 것 = 화면', [...HTML.matchAll(/name="attr_flight_tool" value="(\d)"[^>]*><span>([^<]+)</g)].map(m => m[2]).slice(1), HTML.match(/const SPOT = \[(.*?)\]/)[1].replace(/[' ]/g, '').split(',').slice(1));
  // ── 굴림
  const last = x => x.rolls[x.rolls.length - 1];
  const roll = async (attrs, btn, dice) => { const x = await start(attrs); x.dice.push(...dice); await click(x, btn); return last(x) || {}; };
  const has = (n, r, ...subs) => subs.forEach(t => eq(`${n}: ${t}`, String(r.macro).includes(t), true));
  let r = await roll({ character_name: '하윤', good1: '1' }, 'ro1', [2, 5, 4]);
  has('포격', r, '{{title=포격 판정}}', '{{by=하윤}}', '{{v1=기술 · 감각}}', '{{v2=7}}', '{{v3=1}}', '&{template:skynauts} {{ok=[[0]]}} {{total=[[0]]}}');
  eq('3D6 큰 둘', r.computed, { ok: 3, total: 9, g1: 0, g2: 1, g3: 1 });
  const ok = async (a, b, d) => (await roll(a, b, d)).computed.ok;
  eq('성공 7', await ok({}, 'ro1', [3, 4]), 3); eq('실패 6', await ok({}, 'ro1', [3, 3]), 4);
  eq('난이도 9', await ok({ difficulty: '9' }, 'ro1', [4, 4]), 4);
  eq('스페셜', await ok({ difficulty: '15' }, 'ro1', [6, 6]), 1);
  eq('펌블 1·1', await ok({}, 'ro1', [1, 1]), 2);
  eq('펌블은 난이도보다 먼저', await ok({ difficulty: '2' }, 'ro1', [1, 1]), 2);
  eq('취약 하나 2·2', await ok({ bad1: '1' }, 'ro1', [2, 2]), 2);
  eq('취약 둘 3·3', await ok({ bad1: '1', bad2: '1', difficulty: '2' }, 'ro1', [3, 3]), 2);
  eq('펌블치 +1, 2·2', await ok({ fumble_add: '1', difficulty: '2' }, 'ro1', [2, 2]), 2);
  eq('펌블치 +1, 2·3', await ok({ fumble_add: '1', difficulty: '2' }, 'ro1', [2, 3]), 3);
  eq('펌블치 +9 라도 6·6 은 스페셜', await ok({ fumble_add: '9' }, 'ro1', [6, 6]), 1);
  for (const [n, at, v] of [['취약에 더함', { fumble_add: '1', bad1: '1' }, 3], ['6 까지', { fumble_add: '9' }, 6], ['1 밑으로 안 내려감', { fumble_add: '-3' }, 1]]) has(`펌블치 ${n}`, await roll(at, 'ro1', [3, 4]), `{{v3=${v}}}`);
  eq('취약과 상관없는 판정', await ok({ bad3: '1', difficulty: '2' }, 'ro1', [2, 2]), 3);
  r = await roll({ good1: '1', good2: '1' }, 'ro1', [1, 1, 1, 2]); eq('특화 둘 = 4D6, 하나라도 넘으면 펌블 아님', [r.computed.ok, r.computed.total, Object.keys(r.computed).length], [4, 3, 6]);
  r = await roll({ free_a: '3', free_b: '3', good3: '1', bad3: '0' }, 'free', [1, 2, 3]); has('같은 능력 둘', r, '{{title=교양 판정}}'); eq('특화는 한 번만', Object.keys(r.computed).length, 5);
  r = await roll({ dice_add: '99' }, 'ro1', Array(10).fill(2)); eq('주사위 10개까지', Object.keys(r.computed).length, 12);
  { const x = await start({ dice_add: '99' }); eq('요약본의 수도 10까지', g(x, 'dice1'), ['10']); }
  // 대미지
  const hits = c => Object.entries(c).filter(([, n]) => n).map(([k, n]) => `${k.slice(1)}:${n}`).sort();
  r = await roll({ ship_name: '새', wp2_name: '화염포', wp2_power: 'D46[화재]/2' }, 'hit2', [2, 2, 3, 4, 4, 5]);
  has('화염포', r, '{{title=화염포}}', '{{by=새호}}', '{{v2=화재}}'); eq('가로 셋씩 두 발', hits(r.computed), ['2x4:1', '2x5:1', '2x6:1', '4x10:2', '4x8:2', '4x9:2']);
  r = await roll({ wp1_power: 'd19s/1' }, 'hit1', [1, 1, 1]); eq('1 · 9 방향, 맵 밖은 뺌', hits(r.computed), ['1x2:1']); has('줄임말', r, '{{v2=진동}}');
  r = await roll({ wp1_power: 'D8/2' }, 'hit1', [3, 1, 1, 2, 1, 1]); eq('겹친 발', hits(r.computed), ['1x2:2', '2x2:12', '3x2:1']);
  r = await roll({ wp1_name: '포', wp1_power: '없음' }, 'hit1', []); has('못 읽는 표기', r, '{{warn=포격력 표기를 읽을 수 없음}}');
  r = await roll({ wp1_power: 'D/12' }, 'hit1', []); has('너무 많은 발', r, '{{warn=한 번에 9발까지}}');
  // 항행표
  for (const [d, n] of [[1, 1], [3, 1], [4, 2], [5, 2], [6, 3]]) eq(`항행표 ${d}`, (await roll({}, 'voy', [d])).computed.tres, `스폿 ${n}개 전진`);
  // 말풍선
  r = await roll({ sk4_name: '눈{{대}}중', sk4_timing: '판정 전', sk4_max: '2', sk4_effect: '한 줄\n두 줄 [[1d6]]' }, 'so4', []);
  has('스킬', r, '{{title=눈｛｛대｝｝중}}', '{{v2=0 / 2}}', '한 줄%NEWLINE%두 줄 [ [1d6] ]');
  r = await roll({ en1_name: '증기 기관', en1_speed: '5', en1_fuel: '4' }, 'sg1', []); has('기관', r, '{{k1=속력}} {{v1=5}} {{k2=연비}} {{v2=4}}');
  r = await roll({ st2_desc: '묘사만' }, 'ss2', []); has('스테이지', r, '{{title=Stage 2}}', '{{txt=묘사만}}');
  for (const b of ['so1', 'se1', 'sd1', 'sw1', 'sc1', 'sg1', 'ss1', 'hit1']) eq(`빈 줄 ${b}`, (await roll({}, b, [])).macro, undefined);
  // 화면의 단추마다 워커에 받는 곳이 있다
  const W = HTML.slice(HTML.indexOf('<script')), acts = [...HTML.matchAll(/name="act_([a-z0-9]+)"/g)].map(m => m[1]), evs = new Set(require('vm').runInNewContext(
    `const _=[];const on=(e)=>_.push(...e.split(' '));const getAttrs=()=>{},setAttrs=()=>{},startRoll=()=>{},finishRoll=()=>{};(()=>{${W.replace(/<\/?script[^>]*>/g, '')}})();_`));
  eq('받는 곳 없는 단추', acts.filter(a => !evs.has(`clicked:${a}`)), []);
  // 카드가 그리는 수 = 워커
  eq('주사위마다 여섯 눈', HTML.match(/<i class="sheet-p[1-6]"><\/i>/g).length, 6 * 11);
  eq('카드 칸 수', [HTML.match(/<span class="sheet-die">/g).length - 1, HTML.match(/가로 \{\{x\d+\}\}/g).length, HTML.match(/<i class="sheet-hit">/g).length], [+HTML.match(/DICE_MAX = (\d+)/)[1], +HTML.match(/SHOTS = (\d+)/)[1], 66]);
  // 롤 템플릿의 묶음은 차례대로 닫히고, 같은 이름을 겹쳐 묶지 않는다
  const T = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), open = [], wrong = [];
  for (const [, t] of T.matchAll(/\{\{([^}]+)\}\}/g)) {
    if (t[0] === '#') { if (open.includes(t.slice(1))) wrong.push(`겹침 ${t}`); open.push(t.slice(1)); } else if (t[0] === '/' && open.pop() !== t.slice(1)) wrong.push(`닫힘 ${t}`);
  }
  eq('템플릿 묶음', [wrong, open], [[], []]);
  // 금지 사항
  eq('table · placeholder · act 의 _', [/<table/i.test(HTML), /placeholder=/.test(HTML), /name="act_[^"]*_/.test(HTML)], [false, false, false]);
  sims.forEach((x, i) => eq(`워커 오류 ${i}`, x.log.filter(l => l[0] === 'ERROR'), []));
  console.log(`통과 ${pass} · 실패 ${fail}`);
  process.exit(fail ? 1 : 0);
})();
