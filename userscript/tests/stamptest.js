// v1.134 템플릿으로 여러 장 (핸드아웃 찍어내기): 저널 탭 [+ 새로] → 템플릿으로 여러 장…
// 공개 · 비밀 템플릿 고르기(이름에 '템플릿' · 비밀 표시로 기본값) · 붙일 말 · 폴더 · 보이는 사람 · 줄(㊙ · 이름 · 부연설명 · 내용)
// 자리 글자 바꿔 넣기(서식으로 쪼개진 글자 · escape() 로 저장된 본문 · GM 노트) · 미리보기 · 못 찾은 글자 알림 · 표 기억
// 만들기 = 저장 안 한 새 핸드아웃 → [저장] 때 Roll20 에 (템플릿 그림 복사 · 보관함 풀기 · 폴더)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  let pass = 0, fail = 0;
  const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) pass++; else { fail++; console.log('✗', name, '\n   got ', g, '\n   want', w); } };
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div>';
    const BL = {};
    window.__created = [];
    const M = (id, a, blobs = {}) => { BL[id] = blobs; const m = { id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; },
      save(o) { if (o) Object.assign(a, o); }, toJSON: () => ({ id, ...a }), on() {}, off() {},
      _getLatestBlob(f, cb) { setTimeout(() => cb(BL[id][f] ?? ''), 5); }, updateBlobs(o) { Object.assign(BL[id], o); m._blobs = { ...BL[id] }; } }; return m; };
    const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f),
      create: o => { const m = M('new' + arr.length, { ...o }); arr.push(m); window.__created.push(m); return m; } });
    const H = [
      M('t1', { name: 'HO 템플릿 (공개)', inplayerjournals: '', archived: true, avatar: 'https://files.d20.io/images/1/a/max.png' },
        { notes: '<div style="border:1px solid #000"><h3>핸드아웃 이름</h3><p><b>핸드아웃</b> 부연설명</p><p>핸드아웃 내용</p></div>', gmnotes: '<p>GM: 핸드아웃 이름</p>' }),
      M('t2', { name: 'HO 템플릿 (비밀) ㊙️', inplayerjournals: '', archived: true, avatar: '' },
        { notes: escape('<div class="sec">비밀 — 핸드아웃 이름 / 핸드아웃 내용</div>'), gmnotes: '' }),
      M('h1', { name: '기존 핸드아웃', inplayerjournals: '', archived: false }, { notes: '<p>그냥 글</p>', gmnotes: '' })];
    let jf = JSON.stringify([{ n: '템플릿', i: ['t1', 't2'], id: 'f1' }, { n: '핸드아웃', i: ['h1'], id: 'f2' }]);
    window.Campaign = { get: k => k === 'journalfolder' ? jf : k === 'jukeboxfolder' ? '[]' : null, save: o => { if (o.journalfolder) { jf = o.journalfolder; window.__jf = jf; } }, on() {},
      handouts: coll(H), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'me', macros: coll([]) }; window.is_gm = true; window.campaign_id = 4242;
    window.__BL = BL;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(500);
  await p.evaluate(() => { if (!document.getElementById('sidebarcontrol')) document.body.insertAdjacentHTML('beforeend', '<div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>'); });
  await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be');
  const open = async () => {
    await p.click('#r20be .r20be-addr button[aria-haspopup="true"]');      // v1.141: 새로 만들기 ▾ 는 공용 메뉴
    await p.click('#r20be .r20be-ctx:popover-open button:has-text("템플릿으로 여러 장")');
    await p.waitForSelector('#r20be .r20be-dlg .r20be-st-row');
  };
  await open();
  const D = '#r20be .r20be-dlg';
  ok('menu item opens the dialog', await p.$eval(D + ' > strong', e => e.textContent), '템플릿으로 여러 장');
  ok('default templates: public · secret by name', await p.$$eval(D + ' select', ss => ss.slice(0, 2).map(s => s.options[s.selectedIndex].textContent)), ['HO 템플릿 (공개)', 'HO 템플릿 (비밀) ㊙️']);
  ok('empty row → button off', await p.$eval(D + ' .r20be-pri', e => [e.disabled, e.textContent]), [true, '만들기']);
  // 붙일 말 · 폴더 · 줄 두 개
  await p.fill(D + ' input[aria-label="이름 앞에 붙일 말"]', '[HO] ');
  await p.selectOption(D + ' select[aria-label="넣을 폴더"]', { label: '핸드아웃' });
  await p.fill(D + ' input[aria-label="1번 이름"]', 'PC1');
  await p.fill(D + ' input[aria-label="1번 부연설명"]', '추천: 학생');
  await p.fill(D + ' textarea[aria-label="1번 내용"]', '줄1\n줄2');
  await p.click(D + ' button:has-text("줄 더하기")');
  await p.click(D + ' button[aria-label="2번 줄 비밀"]');
  await p.fill(D + ' input[aria-label="2번 이름"]', 'PC1 비밀');
  await p.fill(D + ' textarea[aria-label="2번 내용"]', '진실 <b>태그</b>');
  ok('button counts rows', await p.$eval(D + ' .r20be-pri', e => [e.disabled, e.textContent]), [false, '핸드아웃 2장 만들기']);
  // 미리보기: 1번 줄 (공개 템플릿, 쪼개진 '핸드아웃 부연설명'도 바뀜)
  await p.focus(D + ' input[aria-label="1번 이름"]'); await p.waitForTimeout(500);
  const pv = () => p.$eval(D + ' .r20be-st-pv', f => f.srcdoc);
  const pv1 = await pv();
  ok('preview fills name · split sub · body with <br>', [pv1.includes('<h3>PC1</h3>'), pv1.includes('<b></b> 추천: 학생') || pv1.includes('추천: 학생'), pv1.includes('줄1<br>줄2'), /핸드아웃/.test(pv1.replace(/<[^>]+>/g, ''))], [true, true, true, false]);
  ok('preview note: name with prefix, nothing missing', await p.$eval(D + ' .r20be-st-pvh .r20be-note', e => e.textContent), '[HO] PC1 · 템플릿 HO 템플릿 (공개)');
  ok('preview frame runs no scripts', await p.$eval(D + ' .r20be-st-pv', f => f.getAttribute('sandbox')), '');
  // 2번 줄: 비밀 템플릿(escape 로 저장된 본문) · 값의 태그는 글자로
  await p.focus(D + ' input[aria-label="2번 이름"]'); await p.waitForTimeout(500);
  const pv2 = await pv();
  ok('secret row uses the secret template (decoded) · value escaped', [pv2.includes('비밀 — PC1 비밀 / 진실 &lt;b&gt;태그&lt;/b&gt;'), pv2.includes('%3C')], [true, false]);
  ok('secret name gets ㊙️', await p.$eval(D + ' .r20be-st-pvh .r20be-note', e => e.textContent.split(' · ')[0]), '[HO] PC1 비밀 ㊙️');
  // 자리 글자가 없는 템플릿 → 알림
  await p.selectOption(D + ' select[aria-label="비밀 템플릿"]', 'h1'); await p.waitForTimeout(500);
  ok('missing placeholders are reported', await p.$eval(D + ' .r20be-st-pvh .r20be-note', e => e.textContent.includes('「핸드아웃 이름」 · 「핸드아웃 부연설명」 · 「핸드아웃 내용」 글자가 없어요')), true);
  await p.selectOption(D + ' select[aria-label="비밀 템플릿"]', 't2'); await p.waitForTimeout(300);
  if (SHOT) await p.screenshot({ path: SHOT + '/stamp.png', clip: await p.$eval(D, e => { const r = e.getBoundingClientRect(); return { x: r.x - 8, y: r.y - 8, width: r.width + 16, height: Math.min(r.height + 16, 1200) }; }) });
  // 닫았다 다시 열면 표 · 설정이 남아 있다
  await p.click(D + ' button:has-text("취소")'); await open();
  ok('rows and settings remembered', await p.$$eval(D + ' .r20be-st-row', rs => rs.map(r => [r.querySelector('.r20be-st-sec').getAttribute('aria-pressed'), ...[...r.querySelectorAll('input,textarea')].map(i => i.value)])),
    [['false', 'PC1', '추천: 학생', '줄1\n줄2'], ['true', 'PC1 비밀', '', '진실 <b>태그</b>']]);
  ok('prefix · folder remembered', [await p.$eval(D + ' input[aria-label="이름 앞에 붙일 말"]', e => e.value), await p.$eval(D + ' select[aria-label="넣을 폴더"]', s => s.options[s.selectedIndex].textContent.trim())], ['[HO] ', '핸드아웃']);
  // 만들기 → 저널 목록에 저장 안 한 새 핸드아웃 2개 (핸드아웃 폴더 안)
  await p.click(D + ' .r20be-pri'); await p.waitForTimeout(500);
  ok('dialog closes', await p.$(D) === null, true);
  ok('staged rows in the journal list', await p.$$eval('#r20be .r20be-row', rs => rs.map(r => r.textContent.replace(/\s+/g, ' ').trim()).filter(t => t.includes('[HO]'))).then(x => x.map(t => t.includes('㊙️') ? 'secret' : 'public')),
    ['public', 'secret']);
  ok('nothing created before save', await p.evaluate(() => __created.length), 0);
  await p.keyboard.press('Control+s'); await p.waitForTimeout(1500);
  const made = await p.evaluate(() => __created.map(m => ({ name: m.attributes.name, share: m.attributes.inplayerjournals, archived: m.attributes.archived, avatar: m.attributes.avatar || '',
    notes: unescape(__BL[m.id].notes || ''), gm: unescape(__BL[m.id].gmnotes || '') })));
  ok('saved: names', made.map(m => m.name), ['[HO] PC1', '[HO] PC1 비밀 ㊙️']);
  ok('saved: template picture copied · not archived', made.map(m => [m.avatar, m.archived]), [['https://files.d20.io/images/1/a/max.png', false], ['', false]]);
  ok('saved: public notes filled', made[0].notes.includes('<h3>PC1</h3>') && made[0].notes.includes('줄1<br>줄2') && !/핸드아웃 (이름|내용)/.test(made[0].notes), true);
  ok('saved: GM notes filled too', made[0].gm, '<p>GM: PC1</p>');
  ok('saved: secret notes from the secret template', made[1].notes, '<div class="sec">비밀 — PC1 비밀 / 진실 &lt;b&gt;태그&lt;/b&gt;</div>');
  ok('saved: placed in the 핸드아웃 folder', await p.evaluate(() => { const f = JSON.parse(__jf || '[]').find(x => x.n === '핸드아웃'); return f ? f.i.filter(x => typeof x === 'string') : null; }),
    ['h1', ...(await p.evaluate(() => __created.map(m => m.id)))]);
  // 템플릿 핸드아웃이 하나도 없으면 안내만
  ok('templates untouched', await p.evaluate(() => [__BL.t1.notes.includes('핸드아웃 이름'), Campaign.handouts.get('t1').attributes.archived]), [true, true]);
  console.log(`${pass} passed, ${fail} failed`); console.log('errors:', errs);
  await b.close(); process.exit(fail || errs.length ? 1 : 0);
})();
