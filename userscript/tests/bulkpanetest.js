// 일괄 편집기 굴림표 · 덱 · 매크로: 고르기 카드 · 이름 규칙 · 고른 것 지우기 · 저장(새로 만들기 · 순서 · 바뀐 칸 · 지우기)
// 2026-12-05 정리(D)에서 두 칸이 같이 쓰는 조각으로 묶은 것 — 정리 전 판과 출력이 같아야 한다
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.route(/files\.d20\.io/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"/>' }));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>';
    let seq = 0;
    const M = (id, a, home) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save(o) { if (o) Object.assign(a, o); }, destroy() { home.splice(home.indexOf(this), 1); }, toJSON: () => ({ ...a }) });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f),
      create: o => { const m = M('n' + (++seq), { ...o }, arr); arr.push(m); return m; } });
    const img = k => `https://files.d20.io/images/${k}/abc/thumb.png?1`;
    const items = []; ['고블린', '오크', '트롤'].forEach((name, i) => items.push(M('i' + i, { name, weight: 1, avatar: img(i) }, items)));
    const tables = []; const t1 = M('t1', { name: '적표', showplayers: false }, tables); t1.tableitems = coll(items); tables.push(t1);
    const cards = []; ['A', 'B', 'C'].forEach((name, i) => cards.push(M('c' + i, { name, avatar: img(10 + i), card_back: '', tooltip: '' }, cards)));
    const decks = []; const d1 = M('d1', { name: '카드덱', avatar: img(99), currentDeck: 'c0,c1,c2', discardPile: '' }, decks); d1.cards = coll(cards); decks.push(d1);
    window.Campaign = { get: k => k === 'journalfolder' || k === 'jukeboxfolder' ? '[]' : null, save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll(tables), decks: coll(decks), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) };
    window.currentPlayer = { id: 'p1', macros: coll([M('m1', { name: '공격', action: '/r 1d20', visibleto: '', istokenaction: false }, [])]) };
    window.is_gm = true;
    new MutationObserver(() => { const d = document.querySelector('dialog#aio-ask[open]'); if (d && !d.__seen) { d.__seen = 1; d.querySelector('.ft button:last-child').click(); } }).observe(document.body, { childList: true });
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be');
  const tab = async name => { await p.evaluate(n => [...document.querySelectorAll('#r20be button')].find(x => x.textContent.trim() === n)?.click(), name); await p.waitForTimeout(400); };
  const cards = () => p.$$eval('#r20be .r20be-tgrid .r20be-card', cs => cs.map(c => (c.classList.contains('chk') ? '☑' : '') + (c.querySelector('input')?.value ?? '') + (c.classList.contains('dirty') ? '*' : '')
    + ' [' + c.querySelector('.r20be-thumb').title + (c.querySelector('.r20be-back') ? ' +뒷면' : '') + ']').join(' | '));
  const pick = async i => { await p.click(`#r20be .r20be-tgrid .r20be-card:nth-child(${i}) .r20be-cb2`); await p.waitForTimeout(60); };
  const save = async () => { await p.click('#r20be button:has-text("저장")'); await p.waitForTimeout(1200); };

  // ── 굴림표: 1 · 3 고르기 → 이름 규칙 '적 {n}' 시작 5 → 이름 적용, 2 고르기 → 삭제, 저장
  await tab('굴림표'); await p.click('#r20be .r20be-row[data-id="t1"] [data-act="pick"]'); await p.waitForTimeout(300);
  console.log('표 처음:', await cards());
  await pick(1); await pick(3);
  console.log('표 띠:', await p.$eval('#r20be .r20be-tbar', e => e.innerText.replace(/\s+/g, ' ')));
  await p.fill('#r20be .r20be-tbar input[aria-label^="이름 규칙"]', '적 {n}'); await p.fill('#r20be .r20be-tbar input[aria-label="시작 번호"]', '5');
  console.log('미리보기:', await p.$eval('#r20be .r20be-tbar .prev', e => e.textContent));
  await p.click('#r20be .r20be-tbar button:has-text("이름 적용")'); await p.waitForTimeout(100);
  console.log('이름 적용 →', await cards());
  await p.click('#r20be .r20be-tbar button:has-text("선택 해제")'); await pick(2);
  await p.click('#r20be .r20be-tbar button.danger'); await p.waitForTimeout(100);
  console.log('삭제 →', await cards());
  await save();
  const tSaved = await p.evaluate(() => Campaign.rollabletables.get('t1').tableitems.models.map(m => m.get('name')).join(' / '));
  console.log('저장된 표:', tSaved);
  ok('table names applied and item deleted', tSaved === '적 5 / 적 6');

  // ── 덱: 2 고르기 → 이름 규칙 · 뒷면 적용, 1 고르기 → 선택 삭제, 저장 → 뽑을 순서에서도 빠짐
  await tab('덱'); await p.click('#r20be .r20be-row[data-id="d1"] [data-act="pick"]'); await p.waitForTimeout(300);
  console.log('덱 처음:', await cards());
  await pick(2);
  await p.fill('#r20be .r20be-tbar input[aria-label^="이름 규칙"]', '카드 {n}'); await p.fill('#r20be .r20be-tbar input[aria-label="시작 번호"]', '1');
  await p.click('#r20be .r20be-tbar button:has-text("이름 적용")'); await p.waitForTimeout(100);
  await p.fill('#r20be .r20be-tbar input[aria-label="뒷면 이미지 주소"]', 'https://files.d20.io/images/77/abc/thumb.png?1');
  await p.click('#r20be .r20be-tbar button:has-text("뒷면 적용")'); await p.waitForTimeout(100);
  console.log('이름 · 뒷면 →', await cards());
  await p.click('#r20be .r20be-tbar button:has-text("선택 해제")'); await pick(1);
  await p.click('#r20be .r20be-tbar button.danger'); await p.waitForTimeout(100);
  console.log('선택 삭제 →', await cards());
  await save();
  const dSaved = await p.evaluate(() => { const d = Campaign.decks.get('d1'); return d.cards.models.map(m => m.get('name') + (m.get('card_back') ? '(뒷면)' : '')).join(' / ') + ' | 뽑을 순서 ' + d.get('currentDeck'); });
  console.log('저장된 덱:', dSaved);
  ok('deck names, back and delete saved; draw order fixed', dSaved === '카드 1(뒷면) / C | 뽑을 순서 c1,c2');

  // ── 매크로: 이름 바꾸고 저장 → Roll20 에 바뀐 칸만
  await tab('매크로'); await p.click('#r20be .r20be-row[data-id="m1"] [data-act="pick"]').catch(() => {}); await p.waitForTimeout(300);
  const nm = await p.$('#r20be .r20be-pane input.r20be-in:not([type])');
  if (nm) { await nm.fill('강타'); await p.waitForTimeout(80); await save(); }
  const mSaved = await p.evaluate(() => { const m = currentPlayer.macros.get('m1'); return m.get('name') + ' · ' + m.get('action'); });
  console.log('저장된 매크로:', mSaved);
  ok('macro rename saved', mSaved === '강타 · /r 1d20');
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
