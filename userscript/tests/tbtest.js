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
  await p.addStyleTag({ content: `.ui-dialog-title .broadcastcharacter,.ui-dialog-title .broadcasthandout{position:absolute;top:10px;right:128px}.ui-dialog-title .editcharacter,.ui-dialog-title .edithandout{position:absolute;top:10px;right:78px}.ui-dialog-title .zoomoptions{position:absolute;top:10px;right:40px}.pictos{font-family:monospace}` });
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
  const SEQ = ['.r20tb-name', '.r20tb-tabs', '.r20wm-fav', '.showpopout', '.broadcastcharacter', '.editcharacter', '.zoomoptions', '.r20wm-win', '.ui-dialog-titlebar-close'];
  const seq = await box('리버트', SEQ);
  ok('시트 차례: 이름 < 알약 < ☆ < ⧉ < 👁 < ✎ < 🔍 < [◨ ↕] < ✕ · 겹치지 않고 모두 머리줄 안', [seq.every((x, i) => !i || seq[i - 1][1] <= x[0] + 0.5), seq.every(x => x[2])], [true, true]);
  // 시트 탭 (iframe 안) → 알약
  ok('시트 iframe 안 탭 줄 → 알약 시트 · 개요 · 속성 (탭 줄은 감춤 · 시트 안 탭은 그대로)', await p.$eval(D('리버트'), d => { const f = d.querySelector('iframe').contentDocument; return [[...d.querySelectorAll('.r20tb-tabs button')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')), getComputedStyle(f.querySelector(':scope body > ul.nav-tabs')).display, getComputedStyle(f.querySelector('.charsheet .nav-tabs')).display]; }), [['시트*', '개요', '속성'], 'none', 'flex']);
  await p.click(D('리버트') + ' .r20tb-tabs button:nth-child(2)'); await p.waitForTimeout(80);
  ok('알약 개요 → Roll20 탭을 대신 누름 · 알약 표시도 따라감', [await p.evaluate(() => window.__tab), await p.$$eval(D('리버트') + ' .r20tb-tabs button', bs => bs.map(b => b.getAttribute('aria-checked')))], ['bioinfo', ['false', 'true', 'false']]);
  // Roll20 단추 → 아이콘 (⧉ · 🔍 는 Roll20 Pictos 글자 그대로)
  const ics = t => p.$$eval(tb(t) + ' .ui-dialog-title > .btn', bs => bs.map(b => [b.dataset.r20tbIc || b.className.split(' ')[0], Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height), getComputedStyle(b).fontSize]));
  ok('핸드아웃 ⧉ · 👁 · ✎ · 🔍 모두 22px 아이콘 (👁 ✎ 는 글 숨김 · Pictos 는 13px)', await ics('마녀의 편지'), [['showpopout', 22, 22, '13px'], ['👁', 22, 22, '0px'], ['✎', 22, 22, '0px'], ['zoomoptions', 22, 22, '13px']]);
  await p.evaluate(() => { document.querySelector('.editcharacter').textContent = 'Save Changes'; }); await p.waitForTimeout(300);
  ok('글이 바뀌면(Edit → Save Changes) 아이콘을 풀고 작은 글 칩', await p.$eval('.editcharacter', b => [b.dataset.r20tbIc || '', b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().height), getComputedStyle(b).fontSize]), ['', null, 22, '11px']);
  // 평소엔 흐리게 · 올리면 진하게 (이름 · 알약 · ✕ 는 늘 또렷)
  const op = () => p.$eval(tb('마녀의 편지'), bar => ['.r20tb-name', '.edithandout', '.r20wm-win', '.ui-dialog-titlebar-close'].map(s => getComputedStyle(bar.querySelector(s)).opacity));
  await p.mouse.move(5, 790);
  ok('평소: 단추 흐리게 · 이름 · ✕ 또렷', await op(), ['1', '0.4', '0.4', '0.6']);
  await p.hover(tb('마녀의 편지') + ' .r20tb-name');
  ok('머리줄에 올리면 모두 진하게', await op(), ['1', '1', '1', '0.6']);
  if (SHOT) { await p.mouse.move(5, 790); await p.screenshot({ path: SHOT + '/tb.png', clip: { x: 0, y: 0, width: 1100, height: 540 } }); }
  // v1.154.0 시트 배율 기억: Roll20 단추로 90% 로 줄이면 적어 두고 → 다음에 연 시트는 다 뜬 뒤 그 단추를 대신 눌러 90% · 핸드아웃 배율은 안 적음 · 100% 로 되돌리면 그만
  await p.evaluate(() => { window.__z = []; const set = (m, v) => { m.querySelector('.zoomdisplay').textContent = v + '%'; };
    $(document).on('click', '.zoomoptions', e => $(e.currentTarget).siblings('.zoomoptionsmenu').toggle());
    $(document).on('click', '.zoomoptionsmenu button', e => { const m = e.currentTarget.parentElement, v = parseInt(m.querySelector('.zoomdisplay').textContent, 10); if (e.currentTarget.className === 'zoomout') set(m, v - 5); else if (e.currentTarget.className === 'zoomin') set(m, v + 5); else set(m, 100); __z.push(m.querySelector('.zoomdisplay').textContent); });
    window.__sheet = (id, nm, late) => { const $c = $(`<div class="dialog characterdialog" data-characterid="${id}"><iframe style="width:100%;height:300px;border:0"></iframe></div>`).dialog({ title: nm, width: 460, height: 360, position: { my: 'left top', at: 'left+40 top+300', of: window } });
      $c.closest('.ui-dialog').find('.ui-dialog-title').html(`<button class="showpopout btn pictos">|</button>${nm}<button class="editcharacter btn">Edit</button><button class="zoomoptions btn"><span class="pictos">s</span></button><div class="zoomoptionsmenu" style="display: none;"><button class="zoomin">+</button><button class="zoomdisplay">100%</button><button class="zoomout">-</button></div>`);
      setTimeout(() => { const d = $c.find('iframe')[0].contentDocument; d.open(); d.write('<ul class="nav nav-tabs"><li class="active"><a>캐릭터 시트</a></li><li><a>속성 및 능력</a></li></ul><div class="charsheet">시트</div>'); d.close(); }, late); }; });
  const zv = t => p.$eval(tb(t) + ' .zoomdisplay', e => e.textContent), zp = () => p.evaluate(() => localStorage.getItem('r20_sheet_zoom'));
  await p.click(tb('마녀의 편지') + ' .zoomoptions'); await p.click(tb('마녀의 편지') + ' .zoomout'); await p.waitForTimeout(200); ok('handout zoom is not remembered', [await zv('마녀의 편지'), await zp()], ['95%', null]);
  await p.click(tb('리버트') + ' .zoomoptions'); await p.click(tb('리버트') + ' .zoomout'); await p.click(tb('리버트') + ' .zoomout'); await p.waitForTimeout(200); ok('sheet zoom remembered', [await zv('리버트'), await zp()], ['90%', '90']);
  await p.evaluate(() => { __z.length = 0; __sheet('c2', '키어런', 700); }); await p.waitForTimeout(400); ok('not before the sheet is drawn', await zv('키어런'), '100%');
  await p.waitForTimeout(1300); ok('next sheet opens at 90% · menu stays closed', [await zv('키어런'), await p.evaluate(() => __z.join()), await p.$eval(tb('키어런') + ' .zoomoptionsmenu', e => getComputedStyle(e).display), await zp()], ['90%', '95%,90%', 'none', '90']);
  await p.click(tb('키어런') + ' .zoomoptions'); await p.click(tb('키어런') + ' .zoomdisplay'); await p.waitForTimeout(200); await p.evaluate(() => { $('.characterdialog').last().dialog('destroy').remove(); __z.length = 0; __sheet('c3', '셋째', 0); }); await p.waitForTimeout(900);
  ok('back to 100% → next sheet untouched', [await zp(), await zv('셋째'), await p.evaluate(() => __z.length)], ['100', '100%', 0]);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
