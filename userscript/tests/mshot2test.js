// v1.121 맵 촬영 · 화면 그대로: 'Zoom to Fit' 을 누른 뒤 판(WebGL, preserveDrawingBuffer 없음)을 그린 프레임 안에서 읽고 바깥 빈 곳을 잘라 클립보드에
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 700 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8766/blank.html');
  const setup = async withZoom => p.evaluate(withZoom => {
    localStorage.clear();
    document.body.innerHTML = '<canvas id="babylonCanvas" width="800" height="500" style="position:fixed;left:0;top:0;width:800px;height:500px"></canvas>'
      + '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div>'
      + (withZoom ? '<div id="vm_zoom_buttons" style="position:fixed;left:820px;top:40px"><div class="zoomButtonsInner"><button class="plus">+</button><button class="minus">−</button><button class="lvb"><span class="level">100%</span></button></div></div>' : '');
    // 가짜 Roll20 판: 매 프레임 바탕을 지우고 맵 네모(+ 안쪽 토큰)를 그린다. Zoom to Fit 이면 맵이 작아진다
    window.__fit = false;
    const gl = document.getElementById('babylonCanvas').getContext('webgl', { preserveDrawingBuffer: false });
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uc = gl.getUniformLocation(pr, 'c');
    const rect = (x0, y0, x1, y1, col) => { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1]), gl.STATIC_DRAW); gl.uniform4fv(uc, col); gl.drawArrays(gl.TRIANGLES, 0, 6); };
    const frame = () => {
      gl.clearColor(0.2, 0.2, 0.25, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      const k = window.__fit ? 0.25 : 0.5;
      rect(-k, -k, k, k, [0.85, 0.8, 0.7, 1]);
      rect(-k / 4, -k / 4, k / 4, k / 4, [0.2, 0.7, 0.3, 1]);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    // 가짜 배율 메뉴: 숫자를 누르면 입력칸 + 'Zoom to Fit' 이 뜬다
    if (withZoom) document.querySelector('.lvb').addEventListener('click', () => {
      if (document.getElementById('zmenu')) return;
      document.body.insertAdjacentHTML('beforeend', '<div id="zmenu" style="position:fixed;left:820px;top:80px;background:#fff"><input value="100"><ul><li class="zf">Zoom to Fit</li></ul></div>');
      document.querySelector('#zmenu .zf').addEventListener('click', () => { window.__fit = true; document.getElementById('zmenu').remove(); });
    });
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], save() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, forEach: f => arr.forEach(f) });
    const pg = M({ id: 'pg1', name: '폐공장', width: 10, height: 6, zorder: '' }); pg.thegraphics = coll([]); pg.thepaths = coll([]); pg.thetexts = coll([]);
    window.Campaign = { get: k => k === 'playerpageid' ? 'pg1' : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
    window.__png = null;
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: async items => {
      const blob = await items[0].getType('image/png');
      window.__png = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    } } });
  }, withZoom);
  const info = () => p.evaluate(async () => {
    const im = new Image(); im.src = window.__png; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const at = (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3).join(',');
    return { w: im.width, h: im.height, corner: at(1, 1), mid: at(im.width >> 1, im.height >> 1) };
  });
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  const near = (a, b) => Math.abs(a - b) <= 2;
  const shoot = async () => {
    await p.click('#r20-mapshot .main'); await p.waitForTimeout(200);
    await p.click('#r20-mapshot .scr');
    await p.waitForFunction(() => window.__png, null, { timeout: 15000 });
    await p.waitForTimeout(200);
  };

  // ① 배율 묶음이 없는 화면: 지금 보이는 판만 찍고 주의 표시
  await setup(false);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  console.log('buttons:', await p.$$eval('#r20-maptray button', bs => bs.map(x => x.className).join(' ')));
  console.log('tip:', await p.$eval('#r20-mapshot .scr', x => x.title));
  await shoot();
  let r = await info();
  console.log('no zoom:', JSON.stringify(r), await p.$eval('#r20-mapshot .scr', x => x.dataset.state + ' · ' + x.title));
  ok('trimmed to map (400x250)', near(r.w, 400) && near(r.h, 250));
  const close = (a, b) => a.split(',').every((v, i) => Math.abs(v - b[i]) <= 2);
  ok('map colour at corner', close(r.corner, [217, 204, 179]));
  ok('token in the middle', close(r.mid, [51, 179, 77]));
  ok('warn: no fit', await p.$eval('#r20-mapshot .scr', x => x.dataset.state === 'warn'));
  ok('requestAnimationFrame restored', await p.evaluate(() => !String(window.requestAnimationFrame).includes('drew')));
  ok('draw calls restored', await p.evaluate(() => !String(WebGLRenderingContext.prototype.drawArrays).includes('drew')));

  // ② 배율 묶음이 있으면 Zoom to Fit 을 누르고 그 화면을 찍는다
  await p.reload(); await setup(true);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await shoot();
  r = await info();
  console.log('fit:', JSON.stringify(r), await p.$eval('#r20-mapshot .scr', x => x.dataset.state + ' · ' + x.title));
  ok('zoom to fit pressed', await p.evaluate(() => window.__fit === true));
  ok('fit image trimmed (200x125)', near(r.w, 200) && near(r.h, 125));
  ok('ok state', await p.$eval('#r20-mapshot .scr', x => x.dataset.state === 'ok'));
  ok('menu closed', await p.evaluate(() => !document.getElementById('zmenu')));

  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
