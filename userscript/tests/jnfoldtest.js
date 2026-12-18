// v1.144.1 저널 한 줄 보기: 깊은 폴더의 이름 칸이 줄 끝까지 — Roll20 은 폴더 이름 칸을 '줄 폭 − 90px' 로 두어 깊을수록 이름 뒤가 가려졌다 (실제 방 진단 12-18)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.addStyleTag({ content: '#journalfolderroot li.dd-folder > .dd-content { width: calc(100% - 90px); }' });      // Roll20 흉내
  await p.evaluate(() => {
    localStorage.clear();
    document.body.style.cssText = 'margin:0;height:100vh;font:13px sans-serif';
    const fold = (id, n, kids) => `<li class="dd-item dd-folder" data-globalfolderid="${id}"><button data-action="collapse">-</button><div class="dd-handle"></div><div class="dd-content"><div class="folder-title">${n}</div></div><ol class="dd-list">${kids}</ol></li>`;
    const item = (id, n) => `<li class="dd-item journalitem handout" data-itemid="${id}"><div class="dd-content"><div class="token"></div><div class="name"><div class="namecontainer">${n}</div></div></div></li>`;
    const tree = fold('f1', '시노비가미', fold('f2', '시나리오 세팅', fold('f3', '[M] 황천길의 추억', item('h1', '안')) + fold('f4', '[동인] 괴·세계질서', item('h2', '안'))) + item('h3', '상태이상 표'));
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:240px;height:100%;background:#fff">
        <ul class="tabmenu"><li><a href="#textchat">💬</a></li><li><a href="#journal">📒</a></li></ul>
        <div id="textchat"><div class="content"></div></div><div id="journal"><div class="content"><div id="journalfolderroot" class="dd folderroot"><ol class="dd-list">${tree}</ol></div></div></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:240px;top:6px;width:28px;height:28px"></div>`;
    $('#rightsidebar').tabs({ active: 1 });
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  const row = id => p.$eval(`li[data-globalfolderid="${id}"]`, li => { const c = li.querySelector(':scope > .dd-content'), t = c.querySelector('.folder-title'); return [Math.round(c.getBoundingClientRect().right) === Math.round(li.getBoundingClientRect().right), t.scrollWidth <= t.clientWidth]; });
  ok('compact journal on', await p.evaluate(() => document.body.classList.contains('r20jb-on')), true);
  for (const id of ['f1', 'f2', 'f3', 'f4']) ok(`folder ${id}: name cell to the row end · name not hidden`, await row(id), [true, true]);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
