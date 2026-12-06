// v1.120 맵 촬영 토큰 정보: 이름표 · 바 1~3 · 바 숫자 · 상태 마커 (플레이어 화면 기준), 바 위치 · 축소 모양, 맵 레이어는 정보 없음
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SVG = c => `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="${c}"/></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  // 그림 서버: 토큰 · 맵은 색 네모, 마커는 노란 네모 (CORS 허용)
  await p.route(/files\.d20\.io/, r => { const u = r.request().url(); const c = /MK/.test(u) ? '#ffd400' : /BG/.test(u) ? '#d9cfb8' : /E1/.test(u) ? '#555555' : '#66aa44';
    r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'Access-Control-Allow-Origin': '*' }, body: SVG(c) }); });
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div>'
      + '<div id="textchat-input"><div><select id="speakingas"><option>GM</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div>';
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], save() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, forEach: f => arr.forEach(f) });
    const L = k => `https://files.d20.io/images/${k}/abc/thumb.png?1`;
    const G = a => M({ layer: 'objects', width: 70, height: 70, rotation: 0, ...a });
    const gs = [
      G({ id: 'bg', name: '배경', layer: 'map', imgsrc: L('BG'), width: 700, height: 420, left: 350, top: 210, showname: true, showplayers_name: true }),
      // PC: 이름표 · 바 1 숫자 보임 · 바 2 숫자 숨김 · 바 3 플레이어에게 숨김 · 빨강 마커 + 그림 마커 2
      G({ id: 't1', name: '키리시마', imgsrc: L('P1'), left: 140, top: 210, showname: true, showplayers_name: true,
        bar1_value: '18', bar1_max: '26', showplayers_bar1: true, bar1_num_permission: 'everyone',
        bar2_value: '3', bar2_max: '5', showplayers_bar2: true, bar2_num_permission: 'editors',
        bar3_value: '9', bar3_max: '9', showplayers_bar3: false, statusmarkers: 'red,poison::77@2' }),
      // 이름표를 플레이어에게 숨김 · 바 아래 · 축소 모양 · 최대값 없는 바는 안 그림 · 죽음 표시
      G({ id: 't2', name: '숨긴 이름', imgsrc: L('P2'), left: 350, top: 150, showname: true, showplayers_name: false,
        bar1_value: '5', bar1_max: '10', showplayers_bar1: true, bar1_num_permission: 'everyone', bar2_value: '4', bar2_max: '', showplayers_bar2: true,
        bar_location: 'below', compact_bar: 'compact', statusmarkers: 'dead' }),
      // 이름표 켜짐 · 바가 토큰 위쪽 안 · 돌아간 토큰(정보는 똑바로)
      G({ id: 'e1', name: '핏빛 사냥꾼', imgsrc: L('E1'), left: 560, top: 260, width: 140, height: 140, rotation: 30, showname: true, showplayers_name: true,
        bar1_value: '0', bar1_max: '9', showplayers_bar1: true, bar1_num_permission: 'everyone', bar_location: 'overlap_top' })
    ];
    const pg = M({ id: 'pg1', name: '폐공장', width: 10, height: 6, zorder: gs.map(g => g.id).join(','), background_color: '#ffffff' });
    pg.thegraphics = coll(gs); pg.thepaths = coll([]); pg.thetexts = coll([]);
    // 바 색: 캠페인 설정 (실제 Roll20 값 모양 — rgba · #hex). bar3 는 없음 → 기본색
    const BARC = { bar1_color: 'rgba(179, 40, 40, 1)', bar2_color: '#F2DBDB' };
    window.Campaign = { get: k => k === 'playerpageid' ? 'pg1' : k === 'token_markers' ? JSON.stringify([{ id: 77, name: 'poison', tag: 'poison::77', url: L('MK') }]) : BARC[k] ?? '[]',
      save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
    // 클립보드 대신 그림을 받아 둔다
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: async items => {
      const blob = await items[0].getType('image/png');
      window.__png = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob); });
    } } });
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  console.log('tip:', await p.$eval('#r20-mapshot .shot', b => b.title));
  await p.click('#r20-mapshot .main'); await p.waitForTimeout(200);
  await p.click('#r20-mapshot .shot');
  // v1.123 미리보기 창 (시트 촬영과 같은 창): 제목 · 단추 글을 보고 [전체 복사]
  await p.waitForSelector('#r20ss .r20ss-all', { timeout: 15000 });
  const dlg = await p.$eval('#r20ss', d => [d.querySelector('#r20ss-t').textContent, d.querySelector('.r20ss-all').textContent, d.querySelector('.r20ss-part').textContent, d.querySelector('.r20ss-info').textContent].join(' | '));
  console.log('preview:', dlg);
  ok('preview dialog for the map', dlg.startsWith('맵 촬영 · 폐공장 | 전체 복사 | 고른 부분 복사 | 그림 위를 드래그해서 복사할 부분'));
  ok('nothing copied before a button', await p.evaluate(() => window.__png === null || window.__png === undefined));
  // v1.126 미리보기도 공용 모달 틀 (<dialog> showModal): 그림 설명 · 키가 Roll20 으로 안 샘
  ok('preview is a modal <dialog>, image alt set', await p.evaluate(() => { const d = document.querySelector('dialog#r20ss'); return !!d && d.matches(':modal') && d.querySelector('img').alt === '맵 미리보기'; }));
  await p.evaluate(() => { window.__keys = 0; document.addEventListener('keydown', () => window.__keys++); });
  await p.keyboard.press('KeyA');
  ok('keys in the preview do not reach Roll20', await p.evaluate(() => window.__keys === 0));
  await p.click('#r20ss .r20ss-all');
  await p.waitForFunction(() => window.__png, null, { timeout: 15000 });
  await p.waitForTimeout(300);
  ok('preview closed after copy', !(await p.$('#r20ss')));
  console.log('state:', await p.$eval('#r20-mapshot .shot', b => b.dataset.state + ' · ' + b.title));
  // 그림을 받아 픽셀을 본다 (700×420, 맵 좌표 그대로)
  const px = await p.evaluate(async () => {
    const im = new Image(); im.src = window.__png; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const at = (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3).join(',');
    document.body.insertAdjacentHTML('beforeend', `<img id="shot" src="${window.__png}" style="position:fixed;left:0;top:0;z-index:99999;border:1px solid #000">`);
    return { size: im.width + 'x' + im.height,
      // t1 (140,210, 70 칸): 바는 위에 2줄(1 · 2) → 바 1(초록) y 154~162, 바 2 y 164~172
      bar1: at(110, 158), bar2Fill: at(108, 168), bar2Empty: at(170, 168), bar3Hidden: at(110, 147),
      // t1 이름표: 토큰 아래 y 248~268 흰 띠
      plate1: at(118, 249),
      // t1 마커: 오른쪽 위부터 — 빨강(첫 칸), 그림 마커(둘째 칸, 노랑)
      mkRed: at(164, 185), mkImg: at(144, 180),
      // t2 (350,150): 이름 숨김 → 아래 흰 띠 없음, 바 아래(축소 5px) y 188~193, 죽음 X 는 토큰 위 빨강
      plate2: at(330, 200), bar2below: at(320, 190), deadX: at(320, 120),
      // e1 (560,260 · 140): 바가 토큰 위쪽 안(overlap_top) y 192~200, 값 0 → 어두운 바탕만 / 이름표 아래 y 333~353
      eBar: at(600, 196), ePlate: at(560, 334),
      // 맵 레이어 배경에는 정보 없음
      bgPlain: at(350, 400) };
  });
  console.log(JSON.stringify(px));
  const g = s => s.split(',').map(Number), green = s => { const [r, gg, bb] = g(s); return gg > 150 && r < 160 && bb < 100; }, blue = s => { const [r, gg, bb] = g(s); return bb > 150 && r < 120; };
  const white = s => g(s).every(v => v > 225), redish = s => { const [r, gg, bb] = g(s); return r > 150 && gg < 80 && bb < 80; };
  ok('image size = page 700x420', px.size === '700x420');
  const pink = s => { const [r, gg, bb] = g(s); return r > 230 && gg > 200 && bb > 200 && r > gg; };
  ok('bar 1 in campaign colour (dark red) on top', redish(px.bar1) && g(px.bar1)[0] < 200);
  ok('bar 2 in campaign colour (#F2DBDB) filled part', pink(px.bar2Fill));
  ok('bar 2 empty part dark', !pink(px.bar2Empty) && g(px.bar2Empty)[0] < 160);
  ok('bar 3 hidden from players', !green(px.bar3Hidden) && !blue(px.bar3Hidden) && !redish(px.bar3Hidden));
  ok('name plate under PC', white(px.plate1));
  ok('red marker', redish(px.mkRed));
  ok('image marker (yellow)', g(px.mkImg)[0] > 200 && g(px.mkImg)[1] > 180 && g(px.mkImg)[2] < 80);
  ok('hidden name → no plate', !white(px.plate2));
  ok('compact bar below token', redish(px.bar2below));
  ok('dead → red X', redish(px.deadX));
  ok('overlap top bar, value 0 → only dark back', g(px.eBar)[0] < 160 && !green(px.eBar));
  ok('rotated token name plate upright', white(px.ePlate));
  ok('map layer has no info', !white(px.bgPlain));
  await p.screenshot({ path: __dirname + '/out/mshot.png', clip: { x: 0, y: 0, width: 704, height: 424 } });
  // v1.122 설정: '맵 촬영에 넣기' 줄의 토큰 이름 · 토큰 바 체크를 끄면 이름표 · 바(숫자 포함)가 빠지고 상태 마커는 그대로
  await p.evaluate(() => { const s = document.getElementById('shot'); if (s) s.style.display = 'none'; window.__png = null; const r = document.querySelector('#r20be'); if (!r || !r.classList.contains('r20be-setmode')) (document.querySelector('#r20be.r20be-show') || document.querySelector('#r20-bebtn').click(), document.querySelector('#r20be .r20be-segS').click()); });
  await p.waitForTimeout(300);
  const row = await p.$('#custom-settings-popup .r20ms-opt');
  ok('settings row shown', !!row);
  console.log('row:', row ? await row.evaluate(r => r.textContent.replace(/\s+/g, ' ').trim() + ' | ' + [...r.querySelectorAll('input')].map(i => i.checked).join(',')) : '-');
  if (row) { for (const i of await row.$$('input')) await i.click(); }
  console.log('saved:', await p.evaluate(() => [localStorage.getItem('r20_mapshot_name'), localStorage.getItem('r20_mapshot_bar')].join(',')));
  await p.evaluate(() => { document.querySelector('#r20be')?.classList.toggle('r20be-show', false); });
  await p.evaluate(() => document.querySelector('#r20-mapshot .shot').click());
  await p.waitForSelector('#r20ss .r20ss-all', { timeout: 15000 });
  await p.click('#r20ss .r20ss-all');
  await p.waitForFunction(() => window.__png, null, { timeout: 15000 });
  const px2 = await p.evaluate(async () => {
    const im = new Image(); im.src = window.__png; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const at = (a, b) => [...x.getImageData(a, b, 1, 1).data].slice(0, 3).join(',');
    return { bar1: at(110, 158), plate1: at(118, 249), mkRed: at(164, 185), ePlate: at(560, 334) };
  });
  console.log('off:', JSON.stringify(px2));
  ok('names off → no plate', !white(px2.plate1) && !white(px2.ePlate));
  ok('bars off → no bar', !redish(px2.bar1));
  ok('markers still drawn', redish(px2.mkRed));
  // 고른 부분 복사: 미리보기 위를 드래그 (그림 왼쪽 위 → 가로 반 · 세로 반) → 맵의 그만큼만
  await p.evaluate(() => { window.__png = null; document.querySelector('#r20-mapshot .shot').click(); });
  await p.waitForSelector('#r20ss .r20ss-pic img', { timeout: 15000 }); await p.waitForTimeout(300);
  const box = await p.$eval('#r20ss .r20ss-pic img', i => { const r = i.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await p.mouse.move(box.x + 2, box.y + 2); await p.mouse.down();
  await p.mouse.move(box.x + box.w / 2, box.y + box.h / 2, { steps: 6 }); await p.mouse.up();
  console.log('picked:', await p.$eval('#r20ss .r20ss-info', e => e.textContent));
  await p.click('#r20ss .r20ss-part');
  await p.waitForFunction(() => window.__png, null, { timeout: 15000 });
  const part = await p.evaluate(async () => { const im = new Image(); im.src = window.__png; await im.decode(); return [im.width, im.height]; });
  console.log('part size:', part.join('x'));
  ok('part ≈ quarter of 700x420', Math.abs(part[0] - 348) <= 8 && Math.abs(part[1] - 208) <= 8);
  ok('state ok after part', await p.$eval('#r20-mapshot .shot', b => b.dataset.state === 'ok' && b.title.startsWith('고른 부분을')));
  // 닫기: Esc · 배경 누르기 (아무것도 복사 안 함)
  for (const how of ['esc', 'backdrop']) {
    await p.evaluate(() => { window.__png = null; document.querySelector('#r20-mapshot .shot').click(); });
    await p.waitForSelector('#r20ss .r20ss-all', { timeout: 15000 }); await p.waitForTimeout(200);
    if (how === 'esc') await p.keyboard.press('Escape'); else await p.mouse.click(5, 5);
    await p.waitForTimeout(200);
    ok(`preview closes with ${how}, nothing copied`, !(await p.$('#r20ss')) && !(await p.evaluate(() => window.__png)));
  }
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
