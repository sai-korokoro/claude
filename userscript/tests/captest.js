// 대화 캡처: 메시지를 골라 이미지로 복사 — 그림(img) · 배경 그림(url()) 이 데이터로 들어가 PNG 가 만들어지는지
// v1.125.5: 그림 받기를 하나씩 차례로 → 한꺼번에 (Promise.all)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:8766' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  let hits = 0;
  await p.route(/files\.d20\.io/, async r => { hits++; await new Promise(x => setTimeout(x, 150)); r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#c33"/></svg>' }); });
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    const img = k => `https://files.d20.io/images/${k}/a/thumb.png?1`;
    const msgs = [1, 2, 3, 4, 5].map(k => `<div class="message general"><div class="avatar"><img src="${img(k)}"></div><span class="by">렌${k}:</span> <span style="background-image:url('${img(10 + k)}');padding:0 10px">안녕 ${k}</span></div>`).join('');
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:340px"><div id="textchat"><div class="content">${msgs}</div></div>`
      + '<div id="textchat-input"><div><select id="speakingas"><option>GM</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div></div>';
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  ok('capture button in the speaker row', !!(await p.$('#custom-speaker-wrap #custom-capture-toggle')));
  await p.click('#custom-capture-toggle'); await p.waitForTimeout(100);
  await p.click('#textchat .message:nth-child(1)'); await p.click('#textchat .message:nth-child(5)', { modifiers: ['Shift'] }); await p.waitForTimeout(100);
  console.log('picked:', await p.$eval('#custom-capture-copy', b => b.textContent));
  const t0 = Date.now();
  await p.click('#custom-capture-copy');
  await p.waitForFunction(() => document.querySelector('#custom-capture-toggle')?.dataset.note, null, { timeout: 30000 });
  const ms = Date.now() - t0, note = await p.$eval('#custom-capture-toggle', b => b.dataset.note);
  const png = await p.evaluate(async () => { const it = (await navigator.clipboard.read())[0]; if (!it?.types.includes('image/png')) return null; const bl = await it.getType('image/png'); const bm = await createImageBitmap(bl); return [bm.width, bm.height, bl.size]; }).catch(e => 'read failed: ' + e.message);
  console.log('note:', note, '| png:', JSON.stringify(png), '| images fetched:', hits, '| took', ms, 'ms');
  ok('copied a PNG of the picked messages', note === 'ok' && Array.isArray(png) && png[0] > 100 && png[1] > 50);
  ok('images and background images were fetched', hits >= 10);
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
