// 2026-12-05 코드 정리(A~G): 같은 일을 하는 코드를 공용 하나로 — 동작은 그대로
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addStyleTag({ url: '/sn/jquery-ui.min.css' });
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear(); window.__fit = false;
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"><div id="textchat"><div class="content"></div></div></div>'
      + '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div><div id="page-button"></div>'
      + '<div id="textchat-input"><div><select id="speakingas"><option>GM</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div>'
      + '<div id="vm_zoom_buttons"><div class="zoomButtonsInner"><button class="plus">+</button><button class="minus">−</button><button class="lvb"><span class="level">100%</span></button></div></div>';
    // 가짜 배율 메뉴: 숫자를 누르면 'Zoom to Fit'
    document.querySelector('.lvb').addEventListener('click', () => {
      if (document.getElementById('zmenu')) return;
      document.body.insertAdjacentHTML('beforeend', '<div id="zmenu"><input value="100"><ul><li class="zf">Zoom to Fit</li></ul></div>');
      document.querySelector('#zmenu .zf').addEventListener('click', () => { window.__fit = true; document.getElementById('zmenu').replaceWith(); });
    });
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], save() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    const pg = M({ id: 'pg1', name: '폐공장', width: 20, height: 15, zorder: '' }); pg.thegraphics = coll([]); pg.thepaths = coll([]); pg.thetexts = coll([]);
    window.Campaign = { get: k => k === 'playerpageid' ? 'pg1' : '[]', save() {}, on() {}, handouts: coll([]), characters: coll([M({ id: 'c1', name: '키리시마' })]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  const src = us.split('\n');

  // ── A. 설정 저장은 aioPref 하나로: localStorage 를 직접 쓰는 곳은 aioPref 정의뿐
  const raw = src.map((l, i) => [i + 1, l]).filter(([, l]) => /localStorage\.(setItem|removeItem|getItem)\(/.test(l));
  console.log('raw localStorage lines:', raw.map(x => x[0]).join(','));
  ok('A: localStorage only inside aioPref', raw.length === 3 && raw.every(([, l]) => /^\s+(get|set|del): /.test(l)));
  ok('A: no module-local ls() helper', !/const ls = \(k, v\)/.test(us));
  // 저장 공간이 꽉 차도(사생활 보호 창 등) 설정을 바꾸다 멈추지 않는다
  await p.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; Storage.prototype.removeItem = function () { throw new DOMException('no', 'SecurityError'); }; });
  await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '>맵 장면'); await p.waitForTimeout(60); await p.keyboard.press('Enter'); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#r20-mscn .leave')?.click()); await p.waitForTimeout(100);
  await p.keyboard.press('Control+KeyF'); await p.fill('#r20-qf input', '키리'); await p.waitForTimeout(80); await p.keyboard.press('Escape');
  const before = errs.length;
  ok('A: full storage → no errors while changing settings', errs.length === 0);

  // ── E. CSS 덧쓰기 없음: 같은 선택자(중첩 풀어서) · 같은 조건에서 앞에 쓴 값을 뒤에서 다시 덮는 곳 0
  const over = await p.evaluate(() => {
    const split = sel => { const a = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { a.push(cur.trim()); cur = ''; } else cur += ch; } a.push(cur.trim()); return a; };
    const resolve = r => { let sels = split(r.selectorText); let q = r.parentRule; while (q) { if (q instanceof CSSStyleRule) { const ps = split(q.selectorText); sels = sels.flatMap(s => ps.map(pp => s.includes('&') ? s.replaceAll('&', pp) : pp + ' ' + s)); } q = q.parentRule; } return sels; };
    const ctxOf = r => { const c = []; let q = r.parentRule; while (q) { if (!(q instanceof CSSStyleRule)) c.push(q.conditionText || ''); q = q.parentRule; } return c.join('/'); };
    const seen = new Map(), out = [];
    const walk = rules => { for (const r of rules) { if (r instanceof CSSStyleRule) { const c = ctxOf(r); resolve(r).forEach(s => { for (let i = 0; i < r.style.length; i++) { const k = r.style[i], pr = r.style.getPropertyPriority(k), key = c + '|' + s.replace(/\s+/g, ' ') + '|' + k, prev = seen.get(key);
      if (prev && !(prev === 'important' && !pr)) out.push(key); if (!prev || !(prev === 'important' && !pr)) seen.set(key, pr); } }); } if (r.cssRules) walk(r.cssRules); } };
    walk(document.getElementById('r20-addon-style').sheet.cssRules); return out;
  });
  console.log('overridden:', JSON.stringify(over));
  ok('E: no CSS declaration overridden by a later same-selector rule', over.length === 0);

  // ── C. 작은 도구는 공용 하나씩: 기다리기 · id · 굴림 질문 글
  ok('C: one sleep helper (aioSleep)', !/const (sleep|wait) = ms =>/.test(us) && (us.match(/new Promise\(r => setTimeout\(r,/g) || []).length === 1);
  ok('C: one id maker (aioId)', (us.match(/Date\.now\(\)\.toString\(36\)/g) || []).length === 1);
  ok('C: one roll-query escape (qEsc)', (us.match(/"&#124;"/g) || []).length === 1);

  // ── B. 맵 서랍 옆 창 3개(맵 장면 · 맵 맞추기 · 코코포리아 가져오기)는 한 틀: 단추 왼쪽에 붙어 뜨고 · 창 안 Esc = 닫기
  ok('B: one tray-popup placement', (us.match(/right: zpx\(Math\.round\(innerWidth - r\.left \+ 8\)\)/g) || []).length === 1);
  if (!(await p.$('#r20-maptray:not([hidden])'))) await p.evaluate(() => document.querySelector('#r20-mapshot .main')?.click());
  await p.evaluate(() => document.querySelectorAll('#r20-mscn, #r20-fit, #r20-ccf').forEach(e => { if (!e.hidden) e.querySelector('.x')?.click(); }));       // A 에서 연 창은 닫고 시작
  await p.waitForTimeout(200);
  for (const [b, id] of [['.scn', '#r20-mscn'], ['.fit', '#r20-fit'], ['.imp', '#r20-ccf']]) {
    await p.evaluate(b => document.querySelector('#r20-maptray ' + b)?.click(), b); await p.waitForTimeout(200);
    const r = await p.evaluate(id => { const e = document.querySelector(id), t = document.querySelector('#r20-maptray'); if (!e || e.hidden) return null; const a = e.getBoundingClientRect(), c = t.getBoundingClientRect(); return { right: Math.round(a.right), trayLeft: Math.round(c.left) }; }, id);
    await p.evaluate(id => document.querySelector(id + ' button')?.focus(), id); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
    const closed = await p.evaluate(id => document.querySelector(id).hidden, id);
    console.log(id, JSON.stringify(r), 'closed:', closed);
    ok(`B: ${id} opens beside the tray, Esc closes`, !!r && r.right <= r.trayLeft && closed);
  }

  // ── D. 일괄 편집기: 굴림표 · 덱 칸의 고르기 카드 · 저장 조각은 한 벌 (동작은 bulkpanetest)
  ok('D: one pick-card, one name rule, one item save', (us.match(/"aria-label": "선택", html: ICON.check/g) || []).length === 1 && (us.match(/split\("\{n\}"\)/g) || []).length === 1 && (us.match(/it\.moved = false;/g) || []).length === 1);

  // ── F. 채팅 입력칸: 모양 · 색은 CSS (.r20ci-btn · .on · --c) — 코드가 style 로 칠하지 않는다. 다른 이름 판단은 extraSpeaker 하나
  ok('F: no inline painting helpers left', !/sharedBtnStyle|applyBtnColors|addStyleRefresh|IDLE_BG/.test(us) && (us.match(/const originalName/g) || []).length === 0);
  const ci = await p.evaluate(async () => {
    const d = document.getElementById('custom-desc-toggle'); if (!d) return null;
    d.click(); await new Promise(r => setTimeout(r, 300));
    const on = getComputedStyle(d).backgroundColor, st = d.getAttribute('style') || '';
    d.click(); await new Promise(r => setTimeout(r, 300));
    return { on, off: getComputedStyle(d).backgroundColor, st, wrap: document.getElementById('custom-speaker-wrap')?.getAttribute('style') || '' };
  });
  console.log('desc:', JSON.stringify(ci));
  ok('F: desc toggles by class (accent ↔ white), no inline style', !!ci && ci.on === 'rgb(225, 0, 133)' && ci.off === 'rgb(255, 255, 255)' && !/background|color/.test(ci.st) && !ci.wrap);

  // 다른 이름을 쓰면 /as "이름" 으로 보내고, 고른 캐릭터 이름 그대로면 그냥 보낸다
  const sent = await p.evaluate(async () => {
    const ta = document.querySelector('#textchat-input textarea'), nm = document.getElementById('custom-speaker-name'), out = [];
    if (!ta || !nm) return null;
    ta.classList.add('ui-autocomplete-input');
    document.getElementById('chatSendBtn').addEventListener('click', () => { out.push(ta.value); ta.value = ''; });
    const send = (who, text) => { nm.value = who; nm.dispatchEvent(new Event('input')); ta.value = text; ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); };
    send('엑스트라', '안녕'); send('GM', '그냥');
    return out;
  });
  console.log('sent:', JSON.stringify(sent));
  ok('F: other name → /as, same name → plain', JSON.stringify(sent) === JSON.stringify(['/as "엑스트라" 안녕', '그냥']));

  // ── 리뷰 반영 (v1.125.5): 같은 작은 도구는 하나 · 안 쓰는 재기 · 죽은 CSS 없음
  const once = re => (us.match(re) || []).length;
  ok('R: one chosung / image key / num / page / blob / unescape / jukebox row helper',
    once(/"ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"/g) === 1 && once(/\/\(\?:thumb\|med\|max\|original\)\\\.\[a-z0-9\]\+\$\/i, ""\)/g) === 1
    && once(/parseFloat\(m\?\.get\?\.\(k\)\)/g) === 1 && once(/_getLatestBlob\(/g) === 1 && !/const unesc = /.test(us) && once(/li\.jukeboxitem\[data-itemid="\$\{CSS\.escape\(id\)\}"\]/g) === 1);
  ok('R: no unused jukebox indent measuring, no dead .r20jb-step', !/--r20jb-ind"|ResizeObserver\(es => \{\n\s+rootShown|\.r20jb-step/.test(us));
  // 이모지 창: 그리기 (내 것 목록은 한 번만 읽음)
  await p.evaluate(() => document.getElementById('custom-emoji-toggle')?.click()); await p.waitForTimeout(200);
  const emo = await p.evaluate(() => { const its = [...document.querySelectorAll('#r20-emoji .grid .it')]; return { n: its.length, title: its[0]?.title || '' }; });
  console.log('emoji:', JSON.stringify(emo));
  ok('R: emoji palette draws its items', emo.n > 10 && /클릭: 넣기/.test(emo.title));

  // ── 진단: 잡히지 않은 오류의 줄 번호 기준(AIO_LINE_OFF)이 그 줄의 실제 번호와 같아야 한다 (줄이 밀리면 시험이 알려 줌)
  const lo = src.findIndex(l => l.startsWith('const AIO_LINE_OFF'));
  ok('diag: line base literal matches its own line', lo >= 0 && src[lo].includes(`l - ${lo + 1} :`) && src[lo].includes(`(${lo + 1} —`));

  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
