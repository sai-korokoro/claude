// v1.149.0 덱 'Available Cards' 창도 면 선택 격자 (sidePicker 를 같이 씀): 위 줄 장수 · 번호로 가기 · −/+ 크기 기억 · 그림 비율 칸 · 나눠 줘서 장수가 바뀌면 다시 셈(창은 안 움직임)
// 창 구조는 실제 Roll20 저장본(2026-12-21)의 .hand.deckpile > .handcontainer > .cardgroup > .cardinhand > a.lightly > img
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear();
    const c = document.createElement('canvas'); c.width = 320; c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#7a9'; g.fillRect(0, 0, 320, 160);
    const src = c.toDataURL();
    // Roll20 기본 모양 (vtt.css): 카드는 float · 그림 최대 80px
    document.head.insertAdjacentHTML('beforeend', '<style>.hand .handcontainer .cardinhand{float:left;margin-right:10px;margin-bottom:10px;position:relative}.hand .handcontainer .cardinhand img{max-width:80px;max-height:140px}.deckpile .steal{display:none}a.lightly{position:relative;display:inline-block}</style>');
    document.body.insertAdjacentHTML('beforeend', `<div id="cards" title="배경 모음 Available Cards"><div class="hand deckpile" data-deckid="d1"><div class="handcontainer open"><div class="cardgroup">
      ${Array.from({ length: 12 }, (_, i) => `<div class="cardinhand" data-cardid="c${i}"><a href="#" class="lightly" draggable="false"><img src="${src}"></a><div class="steal"><span>Drag to Deal</span></div></div>`).join('')}
      </div></div></div></div>`);
    $('#cards').dialog({ width: 420, height: 380, autoOpen: true });
    $('.cardinhand').draggable({ helper: 'clone', appendTo: 'body' });
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(700);
  const D = '.ui-dialog:has(.deckpile)';
  const st = () => p.$eval(D, d => ({ grid: getComputedStyle(d.querySelector('.cardgroup')).display, n: d.querySelector('.r20cs-num')?.textContent, info: d.querySelector('.r20cs-info')?.textContent,
    size: d.style.getPropertyValue('--cs-size'), ar: d.style.getPropertyValue('--cs-ar'), w: Math.round(d.querySelector('.cardinhand').getBoundingClientRect().width), h: Math.round(d.querySelector('.cardinhand').getBoundingClientRect().height),
    badge: getComputedStyle(d.querySelector('.cardinhand'), '::after').content, left: Math.round(d.getBoundingClientRect().left) }));
  const s1 = await st();
  ok('card dialog → grid · bar (장수) · picture ratio 2:1 tiles · number badge', [s1.grid, s1.n, s1.info, s1.size, s1.ar, Math.abs(s1.w - 2 * s1.h) <= 1, s1.badge], ['grid', '12장', '', '140px', '2.000', true, 'counter(side)']);
  // v1.152.0 장수 · 번호 · −/+ 는 창 머리줄(28px) 안 — 따로 위 줄을 두지 않음 · 안내는 툴팁
  ok('bar sits inside the 28px title bar · hint as tooltip', await p.$eval(D, d => { const tb = d.querySelector('.ui-dialog-titlebar'); return [!!tb.querySelector('.r20cs-bar'), Math.round(tb.getBoundingClientRect().height), tb.querySelector('.r20cs-bar').title]; }), [true, 28, '끌어서 맵에 놓기']);
  ok('pictures fill the tiles (Roll20 a.lightly is position:relative)', await p.$eval(`${D} .cardinhand`, c => { const a = c.getBoundingClientRect(), i = c.querySelector('img').getBoundingClientRect(); return [i.width > 0, Math.round(i.width) === Math.round(a.width), Math.round(i.height) === Math.round(a.height)]; }), [true, true, true]);
  // 창 높이 = 화면에 맞춰 640 (Roll20 은 칸만 315px) · 칸이 창 바닥까지
  const fillH = () => p.$eval(D, d => { const c = d.querySelector('.ui-dialog-content').getBoundingClientRect(), r = d.getBoundingClientRect(); return [Math.round(r.height / 10) * 10, Math.abs(c.bottom - r.bottom) < 6]; });
  ok('first open: dialog ~640 high · content reaches the bottom', await fillH(), [640, true]);
  const drag = async (sel, dx, dy) => { const h = await (await p.$(D + ' ' + sel)).boundingBox(), x = h.x + Math.min(20, h.width / 2), y = h.y + h.height / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx, y + dy, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(120); };
  await drag('.ui-resizable-s', 0, 40);
  ok('resized by hand → content follows (no blank below) · stays', await fillH(), [680, true]);
  // 카드 창은 세로 flex — 장수가 많아 칸이 길어도 머리줄(28px)이 눌려 줄지 않음 (실제 저장본 468장에서 1px 로 눌렸던 것)
  await p.evaluate(D => { const d = document.querySelector(D); d.style.height = '160px'; d.querySelector('.ui-dialog-content').style.height = '900px'; }, D);
  ok('short dialog with tall content → title bar stays 28px', await p.$eval(D + ' > .ui-dialog-titlebar', e => Math.round(e.getBoundingClientRect().height)), 28);
  await p.evaluate(D => { const d = document.querySelector(D); d.style.height = '700px'; d.querySelector('.ui-dialog-content').style.height = '315px'; }, D);
  ok('widened to 760px and centered', await p.$eval(D, d => { const r = d.getBoundingClientRect(); return [Math.round(r.width) === 760, Math.abs(r.left + r.width / 2 - innerWidth / 2) < 6]; }), [true, true]);
  await p.click(`${D} .r20cs-zoom [data-d="1"]`); await p.click(`${D} .r20cs-zoom [data-d="1"]`);
  const s2 = await st();
  ok('+ twice → bigger tiles · remembered apart from Choose Side', [s2.size, s2.w > s1.w, await p.evaluate(() => [localStorage.getItem('r20_cards_size'), localStorage.getItem('r20_cs_size')])], ['180px', true, ['180', null]]);
  await p.fill(`${D} .r20cs-bar input`, '7'); await p.waitForTimeout(80);
  ok('번호로 가기 7 → card 7 outlined', await p.$$eval(`${D} .cardinhand[data-selected="true"]`, x => x.map(c => c.dataset.cardid)), ['c6']);
  ok('Enter does not choose (no Choose button on this dialog) · no errors', [await p.$eval(`${D} .r20cs-bar input`, i => { i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return 1; }), errs.length], [1, 0]);
  // 카드를 나눠 줌 → Roll20 이 줄을 지움 → 장수 다시 · 창 자리는 그대로
  await drag('.ui-dialog-title', -190, 0);
  const left0 = (await st()).left;
  await p.evaluate(() => document.querySelector('.cardinhand[data-cardid="c0"]').remove());
  await p.waitForTimeout(400);
  const s3 = await st();
  ok('a card dealt → 11장 · one bar · dialog stays where the user dragged it', [s3.n, await p.$$eval(`${D} .r20cs-bar`, x => x.length), left0 < 60, s3.left === left0], ['11장', 1, true, true]);
  // 끄는 중인 카드(.ui-draggable-dragging)는 격자 규칙을 받지 않음 (Roll20 그대로)
  ok('dragging card keeps Roll20 position', await p.evaluate(() => { const c = document.querySelector('.cardinhand'); c.classList.add('ui-draggable-dragging'); const v = getComputedStyle(c).aspectRatio; c.classList.remove('ui-draggable-dragging'); return v; }), 'auto');
  if (SHOT) await p.screenshot({ path: SHOT + '/cardpick.png' });
  await p.click(`${D} .ui-dialog-titlebar-close`); await p.waitForTimeout(150);
  ok('✕ closes the dialog (Roll20 display:none not overridden)', await p.$eval('#cards', c => getComputedStyle(c.closest('.ui-dialog')).display), 'none');
  // v1.151.1 오른쪽 판 · 그 왼쪽 세로 줄(단추줄 · 덱 · 매크로 — Roll20 창보다 위 층)이 있으면 그 왼쪽 빈 자리 가운데 (전에는 화면 전체 가운데라 단추 밑에 깔림)
  const p2 = await b.newPage({ viewport: { width: 1000, height: 760 } });
  await p2.goto('http://127.0.0.1:8766/blank.html');
  await p2.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p2.addScriptTag({ url: '/sn/jquery.min.js' }); await p2.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p2.evaluate(() => {
    localStorage.clear();
    document.body.insertAdjacentHTML('beforeend', `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px"></div>
      <div id="showndecks"><div class="adeck" style="width:130px;height:90px"></div></div>
      <div id="cards" title="플롯 Available Cards"><div class="hand deckpile" data-deckid="d1"><div class="handcontainer open"><div class="cardgroup">${Array.from({ length: 6 }, (_, i) => `<div class="cardinhand"><a class="lightly"><img></a></div>`).join('')}</div></div></div></div>`);
  });
  await p2.addScriptTag({ content: us }); await p2.waitForTimeout(400);
  await p2.evaluate(() => $('#cards').dialog({ width: 420, height: 380 })); await p2.waitForTimeout(500);
  const col = await p2.evaluate(() => Math.min(...['r20-qfbtn', 'showndecks'].map(id => document.getElementById(id)).filter(e => e?.getClientRects().length).map(e => e.getBoundingClientRect().left)));
  const cr = await p2.$eval('.ui-dialog:has(.deckpile)', d => { const r = d.getBoundingClientRect(); return [r.left, r.right]; });
  ok('card dialog left of the button · deck column (not under it) · centered in the free area', [col < 700, cr[1] <= col, Math.abs((cr[0] + cr[1]) / 2 - col / 2) < 6], [true, true, true]);
  // v1.152.5 처음 열 때만이 아니라: 닫았다 다시 · 다시 그려 다시 · Roll20 이 나중에 다시 가운데로 · 단추줄이 왼쪽으로 옴(서랍) · 기억한 자리 · 창 기능 끔 — 모두 세로 줄 왼쪽에
  const under = async () => { await p2.waitForTimeout(300); return p2.evaluate(() => { const R = Math.min(...['r20-qfbtn', 'showndecks'].map(id => document.getElementById(id)).filter(e => e?.getClientRects().length).map(e => e.getBoundingClientRect().left)); return document.querySelector('.ui-dialog:has(.deckpile)').getBoundingClientRect().right > R; }); };
  const center = () => p2.evaluate(() => { $('#cards').dialog('option', 'position', { my: 'center', at: 'center', of: window }); });
  await p2.evaluate(() => $('#cards').dialog('close')); await p2.waitForTimeout(250); await p2.evaluate(() => $('#cards').dialog('open')); ok('closed and reopened: not under the column', await under(), false);
  await p2.evaluate(() => { const c = $('#cards').dialog('close').find('.cardgroup'); c.html(c.html()); }); await p2.waitForTimeout(250); await p2.evaluate(() => $('#cards').dialog('open')); ok('reopened with new cards: not under the column', await under(), false);
  await center(); ok('Roll20 re-centers it: moved back', await under(), false);
  await p2.waitForTimeout(2600); await center(); ok('Roll20 re-centers it later (3 s): moved back', await under(), false);
  await p2.evaluate(() => { document.getElementById('rightsidebar').style.width = '420px'; document.getElementById('sidebarcontrol').style.right = '420px'; document.body.append(document.createElement('p')); }); ok('column moves left while open: dialog follows', await under(), false);
  for (const [name, pre] of [['remembered spot under the column', { r20_win_rem: 'item', r20_win_mem: JSON.stringify({ 'dlg:플롯 Available Cards': { g: { l: 400, t: 40, w: 500, h: 400 } } }) }], ['window feature off', { r20_show_winmem: 'false' }]]) {
    await p2.reload(); await p2.addStyleTag({ url: '/sn/jquery-ui.min.css' }); await p2.addScriptTag({ url: '/sn/jquery.min.js' }); await p2.addScriptTag({ url: '/sn/jquery-ui.min.js' });
    await p2.evaluate(pre => { localStorage.clear(); Object.entries(pre).forEach(([k, v]) => localStorage.setItem(k, v));
      document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px"></div><div id="showndecks"><div class="adeck" style="width:130px;height:90px"></div></div>
        <div id="cards" title="플롯 Available Cards"><div class="hand deckpile"><div class="handcontainer open"><div class="cardgroup"><div class="cardinhand"><a class="lightly"><img></a></div></div></div></div></div>`; }, pre);
    await p2.addScriptTag({ content: us }); await p2.waitForTimeout(400); await p2.evaluate(() => $('#cards').dialog({ width: 420, height: 380 })); ok(name + ': not under the column', await under(), false);
  }
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
