// 표 핸드아웃(쥬나 아틀리에) 열기 + ㊙ 비밀 표시 — v1.140: 파트 편집은 없앰 → 서식으로 열리고, HTML [줄 정리] 해도 화면 글이 같음
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SVG = "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='20'%3E%3Cline x1='0' y1='10' x2='200' y2='10' stroke='%2377717f' stroke-width='2'/%3E%3C/svg%3E";
const ATELIER = `<table style="width:100%;max-width:470px;margin:0 auto;border-collapse:collapse;background:#f8f8fb"><tbody>
<tr data-handout-part="header"><td style="text-align:center;padding:8px 0"><img alt="헤더" src="${SVG}"></td></tr>
<tr><td data-handout-part="title" style="text-align:center;font:800 30px Poppins,sans-serif;color:#3b3a46">Handout</td></tr>
<tr><td data-handout-part="subtitle" style="text-align:center;font-size:18px;color:#3b3a46">테스트</td></tr>
<tr><td data-handout-part="subtitle" style="text-align:center;font-size:15px;color:#9a96a5">테스트2</td></tr>
<tr><td data-handout-part="body" style="padding:12px 18px;text-align:center;font-size:14px;line-height:1.8;color:#333">테스트요<br><b>굵은 말</b></td></tr>
<tr data-handout-part="footer"><td style="text-align:center"><img alt="푸터" src="${SVG}"></td></tr></tbody></table><div style="text-align:center;font-size:10px;color:#888">'쥬나 아틀리에'로 편집한 핸드아웃입니다.</div>`;
const PLAIN = `<table border="1"><tr><th>이름</th><th>역할</th></tr><tr><td>미오</td><td><table><tr><td>마녀</td><td>조력자</td></tr></table></td></tr><tr><td><img src="${SVG}"></td><td>그림 옆</td></tr></table>`;
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://127.0.0.1:8766' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:8766/blank.html'); await p.evaluate(() => { localStorage.clear(); localStorage.setItem('r20be_checks', '1'); });      // v1.135: 체크 칸은 설정으로 보이기
  for (const f of ['jquery.min.js', 'bootstrap.min.js', 'summernote.min.js']) await p.addScriptTag({ url: '/sn/' + f });
  for (const f of ['bootstrap.min.css', 'summernote.css']) await p.addStyleTag({ url: '/sn/' + f });
  await p.evaluate(([A, P]) => {
    document.body.insertAdjacentHTML('beforeend', '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>');
    window.__blobs = {};
    const M = (id, a, notes) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save: function (o) { if (o) Object.assign(a, o); }, _getLatestBlob: (n, cb) => setTimeout(() => cb(n === 'notes' ? notes : ''), 10), updateBlobs: o => { window.__blobs[id] = o; } });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, create: o => { const m = M('new' + arr.length, o, ''); arr.push(m); return m; }, forEach: f => arr.forEach(f) });
    const H = [M('h1', { name: 'HO1 · 에브리흐', inplayerjournals: '', archived: false }, A), M('h2', { name: 'HO2 · 표 (㊙️비밀)', inplayerjournals: '', archived: false }, P),
      M('h3', { name: 'HO3 · 그냥 글', inplayerjournals: '', archived: false }, '<p>그냥 글</p>')];
    const jf = JSON.stringify([{ n: 'PC 핸드아웃', i: ['h1', 'h2', 'h3'], id: 'f1' }]);
    window.Campaign = { get: k => k === 'journalfolder' ? jf : k === 'jukeboxfolder' ? '[]' : null, save() {}, on() {}, handouts: coll(H), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.is_gm = true;
  }, [ATELIER, PLAIN]);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); }); await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', b => b.click()); await p.waitForSelector('#r20be.r20be-show');
  const st = () => p.evaluate(() => ({ badge: document.querySelector('#r20be .r20be-badge').hidden ? 0 : document.querySelector('#r20be .r20be-badge').textContent,
    mode: [...document.querySelectorAll('#r20be .r20be-mode button')].map(x => (x.getAttribute('aria-checked') === 'true' ? '[' : '') + x.textContent).join(' ') }));
  await p.dblclick('#r20be .r20be-row:has-text("PC 핸드아웃") .r20be-nm'); await p.waitForTimeout(150);      // v1.135: 폴더에 들어가서 · 두 번 눌러 편집
  await p.dblclick('#r20be .r20be-row:has-text("에브리흐") .r20be-nm'); await p.waitForSelector('#r20be .note-editable');
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  ok('table handout opens in rich editor', (await st()).mode, '[서식 HTML');
  ok('no part editor', await p.$$eval('#r20be :is(.r20be-stage, .r20be-plist)', x => x.length), 0);
  await p.click('#r20be .r20be-mode button:has-text("HTML")'); await p.waitForTimeout(200);
  const before = await p.$eval('#r20be .r20be-hxta', t => t.value);
  ok('html mode keeps parts', before.includes('data-handout-part="title"'), true);
  await p.click('#r20be .r20be-hxbar button:has-text("줄 정리")'); await p.waitForTimeout(200);
  const after = await p.$eval('#r20be .r20be-hxta', t => t.value);
  ok('tidy: table rows on their own lines', after.split('\n').filter(l => /^\s*<tr/.test(l)).length, 6);
  ok('tidy: same text on screen', await p.evaluate(([a, c]) => { const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-9999px;width:500px'; document.body.append(box);
    const txt = h => { box.innerHTML = h; return box.innerText; }; const r = txt(a) === txt(c); box.remove(); return r; }, [before, after]), true);
  await p.screenshot({ path: __dirname + '/part-h1.png' });
  // ㊙ 비밀 켜기 · 저장
  await p.click('#r20be .r20be-secret'); await p.waitForTimeout(150);
  ok('secret on', [await p.$eval('#r20be .r20be-row.sel .r20be-nm span', e => e.textContent), await p.$eval('#r20be .r20be-secret', e => e.getAttribute('aria-pressed'))], ['HO1 · 에브리흐 ㊙️', 'true']);
  await p.keyboard.press('Control+s'); await p.waitForTimeout(1000);
  const html = await p.evaluate(() => unescape(window.__blobs.h1?.notes || ''));
  ok('saved: tidied html, parts and credit kept', [html === after, html.includes('data-handout-part="body"'), html.includes('쥬나 아틀리에')], [true, true, true]);
  // 표만 있는 핸드아웃도 그냥 열림 · 비밀 이름 알아봄
  await p.dblclick('#r20be .r20be-row:has-text("HO2") .r20be-nm'); await p.waitForTimeout(300);
  ok('h2 secret recognized', await p.$eval('#r20be .r20be-secret', e => e.getAttribute('aria-pressed')), 'true');
  await p.click('#r20be .r20be-secret'); await p.waitForTimeout(150);
  ok('h2 secret off', await p.$eval('#r20be .r20be-row.sel .r20be-nm span', e => e.textContent), 'HO2 · 표');
  // 여러 개 → 비밀 넣기
  for (const x of ['HO1', 'HO2', 'HO3']) await p.click(`#r20be .r20be-row:has-text("${x}") .r20be-cb`);
  await p.click('#r20be .r20be-pane button:has-text("고른 것에 넣기")'); await p.waitForTimeout(150);
  console.log('bulk on:', (await p.$$eval('#r20be .r20be-row .r20be-nm span', xs => xs.map(x => x.textContent))).join(' | '));
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
