// v1.138 일괄 편집기 4-1: 배경음악 폴더 보기(탐색기) · 구분선 소제목 줄 · ▶ 미리듣기 · 보기 바꾸기(폴더로 / 펼쳐 보기) · 메뉴 · 잘라내기/붙여넣기 · 정렬
// 매크로 · 굴림표 · 덱: 자세히 보기 칸 · 정렬 · 오른쪽 클릭 메뉴(토큰 단추 · 보이기 · 복제) · Ctrl+D · Ctrl+Z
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
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>';
    window.Audio = class { constructor(u) { this.src = u; this.currentTime = 0; this.duration = 60; this.volume = 1; } play() { return Promise.resolve(); } pause() {} addEventListener() {} removeAttribute() {} load() {} };
    const M = (id, a) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; }, save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), destroy() {}, on() {}, off() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, create: o => { const m = M('new' + arr.length, o); arr.push(m); return m; }, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    const T = [['t1', '빗소리', '비', 40], ['t2', '정원', '하프', 70], ['t3', '왈츠', '왈츠 로맨틱', 20], ['t4', '칼날', '전투', 90], ['t5', '떠도는 곡', '', 50]]
      .map(([id, title, tags, volume]) => M(id, { title, volume, loop: id !== 't4', source: 'My Audio', track_id: id, tags }));
    let jb = JSON.stringify([{ n: '━ 분위기 ━', i: [], id: 's1' }, { n: '잔잔', i: ['t1', 't2', 't3'], id: 'p1' }, { n: '━ 전투 ━', i: [], id: 's2' }, { n: '전투', i: ['t4'], id: 'p2' }, 't5']);
    const tb = (id, name, n, show) => { const m = M(id, { name, showplayers: show }); m.tableitems = coll(Array.from({ length: n }, (_, k) => M(id + 'i' + k, { name: '항목' + k, weight: 1, avatar: '' }))); return m; };
    const dk = (id, name, n) => { const m = M(id, { name, avatar: '' }); m.cards = coll(Array.from({ length: n }, (_, k) => M(id + 'c' + k, { name: '카드' + k, avatar: '' }))); return m; };
    window.Jukebox = { playlist: coll(T) };
    window.Campaign = { get: k => k === 'jukeboxfolder' ? jb : k === 'journalfolder' ? '[]' : null, save: o => { if (o.jukeboxfolder) { jb = o.jukeboxfolder; window.__jb = jb; } }, on() {},
      handouts: coll([]), characters: coll([]), rollabletables: coll([tb('r1', '단서표', 3, false), tb('r2', '보물', 12, true)]), decks: coll([dk('d1', '타로', 22), dk('d2', '트럼프', 4)]), pages: coll([]), players: coll([]) };
    window.currentPlayer = { id: 'me', macros: coll([M('m1', { name: '장면', action: '/desc 1', visibleto: '', istokenaction: false }), M('m2', { name: '공격', action: '/r 1d6', visibleto: 'all', istokenaction: true })]) };
    window.is_gm = true; window.campaign_id = 9;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); });
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be.r20be-show');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '10px', top: '10px', width: '1100px', height: '620px' }); });
  const W = ms => p.waitForTimeout(ms || 120);
  const names = () => p.$$eval('#r20be .r20be-tree .r20be-row', rs => rs.map(r => (r.classList.contains('sep') ? '[' : '') + r.querySelector('.r20be-nm span').textContent + (r.classList.contains('sep') ? ']' : '')));
  const row = name => `#r20be .r20be-tree .r20be-row:has(.r20be-nm span:text-is("${name}"))`;
  const menu = () => p.$$eval('#r20be .r20be-ctx:popover-open > *', xs => xs.map(x => x.matches('.aio-cap') ? '[' + x.textContent + ']' : x.matches('.sep') ? '-' : (x.querySelector(':scope > button').disabled ? '(' : '') + x.querySelector(':scope > button span').textContent + (x.querySelector(':scope > button').disabled ? ')' : '')));
  const pick = async label => { await p.click(`#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-is("${label}"))`); await W(); };
  const crumb = () => p.$eval('#r20be .r20be-crumb', e => e.textContent);
  const cells = name => p.$eval(row(name), r => [r.querySelector('.r20be-kd')?.textContent, r.querySelector('.r20be-meta')?.textContent]);

  // ── 배경음악 폴더 보기 ──
  await p.click('#r20be .r20be-tabs button:text-is("배경음악")'); await W(200);
  ok('root: playlists, separators as headings, loose track last', await names(), ['[━ 분위기 ━]', '잔잔', '[━ 전투 ━]', '전투', '떠도는 곡']);
  ok('header', await p.$$eval('#r20be .r20be-lh button', bs => bs.map(x => x.textContent)), ['이름', '태그', '볼륨']);
  // v1.141: 폴더로 / 펼쳐 보기 · 칩 줄 · 전체 열기 · 닫기 없음 — 왼쪽 트리에 재생목록 (구분선 = 제목)
  ok('no view toggle / tools row', await p.$$eval('#r20be :is(.r20be-bgmv, .r20be-tools, .r20be-chips, .r20be-fold)', x => x.length), 0);
  ok('tree: playlists, separators as captions', await p.$$eval('#r20be .r20be-ntree > *', xs => xs.map(x => x.matches('.aio-cap') ? '[' + x.textContent + ']' : x.textContent.trim())), ['배경음악1', '[━ 분위기 ━]', '잔잔3', '[━ 전투 ━]', '전투1']);
  ok('no fold for one level', await p.$eval('#r20be .r20be-nh button', b => b.hidden), true);
  await p.dblclick(row('잔잔')); await W();
  ok('enter playlist', [await names(), await crumb()], [['빗소리', '정원', '왈츠'], '배경음악›잔잔']);
  ok('track cells', await cells('왈츠'), ['#왈츠 #로맨틱', '20% · 반복']);
  await p.click('#r20be .r20be-lh button[data-sort="share"]'); await W();
  ok('sort by volume', await names(), ['왈츠', '빗소리', '정원']);
  await p.click('#r20be .r20be-lh button[data-sort="share"]'); await p.click('#r20be .r20be-lh button[data-sort="share"]'); await W();
  await p.click(row('정원') + ' [data-play]'); await W();
  ok('▶ in row plays', [await p.$eval(row('정원') + ' [data-play]', x => x.getAttribute('aria-pressed')), await p.$eval('#r20be .r20be-now', e => e.textContent)], ['true', '▶ 정원 — 나만 듣는 중']);
  await p.focus(row('정원') + ' .r20be-nm'); await p.keyboard.press('Space'); await W();
  ok('space stops', await p.$eval('#r20be .r20be-now', e => e.textContent), '');
  if (SHOT) await p.screenshot({ path: SHOT + '-bgm.png', clip: { x: 10, y: 10, width: 1100, height: 620 } });

  // 메뉴 · 잘라내기 → 다른 재생목록에 붙여넣기 · 되돌리기
  await p.click(row('정원'), { button: 'right' }); await W();
  ok('track menu', (await menu()).join(' / '), '[정원] / ▶ 미리듣기 (나만) / - / 이름 바꾸기 / 잘라내기 / 복사 / 복제 / - / 다른 재생목록으로 / - / 삭제');
  await pick('잘라내기');
  await p.click('#r20be .r20be-addr [aria-label="위 폴더"]'); await W(); await p.dblclick(row('전투')); await W();      // v1.140: 왼쪽 나무 대신 목록으로
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+v'); await W();
  ok('cut → paste into other playlist', await names(), ['칼날', '정원']);
  await p.keyboard.press('Control+z'); await W();
  ok('undo paste', await names(), ['칼날']);
  await p.click('#r20be .r20be-addr [aria-label="위 폴더"]'); await W();
  await p.click(row('잔잔'), { button: 'right' }); await W();
  ok('playlist menu', (await menu()).join(' / '), '[잔잔] / 열기 / ⇆ 나란히 보기 / (붙여넣기 (이 재생목록에)) / - / 이름 바꾸기 / 복제 / - / 곡 이름순 정렬 / 곡 태그순 정렬 / - / 재생목록 지우기 (곡은 밖으로)');
  await p.keyboard.press('Escape'); await W();
  await p.mouse.click(300, 560, { button: 'right' }); await W();
  ok('empty menu', (await menu()).join(' / '), '[배경음악] / 새 플레이리스트 / (붙여넣기) / - / 정렬 / ⇆ 나란히 보기 / 모두 고르기');
  await p.keyboard.press('Escape'); await W();
  // 다른 재생목록으로 (하위 메뉴: 구분선은 제목)
  await p.click(row('떠도는 곡'), { button: 'right' }); await W();
  await p.hover('#r20be .r20be-ctx:popover-open .r20be-mi.sub:has(span:text-is("다른 재생목록으로")) > button'); await W(80);
  ok('move submenu', await p.$$eval('#r20be .r20be-ctx:popover-open .r20be-subm > *', xs => xs.map(x => x.matches('.aio-cap') ? '[' + x.textContent + ']' : x.querySelector('span').textContent)), ['재생목록 밖', '[━ 분위기 ━]', '♪ 잔잔', '[━ 전투 ━]', '♪ 전투']);
  await p.click('#r20be .r20be-ctx:popover-open .r20be-subm .r20be-mi > button:has(span:text-is("♪ 전투"))'); await W();
  ok('moved via submenu', await names(), ['[━ 분위기 ━]', '잔잔', '[━ 전투 ━]', '전투']);

  // 트리의 재생목록을 누르면 그 곡들 · 맨 위 줄 = 재생목록 밖
  await p.click('#r20be .r20be-ntree .r20be-nrow:has(span:text-is("잔잔")) .r20be-nn'); await W();
  ok('tree click opens playlist', [await names(), await crumb()], [['빗소리', '정원', '왈츠'], '배경음악›잔잔']);
  await p.click('#r20be .r20be-ntree .r20be-nrow:has(span:text-is("배경음악")) .r20be-nn'); await W();
  ok('tree root', (await names()).length, 4);

  // 저장
  await p.keyboard.press('Control+s'); await W(1200);
  ok('saved jukebox', JSON.parse(await p.evaluate(() => window.__jb)).map(x => typeof x === 'string' ? x : x.n + '[' + x.i.join(',') + ']'), ['━ 분위기 ━[]', '잔잔[t1,t2,t3]', '━ 전투 ━[]', '전투[t4,t5]']);

  // ── 매크로 ──
  await p.click('#r20be .r20be-tabs button:text-is("매크로")'); await W(200);
  ok('macro header', await p.$$eval('#r20be .r20be-lh button', bs => bs.map(x => x.textContent)), ['이름', '보이는 사람', '토큰 · 🎯']);
  ok('macro cells', [await cells('장면'), await cells('공격')], [['나만', ''], ['모두', '토큰']]);
  await p.click(row('장면'), { button: 'right' }); await W();
  ok('macro menu', (await menu()).join(' / '), '[장면] / 열기 / 이름 바꾸기 / 복제 / - / 보이는 사람 / 토큰 단추 켜기 / 🎯 토큰에 연결… / - / 삭제');
  await pick('토큰 단추 켜기');
  ok('token on', await cells('장면'), ['나만', '토큰']);
  await p.focus(row('장면') + ' .r20be-nm'); await p.keyboard.press('Control+z'); await W();
  ok('undo token', await cells('장면'), ['나만', '']);
  await p.keyboard.press('Control+d'); await W();
  ok('ctrl+d macro', await names(), ['장면', '장면 사본', '공격']);
  await p.click('#r20be .r20be-lh button[data-sort="name"]'); await W();
  ok('macro sort', await names(), ['공격', '장면', '장면 사본']);

  // ── 굴림표 ──
  await p.click('#r20be .r20be-tabs button:text-is("굴림표")'); await W(200);
  ok('table header + cells', [await p.$$eval('#r20be .r20be-lh button', bs => bs.map(x => x.textContent)), await cells('보물')], [['이름', '항목', '보이기 · 🎯'], ['12개', '보임']]);
  await p.click('#r20be .r20be-lh button[data-sort="kind"]'); await W();
  ok('sort by item count (numeric)', await names(), ['단서표', '보물']);
  await p.click('#r20be .r20be-lh button[data-sort="kind"]'); await p.click('#r20be .r20be-lh button[data-sort="kind"]'); await W();
  await p.click(row('단서표'), { button: 'right' }); await W();
  ok('table menu', (await menu()).join(' / '), '[단서표] / 열기 / 이름 바꾸기 / 복제 / 복제 후 원본 삭제 (순서 정리) / - / 플레이어에게 보이기 / 🎯 토큰에 연결… / - / 삭제');
  await pick('플레이어에게 보이기');
  ok('show on', (await cells('단서표'))[1], '보임');
  await p.click(row('단서표')); await p.keyboard.press('Control+d'); await W();
  ok('ctrl+d table (at end)', await names(), ['단서표', '보물', '단서표-사본']);
  await p.keyboard.press('Control+z'); await W();
  ok('undo dup', await names(), ['단서표', '보물']);
  await p.keyboard.press('Control+z'); await W();
  ok('undo show', (await cells('단서표'))[1], '');

  // ── 덱 ──
  await p.click('#r20be .r20be-tabs button:text-is("덱")'); await W(200);
  ok('deck header + cells', [await p.$$eval('#r20be .r20be-lh button', bs => bs.map(x => x.textContent)), await cells('타로')], [['이름', '카드'], ['22장', '']]);
  // 덱 칸: 카드 여러 장 추가 (굴림표와 같은 추가 칸) · 고르기 뒤집기
  await p.click(row('타로') + ' .r20be-nm'); await W(200);
  await p.click('#r20be .r20be-pane button:has-text("카드 추가")'); await p.fill('#r20be .r20be-add textarea', '새 카드 | https://files.d20.io/images/9/x/thumb.png\nhttps://files.d20.io/images/9/y/thumb.png');
  await p.click('#r20be .r20be-add button:text-is("추가")'); await W();
  ok('deck: cards added', [await p.$$eval('#r20be .r20be-tgrid .r20be-card', x => x.length), await p.$eval('#r20be .r20be-add textarea', t => t.value), (await p.$$eval('#aio-toasts > *', ts => ts.map(t => t.textContent).join(' | '))).includes('카드 2장을 추가했습니다')], [24, '', true]);
  await p.click('#r20be .r20be-tbar button:text-is("선택 반전")'); await W();
  ok('deck: invert picks all', await p.$eval('#r20be .r20be-tbar strong', e => e.textContent), '24장 선택');
  // 합치기 창 (공용 작은 창 openDialog · 아래 줄 dlgActs)
  await p.click('#r20be .r20be-pane button:text-is("합치기…")'); await W();
  const dlg = '#r20be .r20be-ov .r20be-dlg';
  ok('merge dialog', [await p.$eval(dlg, d => [d.getAttribute('aria-label'), d.classList.contains('wide')]), await p.$eval(dlg + ' .r20be-msum', e => e.textContent), await p.$eval(dlg + ' .r20be-pri', b => b.disabled)],
    [['‘타로’에 합치기', false], '합칠 것을 고르세요', true]);
  await p.click(dlg + ' .r20be-mrow:has-text("트럼프") input'); await W(60);
  ok('merge sum', await p.$eval(dlg + ' .r20be-msum', e => e.textContent), '1개 · 4장 추가 → 합치면 28장');
  await p.click(dlg + ' .r20be-pri'); await W();
  ok('merged: dialog closed · 28 cards', [await p.$$eval('#r20be .r20be-ov', x => x.length), await p.$$eval('#r20be .r20be-tgrid .r20be-card', x => x.length)], [0, 28]);
  await p.click(row('트럼프'), { button: 'right' }); await W();
  ok('deck menu', (await menu()).join(' / '), '[트럼프] / 열기 / 이름 바꾸기 / 복제 / 복제 후 원본 삭제 (순서 정리) / - / 삭제');
  await pick('삭제');
  ok('deck delete marked + undo toast', [await p.$eval(row('트럼프'), r => r.classList.contains('del')), await p.$$eval('#aio-toasts button', bs => bs.some(x => x.textContent === '되돌리기'))], [true, true]);
  if (SHOT) await p.screenshot({ path: SHOT + '-deck.png', clip: { x: 10, y: 10, width: 1100, height: 620 } });

  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
