// v1.152.4 일괄 편집기: 읽은 뒤 Roll20 쪽 폴더가 바뀌었으면(다른 GM · 다른 창) 통째로 덮어쓰기 전에 묻는다
// [취소] 저장 안 함 · [바뀐 폴더 남기기] 내 폴더 정리만 빠지고 내용은 저장 · [덮어쓰기] 예전처럼 · 안 바뀌었으면 안 묻는다
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const errs = [];
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  const room = async () => {
    const p = await b.newPage({ viewport: { width: 1366, height: 900 } }); p.setDefaultTimeout(6000); p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8766/blank.html');
    await p.evaluate(() => {
      localStorage.clear();
      document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>';
      const M = (id, a) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; }, save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), on() {}, off() {}, destroy() {},
        _getLatestBlob(f, cb) { setTimeout(() => cb(''), 5); }, updateBlobs() {} });
      const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), create: o => { const m = M('new' + arr.length, { ...o }); arr.push(m); return m; } });
      window.__v = { journalfolder: JSON.stringify([{ n: '1장', i: ['h1', 'h2'], id: 'f1' }, 'h3']), jukeboxfolder: JSON.stringify([{ n: '전투', i: ['t1'], id: 'g1' }, 't2']) }; window.__n = 0;
      window.Campaign = { get: k => window.__v[k] ?? null, save(o) { window.__n++; Object.assign(window.__v, o); }, on() {}, handouts: coll([['h1', '편지'], ['h2', '지도'], ['h3', '메모']].map(([id, name]) => M(id, { name, inplayerjournals: '', archived: false }))),
        characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
      window.Jukebox = { playlist: coll([['t1', '칼날'], ['t2', '빗소리']].map(([id, title]) => M(id, { title, volume: 50, loop: false, tags: '', playing: false }))) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 9;
      window.__tree = k => { const f = l => l.map(x => typeof x === 'string' ? x : x.n + '[' + f(x.i) + ']').join(' '); return f(JSON.parse(window.__v[k])); };
    });
    await p.addScriptTag({ content: us }); await p.waitForTimeout(400); await p.click('#r20-bebtn'); await p.waitForSelector('#r20be.r20be-show');
    return p;
  };
  const W = (p, ms) => p.waitForTimeout(ms || 150), tree = (p, k = 'journalfolder') => p.evaluate(k => window.__tree(k), k);
  const newFolder = async p => { await p.click('#r20be .r20be-addr button:has-text("새로 만들기")'); await W(p); await p.click('#r20be .r20be-ctx:popover-open button:has-text("폴더")'); await W(p); await p.keyboard.press('Enter'); await W(p, 200); };
  const save = async p => { await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+s'); await W(p, 400); };
  const other = p => p.evaluate(() => { const j = JSON.parse(window.__v.journalfolder); j[j.indexOf('h3')] = { n: '다른 GM', i: ['h3'], id: 'gX' }; window.__v.journalfolder = JSON.stringify(j); });
  const asked = p => p.$eval('#aio-ask', d => [d.querySelector('.hd, strong')?.textContent.replace('✕', '').trim(), [...d.querySelectorAll('.ls li')].map(x => x.textContent), [...d.querySelectorAll('.ft button')].map(x => x.textContent)]).catch(() => null);

  // 안 바뀌었으면 안 묻고 저장 · 이어서 또 저장해도 안 묻는다
  let p = await room();
  await newFolder(p); await save(p); ok('no change: no question', await asked(p), null); await W(p, 600);
  ok('no change: saved', await tree(p), '1장[h1 h2] h3 새 폴더[]');
  await newFolder(p); await save(p); ok('second save: no question', await asked(p), null); await p.close();

  // 바뀌었으면 묻는다 → 취소: 저장 안 함 (고친 것은 남음)
  p = await room();
  await newFolder(p); await other(p); await save(p);
  ok('changed: asks with list', await asked(p), ['저널 폴더가 그사이 바뀌었어요', ['메모: 맨 위 → 다른 GM'], ['취소', '바뀐 폴더 남기기', '덮어쓰기']]);
  ok('focus on cancel', await p.evaluate(() => document.activeElement.textContent), '취소');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT });
  await p.click('#aio-ask .ft button:has-text("취소")'); await W(p, 500);
  ok('cancel: nothing written', [await tree(p), await p.evaluate(() => window.__n)], ['1장[h1 h2] 다른 GM[h3]', 0]);
  // 바뀐 폴더 남기기: 이름 고친 것은 저장, 폴더는 저쪽 그대로 · 편집기도 새 폴더로 다시 읽음
  await p.evaluate(() => { window.__names = () => window.Campaign.handouts.models.map(m => m.get('name')).join(); });
  await p.click('#r20be .r20be-tree .r20be-row:has-text("메모") [data-act="pick"], #r20be .r20be-tree .r20be-row:has-text("메모")'); await W(p); await p.keyboard.press('F2'); await W(p); await p.keyboard.type('새 메모'); await p.keyboard.press('Enter'); await W(p);
  await save(p); await p.click('#aio-ask .ft button:has-text("남기기")'); await W(p, 900);
  ok('keep theirs: folders kept, edits saved', [await tree(p), await p.evaluate(() => [window.__n, window.__names()])], ['1장[h1 h2] 다른 GM[h3]', [0, '편지,지도,새 메모']]);
  ok('keep theirs: editor re-read', await p.$$eval('#r20be .r20be-ntree .r20be-nrow', r => r.map(x => x.textContent.trim())), ['저널', '1장', '다른 GM']);
  await newFolder(p); await save(p); ok('after re-read: no question', await asked(p), null); await W(p, 600);
  ok('after re-read: saved on top', await tree(p), '1장[h1 h2] 다른 GM[h3] 새 폴더[]'); await p.close();

  // 덮어쓰기: 내 정리로
  p = await room();
  await newFolder(p); await other(p); await save(p); await p.click('#aio-ask .ft button:has-text("덮어쓰기")'); await W(p, 900);
  ok('overwrite: mine', await tree(p), '1장[h1 h2] h3 새 폴더[]');
  // 폴더를 안 건드렸으면 바뀌었어도 묻지 않고, 저쪽 폴더도 안 건드린다
  await other(p); await p.click('#r20be .r20be-tree .r20be-row:has-text("메모")'); await W(p); await p.keyboard.press('F2'); await W(p); await p.keyboard.type('메모 둘'); await p.keyboard.press('Enter'); await W(p); await save(p);
  ok('content only: no question', await asked(p), null); await W(p, 500);
  ok('content only: their folders kept', [await tree(p), await p.evaluate(() => window.Campaign.handouts.get('h3').get('name'))], ['1장[h1 h2] 다른 GM[h3] 새 폴더[]', '메모 둘']); await p.close();

  // 배경음악도 같다
  p = await room();
  await p.click('#r20be .r20be-tabs button:text-is("배경음악")'); await W(p, 200);
  await p.click('#r20be .r20be-tree .r20be-row:has-text("전투")'); await W(p); await p.keyboard.press('F2'); await W(p); await p.keyboard.type('전투곡'); await p.keyboard.press('Enter'); await W(p);        // 재생목록 이름도 폴더 구조에 든다
  await p.evaluate(() => { window.__v.jukeboxfolder = JSON.stringify([{ n: '전투', i: ['t1', 't2'], id: 'g1' }]); }); await save(p);
  ok('bgm: asks', (await asked(p))?.slice(0, 2), ['배경음악 폴더가 그사이 바뀌었어요', ['빗소리: 맨 위 → 전투']]);

  console.log(`pass ${pass} · fail ${fail}`); console.log('errors:', errs); await b.close();
})();
