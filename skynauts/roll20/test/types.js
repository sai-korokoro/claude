// 시트 종류 전환 · 넘침 검사 (가상 Roll20): node skynauts/roll20/test/types.js [화면 그림을 둘 폴더]
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '../../..'), shots = process.argv[2];
// 넘치는 칸. .pt(초상화 틀)는 모서리에서 선이 서로 지나치게 그린 것, 마름모(dm · us · bub)는 돌린 그림, .sp 는 칸보다 큰 비공정 고리라 뺀다
const over = (f, w) => f.evaluate(w => { const r = document.querySelector('.sn'); r.style.width = w + 'px';
  const o = [...r.querySelectorAll('*')].filter(e => e.offsetParent && e.tagName !== 'SELECT' && !e.matches('.pt,.ho b,.sp,.bub,.ck,.ck *,.us *,.bt i,.lv *,.cl,.cl *,.die,.die *') && e.clientWidth
    && (e.scrollWidth > e.clientWidth + 1 || (e.matches('div,button') && e.scrollHeight > e.clientHeight + 2))).map(e => e.className || e.getAttribute('name') || e.tagName); r.style.width = ''; return o; }, w);
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sn-')), page0 = path.join(tmp, 'v.html');
  execFileSync('node', [path.join(root, 'roll20kit/view.js'), path.join(__dirname, '../sheet'), page0, path.join(__dirname, 'samples.json')]);
  fs.writeFileSync(page0, '<!doctype html><meta charset=utf-8>' + fs.readFileSync(page0, 'utf8'));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1300, height: 1000 } }), bad = [];
  p.on('pageerror', e => bad.push(`오류: ${e.message}`));
  await p.goto('file://' + page0); await p.waitForTimeout(800);
  const sheet = async () => (await p.$('#sheet')).contentFrame();
  await p.addStyleTag({ content: '#sheet{height:2600px!important}.frame-wrap{max-height:none!important}' });
  let f = await sheet();
  const sel = '.sn select[name=attr_sheet_type]';
  const types = await f.$$eval(`${sel} option`, o => o.map(x => x.value));
  if (types.length !== 5) bad.push(`종류 ${types.length}개 (5개여야 함)`);
  const shown = () => f.$$eval('.sn .pg', a => a.filter(e => getComputedStyle(e).display !== 'none').map(e => e.className));
  if ((await shown()).join() !== 'pg p-pc') bad.push(`처음 화면: ${await shown()}`);
  let ok = 0;
  for (const dark of [false, true]) {
    if (dark) { await p.check('#dark'); await p.waitForTimeout(200); }
    for (const t of types) {
      await f.selectOption(sel, t); await p.waitForTimeout(150);
      const s = await shown(); if (s.join() === `pg p-${t}`) ok++; else bad.push(`${t}: 보이는 쪽 ${s}`);
      for (const w of [760, 830, 1400]) {
        const o = await over(f, w);
        if (o.length) bad.push(`${t} ${w}px 넘침: ${o}`);
      }
      if (shots) await (await f.$('.sn')).screenshot({ path: path.join(shots, `st1-${dark ? 'd' : 'l'}-${t}.png`) });
    }
  }
  // 견본(목업 값 · 긴 글)을 넣은 다섯 장
  for (const [i, n] of [[1, 'mock'], [2, 'long']]) for (const dark of [true, false]) {
    await p.selectOption('#who', { index: i }); await p.setChecked('#dark', dark); await p.waitForTimeout(500);
    f = await sheet();
    for (const t of types) {
      await f.selectOption(sel, t); await p.waitForTimeout(120);
      if (!dark) for (const w of [760, 830, 1400]) { const o = await over(f, w); if (o.length) bad.push(`${n} ${t} ${w}px 넘침: ${o}`); }
      if (shots) await (await f.$('.sn')).screenshot({ path: path.join(shots, `st3-${dark ? 'd' : 'l'}-${n}-${t}.png`) });
    }
    await f.selectOption(sel, 'pc');
  }
  await p.selectOption('#who', { index: 0 }); await p.waitForTimeout(300);
  f = await sheet();
  // 비공정 시트의 선명 · 선장 = 트로피 시트의 칸
  await f.selectOption(sel, 'ship');
  await f.fill('.p-ship [name=attr_ship_name]', '시험'); await f.press('.p-ship [name=attr_ship_name]', 'Tab'); await p.waitForTimeout(150);
  if (await f.inputValue('.p-trophy [name=attr_ship_name]') !== '시험') bad.push('선명이 트로피 시트로 이어지지 않음');
  await b.close(); fs.rmSync(tmp, { recursive: true });
  bad.forEach(x => console.log('FAIL', x));
  console.log(`종류 전환 ${ok}/10 (밝은 5 · 다크 5) · 어긋남 ${bad.length}`);
  process.exit(bad.length ? 1 : 0);
})();
