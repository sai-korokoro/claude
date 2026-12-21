// v1.145.0 즐겨찾는 시트 (시트 제목줄 ☆) — v1.151.0 채팅 입력칸 위 바로가기 줄을 걷고, 말하는 사람 고르기(저널 찾기) 목록 · 큰 그림 맨 앞에 ★ 로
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
        <div id="textchat" style="flex:1;display:flex;flex-direction:column"><div class="content" style="flex:1">채팅</div><div id="textchat-input" style="padding:4px"><div><select id="speakingas"><option value="player|p1">니레</option><option value="character|c3">가나다</option><option value="character|c2">키어런</option><option value="character|c1">리버트</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div></div><div id="journal"><ol><li class="dd-item character" data-itemid="c1"><img src="https://files.d20.io/images/1/a/thumb.png"></li><li class="dd-item character" data-itemid="c2"></li><li class="dd-item character" data-itemid="c3"></li></ol></div></div>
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
  const star = t => p.$eval(dlg(t) + ' .r20wm-fav', b => [b.textContent, b.getAttribute('aria-pressed')]);
  const rows = () => p.$$eval('#custom-journal-popup .cj-list .cj-item', is => is.map(i => (i.querySelector('.cj-star') ? '★' : '') + i.querySelector('.cj-nm').textContent.replace('★', '')));
  const openPick = async () => { if (!(await p.$eval('#custom-journal-popup', e => e.classList.contains('show')).catch(() => false))) await p.click('#custom-select-visual'); await W(); };

  ok('바로가기 줄 없음', await p.$$eval('#r20-sfav', x => x.length), 0);
  await openPick();
  ok('즐겨찾기 없으면 원래 차례', await rows(), ['니레', '가나다', '키어런', '리버트']);
  await p.keyboard.press('Escape'); await W();
  await p.evaluate(() => __open('c1', '리버트')); await W(500);
  ok('시트 제목줄 ☆', await star('리버트'), ['☆', 'false']);
  await p.click(dlg('리버트') + ' .r20wm-fav'); await W();
  ok('☆ → ★ · 방마다 저장 · 채팅 입력칸 위 줄은 여전히 없음', [await star('리버트'), await p.evaluate(() => localStorage.getItem('r20_sheet_fav_77')), await p.$$eval('#r20-sfav', x => x.length)], [['★', 'true'], '["c1"]', 0]);
  await openPick();
  ok('말하는 사람 고르기: 즐겨찾기가 맨 앞 · ★', await rows(), ['★리버트', '니레', '가나다', '키어런']);
  // 큰 그림(격자)에서도 맨 앞 — 연 채로 ☆ 를 더 누르면 바로 다시 그림
  await p.click('#custom-journal-popup [data-a="view"]'); await W();
  await p.evaluate(() => __open('c2', '키어런')); await W(500);
  await p.click(dlg('키어런') + ' .r20wm-fav'); await W();
  await openPick();
  ok('큰 그림: 즐겨찾기 둘이 맨 앞 (Roll20 차례)', [await p.$eval('#custom-journal-popup .cj-list', b => b.classList.contains('grid')), await rows()], [true, ['★키어런', '★리버트', '니레', '가나다']]);
  if (SHOT) await p.screenshot({ path: SHOT + '-sfav.png' });
  ok('찾기 → 거른 것 안에서도 즐겨찾기 먼저', (await p.fill('#custom-journal-popup .cj-q', 'ㄹ'), await W(), await rows()), ['★키어런', '★리버트', '니레']);
  await p.fill('#custom-journal-popup .cj-q', ''); await W();
  await p.$eval(dlg('리버트') + ' .r20wm-fav', b => b.click()); await W();
  await openPick();
  ok('★ 다시 누르면 빠짐', [await star('리버트'), await rows()], [['☆', 'false'], ['★키어런', '니레', '가나다', '리버트']]);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
