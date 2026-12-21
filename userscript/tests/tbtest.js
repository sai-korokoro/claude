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
  await p.evaluate(() => {
    // 캐릭터 시트: Roll20 탭 줄(ul.nav-tabs) · 제목줄 Edit 단추(absolute)
    const $c = $(`<div class="dialog characterdialog" data-characterid="c1"><ul class="nav nav-tabs"><li class="active"><a href="javascript:void(0)" data-tab="charsheet">Character Sheet</a></li><li><a href="javascript:void(0)" data-tab="bioinfo">Bio &amp; Info</a></li><li><a href="javascript:void(0)" data-tab="attributesabilities">Attributes &amp; Abilities</a></li></ul><div style="height:500px">시트</div></div>`);
    $c.dialog({ title: '리버트', width: 520, height: 420, position: { my: 'left top', at: 'left+20 top+20', of: window } });
    $c.on('click', '.nav-tabs a', function () { $(this).closest('ul').children().removeClass('active'); $(this).parent().addClass('active'); window.__tab = this.dataset.tab; });     // Roll20 탭 흉내 (창 안에 위임)
    $c.closest('.ui-dialog').find('.ui-dialog-titlebar').append('<button class="btn" style="position:absolute;right:40px;top:8px">Edit</button>');
    const $h = $('<div class="dialog" data-handoutid="h1"><div style="height:200px">글</div></div>').dialog({ title: '마녀의 편지', width: 460, height: 280, position: { my: 'left top', at: 'left+600 top+20', of: window } });
    $h.closest('.ui-dialog').find('.ui-dialog-titlebar').append('<button class="btn" style="position:absolute;right:90px;top:8px">Show to Players</button><button class="btn" style="position:absolute;right:30px;top:8px">Edit</button>');
    $('<div>설정</div>').dialog({ title: '토큰 설정', width: 320, height: 160, position: { my: 'left top', at: 'left+600 top+360', of: window } });
  });
  await p.waitForTimeout(500);
  const D = t => `.ui-dialog:has(.ui-dialog-title:text-is("${t}"))`;
  const tb = t => D(t) + ' > .ui-dialog-titlebar';
  ok('세 창 머리줄 모두 28px (Roll20 56px → 28)', await Promise.all(['리버트', '마녀의 편지', '토큰 설정'].map(t => p.$eval(tb(t), e => Math.round(e.getBoundingClientRect().height)))), [28, 28, 28]);
  // 시트 탭 → 알약
  ok('시트 탭 줄 → 제목 옆 알약 Sheet · Bio · Attr (탭 줄은 감춤)', await p.$eval(D('리버트'), d => [[...d.querySelectorAll('.r20tb-tabs button')].map(b => b.textContent + (b.getAttribute('aria-checked') === 'true' ? '*' : '')), d.querySelector('.r20tb-tabs').previousElementSibling.className.includes('ui-dialog-title'), getComputedStyle(d.querySelector('ul.nav-tabs')).display]), [['Sheet*', 'Bio', 'Attr'], true, 'none']);
  await p.click(D('리버트') + ' .r20tb-tabs button:nth-child(2)'); await p.waitForTimeout(80);
  ok('알약 Bio → Roll20 탭을 대신 누름 · 알약 표시도 따라감', [await p.evaluate(() => window.__tab), await p.$$eval(D('리버트') + ' .r20tb-tabs button', bs => bs.map(b => b.getAttribute('aria-checked')))], ['bioinfo', ['false', 'true', 'false']]);
  // Roll20 글 단추 → 아이콘
  const ics = t => p.$$eval(tb(t) + ' > .btn', bs => bs.map(b => [b.dataset.r20tbIc || b.textContent, b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().width)]));
  ok('핸드아웃 Show to Players → 👁 · Edit → ✎ (이름은 읽어 주는 이름 · 22px · 글은 안 보임)', [await ics('마녀의 편지'), await p.$$eval(tb('마녀의 편지') + ' > .btn', bs => bs.map(b => getComputedStyle(b).fontSize + '/' + Math.round(b.getBoundingClientRect().height)))], [[['👁', 'Show to Players', 22], ['✎', 'Edit', 22]], ['0px/22', '0px/22']]);
  await p.evaluate(() => { const e = [...document.querySelectorAll('.ui-dialog-titlebar .btn')].find(b => b.textContent === 'Edit'); e.textContent = 'Save Changes'; }); await p.waitForTimeout(300);
  ok('글이 바뀌면(Edit → Save Changes) 아이콘을 풀고 작은 글 칩', await p.$eval(tb('리버트') + ' > .btn', b => [b.dataset.r20tbIc || '', b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().height), getComputedStyle(b).fontSize]), ['', null, 22, '11px']);
  // 차례: 제목 · 왼쪽 무리 | Roll20 단추 · [◨ ↕] · ✕ — 겹치지 않음
  ok('차례: 제목 < 알약 < ☆ < Roll20 단추 < [◨ ↕] < ✕', await p.$eval(tb('리버트'), bar => ['.ui-dialog-title', '.r20tb-tabs', '.r20wm-fav', '.btn', '.r20wm-win', '.ui-dialog-titlebar-close'].map(s => bar.querySelector(':scope > ' + s).getBoundingClientRect()).every((r, i, a) => !i || a[i - 1].right <= r.left + 0.5)), true);
  // 평소엔 흐리게 · 올리면 진하게 (제목 · 알약 · ✕ 는 늘 또렷)
  const op = () => p.$eval(tb('마녀의 편지'), bar => ['.ui-dialog-title', '.btn', '.r20wm-win', '.ui-dialog-titlebar-close'].map(s => getComputedStyle(bar.querySelector(':scope > ' + s)).opacity));
  await p.mouse.move(5, 790);
  ok('평소: 단추 흐리게 · 제목 · ✕ 또렷', await op(), ['1', '0.35', '0.35', '0.6']);
  await p.hover(tb('마녀의 편지') + ' > .ui-dialog-title');
  ok('머리줄에 올리면 모두 진하게', await op(), ['1', '1', '1', '0.6']);
  if (SHOT) { await p.mouse.move(5, 790); await p.screenshot({ path: SHOT + '/tb.png', clip: { x: 0, y: 0, width: 1100, height: 540 } }); }
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
