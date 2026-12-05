// v1.124.0 전수검사 고침: 빠른 찾기 명령 더하기 · 움직임 줄이기 · 글칸 높이(field-sizing) · Chrome 전용 정리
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
  const names = () => p.$$eval('#r20-qf .qf-it', rs => rs.map(r => r.querySelector('.qf-nm').textContent));
  const type = async s => { await p.fill('#r20-qf input', s); await p.waitForTimeout(60); };
  const run = async q => { await p.keyboard.press('Control+KeyF'); await type(q); await p.keyboard.press('Enter'); await p.waitForTimeout(400); };

  // ── 빠른 찾기 '>' 명령 목록에 새 명령이 보인다 (단추가 있는 것만)
  await p.keyboard.press('Control+KeyF'); await type('>');
  const list = await names();
  console.log('commands:', list.join(' | '));
  for (const n of ['맵 장면', '맵 맞추기', '코코포리아 맵 가져오기', '페이지 설정', '맵 전체보기', '대화 캡처', '말하는 사람 고르기', '방 이미지 열기', '맵 촬영'])
    ok('command: ' + n, list.includes(n));
  await p.keyboard.press('Escape');
  // ── 명령을 실행하면 그 단추를 누른 것과 같다
  await run('맵 장면'); ok('맵 장면 → 장면 창', await p.$eval('#r20-mscn', e => getComputedStyle(e).display !== 'none').catch(() => false));
  await p.evaluate(() => document.querySelector('#r20-mscn .x')?.click());
  await run('맵 전체보기'); await p.waitForTimeout(600); ok('맵 전체보기 → Zoom to Fit', await p.evaluate(() => window.__fit));
  await run('말하는 사람 고르기'); ok('말하는 사람 고르기 → 창', await p.$eval('#custom-journal-popup', e => e.classList.contains('show')).catch(() => false));
  await p.keyboard.press('Escape');

  // ── 움직임 줄이기: 창 밖의 되풀이 · 깜빡 효과도 꺼진다
  await p.emulateMedia({ reducedMotion: 'reduce' });
  const anim = await p.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<span class="r20home busy" id="t-home"></span><span class="r20wm-pin flash" id="t-pin"></span><div id="t-ms"><svg><path class="spin"/></svg></div>');
    document.getElementById('r20-mapshot')?.appendChild(document.getElementById('t-ms'));
    const a = id => getComputedStyle(document.getElementById(id)).animationName;
    return [a('t-home'), a('t-pin'), getComputedStyle(document.querySelector('#t-ms .spin')).animationName];
  });
  console.log('animations (reduce):', anim.join(' · '));
  ok('reduced motion stops busy / pin flash / spin', anim.every(x => x === 'none'));
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  // ── 글칸 높이: Chrome field-sizing 이 글만큼 늘린다 (일괄 편집기 내용칸 · 토큰 설정 툴팁 규칙)
  const fs2 = await p.evaluate(() => {
    const be = document.getElementById('r20be') || Object.assign(document.body.appendChild(document.createElement('div')), { id: 'r20be' });
    be.classList.add('r20be-show'); const ta = document.createElement('textarea'); ta.className = 'r20be-ta'; be.appendChild(ta);
    const h0 = ta.getBoundingClientRect().height; ta.value = Array(30).fill('줄').join('\n'); const h1 = ta.getBoundingClientRect().height;
    return { sizing: getComputedStyle(ta).fieldSizing, h0: Math.round(h0), h1: Math.round(h1), inner: ta.scrollHeight - ta.clientHeight };
  });
  console.log('bulk editor textarea:', JSON.stringify(fs2));
  ok('field-sizing content grows with text, no inner scroll', fs2.sizing === 'content' && fs2.h1 > fs2.h0 && fs2.inner <= 1);

  // ── Chrome 전용 정리: 다른 브라우저 대체 규칙이 없다
  const css = await p.$eval('#r20-addon-style', s => s.textContent);
  ok('no Firefox scrollbar fallback', !css.includes('@supports not selector(::-webkit-scrollbar)'));
  ok('no -webkit-user-select duplicate', !/-webkit-user-select/.test(css));
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
