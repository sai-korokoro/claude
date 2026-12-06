// v1.131.2 공용 말풍선(aioTip): 설정 설명 · 주크박스 태그 · 토큰 메뉴 아이콘이 한 말풍선 · 개발용 진단 탐색(페이지 폴더) 뺌
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:340px"><div id="textchat"><div class="content"></div></div>'
      + '<div id="textchat-input" style="position:absolute;bottom:0;left:0;right:0"><div><select id="speakingas"><option value="player|p1">미나</option></select></div><textarea class="ui-autocomplete-input"></textarea><button id="chatSendBtn">Send</button></div></div>';
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = false;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  const tips = () => p.$$eval('.aio-tip, .cs-tip, .r20jb-tip, .r20tm-tip', ts => ts.map(t => t.className + ':' + t.textContent));
  const box = s => p.$eval(s, e => { const r = e.getBoundingClientRect(); return { t: r.top, b: r.bottom, c: r.left + r.width / 2 }; });

  // 설정 설명 (창을 안 열어도 마우스 이벤트로)
  const sub = await p.$eval('#custom-settings-popup .cs-text[data-tip]', t => { t.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); return t.dataset.tip; });
  ok('settings: shared tip with the row text', JSON.stringify(await tips()) === JSON.stringify(['aio-tip:' + sub]));
  await p.$eval('#custom-settings-popup .cs-text[data-tip]', t => t.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body })));
  ok('settings: leaving hides it', (await tips()).length === 0);

  // 주크박스 태그 (화면 아래쪽이면 위로) · 토큰 메뉴 아이콘 (가운데 맞춤)
  await p.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div id="jukebox"><span class="title" data-r20jb-tags="#비 #밤" style="position:fixed;left:40px;top:780px;width:60px;height:16px">곡</span></div>'
    + '<div class="r20ta-pop" style="position:fixed;left:400px;top:100px"><button data-tip="공격 굴림" style="width:40px;height:24px">⚔</button></div>'));
  await p.hover('#jukebox .title'); await p.waitForTimeout(50);
  const jt = await box('.aio-tip'), ja = await box('#jukebox .title');
  ok('jukebox: tag tip, flipped above near the bottom', (await tips())[0] === 'aio-tip:#비 #밤' && jt.b <= ja.t);
  await p.mouse.move(300, 300); await p.waitForTimeout(50);
  ok('jukebox: moving away hides it', (await tips()).length === 0);
  await p.hover('.r20ta-pop button'); await p.waitForTimeout(50);
  const tt = await box('.aio-tip'), tb = await box('.r20ta-pop button');
  ok('token icon: centered under the icon', (await tips())[0] === 'aio-tip:공격 굴림' && Math.abs(tt.c - tb.c) < 2 && tt.t > tb.b);
  await p.mouse.move(300, 300); await p.waitForTimeout(50);
  ok('token icon: moving away hides it · never more than one tip element', (await tips()).length === 0);

  // 진단: 페이지 폴더 탐색(개발용)은 뺐고 캐릭터 속성 시험은 남았다
  ok('diagnostics: page-folder probes removed', !/probeFolders|pageProbe|페이지 폴더 저장소/.test(us) && /캐릭터 속성 시험/.test(us));
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
