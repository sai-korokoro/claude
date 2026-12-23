// v1.148.0 게임 대표 그림을 라이브러리에서: 에디터 라이브러리 ⋯ 「이 게임 대표 그림으로」 → 세부 정보 페이지에서 고르기 창 → 파일 칸에 넣기
// 에디터에서 본 라이브러리 그림을 적어 둠(r20_lib_cache) · 세부 정보 페이지 그림 칸 밑 '📚 내 라이브러리에서 고르기' · 주소로 넣기 · webp → PNG · 파일 칸이 없으면 끌어다 놓기
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  // 그림 서버 흉내: files.d20.io → PNG (9번은 webp) · CORS 허용
  const p0 = await ctx.newPage(); await p0.goto('http://127.0.0.1:8766/blank.html');
  const mk = type => p0.evaluate(t => { const c = document.createElement('canvas'); c.width = 320; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#7a9'; g.fillRect(0, 0, 320, 160); return c.toDataURL(t).split(',')[1]; }, type);
  const PNG = Buffer.from(await mk('image/png'), 'base64'), WEBP = Buffer.from(await mk('image/webp'), 'base64');
  await p0.close();
  await ctx.route('https://files.d20.io/**', r => { const u = r.request().url(); if (u.includes('/text/')) return r.fulfill({ status: 200, contentType: 'text/html', body: '<p>그림 아님</p>', headers: { 'access-control-allow-origin': '*' } });
    r.fulfill({ status: 200, contentType: u.includes('/9/') ? 'image/webp' : 'image/png', body: u.includes('/9/') ? WEBP : PNG, headers: { 'access-control-allow-origin': '*' } }); });

  // ── 1) 에디터: 라이브러리 그림 적어 두기 · ⋯ 메뉴 ──
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear(); window.__open = [];
    window.open = (...a) => { window.__open.push(a.slice(0, 2)); return null; };
    document.body.insertAdjacentHTML('beforeend', `<div id="imagedialog" style="position:fixed;right:0;top:0;width:300px;height:600px;overflow:auto;background:#fff">
      <ul style="list-style:none;padding:6px;margin:0">${[1, 2, 3, 4, 5, 6].map(i => `<li class="draggableresult library-item" data-fullsizeurl="https://s3.amazonaws.com/files.d20.io/images/${i}/abc/max.png" style="float:left;width:80px;height:80px;margin:4px;background:#eee">
        <div class="token"><img src="https://files.d20.io/images/${i}/abc/thumb.png" style="width:80px;height:60px"></div><div class="namecontainer">숲 배경 ${i}</div></li>`).join('')}</ul></div>`);
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, forEach: f => arr.forEach(f) });
    const pg = { id: 'pg1', get: k => ({ width: 30, height: 20 })[k], thegraphics: { models: [], create: () => ({ id: 'g' }) } };
    window.Campaign = { get: () => '[]', save() {}, on() {}, activePage: () => pg, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]) };
    window.is_gm = true; window.campaign_id = 123;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  const cache = await p.evaluate(() => JSON.parse(localStorage.getItem('r20_lib_cache') || '[]'));
  ok('library seen → remembered (files.d20.io address · thumb · name)', [cache.length, cache[1]], [6, { u: 'https://files.d20.io/images/2/abc/max.png', t: 'https://files.d20.io/images/2/abc/thumb.png', n: '숲 배경 2' }]);
  await p.click('#imagedialog li:nth-child(2) .r20ri-more'); await p.waitForTimeout(100);
  ok('⋯ menu: 이 게임 대표 그림으로', await p.$eval('#imagedialog ~ * .r20ri-pop, .r20ri-pop', m => !!m.querySelector('[data-a="cover"]')), true);
  await p.click('.r20ri-pop [data-a="cover"]'); await p.waitForTimeout(100);
  const pend = await p.evaluate(() => JSON.parse(localStorage.getItem('r20_cover_pending')));
  ok('→ picked image noted · details page opened in a new tab', [pend.cid, pend.u, pend.n, await p.evaluate(() => window.__open)], ['123', 'https://files.d20.io/images/2/abc/max.png', '숲 배경 2', [['/campaigns/details/123', '_blank']]]);
  await p.evaluate(() => { window.is_gm = false; }); await p.click('#imagedialog li:nth-child(3) .r20ri-more'); await p.waitForTimeout(100);
  ok('not GM → no such menu line', await p.$eval('.r20ri-pop', m => !!m.querySelector('[data-a="cover"]')), false);
  await p.close();

  // ── 2) 게임 세부 정보 페이지 ──
  const page = (body, late) => `<!doctype html><meta charset="utf-8"><body style="margin:0;font:14px sans-serif">
    <div class="campaign-image" style="position:relative;width:640px;height:300px;margin:20px;background:#abc;border-radius:12px">
      ${late ? '' : body}<input type="file" id="fu" accept="image/*" style="display:none"></div>
    <script>window.__got = []; document.getElementById('fu').addEventListener('change', e => { const f = e.target.files[0]; window.__got.push([f.name, f.type, f.size > 0]); });
      document.querySelector('.campaign-image').addEventListener('drop', e => { e.preventDefault(); window.__got.push(['drop', e.dataTransfer.files[0].name]); });
      ${late ? `window.__draw = () => document.querySelector('.campaign-image').insertAdjacentHTML('afterbegin', ${JSON.stringify(body)});` : ''}</script>`;
  const BOX = '<div class="up-box" style="position:absolute;left:170px;top:26px;width:300px;padding:12px;background:#fff;text-align:center;border-radius:6px"><b>파일 끌어다 놓기</b><div><small>권장 크기: 1600 x 800픽셀</small></div><div><small>(JPG, PNG, GIF)</small></div><div><small>또는</small></div><a href="#" class="up">이미지 업로드</a></div>';
  await ctx.route('http://127.0.0.1:8766/campaigns/details/**', r => { const u = r.request().url();
    const html = u.includes('/124') ? page(BOX).replace('<input type="file" id="fu" accept="image/*" style="display:none">', '').replace("document.getElementById('fu').addEventListener", "(document.getElementById('fu') || document.createElement('i')).addEventListener") : page(BOX, u.includes('/125'));
    r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }); });
  const d = await ctx.newPage(); d.on('pageerror', e => errs.push(e.message));
  await d.goto('http://127.0.0.1:8766/campaigns/details/123'); await d.addScriptTag({ content: us }); await d.waitForTimeout(400);
  const dlgOpen = () => d.$eval('dialog.r20gc', x => x.open).catch(() => false);
  ok('picked in the editor → picker open, that image first and selected · note used up', [await dlgOpen(), await d.$eval('dialog.r20gc .t', t => [t.textContent, t.getAttribute('aria-selected')]), await d.$eval('dialog.r20gc .n', n => n.textContent), await d.evaluate(() => localStorage.getItem('r20_cover_pending'))],
    [true, ['에디터에서 고름 · 숲 배경 2', 'true'], '6장', '']);
  ok('button under the 1600 x 800 hint box', await d.$eval('.up-box .r20gc-pick button', x => x.textContent), '📚 내 라이브러리에서 고르기');
  if (SHOT) await d.screenshot({ path: SHOT + '-picker.png' });
  await d.click('dialog.r20gc [data-a="go"]'); await d.waitForTimeout(400);
  ok('바꾸기 → PNG file put in the upload input (change)', [await d.evaluate(() => window.__got), await d.$eval('dialog.r20gc .st', s => s.textContent.startsWith('Roll20 에 넘겼어요'))], [[['숲 배경 2.png', 'image/png', true]], true]);
  await d.waitForTimeout(1600);
  ok('dialog closes after', await dlgOpen(), false);
  await d.click('.r20gc-pick button'); await d.waitForTimeout(200);
  ok('button → picker, nothing selected, 바꾸기 off', [await dlgOpen(), await d.$$eval('dialog.r20gc .t[aria-selected="true"]', x => x.length), await d.$eval('dialog.r20gc [data-a="go"]', x => x.disabled), await d.$eval('dialog.r20gc .n', n => n.textContent)], [true, 0, true, '6장']);
  await d.fill('dialog.r20gc .q', '배경 4'); await d.waitForTimeout(100);
  ok('search by name', await d.$$eval('dialog.r20gc .t', x => x.map(t => t.textContent)), ['숲 배경 4']);
  await d.fill('dialog.r20gc .url', 'https://files.d20.io/images/9/xyz/max.webp'); await d.click('dialog.r20gc [data-a="go"]'); await d.waitForTimeout(500);
  ok('address · webp → PNG', (await d.evaluate(() => window.__got)).at(-1), ['game.png', 'image/png', true]);
  await d.waitForTimeout(1600); await d.click('.r20gc-pick button'); await d.waitForTimeout(150);
  await d.fill('dialog.r20gc .url', 'https://files.d20.io/text/page'); await d.click('dialog.r20gc [data-a="go"]'); await d.waitForTimeout(400);
  ok('not an image → says so, stays open', [await d.$eval('dialog.r20gc .st', s => [s.textContent.startsWith('그림 주소가 아니에요'), s.classList.contains('bad')]), await dlgOpen()], [[true, true], true]);
  await d.keyboard.press('Escape'); await d.waitForTimeout(100);
  ok('Esc closes', await dlgOpen(), false);
  // 파일 칸이 없는 페이지 → 그림 칸에 끌어다 놓기
  await d.goto('http://127.0.0.1:8766/campaigns/details/124'); await d.addScriptTag({ content: us }); await d.waitForTimeout(300);
  ok('other game · no note → picker stays closed', await dlgOpen(), false);
  await d.click('.r20gc-pick button'); await d.click('dialog.r20gc .t:nth-child(3)'); await d.click('dialog.r20gc [data-a="go"]'); await d.waitForTimeout(400);
  ok('no file input → dropped on the image area', await d.evaluate(() => window.__got), [['drop', '숲 배경 3.png']]);
  // 그림 칸이 늦게 그려짐
  await d.goto('http://127.0.0.1:8766/campaigns/details/125'); await d.addScriptTag({ content: us }); await d.waitForTimeout(300);
  const before = !!(await d.$('.r20gc-pick')); await d.evaluate(() => window.__draw()); await d.waitForTimeout(600);
  ok('hint box drawn later → button added then', [before, !!(await d.$('.up-box .r20gc-pick'))], [false, true]);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
