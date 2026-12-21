// v1.151.0 핸드아웃 원래 크기는 한 번에 (Ctrl+F · 설정 '모두 원래 크기로' — 제목줄 ↺ 걷음): 열린 핸드아웃 모두 Roll20 이 처음 연 크기로 · 기억한 여는 폭 · 핸드아웃 자리 기억 지움 · 되돌리기 · 창 단추 묶음은 × 옆
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.addStyleTag({ content: '.ui-dialog .ui-dialog-title{width:auto}' });
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('r20_win_rem', 'off'); localStorage.setItem('r20_win_mem', JSON.stringify({ 'handout:h9': { g: { l: 1, t: 1, w: 500, h: 400 } }, 'char:c9': { g: { l: 1, t: 1, w: 500, h: 400 } } }));
    document.body.style.cssText = 'margin:0;height:100vh;background:#3c4a3a';
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff">
        <ul class="tabmenu"><li><a href="#textchat">💬</a></li><li><a href="#journal">📒</a></li></ul><div id="textchat"><div class="content"></div></div><div id="journal"></div></div>
      <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div>`;
    $('#rightsidebar').tabs();
    const mk = (id, a) => ({ id, attributes: a, get: k => a[k] });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([mk('h1', { name: '마녀의 편지' }), mk('h2', { name: '사냥 의뢰' }), mk('h3', { name: '두 번째 편지' })]), characters: coll([mk('c1', { name: '리버트' }), mk('c2', { name: '키어런' })]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    // Roll20 흉내: 창을 열 때마다 새 jQuery UI 창 (폭 420)
    window.__open = (kind, id, title) => { const $c = $(kind === 'char' ? `<div class="dialog characterdialog" data-characterid="${id}"><div style="height:900px">시트</div></div>` : `<div class="dialog" data-handoutid="${id}"><div style="height:300px">글</div></div>`);
      $c.dialog({ title, width: 420, height: 320, position: { my: 'left top', at: 'left+40 top+40', of: window }, close() { $c.dialog('destroy').remove(); } }); };
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  const dlg = t => `.ui-dialog:has(.ui-dialog-title:text-is("${t}"))`;
  const w = t => p.$eval(dlg(t), d => d.offsetWidth);
  const right = t => p.$eval(dlg(t), d => Math.round(d.getBoundingClientRect().right));
  const front = t => p.evaluate(t => { const d = [...document.querySelectorAll('.ui-dialog')].find(x => x.querySelector('.ui-dialog-title')?.textContent === t); $(d).find('.ui-dialog-content').dialog('moveToTop'); }, t);
  const opened = () => p.evaluate(() => JSON.parse(localStorage.getItem('r20_win_open') || '{}'));

  const reset = async () => { await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '>핸드아웃 모두'); await p.waitForTimeout(100); await p.keyboard.press('Enter'); await p.waitForTimeout(250); };
  await p.evaluate(() => __open('handout', 'h2', '사냥 의뢰')); await p.waitForTimeout(500);
  const base = await w('사냥 의뢰');
  ok('처음 연 크기를 Roll20 기본으로 적음', (await opened()).b?.handout?.w, base);
  // v1.151.0: 제목줄 ↺ · 📌 걷음 — 창 단추 묶음(◨)은 × 바로 왼쪽
  ok('핸드아웃 제목줄 → ↺ · 📌 없음', !!(await p.$(dlg('사냥 의뢰') + ' :is(.r20wm-rs, .r20wm-pin)')), false);
  const pos = await p.$eval(dlg('사냥 의뢰'), d => { const r = d.querySelector('.r20wm-win').getBoundingClientRect(), x = d.querySelector('.ui-dialog-titlebar-close').getBoundingClientRect(), gap = x.left - r.right; return [gap >= 0 && gap <= 4, Math.abs(Math.round((r.top + r.bottom) / 2 - (x.top + x.bottom) / 2)) <= 2]; });
  ok('창 단추는 × 바로 왼쪽 (틈 0~4px · 높이 가운데)', pos, [true, true]);
  // 크기를 바꾸면 폭 기억 → 다른 핸드아웃도 그 폭 → '핸드아웃 모두 원래 크기로'(Ctrl+F · 설정) 로 열린 것 모두 원래대로 · 기억 지움
  const edge = await right('사냥 의뢰');
  await p.evaluate(() => { const $c = $('.dialog[data-handoutid="h2"]'); $c.dialog('option', 'width', 700); $c.trigger('dialogresizestop'); }); await p.waitForTimeout(150);
  const big = await w('사냥 의뢰');
  ok('크기 바꿈 → 여는 폭 기억', (await opened()).w?.handout, big);
  await p.evaluate(() => __open('handout', 'h3', '두 번째 편지')); await p.waitForTimeout(500);
  ok('다른 핸드아웃도 그 폭으로', await w('두 번째 편지'), big);
  const edge2 = await right('두 번째 편지');
  await reset();
  ok('모두 원래 크기로 → 열린 핸드아웃 둘 다 원래 폭', [await w('사냥 의뢰'), await w('두 번째 편지')], [base, base]);
  ok('붙임 창은 오른쪽 끝 그대로', await right('두 번째 편지'), edge2);
  ok('기억한 여는 폭 · 핸드아웃 자리 기억 지움 (시트 기억은 그대로)', [(await opened()).w?.handout ?? '없음', Object.keys(await p.evaluate(() => JSON.parse(localStorage.getItem('r20_win_mem'))))], ['없음', ['char:c9']]);
  ok('알림 + 되돌리기', await p.$eval('#aio-toasts', t => [t.textContent.includes('원래 크기'), !!t.querySelector('button')]), [true, true]);
  await p.click('#aio-toasts button:text-is("되돌리기")'); await p.waitForTimeout(150);
  ok('되돌리기 → 그 전 폭 · 기억도', [await w('두 번째 편지'), (await opened()).w?.handout, Object.keys(await p.evaluate(() => JSON.parse(localStorage.getItem('r20_win_mem')))).length], [big, big, 2]);
  await reset();
  await p.click(dlg('두 번째 편지') + ' .ui-dialog-titlebar-close'); await p.click(dlg('사냥 의뢰') + ' .ui-dialog-titlebar-close'); await p.evaluate(() => __open('handout', 'h2', '사냥 의뢰')); await p.waitForTimeout(500);
  ok('다음에 여는 핸드아웃도 원래 크기', [await w('사냥 의뢰'), await right('사냥 의뢰')], [base, edge]);
  // Roll20 단추가 × 옆 자리에 있으면 그 무리를 왼쪽으로 민다
  await p.evaluate(() => __open('handout', 'h1', '마녀의 편지')); await p.waitForTimeout(100);
  await p.evaluate(() => { const bar = [...document.querySelectorAll('.ui-dialog')].find(x => x.textContent.includes('마녀의 편지')).querySelector('.ui-dialog-titlebar');
    bar.insertAdjacentHTML('beforeend', '<button class="btn r20edit" style="position:absolute;right:30px;top:6px;width:40px;height:24px">Edit</button><button class="btn r20show" style="position:absolute;right:74px;top:6px;width:110px;height:24px">Show to Players</button>'); });
  await p.waitForTimeout(900);
  // v1.152.0 머리줄은 flex 한 줄 — Roll20 단추(absolute 였던 것도)는 창 단추 왼쪽에 나란히 · 겹치지 않음
  const lay = await p.$eval(dlg('마녀의 편지'), d => { const r = d.querySelector('.r20wm-win').getBoundingClientRect(), e = d.querySelector('.r20edit').getBoundingClientRect(), s = d.querySelector('.r20show').getBoundingClientRect(); return [e.right <= r.left, s.right <= r.left, s.right <= e.left || e.right <= s.left]; });
  ok('Roll20 단추는 창 단추 왼쪽에 나란히 (겹치지 않음)', lay, [true, true, true]);
  // 그 밖의 Roll20 창에는 창 단추 없음
  await p.evaluate(() => $('<div>설정</div>').dialog({ title: '토큰 설정', width: 300 })); await p.waitForTimeout(400);
  ok('토큰 설정 창 → 창 단추 없음', !(await p.$(dlg('토큰 설정') + ' :is(.r20wm-win, .r20wm-rs, .r20wm-pin)')), true);
  // 캐릭터 시트: × 옆 [◨ ↕] · 왼쪽 ☆ · 좁은 창이면 묶음이 ☆ 뒤에 나란히 (겹치지 않게)
  await p.evaluate(() => __open('char', 'c1', '리버트')); await p.waitForTimeout(400);
  ok('캐릭터 시트 → ↺ 없음 · [◨ ↕] 묶음 · ☆', [!!(await p.$(dlg('리버트') + ' .r20wm-rs')), await p.$eval(dlg('리버트') + ' .r20wm-win', x => x.textContent), !!(await p.$(dlg('리버트') + ' .r20wm-fav'))], [false, '◨↕', true]);
  await front('리버트'); await p.evaluate(() => { const $c = $('.dialog[data-characterid="c1"]'); $c.dialog('option', 'width', 120); $c.trigger('dialogresizestop'); }); await p.waitForTimeout(150);
  ok('좁은 창 → 창 단추가 ☆ 를 가리지 않음', await p.$eval(dlg('리버트'), d => { const r = d.querySelector('.r20wm-win').getBoundingClientRect(), q = d.querySelector('.r20wm-fav').getBoundingClientRect(); return !(q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top); }), true);
  console.log('errors:', errs); await b.close();
})();
