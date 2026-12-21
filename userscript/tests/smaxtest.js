// v1.147.0 캐릭터 시트 ↕ 세로 최대 고정: 제목줄 [◨ 붙임 | ❐ 떠 있기] ↕ — 켜면(r20_win_max) 열린 시트 · 앞으로 여는 시트 모두 화면 위 끝 ~ 아래 끝(폭 · 가로 자리 그대로),
// 끄면 Roll20 기본 크기 · ◨ 는 자리만 · 옮기면 그 창만 풀림 · 브라우저 높이를 따라감 · 시트엔 ↺ 없음 · 핸드아웃은 그대로
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  const boot = async (p, prefs = {}) => {
    await p.goto('http://127.0.0.1:8766/blank.html');
    await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
    await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
    await p.addStyleTag({ content: '.ui-dialog .ui-dialog-title{width:auto}' });
    await p.evaluate(prefs => {
      localStorage.clear(); Object.entries(prefs).forEach(([k, v]) => localStorage.setItem(k, v));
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
    }, prefs);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  };
  await boot(p);
  const W = ms => p.waitForTimeout(ms || 150);
  const dlg = t => `.ui-dialog:has(.ui-dialog-title:text-is("${t}"))`;
  const g = t => p.$eval(dlg(t), d => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
  const seg = t => p.$eval(dlg(t), d => [...d.querySelectorAll('.r20wm-dock button')].map(x => x.textContent + (x.getAttribute('aria-pressed') === 'true' ? '✓' : '')).join(' '));
  const qfRight = () => p.$eval('#r20-qfbtn', e => Math.round(e.getBoundingClientRect().right));
  const titleDrag = async t => { const r = await p.$eval(dlg(t) + ' .ui-dialog-title', e => { const b = e.getBoundingClientRect(); return { x: b.left + 10, y: b.top + b.height / 2 }; }); await p.mouse.move(r.x, r.y); await p.mouse.down(); await p.mouse.move(r.x - 200, r.y + 100, { steps: 5 }); await p.mouse.up(); await W(); };

  await p.evaluate(() => __open('char', 'c1', '리버트')); await W(500);
  const H = await p.evaluate(() => innerHeight);
  const g0 = await g('리버트'), w0 = g0[2] - g0[0];
  const mx = t => p.$eval(dlg(t), d => d.querySelector('.r20wm-max')?.getAttribute('aria-pressed') ?? 'none');
  const pref = () => p.evaluate(() => localStorage.getItem('r20_win_max'));
  // 단추줄 왼쪽 끝 — 위 끝까지 올라간 시트는 단추줄과 겹치지 않게 그 왼쪽 (2px 틈)
  const col = await p.evaluate(() => Math.round(Math.min(...[...document.querySelectorAll('#r20-mapshot, #r20-bebtn, #r20-snbtn, #r20-mscnbtn, #r20-qfbtn')].filter(e => !e.hidden && e.getClientRects().length).map(e => e.getBoundingClientRect().left))));
  const M = h => [col - 2 - w0, 0, col - 2, h];
  ok('char: seg · ↕ off · no ↺ · ◨ opens at the Roll20 size (not down to the bottom)', [await seg('리버트'), await mx('리버트'), !!(await p.$(dlg('리버트') + ' .r20wm-rs')), g0[3] - g0[1]], ['◨✓', 'false', false, 320]);
  ok('settings row gone (↕ is the only switch)', us.includes('캐릭터 시트 여는 크기'), false);
  await p.click(dlg('리버트') + ' .r20wm-max'); await W(300);
  ok('↕ on → top to bottom, same width, left of the button row · saved', [await g('리버트'), await mx('리버트'), await pref()], [M(H), 'true', '1']);
  if (SHOT) await p.screenshot({ path: SHOT + '-max.png' });
  // 렉 방지: Roll20 창이 목표 크기에 못 맞아도(여기선 max-height) 화면이 바뀔 때마다 창 크기를 다시 쓰지 않는다
  await p.addStyleTag({ content: '.ui-dialog { max-height: 700px; }' });
  await p.evaluate(() => { window.__opt = 0; const f = $.fn.dialog; $.fn.dialog = function (...a) { if (a[0] === 'option' && typeof a[1] === 'object') window.__opt++; return f.apply(this, a); }; });
  for (let i = 0; i < 5; i++) { await p.evaluate(i => document.querySelector('#textchat .content').append(Object.assign(document.createElement('div'), { className: 'message', textContent: '말 ' + i })), i); await W(160); }
  ok('DOM changes → no repeated resizing', await p.evaluate(() => __opt), 0);
  await p.addStyleTag({ content: '.ui-dialog { max-height: none; }' });
  await p.click(dlg('리버트') + ' .r20wm-max'); await W(300);
  ok('↕ off → back to the size before · saved', [await g('리버트'), await mx('리버트'), await pref()], [g0, 'false', '0']);
  // 브라우저 높이를 따라감
  await p.click(dlg('리버트') + ' .r20wm-max'); await W(200);
  await p.setViewportSize({ width: 1366, height: 700 }); await W(300);
  ok('window resize → still top to bottom', await g('리버트'), M(700));
  await p.setViewportSize({ width: 1366, height: 768 }); await W(300);
  // 제목줄로 옮기면 그 창만 풀림 · 고정은 그대로
  await titleDrag('리버트');
  ok('drag moves it · ↕ stays on', [(await g('리버트'))[0] < g0[0], await mx('리버트'), await pref()], [true, 'true', '1']);
  // 고정이 켜져 있으면 다음에 여는 시트도
  await p.click(dlg('리버트') + ' .ui-dialog-titlebar-close'); await W(200);
  await p.evaluate(() => __open('char', 'c2', '키어런')); await W(700);
  const k = await g('키어런');
  ok('↕ on → next sheet opens top to bottom at the Roll20 width', [k[1], k[3], k[2] - k[0], await mx('키어런')], [0, H, w0, 'true']);
  await p.evaluate(() => __open('char', 'c1', '리버트')); await W(700);
  ok('two sheets open → both top to bottom', [(await g('리버트'))[1], (await g('리버트'))[3], (await g('키어런'))[3]], [0, H, H]);
  await p.$eval(dlg('키어런') + ' .r20wm-max', b => b.click()); await W(300);      // 두 창이 같은 자리라 뒤 창 단추는 직접
  ok('↕ off on one sheet → every open sheet back to the Roll20 size', [(await g('키어런'))[3] - (await g('키어런'))[1], (await g('리버트'))[3] - (await g('리버트'))[1], await mx('리버트'), await mx('키어런')], [320, 320, 'false', 'false']);
  await p.click(dlg('리버트') + ' .ui-dialog-titlebar-close'); await W(200);
  await p.click(dlg('키어런') + ' .ui-dialog-titlebar-close'); await W(200);
  await p.evaluate(() => __open('char', 'c1', '리버트')); await W(700);
  ok('↕ off → reopens at the Roll20 size in the ◨ spot', [await g('리버트'), await mx('리버트')], [g0, 'false']);
  // v1.150.2 ◨ 붙임 · 📌 기억한 시트: Roll20 이 연 뒤 크기를 여러 번 · 늦게(1.5초) 다시 잡아도 ↕ 최대가 남는다
  // (전에는 붙임 · 기억 크기로 줄였다 다시 펴느라 높이가 오가 되돌리기 감시가 20번을 바로 써 버려, 늦은 되돌림이 그대로 남음 — 떠 있기만 됐음)
  await p.click(dlg('리버트') + ' .ui-dialog-titlebar-close'); await W(200);
  await p.evaluate(() => localStorage.setItem('r20_win_max', '1'));
  const late = async () => { await p.evaluate(() => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.querySelector('.ui-dialog-title')?.textContent === '리버트'), $c = $(d.querySelector('.ui-dialog-content'));
      for (let i = 0; i < 6; i++) setTimeout(() => { d.style.height = '320px'; }, 50 + i * 40); setTimeout(() => $c.dialog('option', 'height', 320), 1500); }); await W(1900); };
  await p.evaluate(() => __open('char', 'c1', '리버트')); await late();
  ok('◨ docked + ↕: Roll20 resizing late → still top to bottom', [(await g('리버트'))[1], (await g('리버트'))[3]], [0, H]);
  // 자리 · 크기 기억은 설정 한 곳 (v1.151.0 — 제목줄 📌 걷음): 기억한 자리가 있는 시트 + ↕ → 그 자리 · 폭에서 위 끝 ~ 아래 끝
  await p.click(dlg('리버트') + ' .ui-dialog-titlebar-close'); await W(200);
  const p2 = await b.newPage({ viewport: { width: 1366, height: 768 } }); p2.on('pageerror', e => errs.push(e.message));
  await boot(p2, { r20_win_rem: 'item', r20_win_max: '1', r20_win_mem: JSON.stringify({ 'char:c1': { g: { l: 200, t: 120, w: 428, h: 320 } } }) });
  await p2.evaluate(() => __open('char', 'c1', '리버트')); await p2.waitForTimeout(100);
  await p2.evaluate(() => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.querySelector('.ui-dialog-title')?.textContent === '리버트'), $c = $(d.querySelector('.ui-dialog-content'));
      for (let i = 0; i < 6; i++) setTimeout(() => { d.style.height = '320px'; }, 50 + i * 40); setTimeout(() => $c.dialog('option', 'height', 320), 1500); }); await p2.waitForTimeout(1900);
  ok('remembered (setting) + ↕: at the remembered left, top to bottom', await p2.$eval('.ui-dialog:has(.characterdialog)', d => { const r = d.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.bottom)]; }), [200, 0, H]);
  await p2.close();
  await p.evaluate(() => localStorage.setItem('r20_win_max', '0'));
  // 핸드아웃: ↕ 없음 · ↺ 없음(설정 · Ctrl+F 에서 한 번에) · ◨ 붙임 하나 · 창 단추는 × 바로 왼쪽
  await p.evaluate(() => __open('handout', 'h1', '마녀의 편지')); await W(500);
  ok('handout: ◨ only · no ↕ · no ↺ · no 📌', [await seg('마녀의 편지'), await mx('마녀의 편지'), !!(await p.$(dlg('마녀의 편지') + ' :is(.r20wm-rs, .r20wm-pin)'))], ['◨✓', 'none', false]);
  ok('window buttons sit right next to ×', await p.$eval(dlg('마녀의 편지'), d => { const w = d.querySelector('.r20wm-win').getBoundingClientRect(), x = d.querySelector('.ui-dialog-titlebar-close').getBoundingClientRect(); return x.left - w.right >= 0 && x.left - w.right < 8; }), true);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
