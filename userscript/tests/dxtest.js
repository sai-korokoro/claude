// v1.158.0 더블크로스(Roll20 공식 시트) 자동완성: 책 칸 이름 그대로인 JSON 을 '파일' 로 넣어 → 이펙트 · 아이템 · 로이스 · 라이프패스 · 워크스 · 에너미
// + 데이터 파일 여러 개 · 주소와 합치기 · ✕ 로 빼기 · 예전 { name, text } 저장. 데이터는 모두 지어낸 것 (룰북 글을 넣지 말 것)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const src = { 책: '지어낸 책', 쪽: 7 }, 표 = (이름, 칸, ...줄) => ({ 이름, ...src, 칸, 줄 });
const DX = {
  이펙트: [
    { 이름: '별빛 화살', ...src, 구분: '이펙트', 신드롬: '별무리', '최대 레벨': '5', 타이밍: '메이저 액션', 기능: '〈RC〉', 난이도: '대결', 대상: '단일', 사정거리: '시야', 침식치: '2', 제한: '-', 효과: '첫 줄\n둘째 줄' },
    { 이름: '별빛 벽', ...src, 구분: '에너미 이펙트', 신드롬: '별무리', '최대 레벨': '3', 타이밍: '항상', 기능: '-', 난이도: '', 대상: '자신', 사정거리: '지근', 침식치: '', 제한: '-', 효과: '벽' },
    { 이름: '집중', ...src, 구분: '이펙트', 신드롬: '공통', '최대 레벨': '3', 타이밍: '메이저 액션', 기능: '신드롬', 난이도: '-', 대상: '-', 사정거리: '-', 침식치: '2', 제한: '-', 효과: '집중한다' },
    { 이름: '별빛 등불', ...src, 구분: '이지 이펙트', 신드롬: '별무리', '최대 레벨': '1', 타이밍: '메이저 액션', 기능: '-', 난이도: '자동성공', 대상: '자신', 사정거리: '지근', 침식치: '-', 제한: '-', 효과: '밝다' }],
  아이템: [
    { 이름: '나무 검', ...src, 구분: '무기', 종별: '백병', 기능: '〈백병〉', 명중: '-1', 공격력: '3', 가드치: '2', 사정거리: '지근', '구입/상비화': '4/1', 필요경험점: '', 해설: '나무로\n만든 검' },
    { 이름: '짚 갑옷', ...src, 구분: '방어구', 종별: '방어구', 닷지: '-1', 행동: '0', 장갑치: '4', '구입/상비화': '6/2', 필요경험점: '', 해설: '짚' },
    { 이름: '손수레', ...src, 구분: '비클', 종별: '비클', 기능: '〈운전: 수레〉', '구입/상비화': '8/3', 필요경험점: '', 해설: '느리다. 공격력: 5 행동: -4 장갑치: 2 전력이동: 30m' },
    { 이름: '아는 사람: 이웃', ...src, 구분: '커넥션', 종별: '커넥션', 기능: '〈정보: 이웃〉', '구입/상비화': '-/1', 필요경험점: '', 해설: '이웃' }],
  'D 로이스': [{ 이름: '별지기', ...src, 번호: '99', 전용: '', 효과: '별을 지킨다' }],
  'E 로이스': [{ 이름: '별똥 충동', ...src, 타이밍: '항상', 기능: '-', 난이도: '-', 대상: '자신', 사정거리: '지근', 충동: '흔들림', 효과: '떨어진다' }],
  워크스: [{ 이름: '등대지기', ...src, 능력치: '【감각】', '기능 1': '〈지각〉 2', '기능 2': '〈정보: 바다〉 1', '기능 3': '' }],
  에너미: [{ 이름: '별 도깨비', ...src, 종별: '일반', 신드롬: '별무리/공통', '【육체】': '6 〈백병〉 4', '【감각】': '3 〈지각〉 1', '【정신】': '2 〈지식: 별〉 2', '【사회】': '1', HP: '50', 행동치: '10', 장갑치: '3', 침식률: '120%(+3개)', 이펙트: '《별빛 화살》 4, 《집중: 별무리》 2, 《없는 이름》 1', 장비: '나무 검', 콤보: '-', 해설: '깜빡인다' }],
  표: [표('출생표', ['1D100', '항목', '해설'], { '1D100': '01~50', 항목: '바닷가', 해설: '바다' }), 표('경험(학생)표', ['1D100', '항목', '해설'], { '1D100': '01', 항목: '전망대', 해설: '별' }), 표('해후표', ['1D100', '항목', '해설'], { '1D100': '01', 항목: '뱃사람', 해설: '배' }),
    표('각성표', ['1D10', '항목', '해설', '침식치'], { '1D10': '1', 항목: '번쩍', 해설: '빛', 침식치: '11' }), 표('충동표', ['1D10', '항목', '해설', '침식치'], { '1D10': '1', 항목: '흔들림', 해설: '떨림', 침식치: '12' }),
    표('감정표1', ['1D100', '포지티브', '해설'], { '1D100': '01', 포지티브: '반가움', 해설: '좋다' }), 표('감정표2', ['1D100', '네거티브', '해설'], { '1D100': '01', 네거티브: '서먹함', 해설: '어색하다' })]
};
const f = (n, d) => ({ name: n, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) });
const mock = () => {
  const inp = n => `<input type="text" name="attr_${n}">`, ROWS = {
    effect: ['effect_repeeat_', 'tit lv lv_max tim spe har tar dis reu lim', 'eff'], easyeffect: ['easy_effect_repeat_', 'tit lv lv_max tim spe har tar dis reu lim', 'eff'], elois: ['elois_', 'tit tim spe har tar dis reu', 'eff'], dlois: ['dlois_', 'number tit', 'desc'],
    weapon: ['weapon_repeat_', 'tit cate spe mark dam def dist cost exp', 'com'], defen: ['defen_repeat_', 'tit cate dot2 act arm cost exp', 'com'], vehicle: ['vehicle_repeat_', 'tit cate spe dam act arm move cost exp', 'com'], item: ['item_repeat_', 'tit cate func cost exp', 'com'],
    ...Object.fromEntries([1, 2, 3, 4].map(i => ['skill0' + i, [`spec0${i}_`, 'repeat_txt repeat', '']])) };
  const row = k => { const [b, ns, ta] = ROWS[k]; return `<div class="repitem">${ns.split(' ').map(n => inp(b + n)).join('')}${ta && `<textarea name="attr_${b + ta}"></textarea>`}</div>`; };
  const syn = i => `<select name="attr_syndrome_0${i}"><option value="0">-</option><option value="1">별무리</option><option value="2">공통</option></select>`;
  document.body.innerHTML = `<div class="charsheet" id="dx" style="position:absolute;left:10px;top:10px;width:1000px"><input type="checkbox" name="attr_chk_syndrome_type">
    ${['character_name', 'works', 'birth_txt', 'experience_txt', 'reunion', 'awaken', 'compulsion', 'lois1_emot_good', 'lois1_emot_bad', 'base_reduction', 'hp', 'hp_mod', 'move_modify'].map(inp).join('')}${[1, 2, 3].map(syn).join('')}
    ${[1, 2, 3, 4].map(i => ['base', 'modify', '01', '02'].map(k => inp(`spec0${i}_${k}`)).join('')).join('')}<textarea name="attr_memo">적어 둔 글</textarea>
    ${Object.keys(ROWS).map(k => `<div><div class="repcontainer" data-groupname="repeating_${k}">${/skill/.test(k) ? '' : row(k)}</div><div class="repcontrol" data-groupname="repeating_${k}"><button class="btn repcontrol_add">+Add</button></div></div>`).join('')}</div>
    <div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%"><div id="textchat"><div class="content"></div></div><div id="textchat-input"><div><select id="speakingas"><option value="player|p1">나</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px"></div>`;
  document.querySelectorAll('.repcontrol_add').forEach(b => b.addEventListener('click', () => { const g = b.parentElement.dataset.groupname; setTimeout(() => document.querySelector(`.repcontainer[data-groupname="${g}"]`).insertAdjacentHTML('beforeend', row(g.replace('repeating_', ''))), 30); }));
  const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
  window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
  window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (store = {}) => {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/ruledata.php', r => r.fulfill({ contentType: 'application/javascript', body: 'window.NIRE_RULEDATA = {"futari_action":[{"name":"주소 액션"}]};' }));
    await p.goto('http://127.0.0.1:8766/blank.html'); await p.evaluate(s => { localStorage.clear(); Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)); }, store);
    await p.evaluate(mock); await p.addScriptTag({ content: us }); await p.waitForTimeout(400); return p;
  };
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  const p = await open({ r20_ruledata_url: 'http://127.0.0.1:8766/ruledata.php' });
  const file = async (...a) => { const h = await p.$('input[type=file][accept*="application/json"]'); await h.setInputFiles(f(...a)); await p.waitForTimeout(200); };
  const list = () => p.$$eval('.cs-rd-list > *', es => es.map(e => e.textContent)), n = (q, k) => q.evaluate(k => (window.NIRE_RULEDATA?.[k] || []).length, k);
  const box = () => p.$eval('#r20-ac-box', e => e.classList.contains('show') ? [...e.children].map(x => x.textContent).join(' | ') : '(없음)').catch(() => '(없음)');
  const type = async (sel, t) => { await p.fill(sel, ''); await p.click(sel); await p.keyboard.type(t); await p.waitForTimeout(60); }, enter = async () => { await p.keyboard.press('Enter'); await p.waitForTimeout(120); };
  const row = (g, i = 1) => p.$$eval(`#dx [data-groupname="repeating_${g}"] > .repitem:nth-child(${i}) :is(input,textarea)`, es => es.map(e => e.value)), v = (...ns) => p.evaluate(ns => ns.map(n => document.querySelector(`#dx [name="attr_${n}"]`).value), ns);
  const pick = async (sel, t) => { await type(sel, t); const l = await box(); await enter(); return l; };

  await file('dx.json', DX);
  ok('파일 + 주소가 같이', [await n(p, 'doublecross_effect'), await n(p, 'futari_action')], [3, 1]);
  await file('more.json', { futari_action: [{ name: '파일 액션' }] });
  ok('파일 둘 · 같은 목록은 파일 것', [await list(), await p.evaluate(() => window.NIRE_RULEDATA.futari_action.map(r => r.name))], [['📄 dx.json · 19개✕', '📄 more.json · 1개✕'], ['파일 액션']]);

  // ── 반복 줄: 이름만 고르면 나머지 칸까지 ("-" 는 그대로, "" 는 비움)
  ok('이펙트 목록에 신드롬 · 책 쪽', (await pick('[name="attr_effect_repeeat_tit"]', '별빛 화')).includes('별무리'), true);
  ok('이펙트 (레벨 1부터)', await row('effect'), ['별빛 화살', '1', '5', '메이저 액션', '〈RC〉', '대결', '단일', '시야', '2', '-', '첫 줄\n둘째 줄']);
  await p.fill('[name="attr_effect_repeeat_lv"]', '3'); const el = await pick('[name="attr_effect_repeeat_tit"]', '별빛 벽');
  ok('에너미 이펙트 표시', el.includes('에너미 전용'), true);
  ok('다시 고르면 책에 없는 칸은 비움 · 레벨은 그대로', await row('effect'), ['별빛 벽', '3', '3', '항상', '-', '', '자신', '지근', '', '-', '벽']);
  ok('이지 이펙트는 이펙트 칸에 안 섞임', (await type('[name="attr_effect_repeeat_tit"]', '별빛 등'), await box()), '(없음)');
  for (const [g, base, t, want] of [['easyeffect', 'easy_effect_repeat_', '별빛', ['별빛 등불', '1', '1', '메이저 액션', '-', '자동성공', '자신', '지근', '-', '-', '밝다']],
    ['weapon', 'weapon_repeat_', '나무', ['나무 검', '백병', '〈백병〉', '-1', '3', '2', '지근', '1', '', '나무로 만든 검 (구입 4)']], ['defen', 'defen_repeat_', '짚', ['짚 갑옷', '방어구', '-1', '0', '4', '2', '', '짚 (구입 6)']],
    ['item', 'item_repeat_', '이웃', ['아는 사람: 이웃', '커넥션', '〈정보: 이웃〉', '1', '', '이웃 (구입 -)']], ['dlois', 'dlois_', '별지기', ['99', '별지기', '별을 지킨다']], ['elois', 'elois_', '별똥', ['별똥 충동', '항상', '-', '-', '자신', '지근', '흔들림', '떨어진다']]]) {
    await pick(`[name="attr_${base}tit"]`, t); ok(g, await row(g), want); }
  await pick('[name="attr_vehicle_repeat_tit"]', '손수'); ok('비클은 해설 끝의 수치까지', (await row('vehicle')).slice(0, 8), ['손수레', '비클', '〈운전: 수레〉', '5', '-4', '2', '30m', '3']);

  // ── 한 칸짜리: 라이프패스 · 감정 · 각성 + 충동 = 기본 침식치 · 워크스 = 기능
  for (const [k, t] of [['birth_txt', '바닷'], ['experience_txt', '전망'], ['reunion', '뱃'], ['awaken', '번'], ['compulsion', '흔'], ['lois1_emot_good', '반'], ['lois1_emot_bad', '서']]) await pick(`[name="attr_${k}"]`, t);
  ok('라이프패스 · 감정', await v('birth_txt', 'experience_txt', 'reunion', 'awaken', 'compulsion', 'lois1_emot_good', 'lois1_emot_bad'), ['바닷가', '전망대', '뱃사람', '번쩍', '흔들림', '반가움', '서먹함']);
  ok('기본 침식치 = 각성 + 충동', await v('base_reduction'), ['23']);
  await p.fill('[name="attr_spec01_01"]', '3'); await pick('[name="attr_works"]', '등대'); await p.waitForTimeout(250);
  ok('워크스 → 기능 (이미 있는 기능은 그대로)', [...await v('works', 'spec02_02', 'spec01_01'), ...await row('skill04')], ['등대지기', '2', '3', '바다', '1']);

  // ── 에너미: 이름 칸에서 골라 확인하면 시트 통째로. HP · 행동치는 시트 셈과의 차이를 보정 칸에
  await p.fill('[name="attr_effect_repeeat_tit"]', '별빛 화살'); await type('[name="attr_character_name"]', '도깨');
  ok('에너미 목록', (await box()).includes('별 도깨비'), true); await enter();
  await p.locator('dialog[open] button', { hasText: '채우기' }).click(); await p.waitForFunction(() => /불러왔어요/.test(document.getElementById('aio-toasts')?.textContent || ''), null, { timeout: 8000 });
  ok('능력치 · 보정', await v('character_name', 'spec01_base', 'spec01_01', 'spec02_base', 'spec02_02', 'spec03_base', 'spec04_base', 'hp', 'hp_mod', 'move_modify', 'base_reduction'), ['별 도깨비', '6', '4', '3', '1', '2', '1', '50', '16', '2', '120']);
  ok('신드롬', await p.$$eval('#dx [name^="attr_syndrome"]', es => es.map(e => e.selectedOptions[0].textContent)), ['별무리', '공통', '-']);
  ok('기능 반복 줄', await row('skill03'), ['별', '2']);
  ok('이펙트 줄 · 레벨 (있는 줄은 다시 씀)', await p.$$eval('#dx [data-groupname="repeating_effect"] > .repitem', rs => rs.map(r => [...r.querySelectorAll('input')].slice(0, 4).map(e => e.value).join('/'))), ['별빛 화살/4/5/메이저 액션', '집중: 별무리/2/3/메이저 액션', '없는 이름/1//']);
  ok('메모 뒤에 덧붙임', (await v('memo'))[0], '적어 둔 글\n\n[별 도깨비] 지어낸 책 7쪽 · 일반\n장갑치 3 · 침식률 120%(+3개)\n〔장비〕 나무 검\n〔해설〕 깜빡인다');
  ok('없는 이펙트 알림', (await p.$eval('#aio-toasts', e => e.textContent)).includes('없는 이름'), true);

  // ── 파일 빼기 · 주소 비우기는 서로 건드리지 않는다
  await p.evaluate(() => document.querySelector('.cs-rd-list button').click()); await p.waitForTimeout(80);
  ok('✕ = 그 파일만', [await list(), await n(p, 'doublecross_effect'), await n(p, 'futari_action')], [['📄 more.json · 1개✕'], 0, 1]);
  await p.evaluate(() => { const i = document.querySelector('.cs-rd input[type=text]'); i.value = ''; i.dispatchEvent(new Event('change')); }); await p.waitForTimeout(80);
  ok('주소를 비워도 파일은 남음', [await list(), await n(p, 'futari_action'), await p.evaluate(() => localStorage.getItem('r20_ruledata_url'))], [['📄 more.json · 1개✕'], 1, null]);
  await file('엉뚱.json', [1, 2]); ok('데이터가 아닌 파일은 안 넣음', await list(), ['📄 more.json · 1개✕']);

  // ── 플레이어에게는 에너미 목록이 안 뜬다 · 예전 저장 { name, text } 도 읽는다
  await file('dx.json', DX); await p.evaluate(() => { window.is_gm = false; }); await type('[name="attr_character_name"]', '도깨'); ok('플레이어는 에너미 목록 없음', await box(), '(없음)');
  const q = await open({ r20_ruledata_file: JSON.stringify({ name: '옛.js', text: 'window.NIRE_RULEDATA = {"futari_action":[{"name":"옛 액션"}]};' }) });
  ok('예전 저장', [await q.$$eval('.cs-rd-list > *', es => es.map(e => e.textContent)), await n(q, 'futari_action')], [['📄 옛.js · 1개✕'], 1]);
  console.log('errors:', errs); await b.close();
})();
