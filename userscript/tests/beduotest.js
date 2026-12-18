// v1.137 일괄 편집기 3단계: 폴더 나란히 보기 (배경음악 · 저널) — 칸 2·3·4 · ▾ 폴더 고르기(구분선은 제목) · 줄의 ‹ › 옆 칸으로
// 여러 개 옮기기 · 칸 사이 끌기 · Ctrl = 복사 · 오른쪽 클릭 · 키보드(↑↓ Space Ctrl+→ Tab) · 미리듣기(나만) · 되돌리기 · 왼쪽 재생목록 칸 번호 · 저장 · 기억
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  const setup = clear => p.evaluate(clear => {
    if (clear) localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>';
    // 미리듣기: 실제 소리 없이 (재생 · 멈춤만)
    window.Audio = class { constructor(u) { this.src = u; this.currentTime = 0; this.duration = 60; this.volume = 1; } play() { return Promise.resolve(); } pause() {} addEventListener() {} removeAttribute() {} load() {} };
    const M = (id, a) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; }, save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), destroy() { window.__gone = (window.__gone || []).concat(id); }, on() {}, off() {},
      _getLatestBlob(f, cb) { setTimeout(() => cb(''), 5); }, updateBlobs() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, create: o => { const m = M('new' + arr.length, o); arr.push(m); return m; }, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f) });
    const T = [['t1', '빗소리 피아노', '비 피아노'], ['t2', '잊혀진 정원', '몽환 하프'], ['t3', '별빛 왈츠', '왈츠 로맨틱'], ['t4', '달빛 무도회', '왈츠'], ['t5', '요정의 숲', '하프 숲'], ['t6', '아침 카페', '일상'], ['t7', '칼날의 춤', '전투'], ['t8', '떠도는 곡', '']]
      .map(([id, title, tags]) => M(id, { title, volume: 40, loop: true, source: 'My Audio', track_id: id, tags }));
    let jb = window.__jb0 = window.__jb0 || JSON.stringify([{ n: '━ 분위기 ━', i: [], id: 's1' }, { n: '우울, 몽환', i: ['t1', 't2', 't3'], id: 'p1', s: 's' }, { n: '로맨틱, 판타지', i: ['t4', 't5'], id: 'p2', s: 's' },
      { n: '잔잔한 일상', i: ['t6'], id: 'p3', s: 's' }, { n: '━ 전투 ━', i: [], id: 's2' }, { n: '전투', i: ['t7'], id: 'p4', s: 's' }, 't8']);
    if (window.__jbSaved) jb = window.__jbSaved;
    const H = [['h1', '편지'], ['h2', '고서'], ['h3', '지도']].map(([id, name]) => M(id, { name, inplayerjournals: '', archived: false }));
    let jf = JSON.stringify([{ n: '1장', i: ['h1', 'h2'], id: 'f1' }, { n: '2장', i: ['h3'], id: 'f2' }]);
    window.Jukebox = { playlist: coll(T) };
    window.Campaign = { get: k => k === 'journalfolder' ? jf : k === 'jukeboxfolder' ? jb : null,
      save: o => { if (o.journalfolder) { jf = o.journalfolder; window.__jf = jf; } if (o.jukeboxfolder) { jb = o.jukeboxfolder; window.__jbSaved = jb; } }, on() {},
      handouts: coll(H), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 55;
  }, clear);
  await setup(true);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); });
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be.r20be-show');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '10px', top: '10px', width: '1300px', height: '640px' }); });
  const W = ms => p.waitForTimeout(ms || 120);
  const cols = () => p.$$eval('#r20be .r20be-dcol', cs => cs.map(c => c.querySelector('.r20be-dpick span').textContent + ':' + [...c.querySelectorAll('.r20be-drow .r20be-dnm b')].map(b => b.textContent).join(',')));
  const row = (c, name) => `#r20be .r20be-dcol[data-c="${c}"] .r20be-drow:has(.r20be-dnm b:text-is("${name}"))`;
  const pick = async label => { await p.click(`#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-is("${label}"))`); await W(); };

  // ── 배경음악: 나란히 켜기 ──
  await p.click('#r20be .r20be-tabs button:text-is("배경음악")'); await W(200);
  await p.click('#r20be .r20be-addr button:text-is("⇆ 나란히")'); await W(200);
  ok('two columns, first playlists', await cols(), ['우울, 몽환:빗소리 피아노,잊혀진 정원,별빛 왈츠', '로맨틱, 판타지:달빛 무도회,요정의 숲']);
  ok('tree and pane hidden', await p.$eval('#r20be .r20be-col.tree', e => getComputedStyle(e).display), 'none');
  ok('buttons: first ›, last ‹', await p.$$eval('#r20be .r20be-dcol', cs => cs.map(c => [...c.querySelector('.r20be-drow').querySelectorAll('.r20be-go')].map(g => g.textContent).join(''))), ['›', '‹']);
  ok('crumb', await p.$eval('#r20be .r20be-crumb', e => e.textContent), '배경음악›나란히 보기');
  await p.click('#r20be .r20be-dseg button:text-is("3")'); await W();
  ok('three columns', (await cols()).length, 3);
  ok('middle column both buttons', await p.$eval('#r20be .r20be-dcol[data-c="1"] .r20be-drow', r => [...r.querySelectorAll('.r20be-go')].map(g => g.textContent).join('')), '‹›');
  if (SHOT) await p.screenshot({ path: SHOT + '-bgm3.png', clip: { x: 10, y: 10, width: 1300, height: 640 } });

  // ── ‹ › 옮기기 · 여러 개 · 되돌리기 ──
  await p.click(row(0, '별빛 왈츠') + ' [data-go="1"]'); await W();
  ok('› moves one', await cols(), ['우울, 몽환:빗소리 피아노,잊혀진 정원', '로맨틱, 판타지:달빛 무도회,요정의 숲,별빛 왈츠', '잔잔한 일상:아침 카페']);
  ok('toast undo', await p.$$eval('#aio-toasts button', bs => bs.some(x => x.textContent === '되돌리기')), true);
  await p.click(row(1, '달빛 무도회')); await p.click(row(1, '요정의 숲'), { modifiers: ['Control'] }); await W();
  await p.click(row(1, '요정의 숲') + ' [data-go="1"]'); await W();
  ok('selected rows move together', await cols(), ['우울, 몽환:빗소리 피아노,잊혀진 정원', '로맨틱, 판타지:별빛 왈츠', '잔잔한 일상:아침 카페,달빛 무도회,요정의 숲']);
  await p.focus('#r20be .r20be-dlist[data-c="2"]'); await p.keyboard.press('Control+z'); await W();
  ok('ctrl+z (bgm)', await cols(), ['우울, 몽환:빗소리 피아노,잊혀진 정원', '로맨틱, 판타지:달빛 무도회,요정의 숲,별빛 왈츠', '잔잔한 일상:아침 카페']);

  // ── 끌기 · Ctrl 복사 ──
  await p.dragAndDrop(row(0, '빗소리 피아노'), '#r20be .r20be-dcol[data-c="2"] .r20be-dlist'); await W();
  ok('drag to non-adjacent column', (await cols())[2], '잔잔한 일상:아침 카페,빗소리 피아노');
  await p.keyboard.down('Control'); await p.dragAndDrop(row(1, '요정의 숲'), '#r20be .r20be-dcol[data-c="0"] .r20be-dlist'); await p.keyboard.up('Control'); await W();
  ok('ctrl+drag copies', (await cols()).slice(0, 2), ['우울, 몽환:잊혀진 정원,요정의 숲', '로맨틱, 판타지:달빛 무도회,요정의 숲,별빛 왈츠']);

  // ── 오른쪽 클릭 · 폴더 고르기 ──
  await p.click(row(1, '별빛 왈츠'), { button: 'right' }); await W();
  ok('row menu', await p.$$eval('#r20be .r20be-ctx:popover-open > .r20be-mi > button span', x => x.map(e => e.textContent)),
    ['‹ 1번 칸 우울, 몽환(으)로 옮기기', '› 3번 칸 잔잔한 일상(으)로 옮기기', '1번 칸 우울, 몽환에 복사', '3번 칸 잔잔한 일상에 복사', '▶ 미리듣기 (나만)', '삭제']);
  await pick('› 3번 칸 잔잔한 일상(으)로 옮기기');
  ok('menu move', (await cols())[2], '잔잔한 일상:아침 카페,빗소리 피아노,별빛 왈츠');
  await p.click('#r20be .r20be-dcol[data-c="2"] [data-pick]'); await W();
  ok('picker: separators are titles', await p.$$eval('#r20be .r20be-ctx:popover-open > *', xs => xs.map(x => x.matches('.aio-cap') ? '[' + x.textContent + ']' : x.matches('.sep') ? '-' : x.querySelector('span')?.textContent)),
    ['[3번 칸에 펼칠 폴더]', '재생목록 밖', '-', '[━ 분위기 ━]', '♪ 우울, 몽환  (1번 칸과 바꾸기)', '♪ 로맨틱, 판타지  (2번 칸과 바꾸기)', '♪ 잔잔한 일상', '[━ 전투 ━]', '♪ 전투']);
  await pick('♪ 전투');
  ok('column 3 now 전투', (await cols())[2], '전투:칼날의 춤');
  await p.click('#r20be .r20be-dcol[data-c="2"] [data-pick]'); await W(); await pick('♪ 잔잔한 일상');      // v1.140: 왼쪽 나무 대신 칸의 폴더 고르기
  ok('picker sets the column back', (await cols())[2], '잔잔한 일상:아침 카페,빗소리 피아노,별빛 왈츠');

  // ── 키보드 · 미리듣기 ──
  await p.click(row(0, '잊혀진 정원')); await p.keyboard.press('Space'); await W();
  ok('space plays (me only)', [await p.$eval(row(0, '잊혀진 정원') + ' [data-play]', x => x.getAttribute('aria-pressed')), await p.$eval('#r20be .r20be-now', e => e.textContent)], ['true', '▶ 잊혀진 정원 — 나만 듣는 중']);
  await p.keyboard.press('ArrowDown'); await W();
  ok('down keeps listening (unsaved copy plays its original)', [await p.$eval('#r20be .r20be-now', e => e.textContent), await p.$eval(row(0, '요정의 숲') + ' [data-play]', x => x.getAttribute('aria-pressed'))], ['▶ 요정의 숲 — 나만 듣는 중', 'true']);
  await p.keyboard.press('Space'); await W();
  ok('space stops', await p.$eval('#r20be .r20be-now', e => e.textContent), '');
  await p.keyboard.press('Control+ArrowRight'); await W();
  ok('ctrl+→ moves focused', (await cols())[1], '로맨틱, 판타지:달빛 무도회,요정의 숲,요정의 숲');
  await p.keyboard.press('Tab'); await W();
  ok('tab next column', await p.evaluate(() => document.activeElement.dataset.c), '1');

  // v1.143 곡 제목을 누르면 그 자리에서 태그 고치기 (Enter · 바깥 = 끝 · Esc = 처음 값 · F2)
  const sub = (c, name) => p.$eval(row(c, name), r => r.querySelector('.r20be-dnm small')?.textContent || '');
  await p.click(row(1, '달빛 무도회') + ' .r20be-dnm b'); await W();
  ok('title click → tag input', await p.$eval(row(1, '달빛 무도회') + ' input', i => [i.value, document.activeElement === i]), ['왈츠', true]);
  if (SHOT) await p.screenshot({ path: SHOT + '-tag.png', clip: { x: 10, y: 10, width: 1300, height: 360 } });
  await p.keyboard.press('End'); await p.keyboard.type(' 무도회'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await W();
  ok('enter keeps tags · arrows stay in the box', [await sub(1, '달빛 무도회'), await p.$eval(row(1, '달빛 무도회'), r => [r.classList.contains('sel'), !!r.querySelector('.r20be-dot')])], ['#왈츠 #무도회', [true, true]]);
  ok('focus back on the column', await p.evaluate(() => document.activeElement.dataset.c), '1');
  await p.keyboard.press('F2'); await W();
  await p.keyboard.type('엉뚱'); await p.keyboard.press('Escape'); await W();
  ok('F2 then Esc = as before', await sub(1, '달빛 무도회'), '#왈츠 #무도회');
  await p.click(row(1, '요정의 숲') + ' .r20be-dnm b'); await p.keyboard.type('#숲, 요정'); await p.click(row(0, '잊혀진 정원') + ' .r20be-dnm small'); await W();
  ok('click elsewhere keeps (#, comma ok) · that click still picks the row', [await sub(1, '요정의 숲'), await p.$eval(row(0, '잊혀진 정원'), r => r.classList.contains('sel'))], ['#숲 #요정', true]);
  await p.click(row(0, '잊혀진 정원') + ' .r20be-dnm b', { modifiers: ['Control'] }); await W();
  ok('ctrl+click on title = pick only', await p.$$eval('#r20be .r20be-duo input', x => x.length), 0);

  // ── 2칸으로 줄이기 · 끄기 · 기억 · 저장 ──
  await p.click('#r20be .r20be-dseg button:text-is("2")'); await W();
  ok('back to 2', (await cols()).length, 2);
  await p.click('#r20be .r20be-addr button:has-text("나란히 보기 ✕")'); await W();
  ok('closed: tree back', await p.$eval('#r20be .r20be-col.tree', e => getComputedStyle(e).display !== 'none'), true);
  ok('remembered', await p.evaluate(() => JSON.parse(localStorage.getItem('r20be_duo_bgm_55'))), { on: false, n: 2, cols: ['p1', 'p2', 'p3', 'p4'] });
  await p.keyboard.press('Control+s'); await W(1500);
  const jb = JSON.parse(await p.evaluate(() => window.__jbSaved || '[]'));
  ok('saved jukebox', jb.map(x => typeof x === 'string' ? x : x.n + '[' + x.i.join(',') + ']'),
    ['━ 분위기 ━[]', '우울, 몽환[t2]', '로맨틱, 판타지[t4,t5,new8]', '잔잔한 일상[t6,t1,t3]', '━ 전투 ━[]', '전투[t7]', 't8']);
  ok('copies made as tracks', await p.evaluate(() => Jukebox.playlist.models.slice(8).map(m => m.get('title') + '/' + m.get('track_id'))), ['요정의 숲/t5']);
  ok('tags saved', await p.evaluate(() => ['t4', 't5'].map(id => Jukebox.playlist.get(id).get('tags'))), ['왈츠 무도회', '숲 요정']);

  // ── 저널도 같은 틀 ──
  await p.click('#r20be .r20be-tabs button:text-is("저널")'); await W(200);
  await p.click('#r20be .r20be-tree .r20be-row:has-text("1장")', { button: 'right' }); await W();
  await pick('⇆ 나란히 보기');
  ok('journal columns', await cols(), ['저널 맨 위:1장,2장', '1장:편지,고서']);
  ok('journal folders movable', await p.$eval(row(0, '2장'), r => r.querySelectorAll('.r20be-go').length), 1);
  await p.click(row(1, '고서') + ' [data-go="-1"]'); await W();
  ok('journal ‹ to root', (await cols())[0], '저널 맨 위:1장,2장,고서');
  await p.dragAndDrop(row(0, '고서'), row(0, '2장')); await W();
  ok('drop on folder row = into it', (await cols())[0], '저널 맨 위:1장,2장');
  await p.dblclick(row(0, '2장')); await W();
  ok('dblclick folder enters in column', (await cols())[0], '2장:지도,고서');
  await p.click('#r20be .r20be-dcol[data-c="0"] [data-up]'); await W();
  ok('↑ in column', (await cols())[0], '저널 맨 위:1장,2장');
  await p.dblclick(row(1, '편지')); await W(300);
  ok('open item leaves side-by-side', [await p.$eval('#r20be', r => r.classList.contains('r20be-duomode')), await p.$eval('#r20be .r20be-crumb', e => e.textContent)], [false, '저널›1장']);

  // 다시 열어도 기억 (배경음악: 꺼 둔 채)
  await p.click('#r20be .r20be-tabs button:text-is("배경음악")'); await W(200);
  ok('bgm stays off', await p.$eval('#r20be', r => r.classList.contains('r20be-duomode')), false);
  await p.evaluate(() => { const r = document.getElementById('r20be'); r.style.width = '520px'; }); await W();
  await p.click('#r20be .r20be-addr button:text-is("⇆ 나란히")'); await W();
  ok('narrow: stacked, no h-scroll', [await p.$eval('#r20be .r20be-duo', e => getComputedStyle(e).gridTemplateColumns.split(' ').length), await p.$eval('#r20be', e => e.scrollWidth <= e.clientWidth + 1)], [1, true]);

  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
