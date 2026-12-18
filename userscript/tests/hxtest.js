// v1.140 일괄 편집기 HTML 편집기: 편집 방식은 서식 · HTML 둘 · 색 층과 글칸이 겹쳐 맞음 · 줄 번호 · 지금 줄 · 줄 바꿈 · 줄 정리(화면 모양 그대로 · Ctrl+Z)
// Ctrl+F 찾기(빠른 찾기 대신) · Tab 들여쓰기 · 미리보기 나란히 · 고친 것 저장
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
const LONG = '이 외에도 몇몇 이경과 왕래하기 위한 마법문이 존재합니다. 알렉산드리아 도서관과 마법문으로 연결된 대표적인 이경은 아래의 여덟 군데입니다. '.repeat(3);
const DOC = `<div style="max-width:600px"><h2 style="color:#4a2a6a">대법전</h2><p>첫 줄<br>둘째 줄 &amp; 셋째</p><!-- 메모 --><div class="box"><p>${LONG}</p><ul><li>아방궁</li><li>크레도의 탑</li></ul></div><pre>  그대로
    두기 </pre><table><tr><td>칸 <b>굵게</b></td><td><img src="a.png"></td></tr></table></div>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(D => {
    localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>';
    const BL = {};
    const M = (id, a, blobs = {}) => { BL[id] = blobs; return { id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), on() {}, off() {},
      _getLatestBlob(f, cb) { setTimeout(() => cb(BL[id][f] ?? ''), 5); }, updateBlobs(o) { Object.assign(BL[id], o); window.__saved = o; } }; };
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f) });
    const H = [M('h1', { name: '대법전', inplayerjournals: '', archived: false }, { notes: D, gmnotes: '' })];
    window.Campaign = { get: k => k === 'journalfolder' ? JSON.stringify(['h1']) : k === 'jukeboxfolder' ? '[]' : null, save() {}, on() {},
      handouts: coll(H), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 5;
  }, DOC);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); });
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be.r20be-show');
  await p.evaluate(() => { const r = document.getElementById('r20be'); Object.assign(r.style, { left: '20px', top: '20px', width: '1300px', height: '820px' }); });
  const W = ms => p.waitForTimeout(ms || 120);
  const TA = '#r20be .r20be-hxta', HL = '#r20be .r20be-hxhl';
  await p.dblclick('#r20be .r20be-row:has(.r20be-nm span:text-is("대법전"))'); await W(300);

  // ── 편집 방식 · 틀 ──
  ok('modes: HTML only (no rich editor here)', await p.$$eval('#r20be .r20be-mode button', bs => bs.map(b => b.textContent)), ['HTML']);
  ok('no part / text modes anywhere', await p.$$eval('#r20be :is(.r20be-stage, .r20be-plist, .r20be-warn)', x => x.length), 0);
  ok('toolbar in the tab row', await p.$$eval('#r20be .r20be-edh .r20be-hxbar button', bs => bs.map(b => b.textContent)), ['⇤ 줄 정리', '↵ 줄 바꿈', '🔍 찾기', '◫ 미리보기']);
  ok('textarea holds the html', await p.$eval(TA, t => t.value), DOC);
  ok('one layer line per text line', await p.evaluate(([a, h]) => document.querySelector(h).children.length === document.querySelector(a).value.split('\n').length, [TA, HL]), true);
  ok('colors: tag · attr · value · entity · comment', await p.$eval(HL, h => ['.t', '.a', '.v', '.e', '.c'].map(s => h.querySelector(s)?.textContent)), ['div', 'style', '"max-width:600px"', '&amp;', '<!-- 메모 -->']);
  ok('text is see-through, caret shows', await p.$eval(TA, t => [getComputedStyle(t).color, getComputedStyle(t).caretColor !== 'rgba(0, 0, 0, 0)']), ['rgba(0, 0, 0, 0)', true]);
  ok('same font box for both layers', await p.evaluate(([a, h]) => { const x = getComputedStyle(document.querySelector(a)), y = getComputedStyle(document.querySelector(h));
    return ['font', 'paddingLeft', 'paddingTop', 'lineHeight', 'whiteSpace', 'width'].every(k => x[k] === y[k]); }, [TA, HL]), true);
  // 줄 바꿈 켜짐(기본): 긴 한글 줄이 접혀도 두 층의 높이가 같다
  // 글칸이 내용만큼일 때의 높이 = 색 층 줄들의 높이 (+ 위아래 여백) — 줄이 같은 곳에서 접혀야 같다
  const sameH = () => p.evaluate(([a, h]) => { const t = document.querySelector(a), l = document.querySelector(h); t.style.alignSelf = 'start';
    const r = [Math.round(t.scrollHeight), Math.round(l.lastElementChild.getBoundingClientRect().bottom - l.getBoundingClientRect().top + 8)]; t.style.alignSelf = ''; return r[0] === r[1] && r[0] > 40; }, [TA, HL]);
  ok('wrap on: heights match', await sameH(), true);
  if (SHOT) await p.screenshot({ path: SHOT + '-open.png', clip: { x: 20, y: 20, width: 1300, height: 820 } });

  // ── 줄 정리: 화면 모양 그대로 · 되풀이해도 같음 · Ctrl+Z ──
  await p.click('#r20be .r20be-hxbar button:text-is("⇤ 줄 정리")'); await W(200);
  const tidy = await p.$eval(TA, t => t.value);
  ok('tidy output', tidy.split('\n').slice(0, 9), ['<div style="max-width:600px">', '  <h2 style="color:#4a2a6a">대법전</h2>', '  <p>첫 줄<br>', '    둘째 줄 &amp; 셋째</p>', '  <!-- 메모 -->',
    '  <div class="box">', `    <p>${LONG.trim()}</p>`, '    <ul>', '      <li>아방궁</li>']);
  ok('pre kept as is', tidy.includes('<pre>  그대로\n    두기 </pre>'), true);
  ok('same look (rendered text)', await p.evaluate(([a, c]) => { const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:-9999px;width:600px'; document.body.append(box);
    const txt = h => { box.innerHTML = h; return box.innerText; }; const r = txt(a) === txt(c); box.remove(); return r; }, [DOC, tidy]), true);
  await p.click('#r20be .r20be-hxbar button:text-is("⇤ 줄 정리")'); await W(200);
  ok('tidy twice = same', await p.$eval(TA, t => t.value), tidy);
  ok('tidied → unsaved badge', await p.$eval('#r20be .r20be-badge', e => !e.hidden), true);
  await p.focus(TA); await p.keyboard.press('Control+z'); await W(200);
  ok('ctrl+z undoes tidy', await p.$eval(TA, t => t.value), DOC);
  await p.keyboard.press('Control+y'); await W(200);
  ok('ctrl+y redoes', await p.$eval(TA, t => t.value), tidy);
  ok('layer follows', await p.evaluate(([a, h]) => document.querySelector(h).children.length === document.querySelector(a).value.split('\n').length, [TA, HL]), true);
  ok('wrap on: heights match after tidy', await sameH(), true);

  // ── 지금 줄 · 줄 · 칸 ──
  await p.evaluate(a => { const t = document.querySelector(a); t.focus(); const i = t.value.indexOf('<h2'); t.setSelectionRange(i + 3, i + 3); t.dispatchEvent(new Event('keyup')); }, TA);
  ok('cursor line marked', await p.$eval(HL, h => [...h.children].findIndex(l => l.classList.contains('cur'))), 1);
  ok('line · col shown', await p.$eval('#r20be .r20be-hxpos', e => e.textContent), '줄 2 · 칸 6');

  // ── 줄 바꿈 끄기: 가로로 길어짐 · 두 층 같음 · 기억 ──
  await p.click('#r20be .r20be-hxbar button:text-is("↵ 줄 바꿈")'); await W();
  ok('wrap off: wider than the box', await p.$eval('#r20be .r20be-hxcode', c => c.scrollWidth > c.clientWidth + 50), true);
  ok('wrap off: heights match', await sameH(), true);
  ok('wrap pref saved', await p.evaluate(() => localStorage.getItem('r20be_hx_wrap')), 'false');
  await p.click('#r20be .r20be-hxbar button:text-is("↵ 줄 바꿈")'); await W();
  ok('wrap back on', [await p.$eval('#r20be .r20be-hx', e => e.classList.contains('wrap')), await p.$eval('#r20be .r20be-hxbar button:text-is("↵ 줄 바꿈")', b => b.getAttribute('aria-pressed'))], [true, 'true']);

  // ── 타자 · Tab 들여쓰기 ──
  await p.evaluate(a => { const t = document.querySelector(a); t.focus(); t.setSelectionRange(0, 0); }, TA);
  await p.keyboard.type('<b>새</b>'); await W(150);
  ok('typing updates layer', await p.$eval(HL, h => h.children[0].textContent.startsWith('<b>새</b><div')), true);
  await p.keyboard.press('Tab'); await W();
  ok('tab = two spaces', (await p.$eval(TA, t => t.value)).startsWith('<b>새</b>  <div'), true);
  await p.evaluate(a => { const t = document.querySelector(a); const s = t.value.indexOf('  <h2'), e = t.value.indexOf('</p>', s) + 4; t.setSelectionRange(s, e); }, TA);
  await p.keyboard.press('Shift+Tab'); await W();
  ok('shift+tab outdents lines', (await p.$eval(TA, t => t.value)).split('\n').slice(1, 3), ['<h2 style="color:#4a2a6a">대법전</h2>', '<p>첫 줄<br>']);
  await p.keyboard.press('Escape'); await p.keyboard.press('Tab'); await W();
  ok('esc then tab leaves the box', await p.evaluate(() => !document.activeElement.classList.contains('r20be-hxta')), true);

  // ── Ctrl+F 찾기 (빠른 찾기 대신) ──
  await p.focus(TA); await p.keyboard.press('Control+f'); await W();
  ok('find bar opens, quick find does not', [await p.$eval('#r20be .r20be-hxfind', e => e.hidden), !!(await p.$('#r20-qf:not([hidden])'))], [false, false]);
  await p.keyboard.type('마법문'); await W();
  ok('count', await p.$eval('#r20be .r20be-hxfind .r20be-note', e => e.textContent), '1 / 6');
  ok('marks drawn', await p.$$eval(HL + ' mark', m => [m.length, m.filter(x => x.classList.contains('on')).length]), [6, 1]);
  await p.keyboard.press('Enter'); await W();
  ok('enter = next', await p.$eval('#r20be .r20be-hxfind .r20be-note', e => e.textContent), '2 / 6');
  await p.keyboard.press('Shift+Enter'); await p.keyboard.press('Shift+Enter'); await W();
  ok('shift+enter wraps to last', await p.$eval('#r20be .r20be-hxfind .r20be-note', e => e.textContent), '6 / 6');
  if (SHOT) await p.screenshot({ path: SHOT + '-find.png', clip: { x: 20, y: 20, width: 1300, height: 820 } });
  await p.keyboard.press('Escape'); await W();
  ok('esc: bar closed, match selected in the box', await p.evaluate(a => { const t = document.querySelector(a); return [document.querySelector('#r20be .r20be-hxfind').hidden, document.activeElement === t, t.value.slice(t.selectionStart, t.selectionEnd)]; }, TA), [true, true, '마법문']);
  ok('marks cleared', await p.$$eval(HL + ' mark', m => m.length), 0);

  // ── 미리보기 나란히 ──
  ok('preview on by default', await p.$eval('#r20be .r20be-hxpv', f => getComputedStyle(f).display !== 'none' && f.getAttribute('sandbox') === ''), true);
  await p.waitForTimeout(400);
  ok('preview follows edits', await p.$eval('#r20be .r20be-hxpv', f => f.srcdoc.includes('<b>새</b>')), true);
  await p.click('#r20be .r20be-hxbar button:text-is("◫ 미리보기")'); await W();
  ok('preview off', [await p.$eval('#r20be .r20be-hxpv', f => getComputedStyle(f).display), await p.evaluate(() => localStorage.getItem('r20be_hx_pv'))], ['none', 'false']);
  await p.click('#r20be .r20be-hxbar button:text-is("◫ 미리보기")'); await W();

  // ── 저장 ──
  await p.focus(TA); await p.keyboard.press('Control+s'); await W(1500);
  ok('saved html', await p.evaluate(() => unescape(window.__saved?.notes || '').startsWith('<b>새</b>  <div')), true);
  console.log(`pass ${pass} · fail ${fail}`);
  console.log('errors:', errs); await b.close();
})();
