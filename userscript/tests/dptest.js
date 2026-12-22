// v1.159.0 데이터 고르기 창(시트 머리줄 📖): 저장소의 실제 시트 HTML(블러드문 · 시노비가미 · 마기카로기아) + 더블크로스 모의 시트에
// 거르고 · 담고 · 한 번에 넣기. 줄은 빈 줄부터, 없으면 +Add. 데이터는 모두 지어낸 것 (룰북 글을 넣지 말 것)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const us = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const sheet = n => fs.readFileSync(path.join(__dirname, '..', '..', n, 'roll20', 'sheet', n + '.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<rolltemplate[\s\S]*?<\/rolltemplate>/g, '');
const inp = n => `<input type="text" name="attr_${n}">`, rep = (g, ns, ta) => `<fieldset class="repeating_${g}">${ns.map(inp).join('')}${ta ? `<textarea name="attr_${ta}"></textarea>` : ''}</fieldset>`;
const DX = `<div><input type="checkbox" name="attr_chk_syndrome_type">${['character_name', 'works', 'birth_txt', 'experience_txt', 'reunion', 'awaken', 'compulsion', 'base_reduction', 'spec02_02'].map(inp).join('')}
  ${[1, 2, 3].map(i => `<select name="attr_syndrome_0${i}"><option value="0">-</option><option value="1">별 무리</option><option value="2">파도</option></select>`).join('')}
  ${rep('effect', 'tit lv lv_max tim spe har tar dis reu lim'.split(' ').map(x => 'effect_repeeat_' + x), 'effect_repeeat_eff')}${rep('weapon', 'tit cate spe mark dam def dist cost exp'.split(' ').map(x => 'weapon_repeat_' + x), 'weapon_repeat_com')}${rep('skill04', ['spec04_repeat_txt', 'spec04_repeat'])}</div>`;
const S = { 책: '지어낸 책', 쪽: 7 }, eff = (이름, 신드롬, o) => ({ 이름, ...S, 구분: '이펙트', 신드롬, '최대 레벨': '3', 타이밍: '메이저 액션', 기능: '〈RC〉', 대상: '단일', 사정거리: '시야', 침식치: '2', 제한: '-', 효과: 이름 + ' 효과', ...o });
const DATA = {
  이펙트: [eff('별빛 화살', '별무리'), eff('별 등불', '별무리', { 타이밍: '메이저 액션/리액션' }), eff('물마루', '파도'), eff('숨 고르기', '일반', { 타이밍: '항상' }), eff('이끼 걸음', '이끼'), eff('도깨비 별', '별무리', { 구분: '에너미 이펙트' }), eff('등대지기의 별', '별무리', { 구분: '등대지기 전용 이펙트' })],
  아이템: [{ 이름: '나무 검', ...S, 구분: '무기', 종별: '백병', 기능: '〈백병〉', 명중: '-1', 공격력: '3', 가드치: '2', 사정거리: '지근', '구입/상비화': '4/2', 해설: '나무' }, { 이름: '낚싯대', ...S, 구분: '무기', 종별: '백병', 기능: '〈백병〉', 공격력: '1', '구입/상비화': '6/3', 해설: '대' }],
  워크스: [{ 이름: '등대지기', ...S, 능력치: '【감각】', '기능 1': '〈지각〉 2' }],
  표: [{ 이름: '각성표', 칸: ['1D10', '항목', '해설', '침식치'], 줄: [{ '1D10': '1~5', 항목: '번쩍', 해설: '빛', 침식치: '11' }, { '1D10': '6~10', 항목: '우르릉', 해설: '소리', 침식치: '13' }] }, { 이름: '충동표', 칸: ['1D10', '항목', '해설', '침식치'], 줄: [{ '1D10': '1~10', 항목: '흔들림', 해설: '떨림', 침식치: '12' }] }]
};
const FILE = {
  bloodmoon: [{ name: '달리기', group: '공통', type: '보조', lv: '1', skill: '발', cost: '0', effect: '달린다.', flavor: '빠르다.' }, { name: '울음', group: '짐승', type: '지원', skill: '목', cost: '2', effect: '운다.' }, { name: '큰 울음', group: '짐승', type: '공격', effect: '크게 운다.', enemy: 1 }],
  bloodmoon_item: [{ name: '은 종', kind: '레어아이템', effect: '울린다.', desc: '맑다.' }],
  bloodmoon_follower: [{ name: '이웃', desc: '옆집.', special: '도와준다.' }],
  shinobigami: [...'가나다라마바사아자'].map(c => ({ name: c + '의 술', group: '강 유파', type: '공격', skill: '화술', range: '1', cost: '2', effect: c, flavor: '강.' })).concat([{ name: '종이배', group: '범용 인법', type: '서포트', skill: '자유', range: '없음', cost: '없음', effect: '접는다.' }, { name: '바위 자세', group: '산 유파', type: '장비', effect: '버틴다.' }]),
  shinobigami_clan: [{ name: '강 유파', logo: 'https://logo.example/a.png' }, { name: '여울목', group: '강 유파', logo: 'https://logo.example/b.png' }],
  magicalogia: [{ name: '종이 새', type: '소환', skill: '바람', target: '7', cost: '1', charge: '2', effect: '부른다.', recite: '날아라' }, { name: '잉크 비', type: '주문', skill: '비', cost: '2', effect: '적신다.' }]
};
// 시트를 Roll20 창처럼: 반복 줄 틀(fieldset) 뒤에 줄 칸 · +Add 를 만들고, 누르면 조금 뒤에 줄이 하나 붙는다 (줄마다 라디오 묶음이 따로 — form)
const mock = ([ids, sheets]) => {
  document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"><div id="textchat"><div class="content"></div></div><div id="textchat-input"><div><select id="speakingas"><option value="player|p1">나</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px"></div>';
  const coll = a => ({ models: a, get: i => a.find(x => x.id === i) || null, on() {}, off() {}, forEach: f => a.forEach(f), filter: f => a.filter(f), map: f => a.map(f), length: a.length });
  window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll(ids.map(id => ({ id, get: k => (k === 'name' ? id + ' 씨' : undefined) }))), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
  window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
  window.sheetOpen = id => {
    document.querySelectorAll('.ui-dialog').forEach(d => d.remove());
    document.body.insertAdjacentHTML('beforeend', `<div class="ui-dialog" style="position:fixed;left:10px;top:10px;width:300px;height:700px"><div class="ui-dialog-titlebar"><span class="ui-dialog-title">${id}</span></div><div class="ui-dialog-content characterdialog" data-characterid="${id}"><iframe style="width:290px;height:600px"></iframe></div></div>`);
    const d = document.querySelector('.characterdialog iframe').contentDocument; d.open(); d.write(`<!doctype html><body><div class="charsheet">${sheets[id]}</div>`); d.close();
    d.querySelectorAll('fieldset[class*="repeating_"]').forEach(f => { const g = f.className.match(/repeating_\w+/)[0], box = d.createElement('div'), ctl = d.createElement('div'); f.style.display = 'none'; box.className = 'repcontainer'; box.dataset.groupname = g; ctl.className = 'repcontrol'; ctl.dataset.groupname = g; ctl.innerHTML = '<button class="btn repcontrol_add">+Add</button>'; f.after(box, ctl);
      ctl.firstChild.onclick = () => window.noAdd || setTimeout(() => { const r = d.createElement('div'); r.className = 'repitem'; r.innerHTML = `<form style="display:contents">${f.innerHTML}</form>`; box.append(r); }, 20); });
  };
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 768 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(6000);
  await p.route(/logo\.example/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
  await p.goto('http://127.0.0.1:8766/blank.html'); await p.evaluate(f => { localStorage.clear(); localStorage.setItem('r20_ruledata_file', JSON.stringify({ files: { 'a.json': f } })); }, FILE);
  const sheets = { bloodmoon: sheet('bloodmoon'), shinobigami: sheet('shinobigami'), magicalogia: sheet('magicalogia'), doublecross: DX, etc: '<input type="text" name="attr_name">' };
  await p.evaluate(mock, [Object.keys(sheets), sheets]); await p.addScriptTag({ content: us }); await p.waitForTimeout(300);
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  const W = '#r20-dp ', txt = s => p.$$eval(W + s, es => es.map(e => e.textContent.trim())), names = () => txt('tbody td b'), frame = async () => (await p.$('.characterdialog iframe')).contentFrame();
  const open = async id => { await p.evaluate(id => window.sheetOpen(id), id); await p.waitForSelector('.r20dp-btn', { timeout: 1500 }).catch(() => {}); if (await p.$('.r20dp-btn')) { await p.click('.r20dp-btn'); await p.waitForTimeout(60); return true; } return false; };
  const tab = async t => { await p.click(`${W}[data-tab="${t}"]`); await p.waitForTimeout(30); }, chk = n => p.click(`${W}tbody:has(b:text-is("${n}")) input`);
  const put = async () => { await p.click(W + '[data-a="put"]'); await p.waitForFunction(() => /넣었어요|못했어요/.test(document.querySelector('#aio-toasts')?.lastElementChild?.textContent || ''), null, { timeout: 5000 }); const t = await p.$eval('#aio-toasts', e => e.lastElementChild.textContent.replace(/[✓✕⚠]/g, '').trim()); await p.evaluate(() => document.querySelectorAll('#aio-toasts > *').forEach(e => e.remove())); return t; };
  // 시트 줄 하나의 값 (고르기 단추는 고른 글자)
  const rows = async (g, ns) => (await frame()).$$eval(g, (rs, ns) => rs.map(r => ns.map(n => { const es = [...r.querySelectorAll(`[name="attr_${n}"]`)].filter(e => /INPUT|TEXTAREA|SELECT/.test(e.tagName) && e.type !== 'hidden'), c = es.find(e => e.type === 'radio' && e.checked); return es[0]?.type === 'radio' ? c?.closest('label')?.textContent || '' : es[0]?.tagName === 'SELECT' ? es[0].selectedOptions[0]?.textContent : es[0]?.value; }).join('/')), ns);
  const R = g => `.repcontainer[data-groupname="repeating_${g}"] > .repitem`;

  // ── 블러드문: 탭 셋 · 에너미 전용은 켜야 보임 · 개요는 desc 로 와도 · 팔로워
  ok('블러드문 📖', await open('bloodmoon'), true);
  { const box = async () => p.$eval('#r20-dp', e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.width].map(Math.round); });
    const b0 = await box(); const d = await p.$eval('.ui-dialog', e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }); ok('시트 · 채팅과 겹치지 않게', [b0[1] <= d[0] || b0[0] >= d[1], b0[0] >= 0 && b0[1] <= 1066], [true, true]);
    await p.evaluate(() => { document.querySelector('#r20-dp').style.width = '600px'; document.querySelector('#r20-dp .x').click(); }); await p.click('.r20dp-btn'); ok('바꾼 폭은 기억', (await box())[2], 600);
    // 위 끝 · 높이는 시트를 따라감 — 열 때도, 연 채로 시트가 세로 최대가 돼도
    const tall = () => p.evaluate(() => ['.ui-dialog', '#r20-dp'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.height].map(Math.round).join('/'); }));
    const t0 = await tall(); ok('시트와 같은 위 끝 · 높이', t0[0] === t0[1] || t0.join(' '), true); await p.evaluate(() => { document.querySelector('.r20tb-set').click(); document.querySelector('#r20tb-menu [data-a="max"]').click(); }); await p.waitForTimeout(150); ok('시트 세로 최대 → 이 창도', await tall(), ['0/768', '0/768']); await p.evaluate(() => { document.querySelector('.r20tb-set').click(); document.querySelector('#r20tb-menu [data-a="max"]').click(); }); await p.waitForTimeout(100); }
  ok('탭', await txt('[role=tab]'), ['어빌리티 3', '아이템 1', '팔로워 1']);
  ok('에너미 전용은 숨김', await names(), ['달리기', '울음']); await p.click(W + '[data-a="foe"]'); ok('칩을 켜면 보임', await names(), ['달리기', '울음', '큰 울음']);
  await p.selectOption(W + '[data-by="group"]', '짐승'); ok('고르기로 거르기', [await names(), await txt('.tb .qn')], [['울음', '큰 울음'], ['2개']]);
  await p.selectOption(W + '[data-by="group"]', ''); await p.fill(W + '.q', '달린'); ok('효과 글에서도 찾기', await names(), ['달리기']); await p.fill(W + '.q', '');
  ok('개요는 칩으로', [await txt('tbody:first-of-type .w'), (await p.click(W + '[data-a="lore"]'), await txt('tbody:first-of-type .w'))], [['빠르다.'], []]); await p.click(W + '[data-a="lore"]');
  ok('머리칸이 거르기 줄에 붙음 · 첫 칸은 좁게', await p.evaluate(() => { const q = s => document.querySelector('#r20-dp ' + s).getBoundingClientRect(); document.querySelector('#r20-dp .lg').scrollTop = 30; return [Math.round(q('th').top - q('.cfg').bottom), q('th').width < 60]; }), [0, true]);
  await chk('달리기'); await chk('울음'); await tab('아이템'); await chk('은 종'); await tab('팔로워'); await chk('이웃');
  ok('탭을 옮겨도 담은 것이 남음', [await txt('.bag .aio-chip'), await txt('.nt')], [['달리기 ✕', '울음 ✕', '은 종 ✕', '이웃 ✕'], ['어빌리티 2 · 아이템 1 · 팔로워 1']]);
  await p.click(W + '.bag .aio-chip >> nth=1'); ok('칩을 누르면 빠짐', await txt('.bag .aio-chip'), ['달리기 ✕', '은 종 ✕', '이웃 ✕']);
  ok('넣기 전에는 시트 그대로', (await rows(R('abilities'), ['name'])).length, 0);
  ok('넣기', await put(), '3개를 시트에 넣었어요');
  ok('어빌리티 줄', await rows(R('abilities'), ['name', 'group', 'type', 'lv', 'cost', 'skill', 'effect', 'flavor']), ['달리기/공통/보조/1/0/발/달린다./빠르다.']);
  ok('아이템 · 팔로워 줄', [await rows(R('items'), ['name', 'kind', 'effect', 'flavor']), await rows(R('followers'), ['kind', 'special'])], [['은 종/레어아이템/울린다./맑다.'], ['이웃/도와준다.']]);
  await tab('어빌리티'); ok('시트에 있는 것은 표시 · 못 담음', [await txt('tbody:has(b:text-is("달리기")) .aio-tag'), await p.$eval(W + 'tbody input', e => e.disabled)], [['시트에 있음'], true]);

  // ── 시노비가미: 내 유파만(하위 유파면 상위 유파까지 + 범용) · 고정 줄 8개를 먼저 쓰고 모자라면 +Add · 유파 + 로고
  await p.evaluate(() => { window.sheetOpen('shinobigami'); document.querySelector('.characterdialog iframe').contentDocument.querySelector('[name="attr_clan"]').value = '여울목'; });
  await p.waitForSelector('.r20dp-btn'); await p.click('.r20dp-btn'); await p.waitForTimeout(60);
  ok('내 유파만', [await txt('[data-a="mine"]'), (await names()).length, (await names()).includes('바위 자세')], [['내 유파만'], 10, false]);
  await p.click(W + '[data-a="mine"]'); ok('끄면 모두', (await names()).length, 11);
  for (const c of '가나다라마바사아자') await chk(c + '의 술'); await tab('유파'); await chk('여울목'); await chk('강 유파');
  ok('한 칸짜리는 바꿔 담음', (await txt('.bag .aio-chip')).slice(-1).concat(await txt('.nt')), ['강 유파 ✕', '인법 9 · 유파 1']);
  ok('넣기 (10)', await put(), '10개를 시트에 넣었어요');
  ok('고정 줄 8 + 더한 줄 1', [await rows('.sg', ['Ninpo_01_Name', 'Ninpo_01_Types', 'Ninpo_01_Range', 'Ninpo_01_Cost', 'Ninpo_01_Assigned_Skill', 'Ninpo_01_Effect', 'Ninpo_01_Flavor']), await rows('.sg', ['Ninpo_08_Name']), await rows(R('acitems'), ['Ninpo_Name', 'Ninpo_Types'])], [['가의 술/공/1/2/화술/가/강.'], ['아의 술'], ['자의 술/공']]);
  ok('유파 · 문장', await rows('.sg', ['clan', 'crest_url']), ['강 유파/https://logo.example/a.png']);

  // ── 마기카로기아(한국어): 장서 줄 — 이름 칸 자동완성도 같은 자리
  await open('magicalogia'); await chk('종이 새'); await chk('잉크 비'); ok('마기카로기아 넣기', await put(), '2개를 시트에 넣었어요');
  ok('장서 줄', await rows(R('spells'), ['name', 'type', 'skill', 'cost', 'target', 'eff', 'jg']), ['종이 새/소환/바람/1/7/부른다./날아라', '잉크 비/주문/비/2//적신다./']);
  { const f = await frame(); await f.$eval('.repcontrol[data-groupname="repeating_spells"] button', e => e.click()); await p.waitForTimeout(60); const e = await f.$(`${R('spells')}:last-child textarea[name="attr_name"]`); await e.focus(); await p.waitForTimeout(60); await e.evaluate(x => { x.value = '잉크'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await e.press('Enter'); await p.waitForTimeout(60); }
  ok('장서 이름 칸 자동완성', (await rows(R('spells') + ':last-child', ['name', 'type', 'eff'])), ['잉크 비/주문/적신다.']);
  await (await frame()).$eval('[name="attr_sheet_type"]', e => { e.value = 'apprentice'; }).catch(() => {}); await p.evaluate(() => document.querySelector('#r20-dp .x').click()); await p.click('.r20dp-btn');
  await chk('종이 새'); await put(); ok('예행자면 예행자 장서로', await rows(R('yspells'), ['name', 'type']), ['종이 새/소환']);

  // ── 더블크로스: 파일로 넣은 책 모양 JSON · 내 신드롬만 · 전용 빼기 · 레벨 · 수치 · 굴리기
  { const h = await p.$('input[type=file][accept*="application/json"]'); if (h) await h.setInputFiles({ name: 'dx.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(DATA)) }); else console.log('✗ 파일 칸 없음'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelectorAll('#aio-toasts > *').forEach(e => e.remove())); }
  await p.evaluate(() => { window.sheetOpen('doublecross'); document.querySelector('.characterdialog iframe').contentDocument.querySelector('[name="attr_syndrome_01"]').value = '1'; }); await p.waitForSelector('.r20dp-btn'); await p.click('.r20dp-btn'); await p.waitForTimeout(60);
  ok('넣을 자리가 있는 탭만', await txt('[role=tab]'), ['이펙트 7', '아이템 2', '라이프패스 4']);
  ok('내 신드롬 + 일반 (전용 · 에너미 빼고)', await names(), ['별빛 화살', '별 등불', '숨 고르기']);
  await p.click(W + '[data-a="own"]'); ok('전용도', (await names()).includes('등대지기의 별'), true); await p.click(W + '[data-a="own"]');
  await p.selectOption(W + '[data-by="type"]', '리액션'); ok('타이밍이 둘인 것도 잡음', await names(), ['별 등불']); await p.selectOption(W + '[data-by="type"]', '');
  await p.click(W + 'th[data-sort="name"]'); ok('이름순', await names(), ['별 등불', '별빛 화살', '숨 고르기']);
  ok('효과 · 책 쪽이 늘 보임', (await txt('.lg .t'))[1], '별빛 화살 효과 지어낸 책 7쪽');
  await p.click(W + 'tbody:has(b:text-is("별빛 화살")) .t'); ok('줄 아무 데나 눌러 담기', await txt('.bag .aio-chip'), ['별빛 화살 Lv 1 ✕']); for (let i = 0; i < 4; i++) await p.click(W + '[data-lv="1"]'); ok('레벨은 최대까지', await txt('.bag .aio-chip'), ['별빛 화살 Lv 3 ✕']); await p.click(W + '[data-lv="-1"]');
  await tab('아이템'); ok('수치 칸', (await txt('tbody:first-of-type .r1 td')), ['', '나무 검', '백병', '〈백병〉', '명중 -1 · 공격 3 · 가드 2 · 사정 지근', '2']); await chk('나무 검'); await chk('낚싯대'); ok('상비화 합', await txt('.nt'), ['이펙트 1 · 아이템 2 — 상비화 합 5']);
  await tab('라이프패스'); ok('목차', await txt('.toc button'), ['워크스', '각성', '충동']); await chk('등대지기');
  await p.evaluate(() => { Math.random = () => 0.7; }); await p.click(W + '.toc button >> nth=1'); await p.click(W + '[data-a="roll"]'); ok('굴려서 담기', [await txt('.rl'), (await txt('.toc button'))[1]], [['→ 8 「우르릉」'], '각성 — 우르릉']);
  await p.click(W + '.toc button >> nth=2'); await p.click(W + '[data-a="roll"]'); ok('기본 침식치', (await txt('.nt'))[0], '이펙트 1 · 아이템 2 · 라이프패스 3 — 상비화 합 5 — 기본 침식치 25');
  ok('더블크로스 넣기', await put(), '6개를 시트에 넣었어요');
  ok('이펙트 · 무기 · 라이프패스 · 기능', [await rows(R('effect'), ['effect_repeeat_tit', 'effect_repeeat_lv', 'effect_repeeat_lv_max']), (await rows(R('weapon'), ['weapon_repeat_tit', 'weapon_repeat_cost'])), await rows('.charsheet', ['works', 'awaken', 'compulsion', 'base_reduction', 'spec02_02'])], [['별빛 화살/2/3'], ['나무 검/2', '낚싯대/3'], ['등대지기/우르릉/흔들림/25/2']]);

  // ── 줄을 못 만들면 거기서 멈추고 나머지는 담은 채 · 다른 시트에 갔다 와도 남음 · 플레이어에게는 에너미 칩이 없음 · 다른 시트에는 📖 가 없음
  await tab('이펙트'); await p.evaluate(() => { window.noAdd = true; }); await chk('별 등불'); await chk('숨 고르기'); ok('줄을 못 만들 때', await put(), '「별 등불」을 넣을 줄을 만들지 못했어요 — 2개는 담은 채로 뒀어요'); await p.evaluate(() => { window.noAdd = false; });
  await open('bloodmoon'); ok('시트마다 따로 담음', await txt('.bag .aio-chip'), []); await open('doublecross'); ok('돌아와도 남음', await txt('.bag .aio-chip'), ['별 등불 Lv 1 ✕', '숨 고르기 Lv 1 ✕']);
  await p.click(W + '[data-a="none"]'); await p.evaluate(() => { window.is_gm = false; }); await tab('이펙트'); ok('플레이어: 에너미 전용 없음', [await txt('[data-a="foe"]'), (await names()).includes('도깨비 별')], [[], false]);
  await p.focus(W + 'tbody input'); await p.keyboard.press('Space'); ok('키보드: 스페이스 = 담기 · 초점은 그 줄에', [(await txt('.bag .aio-chip')).length, await p.evaluate(() => document.activeElement === document.querySelector('#r20-dp tbody input'))], [1, true]);
  // ── 진단 복사: 받은 목록 · 열린 시트 · 마지막에 친 칸 (친 글 · 적힌 내용은 안 들어감)
  { const f = await frame(); await p.evaluate(() => { window.is_gm = true; }); await f.$eval('.repcontrol[data-groupname="repeating_effect"] button', b => b.click()); await p.waitForTimeout(80); const e = await f.$(R('effect') + ' [name="attr_effect_repeeat_tit"]'); await e.focus(); await p.waitForTimeout(60); await e.evaluate(x => { x.value = '물마'; x.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__rep = t; } } }); }); await p.waitForTimeout(60);
  await p.evaluate(() => { const r = document.querySelector('#r20be'); if (!r || !r.classList.contains('r20be-show') || !r.classList.contains('r20be-setmode')) (document.querySelector('#r20be.r20be-show') || document.querySelector('#r20-bebtn').click(), document.querySelector('#r20be .r20be-segS').click()); }); await p.waitForTimeout(200); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('#custom-settings-popup .cs-check [data-a="copy"]').click()); await p.waitForTimeout(80);
    const rep = (await p.evaluate(() => window.__rep || '')).split('\n'), line = k => rep.find(l => l.includes(k))?.trim() || '(없음)';
    ok('진단: 파일에서 받은 목록 · 열린 시트 · 마지막 칸', [/doublecross_effect 7/.test(line('파일 2개')), line('열린 시트'), line('마지막에 친 칸'), rep.join().includes('물마')], [true, '열린 시트: doublecross', '마지막에 친 칸: attr_effect_repeeat_tit → doublecross_effect · 1개 찾음', false]);
    await p.evaluate(() => document.querySelector('#r20be [aria-label="닫기"], #r20be .r20be-x')?.click()); await p.focus(W + '.q'); }
  await p.keyboard.press('Escape'); ok('Esc 로 닫힘', await p.$eval('#r20-dp', e => e.hidden), true);
  ok('다른 시트에는 단추 없음', await open('etc'), false);
  console.log('errors:', errs); await b.close();
})();
