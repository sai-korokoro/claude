// v1.152.0 Roll20 창 머리줄 (B안): 28px 한 줄 · 옅은 회색 · 제목만 또렷, 단추는 올리면 진하게 · Roll20 단추 Show to Players → 👁 · Edit → ✎ (글이 바뀌면 글 칩)
// · 캐릭터 시트 탭 줄 → 제목 옆 알약(누르면 Roll20 탭을 대신 누름 · 탭 줄은 감춤) · 차례: 제목 · 왼쪽 무리 | Roll20 단추 · [◨ ↕] · ✕
// Roll20 제목줄 규칙(vtt.css: 56px · 제목 float · 단추 absolute)을 흉내 낸 화면 위에서 본다
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 800 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  // Roll20 vtt.css 의 제목줄 규칙 (2026-12-21 저장본)
  await p.addStyleTag({ content: `.ui-dialog .ui-dialog-titlebar{position:relative;padding:5px 15px;font-size:18px;background:none}.ui-dialog .ui-dialog-title{float:left;color:#404040;font-weight:bold;margin-top:5px;margin-bottom:5px;padding:5px;width:auto}
    .ui-dialog .ui-dialog-titlebar-close{position:absolute;right:.3em;top:50%;width:19px;margin:-10px 0 0 0;padding:1px;height:18px;opacity:.25}.btn{display:inline-block;padding:4px 12px;font-size:14px;line-height:20px;border:1px solid #bbb;border-radius:4px;background:linear-gradient(#fff,#e6e6e6)}
    .nav-tabs{display:flex;margin:0 0 8px;padding:0;list-style:none;border-bottom:1px solid #ddd}.nav-tabs>li>a{display:block;padding:8px 12px}.nav-tabs>li.active>a{border:1px solid #ddd;border-bottom-color:#fff}` });
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('r20_win_open', JSON.stringify({ f: { 'char:c1': 1, 'handout:h1': 1 } }));      // 떠 있기 — 겹치지 않게 Roll20 자리에서
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a';
    const mk = (id, a) => ({ id, attributes: a, get: k => a[k] });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([mk('h1', { name: '마녀의 편지' })]), characters: coll([mk('c1', { name: '리버트' })]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  // 실제 Roll20 구조 (2026-12-21 사용자 진단): 단추는 제목 칸(span.ui-dialog-title) 안 · 시트 탭 줄은 시트 iframe 안
  await p.addStyleTag({ content: `.zoomoptionsmenu>*{background-color:#fff;border-radius:10px}.zoomoptionsmenu{position:absolute;right:40px;display:none;z-index:2}.zoomoptionsmenu button{height:24px}.zoomoptionsmenu .zoomin,.zoomoptionsmenu .zoomout{width:27px}.zoomoptionsmenu .zoomdisplay{width:51px}.ui-dialog-title .broadcastcharacter,.ui-dialog-title .broadcasthandout{position:absolute;top:10px;right:128px}.ui-dialog-title .editcharacter,.ui-dialog-title .edithandout{position:absolute;top:10px;right:78px}.ui-dialog-title .zoomoptions{position:absolute;top:10px;right:40px}.pictos{font-family:monospace}` });
  await p.evaluate(() => {
    const btns = k => `<button class="broadcast${k} btn">Show to Players</button> <button class="edit${k} btn">Edit</button><button class="zoomoptions btn"><span class="pictos">s</span></button><div class="zoomoptionsmenu" style="display: none;"><button class="zoomin"><span class="pictos">&amp;</span></button><button class="zoomdisplay">100%</button><button class="zoomout"><span class="pictos">_</span></button></div>`;
    const $c = $(`<div class="dialog characterdialog" data-characterid="c1"><iframe name="iframe_c1" title="Character sheet for 리버트" style="width:100%;height:360px;border:0"></iframe></div>`);
    $c.dialog({ title: '리버트', width: 560, height: 420, position: { my: 'left top', at: 'left+20 top+20', of: window } });
    $c.closest('.ui-dialog').find('.ui-dialog-title').html(`<button class="showpopout btn pictos" style="margin-right: 15px;">|</button>리버트${btns('character')}`);
    const d = $c.find('iframe')[0].contentDocument;
    d.open(); d.write(`<style>.nav-tabs{display:flex;list-style:none;margin:0;padding:0;border-bottom:1px solid #ddd}.nav-tabs>li>a{display:block;padding:8px 12px}</style><ul class="nav nav-tabs"><li class="active"><a href="javascript:void(0)" data-tab="charsheet">캐릭터 시트</a></li><li><a href="javascript:void(0)" data-tab="bioinfo">개요 및 정보</a></li><li><a href="javascript:void(0)" data-tab="attributesabilities">속성 및 능력</a></li></ul><div class="charsheet"><ul class="nav-tabs"><li><a>시트 안 탭</a></li><li><a>둘</a></li></ul>시트</div>`); d.close();
    d.addEventListener('click', e => { const a = e.target.closest('.nav-tabs > li > a'); if (!a || a.closest('.charsheet')) return; a.closest('ul').querySelectorAll('li').forEach(li => li.classList.remove('active')); a.parentElement.classList.add('active'); window.__tab = a.dataset.tab; });
    const $h = $('<div class="dialog" data-handoutid="h1"><div style="height:200px">글</div></div>').dialog({ title: '마녀의 편지', width: 420, height: 280, position: { my: 'left top', at: 'left+620 top+20', of: window } });
    $h.closest('.ui-dialog').find('.ui-dialog-title').html(`<button class="showpopout btn pictos" style="margin-right: 15px;">|</button>마녀의 편지 — 도입 타입 결정 / 관계 속성 표 (아주 긴 제목)${btns('handout')}`);
    $('<div>설정</div>').dialog({ title: '토큰 설정', width: 320, height: 160, position: { my: 'left top', at: 'left+620 top+360', of: window } });
  });
  await p.waitForTimeout(1200);
  const D = t => `.ui-dialog:has(.ui-dialog-title:has-text("${t}"))`;
  const tb = t => D(t) + ' > .ui-dialog-titlebar';
  ok('세 창 머리줄 모두 28px (Roll20 56px → 28)', await Promise.all(['리버트', '마녀의 편지', '토큰 설정'].map(t => p.$eval(tb(t), e => Math.round(e.getBoundingClientRect().height)))), [28, 28, 28]);
  // 제목 칸 안 단추 · 이름
  ok('이름 글만 감쌈 · 긴 이름은 줄임표 (단추는 제목 칸 안 그대로)', await p.$eval(tb('마녀의 편지'), bar => { const n = bar.querySelector('.r20tb-name'); return [n.parentElement.className, n.scrollWidth > n.clientWidth, !!bar.querySelector(':scope > .ui-dialog-title > .edithandout')]; }), ['ui-dialog-title', true, true]);
  const box = (t, sels) => p.$eval(tb(t), (bar, sels) => { const b = bar.getBoundingClientRect(); return sels.map(s => { const r = bar.querySelector(s).getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), r.top >= b.top - 0.5 && r.bottom <= b.bottom + 0.5]; }); }, sels);
  const SEQ = ['.r20tb-name', '.r20tb-tabs', '.r20wm-fav', '.broadcastcharacter', '.editcharacter', '.r20tb-set', '.ui-dialog-titlebar-close'];
  const seq = await box('리버트', SEQ);
  ok('시트 차례: 이름 < 알약 < ☆ < 👁 < ✎ < ⚙ < ✕ · 겹치지 않고 모두 머리줄 안', [seq.every((x, i) => !i || seq[i - 1][1] <= x[0] + 0.5), seq.every(x => x[2])], [true, true]);
  // 시트 탭 (iframe 안) → 알약
  ok('시트 iframe 안 탭 줄 → 알약 시트 · 개요 · 속성 (탭 줄은 감춤 · 시트 안 탭은 그대로)', await p.$eval(D('리버트'), d => { const f = d.querySelector('iframe').contentDocument; return [[...d.querySelectorAll('.r20tb-tabs button')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')), getComputedStyle(f.querySelector(':scope body > ul.nav-tabs')).display, getComputedStyle(f.querySelector('.charsheet .nav-tabs')).display]; }), [['시트*', '개요', '속성'], 'none', 'flex']);
  await p.click(D('리버트') + ' .r20tb-tabs button:nth-child(2)'); await p.waitForTimeout(80);
  ok('알약 개요 → Roll20 탭을 대신 누름 · 알약 표시도 따라감', [await p.evaluate(() => window.__tab), await p.$$eval(D('리버트') + ' .r20tb-tabs button', bs => bs.map(b => b.getAttribute('aria-checked')))], ['bioinfo', ['false', 'true', 'false']]);
  // Roll20 단추 → 아이콘 · ⧉ · 🔍 는 감추고 ⚙ 메뉴로 (v1.160.0)
  const ics = t => p.$$eval(tb(t) + ' .ui-dialog-title > .btn', bs => bs.map(b => [b.dataset.r20tbIc || b.className.split(' ')[0], Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height), getComputedStyle(b).fontSize]));
  ok('핸드아웃 👁 · ✎ 22px 아이콘 (글 숨김) · ⧉ 🔍 는 안 보임', (await ics('마녀의 편지')).map(x => x.slice(0, 3)), [['showpopout', 0, 0], ['👁', 22, 22], ['✎', 22, 22], ['zoomoptions', 0, 0]]);
  // ⚙ 메뉴: 시트 = 새 창 · 배율 · 세로 최대 · 붙임 / 핸드아웃 = 세로 최대 빼고 · Roll20 단추는 대신 누름
  const gear = t => p.$eval(tb(t) + ' .r20tb-set', b => b.click()), items = () => p.$$eval('#r20tb-menu .aio-mi', es => es.map(e => e.textContent)), M = '#r20tb-menu ';
  await gear('리버트'); ok('시트 ⚙', await items(), ['⧉ 새 창으로 띄우기', '🔍 배율−100%+', '↕ 세로 최대 고정', '◨ 붙임']); if (SHOT) await p.screenshot({ path: SHOT + '/tbmenu.png', clip: { x: 0, y: 0, width: 640, height: 260 } }); await p.keyboard.press('Escape');
  await gear('마녀의 편지'); ok('핸드아웃 ⚙', await items(), ['⧉ 새 창으로 띄우기', '🔍 배율−100%+', '◨ 붙임']);
  await p.evaluate(() => { window.__pop = 0; document.addEventListener('click', e => { if (e.target.closest('.showpopout')) window.__pop++; }); }); await p.click(M + '[data-a="pop"]'); ok('새 창 → Roll20 ⧉ 를 대신 누름 · 메뉴 닫힘', [await p.evaluate(() => window.__pop), await p.$eval('#r20tb-menu', e => e.matches(':popover-open'))], [1, false]);
  await p.evaluate(() => { document.querySelector('.editcharacter').textContent = 'Save Changes'; }); await p.waitForTimeout(300);
  ok('글이 바뀌면(Edit → Save Changes) 아이콘을 풀고 작은 글 칩', await p.$eval('.editcharacter', b => [b.dataset.r20tbIc || '', b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().height), getComputedStyle(b).fontSize]), ['', null, 22, '11px']);
  // 평소엔 흐리게 · 올리면 진하게 (이름 · 알약 · ✕ 는 늘 또렷)
  const op = () => p.$eval(tb('마녀의 편지'), bar => ['.r20tb-name', '.edithandout', '.r20tb-set', '.ui-dialog-titlebar-close'].map(s => getComputedStyle(bar.querySelector(s)).opacity));
  await p.mouse.move(5, 790);
  ok('평소: 단추 흐리게 · 이름 · ✕ 또렷', await op(), ['1', '0.4', '0.4', '0.6']);
  await p.hover(tb('마녀의 편지') + ' .r20tb-name');
  ok('머리줄에 올리면 모두 진하게', await op(), ['1', '1', '1', '0.6']);
  if (SHOT) { await p.mouse.move(5, 790); await p.screenshot({ path: SHOT + '/tb.png', clip: { x: 0, y: 0, width: 1100, height: 540 } }); }
  // v1.155.0 시트 배율 기억 — 실제 Roll20 처럼(2026-12-22 본체 코드에서 확인): 단추는 문서에 걸린 처리기가 받고, 캐릭터의 view.$iframe 에서 .tab-content 를 찾아 줄인다.
  // $iframe 은 시트를 다 그린 뒤에야 생겨서 그 전에 누르면 오류 (1.154.0 은 탭 줄이 보이자마자 눌러 늘 100% 였다) · 단계 …75 · 90 · 100 · 110…
  await p.evaluate(() => { window.__z = []; const steps = [50, 67, 75, 90, 100, 110, 125], views = {}; const g0 = window.Campaign.characters.get; window.Campaign.characters.get = id => views[id] ? { id, view: views[id], get: k => k === 'name' ? id : '' } : g0(id);
    $(document).on('click', '.zoomoptions', e => $(e.currentTarget).siblings('.zoomoptionsmenu').toggle());
    const go = (btn, d) => { const box = $(btn).parents('.ui-dialog-titlebar').siblings('.dialog'), t = box.attr('data-handoutid') ? box.find('.handoutviewer') : window.Campaign.characters.get(box.attr('data-characterid')).view.$iframe.find('.tab-content'), z = d ? steps[steps.indexOf(+(t.attr('data-zoom') || 100)) + d] : 100;
      if (!t.attr('data-origwidth')) t.attr('data-origwidth', t.width());
      t.attr('data-zoom', z).css({ transform: `scale(${z / 100})`, 'transform-origin': 'top left', width: z === 100 ? 'inherit' : t.attr('data-origwidth') * (z / 100) }); $(btn).parent().find('.zoomdisplay').text(z + '%'); __z.push(z); };
    $(document).on('click', '.zoomoptionsmenu .zoomin', function () { go(this, 1); }); $(document).on('click', '.zoomoptionsmenu .zoomout', function () { go(this, -1); }); $(document).on('click', '.zoomoptionsmenu .zoomdisplay', function () { go(this, 0); });
    window.__sheet = (id, nm, tabs, done) => { const $c = $(`<div class="dialog characterdialog" data-characterid="${id}"><iframe style="width:100%;height:300px;border:0"></iframe></div>`), v = views[id] = {}; $c.dialog({ title: nm, width: 460, height: 360, position: { my: 'left top', at: 'left+40 top+300', of: window } });
      $c.closest('.ui-dialog').find('.ui-dialog-title').html(`<button class="showpopout btn pictos">|</button>${nm}<button class="editcharacter btn">Edit</button><button class="zoomoptions btn"><span class="pictos">s</span></button><div class="zoomoptionsmenu" style="display: none;"><button class="zoomin">+</button><button class="zoomdisplay">100%</button><button class="zoomout">-</button></div>`);
      setTimeout(() => { const d = $c.find('iframe')[0].contentDocument; d.open(); d.write('<ul class="nav nav-tabs"><li class="active"><a>캐릭터 시트</a></li><li><a>속성 및 능력</a></li></ul><div class="tab-content"><div class="charsheet">시트</div></div>'); d.close(); setTimeout(() => { v.$iframe = $(d.body); }, done); }, tabs); }; });
  const zv = t => p.$eval(tb(t) + ' .zoomdisplay', e => e.textContent), zp = () => p.evaluate(() => localStorage.getItem('r20_sheet_zoom')), scale = t => p.$eval(D(t) + ' iframe', f => (({ style: s }) => [s.zoom, s.transform, s.width].join('|'))(f.contentDocument.querySelector('.tab-content')));
  await gear('마녀의 편지'); await p.click(M + '[data-a="zoomout"]'); ok('배율: 메뉴는 열린 채 숫자가 바뀜', [await p.$eval(M + '.aio-zv', e => e.textContent), await p.$eval('#r20tb-menu', e => e.matches(':popover-open'))], ['90%', true]); await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok('handout zoom is not remembered', [await zv('마녀의 편지'), await zp()], ['90%', null]);
  await p.evaluate(() => __sheet('c2', '키어런', 0, 0)); await p.waitForTimeout(700); await gear('키어런'); await p.click(M + '[data-a="zoomout"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok('sheet zoom remembered', [await zv('키어런'), await zp()], ['90%', '90']);
  await p.evaluate(() => { $('.characterdialog').last().dialog('destroy').remove(); __z.length = 0; __sheet('c3', '셋째', 200, 1200); }); await p.waitForTimeout(900); ok('tab row is there but the sheet is not drawn yet → waits', [await p.$$eval(tb('셋째') + ' .r20tb-tabs button', x => x.length), await zv('셋째'), await p.evaluate(() => __z.length)], [2, '100%', 0]);
  await p.waitForTimeout(1400); ok('then 90% for real · one click · menu stays closed · still 90 remembered', [await zv('셋째'), await scale('셋째'), await p.evaluate(() => __z.join()), await p.$eval(tb('셋째') + ' .zoomoptionsmenu', e => getComputedStyle(e).display), await zp()], ['90%', '0.9||', '90', 'none', '90']);
  // v1.156.1 배율을 바꿔도 시트가 창 폭에 꽉 참 — Roll20 은 처음 누른 때의 폭으로 박아 창을 넓혀도 그대로였다 · 배율 칸은 단추 줄 안에 (겹치지 않게)
  const wide = t => p.$eval(D(t) + ' iframe', f => { const r = f.contentDocument.querySelector('.tab-content').getBoundingClientRect(), b = f.contentDocument.body.getBoundingClientRect(); return [Math.abs(r.left - b.left) <= 1, Math.abs(r.right - b.right) <= 1]; });
  await p.$eval(D('셋째'), d => { d.style.width = '720px'; }); await p.waitForTimeout(100); ok('90% fills the window, also after widening it', await wide('셋째'), [true, true]);
  if (SHOT) { await p.hover(tb('셋째')); await p.locator(tb('셋째')).screenshot({ path: SHOT + '/tbzoom.png' }); }
  await gear('셋째'); await p.click(M + '[data-a="zoomin"]'); await p.click(M + '[data-a="zoomin"]'); await p.waitForTimeout(100); ok('110% fills it too', [await zv('셋째'), await wide('셋째')], ['110%', [true, true]]);
  await p.click(M + '[data-a="zoomdisplay"]'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.evaluate(() => { $('.characterdialog').last().dialog('destroy').remove(); __z.length = 0; __sheet('c4', '넷째', 0, 0); }); await p.waitForTimeout(900);
  ok('back to 100% → next sheet untouched', [await zp(), await zv('넷째'), await p.evaluate(() => __z.length)], ['100', '100%', 0]);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
