// v1.139.5 토큰 설정 창 정리판(.r20ts): 올인원이 만든 글칸 · 고르기 · 색 칸이 공용 입력칸(.aio-in)이고,
// Roll20 대화창(Bootstrap) 입력칸 규칙 아래에서도 26px · 여백 0 · 원래 칸과 값이 오간다
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1100, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/bootstrap.min.css' }); await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear();
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    // Roll20 토큰 설정 창 비슷하게: 제목 · 세부 칸(연동 캐릭터 ~ 오라 2 반경) · GM 메모는 밖
    document.body.insertAdjacentHTML('beforeend', `<div class="ui-dialog" style="position:absolute;left:20px;top:20px;width:560px">
      <div class="ui-dialog-titlebar"><span class="ui-dialog-title">Token Settings</span></div>
      <div class="ui-dialog-content"><div class="pane">
        <select class="represents"><option value="">없음</option><option value="c1">하루카</option></select>
        <input type="text" class="name" value="고블린"><input type="checkbox" class="showname"><input type="checkbox" class="showplayers_name"><input type="checkbox" class="playersedit_name">
        <input class="tint_color" value="transparent"><input type="range" class="token_opacity_slider" min="0" max="1" step="0.05" value="1">
        <span>Bar 1</span><input type="text" class="bar1_value" value="7"><input type="text" class="bar1_max" value="10"><select class="bar1_link"><option value="">없음</option><option value="hp">hp</option></select>
        <input type="checkbox" class="showplayers_bar1"><input type="checkbox" class="playersedit_bar1"><select class="bar1options"><option>a</option><option>b</option><option>c</option></select>
        <select class="token_bar_location"><option>위</option><option>위 겹침</option><option>아래 겹침</option><option>아래</option></select>
        <input type="text" class="aura1_radius" value=""><select class="aura1_options"><option>1</option><option>2</option></select><input class="aura1_color"><input type="checkbox" class="showplayers_aura1"><input type="checkbox" class="playersedit_aura1">
        <input type="text" class="aura2_radius" value=""><select class="aura2_options"><option>1</option></select><input class="aura2_color"><input type="checkbox" class="showplayers_aura2"><input type="checkbox" class="playersedit_aura2">
        <textarea class="token-tooltip"></textarea><input type="checkbox" class="show_tooltip"><input type="checkbox" class="gm_only_tooltip">
      </div><div class="gmnotes"></div></div></div>`);
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(800);
  const D = '.ui-dialog .r20ts';
  ok('panel built in the token dialog', !!(await p.$(D)), true);
  // 올인원이 만든 글칸 · 고르기는 공용 입력칸
  const look = await p.$$eval(`${D} input[type=text], ${D} select`, xs => xs.map(x => { const cs = getComputedStyle(x); return [x.classList.contains('aio-in'), cs.height, cs.marginBottom, cs.borderTopLeftRadius]; }));
  ok('text inputs and selects are shared inputs (26px · no margin · 4px radius)', look.every(([a, h, m, r]) => a && h === '26px' && m === '0px' && r === '4px'), true);
  ok('found the name, link and bar fields', look.length >= 6, true);
  // 값이 원래 칸과 오간다
  await p.fill(`${D} input[aria-label="이름"]`, '오크'); await p.waitForTimeout(150);
  ok('typing goes to the Roll20 field', await p.$eval('.pane > input.name', e => e.value), '오크');
  await p.selectOption(`${D} select[aria-label="토큰에 연동된 캐릭터"]`, 'c1'); await p.waitForTimeout(150);
  ok('choosing goes to the Roll20 select', await p.$eval('.pane > select.represents', e => e.value), 'c1');
  if (SHOT) await p.screenshot({ path: SHOT + '/ts.png', clip: await p.$eval(D, e => { const r = e.getBoundingClientRect(); return { x: r.x - 6, y: r.y - 6, width: r.width + 12, height: r.height + 12 }; }) });
  console.log(`tstest ${pass} ok · ${fail} fail`);
  console.log('errors:', errs.filter(e => !/files\.d20\.io/.test(e)));
  await b.close();
})();
