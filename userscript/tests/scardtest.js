// v1.149.0 세션카드 만들기 (sessionCard): 시트(룰)마다 게임 대표 그림 1600×800 — 설계 저장 · PNG/JPG 뽑기 · 배경은 라이브러리 고르기 창(roomImages.pickImage)
// 에디터: 방 시트를 적어 둠 · 그 시트 카드가 '자동'이면 알림 [바꾸기] → 세부 정보 페이지(새 탭)가 창을 열고 바로 올림(roomImages.upload) · 세부 정보 페이지 📚 옆 단추
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: SHOT ? 2 : 1, acceptDownloads: true });
  const errs = []; let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  // 그림 서버 흉내 (CORS 허용 — 캔버스로 뽑을 수 있어야 함)
  const p0 = await ctx.newPage(); await p0.goto('http://127.0.0.1:8766/blank.html');
  const PNG = Buffer.from(await p0.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#203a8c'); gr.addColorStop(1, '#e04a5a'); g.fillStyle = gr; g.fillRect(0, 0, 400, 300); return c.toDataURL().split(',')[1]; }), 'base64');
  await p0.close();
  await ctx.route('https://files.d20.io/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } }));

  const editor = async (cid, sheet) => {
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://127.0.0.1:8766/blank.html');
    await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
    await p.evaluate(([cid, sheet]) => {
      window.__open = []; window.open = (...a) => { window.__open.push(a.slice(0, 2)); return null; };
      document.body.insertAdjacentHTML('beforeend', '<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%"></div>');
      const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
      window.Campaign = { get: k => k === 'charactersheetname' ? sheet : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
      window.is_gm = true; window.campaign_id = cid;
    }, [cid, sheet]);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
    return p;
  };
  // ── 1) 에디터에서 만들기 ──
  const s0 = await ctx.newPage(); await s0.goto('http://127.0.0.1:8766/blank.html');
  await s0.evaluate(() => { localStorage.clear(); localStorage.setItem('r20_lib_cache', JSON.stringify([1, 2, 3].map(i => ({ u: `https://files.d20.io/images/${i}/abc/max.png`, t: `https://files.d20.io/images/${i}/abc/thumb.png`, n: '밤하늘 ' + i })))); });
  await s0.close();
  const p = await editor(123, 'Blood Moon (Korean)');
  ok('editor notes this game’s sheet (for the details page)', await p.evaluate(() => JSON.parse(localStorage.getItem('r20_scard_sheet'))), { 123: 'Blood Moon (Korean)' });
  ok('no saved card → no toast', await p.$('#aio-toasts .aio-t'), null);
  await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '>세션카드'); await p.waitForTimeout(80); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const D = 'dialog.r20sc';
  ok('Ctrl+F command opens the maker: this sheet · title from the sheet name · preview 2:1', await p.$eval(D, d => [d.open, d.querySelector('.sh').value, d.querySelector('[data-k="title"]').value, d.querySelector('.cv canvas').width, d.querySelector('.cv canvas').height,
    d.querySelector('.lay [aria-checked="true"]').textContent]), [true, 'Blood Moon (Korean)', 'BLOOD MOON', 800, 400, '아래 왼쪽 제목']);
  await p.click(`${D} [data-a="lib"]`); await p.waitForTimeout(200);
  ok('📚 → library picker on top (3 images)', await p.$$eval('dialog.r20gc:not(.r20sc) .t', ts => ts.map(t => t.textContent)), ['밤하늘 1', '밤하늘 2', '밤하늘 3']);
  await p.click('dialog.r20gc:not(.r20sc) .t:nth-child(2)'); await p.click('dialog.r20gc:not(.r20sc) [data-a="go"]'); await p.waitForTimeout(400);
  ok('picked → picker closes', await p.$$eval('dialog.r20gc:not(.r20sc)', x => x.length), 0);
  await p.fill(`${D} [data-k="sub"]`, '블러드문 · 하룻밤의 사냥'); await p.fill(`${D} [data-k="gm"]`, 'GM:NIRE'); await p.fill(`${D} [data-k="handle"]`, '@_nire');
  await p.waitForTimeout(300);
  // 미리보기 가운데(배경) · 아래 왼쪽(글 · 어둡게) 색이 다름 = 그림이 그려짐
  const px = await p.$eval(`${D} .cv canvas`, c => { const g = c.getContext('2d'); return [...g.getImageData(400, 60, 1, 1).data].slice(0, 3).join(',') !== [...g.getImageData(5, 395, 1, 1).data].slice(0, 3).join(','); });
  ok('background drawn', px, true);
  if (SHOT) await p.screenshot({ path: SHOT + '/scard.png' });
  await p.click(`${D} [data-a="save"]`); await p.waitForTimeout(150);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('r20_scards'))['Blood Moon (Korean)']);
  ok('저장 → design per sheet (address, not a picture)', [saved.bg, saved.sub, saved.gm, saved.handle, saved.layout, saved.auto, await p.$eval(`${D} .st`, s => s.textContent)],
    ['https://files.d20.io/images/2/abc/max.png', '블러드문 · 하룻밤의 사냥', 'GM:NIRE', '@_nire', 'bl', true, '「Blood Moon (Korean)」 카드를 저장했어요']);
  ok('saved list row', await p.$$eval(`${D} .list > button`, bs => bs.map(x => x.textContent)), ['Blood Moon (Korean)자동']);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click(`${D} [data-a="png"]`)]);
  const f = fs.readFileSync(await dl.path());
  ok('PNG 저장 → 1600×800 png named after the sheet', [dl.suggestedFilename(), f.readUInt32BE(16), f.readUInt32BE(20)], ['Blood Moon (Korean).png', 1600, 800]);
  await p.click(`${D} .lay [data-v="center"]`); await p.waitForTimeout(100);
  ok('layout switch', await p.$eval(`${D} .lay [aria-checked="true"]`, x => x.textContent), '가운데 큰 제목');
  await p.click(`${D} [data-a="apply"]`); await p.waitForTimeout(200);
  ok('이 방에 적용 (editor) → saved · note for the details page · new tab', [await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('r20_cover_pending')); return [c.cid, c.card]; }), await p.evaluate(() => window.__open), await p.evaluate(() => JSON.parse(localStorage.getItem('r20_scards'))['Blood Moon (Korean)'].layout)],
    [['123', 'Blood Moon (Korean)'], [['/campaigns/details/123', '_blank']], 'center']);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  await p.close();

  // ── 2) 세부 정보 페이지: 넘긴 카드 → 창이 열리고 바로 올림 · 📚 옆 단추 ──
  const BOX = '<div class="up-box" style="position:absolute;left:170px;top:26px;width:300px;padding:12px;background:#fff;text-align:center"><b>파일 끌어다 놓기</b><div><small>권장 크기: 1600 x 800픽셀</small></div><a href="#">이미지 업로드</a></div>';
  await ctx.route('http://127.0.0.1:8766/campaigns/details/**', r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<!doctype html><meta charset="utf-8"><body style="margin:0;font:14px sans-serif">
    <div class="campaign-image" style="position:relative;width:640px;height:300px;margin:20px;background:#abc">${BOX}<input type="file" id="fu" accept="image/*" style="display:none"></div>
    <script>window.__got = []; document.getElementById('fu').addEventListener('change', e => { const f = e.target.files[0]; window.__got.push([f.name, f.type, f.size > 1000]); });</script>` }));
  const d = await ctx.newPage(); d.on('pageerror', e => errs.push(e.message));
  await d.goto('http://127.0.0.1:8766/campaigns/details/123'); await d.addScriptTag({ content: us }); await d.waitForTimeout(1500);
  ok('details page: card from the editor → maker opens · JPG put in the upload input · note used up', [await d.$eval(D, x => x.open).catch(() => false), await d.evaluate(() => window.__got), await d.evaluate(() => localStorage.getItem('r20_cover_pending'))],
    [true, [['Blood Moon (Korean).jpg', 'image/jpeg', true]], '']);
  ok('status says handed to Roll20', await d.$eval(`${D} .st`, s => s.textContent.startsWith('Roll20 에 넘겼어요')), true);
  await d.keyboard.press('Escape'); await d.waitForTimeout(100);
  ok('buttons next to 📚: this sheet’s card · 만들기', await d.$$eval('.r20gc-pick button', bs => bs.map(x => x.textContent)), ['📚 내 라이브러리에서 고르기', '🎴 Blood Moon (Korean) 카드로', '🎴 만들기']);
  await d.click('.r20gc-pick button:nth-child(2)'); await d.waitForFunction(() => window.__got.length >= 2, null, { timeout: 8000 }).catch(() => {});       // 바쁠 때 1.2초로는 모자랐다
  ok('「카드로」 → uploads again', (await d.evaluate(() => window.__got)).length, 2);
  await d.close();

  // ── 3) 다른 방(복사한 방)을 같은 시트로 열면 한 번 물어봄 ──
  const e = await editor(456, 'Blood Moon (Korean)');
  ok('copied room, same sheet, card set to auto → toast with 바꾸기', await e.$eval('#aio-toasts .aio-t', t => [t.querySelector('.m').textContent.includes('Blood Moon (Korean)'), [...t.querySelectorAll('button.a')].map(x => x.textContent)]), [true, ['바꾸기', '이 방은 그대로']]);
  await e.click('#aio-toasts .aio-t button.a'); await e.waitForTimeout(100);
  ok('바꾸기 → details page for this game · answered', [await e.evaluate(() => window.__open), await e.evaluate(() => JSON.parse(localStorage.getItem('r20_scard_seen'))[456])], [[['/campaigns/details/456', '_blank']], 'Blood Moon (Korean)']);
  await e.close();
  const e2 = await editor(456, 'Blood Moon (Korean)');
  ok('answered → not asked again', await e2.$('#aio-toasts .aio-t'), null);
  await e2.close();
  const e3 = await editor(789, 'Shinobigami');
  ok('sheet without a card → not asked', await e3.$('#aio-toasts .aio-t'), null);
  await e3.close();
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
