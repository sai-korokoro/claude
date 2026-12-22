// v1.101 시트 어빌리티 → 토큰 연결: 어빌리티 이름 칸에 마우스 → 🎯 → 지금 페이지 토큰 층 토큰 고르기
// v1.153.0 '맵의 토큰' · '복사해서 새로'를 한 탭으로: 큰 그림 칸(같은 그림은 한 칸 · n개) · 아래 [취소] [토큰 n개에 연결] [복사해서 연결]
// 연결 = 대표 캐릭터 + 이름 + 막대 1 ↔ 충전 · 토큰 액션 '📜 이름' · 되돌리기 · ✕ 풀기 · 🖼 · 덱 · 캐릭터 그림 · 반복 줄 속성 이름 · 플레이어에게는 안 보임
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(8000);
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.route(/files\.d20\.io/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#86a"/></svg>' }));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    // Roll20 에 실린 Bootstrap 의 .row (가짜 칸 · 음수 여백) — 줄 배치가 밀리지 않는지 본다
    document.head.insertAdjacentHTML('beforeend', '<style>.row:before,.row:after{content:" ";display:table}.row:after{clear:both}.row{margin-left:-15px;margin-right:-15px}</style>');
    const row = (b, n, ch) => `<div class="mrow" style="display:flex;gap:4px;margin:3px 0"><input name="attr_${b}Name" value="${n}" style="width:150px"><input name="attr_${b}Types" value="소환" style="width:50px"><input name="attr_${b}Cost" value="2" style="width:30px"><input name="attr_${b}Charge" value="${ch}" style="width:30px"><input name="attr_${b}Effect" value="정령을 소환한다" style="width:200px"></div>`;
    document.body.innerHTML = '<div class="ui-dialog" style="position:fixed;left:40px;top:60px;width:560px;padding:10px;background:#fff;border:1px solid #999"><div class="characterdialog" data-characterid="c1"><b>장서</b>'
      + row('Magic_01_', '긴급소환', 3) + row('Magic_02_', '화염', 0)
      + '<div class="repcontainer" data-groupname="repeating_acitems"><div class="repitem" data-reprowid="-Mabc">' + row('Magic_', '치유', 1) + '</div></div></div></div>'
      + '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>';
    let n = 0; window.__w = [];
    const M = (a, coll) => { const m = { id: a.id || 'n' + (++n), attributes: a, get: k => m.attributes[k], set() {}, save(o) { if (o) { Object.assign(m.attributes, o); __w.push((m.attributes.name || m.id) + ':' + Object.keys(o).join(',')); } }, destroy() { coll && coll.models.splice(coll.models.indexOf(m), 1); __w.push('x:' + m.attributes.name); }, previous() {}, on() {}, off() {} }; return m; };
    const coll = arr => { const c = { models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), create(o) { const m = M({ ...o }, c); arr.push(m); __w.push('+' + (o.name || '?')); return m; } }; return c; };
    const c1 = M({ id: 'c1', name: 'Meabodra Vic', controlledby: 'p2', avatar: 'https://files.d20.io/images/9/vic/max.png?1' });
    c1.attribs = coll([]); c1.abilities = coll([]);
    [['Magic_01_Name', '긴급소환'], ['Magic_01_Charge', 3], ['Magic_01_Cost', 2], ['Magic_02_Name', '화염'], ['repeating_acitems_-Mabc_Magic_Name', '치유'], ['repeating_acitems_-Mabc_Magic_Charge', 1]].forEach(([name, current]) => c1.attribs.models.push(M({ id: 'at_' + name, name, current, max: '' }, c1.attribs)));
    const G = a => M({ layer: 'objects', represents: '', bar1_num_permission: 'editors', left: 175, top: 105, imgsrc: 'https://files.d20.io/images/1/t/thumb.png?1', width: 70, height: 70, ...a });
    const pg = M({ id: 'pg1', name: '전투 맵', width: 20, height: 10 });
    pg.thegraphics = coll([G({ id: 'g1', name: '긴급소환' }), G({ id: 'g2', name: '화염', imgsrc: 'https://files.d20.io/images/2/fire/thumb.png?1' }), G({ id: 'g3', name: '이름 없는' }), G({ id: 'g4', name: '적', represents: 'cX' }), G({ id: 'g5', name: '긴급소환', layer: 'map' })]);
    window.__pg = pg; window.__c1 = c1;
    const dk = M({ id: 'd1', name: '장서 토큰' }); dk.cards = coll([M({ name: '소환', avatar: 'https://files.d20.io/images/5/a/max.png?1' }), M({ name: '기사', avatar: 'https://files.d20.io/images/6/b/med.png?1' }), M({ name: '빈 카드', avatar: '' })]);
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([c1]), rollabletables: coll([]), decks: coll([dk]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  const W = ms => p.waitForTimeout(ms || 120), hover = async sel => { await p.hover(sel); await W(); };
  const openFor = async n => { await hover(n.startsWith('.') ? n : `[name="attr_${n}_Name"]`); await p.click('#r20-abt-chip'); await p.waitForSelector('#r20-abt'); await W(60); };
  const tiles = () => p.$$eval('#r20-abt .tile.cp', ts => ts.map(t => (t.classList.contains('sel') ? '▶' : '') + (t.querySelector('img, video').getAttribute('src').match(/images\/(\w+)/) || [])[1] + ':' + t.querySelector('span').textContent));
  const btns = () => p.$$eval('#r20-abt .ft button:not(.gear)', bs => bs.map(b => (b.classList.contains('pri') ? '●' : '') + b.textContent + (b.disabled ? '(꺼짐)' : '')));
  const tok = id => p.evaluate(id => { const a = __pg.thegraphics.get(id).attributes; return [a.name, a.represents || '-', `${a.bar1_value ?? '-'}/${a.bar1_max ?? '-'}`, a.bar1_link || '-']; }, id);
  const last = () => p.evaluate(() => { const a = __pg.thegraphics.models.at(-1).attributes; return [a.name, a.layer, (a.imgsrc.match(/images\/(.*?)\?/) || [])[1], `@${a.left},${a.top}`, `${a.width}×${a.height}`, a.represents || '-', __c1.attribs.get(a.bar1_link)?.get('name') || '-']; });
  const acts = () => p.evaluate(() => __c1.abilities.models.map(a => a.get('name') + (a.get('istokenaction') ? '(토큰)' : '')));
  const undo = async () => { await p.click('#aio-toasts button:has-text("되돌리기")'); await W(150); };
  const count = () => p.evaluate(() => __pg.thegraphics.models.length);

  // ── 🎯 는 이름 칸에만 ──
  await hover('[name="attr_Magic_01_Effect"]'); ok('no 🎯 on the effect box', !!(await p.$('#r20-abt-chip')), false);
  await openFor('Magic_01');
  ok('title', await p.$eval('#r20-abt .hd b', e => e.textContent), "'긴급소환' 을 토큰에 연결");
  ok('tabs: one for the map', await p.$$eval('#r20-abt .tabs button', bs => bs.map(b => b.textContent + (b.getAttribute('aria-selected') === 'true' ? '*' : ''))), ['맵의 토큰*', '덱에서 꺼내기', '그림 파일']);
  // g1 이름 같음(미리 고름) · g2 화염 · g3 이름 없는 · g4 다른 캐릭터(그림 1 은 g3 와 같아 따로 안 나옴) · g5 는 맵 층이라 빠짐
  ok('tiles: same name first and picked', await tiles(), ['▶1:이름 같음', '1:이름 없는', '2:화염']);
  ok('three buttons', await btns(), ['취소', '●토큰 1개에 연결', '복사해서 연결']);
  ok('focus on the primary button', await p.evaluate(() => document.activeElement.textContent), '토큰 1개에 연결');
  ok('big thumbnails · window above the sheet', await p.$eval('#r20-abt', e => [e.querySelector('.tile img').getBoundingClientRect().width > 50, +getComputedStyle(e).zIndex > 50000]), [true, true]);
  await p.click('#r20-abt .gear'); ok('⚙ options', await p.$$eval('#r20-abt .opts .opt', os => os.map(o => o.textContent.trim().split(' ')[0])), ['막대', '막대', '플레이어에게도', '이름표', '토큰']); await p.click('#r20-abt .gear');
  if (SHOT) await p.screenshot({ path: SHOT + '/abt.png', clip: { x: 0, y: 0, width: 1060, height: 520 } });

  // ── 바로 연결 · 되돌리기 ──
  await p.click('#r20-abt .go'); await W(150);
  ok('linked', await tok('g1'), ['긴급소환', 'c1', '3/10', 'at_Magic_01_Charge']); ok('token action made', await acts(), ['📜 긴급소환(토큰)']);
  await undo(); ok('undo', [await tok('g1'), await acts()], [['긴급소환', '-', '/', '-'], []]);

  // ── 칸을 누르면 그것만 · Ctrl 로 여러 개 · 이미 연결된 것은 ✕ 로 푼다 (다른 것을 연결해도 저절로 풀리지 않음) ──
  await openFor('Magic_01'); await p.click('#r20-abt .tile.cp >> nth=2'); ok('click = only that one', await tiles(), ['1:이름 같음', '1:이름 없는', '▶2:화염']);
  await p.click('#r20-abt .tile.cp >> nth=0', { modifiers: ['Control'] }); ok('Ctrl adds', [await tiles(), (await btns())[1]], [['▶1:이름 같음', '1:이름 없는', '▶2:화염'], '●토큰 2개에 연결']);
  await p.click('#r20-abt .tile.cp >> nth=0', { modifiers: ['Control'] }); await p.click('#r20-abt .go'); await W(150);
  ok('linked the picked one', [(await tok('g2')).slice(0, 2), (await tok('g1'))[1]], [['긴급소환', 'c1'], '-']);
  await openFor('Magic_01'); ok('linked first and picked', await tiles(), ['▶2:연결됨', '1:이름 같음', '1:이름 없는']);
  await p.click('#r20-abt .tile.cp >> nth=1'); await p.click('#r20-abt .go'); await W(150); ok('linking another keeps the first', [(await tok('g1'))[1], (await tok('g2'))[1]], ['c1', 'c1']);
  await openFor('Magic_01'); await p.click('#r20-abt .tw:has(.tile[title^="긴급소환"]) >> nth=0 >> .un'); await W(150);
  ok('✕ unlinks one · action stays while another is linked', [(await p.evaluate(() => __pg.thegraphics.models.filter(g => g.get('represents') === 'c1').length)), await acts()], [1, ['📜 긴급소환(토큰)']]);
  await openFor('Magic_01'); await p.click('#r20-abt .un'); await W(150); ok('last one unlinked → action removed', [await p.evaluate(() => __pg.thegraphics.models.filter(g => g.get('represents') === 'c1').length), await acts()], [0, []]);
  await undo(); ok('undo unlink brings the action back', await acts(), ['📜 긴급소환(토큰)']);

  // ── 복사해서 연결: 고른 칸의 토큰을 옆에 하나 더 · 원래 토큰은 그대로 · 다음엔 그 그림과 그 단추가 기본 ──
  await p.evaluate(() => { const gs = __pg.thegraphics; gs.models.length = 0;       // 실제처럼 같은 그림 더미: A 5개(두 자리) · B 3개 · C 는 모두 다른 데 연결
    const mk = (id, k, left, rep) => { const g = gs.create({ layer: 'objects', represents: rep || '', name: '', bar1_num_permission: 'editors', imgsrc: `https://files.d20.io/images/${k}/t/thumb.png?1`, width: 70, height: 70, left, top: 35 }); g.id = id; };
    ['a1', 'a2', 'a3'].forEach(i => mk(i, 'A', 35)); ['a4', 'a5'].forEach(i => mk(i, 'A', 245)); ['b1', 'b2', 'b3'].forEach(i => mk(i, 'B', 385)); mk('c1t', 'C', 525, 'cX'); __pg.attributes.zorder = 'a1,a2,a3,a4,a5,b1,b2,b3,c1t'; });
  await openFor('Magic_02');
  ok('same pictures in one tile · nothing remembered → top free token', await tiles(), ['A:5개', '▶B:3개', 'C:복사만']);
  await p.click('#r20-abt .tile.cp >> nth=2'); ok('linked elsewhere → copy only', await btns(), ['취소', '토큰 0개에 연결(꺼짐)', '●복사해서 연결']);
  await p.click('#r20-abt .tile.cp >> nth=0');
  ok('several spots → choose which', await p.$eval('#r20-abt .which', w => [w.hidden, [...w.querySelectorAll('option')].map(o => o.textContent + (o.selected ? '*' : ''))]), [false, ['4열 1행 — 2개 겹침*', '1열 1행 — 3개 겹침']]);
  await p.selectOption('#r20-abt .at', { label: '1열 1행 — 3개 겹침' }); await p.click('#r20-abt .go'); await W(150);
  ok('top of the chosen pile', await p.evaluate(() => __pg.thegraphics.models.filter(g => g.get('represents') === 'c1').map(g => g.id)), ['a3']); await undo();
  await openFor('Magic_02'); ok('one spot → no chooser', [await p.click('#r20-abt .tile.cp >> nth=1'), await p.$eval('#r20-abt .which', w => w.hidden)].slice(1), [true]);
  let n0 = await count(); await p.click('#r20-abt [data-mk=copy]'); await W(200);
  ok('copy next to it · linked · original untouched', [await last(), await count() - n0, await p.evaluate(() => __pg.thegraphics.get('b3').get('represents'))], [['화염', 'objects', 'B/t/thumb.png', '@455,35', '70×70', 'c1', 'Magic_02_Charge'], 1, '']);
  await undo(); ok('undo removes the copy', await count(), n0);
  await openFor('.repitem [name="attr_Magic_Name"]'); ok('picture and button remembered', [await tiles(), await btns(), await p.evaluate(() => document.activeElement.textContent)], [['A:5개', '▶B:3개', 'C:복사만'], ['취소', '토큰 1개에 연결', '●복사해서 연결'], '복사해서 연결']);
  await p.keyboard.press('Enter'); await W(200); ok('Enter copies · repeating row bar', (await last()).slice(0, 1).concat((await last()).slice(5)), ['치유', 'c1', 'repeating_acitems_-Mabc_Magic_Charge']);
  ok('repeating row action reads its own row', await p.evaluate(() => __c1.abilities.models.find(a => a.get('name') === '📜 치유').get('action').includes('repeating_acitems_-Mabc_Magic_Name')), true);

  // ── 덱 · 캐릭터 그림 ──
  await openFor('Magic_02'); await p.click('#r20-abt [data-tab=deck]'); ok('deck tab', [await p.$$eval('#r20-abt .tile', ts => ts.map(x => x.textContent)), await btns()], [['소환', '기사'], ['취소', '●꺼내서 연결(꺼짐)']]);
  await p.click('#r20-abt .tile:nth-child(2)'); await p.click('#r20-abt .mk'); await W(300); ok('from deck', [await last(), await p.evaluate(() => Campaign.decks.models[0].cards.models.length)], [['화염', 'objects', '6/b/max.png', '@700,350', '70×70', 'c1', 'Magic_02_Charge'], 3]);
  await openFor('Magic_01'); ok('last tab remembered', await p.$eval('#r20-abt .tabs [aria-selected="true"]', b => b.textContent), '덱에서 꺼내기');
  await p.click('#r20-abt [data-tab=file]'); await p.click('#r20-abt [data-mk=avatar]'); await W(300); ok('character picture', (await last()).slice(0, 3), ['긴급소환', 'objects', '9/vic/max.png']);

  // ── 미리보기 (v1.152.2): 옛 S3 주소는 files.d20.io 로 · webm 은 <video> · 많으면 찾기 칸 ──
  await p.evaluate(() => { localStorage.setItem('r20_abt_tab', 'copy'); const gs = __pg.thegraphics; gs.get('b1').attributes.imgsrc = 'https://s3.amazonaws.com/files.d20.io/images/3/old/thumb.png?1'; gs.get('b2').attributes.imgsrc = 'https://files.d20.io/images/2/fire/thumb.webm?1';
    for (let i = 0; i < 14; i++) gs.create({ layer: 'objects', represents: '', name: '정령 ' + i, imgsrc: `https://files.d20.io/images/z${i}/t/thumb.png?1`, width: 70, height: 70, left: 35, top: 35 }); });
  await openFor('Magic_01'); ok('old "copy" tab opens the map tab', await p.$eval('#r20-abt .tabs [aria-selected="true"]', b => b.textContent), '맵의 토큰');
  const pv = await p.$$eval('#r20-abt .tile :is(img, video)', ms => ms.map(m => m.tagName.toLowerCase() + ':' + new URL(m.src).host + new URL(m.src).pathname.split('/').slice(0, 3).join('/')));
  ok('previews: old S3 address · webm', [pv.includes('img:files.d20.io/images/3'), pv.some(x => x.startsWith('video:files.d20.io/images/2'))], [true, true]);
  await p.fill('#r20-abt .q', '정령 1'); ok('find by name', await p.$$eval('#r20-abt .tw', ts => ts.filter(t => t.getClientRects().length).map(t => t.textContent.replace(/[🖼✕]/gu, ''))), ['정령 13', '정령 12', '정령 11', '정령 10', '정령 1']);
  await p.keyboard.press('Escape'); await W(80); ok('Esc closes', !!(await p.$('#r20-abt')), false);
  // 플레이어에게는 안 보임
  await p.evaluate(() => { window.is_gm = false; }); await hover('[name="attr_Magic_01_Effect"]'); await W(450); await hover('[name="attr_Magic_01_Name"]'); ok('players see no 🎯', !!(await p.$('#r20-abt-chip')), false);
  console.log(`pass ${pass} · fail ${fail}`); console.log('errors:', errs); await b.close();
})();
