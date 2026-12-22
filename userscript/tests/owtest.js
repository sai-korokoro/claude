// v1.114.0 시트 · 핸드아웃은 단추줄 바로 밑(빠른 찾기 붙이는 자리)에서 열림 — 여는 자리만, 열린 뒤엔 자유롭게 · 여럿은 같은 자리에 겹침
// 제목줄 ◨ 붙임 / ❐ 떠 있기 (기억) · 크기를 바꾸면 폭 기억 · 📌 기억한 자리가 먼저 · 서랍이 열려 있으면 서랍 왼쪽 끝 · 그 밖의 Roll20 창은 그대로
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.addStyleTag({ content: '.ui-dialog .ui-dialog-title{width:auto}' });       // Roll20 은 제목 폭을 정하지 않는다 (jQuery UI 기본 90% 를 지움)
  await p.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('r20_win_open', JSON.stringify({ f: {}, w: { handout: 900, char: 500 } }));      // v1.115.2 전의 잘못 적힌 핸드아웃 폭
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a';
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff">
        <ul class="tabmenu"><li><a href="#textchat">💬</a></li><li><a href="#journal">📒</a></li><li id="jukeboxtab"><a href="#jukebox">♪</a></li></ul>
        <div id="textchat"><div class="content"></div></div><div id="journal"></div><div id="jukebox"></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const mk = (id, a) => ({ id, attributes: a, get: k => a[k] });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([mk('h1', { name: '마녀의 편지' })]), characters: coll([mk('c1', { name: '리버트' }), mk('c2', { name: '키어런' })]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    // Roll20 흉내: 창을 열 때마다 새 jQuery UI 창 (기본 자리 왼쪽 위)
    window.__open = (kind, id, title) => { const $c = $(kind === 'char' ? `<div class="dialog characterdialog" data-characterid="${id}"><div style="height:900px">시트</div></div>` : `<div class="dialog" data-handoutid="${id}"><div style="height:900px">핸드아웃</div></div>`);
      $c.dialog({ title, width: 420, height: 320, position: { my: 'left top', at: 'left+40 top+40', of: window }, close() { $c.dialog('destroy').remove(); } }); };
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const dlg = t => `.ui-dialog:has(.ui-dialog-title:text-is("${t}"))`;
  const g = t => p.$eval(dlg(t), d => { const r = d.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(','); });
  const spot = () => p.evaluate(() => { const s = document.getElementById('rightsidebar').getBoundingClientRect(), q = document.getElementById('r20-qfbtn').getBoundingClientRect(); return '채팅 왼쪽 ' + Math.round(s.left) + ' · 🔍 밑 ' + Math.round(q.bottom); });
  // 같은 자리에 겹치므로 누르기 전에 그 창을 맨 앞으로 (Roll20 에선 저널에서 그 항목을 다시 누르면 앞으로 옴)
  const front = t => p.evaluate(t => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.querySelector('.ui-dialog-title')?.textContent === t); $(d).find('.ui-dialog-content').dialog('moveToTop'); }, t);
  const close = async t => { await front(t); await p.click(dlg(t) + ' .ui-dialog-titlebar-close'); };
  // v1.160.0 창 단추(◨ · ↕)는 ⚙ 메뉴 안 — 열어서 켜짐을 읽고 닫거나, 항목을 누른다
  const gear = (pg, t) => pg.$eval(dlg(t) + ' .r20tb-set', b => b.click());
  const menu = async (t, pg = p) => { await gear(pg, t); const r = await pg.$$eval('#r20tb-menu [role=menuitemcheckbox]', es => Object.fromEntries(es.map(e => [e.dataset.a, e.getAttribute('aria-checked')]))); await pg.evaluate(() => document.querySelector('#r20tb-menu').hidePopover()); return r; };
  const press = async (t, a, pg = p) => { await gear(pg, t); await pg.click(`#r20tb-menu [data-a="${a}"]`); };
  console.log('붙는 자리:', await spot());
  await p.evaluate(() => __open('char', 'c1', '리버트')); await p.waitForTimeout(500);
  console.log('시트 열기 →', await g('리버트'), '| 제목줄:', JSON.stringify(await menu('리버트')));
  await p.evaluate(() => __open('handout', 'h1', '마녀의 편지')); await p.waitForTimeout(500);
  console.log('핸드아웃도 같은 자리(겹침) →', await g('마녀의 편지'), '| 옛 핸드아웃 폭 지움:', await p.evaluate(() => localStorage.getItem('r20_win_open')));
  // 제목줄 단추(Roll20 Edit 등)를 누른 뒤 넓어져도 여는 폭으로 적지 않음
  await front('마녀의 편지');
  await p.evaluate(() => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.textContent.includes('마녀의 편지')), b = document.createElement('button'); b.className = 'btn editbtn'; b.textContent = 'Edit'; b.onclick = () => $(d).find('.ui-dialog-content').dialog('option', 'width', 700); d.querySelector('.ui-dialog-titlebar').append(b); });
  await p.click(dlg('마녀의 편지') + ' .editbtn'); await p.waitForTimeout(200);
  console.log('제목줄 Edit 눌러 넓어짐 → 폭 기억 그대로:', await p.evaluate(() => JSON.parse(localStorage.getItem('r20_win_open')).w.handout ?? '없음'));
  await front('리버트'); const t = await (await p.$(dlg('리버트') + ' .ui-dialog-titlebar')).boundingBox();
  await p.mouse.move(t.x + 200, t.y + 10); await p.mouse.down(); await p.mouse.move(t.x - 300, t.y + 110, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400);
  console.log('끌어 옮김 → 자유롭게:', await g('리버트'));
  // 크기 바꾸기 → 폭 기억 → 다시 열면 그 폭
  await p.evaluate(() => { const $c = $('.characterdialog[data-characterid="c1"]'); $c.dialog('option', 'width', 560); $c.closest('.ui-dialog').trigger('dialogresizestop'); $c.trigger('dialogresizestop'); }); await p.waitForTimeout(100);
  console.log('폭 기억:', await p.evaluate(() => localStorage.getItem('r20_win_open')));
  await close('리버트'); await p.evaluate(() => __open('char', 'c2', '키어런')); await p.waitForTimeout(500);
  console.log('다른 시트 열기 → Roll20 폭 그대로 (v1.147: 시트는 폭 기억 안 함):', await g('키어런'));
  // ❐ 떠 있기 → 다음엔 Roll20 자리 · ◨ 붙임 → 바로 그 자리로
  await front('마녀의 편지'); await press('마녀의 편지', 'dock'); await close('마녀의 편지');
  await p.evaluate(() => __open('handout', 'h1', '마녀의 편지')); await p.waitForTimeout(500);
  console.log('❐ 고른 핸드아웃 다시 열기 → Roll20 자리:', await g('마녀의 편지'), '| 표시:', (await menu('마녀의 편지')).dock === 'true' ? '◨' : '❐');
  await front('마녀의 편지'); await press('마녀의 편지', 'dock'); await p.waitForTimeout(100);
  console.log('◨ 누름 → 붙는 자리로:', await g('마녀의 편지'));
  // v1.151.0 창마다 📌 걷음 — 자리 · 크기 기억은 설정 한 줄(기본 끔: 옮긴 자리는 다음에 안 씀 · 켠 경우는 settest · smaxtest)
  const kd = await g('키어런');
  await front('키어런'); await p.evaluate(() => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.textContent.includes('키어런')); d.style.left = '100px'; d.style.top = '120px'; $(d).find('.ui-dialog-content').trigger('dialogdragstop'); }); await p.waitForTimeout(100);
  await close('키어런'); await p.evaluate(() => __open('char', 'c2', '키어런')); await p.waitForTimeout(500);
  const kd2 = await g('키어런'); console.log((kd2 === kd ? '✓' : '✗') + ' 기억 끔 → 옮겼다 다시 열면 붙는 자리 · 📌 없음', kd2, !(await p.$('.r20wm-pin')));
  // 주크박스 서랍이 열려 있으면 서랍 왼쪽 끝
  await close('마녀의 편지'); await p.click('#jukeboxtab a'); await p.waitForTimeout(200);
  await p.evaluate(() => __open('handout', 'h1', '마녀의 편지')); await p.waitForTimeout(500);
  console.log('서랍 열림 → 서랍 왼쪽 끝:', await g('마녀의 편지'), '| 서랍 왼쪽', await p.$eval('#jukebox', e => Math.round(e.getBoundingClientRect().left)));
  // 같은 시트를 닫았다 다시 열면 Roll20 이 불러온 뒤(0.8초) 높이를 원래대로 → 되돌린다
  await p.click('#jukeboxtab a'); await p.waitForTimeout(150);
  await p.evaluate(() => { const $c = $('<div class="dialog characterdialog" data-characterid="c3"><div style="height:900px">시트</div></div>');
    window.__c3 = $c; $c.dialog({ title: '캄파넬라', width: 420, height: 320, position: { my: 'left top', at: 'left+40 top+40', of: window } }); });
  await p.waitForTimeout(2300);
  const h1 = await g('캄파넬라');
  await p.evaluate(() => { __c3.dialog('close'); __c3.dialog('open'); setTimeout(() => __c3.dialog('option', 'height', 320), 800); }); await p.waitForTimeout(2600);
  console.log('같은 시트 다시 열기 (Roll20 이 늦게 높이를 되돌림) →', await g('캄파넬라'), '| 처음', h1);
  // 깜빡임: 그려지는 프레임마다 창 높이를 적어 둔다 (처음 열기 · 다시 열기 + Roll20 이 0.8초 뒤 높이를 되돌림)
  const rec = async fn => p.evaluate(async fn => { const hs = []; let on = true; const loop = () => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.textContent.includes('모르간')); if (d && d.offsetHeight) hs.push(d.offsetHeight); if (on) requestAnimationFrame(loop); };
    requestAnimationFrame(loop); eval(fn); await new Promise(r => setTimeout(r, 1800)); on = false; const last = hs[hs.length - 1]; return '프레임 ' + hs.length + ' · 다른 높이로 그려진 프레임 ' + hs.filter(h => Math.abs(h - last) > 2).length + ' (' + [...new Set(hs)].join('/') + ')'; }, fn);
  console.log('처음 열기 깜빡임:', await rec("window.__c4 = $('<div class=\"dialog characterdialog\" data-characterid=\"c4\"><div style=\"height:900px\">시트</div></div>'); __c4.dialog({ title: '모르간', width: 420, height: 320, position: { my: 'left top', at: 'left+40 top+40', of: window } });"));
  await p.evaluate(() => __c4.dialog('close')); await p.waitForTimeout(200);
  console.log('다시 열기 깜빡임:', await rec("__c4.dialog('open'); setTimeout(() => __c4.dialog('option', 'height', 320), 800);"));
  // 그 밖의 Roll20 창은 그대로
  await p.evaluate(() => $('<div>설정</div>').dialog({ title: '토큰 설정', width: 300, position: { my: 'left top', at: 'left+40 top+40', of: window } })); await p.waitForTimeout(400);
  console.log('토큰 설정 창 → 그대로:', await g('토큰 설정'), '| ⚙ 없음:', !(await p.$(dlg('토큰 설정') + ' .r20tb-set')));
  console.log('errors:', errs); await b.close();
})();
