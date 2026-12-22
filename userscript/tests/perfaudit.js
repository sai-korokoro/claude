// 성능 점검 (회귀 묶음 밖): 큰 방(곡 2,600 · 저널 1,700줄 — 실제 방 크기, 작은 방은 SMALL=1) 가짜 Roll20 화면에 채팅 300줄 · 토큰 창 열고 닫기 등 DOM 변화를 일으키며
// Chrome 프로파일러로 올인원 코드의 함수별 시간을 모으고, document · window 이벤트 연결 수가 늘어나는지 본다
// node tests/perfaudit.js  (tests/serve.js 가 127.0.0.1:8766 에 떠 있어야 함)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const US = process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js');
const src = fs.readFileSync(US, 'utf8');
// 모듈 시작 줄: "const 이름 = (() => {" · 이름 붙은 맨 바깥 함수
const lines = src.split('\n'), mods = [];
lines.forEach((l, i) => { const m = l.match(/^(?:const|let|function)\s+([A-Za-z_$][\w$]*)/); if (m) mods.push([i + 1, m[1]]); });
const modOf = ln => { let lo = 0, hi = mods.length - 1, r = '(top)'; while (lo <= hi) { const mid = (lo + hi) >> 1; if (mods[mid][0] <= ln) { r = mods[mid][1]; lo = mid + 1; } else hi = mid - 1; } return r; };
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.addScriptTag({ url: '/sn/jquery.min.js' }); await p.addScriptTag({ url: '/sn/jquery-ui.min.js' });
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:300px"><div id="textchat"><div class="content"></div></div>'
      + '<div id="textchat-input"><div><select id="speakingas"><option>GM</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div></div>'
      + '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>'
      + '<div id="sidebarcontrol" style="position:fixed;right:300px;top:0;width:28px;height:28px"></div><div id="page-button"></div>'
      + '<div id="vm_zoom_buttons"><div class="zoomButtonsInner"><button class="plus">+</button><button class="minus">−</button><button><span class="level">100%</span></button></div></div>';
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], set() {}, save() {}, on() {}, off() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f) });
    const pg = M({ id: 'pg1', name: '폐공장', width: 20, height: 15, zorder: '' }); pg.thegraphics = coll([]); pg.thepaths = coll([]); pg.thetexts = coll([]);
    window.Campaign = { get: k => k === 'playerpageid' ? 'pg1' : '[]', save() {}, on() {}, off() {}, handouts: coll([]), characters: coll([M({ id: 'c1', name: '키리시마' })]), rollabletables: coll([]), decks: coll([]), pages: coll([pg]), players: coll([]), activePage: () => pg };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]), get: () => '' }; window.is_gm = true;
  });
  // v1.152.4: 빈 방으로 재서 '문제 없음'으로 놓친 적이 있다 → 줄 수를 실제 방만큼 (곡 줄에는 Roll20 처럼 음량 슬라이더)
  if (!process.env.SMALL) await p.evaluate(() => {
    const L = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
    document.querySelector('#jukebox .content').innerHTML = '<ol id="jukeboxfolderroot" class="dd-list">' + L(2600, i => `<li class="dd-item jukeboxitem" data-itemid="t${i}"><div class="dd-handle"></div><div class="dd-content"><span class="title">곡 ${i}</span><div class="volume"><input class="slider" type="range" min="0" max="100"></div><a class="play" data-isplaying="false"><span class="pictos">4</span></a></div></li>`) + '</ol>';
    document.querySelector('#journal .content').innerHTML = '<ol id="journalfolderroot" class="dd-list">' + L(1700, i => `<li class="dd-item journalitem" data-itemid="j${i}"><div class="dd-content"><div class="token"><img alt=""></div><div class="namecontainer"><span class="name">항목 ${i}</span></div></div></li>`) + '</ol>';
  });
  await p.addScriptTag({ path: US }); await p.waitForTimeout(800);
  const cdp = await p.context().newCDPSession(p);
  const listeners = async expr => { const { result } = await cdp.send('Runtime.evaluate', { expression: expr }); const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId }); return listeners.length; };
  const before = { doc: await listeners('document'), win: await listeners('window') };
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
  await cdp.send('Profiler.start');
  const t0 = Date.now();
  await cdp.send('Performance.enable'); const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value * 1000])); const m0 = await met();
  // 채팅 300줄 (한 줄씩, 사이사이 시간을 둬서 debounce 가 여러 번 돌게)
  for (let i = 0; i < 30; i++) {
    await p.evaluate(i => { const c = document.querySelector('#textchat .content'); for (let k = 0; k < 10; k++) { const d = document.createElement('div'); d.className = 'message general'; d.innerHTML = `<span class="by">키리시마:</span> 줄 ${i * 10 + k} <span class="inlinerollresult">7</span>`; c.appendChild(d); } }, i);
    await p.waitForTimeout(120);
  }
  const m1 = await met(), per1 = k => ((m1[k] - m0[k]) / 30).toFixed(1) + 'ms';
  console.log(`채팅 한 번마다: 스크립트 ${per1('ScriptDuration')} · 스타일 다시 계산 ${per1('RecalcStyleDuration')} · 배치 ${per1('LayoutDuration')}  (스타일이 10ms 를 넘으면 큰 방에서 느린 선택자 — cssaudit 'has')`);
  // 창 열고 닫기 20번 (jQuery UI 대화 상자 — 시트 · 핸드아웃 창 흉내)
  for (let i = 0; i < 20; i++) {
    await p.evaluate(() => { const d = document.createElement('div'); d.className = 'ui-dialog'; d.innerHTML = '<div class="ui-dialog-titlebar"><span class="ui-dialog-title">창</span></div><div class="ui-dialog-content">내용</div>'; document.body.appendChild(d); });
    await p.waitForTimeout(80);
    await p.evaluate(() => document.querySelector('.ui-dialog:last-of-type')?.replaceWith());
    await p.waitForTimeout(80);
  }
  const wall = Date.now() - t0;
  const { profile } = await cdp.send('Profiler.stop');
  const after = { doc: await listeners('document'), win: await listeners('window') };
  // 함수별 자기 시간 → 올인원 코드(스크립트 태그 안) 줄 → 모듈별로 모은다
  const dt = profile.timeDeltas, self = new Map(); const byId = new Map(profile.nodes.map(n => [n.id, n]));
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + (dt[i] || 0)));
  const per = new Map(); let ours = 0, total = 0;
  for (const [id, us] of self) {
    const n = byId.get(id), f = n.callFrame; total += us;
    if (!f.url.endsWith('.user.js') || f.lineNumber < 0) continue;
    const key = modOf(f.lineNumber + 1);
    per.set(key, (per.get(key) || 0) + us); ours += us;
  }
  const top = [...per].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, us]) => `${k.padEnd(22)} ${(us / 1000).toFixed(1)}ms`);
  console.log(`wall ${wall}ms · sampled total ${(total / 1000).toFixed(0)}ms · in script ${(ours / 1000).toFixed(0)}ms`);
  console.log('top modules (self time):\n  ' + top.join('\n  '));
  console.log(`listeners document ${before.doc} → ${after.doc} · window ${before.win} → ${after.win}`);
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
