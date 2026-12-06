// 2026-12-05 코드 정리(A~G): 같은 일을 하는 코드를 공용 하나로 — 동작은 그대로
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear(); window.__fit = false;
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"><div id="textchat"><div class="content"></div></div></div>'
      + '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div><div id="page-button"></div>'
      + '<div id="textchat-input"><div><select id="speakingas"><option>GM</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div>'
      + '<div id="vm_zoom_buttons"><div class="zoomButtonsInner"><button class="plus">+</button><button class="minus">−</button><button class="lvb"><span class="level">100%</span></button></div></div>';
    // 가짜 배율 메뉴: 숫자를 누르면 'Zoom to Fit'
    document.querySelector('.lvb').addEventListener('click', () => {
      if (document.getElementById('zmenu')) return;
      document.body.insertAdjacentHTML('beforeend', '<div id="zmenu"><input value="100"><ul><li class="zf">Zoom to Fit</li></ul></div>');
      document.querySelector('#zmenu .zf').addEventListener('click', () => { window.__fit = true; document.getElementById('zmenu').replaceWith(); });
    });
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], save() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    const pg = M({ id: 'pg1', name: '폐공장', width: 20, height: 15, zorder: '' }); pg.thegraphics = coll([]); pg.thepaths = coll([]); pg.thetexts = coll([]);
    window.Campaign = { get: k => k === 'playerpageid' ? 'pg1' : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([M({ id: 'c1', name: '키리시마' })]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  const src = us.split('\n');

  // ── A. 설정 저장은 aioPref 하나로: localStorage 를 직접 쓰는 곳은 aioPref 정의뿐
  const raw = src.map((l, i) => [i + 1, l]).filter(([, l]) => /localStorage\.(setItem|removeItem|getItem)\(/.test(l));
  console.log('raw localStorage lines:', raw.map(x => x[0]).join(','));
  ok('A: localStorage only inside aioPref', raw.length === 3 && raw.every(([, l]) => /^\s+(get|set|del): /.test(l)));
  ok('A: no module-local ls() helper', !/const ls = \(k, v\)/.test(us));
  // 저장 공간이 꽉 차도(사생활 보호 창 등) 설정을 바꾸다 멈추지 않는다
  await p.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; Storage.prototype.removeItem = function () { throw new DOMException('no', 'SecurityError'); }; });
  await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '>맵 장면'); await p.waitForTimeout(60); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#r20-mscn .leave')?.click()); await p.waitForTimeout(100);
  await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '키리'); await p.waitForTimeout(80); await p.keyboard.press('Escape');
  const before = errs.length;
  ok('A: full storage → no errors while changing settings', errs.length === 0);

  // ── E. CSS 덧쓰기 없음: 같은 선택자(중첩 풀어서) · 같은 조건에서 앞에 쓴 값을 뒤에서 다시 덮는 곳 0
  const over = await p.evaluate(() => {
    const split = sel => { const a = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { a.push(cur.trim()); cur = ''; } else cur += ch; } a.push(cur.trim()); return a; };
    const resolve = r => { let sels = split(r.selectorText); let q = r.parentRule; while (q) { if (q instanceof CSSStyleRule) { const ps = split(q.selectorText); sels = sels.flatMap(s => ps.map(pp => s.includes('&') ? s.replaceAll('&', pp) : pp + ' ' + s)); } q = q.parentRule; } return sels; };
    const ctxOf = r => { const c = []; let q = r.parentRule; while (q) { if (!(q instanceof CSSStyleRule)) c.push(q.conditionText || ''); q = q.parentRule; } return c.join('/'); };
    const seen = new Map(), out = [];
    const walk = rules => { for (const r of rules) { if (r instanceof CSSStyleRule) { const c = ctxOf(r); resolve(r).forEach(s => { for (let i = 0; i < r.style.length; i++) { const k = r.style[i], pr = r.style.getPropertyPriority(k), key = c + '|' + s.replace(/\s+/g, ' ') + '|' + k, prev = seen.get(key);
      if (prev && !(prev === 'important' && !pr)) out.push(key); if (!prev || !(prev === 'important' && !pr)) seen.set(key, pr); } }); } if (r.cssRules) walk(r.cssRules); } };
    walk(document.getElementById('r20-addon-style').sheet.cssRules); return out;
  });
  console.log('overridden:', JSON.stringify(over));
  ok('E: no CSS declaration overridden by a later same-selector rule', over.length === 0);

  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
