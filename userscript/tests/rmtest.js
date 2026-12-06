// v1.132.0 굴림 매크로 만들기 › 모양 '채팅 카드': 제목 = 보이는 이름 · 결과 칸 = 표 굴림 (카드 틀 · 칸 이름 미리 채움 · 이 방에 기억)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1366, height: 860 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    window.campaign_id = 'camp1';
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>';
    let seq = 0;
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, forEach: f => arr.forEach(f),
      create: o => { const m = M('n' + (++seq), { ...o }, arr); arr.push(m); return m; } });
    const M = (id, a, home) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save(o) { if (o) Object.assign(a, o); }, destroy() { home.splice(home.indexOf(this), 1); } });
    const tables = [];
    const t1 = M('t1', { name: 'NPC표', showplayers: false }, tables); t1.tableitems = coll([M('i1', { name: '늑대', weight: 1, avatar: '' }, [])]); tables.push(t1);
    window.Campaign = { get: k => k === 'journalfolder' || k === 'jukeboxfolder' ? '[]' : null, save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll(tables), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) };
    window.currentPlayer = { id: 'p1', macros: coll([]) };
    window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be');
  await p.evaluate(() => [...document.querySelectorAll('#r20be button')].find(x => x.textContent.trim() === '굴림표')?.click()); await p.waitForTimeout(400);
  await p.click('#r20be .r20be-row[data-id="t1"] [data-act="pick"]'); await p.waitForTimeout(300);
  const open = async () => { await p.evaluate(() => [...document.querySelectorAll('#r20be button')].find(x => x.textContent.trim() === '굴림 매크로')?.click()); await p.waitForSelector('#r20be .r20be-dlg'); };
  const D = '#r20be .r20be-dlg';
  const prev = () => p.$eval(D + ' .r20be-mprev', e => e.textContent);
  const cardShown = () => p.$eval(D + ' .r20be-rmcard', e => getComputedStyle(e).display !== 'none');
  const seg = () => p.$$eval(D + ' .qe-mode [role=radio]', bs => bs.map(x => (x.getAttribute('aria-checked') === 'true' ? '*' : '') + x.textContent).join(' '));
  await open();
  ok('starts as plain roll (as before)', await seg() === '*굴림만 채팅 카드' && !(await cardShown()) && await prev() === '[[1t[NPC표]]]');

  await p.click(D + ' .qe-mode [data-v="card"]');
  ok('chat card: Roll20 default template prefilled', await cardShown() && await prev() === '&{template:default} {{name=NPC표}} {{결과=[[1t[NPC표]]]}}');
  await p.selectOption(D + ' select[aria-label="카드 틀"]', 'bloodmoon');
  ok('Bloodmoon preset fills title / effect', await prev() === '&{template:bloodmoon} {{title=NPC표}} {{effect=[[1t[NPC표]]]}}');

  // 여러 표 + 구분선: 고른 값에 제목 + 굴림 (HTML 문자 번호)
  await p.fill(D + ' textarea', '기본 장면 표, 블문-기본씬표\n---\n길티 위치즈 학교씬표, GW학교');
  const m = await prev();
  ok('several tables: the picked label becomes the title', m === '&{template:bloodmoon} {{title=?{표 선택|기본 장면 표,기본 장면 표&#125;&#125; &#123;&#123;effect=[[1t[블문-기본씬표]]]|------------------------------|길티 위치즈 학교씬표,길티 위치즈 학교씬표&#125;&#125; &#123;&#123;effect=[[1t[GW학교]]]}}}');
  // Roll20 이 하는 대로: 질문 자리를 고른 값으로 바꾸고 HTML 문자 번호를 푼다
  const roll20 = (mac, k) => { const i = mac.indexOf('?{'), j = mac.lastIndexOf('}}}') + 1, opts = mac.slice(mac.indexOf('|', i) + 1, j - 1).split('|'); const v = opts[k].slice(opts[k].indexOf(',') + 1);
    return (mac.slice(0, i) + v + mac.slice(j)).replace(/&#125;/g, '}').replace(/&#123;/g, '{'); };
  ok('after Roll20 picks: two fields', roll20(m, 2) === '&{template:bloodmoon} {{title=길티 위치즈 학교씬표}} {{effect=[[1t[GW학교]]]}}');

  // 직접 입력: 틀 이름 칸이 나오고, 미리 채움과 같아지면 다시 그 이름으로
  await p.selectOption(D + ' select[aria-label="카드 틀"]', '');
  const tplIn = D + ' input[aria-label^="카드 틀 이름"]';
  await p.fill(tplIn, 'magic'); await p.fill(D + ' input[aria-label="결과 칸"]', 'desc');
  ok('direct input: own template and field names', (await prev()).startsWith('&{template:magic} {{title=?{표 선택|') && (await prev()).includes('&#123;&#123;desc=[[1t[GW학교]]]') && await p.$eval(tplIn, e => !e.hidden));
  await p.fill(tplIn, 'bloodmoon'); await p.fill(D + ' input[aria-label="결과 칸"]', 'effect');
  ok('typing a preset back selects it', await p.$eval(D + ' select[aria-label="카드 틀"]', e => e.value) === 'bloodmoon' && await p.$eval(tplIn, e => e.hidden));

  // 매크로로 만들기 → 매크로 탭에 그 글 그대로 · 고른 모양은 이 방에 기억
  const want = await prev();
  await p.evaluate(() => [...document.querySelectorAll('#r20be .r20be-dlg button')].find(x => x.textContent.trim() === '매크로로 만들기').click()); await p.waitForTimeout(200);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('r20_be_rmcard_camp1') || 'null'));
  ok('remembered for this room', saved && saved.on === true && saved.tpl === 'bloodmoon' && saved.title === 'title' && saved.res === 'effect');
  await p.evaluate(() => [...document.querySelectorAll('#r20be button')].find(x => x.textContent.trim() === '매크로')?.click()); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#r20be .r20be-row')].find(r => r.textContent.includes('표굴림'))?.querySelector('[data-act="pick"]')?.click()); await p.waitForTimeout(300);
  // 선택지가 든 매크로는 '선택지 표'로 열린다 → '글'로 바꿔 본다
  await p.evaluate(() => [...document.querySelectorAll('#r20be .qe-mode [role=radio]')].find(x => x.textContent.trim() === '글')?.click()); await p.waitForTimeout(150);
  const acts = await p.$$eval('#r20be textarea', ts => ts.map(t => t.value));
  ok('macro holds the card text exactly', acts.includes(want) || console.log('  매크로 글:', acts));

  // 다시 열면 채팅 카드 · 블러드문 그대로 · 굴림만으로 돌리면 예전 모양
  await p.evaluate(() => [...document.querySelectorAll('#r20be button')].find(x => x.textContent.trim() === '굴림표')?.click()); await p.waitForTimeout(300);
  await p.click('#r20be .r20be-row[data-id="t1"] [data-act="pick"]'); await p.waitForTimeout(300);
  await open();
  ok('reopened: card + Bloodmoon kept', await seg() === '굴림만 *채팅 카드' && await p.$eval(D + ' select[aria-label="카드 틀"]', e => e.value) === 'bloodmoon' && await prev() === '&{template:bloodmoon} {{title=NPC표}} {{effect=[[1t[NPC표]]]}}');
  await p.click(D + ' .qe-mode [data-v="roll"]');
  ok('back to plain roll', !(await cardShown()) && await prev() === '[[1t[NPC표]]]');
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
