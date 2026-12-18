// v1.136 일괄 편집기 탐색기 2단계 (저널): 오른쪽 클릭 메뉴(빈 곳 · 폴더 · 항목 · 여러 개 · 왼쪽 나무) · 하위 메뉴 · 키보드 메뉴(Shift+F10)
// 잘라내기 · 복사 · 붙여넣기 · 폴더째 복사 · Ctrl+D 복제 · Ctrl+Z 되돌리기(알림 [되돌리기]) · 여러 개 끌기 · Ctrl+끌기 = 복사 · 즐겨찾기 · 저장 결과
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

  const menu = () => p.$$eval('#r20be .r20be-ctx:popover-open > *', xs => xs.map(x => x.matches('.aio-cap') ? '[' + x.textContent + ']' : x.matches('.sep') ? '-' : (x.querySelector(':scope > button').disabled ? '(' : '') + x.querySelector(':scope > button span').textContent + (x.querySelector(':scope > button').disabled ? ')' : '')));
  const pick = async label => { await p.click(`#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-is("${label}"))`); await W(); };
  const toast = () => p.$$eval('#aio-toasts > *', ts => ts.map(t => t.textContent).join(' | '));
  const rc = async sel => { await p.click(sel, { button: 'right' }); await W(); };

  // ── 빈 곳 · 폴더 메뉴 · 즐겨찾기 ──
  const ept = await p.$eval('#r20be .r20be-tree', e => { const b = e.getBoundingClientRect(); return [Math.round(b.left + 60), Math.round(b.bottom - 40)]; });      // 목록 아래 빈 곳
  await p.mouse.click(ept[0], ept[1], { button: 'right' }); await W();
  ok('empty menu', await menu(), ['[저널]', '새로 만들기', '(붙여넣기)', '-', '정렬', '모두 고르기']);
  const box = await p.$eval('#r20be .r20be-ctx', m => { const r = m.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top)]; });
  ok('menu at the pointer', box, ept);
  await p.keyboard.press('Escape'); await W();
  ok('esc closes', await p.$$eval('#r20be .r20be-ctx:popover-open', x => x.length), 0);
  await rc(row('1장'));
  ok('folder menu', (await menu()).join(' / '), '[1장] / 열기 / 새로 만들기 / (붙여넣기 (이 폴더 안에)) / - / 이름 바꾸기 / 잘라내기 / 폴더째 복사 / 폴더로 옮기기 / ⇆ 나란히 보기 / - / 안을 이름순 정렬 / ★ 즐겨찾기에 / - / 폴더 지우기 (안은 위로)');
  await pick('★ 즐겨찾기에');
  ok('favorite saved per room', await p.evaluate(() => localStorage.getItem('r20be_fav_77')), '["f1"]');
  ok('favorites ▾ shows', await p.$eval('#r20be .r20be-addr [aria-label="즐겨찾기 목록"]', b => b.hidden), false);
  await p.click('#r20be .r20be-addr [aria-label="즐겨찾기 목록"]'); await W();
  ok('favorites menu', await menu(), ['[즐겨찾기]', '1장']);
  await pick('1장');
  ok('favorite goes to folder', await crumb(), '저널›1장');
  ok('star filled here', await p.$eval('#r20be .r20be-favb', b => [b.textContent, b.getAttribute('aria-pressed')]), ['★', 'true']);
  await p.click('#r20be .r20be-favb'); await W();
  ok('star removes', [await p.evaluate(() => localStorage.getItem('r20be_fav_77')), await p.$eval('#r20be .r20be-addr [aria-label="즐겨찾기 목록"]', b => b.hidden)], ['[]', true]);
  await p.click('#r20be .r20be-favb'); await W();
  ok('star adds', await p.evaluate(() => localStorage.getItem('r20be_fav_77')), '["f1"]');

  // ── 항목 메뉴 · 하위 메뉴 · Ctrl+Z ──
  await rc(row('편지'));
  ok('item menu', (await menu()).join(' / '), '[편지] / 편집 열기 / (Roll20 창으로 열기) / - / 이름 바꾸기 / 잘라내기 / 복사 / 복제 / - / 보이는 사람 / ㊙ 비밀 넣기 / 폴더로 옮기기 / - / 이것을 템플릿으로 여러 장… / - / 삭제');
  await p.hover('#r20be .r20be-ctx:popover-open .r20be-mi.sub:has(span:text-is("보이는 사람")) > button'); await W(80);
  if (SHOT) await p.screenshot({ path: SHOT + '-menu.png', clip: { x: 20, y: 20, width: 1000, height: 640 } });
  await p.click('#r20be .r20be-ctx:popover-open .r20be-subm .r20be-mi > button:has(span:text-is("모든 플레이어"))'); await W();
  ok('share via submenu', await p.$eval(row('편지') + ' .r20be-meta', e => e.textContent), '전체');
  ok('toast has undo', /되돌리기/.test(await toast()), true);
  await p.focus(row('편지') + ' .r20be-nm'); await p.keyboard.press('Control+z'); await W();
  ok('ctrl+z restores share', await p.$eval(row('편지') + ' .r20be-meta', e => e.textContent), 'GM');
  await rc(row('편지')); await pick('㊙ 비밀 넣기');
  ok('secret on', (await names()).includes('편지 ㊙️'), true);
  await p.click('#aio-toasts button:text-is("되돌리기")'); await W();
  ok('toast undo', (await names()).includes('편지'), true);

  // ── 여러 개 메뉴 · 잘라내기 → 다른 폴더에 붙여넣기 → 되돌리기 ──
  await p.click(row('편지')); await p.click(row('고서'), { modifiers: ['Control'] }); await W();
  await rc(row('고서'));
  ok('multi menu', (await menu()).join(' / '), '[2개 고름] / 잘라내기 / 복사 / 복제 / - / 폴더로 옮기기 / 보이는 사람 / ㊙ 비밀 넣기 / (㊙ 비밀 빼기) / 이름 찾아 바꾸기 · 앞에 붙이기… / - / 삭제');
  await pick('잘라내기');
  if (SHOT) await p.screenshot({ path: SHOT + '-cut.png', clip: { x: 20, y: 20, width: 1000, height: 640 } });
  ok('cut rows faded', await p.$$eval('#r20be .r20be-row.cut .r20be-nm span', x => x.map(e => e.textContent)), ['편지', '고서']);
  await goPath('2장');
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+v'); await W();
  ok('pasted into 2장', await names(), ['편지', '고서']);
  ok('pasted selected', await sel(), ['편지', '고서']);
  await p.keyboard.press('Control+z'); await W();
  ok('undo paste', await names(), []);
  await goPath('1장');
  ok('back in 1장', await names(), ['지도', '편지', '미오', '고서', 'Azoibi']);

  // ── 폴더째 복사 · Ctrl+D 복제 ──
  await p.click(row('지도')); await p.keyboard.press('Control+c'); await W();
  await goPath('2장');
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+v'); await W();
  ok('folder copied', await names(), ['지도']);
  await p.dblclick(row('지도')); await W();
  ok('copied folder kids', await names(), ['Map 10', 'Map 2']);
  ok('copy says it will be duplicated', (await p.click(row('Map 2')), await W(200), await p.$eval('#r20be .r20be-pane', e => /복제 예정/.test(e.textContent))), true);
  await goPath('1장');
  await p.click(row('편지')); await p.keyboard.press('Control+d'); await W();
  ok('ctrl+d right after', await names(), ['지도', '편지', '편지 사본', '미오', '고서', 'Azoibi']);

  // ── 끌기: 여러 개 · Ctrl = 복사 ──
  await p.click(row('편지 사본')); await p.click(row('고서'), { modifiers: ['Control'] }); await W();
  await p.dragAndDrop(row('고서'), row('지도')); await W();      // v1.140: 왼쪽 나무 대신 목록의 폴더 줄로
  ok('multi drag moves all', await names(), ['지도', '편지', '미오', 'Azoibi']);
  await p.click(row('편지'));
  await p.keyboard.down('Control'); await p.dragAndDrop(row('편지'), row('지도')); await p.keyboard.up('Control'); await W();
  ok('ctrl+drag copies (original stays)', await names(), ['지도', '편지', '미오', 'Azoibi']);
  await p.dblclick(row('지도')); await W();
  ok('지도 now', await names(), ['Map 10', 'Map 2', '편지 사본', '고서', '편지']);

  // ── 키보드 메뉴 ──
  await p.click(row('고서')); await p.keyboard.press('Shift+F10'); await W();
  ok('shift+f10 opens, first item focused', await p.evaluate(() => document.activeElement.querySelector('span')?.textContent), '편집 열기');
  await p.keyboard.press('ArrowDown');
  ok('arrow skips disabled', await p.evaluate(() => document.activeElement.querySelector('span')?.textContent), '이름 바꾸기');
  await p.keyboard.press('Escape'); await W();
  ok('focus back to list', await p.evaluate(() => document.activeElement.closest('.r20be-row')?.querySelector('.r20be-nm span').textContent), '고서');

  // ── 템플릿으로 여러 장 (이 핸드아웃을 공개 템플릿으로) ──
  await rc(row('편지'));
  ok('unsaved copy cannot be a template', await p.$eval('#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-is("이것을 템플릿으로 여러 장…"))', b => b.disabled), true);
  await p.keyboard.press('Escape');
  await goPath('1장');
  await rc(row('편지')); await pick('이것을 템플릿으로 여러 장…'); await W(200);
  ok('stamp with this template', await p.$eval('.r20be-dlg select[aria-label="공개 템플릿"]', s => s.selectedOptions[0].textContent), '편지');
  await p.keyboard.press('Escape'); await W(150);
  await p.evaluate(() => document.querySelector('.r20be-ov')?.remove());

  // ── 저장: 붙여넣은 · 끌어 복사한 핸드아웃은 원본 내용으로 새로, 폴더째 복사는 새 폴더 + 안의 복제 ──
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+s'); await W(2000);
  const jf2 = JSON.parse(await p.evaluate(() => window.__jf || '[]'));
  const flat = l => l.map(x => typeof x === 'string' ? x : x.n + '[' + flat(x.i) + ']').join(',');
  ok('saved structure', flat(jf2), '1장[h1,지도[h3,h2,new5,h4,new6],c1,c2],2장[지도[new7,new8]],h5');      // v1.140: 끌기는 목록의 '지도' 폴더로      // 1장 안 차례는 Roll20 그대로 (보기만 폴더 먼저)
  ok('copies made from originals', await p.evaluate(() => Campaign.handouts.models.slice(5).map(m => m.get('name'))), ['편지 사본', '편지', 'Map 10', 'Map 2']);
  ok('undo cleared after save', (await p.focus('#r20be .r20be-tree'), await p.keyboard.press('Control+z'), await W(), await toast()).includes('되돌릴 것이 없어요'), true);

  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
