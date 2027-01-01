// v1.172.0 이름이 아닌 것으로도 찾기: 번호 · 타이밍 · 효과 칸에 치거나(이름이 빈 줄) 이름 칸에 번호 · 주사위 눈 · 효과 속 낱말을 쳐서 그 줄을 채운다
// 저장소의 실제 시트(시노비가미 · 킬데스 비즈니스)와 더블크로스 D 로이스 줄 조각. 데이터는 모두 지어낸 것 (룰북 글을 넣지 말 것)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const us = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const sheet = d => fs.readFileSync(path.join(__dirname, '..', '..', d, 'roll20', 'sheet', d + '.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<rolltemplate[\s\S]*?<\/rolltemplate>/g, '');
const t = n => `<input type="text" name="attr_${n}">`, dl = `<div class="repitem">${t('dlois_number')}${t('dlois_tit')}${t('dlois_desc')}</div>`;
const SHEET = { dx: `<input type="checkbox" name="attr_chk_syndrome_type">${t('experience_txt')}<div class="repcontainer" data-groupname="repeating_dlois">${dl}</div><div class="repcontainer" data-groupname="repeating_effect"><div class="repitem">${['tit', 'tim', 'reu', 'lv'].map(n => t('effect_repeeat_' + n)).join('')}<textarea name="attr_effect_repeeat_eff"></textarea></div></div>`, sg: sheet('shinobigami'), kd: sheet('killdeath') };
const DATA = {
  doublecross_dlois: [{ name: '종이 등대', no: '01', effect: '당신은 바닷가에서 잠든다.', src: '지어낸 책 1쪽' }, { name: '종이 등대', no: '01', effect: '다시 쓴 글이다.', src: '둘째 책 9쪽' }, { name: '유리 사과', no: '12', effect: '당신은 새콤달콤한 오후를 보낸다.\n한 번만 쓴다.' }, { name: '솜사탕 모자', no: '12', effect: '모자를 벗는다.' }],
  doublecross_effect: [{ name: '종이접기', type: '마이너 액션', cost: '2', effect: '접은 종이를 새콤달콤하게 만든다.' }, { name: '물구나무', type: '메이저 액션', cost: '2', effect: '거꾸로 선다.' }],
  doublecross_past: [{ name: '긴 낮잠', roll: '01~05', group: '경험(가)' }, { name: '비 오는 날', roll: '06~10', group: '경험(가)' }, { name: '긴 산책', roll: '01~05', group: '경험(나)' }],
  shinobigami: [{ name: '종이 학', type: '공격', skill: '기억술', range: '3', cost: '2', effect: '풍선처럼 부푼 학을 날린다.' }, { name: '유리 학', type: '서포트', range: '1', cost: '1', effect: '조용히 앉는다.' }],
  killdeath_ability: [{ name: '고무 망치', risk: '1~2', effect: '말랑말랑한 망치로 두드린다.' }]
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 800 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(4000);
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  await p.goto('http://127.0.0.1:8766/blank.html'); await p.evaluate(() => localStorage.clear());
  await p.evaluate(D => {
    window.NIRE_RULEDATA = D;
    document.body.innerHTML = '<div id="s"></div><div id="rightsidebar" style="position:fixed;right:0;top:0;width:280px;height:100%"><div id="textchat"><div class="content"></div></div><div id="textchat-input"><textarea></textarea><button id="chatSendBtn">Send</button></div></div><div id="sidebarcontrol"></div>';
    const coll = a => ({ models: a, get: () => null, on() {}, off() {}, forEach: f => a.forEach(f), filter: f => a.filter(f), map: f => a.map(f), length: a.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) }; window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) };
  }, DATA);
  await p.addScriptTag({ content: us }); await p.evaluate(D => { window.NIRE_RULEDATA = D; }, DATA); await p.waitForTimeout(300);
  const open = k => p.evaluate(h => { document.querySelector('#s').innerHTML = `<div class="charsheet" style="position:relative;width:850px">${h}</div>`; }, SHEET[k]);
  const at = n => `#s :is(input, textarea)[name="attr_${n}"]:not([type=hidden])`;
  const type = async (n, v) => { await p.evaluate(s => { const e = document.querySelector(s); e.value = ''; e.focus(); }, at(n)); await p.keyboard.type(v); await p.waitForTimeout(40); return box(); };
  const box = () => p.$$eval('#r20-ac-box.show .r20-ac-item[data-i]', es => es.map(e => (e.classList.contains('on') ? '▶' : '') + e.querySelector('b').textContent));
  const key = async k => { await p.keyboard.press(k); await p.waitForTimeout(60); }, v = (...ns) => p.evaluate(ss => ss.map(s => document.querySelector(s).value), ns.map(at)), small = () => p.$eval('#r20-ac-box .r20-ac-item small', e => e.textContent), tip = () => p.$$eval('#r20-ac-box .r20-ac-item:not([data-i])', es => es.length);

  await open('dx');
  ok('번호 칸에 번호: 꼭 맞고 이름이 하나뿐이면 골라 둠', [await type('dlois_number', '01'), await small(), await tip()], [['▶종이 등대', '종이 등대'], 'No.01 · 지어낸 책 1쪽', 0]);
  await key('Tab'); ok('Tab 으로 그 줄을', await v('dlois_number', 'dlois_tit', 'dlois_desc'), ['01', '종이 등대', '당신은 바닷가에서 잠든다.']);
  ok('이름을 적은 줄의 다른 칸에는 안 뜸', [await type('dlois_number', '12'), await type('dlois_desc', '새콤')], [[], []]);
  await open('dx'); ok('0 을 빼고 쳐도 · 번호가 겹치면 안 골라 둠', [await type('dlois_number', '1'), await type('dlois_number', '12')], [['▶종이 등대', '종이 등대', '유리 사과', '솜사탕 모자'], ['유리 사과', '솜사탕 모자']]);
  ok('효과 칸에 글 속의 낱말', [await type('dlois_desc', '새콤달'), await small(), await tip()], [['유리 사과'], '“…새콤달콤한 오후를 보낸다. 한 번만 쓴다.…”', 1]);
  await key('Tab'); ok('고르지 않고 Tab 이면 친 글 그대로', await v('dlois_tit', 'dlois_desc'), ['', '새콤달']);
  await type('dlois_desc', '새콤달'); await key('ArrowDown'); await key('Enter'); ok('↓ Enter 로 채우기', await v('dlois_number', 'dlois_tit', 'dlois_desc'), ['12', '유리 사과', '당신은 새콤달콤한 오후를 보낸다.한 번만 쓴다.']);
  await open('dx'); ok('이름 칸에서도: 이름이 먼저 · 없으면 번호 · 글', [await type('dlois_tit', '유리'), await type('dlois_tit', '01'), await type('dlois_tit', '새콤')], [['▶유리 사과'], ['▶종이 등대', '종이 등대'], ['유리 사과']]);
  ok('낱말 가운데 · 한 글자 · 없는 말은 안 뜸', [await type('dlois_tit', '콤달콤'), await type('dlois_desc', '새'), await type('dlois_desc', '없는말')], [[], [], []]);
  ok('타이밍 · 침식치 칸은 그 칸의 값으로', [await type('effect_repeeat_tim', '마이너'), await type('effect_repeeat_reu', '2')], [['종이접기'], ['종이접기', '물구나무']]);
  ok('표 칸에 주사위 눈', [await type('experience_txt', '8'), await type('experience_txt', '3')], [['▶비 오는 날'], ['긴 낮잠', '긴 산책']]);
  await type('effect_repeeat_eff', '거꾸로'); await p.click('#r20-ac-box .r20-ac-item'); await p.waitForTimeout(60); ok('눌러서 · 첫 낱말로', await v('effect_repeeat_tit', 'effect_repeeat_tim', 'effect_repeeat_lv'), ['물구나무', '메이저 액션', '1']);

  await open('sg'); ok('시노비가미: 효과 · 간격 칸', [await type('Ninpo_01_Effect', '풍선'), await type('Ninpo_01_Range', '1')], [['종이 학'], ['유리 학']]);
  await type('Ninpo_01_Effect', '풍선'); await key('ArrowDown'); await key('Tab'); ok('그 줄만 채움', await v('Ninpo_01_Name', 'Ninpo_01_Range', 'Ninpo_01_Cost', 'Ninpo_02_Name'), ['종이 학', '3', '2', '']);
  await open('kd'); ok('킬데스: 어빌리티 효과 칸', await type('ab1_effect', '말랑'), ['고무 망치']);
  console.log('errors:', errs); await b.close();
})();
