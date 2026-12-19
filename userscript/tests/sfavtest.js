// v1.145.0 즐겨찾는 시트: 시트 제목줄 ☆ → 채팅 입력칸 맨 위 바로가기 · 누르면 저널 탭 없이 열기 · 열려 있고 맨 앞이면 닫기
// v1.146.0 서랍을 걷음 → 바로가기로 열어도 시트 자리 · 크기 설정대로 (늘 세로 최대면 ↕)
// 열린 시트의 바로가기는 눌린 모양 · 오른쪽 클릭 메뉴(열기 · 빼기) · 끌어서 차례 · 즐겨찾기가 없으면 줄이 안 보임
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.route(/files\.d20\.io/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="20" fill="#a8c"/></svg>' }));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.addStyleTag({ content: '.ui-dialog .ui-dialog-title{width:auto}' });
  await p.evaluate(() => {
    localStorage.clear();
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a';
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff;display:flex;flex-direction:column">
        <ul class="tabmenu"><li><a href="#textchat">💬</a></li><li><a href="#journal">📒</a></li></ul>
        <div id="textchat" style="flex:1;display:flex;flex-direction:column"><div class="content" style="flex:1">채팅</div><div id="textchat-input" style="padding:4px"><textarea></textarea></div></div><div id="journal"><ol><li class="dd-item character" data-itemid="c1"><img src="https://files.d20.io/images/1/a/thumb.png"></li></ol></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.__open = (id, title) => { const $c = $(`<div class="dialog characterdialog" data-characterid="${id}"><div style="height:900px">시트</div></div>`);
      $c.dialog({ title, width: 420, height: 320, position: { my: 'left top', at: 'left+40 top+40', of: window }, close() { $c.dialog('destroy').remove(); } }); };
    const ch = (id, name, avatar) => { const a = { name, avatar }; return { id, attributes: a, get: k => a[k], view: { showDialog() { if (![...document.querySelectorAll('.characterdialog')].some(d => d.dataset.characterid === id)) __open(id, name); } } }; };
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([ch('c1', '리버트', 'https://files.d20.io/images/1/a/med.png'), ch('c2', '키어런', '')]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true; window.campaign_id = 77;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const W = ms => p.waitForTimeout(ms || 150);
  const dlg = t => `.ui-dialog:has(.ui-dialog-title:text-is("${t}"))`;
  const g = t => p.$eval(dlg(t), d => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  const chips = () => p.$$eval('#r20-sfav .aio-chip', cs => cs.map(c => c.textContent + (c.getAttribute('aria-pressed') === 'true' ? '*' : '') + (c.querySelector('img') ? '🖼' : '')));
  const rowShown = () => p.$eval('#r20-sfav', r => r.getClientRects().length > 0 && !r.hidden);
  const chip = n => `#r20-sfav .aio-chip:has(span:text-is("${n}"))`;
  const H = await p.evaluate(() => innerHeight);

  ok('no favorites → no row', await p.$$eval('#r20-sfav', x => x.length), 0);
  await p.evaluate(() => __open('c1', '리버트')); await W(500);
  ok('char title bar ☆', await p.$eval(dlg('리버트') + ' .r20wm-fav', b => [b.textContent, b.getAttribute('aria-pressed')]), ['☆', 'false']);
  await p.click(dlg('리버트') + ' .r20wm-fav'); await W();
  ok('☆ → ★ · shortcut first in the input box (open = pressed · face)', [await p.$eval(dlg('리버트') + ' .r20wm-fav', b => b.textContent), await rowShown(), await p.$eval('#textchat-input', b => b.firstElementChild.id), await chips()], ['★', true, 'r20-sfav', ['리버트*🖼']]);
  ok('saved per room', await p.evaluate(() => localStorage.getItem('r20_sheet_fav_77')), '["c1"]');
  const docked = await g('리버트');
  ok('opened from the journal → its own spot (◨ under the buttons)', docked[1] > 0 && docked[3] < H, true);
  // 맨 앞에 열려 있으면 누르면 닫힘 · 다시 누르면 같은 자리로 (늘 세로 최대면 ↕)
  await p.click(chip('리버트')); await W(300);
  ok('click while open & front → closed', [await p.$$eval(dlg('리버트'), x => x.length), await chips()], [0, ['리버트🖼']]);
  await p.click(chip('리버트')); await W(400);
  ok('click → opens at its own spot · chip pressed', [await g('리버트'), await chips()], [docked, ['리버트*🖼']]);
  await p.click(chip('리버트')); await W(300);
  await p.evaluate(() => localStorage.setItem('r20_win_max', '1'));
  await p.click(chip('리버트')); await W(500);
  const mg = await g('리버트');
  ok('setting: always ↕ → shortcut opens top to bottom (same width)', [mg[1], mg[3], mg[2] - mg[0], await p.$eval(dlg('리버트') + ' .r20wm-max', b => b.getAttribute('aria-pressed'))], [0, H, docked[2] - docked[0], 'true']);
  await p.evaluate(() => localStorage.setItem('r20_win_max', '0'));
  if (SHOT) await p.screenshot({ path: SHOT + '-sfav.png' });
  // 둘째 즐겨찾기 · 끌어서 차례 · 오른쪽 클릭 메뉴로 빼기
  await p.evaluate(() => __open('c2', '키어런')); await W(500);
  await p.click(dlg('키어런') + ' .r20wm-fav'); await W();
  ok('two shortcuts (no face → name only)', await chips(), ['리버트*🖼', '키어런*']);
  await p.dragAndDrop(chip('키어런'), chip('리버트')); await W();
  ok('drag → order', [await chips(), await p.evaluate(() => localStorage.getItem('r20_sheet_fav_77'))], [['키어런*', '리버트*🖼'], '["c2","c1"]']);
  await p.click(chip('리버트'), { button: 'right' }); await W();
  ok('right-click menu', await p.$$eval('#r20-sfav-menu:popover-open > *', xs => xs.map(x => x.matches('.sep') ? '-' : x.textContent)), ['리버트', '열기', '-', '☆ 즐겨찾기에서 빼기']);
  await p.click('#r20-sfav-menu .aio-mi[data-a="del"]'); await W();
  ok('removed → chip gone · ☆ on its sheet', [await chips(), await p.$eval(dlg('리버트') + ' .r20wm-fav', b => b.textContent)], [['키어런*'], '☆']);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
