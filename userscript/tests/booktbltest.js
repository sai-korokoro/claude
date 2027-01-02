// v1.163.0 일괄 편집기 › 새 굴림표: 룰북 표 — 이름 칸 자동완성(템플릿 · 항목까지) · 여러 개 골라 한 번에 · 비중 · 이어지는 표 · 굴림 매크로. 데이터는 모두 지어낸 것 (룰북 글을 넣지 말 것)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const D6 = [1, 2, 3, 4, 5, 6], D66 = D6.flatMap(a => D6.filter(b => b >= a).map(b => a * 10 + b)), D36 = D6.flatMap(a => D6.map(b => a * 10 + b));
const T = (name, dice, ks, f, o) => ({ name, group: '갈래', dice, effect: ks.map(k => `${k}: ${f(k)}`).join('\n') + '\n※ 덧글', src: '지어낸 책 3쪽', ...o });
const R = (group, k, name, effect = '', o = {}) => ({ name: name || `${group} ${k}`, group, effect, dice: String(k), rel: '', src: '지어낸 책 8쪽', ...o });
const DATA = {
  shinobigami_table: [T('날씨 표', '2D6', D6.concat(7, 8, 9, 10, 11, 12).slice(1), k => k + '번 구름'), T('이름 결정 표', '1D6', D6, k => k < 3 ? '숲 이름 표1로 결정' : k < 5 ? '강 이름 표 + 숲 이름 표1' : k < 6 ? '비밀. 자세한 것은 날씨 표에서 결정한다.' : '이름표가 없다. 실패하면 날씨 표를 사용한다.'),
    T('숲 이름 표1', 'D66', D66, k => '나무' + k), T('강 이름 표', '1D6', D6, k => '물' + k), T('같은 표', '1D6', D6, k => '가' + k), T('같은 표', '1D6', D6, k => '나' + k, { src: '다른 책' }),
    T('신분 표 : 마을', '1D6×2', D36, k => '일' + k), { name: '손님 표', dice: 'D66', effect: '11: 여우\n12: 너구리\n13~66: 아무도 안 온다', src: '다른 책' }, { name: '이 빠진 표', dice: '1D6', effect: '1: 하나\n3: 셋', src: '다른 책' }],
  dracurouge_ref: [...D36.map(k => R('산책표', k, '길' + k, '걷는다.')), R('바람표', 2, '', '동풍', { rel: '햇수 3' }), ...[3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(k => R('바람표', k, '', '바람' + k)), R('넘침표', '0 이하', '아래'), R('넘침표', 1, '위')],
  nechronica_ref: [['1~4', '적음'], ['5~10', '많음']].map(([dice, name]) => ({ name, group: '구간표', dice, effect: '', src: '지어낸 책 8쪽' })),
  nechronica_memory: Array.from({ length: 100 }, (_, i) => ({ name: '조각' + (i + 1), group: '조각 모음', dice: String((i + 1) % 100).padStart(2, '0'), effect: i ? '반짝.' : '', src: '지어낸 책 7쪽' })), nechronica_fetter: [{ name: '졸림 (적)', title: '졸림', group: '졸음 표', burst: '하품', effect: '잔다.', dice: '1' }, { name: '배고픔', group: '졸음 표', burst: '', effect: '먹는다.', dice: '2' }],
  shiranui_ref: [...['1~3', '4~6'].flatMap(a => D6.map(b => R('구름표', `${a}·${b}`, `구름 ${a} ${b}`))), R('통타표', '1·1', '', '실수'), R('통타표', '~13', '', '무상')],
  yankee_ref: [...D66.map(k => R('빵집표', k, '빵' + k)), ...[1, 2, 3, 4, 5, 6].map(k => R('줄무늬표', k, '', `세로 줄${k} · 가로 칸${k}`)), { name: '반창고', group: '물건', dice: '', effect: '붙인다.', src: '지어낸 책 8쪽' }],
  darkdays_ref: [1, 2, 3, 4, 5, 6].map(k => R('길표', k, '길목' + k)), darkdays_trouble: [1, 2, 3, 4, 5, 6].map(k => ({ name: '소동' + k, group: '골목 소동', dice: String(k), appear: '멈춤', omen: k > 1 ? '《발》' : '', effect: '시끄럽다.', src: '지어낸 책 8쪽' })),
  peekaboo_costume: Array.from({ length: 16 }, (_, i) => ({ name: '모자' + (i + 3), group: '모자 모음', dice: String(i + 3), effect: '', src: '지어낸 책 9쪽' })), idol_link: [1, 2, 3, 4, 5, 6].map(k => ({ name: '손뼉' + k, dice: String(k), effect: '짝.', src: '지어낸 책 9쪽' })),
  redblack_ref: [['흑-A', '검은 하나'], ['흑-그림', '검은 얼굴'], ['흑-짝수', '검은 짝'], ['흑-홀수', '검은 홀'], ['적-짝수', '붉은 짝'], ['적-홀수', '붉은 홀'], ['적-그림', '붉은 얼굴'], ['JOKER', '광대']].map(([card, name]) => ({ name, group: '카드표', card, effect: '', rel: '', src: '지어낸 책 9쪽' })),
  dnd5_trait: ['우물지기', '빵집 아이'].flatMap(background => [1, 2, 3, 4].map(k => ({ name: background + '의 버릇 ' + k, group: background, background, dice: String(k), src: '지어낸 책 9쪽' }))), dnd5_ref: [{ name: '느긋한 선', group: '성향', effect: '천천히.', dice: '', src: '지어낸 책 9쪽' }],
  bloodpath_ref: [...['등대지기', '우체부'].flatMap(rel => ['스페이드', '클로버', '하트', '다이아', 'Joker'].map(card => ({ name: rel + ' ' + card, group: '옛일표: 바다', card, effect: '', rel, src: '지어낸 책 9쪽' }))), ...['2-3', '4-5', '6-7', '8-9', '10-J', 'Q-K', 'A-Joker'].map(card => ({ name: '물건 ' + card, group: '물건표', card, effect: '', rel: '', src: '지어낸 책 9쪽' }))]
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 860 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(5000);
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  await p.goto('http://127.0.0.1:8766/blank.html');
  const boot = async data => {
    await p.evaluate(data => {
      localStorage.clear(); if (data) localStorage.setItem('r20_ruledata_file', JSON.stringify({ files: { 'a.json': data } }));
      window.campaign_id = 'camp1';
      document.body.innerHTML = '<div id="journal"><div class="content"></div></div><div id="jukebox"><div class="content"></div></div><div id="sidebarcontrol" style="position:fixed;right:0;top:0;width:28px;height:28px"></div>';
      let seq = 0;
      const coll = arr => ({ models: arr, get: id => arr.find(x => x.id === id), on() {}, forEach: f => arr.forEach(f), create: o => { const m = M('n' + (++seq), { ...o }, arr); m.tableitems = coll([]); arr.push(m); return m; } });
      const M = (id, a, home) => ({ id, attributes: a, get: k => a[k], set: (k, v) => { if (typeof k === 'object') Object.assign(a, k); else a[k] = v; }, save(o) { if (o) Object.assign(a, o); }, destroy() { home.splice(home.indexOf(this), 1); } });
      const t1 = M('t1', { name: '강이름표', showplayers: false }, []); t1.tableitems = coll([]); window.__tables = [t1];
      window.Campaign = { get: k => k === 'journalfolder' || k === 'jukeboxfolder' ? '[]' : null, save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll(window.__tables), decks: coll([]), pages: coll([]), players: coll([]) };
      window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
    }, data);
    await p.addScriptTag({ content: us }); await p.waitForTimeout(400); await p.waitForSelector('#r20-bebtn'); await p.$eval('#r20-bebtn', x => x.click()); await p.waitForSelector('#r20be');
    await p.evaluate(() => [...document.querySelectorAll('#r20be button')].find(x => x.textContent.trim() === '굴림표')?.click()); await p.waitForTimeout(200);
  };
  const D = '#r20be .r20be-dlg ', txt = s => p.$$eval(D + s, es => es.filter(e => e.offsetParent).map(e => e.textContent.trim())), vis = s => p.$$eval(D + s, es => es.some(e => e.offsetParent));
  const open = async () => { await p.evaluate(() => [...document.querySelectorAll('#r20be button')].find(x => /새 굴림표/.test(x.textContent.trim()))?.click()); await p.waitForSelector(D); };
  const prev = async () => (await p.$$eval(D + '.r20be-tprev', bs => [...(bs.find(b => b.offsetParent)?.children || [])].map(r => [...r.children].slice(0, 2).map(c => c.textContent.replace('비중 ', '')).join('|'))));
  const name = D + 'input[aria-label="굴림표 이름"]', type = async t => { await p.fill(name, t); await p.waitForTimeout(40); return p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(e => e.textContent)); };
  const mode = t => p.click(`${D}[role=radio]:has-text("${t}")`), row = n => `${D}.r20be-mlist label:has(span:text-is("${n}"))`, chk = t => p.click(`${D}.r20be-chk:has-text("${t}") input`), go = D + '.pri';
  const list = () => p.$$eval('#r20be .r20be-row[data-id] .r20be-nm', es => es.map(e => e.textContent.trim()));

  await boot(DATA);
  // ── 직접 쓰기: 이름을 치면 자동완성 → 템플릿 · 항목 · 비중
  await open(); ok('처음은 직접 쓰기 그대로', [await txt('[role=radio][aria-checked=true]'), (await prev()).length, await txt('.r20be-chip.on')], [['직접 쓰기'], 11, ['2d6']]);
  ok('이름 자동완성 (룰 · 주사위 · 책)', await type('이름'), ['이름 결정 표시노비가미 · 1D6 · 지어낸 책 3쪽', '숲 이름 표1시노비가미 · D66 · 지어낸 책 3쪽', '강 이름 표시노비가미 · 1D6 · 지어낸 책 3쪽']);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(40);
  ok('고르면 이름 · 템플릿 · 비중까지', [await p.inputValue(name), await txt('.r20be-chip.on'), (await prev()).slice(0, 2), await vis('.r20be-ov')], ['숲이름표1', ['D66'], ['11 나무11|1', '12 나무12|2'], false]);
  await type('산책'); await p.keyboard.press('Enter'); ok('템플릿에 없는 눈은 그 표의 눈으로', [await txt('.r20be-chip.on'), (await prev()).length, (await prev())[6]], [['D66'], 36, '21 길21 — 걷는다.|1']);
  await p.click(D + '.r20be-chk input'); ok('번호 떼기', (await prev())[0], '길11 — 걷는다.|1'); await p.click(D + '.r20be-chk input');
  await p.fill(name, '내 표'); await p.click(D + '.r20be-chip >> nth=1'); await p.fill(D + 'textarea', '하나\n둘'); ok('직접 고치기도 그대로', (await prev()).slice(0, 3), ['1 하나|1', '2 둘|1', '3|1']); await p.keyboard.press('Escape');

  // ── 룰북 표: 룰 · 책 · 찾기 · 있음 표시 · 읽지 못하는 표는 뺌
  await open(); await mode('룰북 표');
  ok('룰마다 표', [await p.$$eval(D + 'select[aria-label="룰"] option', o => o.map(x => x.value)), await p.inputValue(D + 'select[aria-label="룰"]')], [['시노비가미', '드라크루쥬', '적과 흑', '네크로니카', '양키&요그=소토스', '다크 데이즈 드라이브', '비기닝 아이돌', '피카부', '블러드패스', '던전앤드래곤', '시라누이'], '드라크루쥬']);
  ok('마지막에 쓴 룰부터 · 눈이 이상한 표는 뺌', await txt('.r20be-mlist label > span'), ['산책표', '바람표']);
  await p.click(row('바람표') + ' input'); ok('미리보기 (딸린 값은 괄호로)', (await prev()).slice(0, 2), ['2 동풍 (햇수 3)|1', '3 바람3|2']);
  await p.selectOption(D + 'select[aria-label="룰"]', '적과 흑'); ok('카드 비중 (54장 · A 는 홀수)', await prev(), ['흑-A 검은 하나|2', '흑-그림 검은 얼굴|6', '흑-짝수 검은 짝|10', '흑-홀수 검은 홀|8', '적-짝수 붉은 짝|10', '적-홀수 붉은 홀|10', '적-그림 붉은 얼굴|6', 'JOKER 광대|2']);
  await p.selectOption(D + 'select[aria-label="룰"]', '시라누이'); { const names = await txt('.r20be-mlist label > span'); await p.click(row('구름표') + ' input'); ok('떨어진 눈 (첫째 1~3 · 둘째 2) · 수치로 보는 표는 뺌', [names, (await prev())[1]], [['구름표'], '12/22/32 구름 1~3 2|3']); await p.click(row('구름표') + ' input'); }
  await p.selectOption(D + 'select[aria-label="룰"]', '던전앤드래곤'); { const names = await txt('.r20be-mlist label > span'); await p.click(row('인격 특성 · 빵집 아이') + ' input'); ok('배경마다 한 표 (주사위 없는 묶음은 뺌)', [names, (await prev())[1]], [['인격 특성 · 우물지기', '인격 특성 · 빵집 아이'], '2 빵집 아이의 버릇 2|1']); await p.click(row('인격 특성 · 빵집 아이') + ' input'); }
  await p.selectOption(D + 'select[aria-label="룰"]', '블러드패스'); { const names = await txt('.r20be-mlist label > span'); await p.click(row('물건표') + ' input'); const two = await prev(); await p.click(row('물건표') + ' input'); await p.click(row('옛일표: 바다 - 우체부') + ' input'); ok('무늬 · 두 끗 카드 · 갈래마다 같은 눈이면 갈래마다 한 표', [names, two, await prev()], [['옛일표: 바다 - 등대지기', '옛일표: 바다 - 우체부', '물건표'], ['2-3 물건 2-3|8', '4-5 물건 4-5|8', '6-7 물건 6-7|8', '8-9 물건 8-9|8', '10-J 물건 10-J|8', 'Q-K 물건 Q-K|8', 'A-Joker 물건 A-Joker|6'], ['스페이드 우체부 스페이드|13', '클로버 우체부 클로버|13', '하트 우체부 하트|13', '다이아 우체부 다이아|13', 'Joker 우체부 Joker|2']]); await p.click(row('옛일표: 바다 - 우체부') + ' input'); }
  await p.selectOption(D + 'select[aria-label="룰"]', '네크로니카'); await p.click(row('졸음 표') + ' input'); const nk = [await txt('.r20be-mlist label'), await prev()]; await p.click(row('졸음 표') + ' input'); await p.click(row('조각 모음') + ' input'); nk.push((await prev()).filter((x, i) => i < 2 || i > 98), (await prev()).length); await p.click(row('조각 모음') + ' input');
  ok('1D10 · 1D100 (00 = 100) · 겹치는 이름은 본디 이름 · 발광도', nk, [['구간표1D10', '졸음 표1D2', '조각 모음1D100'], ['1 졸림 — 하품: 잔다.|1', '2 배고픔 — 먹는다.|1'], ['01 조각1|1', '02 조각2 — 반짝.|1', '00 조각100 — 반짝.|1'], 100]);
  await p.click(row('구간표') + ' input'); ok('묶은 눈 (1D10)', await prev(), ['1~4 적음|4', '5~10 많음|6']); await p.click(row('구간표') + ' input');
  { await p.selectOption(D + 'select[aria-label="룰"]', '양키&요그=소토스'); await p.click(row('빵집표') + ' input'); const y = [await txt('.r20be-mlist label'), (await prev()).slice(0, 3)]; await p.click(row('빵집표') + ' input'); await p.click(row('줄무늬표') + ' input'); y.push((await prev())[0]); await p.click(row('줄무늬표') + ' input');
    await p.selectOption(D + 'select[aria-label="룰"]', '다크 데이즈 드라이브'); await p.click(row('골목 소동') + ' input'); y.push(await txt('.r20be-mlist label'), (await prev()).slice(0, 2)); await p.click(row('골목 소동') + ' input');
    ok('양키 · 다크 데이즈 (21줄 D66 비중 · 여러 칸 · 트러블의 출현 효과 · 예감 · 눈 없는 묶음은 뺌)', y, [['빵집표D66', '줄무늬표1D6'], ['11 빵11|1', '12 빵12|2', '13 빵13|2'], '1 세로 줄1 · 가로 칸1|1', ['길표1D6', '골목 소동1D6'], ['1 소동1 — 시끄럽다. (멈춤)|1', '2 소동2 — 시끄럽다. (멈춤 · 예감 《발》)|1']]); }
  { await p.selectOption(D + 'select[aria-label="룰"]', '피카부'); await p.click(row('모자 모음') + ' input'); const y = [await txt('.r20be-mlist label'), await prev()]; await p.click(row('모자 모음') + ' input'); ok('3D6 비중 (합 216)', [y[0], y[1].slice(0, 3), y[1].reduce((a, x) => a + +x.split('|')[1], 0)], [['모자 모음3D6'], ['3 모자3|1', '4 모자4|3', '5 모자5|6'], 216]);
    await p.selectOption(D + 'select[aria-label="룰"]', '비기닝 아이돌'); ok('묶음 이름이 없는 표', await txt('.r20be-mlist label'), ['아이돌 링크1D6']); }
  await p.selectOption(D + 'select[aria-label="룰"]', '시노비가미'); ok('시노비가미 표 · 있음 표시', [await txt('.r20be-mlist label > span'), await txt('.r20be-mlist label:has(.aio-tag) > span')], [['날씨 표', '이름 결정 표', '숲 이름 표1', '강 이름 표', '같은 표', '같은 표', '신분 표 : 마을', '손님 표'], ['강 이름 표']]);
  await p.selectOption(D + 'select[aria-label="책"]', '다른 책'); ok('책으로 거르기', await txt('.r20be-mlist label > span'), ['같은 표', '손님 표']); await p.click(row('손님 표') + ' input'); ok('묶은 눈의 비중', await prev(), ['11 여우|1', '12 너구리|2', '13~66 아무도 안 온다|33']);
  await p.selectOption(D + 'select[aria-label="책"]', ''); await p.fill(D + 'input[type=search]', '이름결'); ok('띄어쓰기 없이 찾기', await txt('.r20be-mlist label > span'), ['이름 결정 표']); await p.click(row('이름 결정 표') + ' input'); await p.fill(D + 'input[type=search]', '');
  await p.click(row('같은 표') + ' >> nth=0'); await p.click(row('강 이름 표') + ' input'); await p.click(row('신분 표 : 마을') + ' input');
  ok('고른 수', [await txt('.r20be-acts .r20be-note'), await txt('.pri')], [['6개 고름 · 저장해야 Roll20에 반영'], ['6개 만들기']]);
  await chk('그 표까지 굴리기'); ok('이어지는 표도', [await txt('.r20be-acts .r20be-note'), await txt('.pri')], [['6개 고름 + 이어지는 표 2개 · 저장해야 Roll20에 반영'], ['8개 만들기']]); await chk('굴림 매크로도'); await p.click(go); await p.waitForTimeout(150);
  ok('매크로 창이 이어서 (고른 표만 · 보이는 이름은 띄어쓰기 그대로)', await p.inputValue(D + 'textarea'), '이름 결정 표, 이름결정표\n강 이름 표, 강이름표-2\n같은 표, 같은표-지어낸책3쪽\n신분 표 : 마을, 신분표-마을\n손님 표, 손님표\n바람표, 바람표'); await p.keyboard.press('Escape');
  ok('목록에 생김 (같은 이름은 책 · 쪽을, 있던 이름은 -2)', await list(), ['강이름표', '이름결정표', '강이름표-2', '같은표-지어낸책3쪽', '신분표-마을', '손님표', '바람표', '숲이름표1', '날씨표']);
  await p.click('#r20be .r20be-foot .pri, #r20be .r20be-foot button:has-text("저장")'); await p.waitForFunction(() => window.__tables.length > 8, null, { timeout: 5000 }).catch(() => {}); await p.waitForTimeout(300);
  const items = await p.evaluate(() => Object.fromEntries(window.__tables.map(t => [t.get('name'), t.tableitems.models.map(m => `${m.get('name')}|${m.get('weight')}`)])));
  ok('저장된 항목: 이어 굴리기 (이음말뿐이면 표 + 표 · 문장이면 뒤에 · 표 이름이 아니면 그대로)', items['이름결정표'], ['1 숲 이름 표1 [[1t[숲이름표1]]]|1', '2 숲 이름 표1 [[1t[숲이름표1]]]|1', '3 강 이름 표 [[1t[강이름표-2]]] + 숲 이름 표1 [[1t[숲이름표1]]]|1', '4 강 이름 표 [[1t[강이름표-2]]] + 숲 이름 표1 [[1t[숲이름표1]]]|1', '5 비밀. 자세한 것은 날씨 표에서 결정한다. → [[1t[날씨표]]]|1', '6 이름표가 없다. 실패하면 날씨 표를 사용한다.|1']);
  ok('항목 수', [items['신분표-마을']?.length, items['손님표'], items['숲이름표1']?.length], [36, ['11 여우|1', '12 너구리|2', '13~66 아무도 안 온다|33'], 21]);
  // ── 데이터가 없으면 전과 같은 창
  await p.goto('http://127.0.0.1:8766/blank.html'); await boot(null); await open(); ok('데이터가 없으면 고르기 줄이 없음', [await vis('[role=radio]'), await vis('textarea')], [false, true]);
  console.log('errors:', errs); await b.close();
})();
