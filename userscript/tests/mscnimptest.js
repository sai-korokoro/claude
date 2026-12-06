// v1.126.0 맵 장면: 다른 페이지 장면 가져오기 — 장면은 페이지마다 따로라 방을 복사하거나 페이지를 복제해 다른 페이지에서 열면 비어 보였다
// 다른 페이지 것은 복사(원래 페이지에도 남음), 이 방에 없는 페이지 것은 옮기기 · 알림 [되돌리기] · 가져온 장면을 눌러 놓을 수 있다
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.route(/files\.d20\.io/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>' }));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<canvas id="babylonCanvas" width="400" height="300"></canvas><div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div>';
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], set() {}, save(o) { Object.assign(a, o || {}); }, on() {}, off() {}, destroy() { this.__gone = true; } });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f),
      create(o) { const m = M({ id: 'n' + arr.length, ...o }); arr.push(m); return m; } });
    const mk = (id, name) => { const pg = M({ id, name, width: 20, height: 15, zorder: '' }); pg.thegraphics = coll([]); pg.thepaths = coll([]); pg.thetexts = coll([]); return pg; };
    const p11 = mk('pg11', '새 페이지 11'), p15 = mk('pg15', '새 페이지 15');
    const img = k => `https://files.d20.io/images/${k}/a/thumb.png?1`;
    const sc = (id, name, k) => ({ id, name, layers: ['map', 'objects'], keepPC: true, withPage: false, thumb: img(k), n: { map: 1, tok: 0 },
      objs: [{ k: 'g', a: { name: name + ' 맵', layer: 'map', imgsrc: img(k), width: 1400, height: 1050, left: 700, top: 525 } }] });
    const data = escape(JSON.stringify({ v: 1, pages: { pg15: { cur: null, list: [sc('a1', '숲 입구', 1), sc('a2', '성문 앞', 2)] }, pgGone: { cur: null, list: [sc('z1', '옛 지하실', 3)] } } }));
    window.__saved = [];
    const h = M({ id: 'h1', name: '맵 장면', gmnotes: '1' }); h.blobs = { gmnotes: data };
    h._getLatestBlob = (f, cb) => setTimeout(() => cb(h.blobs[f] || ''), 5);
    h.updateBlobs = x => { Object.assign(h.blobs, x); h.attributes.gmnotes = String(Date.now()); __saved.push(x.gmnotes); };
    let cur = p11;
    window.__go = id => { cur = id === 'pg15' ? p15 : p11; };
    window.Campaign = { get: k => k === 'playerpageid' ? cur.id : '[]', save() {}, on() {}, handouts: coll([h]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([p11, p15]), players: coll([]), activePage: () => cur };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  const cards = () => p.$$eval('#r20-mscn .card b', bs => bs.map(x => x.textContent));
  const oth = () => p.$eval('#r20-mscn .oth', d => ({ open: d.open, sum: d.querySelector('summary').textContent, rows: [...d.querySelectorAll('.op')].map(r => r.innerText.replace(/\s+/g, ' ').trim()) })).catch(() => null);
  const toast = () => p.$eval('#aio-toasts .aio-t:last-child .m', e => e.textContent).catch(() => '');
  await p.click('#r20-mapshot .main'); await p.waitForTimeout(150); await p.click('#r20-maptray .scn'); await p.waitForTimeout(400);

  // ── 장면이 없는 페이지(새 페이지 11): 다른 페이지 장면이 펼쳐져 보인다
  let o = await oth();
  console.log('비어 있을 때:', JSON.stringify(o));
  ok('empty page shows other pages, open', !!o && o.open && o.sum === '다른 페이지에 저장된 장면' && o.rows.length === 2
    && /새 페이지 15 2개 이 페이지로 복사/.test(o.rows[0]) && /없어진 페이지 1개 이 페이지로 옮기기/.test(o.rows[1]));

  // ── 복사 → 이 페이지에 2개, 원래 페이지에도 남음 · 접힌 한 줄로
  await p.click('#r20-mscn .imp[data-pg="pg15"]'); await p.waitForTimeout(300);
  console.log('복사 뒤:', JSON.stringify(await cards()), '|', await toast());
  ok('copied 2 scenes here', JSON.stringify(await cards()) === '["숲 입구","성문 앞"]' && /'새 페이지 15' 장면 2개를 이 페이지로 복사했어요/.test(await toast()));
  o = await oth();
  ok('section folds to one line, source still listed', !!o && !o.open && /다른 페이지 장면 가져오기 \(2곳 · 3개\)/.test(o.sum));
  ok('saved to the handout', await p.evaluate(() => __saved.length) >= 1);

  // ── 가져온 장면 놓기 → 이 페이지에 맵이 생긴다
  await p.click('#r20-mscn .card:nth-child(1) .go'); await p.waitForTimeout(400);
  const placed = await p.evaluate(() => Campaign.activePage().thegraphics.models.filter(m => !m.__gone).map(m => m.get('name') + '@' + m.get('page_id')));
  console.log('놓기:', JSON.stringify(placed));
  ok('imported scene places its map on this page', placed.includes('숲 입구 맵@pg11'));

  // ── 되돌리기 (복사) — 위의 복사 알림은 장면을 놓으며 새 알림으로 바뀌었으니, 한 번 더 복사해서 되돌려 본다
  const n0 = (await cards()).length;
  await p.evaluate(() => { const d = document.querySelector('#r20-mscn .oth'); if (d && !d.open) d.open = true; }); await p.waitForTimeout(100);
  await p.click('#r20-mscn .imp[data-pg="pg15"]'); await p.waitForTimeout(300);
  const n1 = (await cards()).length;
  await p.click('#aio-toasts .aio-t:last-child button:has-text("되돌리기")'); await p.waitForTimeout(300);
  const n2 = (await cards()).length;
  console.log('복사 되돌리기:', n0, '→', n1, '→', n2);
  ok('undo copy', n1 === n0 + 2 && n2 === n0);

  // ── 없어진 페이지 → 옮기기 (목록에서 그 페이지가 사라짐) · 되돌리기
  await p.evaluate(() => { const d = document.querySelector('#r20-mscn .oth'); if (d && !d.open) d.open = true; }); await p.waitForTimeout(100);
  await p.click('#r20-mscn .imp[data-pg="pgGone"]'); await p.waitForTimeout(300);
  o = await oth();
  console.log('옮기기 뒤:', JSON.stringify(await cards()), '|', await toast(), '|', JSON.stringify(o));
  ok('moved the missing page scene here', (await cards()).includes('옛 지하실') && /없어진 페이지의 장면 1개를 이 페이지로 옮겼어요/.test(await toast()) && !!o && o.rows.length === 1);
  await p.click('#aio-toasts .aio-t:last-child button:has-text("되돌리기")'); await p.waitForTimeout(300);
  o = await oth();
  ok('undo move brings the missing page back', !(await cards()).includes('옛 지하실') && !!o && o.rows.length === 2);

  // ── 원래 페이지(새 페이지 15)로 가면 그 장면은 그대로
  await p.evaluate(() => __go('pg15')); await p.waitForTimeout(1800);
  console.log('새 페이지 15:', JSON.stringify(await cards()), '|', JSON.stringify(await oth()));
  ok('source page keeps its scenes', JSON.stringify(await cards()) === '["숲 입구","성문 앞"]');
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
