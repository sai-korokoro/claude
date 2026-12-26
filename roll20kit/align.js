// 글자 · 아이콘이 칸 한가운데에 있는지 재기 (2026-12-24): 가상 Roll20(view.js) 화면을 크게 찍어 실제로 칠해진 자리(잉크)의 가운데와 칸의 가운데를 견준다
//   node roll20kit/align.js <시트> [화면 배율=4] [--all] [--text=0.83]     → 벗어난 것이 있으면 1 로 끝난다. --all = 잰 것 모두 적기
// --text = 폰의 글자 크기 설정 흉내: 글자와 px 줄 높이만 그 배로 바뀌고 칸은 그대로다. 줄 높이로 자리를 잡은 글자가 여기서 드러난다 (2026-12-26 아니마 아니무스 제목)
// 배율은 브라우저를 그 배율의 화면으로 띄워서 잰다 — deviceScaleFactor 흉내는 글자가 놓이는 자리가 실제 화면과 다르다 (2026-12-26)
// 재는 것은 <시트>/roll20/test/align.json — 한 줄에 [무엇, 어느 칸 안, 표시, 숨길 것, 일부러 벗어나게 한 px]
//   어느 칸 = 가까운 조상 선택자 ('' 이면 자기 자신) · 숨길 것 = 잴 동안 감출 것 (같은 칸의 아이콘 등)
//   표시: t 글자 (칸마다 높이가 다른 글자를 '한글' · '38' 로 바꿔 세로로 잰다) · b 테두리까지 한 덩이 (단추 · 체크 칸 · 아이콘, 꼬리가 아래로 나온 것은 b+) · h 가로도 잰다 (원래 글자로)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const [n, sc] = process.argv.slice(2).filter(a => !a.startsWith('--')), ALL = process.argv.includes('--all'), TEXT = +(process.argv.find(a => a.startsWith('--text=')) || '=1').split('=')[1], SCALE = +(sc || 4), LIMIT = { v: SCALE >= 2 ? 0.5 : 0.9, h: 0.75 };   // 배율 1 은 글자가 온 픽셀에만 놓인다 · 가로는 글자마다 옆 여백이 달라 조금 넉넉히
const dir = path.join(__dirname, '..', n || '', 'roll20'), list = n && fs.existsSync(`${dir}/test/align.json`) && JSON.parse(fs.readFileSync(`${dir}/test/align.json`, 'utf8'));
if (!list) { console.error('쓰는 법: node roll20kit/align.js <시트> [화면 배율] [--all]  (<시트>/roll20/test/align.json 이 있어야 한다)'); process.exit(2); }
const out = path.join(__dirname, 'out', 'align'); fs.mkdirSync(out, { recursive: true });
execFileSync('node', [path.join(__dirname, 'view.js'), `${dir}/sheet`, `${out}/${n}.html`, `${dir}/test/samples.json`], { stdio: 'pipe' });
const ink = async ([png, rows, S, axis]) => {   // 시트 안에서 돈다: 줄마다 잉크 가운데 − 칸 가운데
  const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0);
  const pad = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e), f = k => parseFloat(c[k]) || 0; return [r.left + f('borderLeftWidth'), r.top + f('borderTopWidth'), r.right - f('borderRightWidth'), r.bottom - f('borderBottomWidth')]; };
  const o = [];
  for (const [i, sel, fsel, fl] of rows) for (const el of document.querySelectorAll(sel)) {
    if (!el.checkVisibility({ visibilityProperty: true }) || !el.getClientRects().length) continue;
    const f = fsel ? el.closest(fsel) : el; if (!f) continue; const F = pad(f); let C = pad(el);
    if (fl.includes('b')) { const r = el.getBoundingClientRect(), k = fl.includes('+') ? 6 : 0; C = [r.left, r.top, r.right, r.bottom + k]; }
    C = [Math.max(C[0], F[0]), Math.max(C[1], F[1]), Math.min(C[2], F[2]), Math.min(C[3], F[3])];
    const e = fl.includes('b') ? 0 : 1, x = Math.ceil(C[0] * S - .01) + e, y = Math.ceil(C[1] * S - .01) + e, w = Math.floor(C[2] * S + .01) - e - x, h = Math.floor(C[3] * S + .01) - e - y; if (w < 2 || h < 2) continue;   // 글자는 테두리에 번진 한 픽셀을 빼고
    const d = cx.getImageData(x, y, w, h).data, cnt = new Map(); for (let k = 0; k < d.length; k += 16) { const v = d[k] << 16 | d[k + 1] << 8 | d[k + 2]; cnt.set(v, (cnt.get(v) || 0) + 1); }
    const bg = [...cnt].sort((a, b) => b[1] - a[1])[0][0], B = fl.includes('b') ? null : [bg >> 16, bg >> 8 & 255, bg & 255]; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    const P = B || (() => { const q = cx.getImageData(Math.max(0, x - 2), y, 1, 1).data; return [q[0], q[1], q[2]]; })();   // 덩이는 바로 왼쪽 바깥 빛깔이 바탕
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) { const k = (r * w + c) * 4; if (Math.max(Math.abs(d[k] - P[0]), Math.abs(d[k + 1] - P[1]), Math.abs(d[k + 2] - P[2])) > 40) { if (c < x0) x0 = c; if (c > x1) x1 = c; if (r < y0) y0 = r; if (r > y1) y1 = r; } }
    if (x1 < 0) continue;
    const off = axis === 'v' ? (y + (y0 + y1 + 1) / 2) / S - (F[1] + F[3]) / 2 : (x + (x0 + x1 + 1) / 2) / S - (F[0] + F[2]) / 2;
    o.push([i, off, (axis === 'h' && el.textContent || el.title || el.getAttribute('name') || el.className || el.parentElement.className || '').trim().slice(0, 14)]);
  }
  return o; };
(async () => {
  const b = await chromium.launch({ args: ['--force-device-scale-factor=' + SCALE] }), ctx = await b.newContext({ viewport: null }); let bad = 0, seen = 0; const hit = new Set(), page = '<!doctype html>' + fs.readFileSync(`${out}/${n}.html`, 'utf8');
  const types = [...(fs.readFileSync(`${out}/${n}.html`, 'utf8').match(/<select[^>]*attr_sheet_type[\s\S]*?<\/select>/) || [''])[0].matchAll(/value=\\?"(\w+)\\?"/g)].map(m => m[1]), tabs = [...fs.readFileSync(`${out}/${n}.html`, 'utf8').matchAll(/<input type=\\?"radio\\?" name=\\?"attr_tab\\?" value=\\?"(\w+)\\?"/g)].map(m => m[1]), hides = list.map(l => l[3]).filter(Boolean).join(',');
  const one = async (type, axis) => { const p = await ctx.newPage(), lines = [], cdp = await ctx.newCDPSession(p), { windowId } = await cdp.send('Browser.getWindowForTarget'), size = (width, height) => cdp.send('Browser.setWindowBounds', { windowId, bounds: { width, height } }); await size(1000, 1200);
    await p.setContent(page, { waitUntil: 'networkidle' }); await p.addStyleTag({ content: '.frame-wrap{max-height:none!important;overflow:visible!important}#sheet{position:fixed!important;left:0;top:0;width:870px!important;border:0!important;z-index:99999}' });
    const fr = await (await p.$('#sheet')).contentFrame(); await p.waitForTimeout(600);
    if (type) await fr.evaluate(t => { const s = document.querySelector('select[name=attr_sheet_type]') || document.querySelector(`input[type=radio][name=attr_tab][value="${t}"]`); if (s.type === 'radio') s.checked = true; else s.value = t; s.dispatchEvent(new Event('change', { bubbles: true })); }, type);
    await p.waitForTimeout(400);
    if (axis === 'v') await fr.evaluate(() => { const w = document.createTreeWalker(document.querySelector('.charsheet'), NodeFilter.SHOW_TEXT), t = []; while (w.nextNode()) t.push(w.currentNode);
      t.forEach(x => { const s = x.nodeValue.trim(); if (s && !x.parentElement.closest('.mir')) x.nodeValue = /^[-\u2212+]?\d+$/.test(s) ? '38' : /^[가-힣]$/.test(s) ? '한' : '한글'; });   // 한 글자씩 벌려 쓴 이름은 한 글자로
      document.querySelectorAll('input[type=text],textarea').forEach(e => { e.value = '한글'; }); document.querySelectorAll('input[type=number]').forEach(e => { e.value = '38'; }); });
    if (TEXT !== 1) await fr.evaluate(k => { const l = [...document.querySelectorAll('.charsheet *')].map(e => { const c = getComputedStyle(e); return [e, parseFloat(c.fontSize) * k, parseFloat(c.lineHeight) * k]; }); l.forEach(([e, f, h]) => { e.style.setProperty('font-size', f + 'px', 'important'); if (h) e.style.setProperty('line-height', h + 'px', 'important'); }); }, TEXT);
    await fr.evaluate(() => document.fonts.ready);
    const h = await fr.evaluate(() => Math.ceil(document.querySelector('.charsheet').getBoundingClientRect().height) + 20); await p.evaluate(h => { document.querySelector('#sheet').style.height = h + 'px'; }, h); await size(870, h);
    for (const hide of ['', hides]) {
      const rows = list.map((l, i) => [i, ...l]).filter(l => !!l[4] === !!hide && (axis === 'v' ? /[tb]/.test(l[3]) : l[3].includes('h'))); if (!rows.length) continue;
      if (hide) await fr.addStyleTag({ content: `${hide}{visibility:hidden!important}` }); await p.waitForTimeout(150);
      const shot = await p.screenshot({ animations: 'disabled' }); if (process.env.SHOT) fs.writeFileSync(`${out}/${n}_${type}_${axis}.png`, shot);
      const res = await fr.evaluate(ink, [shot.toString('base64'), rows, SCALE, axis]);
      for (const l of rows) { const r = res.filter(x => x[0] === l[0]); if (!r.length) continue; hit.add(l[0]); seen += r.length;
        r.forEach(x => { x[1] -= l[5] || 0; }); const v = r.map(x => x[1]), worst = r.slice().sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))[0], over = r.filter(x => Math.abs(x[1]) > LIMIT[axis]).length; bad += over;
        if (over || ALL) lines.push(`${over ? 'X' : ' '} ${type.padEnd(3)}${axis === 'v' ? '세로' : '가로'} ${Math.min(...v).toFixed(2).padStart(6)} ~ ${Math.max(...v).toFixed(2).padStart(5)}  ${String(over).padStart(3)}/${String(r.length).padEnd(3)} ${l[1]}${l[2] ? ' < ' + l[2] : ''}${axis === 'h' ? '  (' + worst[2] + ')' : over ? '  (' + [...new Set(r.filter(x => Math.abs(x[1]) > LIMIT.v).map(x => x[2]))].join(', ') + ')' : ''}`); }
    }
    await p.close(); return lines; };
  const jobs = (types.length ? types : tabs.length ? tabs : [''])   // 종류를 고르는 칸이나 탭이 있으면 하나씩 다 본다
    .flatMap(t => [one(t, 'v'), one(t, 'h')]); for (const j of await Promise.all(jobs)) if (j.length) console.log(j.join('\n'));
  list.forEach((l, i) => { if (!hit.has(i)) { bad++; console.log('X 화면에 없음:', l[0]); } });
  console.log(`${n} 배율 ${SCALE}${TEXT !== 1 ? ' 글자 ' + TEXT : ''}: ${seen}곳 가운데 ${bad}곳이 벗어남 — 세로 ${LIMIT.v}px · 가로 ${LIMIT.h}px 넘게 (세로 + 는 아래로, 가로 + 는 오른쪽으로 치우침)`); await b.close(); process.exit(bad ? 1 : 0);
})();
