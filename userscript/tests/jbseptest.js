// v1.136 주크박스 구분선(빈 재생목록)을 누르면 다음 구분선 전까지 접기 · 펼치기 — ▸ 접힌 개수 · Enter 로도 · 방마다 기억 · 다른 재생목록 머리줄은 그대로
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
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
        <div id="jukebox" style="overflow:auto;height:500px"><h3>Jukebox</h3><button class="btn">오디오 관리</button><ol id="jukeboxfolderroot">${fold('f1', '━ 도입 ━', '')}${fold('f2', '도입곡', li(T[0]) + li(T[2]))}${fold('f3', '━ 전투 ━', '')}${fold('f4', '전투곡', li(T[1]))}${fold('f5', '보스곡', li(T[3]))}</ol></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const M = ([id, title, tags]) => { const a = { id, title, tags, playing: false, softstop: false, volume: 50, loop: true }; return { id, attributes: a, get: k => a[k], save(o) { Object.assign(a, o); const pl = document.querySelector(`li[data-itemid="${id}"] a.play`); if (pl && 'playing' in o) pl.dataset.isplaying = String(!!o.playing); window.__fire?.(this, Object.keys(o)); } }; };
    const models = T.map(M), hs = [];
    window.__fire = (m, keys) => hs.forEach(([ev, f]) => { if (keys.some(k => ev.split(' ').includes('change:' + k))) f(m); });      // Roll20 처럼 바뀐 칸의 이벤트만
    window.Jukebox = { playlist: { models, get: id => models.find(m => m.id === id), on(e, f) { hs.push([e, f]); }, off() {}, forEach: f => models.forEach(f), filter: f => models.filter(f), map: f => models.map(f), length: models.length } };
    // Roll20 처럼: 재생 단추 = 재생 ↔ 정지
    $('#rightsidebar').on('click', '.jukeboxitem a.play', function () { const m = Jukebox.playlist.get($(this).closest('li').data('itemid')); m.save({ playing: !m.get('playing'), softstop: false }); });
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    const jf = JSON.stringify([{ id: 'f1', n: '━ 도입 ━', i: [] }, { id: 'f2', n: '도입곡', i: ['t0', 't2'] }, { id: 'f3', n: '━ 전투 ━', i: [] }, { id: 'f4', n: '전투곡', i: ['t1'] }, { id: 'f5', n: '보스곡', i: ['t3'] }]);
    window.Campaign = { get: k => k === 'jukeboxfolder' ? jf : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    const sv = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (o) { if (this.dataset?.globalfolderid) __scrolled.push(this.dataset.globalfolderid); return sv.call(this, o); };
  });
  const load = async () => { await p.addScriptTag({ content: us }); await p.waitForTimeout(800); await p.click('#jukeboxtab a'); await p.waitForTimeout(400); };
  await load();
  const vis = () => p.$$eval('#jukeboxfolderroot > li', ls => ls.filter(l => l.getClientRects().length).map(l => l.querySelector('.folder-title').textContent));
  const mark = id => p.$eval(`li[data-globalfolderid="${id}"] > .dd-content .folder-title`, t => getComputedStyle(t, '::before').content + getComputedStyle(t, '::after').content);
  ok('all shown at first', await vis(), ['━ 도입 ━', '도입곡', '━ 전투 ━', '전투곡', '보스곡']);
  ok('separator is a button', await p.$eval('li[data-globalfolderid="f3"] > .dd-content', c => [c.getAttribute('role'), c.tabIndex, c.getAttribute('aria-expanded')]), ['button', 0, 'true']);
  await p.click('li[data-globalfolderid="f3"] > .dd-content'); await p.waitForTimeout(100);
  ok('click folds until next separator (end)', await vis(), ['━ 도입 ━', '도입곡', '━ 전투 ━']);
  ok('folded mark + count', await mark('f3'), '"▸"" · 2개 접힘"');
  ok('open mark', await mark('f1'), '"▾"none');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT, fullPage: false });
  await p.click('li[data-globalfolderid="f1"] > .dd-content'); await p.waitForTimeout(100);
  ok('second separator folds its own section', await vis(), ['━ 도입 ━', '━ 전투 ━']);
  ok('saved per room', await p.evaluate(() => JSON.parse(localStorage.getItem('r20_jb_sepfold_') || '[]')), ['f3', 'f1']);
  await p.focus('li[data-globalfolderid="f1"] > .dd-content'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  ok('enter unfolds', await vis(), ['━ 도입 ━', '도입곡', '━ 전투 ━']);
  // 다른 재생목록 머리줄은 예전처럼 곡 펼치기 · 접기 (구분선 접기와 섞이지 않음)
  ok('playlist head untouched', await p.$eval('li[data-globalfolderid="f2"]', l => l.classList.contains('r20jb-folded')), false);
  // 다시 불러와도 (Roll20 이 목록을 다시 그려도) 접힌 채
  await p.reload(); await p.waitForTimeout(300);

  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    window.__scrolled = [];
    const T = [['t0', '빗소리', 'env'], ['t1', '전투 BGM', 'battle'], ['t2', '마을', 'town env'], ['t3', '보스', '#battle']];
    const li = ([id, t]) => `<li class="dd-item jukeboxitem" data-itemid="${id}"><div class="dd-content"><span class="title">${t}</span><a class="play" data-isplaying="false">▶</a></div></li>`;
    const fold = (id, n, kids) => `<li class="dd-item dd-folder" data-globalfolderid="${id}"><div class="dd-content"><span class="folder-title">${n}</span></div><ol class="dd-list">${kids}</ol></li>`;
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a;font:13px sans-serif';
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff">
        <ul class="tabmenu"><li id="chattab"><a href="#textchat">💬</a></li><li id="journaltab"><a href="#journal">📒</a></li><li id="jukeboxtab"><a href="#jukebox">♪</a></li></ul>
        <div id="textchat"><div class="content"></div></div><div id="journal">저널</div>
        <div id="jukebox" style="overflow:auto;height:500px"><h3>Jukebox</h3><button class="btn">오디오 관리</button><ol id="jukeboxfolderroot">${fold('f1', '━ 도입 ━', '')}${fold('f2', '도입곡', li(T[0]) + li(T[2]))}${fold('f3', '━ 전투 ━', '')}${fold('f4', '전투곡', li(T[1]))}${fold('f5', '보스곡', li(T[3]))}</ol></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const M = ([id, title, tags]) => { const a = { id, title, tags, playing: false, softstop: false, volume: 50, loop: true }; return { id, attributes: a, get: k => a[k], save(o) { Object.assign(a, o); const pl = document.querySelector(`li[data-itemid="${id}"] a.play`); if (pl && 'playing' in o) pl.dataset.isplaying = String(!!o.playing); window.__fire?.(this, Object.keys(o)); } }; };
    const models = T.map(M), hs = [];
    window.__fire = (m, keys) => hs.forEach(([ev, f]) => { if (keys.some(k => ev.split(' ').includes('change:' + k))) f(m); });      // Roll20 처럼 바뀐 칸의 이벤트만
    window.Jukebox = { playlist: { models, get: id => models.find(m => m.id === id), on(e, f) { hs.push([e, f]); }, off() {}, forEach: f => models.forEach(f), filter: f => models.filter(f), map: f => models.map(f), length: models.length } };
    // Roll20 처럼: 재생 단추 = 재생 ↔ 정지
    $('#rightsidebar').on('click', '.jukeboxitem a.play', function () { const m = Jukebox.playlist.get($(this).closest('li').data('itemid')); m.save({ playing: !m.get('playing'), softstop: false }); });
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    const jf = JSON.stringify([{ id: 'f1', n: '━ 도입 ━', i: [] }, { id: 'f2', n: '도입곡', i: ['t0', 't2'] }, { id: 'f3', n: '━ 전투 ━', i: [] }, { id: 'f4', n: '전투곡', i: ['t1'] }, { id: 'f5', n: '보스곡', i: ['t3'] }]);
    window.Campaign = { get: k => k === 'jukeboxfolder' ? jf : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    const sv = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (o) { if (this.dataset?.globalfolderid) __scrolled.push(this.dataset.globalfolderid); return sv.call(this, o); };
  });
  await load();
  ok('kept after reload', await vis(), ['━ 도입 ━', '도입곡', '━ 전투 ━']);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
