// v1.132.1 블러드문 자동완성 개요: 룰 데이터의 개요가 flavor 든 desc 든 개요 칸으로 · 아이템도 개요 칸(시트 2026-12 판) · 예전 아이템 줄은 효과 뒤에
// 아이템 분류: 일반 · 무장 → 아이템, 레어 → 레어아이템
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.goto('http://127.0.0.1:8766/blank.html');
  await p.evaluate(() => {
    localStorage.clear();
    window.NIRE_RULEDATA = {
      bloodmoon: [{ name: '흡혈', group: '범용', type: '공격', cost: '1', effect: '1D6 대미지', desc: '피를 마신다' },
        { name: '포효', group: '범용', type: '보조', cost: '2', effect: '공포', flavor: '울부짖는다', desc: '쓰지 않는 글' }],
      bloodmoon_item: [{ name: '학생수첩', kind: '레어', effect: '스페셜 10', desc: '사냥꾼의 맹세' },
        { name: '단검', kind: '무장', effect: '공격력 +1', flavor: '날붙이' }, { name: '붕대', kind: '일반', effect: '회복' }] };
    const sel = (n, os) => `<select name="attr_${n}"><option value="" selected></option>${os.map(o => `<option value="${o}">${o}</option>`).join('')}</select>`;
    const ab = id => `<div class="repitem" data-reprowid="${id}"><input name="attr_name"> <input name="attr_group"> ${sel('type', ['공격', '보조', '지원', '상주'])} <input name="attr_cost"> <textarea name="attr_effect"></textarea><textarea name="attr_flavor"></textarea></div>`;
    const it = (id, fl) => `<div class="repitem" data-reprowid="${id}"><input name="attr_name"> <select name="attr_kind"><option value="아이템" selected>아이템</option><option value="레어아이템">레어아이템</option></select> <textarea name="attr_effect"></textarea>${fl ? '<textarea name="attr_flavor"></textarea>' : ''}</div>`;
    document.body.innerHTML = `<div class="bm" id="sheet" style="position:absolute;left:20px;top:20px;width:600px">
      <div class="repcontainer" data-groupname="repeating_abilities">${ab('a1')}${ab('a2')}</div>
      <div class="repcontainer" data-groupname="repeating_items">${it('i1', 1)}${it('i2', 1)}${it('i3', 1)}</div>
      <div class="repcontainer" data-groupname="repeating_olditems">${''}</div></div>
      <div class="bm" id="old" style="position:absolute;left:20px;top:420px;width:600px"><div class="repcontainer" data-groupname="repeating_items">${it('o1', 0)}</div></div>
      <div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%"></div>`;
    const coll = arr => ({ models: arr, get: () => null, on() {}, off() {}, forEach: f => arr.forEach(f), filter: f => arr.filter(f), map: f => arr.map(f), length: arr.length });
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll([]), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
  });
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const row = id => `[data-reprowid="${id}"]`;
  const vals = (id, ks) => p.$eval(row(id), (r, ks) => ks.map(k => r.querySelector(`[name="attr_${k}"]`)?.value ?? '(칸 없음)'), ks);
  const pick = async (id, typed) => { await p.click(row(id) + ' [name="attr_name"]'); await p.keyboard.type(typed); await p.waitForTimeout(120); await p.keyboard.press('Enter'); await p.waitForTimeout(150); };

  await pick('a1', '흡혈');
  ok('ability: 개요 from desc (homepage paste header)', JSON.stringify(await vals('a1', ['name', 'type', 'effect', 'flavor'])) === JSON.stringify(['흡혈', '공격', '1D6 대미지', '피를 마신다']));
  await pick('a2', '포효');
  ok('ability: flavor wins over desc', JSON.stringify(await vals('a2', ['effect', 'flavor'])) === JSON.stringify(['공포', '울부짖는다']));
  await pick('i1', '학생수');
  ok('item: 레어 → 레어아이템 · 개요 box filled', JSON.stringify(await vals('i1', ['name', 'kind', 'effect', 'flavor'])) === JSON.stringify(['학생수첩', '레어아이템', '스페셜 10', '사냥꾼의 맹세']));
  await pick('i2', '단검');
  ok('item: 무장 → 아이템 · flavor key too', JSON.stringify(await vals('i2', ['kind', 'effect', 'flavor'])) === JSON.stringify(['아이템', '공격력 +1', '날붙이']));
  await pick('i3', '붕대');
  ok('item: 일반 → 아이템 · no 개요 stays empty', JSON.stringify(await vals('i3', ['kind', 'effect', 'flavor'])) === JSON.stringify(['아이템', '회복', '']));
  await pick('o1', '학생수');
  ok('older sheet without item 개요 box: 개요 goes after the effect', JSON.stringify(await vals('o1', ['effect', 'flavor'])) === JSON.stringify(['스페셜 10\n\n사냥꾼의 맹세', '(칸 없음)']));
  console.log('errors:', JSON.stringify(errs)); await b.close();
})();
