// v1.169.0 채팅 팔레트: 저장소의 실제 시트 HTML(킬데스 비즈니스 · 블러드문 · 시노비가미)에서 단추를 읽고, 채팅에 이름을 쳐서 Tab 으로 굴리기. 캐릭터 값은 지어낸 것
// v1.170.0 Roll20 공개 시트 (크툴루의 부름 7판 · 인세인 · 마기카로기아 · 던전앤드래곤 5판 Classic · v1.171.0 네크로니카 · 스트라토 샤우트 · 더블크로스): 단추 구조만 본뜬 짧은 조각
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const us = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const sheet = d => fs.readFileSync(path.join(__dirname, '..', '..', d, 'roll20', 'sheet', d + '.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<rolltemplate[\s\S]*?<\/rolltemplate>/g, '');
const S = { kd: sheet('killdeath'), bm: sheet('bloodmoon'), sg: sheet('shinobigami') };
// 공개 시트의 단추 꼴: 이름이 같은 굴림 단추 둘(주사위 셋 · 하나) · 시대마다 다른 칸 · 이름이 같은 동작 단추(굴림식으로만 갈림) · 이름 없는 표 단추 · PC 와 NPC 단추
const coc = (n, v = n) => ['coc', 'coc-1'].map(t => `<button type="roll" name="roll_${n}_check" value="&{template:${t}} {{name=@{${n.replace(/_/g, '')}_txt}}} {{success=[[@{${v}}]]}}"></button>`).join(''), txt = (n, v = '') => `<input type="text" name="attr_${n}" value="${v}">`;
S.coc = `<select name="attr_showskills"><option value="2">1920</option><option value="3">Modern</option></select>${coc('str')}${coc('luck')}${coc('spot_hidden')}${coc('appraise_mdr')}${txt('appraise_mdr')}${txt('otherskill1_name')}<button type="roll" name="roll_otherskill1_check" value="&{template:coc-1} {{name=@{otherskill1_name} Roll}} {{success=[[@{otherskill1}]]}}"></button>${txt('hth_weapon1_name')}<button type="action" name="act_hth_weapon1_a">t</button><button type="action" name="act_hth_weapon1_na">t</button><fieldset class="repeating_weapons">${txt('weaponname')}${txt('weaponskill')}${txt('weaponmalf', '99')}<button type="roll" name="roll_weaponskill_check" value="&{template:coc-attack-1} {{name=@{weaponname}}} {{success=[[@{weaponskill}]]}} {{malf=@{weaponmalf}}} {{damage=[[1d6@{db}]]}}"></button></fieldset><div class="repcontainer" data-groupname="repeating_weapons"></div>`;
const ins = i => `<div><button type="action" name="act_abillity" value="&{template:InsSkill}{{name=@{character_name}}}{{subject=@{Ninpo_0${i}_Name}}}"></button><button type="roll" class="sheet-no-skill" value="&{template:InsSkill}{{subject=@{Ninpo_0${i}_Name}}}"></button>${txt(`Ninpo_0${i}_Name`, i < 3 ? '@{base}' : '')}</div>`;
S.ins = `<input type="hidden" name="attr_old_ver" value="">${ins(1)}${ins(2)}${ins(3)}<button type="roll" name="roll_abil_A2" value="x"></button><button type="roll" name="roll_spec_A2" value="@{roll_common}{{subject=@{incineration}}}"></button><button type="action" name="act_item1" class="sheet-old-only"></button><button type="action" name="act_item7" class="sheet-new-only"></button><button type="roll" value="@{template_desc}{{randTable=[[@{randTable}]]}}{{roll2d6=[[2d6]]}}"></button><button type="roll" value="@{fear_common}"></button><button type="roll" value="/w gm @{fear_common}"></button>`;
const mag = n => ['{{roll=[[1d6]],[[1d6]]}}', ''].map(r => `<button type="action" name="act_roll" value="&{template:Magic}{{name=@{character_name}}}{{skillname=@{${n}}}}${r}"></button>`).join('') + txt(n.replace('prefix-', ''));
S.mag = `<button type="action" name="act_roll" value="&{template:Magic} {{name=@{character_name}}} {{RandomSkill=[[2d6]]}}"></button><button type="roll" name="roll_rollgold" value=" &{template:Magic} {{skillname= @{gold}}}{{target=[[@{A2_value}]]}}"></button><button type="roll" name="roll_roll2gold" value=" &{template:Magic} {{skillname= @{gold}}}{{target=[[@{A2_value}]]}}"></button><button type="roll" name="roll_status" value="&{template:fumble-table} {{roll1=[[1D6]]}}"></button><button type="roll" name="roll_status" value="&{template:event-table} {{roll1=[[2D6]]}}"></button>${mag('Magic_01_Name')}${mag('Magic_02_Name')}<fieldset class="repeating_acitems">${mag('prefix-Magic_Name')}</fieldset><div class="repcontainer"><div class="repitem" data-reprowid="-M1">${mag('prefix-Magic_Name')}</div></div>`;
const rb = (...ns) => ns.map(n => `<button type="roll" name="roll_${n}" value="@{wtype}"></button>`).join('');
S.dnd = `${rb('acrobatics', 'npc_acrobatics', 'strength', 'strength_save', 'npc_str_save', 'initiative', 'npc_init', 'death_save')}<fieldset class="repeating_attack">${txt('atkname')}${rb('attack', 'attack_dmg', 'attack_crit')}</fieldset><fieldset class="repeating_spell-cantrip">${txt('spellname')}${rb('spell')}</fieldset><fieldset class="repeating_npcaction">${txt('name')}${rb('npc_action', 'npc_dmg')}</fieldset>`; S.mob = S.dnd;
const roll = v => `<button type="roll" value="${v}"></button>`, dxb = v => `<button type="action" name="act_diceroll" value="&{template:Dx3Dice} @{template_name} ${v}"></button>`;
S.nc = `${txt('dicecount', '1')}${txt('dicemod', '0')}${roll('&{template:NcAct} {{subject=^{actionresult}}}{{dicecount=[[@{dicecount}]]}} {{roll1=[[(1d10+@{dicemod})]]}} {{roll3=1d10+@{dicemod}]]}}')}${roll('&{template:NcAttacker} {{subject=^{attackdetermination}}}{{roll=[[@{dicecount_attack}d10+@{dicemod_attack}]]}}')}${txt('skill1_name')}${roll('&{template:NcAttack}{{subject=스킬:@{skill1_name}}}{{name=@{character_name}}}')}${txt('parthead1_name')}${roll('&{template:NcAttack}{{subject=@{parthead1_name}}}{{name=@{character_name}}}')}<fieldset class="repeating_partleg">${txt('partleg_name')}${txt('partleg_cost')}${roll('&{template:NcAttack}{{subject=@{partleg_name}}}{{cost=@{partleg_cost}}}')}</fieldset>`;
S.ss = `${txt('position_product')}<select name="attr_scene_type"><option value="1">장면표</option><option value="2">옥상</option></select><button type="roll" name="roll_phraseDamage" value="x"></button>${roll('&{template:StratoContent}{{name=@{character_name}}}{{subject=장면표}}{{scene_type=[[@{scene_type}]]}}')}${roll('&{template:StratoDice} {{spec=종이}}{{target=[[@{D8_value}]]}}')}${roll('&{template:StratoSkillDice} {{subject=일반 공격}}{{AssignedSkill=@{attack01_spec}}}{{damage=[대미지 주사위 결과](~defaultDamage)}}')}${txt('phrase01_name')}${roll('&{template:StratoPhrase} {{name=@{character_name}}} {{Phrase=@{phrase01_name}}}')}${[1, 3].map(n => roll(`&{template:StratoBustPhrase} {{position=[[${n}]]}} {{Phrase=@{phrase01_name}}}`).replace('<button', `<button title="${n === 1 ? '보컬' : '기타'}"`)).join('')}`;
S.dx = `<input type="checkbox" name="attr_chk_syndrome_type">${dxb('{{title=@{i_body}}} {{dxroll=1}}')}${dxb('{{title=@{i_blanche}}} {{dxroll=2}}')}<fieldset class="repeating_skill01">${dxb('{{title=@{i_driving}:@{rowid-spec01_repeat_txt}}}')}${txt('spec01_repeat_txt')}</fieldset><fieldset class="repeating_effect">${txt('effect_repeeat_tit')}${roll('&{template:Dx3Dice} @{template_name}{{title=@{effect_repeeat_tit}}}')}</fieldset><fieldset class="repeating_combo">${txt('combo_tit')}${[1, 2, 3].map(n => txt(`combo_tier${n}_name`) + dxb(`{{title=@{rowid-combo_tier${n}_name} @{rowid-combo_tit}}} {{dxroll=t${n}}}`)).join('')}</fieldset><div class="repcontainer"><div class="repitem" data-reprowid="-C1">${[1, 2, 3].map(n => dxb(`{{dxroll=t${n}}}`)).join('')}</div></div>`;
const ATTR = { kd: { ab1_name: '종이 화살', ab2_name: '【종이 비행기】', cy1_name: '철 손톱', mod: '' }, bm: { 'repeating_abilities_-R1_name': '징검다리', 'repeating_abilities_-R2_name': '징 소리', 'repeating_items_-I1_name': '징' }, sg: { Ninpo_01_Name: '01. 물구나무', Ougi1_name: '숨은 뜰' },
  coc: { showskills: '2', otherskill1_name: '종이접기', hth_weapon1_name: '긴 자', 'repeating_weapons_-W1_weaponname': '딱총', 'repeating_weapons_-W1_weaponskill': '40' }, ins: { Ninpo_02_Name: '@{base}', Ninpo_03_Name: '창문 닫기' }, mag: { Magic_02_Name: '물 끓이기', 'repeating_acitems_-M1_Magic_Name': '구름 접기' },
  dnd: { npc: '0', 'repeating_attack_-A1_atkname': '나무 숟가락', 'repeating_spell-cantrip_-S1_spellname': '작은 불빛' }, mob: { npc: '1', 'repeating_npcaction_-N1_name': '꼬리 흔들기' },
  nc: { skill1_name: '바느질', parthead1_name: '종이 모자', 'repeating_partleg_-L1_partleg_name': '바퀴', 'repeating_partleg_-L1_partleg_cost': '1' }, ss: { position: '3', phrase01_name: '비 오는 창가' },
  dx: { 'repeating_skill01_-D1_spec01_repeat_txt': '외발자전거', 'repeating_effect_-E1_effect_repeeat_tit': '찬물 끼얹기', 'repeating_combo_-C1_combo_tit': '종이비행기 날리기', 'repeating_combo_-C1_combo_tier1_name': '99↓', 'repeating_combo_-C1_combo_tier2_name': '100↑' } };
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
    window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll(Object.keys(S).map(id => ({ id, get: k => (k === 'name' ? id + ' 씨' : ''), on() {}, view: { showDialog: () => { window.__opened = id; if (S[id]) window.sheetOpen(id); } }, attribs: coll(Object.entries(ATTR[id]).map(([k, v]) => attr(k, v))) }))), rollabletables: coll([]), decks: coll([]), pages: coll([]), players: coll([]) };
    window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) };
    window.sheetOpen = id => {
      document.querySelectorAll('.ui-dialog').forEach(d => d.remove()); if (!id) return;
      document.body.insertAdjacentHTML('beforeend', `<div class="ui-dialog" style="position:fixed;left:10px;top:10px;width:600px;height:600px"><div class="ui-dialog-titlebar"><span class="ui-dialog-title">${id}</span></div><div class="ui-dialog-content characterdialog" data-characterid="${id}"><iframe style="width:590px;height:560px"></iframe></div></div>`);
      const d = document.querySelector('.characterdialog iframe').contentDocument; d.open(); d.write(`<!doctype html><body><div class="charsheet">${S[id]}</div>`); d.close();
      window.__click = []; d.addEventListener('click', e => { const x = e.target.closest('button[name]'); if (x) window.__click.push(x.name + (x.value ? ' ' + x.value : '')); });
    };
  }, [S, ATTR]);
  await p.addScriptTag({ content: us }); await p.waitForTimeout(400);
  const TA = '#textchat-input textarea', speak = v => p.evaluate(v => { const e = document.querySelector('#speakingas'); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); }, v);
  const type = async t => { await p.fill(TA, ''); await p.focus(TA); await p.keyboard.type(t); await p.waitForTimeout(30); return list(); };
  const list = () => p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.slice(0, -1).map(e => e.textContent.replace('🎲 ', '')));
  const sent = () => p.evaluate(() => window.__sent.splice(0)), key = async k => { await p.keyboard.press(k); await p.waitForTimeout(60); }, val = () => p.$eval(TA, e => e.value);
  // 시트를 열어 마우스를 올리면 그 방의 단추를 기억 → 닫아도 뜬다
  const learn = async id => { await p.evaluate(id => { window.campaign_id = 'room-' + id; window.sheetOpen(id); }, id); await p.waitForTimeout(200); await p.hover('.characterdialog iframe', { position: { x: 90, y: 90 } }); await p.hover('.characterdialog iframe', { position: { x: 30, y: 20 } }); await p.waitForTimeout(60); await p.evaluate(() => window.sheetOpen('')); await speak('character|' + id); };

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
  const wait = (f, a) => p.waitForFunction(f, a, { timeout: 6000 }).then(() => true, () => false), clicked = () => p.evaluate(() => window.__click.splice(0));
  // ── Roll20 공개 시트 ──
  const only = async t => (await type(t)).slice(0, 4);
  await learn('coc'); ok('크툴루: 기능 이름 + 이름 뒤에 1 = 보너스 · 페널티', [await only('관찰'), await only('관찰력'), await only('관찰력1')], [['관찰력기능 판정'], ['관찰력기능 판정', '관찰력1보너스 · 페널티 주사위'], ['관찰력1보너스 · 페널티 주사위']]);
  await key('Tab'); await type('관찰력'); await key('Tab'); ok('굴림식을 채팅에 (주사위 셋 · 하나)', await sent(), ['coc', 'coc-1'].map(t => `&{template:${t}} {{name=@{coc|spothidden_txt}}} {{success=[[@{coc|spot_hidden}]]}}`));
  ok('다른 이름 (운) · 적어 둔 기능 · 무기', [await only('운'), await only('종이접'), await only('긴')], [['행운행운 판정', '행운1보너스 · 페널티 주사위'], ['종이접기기능 판정'], ['긴 자무기 공격']]);
  await key('Tab'); await type('딱총'); await key('Tab'); ok('동작 단추는 %{} · 반복 줄은 줄 번호를 넣은 굴림식 (안 적은 칸은 처음 값)', await sent(), ['%{coc|hth_weapon1_na}', '&{template:coc-attack-1} {{name=@{coc|repeating_weapons_-W1_weaponname}}} {{success=[[@{coc|repeating_weapons_-W1_weaponskill}]]}} {{malf=99}} {{damage=[[1d6@{coc|db}]]}}']);
  ok('다른 시대의 칸은 안 뜸', await type('감정'), []);
  await p.evaluate(() => { window.Campaign.characters.get('coc').attribs.models.find(a => a.get('name') === 'showskills').save({ current: '3' }); window.sheetOpen('coc'); const d = document.querySelector('.characterdialog iframe').contentDocument; d.querySelector('[name="attr_showskills"]').value = '3'; });
  ok('현대로 바꾸면 현대 칸이', [await only('감정'), await type('관찰력')], [['감정기능 판정', '감정1보너스 · 페널티 주사위'], []]); await p.evaluate(() => window.sheetOpen(''));

  await learn('ins'); ok('인세인: 특기 · 표 · 판정 · 새 판의 아이템만', [await type('소각'), await type('감정표'), await type('공포'), await type('진통')], [['소각특기 판정'], ['감정표표'], ['공포판정시트에서 고른 특기로'], ['진통제아이템 사용 · 1개 줄어듦']]);
  await type('소각'); await key('Tab'); await type('감정표'); await key('Tab'); ok('특기는 이름으로 · 표는 굴림식으로', await sent(), ['%{ins|spec_A2}', '@{ins|template_desc}{{randTable=[[10]]}}{{roll2d6=[[2d6]]}}']);
  ok('안 적은 어빌리티는 시트가 보여 주는 이름', [await type('기본'), await type('전장')], [['기본공격어빌리티 사용'], ['전장이동어빌리티 사용']]);
  await p.evaluate(() => { window.__opened = ''; window.__click = []; }); await type('창문'); await key('Tab'); ok('이름이 같은 동작 단추는 시트를 열어 그 줄의 것을', [await wait(() => window.__click.length), await sent(), (await clicked()).map(v => v.match(/Ninpo_\d+/)[0])], [true, [], ['Ninpo_03']]);
  await type('기본'); await key('Tab'); ok('열려 있으면 바로', (await clicked()).map(v => v.match(/Ninpo_\d+/)[0]), ['Ninpo_01']); await p.evaluate(() => window.sheetOpen(''));

  await learn('mag'); ok('마기카로기아: 특기 · 표 · 마법 (2D6 · 3D6)', [await type('황금'), await type('펌블'), await type('물 끓'), await type('긴급')], [['황금특기 판정'], ['펌블 표표'], ['물 끓이기마법 사용', '물 끓이기마법 사용 · 3D6 판정'], ['긴급 소환마법 사용', '긴급 소환마법 사용 · 3D6 판정']]);
  await type('펌블'); await key('Tab'); ok('이름이 같은 표 단추', await sent(), ['&{template:fumble-table} {{roll1=[[1D6]]}}']);
  await p.evaluate(() => { window.sheetOpen('mag'); window.__click = []; }); await p.waitForTimeout(80); await type('구름'); await key('ArrowDown'); await key('Tab'); await type('물 끓'); await key('Tab'); ok('반복 줄 · 고정 줄에서 몇째 단추인지', (await clicked()).map(v => [v.match(/Magic_\w+/)[0], /\{\{roll=/.test(v)]), [['Magic_Name', false], ['Magic_02_Name', true]]); await p.evaluate(() => window.sheetOpen(''));

  await learn('dnd'); ok('던전앤드래곤: 기술 · 내성 · 우선권 · 무기 · 소마법', [await type('곡예'), await type('근력'), await type('이니'), await type('나무'), await type('작은')], [['곡예기술 판정'], ['근력능력 판정', '근력 내성내성 굴림'], ['우선권행동 순서'], ['나무 숟가락공격', '나무 숟가락피해', '나무 숟가락치명타 피해'], ['작은 불빛소마법']]);
  await type('곡예'); await key('Tab'); await type('나무'); await key('Tab'); ok('PC 단추 · 반복 줄', await sent(), ['%{dnd|acrobatics}', '%{dnd|repeating_attack_-A1_attack}']);
  await p.evaluate(() => { window.campaign_id = 'room-dnd'; }); await speak('character|mob'); await type('곡예'); await key('Tab'); await type('꼬리'); await key('Tab'); ok('같은 방의 NPC 는 NPC 단추로', await sent(), ['%{mob|npc_acrobatics}', '%{mob|repeating_npcaction_-N1_npc_action}']);

  // 닫힌 채로 못 부르는 방: 시트를 열어 대신 누르고, 그다음부터는 채팅에 안 보냄
  await learn('nc'); ok('네크로니카: 판정 · 스킬 · 파츠', [await type('행동'), await type('바느'), await type('종이'), await type('바퀴')], [['행동판정시트에 적은 주사위 수로'], ['바느질스킬'], ['종이 모자머리 파츠'], ['바퀴다리 파츠']]);
  await key('Tab'); await type('행동판정+2'); await key('Tab'); await type('공격판정'); await key('Tab'); ok('이름 없는 굴림 단추 · 수정치는 굴림식 안에 · 시트에 빠진 괄호(셋째 주사위)', await sent(), ['&{template:NcAttack}{{subject=@{nc|repeating_partleg_-L1_partleg_name}}}{{cost=@{nc|repeating_partleg_-L1_partleg_cost}}}', '&{template:NcAct} {{subject=행동판정}}{{dicecount=[[@{nc|dicecount}]]}} {{roll1=[[(1d10+(2))]]}} {{roll3=[[1d10+(2)]]}}', '&{template:NcAttacker} {{subject=공격판정}}{{roll=[[@{nc|dicecount_attack}d10+@{nc|dicemod_attack}]]}}']);
  ok('수정치 자리가 없는 스킬은 +1 을 안 읽음', await type('바느질+1'), []);

  await learn('ss'); ok('스트라토 샤우트: 특기 · 고르는 표 · 프레이즈 (버스트는 자기 포지션만)', [await type('종이'), await type('장면'), await type('비 오'), await type('일반')], [['종이특기 판정'], ['장면표표', '장면표 (옥상)표'], ['비 오는 창가프레이즈', '비 오는 창가프레이즈 버스트 · 기타'], ['일반 공격라이브 판정']]);
  await key('Tab'); await type('장면표 (옥'); await key('Tab'); ok('결과에서 이어 누르는 단추에도 캐릭터를', await sent(), ['&{template:StratoSkillDice} {{subject=일반 공격}}{{AssignedSkill=@{ss|attack01_spec}}}{{damage=[대미지 주사위 결과](~ss|defaultDamage)}}', '&{template:StratoContent}{{name=@{ss|character_name}}}{{subject=장면표}}{{scene_type=[[2]]}}']);

  await learn('dx'); ok('더블크로스: 능력치 · 기능 · 앞말이 붙는 기능 · 이펙트', [await type('육체'), await type('운전'), await type('외발'), await type('찬물')], [['육체능력치 판정'], ['운전:외발자전거기능 판정'], ['운전:외발자전거기능 판정'], ['찬물 끼얹기이펙트']]);
  await key('Tab'); await type('외발'); await key('Tab'); ok('이펙트는 채팅에 · 줄마다 하나인 판정은 %{}', await sent(), ['&{template:Dx3Dice} @{dx|template_name}{{title=@{dx|repeating_effect_-E1_effect_repeeat_tit}}}', '%{dx|repeating_skill01_-D1_diceroll}']);
  await p.evaluate(() => { window.__opened = ''; window.__click = []; }); await type('백병'); await key('Tab'); ok('판정은 시트를 열어 그 단추를', [await wait(() => window.__click.length), await sent(), (await clicked()).map(v => v.match(/dxroll=\w+/)[0])], [true, [], ['dxroll=2']]);
  ok('콤보는 적은 단계만', await type('종이비'), ['종이비행기 날리기콤보 · 99↓', '종이비행기 날리기콤보 · 100↑']); await key('ArrowDown'); await key('Tab'); ok('그 단계의 단추를', (await clicked()).map(v => v.match(/dxroll=\w+/)[0]), ['dxroll=t2']); await p.evaluate(() => window.sheetOpen(''));

  await learn('sg'); await p.evaluate(() => { window.__noAbility = true; window.__click = []; }); await type('물구'); await key('Tab'); ok('못 부르면 시트를 열어서 누름', [await wait(() => window.__opened === 'sg' && window.__click.length), (await sent()).length, await clicked(), await p.$eval('#aio-toasts', e => /시트를 열어서 굴려요/.test(e.textContent))], [true, 1, ['act_np01'], true]);
  await p.evaluate(() => { window.sheetOpen(''); window.__opened = ''; window.__click = []; }); await type('물구'); await key('Tab'); ok('다음부터는 채팅에 안 보내고 바로 시트를', [await wait(() => window.__opened === 'sg' && window.__click.length), await sent()], [true, []]);
  console.log('errors:', errs); await b.close();
})();
