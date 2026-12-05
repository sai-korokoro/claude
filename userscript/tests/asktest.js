// v1.125 공용 확인 · 입력 창 (aioAsk, Chrome <dialog>): 처음 초점 · Esc · 배경 누르기 · 입력 Enter · 키가 Roll20 로 새지 않음
// 맵 장면: 이름 바꾸기는 입력 창, 덮어쓰기 · 지우기는 묻지 않고 하고 알림의 [되돌리기]
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let native = 0; p.on('dialog', d => { native++; d.dismiss(); });
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear(); window.__keys = 0;
    document.addEventListener('keydown', () => window.__keys++);          // Roll20 단축키 자리
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div>';
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], save(o) { if (o) Object.assign(a, o); }, destroy() {} });
    const coll = (arr, pg) => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f),
      create(o) { const m = M({ id: 'n' + arr.length, ...o }); arr.push(m); return m; } });
    const pg = M({ id: 'pg1', name: '폐공장', width: 20, height: 15, zorder: 'g1' });
    pg.thegraphics = coll([M({ id: 'g1', name: '입구 맵', layer: 'map', imgsrc: 'https://files.d20.io/images/A/a/thumb.png?1', width: 1400, height: 1050, left: 700, top: 525 })]);
    pg.thepaths = coll([]); pg.thetexts = coll([]);
    window.Campaign = { get: k => k === 'playerpageid' ? 'pg1' : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
  });
  await p.route(/files\.d20\.io/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>' }));
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);

  // ── 맵 장면 하나 저장 (장면 창 → + → 이름 → 저장)
  await p.click('#r20-mapshot .main'); await p.waitForTimeout(150);
  await p.click('#r20-maptray .scn'); await p.waitForTimeout(300);
  await p.click('#r20-mscn .add'); await p.waitForTimeout(100);
  await p.fill('#r20-mscn .fm .nm', '숲 입구'); await p.click('#r20-mscn .fm [type=submit]'); await p.waitForTimeout(300);
  const cards = () => p.$$eval('#r20-mscn .card b', bs => bs.map(x => x.textContent));
  console.log('scenes:', JSON.stringify(await cards()));
  ok('a scene saved', (await cards()).length === 1);
  const more = async a => { if (!(await p.$('#r20-mscn .acts'))) { await p.click('#r20-mscn .card .more'); await p.waitForTimeout(150); } await p.click(`#r20-mscn .acts [data-a="${a}"]`); await p.waitForTimeout(250); };

  // ── 이름 바꾸기 → 입력 창: 글이 골라져 있음 · 키는 Roll20 로 안 샘 · Enter = 바꾸기
  await more('ren');
  const dlg = await p.$('dialog#aio-ask[open]');
  ok('input dialog opens (modal <dialog>)', !!dlg && await p.evaluate(() => document.querySelector('#aio-ask').matches(':modal')));
  ok('old name selected in the input', await p.evaluate(() => { const i = document.querySelector('#aio-ask input'); return document.activeElement === i && i.selectionStart === 0 && i.selectionEnd === i.value.length && i.value === '숲 입구'; }));
  const k0 = await p.evaluate(() => window.__keys);
  await p.keyboard.type('성문 앞'); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  ok('keys did not reach Roll20', await p.evaluate(k0 => window.__keys === k0, k0));
  console.log('after rename:', JSON.stringify(await cards()));
  ok('renamed with Enter', (await cards())[0] === '성문 앞' && !(await p.$('#aio-ask')));

  // ── 이름 바꾸기에서 Esc = 취소
  await more('ren'); await p.keyboard.type('엉뚱한 이름'); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok('Esc cancels, name kept', (await cards())[0] === '성문 앞' && !(await p.$('#aio-ask')));

  // ── 지우기 → 묻지 않고 지우고 알림의 [되돌리기]
  await more('del');
  ok('no dialog for delete', !(await p.$('#aio-ask')));
  ok('scene deleted', (await cards()).length === 0);
  const toast = await p.$eval('#aio-toasts .aio-t', t => t.textContent).catch(() => '');
  console.log('toast:', toast);
  await p.click('#aio-toasts .aio-t button:has-text("되돌리기")'); await p.waitForTimeout(300);
  ok('undo brings the scene back', JSON.stringify(await cards()) === '["성문 앞"]');

  // ── 덮어쓰기 → 묻지 않고 하고 [되돌리기]
  await more('over');
  ok('no dialog for overwrite', !(await p.$('#aio-ask')));
  ok('overwrite toast with undo', await p.$eval('#aio-toasts', t => /덮어썼어요/.test(t.textContent) && /되돌리기/.test(t.textContent)).catch(() => false));

  console.log('native dialogs:', native);
  ok('no native browser dialogs', native === 0);
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
