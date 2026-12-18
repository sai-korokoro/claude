// v1.143.3 페이지 폴더: 폴더 기록에 부모 칸이 없는 방(실제 방 12-18)에서 페이지 path 앞쪽에 옛 자리(",드라코니언,이미지,")가 남아 있어도
// Roll20 처럼 '이미지'는 맨 위 · 그 페이지는 '이미지' 안 (폴더 위치는 폴더 기록이 기준) · 저장하면 옛 path 를 지금 자리로
// v1.143.4 하위 폴더는 폴더 기록의 path 칸 (실제 방에서 확인) — 하위 폴더가 아직 없는 방에서도 폴더를 다른 폴더 안으로 옮기고 저장
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div>';
    window.__w = []; window.__fb = [];
    const D = '-Mfolder000000000drac', I = '-Mfolder000000000imgs';
    const DB = { pageFolders: { [D]: { id: D, name: '드라코니언', placement: 6 }, [I]: { id: I, name: '이미지 소재 보관소', placement: 10 } } };
    const ref = path => {
      const parts = path.split('/').filter(Boolean).slice(1), get = () => parts.reduce((o, x) => o?.[x], DB);
      return { once: () => Promise.resolve({ val: () => JSON.parse(JSON.stringify(get() ?? null)) }), update: v => { __fb.push(parts.at(-1).slice(-4) + ' ' + JSON.stringify(v).replace(/-M\w+/g, x => x.slice(-4))); Object.assign(get(), v); return Promise.resolve(); }, set: () => Promise.resolve(), remove: () => Promise.resolve(), push: () => ({ key: '-Mnew' }) };
    };
    window.campaign_storage_path = '/campaign-77'; window.firebase = { database: () => ({ ref }) };
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f) });
    const pages = coll([]);
    const P = (id, name, path, placement) => { const a = { id, name, path, placement, width: 25, height: 25, showgrid: true, background_color: '#ffffff', archived: false };
      pages.models.push({ id, attributes: a, get: k => a[k], set() {}, on() {}, off() {}, save(o) { Object.assign(a, o); __w.push(name + ':' + Object.entries(o).map(([x, v]) => x + '=' + String(v).replace(/-M\w+/g, y => y.slice(-4))).join(',')); } }); };
    P('d1', '[블러드패스]', `,${D},`, 0);
    P('i1', '소재 1', `,${I},`, 0); P('i2', '소재 2', `,${I},`, 1);
    P('i3', '소재 옛 자리', `,${D},${I},`, 2);        // 예전에 드라코니언 안에 있던 때의 path
    P('pA', '화면조정', ',', 0);
    window.Campaign = { attributes: {}, get: x => x === 'playerpageid' ? 'pA' : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages, players: coll([]), activePage: () => pages.models[0] };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 77;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  const W = ms => p.waitForTimeout(ms || 150);
  await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '10px', top: '10px', width: '1000px', height: '600px' }); });
  await p.click('#r20be .r20be-tabs button:text-is("페이지")'); await W(400);
  await p.click('#r20be .r20be-addr button:has-text("보기")'); await p.click('#r20be .r20be-ctx:popover-open button:has(span:text-is("자세히"))'); await W();
  const ntree = () => p.$$eval('#r20be .r20be-ntree .r20be-nrow', rs => rs.map(r => '·'.repeat(+r.getAttribute('aria-level') - 1) + r.querySelector('.r20be-nn > span').textContent));
  const nrow = name => `#r20be .r20be-ntree .r20be-nrow:has(.r20be-nn > span:text-is("${name}"))`;
  const names = () => p.$$eval('#r20be .r20be-tree .r20be-row', rs => rs.map(r => r.querySelector('.r20be-nm span').textContent));
  ok('folder record wins: 이미지 at the top level', await ntree(), ['페이지', '·드라코니언', '·이미지 소재 보관소']);
  await p.click(nrow('드라코니언') + ' .r20be-nn'); await W();
  ok('드라코니언: only its own page', await names(), ['[블러드패스]']);
  await p.click(nrow('이미지 소재 보관소') + ' .r20be-nn'); await W();
  ok('이미지: page with old path counted here (path end)', await names(), ['소재 1', '소재 2', '소재 옛 자리']);
  // 하위 폴더가 없는 방이어도 폴더 안으로 옮기기 · 새 하위 폴더 가능
  await p.click(nrow('이미지 소재 보관소'), { button: 'right' }); await W();
  ok('move into folder · new subfolder enabled', await p.$$eval('#r20be .r20be-ctx:popover-open .r20be-mi > button:is(:has(span:text-is("폴더로 옮기기")), :has(span:text-is("새 하위 폴더")))', bs => bs.map(b => b.disabled)), [false, false]);
  await p.keyboard.press('Escape');
  // 아무 페이지 하나를 고쳐 저장하면 옛 path 도 Roll20 이 보이는 자리(",이미지,")로
  await p.click('#r20be .r20be-tree .r20be-row:has(.r20be-nm span:text-is("소재 1"))', { button: 'right' }); await W();
  await p.click('#r20be .r20be-ctx:popover-open .r20be-mi > button:has(span:text-is("보관"))'); await W();
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+s'); await W(900);
  ok('save: old path fixed · others untouched', (await p.evaluate(() => __w)).sort(), ['소재 1:archived=true', '소재 옛 자리:path=,imgs,']);
  // 트리에서 드라코니언을 이미지 안으로 → 저장: 폴더 기록 path · 안의 페이지 path
  await p.evaluate(() => { __w.length = 0; __fb.length = 0; });
  await p.dragAndDrop(nrow('드라코니언'), nrow('이미지 소재 보관소'), { targetPosition: { x: 40, y: 13 } }); await W();
  ok('folder into folder', await ntree(), ['페이지', '·이미지 소재 보관소', '··드라코니언']);
  await p.focus('#r20be .r20be-tree'); await p.keyboard.press('Control+s'); await W(900);
  ok('save: folder record path + page path', [(await p.evaluate(() => __fb)).filter(x => x.startsWith('drac')), await p.evaluate(() => __w)], [['drac {"placement":0,"path":",imgs,"}'], ['[블러드패스]:path=,imgs,drac,']]);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
