// v1.155.0 창 자석: 끄는 창이 화면 끝 · 채팅 판(서랍) 끝 · 단추줄 · 다른 창 가장자리에 12px 안으로 오면 딱 붙음 (Roll20 창 · 올인원 창) · Alt = 안 붙음 · 설정에서 끔
// JQ19=폴더 를 주면 Roll20 이 쓰는 판(jQuery 1.9.1 · UI 1.9.0)으로 돌린다
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const us = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8'), J = process.env.JQ19;
(async () => {
  const b = await chromium.launch(); const errs = []; let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  const boot = async (pre = {}) => {
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } }); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8766/blank.html'); await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
    if (J) { await p.addScriptTag({ path: J + '/j/package/jquery.js' }); await p.evaluate(() => { $.browser = { webkit: true }; });        /* Roll20 은 jquery.migrate 로 */ for (const f of ['core', 'widget', 'mouse', 'position', 'draggable', 'resizable', 'button', 'dialog', 'tabs']) await p.addScriptTag({ path: `${J}/ui.${f}.js` }); }
    else { await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' }); }
    await p.addStyleTag({ content: 'body{margin:0;height:100vh;overflow:hidden}.ui-dialog{position:fixed;padding:0;border:0}.ui-dialog .ui-dialog-title{width:auto}' });
    await p.evaluate(pre => {
      localStorage.clear(); Object.entries(pre).forEach(([k, v]) => localStorage.setItem(k, v));
      document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px"></div>';
      const coll = a => ({ models: a, get: id => a.find(x => x.id === id), on() {}, off() {}, forEach: f => a.forEach(f), filter: f => a.filter(f), map: f => a.map(f), length: a.length });
      window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) }; window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
      window.mk = (t, l, top, w, h) => { $('<div>').text(t).dialog({ title: t, width: w, height: h }).closest('.ui-dialog').css({ left: l, top }).attr('id', 'w' + t); };
    }, pre);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(400); return p;
  };
  const box = (p, q) => p.$eval(q, e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  // 창의 왼쪽 위가 (x, y) 로 가게 끈다
  const to = async (p, q, head, x, y, key) => { const r = await p.$eval(q, e => { const r = e.getBoundingClientRect(); return [r.left, r.top]; }), h = await p.$eval(q + ' ' + head, e => { const r = e.getBoundingClientRect(); return [r.left + 30, r.top + r.height / 2]; });
    await p.mouse.move(...h); await p.mouse.down(); if (key) await p.keyboard.down(key); await p.mouse.move(h[0] + (x - r[0]) / 2, h[1] + (y - r[1]) / 2, { steps: 4 }); await p.mouse.move(h[0] + x - r[0], h[1] + y - r[1], { steps: 4 }); await p.waitForTimeout(60); const g = await box(p, q); await p.mouse.up(); if (key) await p.keyboard.up(key); await p.waitForTimeout(60); return [g, await box(p, q)]; };
  const T = '.ui-dialog-titlebar';
  let p = await boot(); await p.evaluate(() => { mk('A', 300, 200, 300, 200); mk('B', 650, 420, 300, 200); });
  const L = await p.evaluate(() => document.getElementById('rightsidebar').getBoundingClientRect().left);
  let [g, e] = await to(p, '#wA', T, 9, 8); ok('left · top edges of the screen (while dragging and after)', [g.slice(0, 2), e.slice(0, 2)], [[0, 0], [0, 0]]);
  [g] = await to(p, '#wA', T, 200, 300); ok('nothing near → stays where dragged', g.slice(0, 2), [200, 300]);
  [g] = await to(p, '#wA', T, L - 300 + 10, 100); ok('chat panel edge', [g[2], g[1]], [L, 100]);
  [g] = await to(p, '#wA', T, 340, 430); ok('side of another window, tops lined up', [g[2], g[1]], [650, 420]);
  [g] = await to(p, '#wA', T, 657, 212); ok('on top of another window, left lined up', [g[0], g[3]], [650, 420]);
  [g] = await to(p, '#wA', T, 657, 60); ok('far above it → not pulled to its line', g.slice(0, 2), [657, 60]);
  [g] = await to(p, '#wA', T, 200, 768 - 200 + 9); ok('bottom of the screen', g[3], 768);
  [g] = await to(p, '#wA', T, 8, 7, 'Alt'); ok('Alt → free', g.slice(0, 2), [8, 7]);
  await to(p, '#wA', T, 250, 500);
  // 올인원 창 (일괄 편집기) 도 같은 자석 · Roll20 창에도 붙음
  await p.click('#r20-bebtn'); await p.waitForSelector('#r20be.r20be-show'); await p.evaluate(() => Object.assign(document.getElementById('r20be').style, { left: '200px', top: '90px', width: '440px', height: '330px' }));
  [g] = await to(p, '#r20be', '.r20be-head strong', 7, 100); ok('all-in-one window: screen edge', g.slice(0, 2), [0, 100]);
  [g] = await to(p, '#r20be', '.r20be-head strong', 203, 425); ok('all-in-one window beside a Roll20 window', [g[2], g[1]], [650, 420]);
  await p.close();
  // v1.155.1 서랍이 열려 있어도 채팅 판 왼쪽 · 서랍 왼쪽 둘 다 붙음 · 닫으면 채팅 판만
  p = await boot({ r20_jnd_pin: 'true' }); await p.evaluate(() => { document.getElementById('journal').remove(); document.getElementById('rightsidebar').innerHTML = '<ul class="tabmenu"><li><a href="#textchat">c</a></li><li id="journaltab"><a href="#journal">j</a></li></ul><div id="textchat"><div class="content"></div></div><div id="journal"><div class="content">저널</div></div>'; $('#rightsidebar').tabs(); mk('A', 100, 200, 230, 200); });       // 폭 230: 서랍 폭과 달라야 왼쪽 끝이 서랍에 우연히 맞지 않는다
  await p.waitForTimeout(300); await p.click('a[href="#journal"]'); await p.waitForTimeout(300);
  const [DL, CL] = await p.evaluate(() => ['journal', 'rightsidebar'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().left))); ok('drawer is open left of the chat', DL < CL - 200, true);
  [g] = await to(p, '#wA', T, CL - 230 - 9, 300); ok('drawer open: chat panel edge', g[2], CL);
  [g] = await to(p, '#wA', T, DL - 230 + 8, 300); ok('drawer open: drawer edge', g[2], DL);
  await p.click('#r20-jnd-hd [data-a="x"]'); await p.waitForTimeout(200);
  [g] = await to(p, '#wA', T, CL - 230 + 9, 300); ok('drawer closed: chat panel edge', g[2], CL);
  [g] = await to(p, '#wA', T, DL - 230 + 8, 420); ok('drawer closed: its old edge does not pull', Math.abs(g[0] - (DL - 230 + 8)) <= 1, true); await p.close();
  p = await boot({ r20_win_snap: 'off' }); await p.evaluate(() => mk('A', 300, 200, 300, 200)); [g] = await to(p, '#wA', T, 9, 8); ok('setting off → free', g.slice(0, 2), [9, 8]);
  console.log(`pass ${pass} · fail ${fail}`); console.log('errors:', errs); await b.close();
})();
