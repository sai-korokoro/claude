// v1.149.0 오른쪽 탭 줄 · 내 설정 탭 (sideTabs): 그림 라이브러리 · 공지 · 내 설정은 오른쪽 끝에 작게 (order 만 — DOM 차례 그대로)
// 내 설정 탭 맨 위 '영상 · 음성 채팅' 한 줄 → Roll20 '채팅 기술'(Element Plus 고르기, 목록은 body 밑 popper) 항목을 대신 누름 · 방에 들어오면 늘 끔 · 기능 끄면 원래대로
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
        </div></div></div></div></div>
        <div class="el-popper" style="display:none"><ul id="el-53" role="listbox"><li role="option" aria-selected="${cur === 'on'}">Integrated Voice &amp; Video</li><li role="option" aria-selected="${cur === 'off'}">영상/음성 채팅 사용 안 함</li></ul></div>`);
      // Vue 처럼: 항목을 누르면 그것만 골라짐
      document.getElementById('el-53').addEventListener('click', e => { const li = e.target.closest('li'); if (!li) return; li.parentElement.querySelectorAll('li').forEach(x => x.setAttribute('aria-selected', String(x === li))); window.__tech.push(li.textContent); });
      $('#rightsidebar').tabs({ active: 6 });
      const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
      window.Campaign = { get: () => '', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
      window.is_gm = true;
    }, [cur, prefs]);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(700);
    return p;
  };
  const order = p => p.$$eval('#rightsidebar ul.tabmenu > li', ls => ls.map(l => [l.id, Math.round(l.getBoundingClientRect().left)]).sort((a, c) => a[1] - c[1]).map(x => x[0]));
  const seg = p => p.$$eval('#r20-av .aio-seg button', bs => bs.map(x => x.textContent + (x.getAttribute('aria-checked') === 'true' ? '●' : '')));

  // ── 1) 켬 · 지금 '사용' ──
  const p = await boot('on');
  ok('tabs: chat · journal · jukebox · collection, then art · announce · settings at the end (DOM order unchanged)', [await order(p), await p.$$eval('#rightsidebar ul.tabmenu > li', ls => ls.map(l => l.id).join(','))],
    [['textchattab', 'journaltab', 'jukeboxtab', 'collectionstab', 'arttab', 'announcement_tab', 'tab_settings_categories'], 'textchattab,arttab,journaltab,jukeboxtab,collectionstab,announcement_tab,tab_settings_categories']);
  ok('end tabs smaller (15px icon)', await p.$$eval('#rightsidebar ul.tabmenu .Roll20Icon', as => as.map(a => getComputedStyle(a).fontSize)), ['20px', '15px', '20px', '20px', '20px', '15px', '15px']);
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
  // 기능 끄기 → 원래대로
  await p.evaluate(() => { localStorage.setItem('r20_show_sidetabs', 'false'); });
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
  ok('off → tab order as Roll20 · no row · full-size rows', [(await order(s)).slice(0, 2), !!(await s.$('#r20-av')), await s.evaluate(() => Math.round(document.getElementById('panel_heading_personalization').getBoundingClientRect().height) > 30)], [['textchattab', 'arttab'], false, true]);
  await s.close();
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
