// v1.135 일괄 편집기 탐색기 1단계: 왼쪽 탐색 칸(갈래 · 저널 폴더 나무) · 주소 줄(← → ↑ · 경로) · 지금 폴더만 보이는 목록(폴더 먼저 · 보기 정렬)
// 고르기(그냥 · Ctrl · Shift · Ctrl+A · 빈 곳) · 체크 칸 숨김 설정 · 두 번 누르기 = 열기(폴더 들어가기 · 편집 칸) · 한 번 = 미리보기
// 키보드(↑↓ Enter F2 Del Backspace Alt+← → ↑ Esc) · 찾기 = 저널 전체 · 새로 만들기 = 지금 폴더 · 끌어서 왼쪽 폴더로 · 저장 뒤에도 지금 폴더
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="textchat-input"><div><select id="speakingas"><option>GM</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div>';
    const BL = {};
    const M = (id, a, blobs = {}) => { BL[id] = blobs; const m = { id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), on() {}, off() {}, destroy() { window.__gone = (window.__gone || []).concat(id); },
      _getLatestBlob(f, cb) { setTimeout(() => cb(BL[id][f] ?? ''), 5); }, updateBlobs(o) { Object.assign(BL[id], o); } }; return m; };
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f),
      create: o => { const m = M('new' + arr.length, { ...o }); arr.push(m); return m; } });
    const H = [['h1', '편지', '<p>안녕 <b>편지</b></p>', '<p>GM 비밀</p>'], ['h2', 'Map 2', '<p>지도 둘</p>', ''], ['h3', 'Map 10', '<p>지도 열</p>', ''], ['h4', '고서', '', ''], ['h5', '밖 핸드아웃', '<p>밖</p>', '']]
      .map(([id, name, notes, gmnotes]) => M(id, { name, inplayerjournals: id === 'h2' ? 'all' : '', archived: false }, { notes, gmnotes }));
    const C = [['c1', '미오'], ['c2', 'Azoibi']].map(([id, name]) => M(id, { name, inplayerjournals: '', archived: false }, { bio: '<p>소개 ' + name + '</p>', gmnotes: '' }));
    let jf = JSON.stringify([{ n: '1장', i: ['h1', { n: '지도', i: ['h3', 'h2'], id: 'f2' }, 'c1', 'h4', 'c2'], id: 'f1' }, { n: '2장', i: [], id: 'f3' }, 'h5']);
    window.Campaign = { get: k => k === 'journalfolder' ? jf : k === 'jukeboxfolder' ? '[]' : null, save: o => { if (o.journalfolder) { jf = o.journalfolder; window.__jf = jf; } }, on() {},
      handouts: coll(H), characters: coll(C), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 77;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); });
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be.r20be-show');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '20px', top: '20px', width: '1000px', height: '640px' }); });
  const W = ms => p.waitForTimeout(ms || 120);
  const names = () => p.$$eval('#r20be .r20be-tree .r20be-row', rs => rs.map(r => r.querySelector('.r20be-nm span').textContent));
  const row = name => `#r20be .r20be-tree .r20be-row:has(.r20be-nm span:text-is("${name}"))`;
  const crumb = () => p.$eval('#r20be .r20be-crumb', e => e.textContent);
  // v1.140: 왼쪽 폴더 나무가 없어져 주소 줄 맨 앞(갈래 이름) → 폴더를 차례로 두 번 눌러 들어간다
  const goPath = async (...path) => { if (await p.$('#r20be .r20be-crumb > button:first-child')) { await p.click('#r20be .r20be-crumb > button:first-child'); await W(); } for (const f of path) { await p.dblclick(row(f)); await W(); } };
  const sel = () => p.$$eval('#r20be .r20be-tree .r20be-row', rs => rs.filter(r => r.classList.contains('sel') || r.classList.contains('chk')).map(r => r.querySelector('.r20be-nm span').textContent));
  const pane = () => p.$eval('#r20be .r20be-pane', e => e.querySelector('.r20be-pvi') ? 'preview' : e.querySelector('textarea.r20be-ta, textarea.r20be-hxta, .r20be-rte') ? 'editor' : e.querySelector('.r20be-bulk, [class*=bulk]') ? 'bulk' : e.querySelector('.r20be-ph strong')?.textContent || e.textContent.slice(0, 20));

  // ── 틀 ──
  ok('tabs in the title row', await p.$eval('#r20be .r20be-head', h => [!!h.querySelector(':scope > .r20be-tabs.aio-tabs.page'), Math.round(h.getBoundingClientRect().height)]), [true, 32]);
  ok('active tab joins the content (sits on the head bottom)', await p.$eval('#r20be .r20be-tabs button.on', b => { const h = b.closest('.r20be-head').getBoundingClientRect(), r = b.getBoundingClientRect(); return Math.round(r.bottom - h.bottom); }), 0);
  ok('tab buttons', await p.$$eval('#r20be .r20be-tabs button', bs => bs.map(b => b.textContent.trim())), ['저널', '배경음악', '매크로', '덱', '굴림표', '페이지', '방 이미지', '맵', '링크 점검', '⚙ 설정']);
  ok('journal on', await p.$eval('#r20be .r20be-tabs button.on', b => [b.textContent, b.getAttribute('aria-current')]), ['저널', 'page']);
  ok('left folder tree (v1.141)', await p.$$eval('#r20be .r20be-ntree .r20be-nrow', rs => rs.map(r => r.textContent.trim())), ['저널', '1장', '지도', '2장']);
  ok('no star at root', await p.$eval('#r20be .r20be-favb', b => b.hidden), true);
  ok('root list: folders first', await names(), ['1장', '2장', '밖 핸드아웃']);
  ok('crumb root', await crumb(), '저널');
  ok('back/up disabled', await p.evaluate(() => ['뒤로', '앞으로', '위 폴더'].map(l => document.querySelector(`#r20be .r20be-addr [aria-label="${l}"]`).disabled)), [true, true, true]);
  ok('checkboxes hidden', await p.$eval(row('1장') + ' .r20be-cb', e => getComputedStyle(e).display), 'none');
  ok('header row', await p.$$eval('#r20be .r20be-lh button', bs => bs.map(b => b.textContent)), ['이름', '종류', '보이는 사람']);
  ok('folder kind column', await p.$eval(row('1장') + ' .r20be-kd', e => e.textContent), '폴더 5');
  ok('status count', await p.$eval('#r20be .r20be-cnt', e => e.textContent), '3개');
  ok('save in status bar', await p.$$eval('#r20be .r20be-foot .r20be-pri', x => x.length), 1);
  if (SHOT) await p.screenshot({ path: SHOT + '-root.png', clip: { x: 20, y: 20, width: 1000, height: 640 } });

  // ── 두 번 누르기 = 들어가기 · 경로 · 뒤로/앞으로/위 ──
  await p.dblclick(row('1장')); await W();
  ok('enter folder list', await names(), ['지도', '편지', '미오', '고서', 'Azoibi']);
  ok('crumb in folder', await crumb(), '저널›1장');
  ok('star for this folder', await p.$eval('#r20be .r20be-favb', b => [b.hidden, b.textContent, b.getAttribute('aria-label')]), [false, '☆', '이 폴더를 즐겨찾기에']);
  ok('pane = current folder', await pane(), '폴더');
  await p.dblclick(row('지도')); await W();
  ok('nested list (Roll20 order)', await names(), ['Map 10', 'Map 2']);
  ok('crumb nested', await crumb(), '저널›1장›지도');
  await p.click('#r20be .r20be-crumb button:text-is("1장")'); await W();
  ok('crumb click goes up', await names(), ['지도', '편지', '미오', '고서', 'Azoibi']);
  ok('crumb: nothing selected', await sel(), []);
  await p.click('#r20be .r20be-addr [aria-label="뒤로"]'); await W();
  ok('back', await crumb(), '저널›1장›지도');
  await p.click('#r20be .r20be-addr [aria-label="앞으로"]'); await W();
  ok('forward', await crumb(), '저널›1장');
  await p.click('#r20be .r20be-addr [aria-label="위 폴더"]'); await W();
  ok('up to root', [await crumb(), await sel()], ['저널', ['1장']]);
  await goPath('1장', '지도');
  ok('path walk', await crumb(), '저널›1장›지도');

  // ── 한 번 = 미리보기 · 두 번 / Enter / [편집] = 편집 칸 ──
  await goPath('1장');
  await p.click(row('편지')); await W(200);
  ok('single click = preview', await pane(), 'preview');
  ok('preview sandboxed + html', await p.$eval('#r20be .r20be-pvf', f => [f.getAttribute('sandbox'), f.srcdoc.includes('<b>편지</b>')]), ['', true]);
  ok('preview info', await p.$$eval('#r20be .r20be-pvi dd', d => d.map(x => x.textContent)), ['편지', 'GM만', '1장']);
  if (SHOT) await p.screenshot({ path: SHOT + '-preview.png', clip: { x: 20, y: 20, width: 1000, height: 640 } });
  await p.click('#r20be .r20be-pane .r20be-ctab:has-text("GM 노트")'); await W(80);
  ok('preview gm tab', await p.$eval('#r20be .r20be-pvf', f => f.srcdoc.includes('GM 비밀')), true);
  await p.click('#r20be .r20be-pane .r20be-ctab:has-text("내용")'); await W(80);
  await p.click('#r20be .r20be-pane .r20be-edit'); await W(200);
  ok('[편집] = editor', await pane(), 'editor');
  await p.click(row('고서')); await W(200);
  ok('other item → preview again', await pane(), 'preview');
  await p.dblclick(row('고서')); await W(200);
  ok('dblclick = editor (not rename)', [await pane(), await p.$$eval('#r20be .r20be-tree input.r20be-inl', x => x.length)], ['editor', 0]);

  // ── 고르기: Ctrl · Shift · Ctrl+A · 빈 곳 ──
  await p.click(row('편지')); await p.click(row('미오'), { modifiers: ['Control'] }); await W();
  ok('ctrl adds', await sel(), ['편지', '미오']);
  ok('2 selected → bulk pane', await p.$eval('#r20be .r20be-pane', e => /2개/.test(e.textContent)), true);
  ok('status shows selected', await p.$eval('#r20be .r20be-cnt', e => e.textContent), '5개 · 2개 고름');
  await p.click(row('미오'), { modifiers: ['Control'] }); await W();
  ok('ctrl removes', await sel(), ['편지']);
  await p.click(row('편지'), { modifiers: ['Control'] }); await W();
  ok('ctrl on the only one deselects', await sel(), []);
  await p.click(row('편지')); await p.click(row('미오'), { modifiers: ['Control'] }); await p.click(row('미오'), { modifiers: ['Control'] }); await W();
  await p.click(row('Azoibi'), { modifiers: ['Shift'] }); await W();
  ok('shift range from last ctrl-click (Windows)', await sel(), ['미오', '고서', 'Azoibi']);
  if (SHOT) await p.screenshot({ path: SHOT + '-multi.png', clip: { x: 20, y: 20, width: 1000, height: 640 } });
  await p.click(row('지도')); await W();
  ok('plain click clears', await sel(), ['지도']);
  await p.focus(row('지도') + ' .r20be-nm'); await p.keyboard.press('Control+a'); await W();
  ok('ctrl+a', (await sel()).length, 5);
  await p.keyboard.press('Escape'); await W();
  ok('esc clears checks', (await sel()).length, 1);
  { const r = await p.$eval('#r20be .r20be-tree', e => { const b = e.getBoundingClientRect(); return { x: b.left + 40, y: b.bottom - 20 }; }); await p.mouse.click(r.x, r.y); } await W();      // 목록 아래 빈 곳
  ok('empty click clears', await sel(), []);

  // ── 키보드 ──
  await p.click(row('편지')); await W();
  await p.keyboard.press('ArrowDown'); await W();
  ok('arrow down', await sel(), ['미오']);
  await p.keyboard.press('Shift+ArrowDown'); await W();
  ok('shift+arrow', await sel(), ['미오', '고서']);
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await W();
  ok('arrow up to folder', await sel(), ['지도']);
  await p.keyboard.press('Enter'); await W();
  ok('enter opens folder', await crumb(), '저널›1장›지도');
  await p.keyboard.press('Backspace'); await W();
  ok('backspace = back', await crumb(), '저널›1장');
  await p.keyboard.press('Alt+ArrowRight'); await W();
  ok('alt+→', await crumb(), '저널›1장›지도');
  await p.keyboard.press('Alt+ArrowUp'); await W();
  ok('alt+↑', [await crumb(), await sel()], ['저널›1장', ['지도']]);
  await p.click(row('고서')); await p.keyboard.press('F2'); await W();
  ok('F2 rename input', await p.$$eval('#r20be .r20be-tree input.r20be-inl', x => x.map(i => i.value)), ['고서']);
  await p.keyboard.type('옛 고서'); await p.keyboard.press('Enter'); await W();
  ok('renamed', (await names()).includes('옛 고서'), true);
  await p.focus(row('옛 고서') + ' .r20be-nm'); await p.keyboard.press('Delete'); await W(150);
  ok('del marks deleted', await p.$eval(row('옛 고서'), r => r.classList.contains('del')), true);
  ok('del toast has undo', await p.$$eval('#aio-toasts button', bs => bs.some(b => b.textContent === '되돌리기')), true);
  await p.focus(row('옛 고서') + ' .r20be-nm'); await p.keyboard.press('Delete'); await W(150);
  ok('del again restores', await p.$eval(row('옛 고서'), r => r.classList.contains('del')), false);

  // ── 정렬 (보기만) ──
  await p.click('#r20be .r20be-lh button[data-sort="name"]'); await W();
  ok('sort asc (ko: 한글 먼저)', await names(), ['지도', '미오', '옛 고서', '편지', 'Azoibi']);
  await p.click('#r20be .r20be-lh button[data-sort="name"]'); await W();
  ok('sort desc', await names(), ['지도', 'Azoibi', '편지', '옛 고서', '미오']);
  await p.click('#r20be .r20be-lh button[data-sort="name"]'); await W();
  ok('sort off', await names(), ['지도', '편지', '미오', '옛 고서', 'Azoibi']);

  // ── 찾기 = 저널 전체 ──
  await p.fill('#r20be .r20be-search', 'map'); await W(300);
  ok('search whole journal', await names(), ['Map 10', 'Map 2']);
  ok('search shows location', await p.$eval(row('Map 2') + ' .r20be-meta', e => e.textContent.startsWith('지도 · ')), true);
  ok('crumb notes search', (await crumb()).includes('저널 전체에서'), true);
  await p.dblclick(row('Map 2')); await W(200);
  ok('dblclick search hit = editor', await pane(), 'editor');
  await p.fill('#r20be .r20be-search', ''); await W(300);

  // ── 새로 만들기 = 지금 폴더 · 끌어서 목록의 폴더로 ──
  await goPath('2장');
  ok('empty folder', await p.$eval('#r20be .r20be-tree .r20be-empty', e => e.textContent), '빈 폴더예요');
  await p.click('#r20be .r20be-addr button[aria-haspopup="true"]'); await p.click('#r20be .r20be-ctx button:has-text("핸드아웃")'); await W(150);
  await p.keyboard.press('Enter'); await W();
  ok('new item in cwd', await names(), ['새 핸드아웃']);
  ok('new item opens editor', await pane(), 'editor');
  await goPath('1장');
  await p.dragAndDrop(row('편지'), row('지도')); await W();
  ok('drag onto a folder row', await names(), ['지도', '미오', '옛 고서', 'Azoibi']);

  // ── 저장 뒤에도 지금 폴더 ──
  await p.keyboard.press('Control+s'); await W(1500);
  const jf = JSON.parse(await p.evaluate(() => window.__jf || '[]'));
  ok('saved structure', jf.map(x => typeof x === 'string' ? x : x.n + ':' + x.i.map(y => typeof y === 'string' ? y : y.n).join(',')), ['1장:지도,c1,h4,c2', '2장:new5', 'h5']);
  ok('cwd kept after save', await crumb(), '저널›1장');

  // ── 다른 갈래 · 체크 칸 설정 ──
  await p.click('#r20be .r20be-tabs button:text-is("매크로")'); await W();
  ok('other tab: crumb label, no arrows', [await crumb(), await p.$eval('#r20be .r20be-addr [aria-label="뒤로"]', b => b.hidden)], ['매크로', true]);
  ok('star hidden off journal', await p.$eval('#r20be .r20be-favb', e => e.hidden), true);
  await p.click('#r20be .r20be-tabs button:text-is("저널")'); await W();
  await p.click('#r20be .r20be-segS'); await W(200);
  await p.click('#custom-settings-popup [aria-label="일괄 편집기 체크 칸"] button:text-is("보이기")'); await W();
  ok('settings tab on', await p.$eval('#r20be .r20be-tabs button.on', b => b.textContent), '⚙ 설정');
  await p.click('#r20be .r20be-tabs button:text-is("저널")'); await W();
  ok('checkbox setting shows boxes', await p.$eval(row('미오') + ' .r20be-cb', e => getComputedStyle(e).display !== 'none'), true);
  ok('setting saved', await p.evaluate(() => Object.keys(localStorage).filter(k => k.includes('be_checks')).map(k => localStorage.getItem(k))), ['1']);
  await p.evaluate(() => { document.getElementById('r20be').style.width = '480px'; }); await W();
  ok('narrow: tabs fit (shrink, no h-scroll)', await p.$eval('#r20be .r20be-tabs', e => e.scrollWidth <= e.clientWidth + 1), true);
  ok('narrow: no h-scroll', await p.$eval('#r20be', e => e.scrollWidth <= e.clientWidth + 1), true);
  if (SHOT) await p.screenshot({ path: SHOT + '-narrow.png', clip: { x: 20, y: 20, width: 480, height: 640 } });

  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
