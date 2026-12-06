// v1.133.0 시노비가미(한국어 .sg) 유파 로고 자동완성: 유파 칸 → 유파 + 문장 그림 주소 · 문장 주소 칸 → 주소만 · 다른 이름(aka)으로도
// + 인법 개요가 desc 로 오면(홈페이지가 개요를 따로 둔 뒤) 개요 칸으로 · 예전처럼 효과에 붙어 오면 ——— 줄로 나누기
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.route(/logo\.example/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#933"/></svg>' }));
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    window.NIRE_RULEDATA = {
      shinobigami_clan: [{ name: '하스바 인군', logo: 'https://logo.example/hasuba.png', aka: '하스바, 하스바인군' },
        { name: '츠바노미구미', group: '하스바 인군', logo: 'https://logo.example/tsuba.png' },
        { name: '쿠라마 신류', logo: 'https://logo.example/kurama.png', aka: '쿠라마' }],
      shinobigami: [{ name: '은형', group: '범용 인법', type: '서포트', skill: '은형술', range: '없음', cost: '1', effect: '플롯을 숨긴다.', desc: '범용 인법 ——— 모습을 감추는 기술.' },
        { name: '동원', group: '히라사카 기관', type: '서포트', skill: '경제력', range: '없음', cost: '3', effect: '전장을 「혼잡」으로 변경한다.\n유파 : 히라사카 기관 ——— 전장을 혼란에 빠뜨린다.' }] };
    const np = n => `<div class="nrow"><input name="attr_Ninpo_0${n}_Name"> <input name="attr_Ninpo_0${n}_Types"> <input name="attr_Ninpo_0${n}_Assigned_Skill"> <input name="attr_Ninpo_0${n}_Range"> <input name="attr_Ninpo_0${n}_Cost"> <textarea name="attr_Ninpo_0${n}_Effect"></textarea><textarea name="attr_Ninpo_0${n}_Flavor"></textarea></div>`;
    document.body.innerHTML = `<div class="sg" id="sheet" style="position:absolute;left:20px;top:20px;width:700px">
      <img class="crest" name="attr_crest_url" alt=""><input type="text" name="attr_crest_url" title="유파 문장 그림 주소">
      <div><span>유파</span><input type="text" name="attr_clan" title="유파"></div>${np(1)}${np(2)}</div>
      <div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%"></div>`;
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const val = n => p.$eval(`input[name="attr_${n}"], textarea[name="attr_${n}"]`, e => e.value);
  const cands = () => p.$eval('#r20-ac-box', e => e.classList.contains('show') ? [...e.querySelectorAll('.r20-ac-item')].map(i => (i.querySelector('img.lg') ? '🖼' : '') + i.querySelector('b').textContent + (i.querySelector('small').textContent ? '(' + i.querySelector('small').textContent + ')' : '')).join(' / ') : '(없음)');
  const typeIn = async (sel, t) => { await p.click(sel); await p.keyboard.type(t); await p.waitForTimeout(150); };

  await typeIn('input[name="attr_clan"]', '하스');
  const c1 = await cands(); ok('clan box: school candidates with logos, sub-school shows its parent', c1 === '🖼하스바 인군 / 🖼츠바노미구미(하스바 인군)' || console.log('  후보:', c1));
  await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok('pick → school name + crest URL', JSON.stringify([await val('clan'), await val('crest_url')]) === JSON.stringify(['하스바 인군', 'https://logo.example/hasuba.png']));

  await p.fill('input[name="attr_clan"]', ''); await typeIn('input[name="attr_clan"]', '하스바인군');
  ok('typed without the space still finds it', (await cands()).startsWith('🖼하스바 인군'));
  await p.keyboard.press('Escape'); await p.fill('input[name="attr_clan"]', '하스바 인군');

  await p.fill('input[name="attr_crest_url"]', ''); await typeIn('input[name="attr_crest_url"]', '쿠라마');
  ok('crest box: school name finds the logo', await cands() === '🖼쿠라마 신류');
  await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  const v2 = [await val('clan'), await val('crest_url')]; ok('crest box pick → URL only, school box untouched', JSON.stringify(v2) === JSON.stringify(['하스바 인군', 'https://logo.example/kurama.png']) || console.log('  값:', v2));

  // 인법: 개요가 desc 로 오면 그대로 개요 칸 · 효과에 붙어 오면 ——— 줄로 나눈다
  await typeIn('input[name="attr_Ninpo_01_Name"]', '은형'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok('ninpo with desc: 개요 box from desc', JSON.stringify([await val('Ninpo_01_Effect'), await val('Ninpo_01_Flavor')]) === JSON.stringify(['플롯을 숨긴다.', '범용 인법 ——— 모습을 감추는 기술.']));
  await typeIn('input[name="attr_Ninpo_02_Name"]', '동원'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
  ok('ninpo with flavor in the effect: split as before', JSON.stringify([await val('Ninpo_02_Effect'), await val('Ninpo_02_Flavor')]) === JSON.stringify(['전장을 「혼잡」으로 변경한다.', '유파 : 히라사카 기관 ——— 전장을 혼란에 빠뜨린다.']));
  console.log('errors:', JSON.stringify(errs)); await b.close();
})();
