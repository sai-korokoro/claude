// v1.169.0 채팅 팔레트: 저장소의 실제 시트 HTML(킬데스 비즈니스 · 블러드문 · 시노비가미)에서 단추를 읽고, 채팅에 이름을 쳐서 Tab 으로 굴리기. 캐릭터 값은 지어낸 것
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const us = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const sheet = d => fs.readFileSync(path.join(__dirname, '..', '..', d, 'roll20', 'sheet', d + '.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<rolltemplate[\s\S]*?<\/rolltemplate>/g, '');
const S = { kd: sheet('killdeath'), bm: sheet('bloodmoon'), sg: sheet('shinobigami') };
const ATTR = { kd: { ab1_name: '종이 화살', ab2_name: '【종이 비행기】', cy1_name: '철 손톱', mod: '' }, bm: { 'repeating_abilities_-R1_name': '징검다리', 'repeating_abilities_-R2_name': '징 소리', 'repeating_items_-I1_name': '징' }, sg: { Ninpo_01_Name: '01. 물구나무', Ougi1_name: '숨은 뜰' } };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 760 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(4000);
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  await p.goto('http://127.0.0.1:8766/blank.html'); await p.evaluate(() => localStorage.clear());
  await p.evaluate(([S, ATTR]) => {
    window.__sent = []; window.campaign_id = 'room1'; window.is_gm = true;
    document.body.innerHTML = `<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"><div id="textchat"><div class="content"></div></div><div id="textchat-input" style="position:absolute;bottom:0;width:300px"><div><select id="speakingas"><option value="player|p1">나</option>${Object.keys(S).map(k => `<option value="character|${k}">${k}</option>`).join('')}</select></div><textarea class="ui-autocomplete-input" style="width:280px;height:60px"></textarea><button id="chatSendBtn">Send</button></div></div><div id="sidebarcontrol"></div>`;
    document.querySelector('#chatSendBtn').onclick = () => { const t = document.querySelector('#textchat-input textarea'); window.__sent.push(t.value); if (window.__noAbility) document.querySelector('#textchat .content').insertAdjacentHTML('beforeend', '<div class="message error">No ability was found for ' + t.value.replace('<', '') + '</div>'); t.value = ''; };
    const coll = a => ({ models: a, get: i => a.find(x => x.id === i) || null, on() {}, off() {}, forEach: f => a.forEach(f), filter: f => a.filter(f), map: f => a.map(f), find: f => a.find(f), create: o => a.push(attr(o.name, o.current)), length: a.length });
    const attr = (name, current) => { const d = { name, current, max: '' }; return { get: k => d[k], save: o => Object.assign(d, o) }; };
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll(Object.keys(S).map(id => ({ id, get: k => (k === 'name' ? id + ' 씨' : ''), on() {}, attribs: coll(Object.entries(ATTR[id]).map(([k, v]) => attr(k, v))) }))), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) };
    window.sheetOpen = id => {
      document.querySelectorAll('.ui-dialog').forEach(d => d.remove()); if (!id) return;
      document.body.insertAdjacentHTML('beforeend', `<div class="ui-dialog" style="position:fixed;left:10px;top:10px;width:600px;height:600px"><div class="ui-dialog-titlebar"><span class="ui-dialog-title">${id}</span></div><div class="ui-dialog-content characterdialog" data-characterid="${id}"><iframe style="width:590px;height:560px"></iframe></div></div>`);
      const d = document.querySelector('.characterdialog iframe').contentDocument; d.open(); d.write(`<!doctype html><body><div class="charsheet">${S[id]}</div>`); d.close();
      window.__click = []; d.addEventListener('click', e => { const x = e.target.closest('button[name]'); if (x) window.__click.push(x.name); });
    };
  }, [S, ATTR]);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const TA = '#textchat-input textarea', speak = v => p.evaluate(v => { const e = document.querySelector('#speakingas'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  const type = async t => { await p.fill(TA, ''); await p.focus(TA); await p.keyboard.type(t); await p.waitForTimeout(30); return list(); };
  const list = () => p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.slice(0, -1).map(e => e.textContent.replace('🎲 ', '')));
  const sent = () => p.evaluate(() => window.__sent.splice(0)), key = async k => { await p.keyboard.press(k); await p.waitForTimeout(60); }, val = () => p.$eval(TA, e => e.value);
  // 시트를 열어 마우스를 올리면 그 방의 단추를 기억 → 닫아도 뜬다
  const learn = async id => { await p.evaluate(id => { window.campaign_id = 'room-' + id; window.sheetOpen(id); }, id); await p.waitForTimeout(200); await p.hover('.characterdialog iframe', { position: { x: 90, y: 90 } }); await p.hover('.characterdialog iframe', { position: { x: 120, y: 160 } }); await p.waitForTimeout(60); await p.evaluate(() => window.sheetOpen('')); await speak('character|' + id); };

  await speak('character|kd'); ok('시트를 연 적이 없으면 안 뜸', await type('종'), []);
  await learn('kd'); ok('어빌리티는 캐릭터가 적은 이름 (【】 는 떼고 찾음)', await type('종이'), ['【종이 비행기】공격 판정', '종이 화살공격 판정']);
  await key('Enter'); ok('Enter 는 그대로 대사 · 목록은 닫힘', [await sent(), await list()], [['종이'], []]);
  ok('특기 판정', (await type('외치')), ['외치기특기 판정']); await key('Tab'); ok('Tab = 굴리기 · 입력칸은 비고 초점은 그대로', [await sent(), await val(), await p.evaluate(() => document.activeElement.tagName)], [['%{kd|rb2}'], '', 'TEXTAREA']);
  await type('종이'); await key('ArrowDown'); await key('Tab'); ok('↓ 로 둘째를', await sent(), ['%{kd|ab1}']);
  await type('철'); await p.click('#r20-ac-box .r20-ac-item b'); await p.waitForTimeout(60); ok('눌러서', await sent(), ['%{kd|cy1}']);
  ok('수정치', await type('외치기+2'), ['외치기특기 판정 · 수정치 +2']); await key('Tab'); ok('수정치 칸에 넣고 굴림', [await sent(), await p.evaluate(() => window.Campaign.characters.get('kd').attribs.models.find(a => a.get('name') === 'mod').get('current'))], [['%{kd|rb2}'], '2']);
  ok('표 · 그 밖의 단추', [await type('서비'), await type('펌블')], [['서비스 신 표서비스 신 표 (1D6 → 1D6)'], ['펌블치 +1시트 단추', '펌블치 -1시트 단추']]);
  ok('긴 대사 · 명령에는 안 뜸', [await type('종이가 날아간다'), await type('/r 종이'), await type('')], [[], [], []]);
  await type('종이'); await key('Escape'); ok('Esc 로 닫기', [await list(), await val()], [[], '종이']);
  await type('종이'); await p.click('#chatSendBtn'); await p.waitForTimeout(40); ok('보내기 단추도 대사', [await sent(), await list()], [['종이'], []]);
  await speak('player|p1'); ok('말하는 사람이 캐릭터가 아니면 안 뜸', await type('종이'), []);
  // 시트가 열려 있으면 단추를 대신 누른다
  await speak('character|kd'); await p.evaluate(() => window.sheetOpen('kd')); await type('외치기+1'); await key('Tab'); ok('열린 시트는 단추를 대신 누름 · 수정치는 시트 칸에', [await sent(), await p.evaluate(() => [window.__click, document.querySelector('.characterdialog iframe').contentDocument.querySelector('input[name="attr_mod"]').value])], [[], [['act_rb2'], '1']]);

  await learn('bm'); ok('반복 줄: 줄마다 이름 · 짧은 것부터', await type('징'), ['징채팅에 출력', '징검다리어빌리티 사용', '징 소리어빌리티 사용']); await key('ArrowDown'); await key('Tab'); ok('반복 줄 부르기', await sent(), ['%{bm|repeating_abilities_-R1_use}']);
  ok('제목 앞부분으로도', [await type('재기판'), await type('수렵')], [['재기재기판정 — 받고 있는 부위 대미지 수보다 크면 성공'], ['수렵판정 — 누른 뒤 특기를 고르세요']]);
  ok('수정치 칸이 없는 시트는 +1 을 안 읽음', await type('수렵+1'), []);
  await learn('sg'); ok('시노비가미: 인법 · 인쇄된 닌자도구 · 표', [await type('물구'), await type('병량환'), await type('전국')], [['01. 물구나무인법 판정'], ['병량환사용'], ['전국 상태이상 표전국 상태이상 표 굴림']]);
  ok('방마다 따로 기억', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('r20_pal'))).sort()), ['room-bm', 'room-kd', 'room-sg']);
  // 닫힌 채로 못 부르는 방: 한 번 알리고 그다음부터는 채팅에 안 보냄
  await p.evaluate(() => { window.__noAbility = true; }); await type('물구'); await key('Tab'); await p.waitForTimeout(1600); ok('못 부르면 알림', [(await sent()).length, await p.$eval('#aio-toasts', e => /시트를 열어 두면/.test(e.textContent))], [1, true]); await type('물구'); await key('Tab'); ok('다음부터는 안 보냄', await sent(), []);
  console.log('errors:', errs); await b.close();
})();
