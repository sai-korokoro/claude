// v1.139 일괄 편집기 4-2: 페이지 폴더 보기(탐색기) — 지금 폴더만 · 왼쪽 폴더 나무 · ← → ↑ · 칸(크기 · 표시) · 정렬
// 오른쪽 클릭(열기 · 플레이어를 여기로 · 보관 · 폴더로 옮기기 · 폴더 지우기) · Ctrl+X/V 로 옮기기 · 복사는 막음 · Ctrl+Z · 펼쳐 보기 전환 · 저장(path)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let confirmMsg = ''; p.on('dialog', d => { confirmMsg += d.message().replace(/\s+/g, ' ') + ' / '; d.accept(); });
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div>';
    window.__w = []; window.__fb = [];
    const F1 = '-Mfolder000000000inse', F2 = '-Mfolder000000000cocx', F3 = '-Mfolder000000000subb', F4 = '-Mfolder000000000empt';
    window.__F = { F1, F2, F3, F4 };
    // 가짜 Roll20 저장소: pageFolders (하위 폴더는 path 칸)
    const DB = { pageFolders: { [F1]: { id: F1, name: '인세인', placement: 0 }, [F2]: { id: F2, name: 'COC, 영미룰', placement: 1 }, [F3]: { id: F3, name: '부록', placement: 0, path: `,${F2},` }, [F4]: { id: F4, name: '빈 폴더', placement: 2 } } };
    let k = 0;
    const ref = path => {
      const parts = path.split('/').filter(Boolean).slice(1);       // 앞의 캠페인 경로는 뺀다
      const get = () => parts.reduce((o, x) => o?.[x], DB);
      const r = {
        once: () => Promise.resolve({ val: () => JSON.parse(JSON.stringify(get() ?? null)) }),
        push: () => ({ key: '-Mnewfolder00000000' + (++k) }),
        set: v => { __fb.push('set ' + parts.slice(1).join('/').replace(/-M\w+/g, x => x.slice(-4)) + ' ' + JSON.stringify(v).replace(/-M\w+/g, x => x.slice(-4))); let o = DB; parts.slice(0, -1).forEach(x => o = o[x] ||= {}); o[parts.at(-1)] = v; return Promise.resolve(); },
        update: v => { __fb.push('update ' + parts.slice(1).join('/').replace(/-M\w+/g, x => x.slice(-4)) + ' ' + JSON.stringify(v).replace(/-M\w+/g, x => x.slice(-4))); Object.assign(get(), v); return Promise.resolve(); },
        remove: () => { __fb.push('remove ' + parts.slice(1).join('/').replace(/-M\w+/g, x => x.slice(-4))); let o = DB; parts.slice(0, -1).forEach(x => o = o?.[x]); if (o) delete o[parts.at(-1)]; return Promise.resolve(); },
        limitToFirst: () => r };
      return r;
    };
    window.campaign_storage_path = '/campaign-77'; window.firebase = { database: () => ({ ref }) };
    const M = (a, coll) => { const m = { id: a.id, attributes: a, get: k2 => a[k2], set() {}, on() {}, off() {}, save(o) { Object.assign(a, o); __w.push(a.name + ':' + Object.entries(o).map(([x, v]) => x + '=' + String(v).replace(/-M\w+/g, y => y.slice(-4))).join(',')); }, destroy() { __w.push('x:' + a.name); coll.models.splice(coll.models.indexOf(m), 1); } }; return m; };
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f) });
    const pages = coll([]);
    const P = (id, name, path, placement) => pages.models.push(M({ id, name, path, placement, width: 25, height: 25, showgrid: true, background_color: '#ffffff', archived: false }, pages));
    P('pA', '화면조정', ',', 0); P('pB', '타로카드', ',', 1);
    P('i1', '[인세인] 1', `,${F1},`, 0); P('i2', '[인세인] 2', `,${F1},`, 1);
    P('c1', '[coc] 1인', `,${F2},`, 0); P('s1', '[coc] 부록', `,${F2},${F3},`, 0);
    window.Campaign = { attributes: {}, get: x => x === 'playerpageid' ? (window.__pp || 'pA') : '[]', save(o) { if (o.playerpageid) window.__pp = o.playerpageid; }, switchPageById(id) { window.__sw = id; }, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages, players: coll([]), activePage: () => pages.models[0] };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 77;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  // v1.125: 확인 창은 aioAsk <dialog> — 뜨면 내용을 적고 [확인 쪽] 단추를 누른다
  await p.evaluate(() => new MutationObserver(() => { const d = document.querySelector('dialog#aio-ask[open]'); if (d && !d.__seen) { d.__seen = 1; window.__ask = (window.__ask || '') + d.querySelector('.bd').textContent.replace(/\s+/g, ' ') + ' / '; d.querySelector('.ft button:last-child').click(); } }).observe(document.body, { childList: true }));
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  let pass = 0, fail = 0;
  await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '10px', top: '10px', width: '1000px', height: '600px' }); });
  const W = ms => p.waitForTimeout(ms || 150);
  await p.click('#r20be .r20be-tabs button:text-is("페이지")'); await W(400);
  // v1.141: 페이지는 아이콘이 기본 → 보기 ▾ › 자세히
  ok('pages default: icons', await p.$$eval('#r20be .r20be-tree .r20be-tile', x => x.length > 0), true);
  await p.click('#r20be .r20be-addr button:has-text("보기")'); await p.click('#r20be .r20be-ctx:popover-open button:has(span:text-is("자세히"))'); await W();
  ok('look remembered', await p.evaluate(() => localStorage.getItem('r20be_look_pages')), 'detail');
  const names = () => p.$$eval('#r20be .r20be-tree .r20be-row', rs => rs.map(r => r.querySelector('.r20be-nm span').textContent));
  const row = name => `#r20be .r20be-tree .r20be-row:has(.r20be-nm span:text-is("${name}"))`;
  const crumb = () => p.$eval('#r20be .r20be-crumb', e => e.textContent);
  const menu = () => p.$$eval('#r20be .r20be-ctx:popover-open > *', xs => xs.map(x => x.matches('.aio-cap') ? '[' + x.textContent + ']' : x.matches('.sep') ? '-' : (x.querySelector(':scope > button').disabled ? '(' : '') + x.querySelector(':scope > button span').textContent + (x.querySelector(':scope > button').disabled ? ')' : '')));
  const pick = async label => { await p.click(`#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-is("${label}"))`); await W(); };

  ok('root: folders then pages', await names(), ['인세인', 'COC, 영미룰', '빈 폴더', '화면조정', '타로카드']);
  ok('header', await p.$$eval('#r20be .r20be-lh button', bs => bs.map(x => x.textContent)), ['이름', '크기', '표시']);
  ok('cells', await p.$eval(row('화면조정'), r => [r.querySelector('.r20be-kd').textContent, r.querySelector('.r20be-meta').textContent]), ['25×25', '▶ 플레이어']);
  ok('folder count', await p.$eval(row('COC, 영미룰') + ' .r20be-kd', e => e.textContent), '폴더 2');
  ok('tree: nested page folders', await p.$$eval('#r20be .r20be-ntree .r20be-nrow', rs => rs.map(r => r.textContent.trim())), ['페이지', '인세인', 'COC, 영미룰', '부록', '빈 폴더']);
  await p.dblclick(row('COC, 영미룰')); await W();
  ok('enter folder', [await names(), await crumb()], [['부록', '[coc] 1인'], '페이지›COC, 영미룰']);
  await p.dblclick(row('부록')); await W();
  ok('enter subfolder', [await names(), await crumb()], [['[coc] 부록'], '페이지›COC, 영미룰›부록']);
  await p.click('#r20be .r20be-addr [aria-label="위 폴더"]'); await p.click('#r20be .r20be-addr [aria-label="위 폴더"]'); await W();
  ok('up to root', await crumb(), '페이지');

  // 오른쪽 클릭: 페이지 · 폴더 · 빈 곳
  await p.click(row('타로카드'), { button: 'right' }); await W();
  ok('page menu', (await menu()).join(' / '), '[타로카드] / 이 페이지 열기 (GM 만) / ▶ 플레이어를 여기로 / - / 이름 바꾸기 / 보관 / 폴더로 옮기기 / 잘라내기 / - / 삭제');
  await pick('▶ 플레이어를 여기로');
  ok('player moved now', [await p.evaluate(() => window.__pp), await p.$eval(row('타로카드') + ' .r20be-meta', e => e.textContent)], ['pB', '▶ 플레이어']);
  await p.click(row('타로카드'), { button: 'right' }); await pick('이 페이지 열기 (GM 만)');
  ok('open page (GM)', await p.evaluate(() => window.__sw), 'pB');
  await p.click(row('타로카드'), { button: 'right' }); await pick('보관');
  ok('archived', await p.$eval(row('타로카드') + ' .r20be-meta', e => e.textContent), '▶ 플레이어 · 보관');
  await p.focus(row('타로카드') + ' .r20be-nm'); await p.keyboard.press('Control+z'); await W();
  ok('undo archive', await p.$eval(row('타로카드') + ' .r20be-meta', e => e.textContent), '▶ 플레이어');
  await p.click(row('인세인'), { button: 'right' }); await W();
  ok('folder menu', (await menu()).join(' / '), '[인세인] / 열기 / 새 하위 폴더 / - / 이름 바꾸기 / 폴더로 옮기기 / 안의 페이지 모두 고르기 / - / 폴더 지우기 (안은 위로)');
  await p.keyboard.press('Escape'); await W();
  await p.mouse.click(300, 520, { button: 'right' }); await W();
  ok('empty menu', (await menu()).join(' / '), '[페이지] / 새 폴더 / - / 정렬 / 모두 고르기');
  await p.keyboard.press('Escape'); await W();

  // 잘라내기 → 폴더에 붙여넣기 · 복사는 막음
  await p.click(row('화면조정')); await p.keyboard.press('Control+c'); await W();
  ok('copy blocked', (await p.$$eval('#aio-toasts > *', ts => ts.map(t => t.textContent).join(' | '))).includes('페이지 복사는 아직 안 돼요'), true);
  await p.keyboard.press('Control+x'); await W();
  await p.dblclick(row('빈 폴더')); await W();
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+v'); await W();
  ok('cut → paste into folder', await names(), ['화면조정']);
  await p.click('#r20be .r20be-addr [aria-label="위 폴더"]'); await W();
  // 폴더 지우기 → 되돌리기 (지운 폴더 기록도 되돌림)
  await p.click(row('인세인'), { button: 'right' }); await pick('폴더 지우기 (안은 위로)'); await W(300);
  ok('folder removed, pages up', await names(), ['COC, 영미룰', '빈 폴더', '[인세인] 1', '[인세인] 2', '타로카드']);
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+z'); await W();
  ok('undo folder delete', await names(), ['인세인', 'COC, 영미룰', '빈 폴더', '타로카드']);

  // 정렬
  await p.click('#r20be .r20be-lh button[data-sort="name"]'); await W();
  ok('sort (folders first · ko: 한글 먼저)', await names(), ['빈 폴더', '인세인', 'COC, 영미룰', '타로카드']);

  // v1.142 트리에서 폴더 끌기 (하위 폴더를 적을 수 있는 방): 가운데 = 안 · 위 = 앞
  const ntree = () => p.$$eval('#r20be .r20be-ntree .r20be-nrow', rs => rs.map(r => '·'.repeat(+r.getAttribute('aria-level') - 1) + r.querySelector('.r20be-nn > span').textContent));
  const nrow = name => `#r20be .r20be-ntree .r20be-nrow:has(.r20be-nn > span:text-is("${name}"))`;
  await p.dragAndDrop(nrow('빈 폴더'), nrow('인세인'), { targetPosition: { x: 40, y: 13 } }); await W();
  ok('page folder into folder', await ntree(), ['페이지', '·인세인', '··빈 폴더', '·COC, 영미룰', '··부록']);
  await p.dragAndDrop(nrow('빈 폴더'), nrow('인세인'), { targetPosition: { x: 40, y: 2 } }); await W();
  ok('page folder before folder', await ntree(), ['페이지', '·빈 폴더', '·인세인', '·COC, 영미룰', '··부록']);
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z'); await W();
  ok('undo', await ntree(), ['페이지', '·인세인', '·COC, 영미룰', '··부록', '·빈 폴더']);

  // 저장: 옮긴 페이지 path · 지우지 않은 폴더 기록
  await p.evaluate(() => { __w.length = 0; __fb.length = 0; });
  await p.keyboard.press('Control+s'); await W(900);
  ok('saved page path', (await p.evaluate(() => __w.join(' ‖ '))).includes('화면조정:path=,empt,'), true);
  ok('no folder record removed', (await p.evaluate(() => __fb.join(' ‖ '))).includes('remove'), false);
  if (SHOT) await p.screenshot({ path: SHOT + '-pages.png', clip: { x: 10, y: 10, width: 1000, height: 600 } });
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
