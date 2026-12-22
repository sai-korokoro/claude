// v1.149.0 오른쪽 탭 줄 · 내 설정 탭 (sideTabs): 그림 라이브러리 · 공지 · 내 설정은 오른쪽 끝에 작게 (order 만 — DOM 차례 그대로)
// 내 설정 탭 맨 위 '영상 · 음성 채팅' 한 줄 → Roll20 '채팅 기술'(Element Plus 고르기, 목록은 body 밑 popper) 항목을 대신 누름 · 방에 들어오면 늘 끔 · 기능 끄면 원래대로
// v1.156.0 내 설정 옆 단추 둘: 떠 있는 창 모두 닫기(저장 단추가 있는 편집 창이 있으면 먼저 물음) · 게임 나가기(한 번 묻고 Roll20 단추를 대신 누름)
// 구조는 실제 Roll20 저장본(2026-12-21): 탭 id · #settings-categories > #categories > #settings-accordion · input#select_chat_tech[aria-controls] → ul > li[role=option]
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  const errs = [];
  const boot = async (cur, prefs = {}) => {
    const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8766/blank.html');
    await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
    await p.evaluate(([cur, prefs]) => {
      localStorage.clear(); Object.entries({ r20_show_tabdrawer: 'false', ...prefs }).forEach(([k, v]) => localStorage.setItem(k, v)); window.__tech = [];
      // Roll20 탭 줄 모양 (vtt.css 그대로) · Bootstrap 판넬
      document.head.insertAdjacentHTML('beforeend', `<style>#rightsidebar ul.tabmenu{position:fixed;display:flex;top:-3px;padding-left:4px;width:305px;margin:0;list-style:none;justify-content:space-between}
        #rightsidebar ul.tabmenu .Roll20Icon{padding:0 6px;font-size:20px}.panel-group .panel+.panel{margin-top:5px}.panel{border:1px solid #ddd;border-radius:4px}.panel-heading{padding:10px 15px}.panel-title{font-size:16px;margin:0}</style>`);
      const tab = (id, href, t) => `<li id="${id}" class="ui-state-default"><a class="Roll20Icon" href="#${href}">${t}</a></li>`;
      const pan = (h, t, body = '') => `<div class="panel panel-default"><div class="panel-heading${body ? '' : ' collapsed'}" id="${h}"><h4 class="panel-title"><a class="accordion-toggle">${t}</a></h4></div>${body ? `<div class="panel-collapse collapse in"><div class="panel-body">${body}</div></div>` : ''}</div>`;
      document.body.insertAdjacentHTML('beforeend', `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:310px;height:100%;background:#fff">
        <ul class="tabmenu">${tab('textchattab', 'textchat', 'C')}${tab('arttab', 'imagedialog', 'A')}${tab('journaltab', 'journal', 'J')}${tab('jukeboxtab', 'jukebox', 'M')}${tab('collectionstab', 'deckstables', 'K')}${tab('announcement_tab', 'vm_announcement_tab', 'i')}${tab('tab_settings_categories', 'vm_settings_categories', 'S')}</ul>
        ${['textchat', 'imagedialog', 'journal', 'jukebox', 'deckstables', 'vm_announcement_tab'].map(i => `<div id="${i}"></div>`).join('')}
        <div id="vm_settings_categories" style="padding-top:40px"><div id="settings-categories"><div id="categories"><div id="settings-accordion" class="panel-group">
          ${pan('panel_heading_personalization', '개인 맞춤 설정&화면 표시')}${pan('panel_heading_av', '음성&영상', '<label class="legacy-label">채팅 기술</label><div class="el-select"><div class="el-select__wrapper"><input id="select_chat_tech" aria-controls="el-53" readonly></div></div>')}${pan('x3', '기타')}
        </div></div><div id="rejoin-exit"><button id="btn-copy-game-link" class="el-button">링크 복사</button><button class="el-button quaternary">게임 나가기</button></div></div></div></div>
        <div id="sidebarcontrol" style="position:fixed;right:310px;top:0;width:28px;height:28px"></div>
        <div class="el-popper" style="display:none"><ul id="el-53" role="listbox"><li role="option" aria-selected="${cur === 'on'}">Integrated Voice &amp; Video</li><li role="option" aria-selected="${cur === 'off'}">영상/음성 채팅 사용 안 함</li></ul></div>`);
      // Vue 처럼: 항목을 누르면 그것만 골라짐
      document.getElementById('el-53').addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; li.parentElement.querySelectorAll('li').forEach(x => x.setAttribute('aria-selected', String(x === li))); window.__tech.push(li.textContent); });
      window.__exit = 0; document.querySelector('#rejoin-exit .quaternary').addEventListener('click', () => window.__exit++);
      document.getElementById('textchat').innerHTML = '<div class="content"></div><div id="textchat-input"><div><select id="speakingas"><option value="player|p1">나</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div>';
      $('#rightsidebar').tabs({ active: 6 });
      const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
      window.Campaign = { get: () => '', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
      window.is_gm = true;
    }, [cur, prefs]);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(700);
    return p;
  };
  const order = p => p.$$eval('#rightsidebar ul.tabmenu > li', ls => ls.filter(l => l.getClientRects().length).map(l => [l.id, Math.round(l.getBoundingClientRect().left)]).sort((a, c) => a[1] - c[1]).map(x => x[0]));
  const seg = p => p.$$eval('#r20-av .aio-seg button', bs => bs.map(x => x.textContent + (x.getAttribute('aria-checked') === 'true' ? '●' : '')));

  // ── 1) 켬 · 지금 '사용' ──
  const p = await boot('on');
  ok('tabs: chat · journal · jukebox · collection, then art · settings at the end, announcements hidden (DOM order unchanged)', [await order(p), await p.$$eval('#rightsidebar ul.tabmenu > li', ls => ls.map(l => l.id).join(','))],
    [['textchattab', 'journaltab', 'jukeboxtab', 'collectionstab', 'arttab', 'tab_settings_categories', 'r20st-closeall', 'r20st-clear', 'r20st-exit'], 'textchattab,arttab,journaltab,jukeboxtab,collectionstab,announcement_tab,tab_settings_categories,r20st-closeall,r20st-clear,r20st-exit']);
  ok('end tabs smaller (15px icon)', await p.$$eval('#rightsidebar ul.tabmenu .Roll20Icon', as => as.map(a => getComputedStyle(a).fontSize)), ['20px', '15px', '20px', '20px', '20px', '20px', '15px']);
  ok('settings: slim rows (26px · 12px · no gap) · open section in accent', await p.evaluate(() => { const h = document.getElementById('panel_heading_personalization'), t = document.querySelector('#panel_heading_av .panel-title');
    return [Math.round(h.getBoundingClientRect().height), getComputedStyle(h.querySelector('.panel-title')).fontSize, getComputedStyle(h.closest('.panel').nextElementSibling).marginTop, getComputedStyle(t).fontWeight]; }), [26, '12px', '0px', '700']);
  ok('video · voice row on top of the settings, shows 사용', [await p.$eval('#settings-categories', b => b.firstElementChild.id), await seg(p)], ['r20-av', ['사용●', '사용 안 함']]);
  await p.click('#r20-av .aio-seg button[data-v="off"]'); await p.waitForTimeout(250);
  ok('사용 안 함 → Roll20 option clicked · row follows', [await p.evaluate(() => window.__tech), await seg(p)], [['영상/음성 채팅 사용 안 함'], ['사용', '사용 안 함●']]);
  await p.click('#r20-av .aio-seg button[data-v="off"]'); await p.waitForTimeout(150);
  ok('already off → no second click', await p.evaluate(() => window.__tech.length), 1);
  await p.check('#r20-av input[type=checkbox]');
  ok('늘 끄기 checkbox saved', await p.evaluate(() => localStorage.getItem('r20_av_autooff')), '1');
  if (SHOT) await p.screenshot({ path: SHOT + '/sidetab.png', clip: { x: 880, y: 0, width: 320, height: 260 } });
  // ── 1-2) 창 모두 닫기 · 게임 나가기 ──
  ok('the three buttons fit in the row · Roll20 still sees 7 tabs', await p.evaluate(() => { const u = document.querySelector('#rightsidebar ul.tabmenu'), r = u.getBoundingClientRect(), L = [...u.children].filter(l => l.getClientRects().length).map(l => l.getBoundingClientRect()).sort((a, b) => a.left - b.left);
    $('#rightsidebar').tabs('refresh'); return [L.at(-1).right <= r.right, L.every((x, i) => !i || x.left >= L[i - 1].right - 1), u.querySelectorAll('.ui-tabs-anchor').length, [...u.querySelectorAll('.r20st-act button')].map(b => b.getAttribute('aria-label'))]; }), [true, true, 7, ['떠 있는 창 모두 닫기', '채팅 기록 삭제', '게임 나가기']]);
  const X = '#r20st-closeall button', wins = () => p.evaluate(() => [...document.querySelectorAll('body > .ui-dialog')].filter(d => d.getClientRects().length).map(d => d.querySelector('.ui-dialog-title').textContent)
    .concat(['r20be', 'r20-sn', 'custom-journal-popup'].filter(i => document.getElementById(i)?.getClientRects().length)).sort());
  await p.click(X); await p.waitForTimeout(150); ok('nothing open → toast only', [await p.$eval('#aio-toasts', t => t.textContent.includes('열려 있는 창이 없어요')), !!(await p.$('dialog[open]'))], [true, false]);
  const openAll = async edit => {
    await p.evaluate(edit => { window.__gone = []; const D = (title, o = {}) => $('<div>').text(title).dialog({ title, width: 260, height: 160, close() { window.__gone.push(title); $(this).dialog('destroy').remove(); }, ...o });
      D('시트'); D('핸드아웃'); if (edit) { D('편집 중', { buttons: { '변경사항 저장': () => { window.__gone.push('저장됨'); }, Cancel() {} } }); D('지우기 확인', { buttons: { Delete: () => { window.__gone.push('지워짐'); }, Cancel() {} } }); } }, edit);
    for (const s of ['#custom-select-visual', '#r20-bebtn', '#r20-snbtn']) await p.$eval(s, e => e.click()); await p.waitForTimeout(400);
  };
  await openAll(false); ok('Roll20 windows and all-in-one windows are open', await wins(), ['custom-journal-popup', 'r20-sn', 'r20be', '시트', '핸드아웃']);
  await p.$eval(X, e => e.click()); await p.waitForTimeout(250); ok('all closed without asking, each through its own ✕', [await wins(), await p.evaluate(() => window.__gone.sort())], [[], ['시트', '핸드아웃']]);
  await openAll(true); await p.$eval(X, e => e.click()); await p.waitForTimeout(150);
  const all = ['custom-journal-popup', 'r20-sn', 'r20be', '시트', '지우기 확인', '편집 중', '핸드아웃'], ask = t => p.locator('dialog[open] button', { hasText: t }).click();
  ok('an edit window → asks first, naming only that one', [await p.$$eval('dialog[open] li', l => l.map(x => x.textContent)), await wins()], [['편집 중'], all]);
  if (SHOT) await p.screenshot({ path: SHOT + '/closeask.png' });
  await ask('취소'); await p.waitForTimeout(100); ok('cancel → all stay (the speaker list always closes on a click elsewhere)', await wins(), all.slice(1));
  await p.$eval(X, e => e.click()); await p.waitForTimeout(100); await ask('편집 창은 두기'); await p.waitForTimeout(200); ok('keep the edit window', await wins(), ['편집 중']);
  await p.$eval(X, e => e.click()); await p.waitForTimeout(100); ok('only edit windows → no "keep" choice', await p.locator('dialog[open] button', { hasText: '편집 창은 두기' }).count(), 0);
  await ask('모두 닫기'); await p.waitForTimeout(200); ok('close all · nothing saved or deleted by it', [await wins(), await p.evaluate(() => window.__gone.filter(x => /저장됨|지워짐/.test(x)))], [[], []]);
  // v1.157.0 채팅 기록 삭제: 묻고 세부 정보 페이지를 새 탭으로 (지우는 것은 그 페이지의 Roll20 메뉴)
  await p.evaluate(() => { window.__open = []; window.open = (...a) => { window.__open.push(a.slice(0, 2)); return null; }; window.campaign_id = 123; }); const note = () => p.evaluate(() => { const v = JSON.parse(localStorage.getItem('r20_clearchat_pending')); return v && [v.cid, Date.now() - v.at < 5000]; });
  await p.click('#r20st-clear button'); await p.waitForTimeout(100); if (SHOT) await p.screenshot({ path: SHOT + '/clearask.png', clip: { x: 300, y: 250, width: 600, height: 300 } });
  await ask('취소'); ok('clear chat → asks · cancel does nothing', [await p.evaluate(() => window.__open), await note()], [[], null]);
  await p.click('#r20st-clear button'); await p.waitForTimeout(100); await ask('삭제'); await p.waitForTimeout(100); ok('→ details page of this game in a new tab', [await p.evaluate(() => window.__open), await note()], [[['/campaigns/details/123', '_blank']], ['123', true]]);
  await p.click('#r20st-exit button'); await p.waitForTimeout(100); await ask('취소'); ok('exit → asks · cancel does nothing', await p.evaluate(() => window.__exit), 0);
  await p.click('#r20st-exit button'); await p.waitForTimeout(100); await ask('나가기'); await p.waitForTimeout(100); ok('exit → Roll20 button pressed once', await p.evaluate(() => window.__exit), 1);
  // 설정 탭 단추가 없으면 Roll20 과 같은 주소로
  await p.route('**/campaigns/exit_landing/*', r => r.fulfill({ contentType: 'text/html', body: 'bye' })); await p.evaluate(() => { document.getElementById('rejoin-exit').remove(); window.campaign_id = 77; });
  await p.click('#r20st-exit button'); await p.waitForTimeout(100); await ask('나가기'); await p.waitForURL('**/exit_landing/77', { timeout: 3000 }).catch(() => {}); ok('no such button → same address as Roll20', new URL(p.url()).pathname, '/campaigns/exit_landing/77');
  await p.close();

  // ── 2) 방에 들어오면 늘 끔: 지금 '사용' 인 방 ──
  const q = await boot('on', { r20_av_autooff: '1' }); await q.waitForTimeout(300);
  ok('auto-off on load: option clicked once · toast', [await q.evaluate(() => window.__tech), await q.$eval('#aio-toasts', t => t.textContent.includes('영상 · 음성 채팅을 껐어요'))], [['영상/음성 채팅 사용 안 함'], true]);
  await q.close();
  const r = await boot('off', { r20_av_autooff: '1' }); await r.waitForTimeout(300);
  ok('already off → nothing clicked', await r.evaluate(() => window.__tech), []);
  await r.close();

  // ── 3) 기능 끔 → Roll20 그대로 ──
  const s = await boot('on', { r20_show_sidetabs: 'false' });
  ok('off → no buttons', await s.$$eval('.r20st-act', l => l.length), 0);
  ok('off → tab order as Roll20 · no row · full-size rows', [(await order(s)).slice(0, 2), !!(await s.$('#r20-av')), await s.evaluate(() => Math.round(document.getElementById('panel_heading_personalization').getBoundingClientRect().height) > 30)], [['textchattab', 'arttab'], false, true]);
  await s.close();
  // ── 4) 세부 정보 페이지: 에디터에서 넘어온 때만 Roll20 '채팅 기록 삭제' 줄을 한 번 누름 ──
  const det = async (cid, note, item = true, wait = 2600) => { const d = await b.newPage(); d.on('pageerror', e => errs.push(e.message)); let al = ''; d.on('dialog', x => { al = x.message(); x.dismiss(); });
    await d.route('**/campaigns/details/*', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><body><button>설정</button><ul id="menu" style="display:none"><li><a>게임 설정</a></li></ul></body>' }));
    await d.goto('http://127.0.0.1:8766/campaigns/details/' + cid); const run = async () => { await d.evaluate(item => { window.__hit = []; if (item) setTimeout(() => { const li = document.createElement('li'); li.innerHTML = '<a> 채팅 기록 삭제 </a>'; document.getElementById('menu').append(li); setTimeout(() => li.firstChild.addEventListener('click', () => window.__hit.push('지움')), 200); }, 700); document.getElementById('menu').addEventListener('click', e => window.__hit.push(e.target.tagName)); }, item); await d.addScriptTag({ content: us }); await d.waitForTimeout(wait); return d.evaluate(() => window.__hit.join()); };
    await d.evaluate(n => { localStorage.clear(); if (n) localStorage.setItem('r20_clearchat_pending', JSON.stringify(n)); }, note); const first = await run(), left = await d.evaluate(() => !!localStorage.getItem('r20_clearchat_pending')); let again = null; if (first) { await d.reload(); again = await run(); } await d.close(); return [first, again, left, al ? 'alert' : '']; };
  const now = Date.now(), D = await Promise.all([det(123, { cid: '123', at: now }), det(123, null), det(456, { cid: '123', at: now }), det(123, { cid: '123', at: now - 200000 }), det(123, { cid: '123', at: now }, false, 11500)].map(x => x.catch(e => String(e))));
  ok('details: handed over → pressed once (late menu, inner link) · not again after reload', D[0], ['지움,A', '', false, '']); ok('details: opened normally → nothing', D[1], ['', null, false, '']);
  ok('details: another game → nothing', D[2], ['', null, true, '']); ok('details: too old → nothing', D[3], ['', null, false, '']); ok('details: menu item missing → says so', D[4], ['', null, false, 'alert']);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
