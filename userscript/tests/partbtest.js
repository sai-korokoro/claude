// v1.128.0 시나리오 내비게이터 '클릭 넣기'(문단 눌러 입력칸에 · 넣은 표시는 핸드아웃마다 기억) · 캐릭터 값 판 − + · 그 자리 고치기
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const NOTES = { h1: '<p>마을에 도착한다.</p><blockquote>“어서 오세요.”</blockquote><ul><li>단서 하나</li><li>단서 둘</li></ul><p>분수대가 있다.</p>', h2: '<p>꽃집 주인.</p>' };
const setup = (p, keep) => p.evaluate(([NOTES, keep]) => {
  if (!keep) localStorage.clear();
  localStorage.setItem('r20_vb_common', JSON.stringify([['blood', '피'], ['memo', '메모']]));
  document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"><div id="textchat"><div class="content"></div></div>
    <div id="textchat-input" style="position:absolute;bottom:0;left:0;right:0"><div><select id="speakingas"><option value="player|p1">GM</option><option value="character|c1">하루카</option></select></div><textarea class="ui-autocomplete-input" style="width:100%;height:60px"></textarea><button id="chatSendBtn">Send</button></div></div>
    <div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px;background:#eee"></div><div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>`;
  const mk = (id, name) => ({ id, attributes: { name, inplayerjournals: '' }, get(k) { return this.attributes[k]; }, _getLatestBlob(f, cb) { setTimeout(() => cb(f === 'notes' ? NOTES[id] : ''), 10); } });
  const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
  let n = 0;
  const AC = () => { const hs = {}; const c = { models: [], on(e, f) { (hs[e] = hs[e] || []).push(f); }, off(e, f) { hs[e] = (hs[e] || []).filter(x => x !== f); }, fire(e, ...a) { (hs[e] || []).slice().forEach(f => f(...a)); },
    create(a) { const m = { id: 'a' + (++n), attributes: { ...a }, get: k => m.attributes[k], save(o) { Object.assign(m.attributes, o); c.fire('change', m); } }; c.models.push(m); c.fire('add', m, c); return m; } }; return c; };
  const ch = { id: 'c1', attributes: { name: '하루카', avatar: '' }, get(k) { return this.attributes[k]; }, on() {}, off() {} };
  ch.attribs = AC(); ch.abilities = coll([]); [{ name: 'blood', current: 12, max: 12 }, { name: 'memo', current: '메모', max: '' }].forEach(a => ch.attribs.create(a));
  window.__c1 = ch;
  const tree = [{ n: '시나리오', i: [{ n: '토끼', i: ['h1', 'h2'] }] }];
  window.Campaign = { get: k => k === 'journalfolder' ? JSON.stringify(tree) : '[]', save() {}, on() {}, handouts: coll([mk('h1', '▶본편'), mk('h2', 'NPC')]), characters: coll([ch]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
  window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
}, [NOTES, keep]);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  let p = await ctx.newPage();
  const errs = []; const watch = pg => pg.on('pageerror', e => errs.push(e.message));
  watch(p);
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  const ta = '#textchat-input textarea';
  const openNav = async () => {
    await p.click('#r20-snbtn'); await p.waitForTimeout(200);
    if (await p.$eval('#r20-sn .pq', e => !!e.offsetParent)) { await p.fill('#r20-sn .pq', '토끼'); await p.keyboard.press('Enter'); }      // 처음엔 고르기 · 다음부터는 읽던 시나리오가 바로
    await p.waitForTimeout(400);
  };
  await p.goto('http://127.0.0.1:8766/blank.html'); await setup(p, false);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await openNav();
  // ── 클릭 넣기: 끈 채로 누르면 아무 일 없음 · 켜고 누르면 입력칸에 · 넣은 문단은 흐리게 + ✓
  await p.click('#r20-sn .bd p:has-text("마을에 도착한다")'); await p.waitForTimeout(80);
  ok('off: clicking a paragraph does nothing', await p.$eval(ta, e => e.value) === '');
  await p.click('#r20-sn [data-a="clk"]'); await p.waitForTimeout(50);
  ok('toggle pressed and remembered', await p.$eval('#r20-sn [data-a="clk"]', e => e.getAttribute('aria-pressed')) === 'true' && await p.evaluate(() => localStorage.getItem('r20_sn_click')) === '1');
  await p.click('#r20-sn .bd p:has-text("마을에 도착한다")'); await p.waitForTimeout(60);
  await p.click('#r20-sn .bd li:has-text("단서 둘")'); await p.waitForTimeout(60);
  console.log('입력칸:', JSON.stringify(await p.$eval(ta, e => e.value)));
  ok('paragraphs go into the chat input, one per line (not sent)', await p.$eval(ta, e => e.value) === '마을에 도착한다.\n단서 둘');
  const sent = () => p.$$eval('#r20-sn .bd .sent', es => es.map(e => e.textContent.trim()));
  console.log('넣은 표시:', JSON.stringify(await sent()));
  ok('sent paragraphs marked', JSON.stringify(await sent()) === '["마을에 도착한다.","단서 둘"]');
  ok('mark looks dimmed with a check', await p.$eval('#r20-sn .bd .sent', e => getComputedStyle(e).opacity === '0.55' && getComputedStyle(e, '::before').content.includes('✓')));
  // ── 새로고침해도 표시가 남는다 (핸드아웃마다 기억)
  await p.close(); p = await ctx.newPage(); watch(p);
  await p.goto('http://127.0.0.1:8766/blank.html'); await setup(p, true);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await openNav();
  console.log('다시 연 뒤:', JSON.stringify(await sent()));
  ok('marks survive reload', JSON.stringify(await sent()) === '["마을에 도착한다.","단서 둘"]');
  // 다시 눌러도 또 넣을 수 있고, ↺ 로 그 장 표시 지우기
  await p.click('#r20-sn .bd p:has-text("마을에 도착한다")'); await p.waitForTimeout(60);
  ok('a marked paragraph can be inserted again', await p.$eval(ta, e => e.value) === '마을에 도착한다.');
  ok('reset button shows on that chapter', await p.$eval('#r20-sn section.ch[data-id="h1"] .rs', e => getComputedStyle(e).display !== 'none'));
  await p.click('#r20-sn section.ch[data-id="h1"] .rs'); await p.waitForTimeout(60);
  ok('reset clears the marks', (await sent()).length === 0 && !JSON.parse(await p.evaluate(() => localStorage.getItem('r20_sn_sent')) || '{}').h1);
  // 글을 끌어 고르면 클릭 넣기 대신 고른 글 [입력칸에 넣기]
  await p.fill(ta, '');
  const box = await p.$eval('#r20-sn .bd p:has-text("분수대가 있다")', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, h: r.height }; });
  await p.mouse.move(box.x + 1, box.y + box.h / 2); await p.mouse.down(); await p.mouse.move(box.x + 30, box.y + box.h / 2, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(100);
  ok('dragging to select does not insert', await p.$eval(ta, e => e.value) === '');

  // ── 캐릭터 값 판: 하루카로 말하면 판 → + · Shift − · 숫자 눌러 고치기 · 글 값은 − + 없음
  await p.selectOption('#speakingas', 'character|c1'); await p.waitForTimeout(300);
  const val = () => p.evaluate(() => __c1.attribs.models.find(a => a.get('name') === 'blood').get('current'));
  const row = 'span[data-n="blood"]';
  await p.hover('#r20-vb ' + row); await p.waitForTimeout(50);
  ok('− + show on hover', await p.$eval('#r20-vb ' + row + ' .dn', e => getComputedStyle(e).visibility === 'visible'));
  await p.click('#r20-vb ' + row + ' .dn[data-d="1"]'); await p.waitForTimeout(80);
  const v1 = await val();
  await p.click('#r20-vb ' + row + ' .dn[data-d="-1"]', { modifiers: ['Shift'] }); await p.waitForTimeout(80);
  const v2 = await val();
  console.log('+ →', v1, '| Shift − →', v2, '| 판:', await p.$eval('#r20-vb ' + row, e => e.textContent));
  ok('+1 and Shift −5 save the sheet value', v1 === 13 && v2 === 8 && (await p.$eval('#r20-vb ' + row + ' i', e => e.textContent)) === '8');
  await p.click('#r20-vb ' + row + ' i'); await p.waitForTimeout(50);
  await p.keyboard.press('Control+A'); await p.keyboard.type('20'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
  ok('click the number, type, Enter saves', await val() === 20 && (await p.$eval('#r20-vb ' + row + ' i', e => e.textContent)) === '20');
  await p.click('#r20-vb ' + row + ' i'); await p.keyboard.type('99'); await p.keyboard.press('Escape'); await p.waitForTimeout(80);
  ok('Esc cancels', await val() === 20 && !!(await p.$('#r20-vb ' + row + ' i')));
  ok('text values: no − +, still editable', !(await p.$('#r20-vb span[data-n="memo"] .dn')) && !!(await p.$('#r20-vb span[data-n="memo"] i[role]')));
  await p.click('#r20-vb span[data-n="memo"] i'); await p.keyboard.press('Control+A'); await p.keyboard.type('편지'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
  ok('text value saved as text', await p.evaluate(() => __c1.attribs.models.find(a => a.get('name') === 'memo').get('current')) === '편지');
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
