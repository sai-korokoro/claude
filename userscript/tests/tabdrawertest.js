// v1.150.0 나머지 탭도 서랍 (tabdrawer): 컬렉션 · 개요서 · 공지사항 · 내 설정 (그림 라이브러리는 탭 그대로 — 저널 서랍과 같이 띄움) — 탭을 눌러도 채팅 그대로, 그 칸이 채팅 판 왼쪽에 (주크박스 · 저널 서랍과 같은 makeDrawer)
// 한 번에 하나 · 다른 데 누르면 닫힘(Element Plus 목록 .el-popper 는 빼고) · 서랍인 탭이 열린 채로 시작하면 채팅 탭으로 · 끄면 Roll20 탭 그대로
// 탭 · 칸 id 는 실제 Roll20 저장본(2026-12-21)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  const errs = [];
  const TABS = [['textchattab', 'textchat'], ['arttab', 'imagedialog'], ['journaltab', 'journal'], ['vm_compendiumtab', 'vm_compendium_panel'], ['jukeboxtab', 'jukebox'], ['collectionstab', 'deckstables'], ['announcement_tab', 'vm_announcement_tab'], ['tab_settings_categories', 'vm_settings_categories']];
  const boot = async (active, prefs = {}) => {
    const p = await b.newPage({ viewport: { width: 1200, height: 760 }, deviceScaleFactor: SHOT ? 2 : 1 });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8766/blank.html');
    await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
    await p.evaluate(([TABS, active, prefs]) => {
      localStorage.clear(); Object.entries({ r20_show_sidetabs: 'false', ...prefs }).forEach(([k, v]) => localStorage.setItem(k, v));      // v1.157.0 탭 줄 간소화는 공지사항 탭을 숨긴다
      document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a';
      document.body.insertAdjacentHTML('beforeend', `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:310px;height:100%;background:#fff">
        <ul class="tabmenu" style="display:flex;margin:0;padding:0;list-style:none">${TABS.map(([t, pn]) => `<li id="${t}"${t === 'vm_compendiumtab' ? ' style="display:none"' : ''}><a href="#${pn}">${t.slice(0, 3)}</a></li>`).join('')}</ul>
        ${TABS.map(([t, pn]) => `<div id="${pn}"><p class="c">${pn} 내용</p></div>`).join('')}</div>
        <div class="el-popper" style="position:fixed;left:10px;top:10px;width:80px;height:30px;background:#ccc">목록</div>
        <div id="sidebarcontrol" style="position:fixed;right:310px;top:6px;width:28px;height:28px;background:#eee"></div>`);
      $('#rightsidebar').tabs({ active });
      const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
      window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
      window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    }, [TABS, active, prefs]);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
    return p;
  };
  const st = p => p.evaluate(() => {
    const sr = document.getElementById('rightsidebar').getBoundingClientRect();
    const open = [...document.body.classList].filter(c => /^r20\w+-open$/.test(c));
    const pane = open.length ? document.getElementById({ r20ardopen: 'imagedialog', r20cldopen: 'deckstables', r20andopen: 'vm_announcement_tab', r20stdopen: 'vm_settings_categories', r20jndopen: 'journal', r20jbdopen: 'jukebox' }[open[0].replace(/-/g, '')]) : null;
    const pr = pane?.getBoundingClientRect();
    return { active: document.querySelector('#rightsidebar .ui-tabs-active')?.id, open, beside: pr ? Math.abs(pr.right - sr.left) < 2 && pr.width >= 240 : null, title: document.querySelector('[id^="r20-"][id$="-hd"]:not([style*="none"]) .tt') && [...document.querySelectorAll('[id$="-hd"] .tt')].find(t => t.getClientRects().length)?.textContent };
  });

  // ── 1) 내 설정 탭이 열린 채로 시작 → 채팅으로 돌림 ──
  const p = await boot(7);
  ok('started on a drawer tab → chat tab active', (await st(p)).active, 'textchattab');
  for (const [tab, cls, title] of [['collectionstab', 'r20cld-open', '🗂 컬렉션'], ['announcement_tab', 'r20and-open', 'ⓘ 공지사항'], ['tab_settings_categories', 'r20std-open', '⚙ 내 설정']]) {
    await p.click(`#${tab} a`); await p.waitForTimeout(150);
    ok(`${tab} → drawer beside chat · chat stays · one at a time`, await st(p), { active: 'textchattab', open: [cls], beside: true, title });
  }
  if (SHOT) await p.screenshot({ path: SHOT + '/tabdrawer.png' });
  await p.click('.el-popper'); await p.waitForTimeout(100);
  ok('Element Plus list (body) click keeps the settings drawer', (await st(p)).open, ['r20std-open']);
  await p.click('#tab_settings_categories a'); await p.waitForTimeout(100);
  ok('same tab again → closes', (await st(p)).open, []);
  await p.click('#collectionstab a'); await p.waitForTimeout(100); await p.mouse.click(300, 400); await p.waitForTimeout(100);
  ok('click on the map → closes', (await st(p)).open, []);
  await p.click('#journaltab a'); await p.waitForTimeout(150);
  ok('journal drawer still works with the others', (await st(p)).open, ['r20jnd-open']);
  await p.click('#arttab a'); await p.waitForTimeout(150);
  ok('art library = Roll20 tab · journal drawer stays open beside it', [(await st(p)).active, (await st(p)).open], ['arttab', ['r20jnd-open']]);
  await p.click('#imagedialog .c'); await p.waitForTimeout(100);
  ok('click inside the library → journal drawer stays (drag pictures in)', (await st(p)).open, ['r20jnd-open']);
  await p.click('#textchattab a'); await p.waitForTimeout(100);
  await p.click('#collectionstab a'); await p.waitForTimeout(150);
  ok('opening collection closes journal', (await st(p)).open, ['r20cld-open']);
  await p.keyboard.press('Escape'); await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '>서랍 열기'); await p.waitForTimeout(120);
  ok('Ctrl+F commands for visible drawer tabs (hidden 개요서 left out)', await p.$$eval('#r20-qf .qf-it .qf-nm', rs => rs.map(r => r.textContent).filter(t => /그림|컬렉션|개요서|공지|내 설정/.test(t)).sort()),
    ['공지사항 서랍 열기', '내 설정 서랍 열기', '컬렉션 서랍 열기']);
  await p.close();

  // ── 2) 끄면 Roll20 탭 그대로 ──
  const q = await boot(7, { r20_show_tabdrawer: 'false' });
  ok('off → stays on settings tab', (await st(q)).active, 'tab_settings_categories');
  await q.click('#collectionstab a'); await q.waitForTimeout(150);
  ok('off → tab switches as Roll20', await st(q), { active: 'collectionstab', open: [], beside: null, title: null });
  await q.close();
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
