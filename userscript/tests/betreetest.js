// v1.141 일괄 편집기: 왼쪽 폴더 트리(고정 · 폭 조절 · 전체 접기 · 끌어 놓기 · 나란히 보기에서도) · v1.142 트리에서 폴더 차례 · 안으로 옮기기 · 보기 ▾(아이콘 크기 · 타일 · 자세히 · 트리 · 미리 보기 창 · 표시 · 정렬)
// 주소 줄 한 줄 · 캐릭터 미리보기 그림 = 정보 세 줄 높이 · 최대화하면 Roll20 도구 줄 안쪽(« 단추)도 숨김
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.route(/files\.d20\.io/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#89a"/></svg>' }));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div class="master-toolbar-outer" style="position:fixed;left:0;top:300px;z-index:20000"><button id="tbfold" style="visibility:visible">«</button></div>';
    const BL = {};
    const M = (id, a, blobs = {}) => { BL[id] = blobs; return { id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), on() {}, off() {}, destroy() {},
      _getLatestBlob(f, cb) { setTimeout(() => cb(BL[id][f] ?? ''), 5); }, updateBlobs(o) { Object.assign(BL[id], o); } }; };
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f),
      create: o => { const m = M('new' + arr.length, { ...o }); arr.push(m); return m; } });
    const H = [['h1', '편지'], ['h2', '지도 둘'], ['h3', '지도 열'], ['h5', '밖 핸드아웃']].map(([id, name]) => M(id, { name, inplayerjournals: '', archived: false }, { notes: '<p>' + name + '</p>', gmnotes: '' }));
    const C = [['c1', '미오'], ['c2', '하루카']].map(([id, name]) => M(id, { name, inplayerjournals: '', archived: false, avatar: 'https://files.d20.io/images/' + id + '/thumb.png' }, { bio: '<p>소개</p>', gmnotes: '' }));
    const jf = JSON.stringify([{ n: '1장', i: ['h1', { n: '지도', i: ['h3', 'h2'], id: 'f2' }, 'c1'], id: 'f1' }, { n: 'NPC', i: ['c2'], id: 'f3' }, 'h5']);
    const T = [['t1', '빗소리'], ['t2', '칼날']].map(([id, title]) => M(id, { title, volume: 50, loop: false, tags: '', playing: false }));
    const jb = JSON.stringify([{ n: '━ 분위기 ━', i: [], id: 'g0' }, { n: '잔잔', i: ['t1'], id: 'g1' }, { n: '전투', i: ['t2'], id: 'g2' }]);
    window.Campaign = { get: k => k === 'journalfolder' ? jf : k === 'jukeboxfolder' ? jb : null, save(o) { if (o.jukeboxfolder) window.__jb = o.jukeboxfolder; }, on() {},
      handouts: coll(H), characters: coll(C), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll(T) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 77;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); });
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be.r20be-show');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '20px', top: '20px', width: '1100px', height: '640px' }); });
  const W = ms => p.waitForTimeout(ms || 120);
  const names = () => p.$$eval('#r20be .r20be-tree .r20be-row', rs => rs.map(r => r.querySelector('.r20be-nm span, .r20be-tn')?.firstChild.textContent));
  const row = name => `#r20be .r20be-tree .r20be-row:has(:is(.r20be-nm span, .r20be-tn):text-is("${name}"))`;
  const nrow = name => `#r20be .r20be-ntree .r20be-nrow:has(.r20be-nn > span:text-is("${name}"))`;
  const ntree = () => p.$$eval('#r20be .r20be-ntree .r20be-nrow', rs => rs.map(r => '·'.repeat(+r.getAttribute('aria-level') - 1) + r.textContent.trim() + (r.classList.contains('on') ? '*' : '')));
  const crumb = () => p.$eval('#r20be .r20be-crumb', e => e.textContent);
  const menu = () => p.$$eval('#r20be .r20be-ctx:popover-open > *', xs => xs.map(x => x.matches('.sep') ? '-' : x.querySelector(':scope > button span').textContent));
  const view = async label => { await p.click('#r20be .r20be-addr button[aria-haspopup="menu"]:has-text("보기")'); await W(60); if (label) { await p.click(`#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-matches("^(✓ )?${label}$"))`); await W(); } };

  // ── 틀: 주소 줄 한 줄 · 왼쪽 트리 · 목록 · 미리보기 ──
  ok('one row: no tools row', await p.$$eval('#r20be .r20be-tools', x => x.length), 0);
  ok('address row is one line', await p.$eval('#r20be .r20be-addr', e => Math.round(e.getBoundingClientRect().height)), 39);
  ok('address buttons', await p.$$eval('#r20be .r20be-addr > button:not([hidden])', bs => bs.map(b => b.textContent.trim())), ['←', '→', '↑', '⇆ 나란히', '보기 ▾', '새로 만들기']);
  ok('columns: tree · list · pane', await p.$$eval('#r20be .r20be-body > .r20be-col:not([hidden])', cs => cs.map(c => c.classList[1])), ['nav', 'tree', 'pane']);
  ok('tree rows', await ntree(), ['저널*', '·1장', '··지도', '·NPC']);
  ok('fold icon button shown (nested)', await p.$eval('#r20be .r20be-nh button', b => [b.getAttribute('aria-label'), !!b.querySelector('svg'), b.hidden]), ['폴더 전체 접기', true, false]);

  // 누르면 그 폴더 안 · ▸ 접기 · 전체 접기 · 맨 위 줄
  await p.click(nrow('지도') + ' .r20be-nn'); await W();
  ok('tree click → folder', [await crumb(), await names()], ['저널›1장›지도', ['지도 열', '지도 둘']]);
  ok('tree marks current', (await ntree()).filter(x => x.endsWith('*')), ['··지도*']);
  await p.click(nrow('1장') + ' [data-act="ntoggle"]'); await W();
  ok('toggle collapses', await ntree(), ['저널', '·1장', '·NPC']);
  await p.click(nrow('1장') + ' [data-act="ntoggle"]'); await W();
  await p.click('#r20be .r20be-nh button'); await W();
  ok('전체 접기', await ntree(), ['저널', '·1장', '·NPC']);
  await p.click(nrow('저널') + ' .r20be-nn'); await W();
  ok('root row', [await crumb(), await names()], ['저널', ['1장', 'NPC', '밖 핸드아웃']]);

  // 폭 조절 (경계 · ←/→ 키) · 기억
  const w0 = await p.$eval('#r20be .r20be-col.nav', c => c.getBoundingClientRect().width);
  await p.focus('#r20be .r20be-col.nav > .r20be-split'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await W();
  ok('tree width +40', Math.round(await p.$eval('#r20be .r20be-col.nav', c => c.getBoundingClientRect().width) - w0), 40);
  ok('tree width saved', await p.evaluate(() => +localStorage.getItem('r20be_nav_w')), Math.round(w0 + 40));
  ok('split label', await p.$eval('#r20be .r20be-col.nav > .r20be-split', s => s.getAttribute('aria-label')), '폴더 트리 폭 조절');

  // 끌어서 트리 폴더로
  await p.dragAndDrop(row('밖 핸드아웃'), nrow('NPC')); await W();
  ok('drag onto tree folder', await names(), ['1장', 'NPC']);
  await p.click(nrow('NPC') + ' .r20be-nn'); await W();
  ok('moved into NPC', await names(), ['하루카', '밖 핸드아웃']);
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+z'); await W();
  ok('undo drag', await names(), ['하루카']);
  await p.click(nrow('저널') + ' .r20be-nn'); await W();
  // 목록 줄 → 목록의 폴더 줄 (안으로) · 폴더 미리보기 칸의 카드 → 다른 폴더 칸 (끌어 놓기 공용 틀 dndBind)
  await p.dragAndDrop(row('밖 핸드아웃'), row('NPC')); await W();
  ok('list row onto list folder', await names(), ['1장', 'NPC']);
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+z'); await W();
  await p.click(row('1장')); await W(200);
  const fsec = () => p.$$eval('#r20be .r20be-fsec', ss => ss.map(s => s.dataset.fid + ':' + [...s.querySelectorAll('.r20be-tile')].map(x => x.dataset.id).join()));
  ok('folder view sections (지도 접힘)', await fsec(), ['f1:h1,c1', 'f2:']);
  await p.dragAndDrop('#r20be .r20be-fsec[data-fid="f1"] .r20be-tile[data-id="h1"]', '#r20be .r20be-fsec[data-fid="f2"] header'); await W();
  ok('tile into folded section → 펼침', await fsec(), ['f1:c1', 'f2:h3,h2,h1']);
  await p.dragAndDrop('#r20be .r20be-fsec[data-fid="f2"] .r20be-tile[data-id="h1"]', '#r20be .r20be-fsec[data-fid="f1"] .r20be-tile[data-id="c1"]'); await W();
  ok('tile back before 미오', await fsec(), ['f1:h1,c1', 'f2:h3,h2']);
  await p.click('#r20be .r20be-nh button'); await p.click(nrow('저널') + ' .r20be-nn'); await W();

  // v1.142 트리에서 폴더 끌기: 줄 위 1/4 = 앞 · 가운데 = 안 · 아래 1/4 = 뒤 (선 · 테두리로 표시)
  const at = { top: { x: 40, y: 2 }, mid: { x: 40, y: 13 }, bot: { x: 40, y: 24 } };
  const hover = async (src, dst, pos) => { await p.hover(src); await p.mouse.down(); await p.hover(dst, { position: pos }); await p.hover(dst, { position: pos }); };
  await p.click(nrow('1장') + ' [data-act="ntoggle"]'); await W();      // 1장 펼침 (지도 보임)
  ok('folder rows draggable · root not', await p.$$eval('#r20be .r20be-ntree .r20be-nrow', rs => rs.map(r => r.draggable)), [false, true, true, true]);
  await hover(nrow('NPC'), nrow('1장'), at.top);
  ok('top quarter shows a line above', await p.$eval(nrow('1장'), r => r.className.match(/drop-\w+/)?.[0]), 'drop-before');
  if (SHOT) await p.screenshot({ path: SHOT + '-dragtree.png', clip: { x: 20, y: 20, width: 560, height: 260 } });
  await p.mouse.up(); await W();
  ok('NPC before 1장', await ntree(), ['저널*', '·NPC', '·1장', '··지도']);
  await p.dragAndDrop(nrow('NPC'), nrow('1장'), { targetPosition: at.mid }); await W();
  ok('NPC into 1장 (middle = at the end)', await ntree(), ['저널*', '·1장', '··지도', '··NPC']);
  ok('list follows', await names(), ['1장', '밖 핸드아웃']);
  await p.dragAndDrop(nrow('NPC'), nrow('지도'), { targetPosition: at.top }); await W();
  ok('NPC before 지도 (inside 1장)', await ntree(), ['저널*', '·1장', '··NPC', '··지도']);
  await p.dragAndDrop(nrow('NPC'), nrow('지도'), { targetPosition: at.bot }); await W();
  ok('NPC after 지도 (bottom)', await ntree(), ['저널*', '·1장', '··지도', '··NPC']);
  await p.dragAndDrop(nrow('NPC'), nrow('저널'), { targetPosition: at.mid }); await W();
  ok('NPC back to the top level', await ntree(), ['저널*', '·1장', '··지도', '·NPC']);
  await p.dragAndDrop(nrow('1장'), nrow('지도'), { targetPosition: at.mid }); await W();
  ok('no drop into own subfolder', await ntree(), ['저널*', '·1장', '··지도', '·NPC']);
  await p.focus('#r20be .r20be-tree'); for (let i = 0; i < 5; i++) await p.keyboard.press('Control+z'); await W();
  ok('undo folder moves', await ntree(), ['저널*', '·1장', '··지도', '·NPC']);

  // ── 보기 ▾ ──
  await view();
  ok('view menu (journal)', await menu(), ['큰 아이콘', '보통 아이콘', '작은 아이콘', '타일', '✓ 자세히', '-', '✓ 폴더 트리', '✓ 미리 보기 창', '-', '표시', '정렬']);
  ok('checked items are menuitemcheckbox', await p.$$eval('#r20be .r20be-ctx:popover-open [role=menuitemcheckbox][aria-checked=true] span', s => s.map(x => x.textContent)), ['✓ 자세히', '✓ 폴더 트리', '✓ 미리 보기 창', '✓ 전체']);
  await p.keyboard.press('Escape'); await W();
  await view('큰 아이콘');
  ok('big icons', await p.$eval('#r20be .r20be-tree', t => [t.classList.contains('r20be-icons'), t.style.getPropertyValue('--be-icon'), t.querySelectorAll('.r20be-tile').length]), [true, '112px', 3]);
  ok('folder tile has folder icon · no group header in a folder', await p.$eval('#r20be .r20be-tree', t => [!!t.querySelector('.r20be-tile .r20be-pic svg'), t.querySelectorAll('.r20be-igh').length]), [true, 0]);
  ok('look saved per tab', await p.evaluate(() => localStorage.getItem('r20be_look_journal')), 'big');
  await view('작은 아이콘');
  ok('small icons', await p.$eval('#r20be .r20be-tree', t => t.style.getPropertyValue('--be-icon')), '56px');
  await view('타일');
  ok('tiles: name + kind line, side by side', await p.$eval('#r20be .r20be-tree', t => [t.classList.contains('r20be-tiles'), t.querySelector('.r20be-tn small')?.textContent, getComputedStyle(t.querySelector('.r20be-tl')).flexDirection]), [true, '폴더 · 3개', 'row']);
  await p.dblclick(row('1장') + ' .r20be-tl'); await W();
  ok('dblclick folder tile enters', await crumb(), '저널›1장');
  if (SHOT) await p.screenshot({ path: SHOT + '-tiles.png', clip: { x: 20, y: 20, width: 1100, height: 640 } });
  await view('자세히');

  // 표시 ▸ (거르기는 보기 단추에 보임)
  await view(); await p.hover('#r20be .r20be-ctx:popover-open .r20be-mi.sub:has(span:text-is("표시")) > button'); await W(60);
  await p.click('#r20be .r20be-ctx:popover-open .r20be-subm button:has(span:text-is("캐릭터만"))'); await W();
  ok('filter: label on view button', [await p.$eval('#r20be .r20be-addr button[aria-haspopup="menu"]:has-text("보기")', b => [b.textContent.trim(), b.classList.contains('on')]), await names()], [['보기 · 캐릭터만 ▾', true], ['미오', '하루카']]);
  await view(); await p.hover('#r20be .r20be-ctx:popover-open .r20be-mi.sub:has(span:text-is("표시")) > button'); await W(60);
  await p.click('#r20be .r20be-ctx:popover-open .r20be-subm button:has(span:text-is("전체"))'); await W();

  // 미리 보기 창 끄기 → 목록이 넓어짐 · 열면 다시 켜짐
  await view('미리 보기 창');
  ok('pane hidden · list fills', await p.evaluate(() => [getComputedStyle(document.querySelector('#r20be .r20be-col.pane')).display, Math.round(document.querySelector('#r20be .r20be-col.tree').getBoundingClientRect().right) === Math.round(document.querySelector('#r20be .r20be-body').getBoundingClientRect().right)]), ['none', true]);
  ok('pane pref saved', await p.evaluate(() => localStorage.getItem('r20be_pvpane')), 'false');
  await p.dblclick(row('편지') + ' .r20be-nm'); await W(250);
  ok('open brings pane back', [await p.$eval('#r20be .r20be-col.pane', c => getComputedStyle(c).display), await p.evaluate(() => localStorage.getItem('r20be_pvpane'))], ['flex', 'true']);

  // 폴더 트리 끄기 · 켜기
  await view('폴더 트리');
  ok('tree hidden', await p.$eval('#r20be .r20be-col.nav', c => [c.hidden, getComputedStyle(c).display]), [true, 'none']);
  await view('폴더 트리');
  ok('tree back', await p.$eval('#r20be .r20be-col.nav', c => c.hidden), false);

  // 캐릭터 미리보기: 그림 높이 = 이름 · 보이는 사람 · 위치 세 줄
  await p.click(row('미오') + ' .r20be-nm'); await W(300);
  ok('portrait = three rows', await p.$eval('#r20be .r20be-pvi', e => { const i = e.querySelector('.r20be-pvt img').getBoundingClientRect(), d = e.querySelector('dl').getBoundingClientRect(); return [Math.round(i.height), Math.round(d.height), Math.round(i.top - d.top)]; }), [60, 60, 0]);
  if (SHOT) await p.screenshot({ path: SHOT + '-char.png', clip: { x: 20, y: 20, width: 1100, height: 640 } });

  // ── 나란히 보기에서도 트리 ──
  await p.click('#r20be .r20be-addr button:has-text("나란히")'); await W(200);
  ok('duo: tree stays', await p.$eval('#r20be .r20be-col.nav', c => getComputedStyle(c).display !== 'none'), true);
  ok('duo: badges', await p.$$eval('#r20be .r20be-ntree .r20be-nno', bs => bs.map(x => x.closest('.r20be-nrow').querySelector('.r20be-nn > span').textContent + x.textContent)), ['1장1', '지도2']);
  await p.click('#r20be .r20be-dcol[data-c="1"] .r20be-dlist'); await W();
  await p.click(nrow('NPC') + ' .r20be-nn'); await W(150);
  ok('tree click → current column', await p.$$eval('#r20be .r20be-dcol', cs => cs.map(c => c.querySelector('.r20be-dpick span').textContent + (c.classList.contains('act') ? '*' : ''))), ['1장', 'NPC*']);
  await view();
  ok('duo view menu: tree only', await menu(), ['✓ 폴더 트리']);
  await p.keyboard.press('Escape'); await W();
  if (SHOT) await p.screenshot({ path: SHOT + '-duo.png', clip: { x: 20, y: 20, width: 1100, height: 640 } });
  await p.click('#r20be .r20be-addr button:has-text("나란히 보기")'); await W();

  // ── 배경음악: 한 층 — 전체 닫기 없음 · 새 플레이리스트 · 보기에 보기 방식 없음 ──
  await p.click('#r20be .r20be-tabs button:text-is("배경음악")'); await W(200);
  ok('bgm tree', await ntree(), ['배경음악*', '·잔잔1', '·전투1']);
  ok('bgm: no fold · new playlist', [await p.$eval('#r20be .r20be-nh', h => [h.firstChild.textContent, h.querySelector('button').hidden]), await p.$eval('#r20be .r20be-addr button:has-text("새 플레이리스트")', b => b.getAttribute('aria-haspopup'))], [['재생목록', true], 'false']);
  await view();
  ok('bgm view menu', await menu(), ['✓ 폴더 트리', '✓ 미리 보기 창', '-', '정렬']);
  await p.keyboard.press('Escape'); await W();
  // 재생목록 차례 (구분선도 끌기) · 다른 재생목록 안으로는 안 됨 (한 층)
  const bgmTree = () => p.$$eval('#r20be .r20be-ntree > *', xs => xs.map(x => x.matches('.r20be-nlab') ? '[' + x.textContent + ']' : x.querySelector('.r20be-nn > span').textContent));
  ok('separator draggable', await p.$eval('#r20be .r20be-nlab', x => x.draggable), true);
  await p.dragAndDrop(nrow('전투'), nrow('잔잔'), { targetPosition: at.mid }); await W();
  ok('playlist middle = before/after only (no nesting)', await bgmTree(), ['배경음악', '[━ 분위기 ━]', '잔잔', '전투']);
  await p.dragAndDrop(nrow('전투'), nrow('잔잔'), { targetPosition: at.top }); await W();
  ok('playlist reordered', await bgmTree(), ['배경음악', '[━ 분위기 ━]', '전투', '잔잔']);
  await p.dragAndDrop('#r20be .r20be-nlab', nrow('전투'), { targetPosition: at.bot }); await W();
  ok('separator moved', await bgmTree(), ['배경음악', '전투', '[━ 분위기 ━]', '잔잔']);
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+s'); await W(1200);
  ok('saved playlist order', await p.evaluate(() => JSON.parse(window.__jb || '[]').map(x => x.n)), ['전투', '━ 분위기 ━', '잔잔']);
  if (SHOT) await p.screenshot({ path: SHOT + '-bgm.png', clip: { x: 20, y: 20, width: 1100, height: 640 } });

  // 매크로 탭: 트리 없음
  await p.click('#r20be .r20be-tabs button:text-is("매크로")'); await W(200);
  ok('macros: no tree', await p.$eval('#r20be .r20be-col.nav', c => c.hidden), true);

  // ── 최대화: Roll20 도구 줄 안쪽(접기 « 단추)도 숨김 ──
  ok('toolbar button visible before', await p.$eval('#tbfold', e => getComputedStyle(e).visibility), 'visible');
  await p.click('#r20be .r20be-max'); await W(200);
  ok('maxed hides toolbar fold button', await p.$eval('#tbfold', e => getComputedStyle(e).visibility), 'hidden');
  await p.click('#r20be .r20be-max'); await W(200);
  ok('restored shows it', await p.$eval('#tbfold', e => getComputedStyle(e).visibility), 'visible');

  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', fail ? ['fail ' + fail] : errs); await b.close();
})();
