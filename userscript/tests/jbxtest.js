// v1.129.0 주크박스 곡 이름 · 서랍 찾은 곡 Alt+클릭 = 단독 재생 (v1.130.0: 칩 줄 · 🔒 잠금은 뺌 — 없는지도 본다)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear(); window.__scrolled = [];
    const T = [['t0', '빗소리', 'env'], ['t1', '전투 BGM', 'battle'], ['t2', '마을', 'town env'], ['t3', '보스', '#battle']];
    const li = ([id, t]) => `<li class="dd-item jukeboxitem" data-itemid="${id}"><div class="dd-content"><span class="title">${t}</span><a class="play" data-isplaying="false">▶</a></div></li>`;
    const fold = (id, n, kids) => `<li class="dd-item dd-folder" data-globalfolderid="${id}"><div class="dd-content"><span class="folder-title">${n}</span></div><ol class="dd-list">${kids}</ol></li>`;
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a;font:13px sans-serif';
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff">
        <ul class="tabmenu"><li id="chattab"><a href="#textchat">💬</a></li><li id="journaltab"><a href="#journal">📒</a></li><li id="jukeboxtab"><a href="#jukebox">♪</a></li></ul>
        <div id="textchat"><div class="content"></div></div><div id="journal">저널</div>
        <div id="jukebox" style="overflow:auto;height:500px"><h3>Jukebox</h3><button class="btn">오디오 관리</button><ol id="jukeboxfolderroot">${fold('f1', '━ 도입 ━', '')}${fold('f2', '도입곡', li(T[0]) + li(T[2]))}${fold('f3', '━ 전투 ━', '')}${fold('f4', '전투곡', li(T[1]) + li(T[3]))}</ol></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const M = ([id, title, tags]) => { const a = { id, title, tags, playing: false, softstop: false, volume: 50, loop: true }; return { id, attributes: a, get: k => a[k], save(o) { Object.assign(a, o); const pl = document.querySelector(`li[data-itemid="${id}"] a.play`); if (pl && 'playing' in o) pl.dataset.isplaying = String(!!o.playing); window.__fire?.(this, Object.keys(o)); } }; };
    const models = T.map(M), hs = [];
    window.__fire = (m, keys) => hs.forEach(([ev, f]) => { if (keys.some(k => ev.split(' ').includes('change:' + k))) f(m); });      // Roll20 처럼 바뀐 칸의 이벤트만
    window.Jukebox = { playlist: { models, get: id => models.find(m => m.id === id), on(e, f) { hs.push([e, f]); }, off() {}, forEach: f => models.forEach(f), filter: f => models.filter(f), map: f => models.map(f), length: models.length } };
    // Roll20 처럼: 재생 단추 = 재생 ↔ 정지
    $('#rightsidebar').on('click', '.jukeboxitem a.play', function () { const m = Jukebox.playlist.get($(this).closest('li').data('itemid')); m.save({ playing: !m.get('playing'), softstop: false }); });
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    const jf = JSON.stringify([{ id: 'f1', n: '━ 도입 ━', i: [] }, { id: 'f2', n: '도입곡', i: ['t0', 't2'] }, { id: 'f3', n: '━ 전투 ━', i: [] }, { id: 'f4', n: '전투곡', i: ['t1', 't3'] }]);
    window.Campaign = { get: k => k === 'jukeboxfolder' ? jf : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    const sv = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (o) { if (this.dataset?.globalfolderid) __scrolled.push(this.dataset.globalfolderid); return sv.call(this, o); };
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(800);
  await p.click('#jukeboxtab a'); await p.waitForTimeout(400);
  ok('no chip row above the list, no lock button', !(await p.$('#r20-jbx')) && !(await p.$('#r20-jbm [data-a="lock"]')));
  // ── 단독 재생 · 잠금
  const playing = () => p.evaluate(() => Jukebox.playlist.models.filter(m => m.get('playing')).map(m => m.id).join(','));
  await p.$eval('li[data-itemid="t0"] a.play', a => a.click()); await p.$eval('li[data-itemid="t2"] a.play', a => a.click()); await p.waitForTimeout(500);
  console.log('재생 중:', await playing(), '| 미니 줄:', await p.$$eval('#r20-jbm .r .nm', rs => rs.map(r => r.textContent).join(' / ')).catch(() => '-'));
  await p.click('li[data-itemid="t1"] .title', { modifiers: ['Alt'] }); await p.waitForTimeout(300);
  console.log('Alt+클릭 뒤:', await playing(), '|', await p.$eval('#aio-toasts', e => e.textContent).catch(() => ''));
  ok('Alt+click: others stop, picked one plays', (await playing()) === 't1');
  // 찾은 곡 Alt+클릭도 같게
  await p.$eval('li[data-itemid="t0"] a.play', a => a.click()); await p.waitForTimeout(300);
  await p.click('#r20-jbd-hd .q'); await p.fill('#r20-jbd-hd .q', '보스'); await p.waitForTimeout(150);
  await p.click('#r20-jbd-res .r .nm', { modifiers: ['Alt'] }); await p.waitForTimeout(300);
  ok('Alt+click in drawer search does the same', (await playing()) === 't3');
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
