// v1.144.0 캐릭터 시트 ▮ 서랍: 제목줄 [◨ 붙임 | ▮ 서랍 | ❐ 떠 있기] (시트만) — 오른쪽 탭 위 끝 ~ 바닥, 오른쪽 탭 왼쪽 끝에 틈 없이 고정
// 제목줄로 안 옮겨짐 · 폭은 열 때마다 Roll20 기본 폭, 연 동안만 왼쪽 끝 ↔ (v1.144.1) · 단추줄은 시트 왼쪽 · 저널 서랍이 열리면 그 왼쪽 · 다시 열어도 서랍 · ❐ 로 풀기 · 핸드아웃은 그대로
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.addStyleTag({ content: '.ui-dialog .ui-dialog-title{width:auto}' });
  await p.evaluate(() => {
    localStorage.clear();
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a';
    const items = '<ol class="dd-list"><li class="dd-item journalitem" data-itemid="c1"><div class="dd-content"><span class="name">리버트</span></div></li></ol>';
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff">
        <ul class="tabmenu"><li><a href="#textchat">💬</a></li><li><a href="#journal">📒</a></li><li id="jukeboxtab"><a href="#jukebox">♪</a></li></ul>
        <div id="textchat"><div class="content"></div></div><div id="journal"><div id="journalfolderroot">${items}</div></div><div id="jukebox"></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const mk = (id, a) => ({ id, attributes: a, get: k => a[k] });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([mk('h1', { name: '마녀의 편지' })]), characters: coll([mk('c1', { name: '리버트' }), mk('c2', { name: '키어런' })]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    window.__open = (kind, id, title) => { const $c = $(kind === 'char' ? `<div class="dialog characterdialog" data-characterid="${id}"><div style="height:900px">시트</div></div>` : `<div class="dialog" data-handoutid="${id}"><div style="height:900px">핸드아웃</div></div>`);
      $c.dialog({ title, width: 420, height: 320, position: { my: 'left top', at: 'left+40 top+40', of: window }, close() { $c.dialog('destroy').remove(); } }); };
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const W = ms => p.waitForTimeout(ms || 150);
  const dlg = t => `.ui-dialog:has(.ui-dialog-title:text-is("${t}"))`;
  const g = t => p.$eval(dlg(t), d => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  const seg = t => p.$eval(dlg(t), d => [...d.querySelectorAll('.r20wm-dock button')].map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '✓' : '')).join(' '));
  const qfRight = () => p.$eval('#r20-qfbtn', e => Math.round(e.getBoundingClientRect().right));
  const titleDrag = async t => { const r = await p.$eval(dlg(t) + ' .ui-dialog-title', e => { const b = e.getBoundingClientRect(); return { x: b.left + 10, y: b.top + b.height / 2 }; }); await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x - 200, r.y + 100, { steps: 5 }); await p.mouse.up(); await W(); };

  await p.evaluate(() => __open('char', 'c1', '리버트')); await W(500);
  const S = await p.evaluate(() => Math.round(document.getElementById('rightsidebar').getBoundingClientRect().left)), H = await p.evaluate(() => innerHeight);
  const w0 = (await g('리버트'))[2] - (await g('리버트'))[0];
  ok('char seg has ▮', await seg('리버트'), '◨✓ ▮ ❐');
  ok('button row at the chat edge', await qfRight(), S);
  await p.click(dlg('리버트') + ' .r20wm-dock [data-v="drawer"]'); await W(300);
  ok('drawer: top · bottom · flush to the right tab (width kept)', await g('리버트'), [S - w0, 0, S, H]);
  ok('drawer pressed', await seg('리버트'), '◨ ▮✓ ❐');
  ok('button row moved left of the sheet', await qfRight(), S - w0);
  if (SHOT) await p.screenshot({ path: SHOT + '-drawer.png' });
  await titleDrag('리버트');
  ok('title drag does not move it', await g('리버트'), [S - w0, 0, S, H]);
  // 렉 방지: Roll20 창이 목표 크기에 못 맞아도(여기선 max-height) 화면이 바뀔 때마다 창 크기를 다시 쓰지 않는다
  await p.addStyleTag({ content: '.ui-dialog { max-height: 700px; }' });
  await p.evaluate(() => { window.__opt = 0; const f = $.fn.dialog; $.fn.dialog = function (...a) { if (a[0] === 'option' && typeof a[1] === 'object') window.__opt++; return f.apply(this, a); }; });
  for (let i = 0; i < 5; i++) { await p.evaluate(i => document.querySelector('#textchat .content').append(Object.assign(document.createElement('div'), { className: 'message', textContent: '말 ' + i })), i); await W(160); }
  ok('DOM changes → no repeated resizing', await p.evaluate(() => __opt), 0);
  await p.addStyleTag({ content: '.ui-dialog { max-height: none; }' });

  await p.hover(dlg('리버트') + ' .r20wm-grip'); await p.mouse.down(); await p.mouse.move(546, 300, { steps: 4 }); await p.mouse.up(); await W(200);
  ok('grip widens to the left', await g('리버트'), [546, 0, S, H]);
  ok('buttons follow · width not stored', [await qfRight(), await p.evaluate(() => JSON.parse(localStorage.getItem('r20_win_open')).w.drawer ?? null)], [546, null]);
  // 닫으면 단추줄 제자리 · 다시 열면 서랍으로 (기본 폭)
  await p.click(dlg('리버트') + ' .ui-dialog-titlebar-close'); await W(200);
  ok('closed → buttons back', await qfRight(), S);
  await p.evaluate(() => __open('char', 'c1', '리버트')); await W(500);
  ok('reopen → drawer again at the default width', [await g('리버트'), await qfRight()], [[S - w0, 0, S, H], S - w0]);
  // 저널 서랍이 열리면 그 왼쪽에 붙음
  await p.click('#rightsidebar a[href="#journal"]'); await W(300);
  const jl = await p.evaluate(() => Math.round(document.getElementById('journal').getBoundingClientRect().left));
  ok('journal drawer open → sheet left of it (same width)', [(await g('리버트'))[2], (await g('리버트'))[2] - (await g('리버트'))[0]], [jl, w0]);
  await p.click('#rightsidebar a[href="#journal"]'); await W(300);
  ok('journal drawer closed → back to the right tab', (await g('리버트'))[2], S);
  // 핸드아웃은 ▮ 없음
  await p.evaluate(() => __open('handout', 'h1', '마녀의 편지')); await W(500);
  ok('handout seg unchanged', await seg('마녀의 편지'), '◨✓ ❐');
  await p.click(dlg('마녀의 편지') + ' .ui-dialog-titlebar-close'); await W(200);
  // ❐ 떠 있기 → 다시 옮길 수 있음 · 단추줄 제자리
  await p.click(dlg('리버트') + ' .r20wm-dock [data-v="float"]'); await W(300);
  ok('float → buttons back · grip gone', [await qfRight(), await p.$$eval(dlg('리버트') + ' .r20wm-grip', x => x.length)], [S, 0]);
  const before = await g('리버트'); await titleDrag('리버트');
  ok('float → title drag moves', (await g('리버트'))[0] < before[0], true);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
