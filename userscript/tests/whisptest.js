// v1.127.0~1.130.0 채팅 입력칸: 귓속말 모드(대상 칩 · /w 머리말 · 대상 없으면 안 보냄) · 서식(Aa 단추) · Alt 말머리 단축키 · 단축키 모음(?)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('r20_custom_btns', JSON.stringify([{ label: '판정', content: '/r 1d20', visible: true }]));
    document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;bottom:0;width:340px"><div id="textchat"><div class="content"></div></div>'
      + '<div id="textchat-input" style="position:absolute;bottom:0;left:0;right:0"><div><select id="speakingas"><option value="player|p1">미나</option></select></div><textarea class="ui-autocomplete-input"></textarea><button id="chatSendBtn">Send</button></div></div>';
    const M = a => ({ id: a.id, attributes: a, get: k => a[k], save() {}, on() {} });
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]),
      players: coll([M({ id: 'p1', displayname: '미나', online: true }), M({ id: 'p3', displayname: '렌', online: false }), M({ id: 'p2', displayname: '하루카', online: true })]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = false;
    window.__sent = [];
    document.getElementById('chatSendBtn').addEventListener('click', () => { const t = document.querySelector('#textchat-input textarea'); __sent.push(t.value); t.value = ''; });
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(600);
  const ta = '#textchat-input textarea';
  const send = async t => { await p.fill(ta, t); await p.focus(ta); await p.keyboard.press('Enter'); await p.waitForTimeout(80); };
  const sent = () => p.evaluate(() => __sent.slice());
  const chips = () => p.$$eval('#custom-whisper-bar .c', cs => cs.map(c => (c.classList.contains('on') ? '*' : '') + c.textContent + (c.querySelector('.dot.off') ? '(off)' : '')));

  // ── 귓속말: 단추 자리 · 켜면 대상 칩(접속한 사람 먼저, 나 빼고, GM 은 끝) · 입력칸 테두리
  console.log('단추줄:', await p.$$eval('#custom-left-group > button', bs => bs.map(b => b.id || b.textContent).join(' ')));
  // 다른 탭에선 Roll20 이 style="display: none" 으로 숨긴다 — 올인원 flex 가 그걸 이기면 안 된다 (v1.131.1)
  const disp = () => p.$eval('#textchat-input', e => getComputedStyle(e).display);
  ok('chat input is flex on the chat tab', await disp() === 'flex');
  await p.evaluate(() => { document.getElementById('textchat-input').style.display = 'none'; });
  ok('Roll20 hide (other tab) wins', await disp() === 'none');
  await p.evaluate(() => { document.getElementById('textchat-input').style.display = ''; });
  ok('back on the chat tab it is flex again', await disp() === 'flex');
  console.log('오른쪽 묶음:', await p.$$eval('#custom-btn-row > :not(#custom-left-group)', bs => bs.map(b => b.id || b.textContent).join(' ')));
  ok('right group: Aa · emoji · whisper · Send', await p.$$eval('#custom-btn-row > :not(#custom-left-group)', bs => bs.map(b => b.id).join(' ')) === 'custom-fmt-toggle custom-emoji-toggle custom-whisper-toggle chatSendBtn');
  const hs = () => p.evaluate(() => [Math.round(document.getElementById('textchat-input').getBoundingClientRect().height), Math.round(document.querySelector('#textchat-input textarea').getBoundingClientRect().height)]);
  const h0 = await hs();
  await p.click('#custom-whisper-toggle'); await p.waitForTimeout(80);
  // v1.152.2 대상 줄이 생겨도 입력 칸 전체 높이는 그대로 — 그만큼 글칸이 줄어듦 (채팅 기록 판이 안 밀림)
  const h1 = await hs();
  ok('whisper bar → input box keeps its height, textarea shrinks', Math.abs(h1[0] - h0[0]) <= 1 && h1[1] < h0[1]);
  console.log('칩:', JSON.stringify(await chips()));
  ok('target chips: online first, me excluded, GM last', JSON.stringify(await chips()) === '["하루카","렌(off)","GM"]');
  ok('input outlined in whisper mode', await p.$eval('#textchat-input', e => e.classList.contains('r20ci-w')) && await p.$eval(ta, e => getComputedStyle(e).borderTopColor) === 'rgb(138, 61, 158)');
  // 대상 없이 보내기 → 안 보냄 + 알림
  await send('비밀 이야기');
  ok('no target → not sent, toast', (await sent()).length === 0 && /귓속말 대상을 먼저 골라/.test(await p.$eval('#aio-toasts', e => e.textContent).catch(() => '')));
  await p.click('#chatSendBtn'); await p.waitForTimeout(80);
  ok('Send button also blocked', (await sent()).length === 0);
  // 하루카 고르고 보내기
  await p.click('#custom-whisper-bar .c:has-text("하루카")'); await p.waitForTimeout(50);
  await send('비밀 이야기');
  await p.fill(ta, '/r 1d6'); await p.focus(ta); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
  console.log('보냄:', JSON.stringify(await sent()));
  ok('whisper prefix added, commands untouched', JSON.stringify(await sent()) === JSON.stringify(['/w "하루카" 비밀 이야기', '/r 1d6']));
  ok('target remembered', await p.evaluate(() => localStorage.getItem('r20_whisper_to')) === 'p2');
  // desc 를 켜면 귓속말은 꺼진다
  await p.click('#custom-desc-toggle'); await p.waitForTimeout(50);
  ok('desc turns whisper off', !(await p.$eval('#custom-whisper-toggle', e => e.classList.contains('on'))) && await p.$eval('#custom-whisper-bar', e => e.hidden));
  ok('whisper off → textarea back to full height', JSON.stringify(await hs()) === JSON.stringify(h0));
  await p.click('#custom-desc-toggle');

  // ── Alt 말머리 단축키 (입력칸에서)
  await p.focus(ta);
  await p.keyboard.press('Alt+KeyW'); await p.waitForTimeout(50);
  const w1 = await p.$eval('#custom-whisper-toggle', e => e.classList.contains('on'));
  await p.keyboard.press('Alt+KeyD'); await p.waitForTimeout(50);
  const d1 = await p.$eval('#custom-desc-toggle', e => e.classList.contains('on')), w2 = await p.$eval('#custom-whisper-toggle', e => e.classList.contains('on'));
  await p.keyboard.press('Alt+Digit1'); await p.waitForTimeout(50);
  const c1 = await p.$eval('[data-custom-btn="0"]', e => e.classList.contains('on'));
  console.log('Alt+W', w1, '| Alt+D desc', d1, 'whisper', w2, '| Alt+1', c1);
  ok('Alt+W / Alt+D / Alt+1 toggle the modes', w1 && d1 && !w2 && c1);
  await p.keyboard.press('Alt+Digit1');

  // ── 서식 (Aa): 고른 글을 감싸고 (앞뒤 빈칸은 밖에) · 고른 글이 없으면 빈 틀에 커서 · 색
  const fmt = async (pick, sel) => { await p.evaluate(([v, a, z]) => { const t = document.querySelector('#textchat-input textarea'); t.value = v; t.focus(); t.setSelectionRange(a, z); }, sel); await p.click('#custom-fmt-toggle'); await p.waitForTimeout(60); await p.click(pick); await p.waitForTimeout(50); };
  await fmt('#r20-fmt .rw button:has-text("B")', ['문이 천천히 열린다', 2, 10]);
  console.log('굵게:', await p.$eval(ta, e => e.value));
  ok('bold wraps the picked words (spaces outside)', await p.$eval(ta, e => e.value) === '문이 **천천히 열린다**');
  ok('popup closes after use, above the button', await p.$eval('#r20-fmt', e => e.hidden));
  await fmt('#r20-fmt .rw button:has-text("🎲")', ['굴림 ', 3, 3]);
  const caret = await p.$eval(ta, e => [e.value, e.selectionStart]);
  console.log('빈 틀:', JSON.stringify(caret));
  ok('no selection → empty frame with the caret inside', caret[0] === '굴림 [[]]' && caret[1] === 5);
  await fmt('#r20-fmt .pal button:first-child', ['바람이 분다', 0, 3]);
  const colored = await p.$eval(ta, e => e.value);
  console.log('색:', colored);
  ok('color wraps with the Roll20 link style', colored === '[바람이](#"style="color:#d64545") 분다');
  // ↑ (지난 글 되살리기) 가 글자색 꾸밈을 사담으로 보고 지우지 않는다
  await p.focus(ta); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(60);
  ok('ArrowUp keeps colored text', await p.$eval(ta, e => e.value) === colored);

  // ── 단축키 모음: 입력칸 밖에서 ? · Esc 로 닫기
  await p.evaluate(() => document.activeElement?.blur()); await p.keyboard.press('Shift+Slash'); await p.waitForTimeout(150);
  const keys = await p.$eval('dialog#aio-keys', d => ({ modal: d.matches(':modal'), rows: d.querySelectorAll('td.k').length, alt: [...d.querySelectorAll('td.k')].some(td => td.textContent.includes('Alt+W')) })).catch(() => null);
  console.log('단축키 창:', JSON.stringify(keys));
  ok('? opens the shortcut sheet', !!keys && keys.modal && keys.rows > 15 && keys.alt);
  await p.keyboard.press('Escape'); await p.waitForTimeout(80);
  ok('Esc closes it', !(await p.$('#aio-keys')));
  await p.focus(ta); await p.keyboard.type('?'); await p.waitForTimeout(80);
  ok('? inside the input just types', !(await p.$('#aio-keys')) && (await p.$eval(ta, e => e.value)).includes('?'));
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
