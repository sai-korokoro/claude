// 블러드문 sheet worker — 자동 계산 (굴림은 아래 "굴림" 구역)
'use strict';

// ── 특기 리스트: 분야 id 와 2~12 특기. 속성은 sk_<분야><눈> (예: sk_head7 = 《뇌》)
const FIELDS = ['soc', 'head', 'arm', 'body', 'leg', 'env'];
const FIELD_NAMES = { soc: '사회', head: '머리', arm: '팔', body: '동체', leg: '다리', env: '환경' };
const SKILLS = {
  soc: ['두려워하기', '위협하기', '생각하지 않기', '자신감', '침묵하기', '전하기', '속이기', '지위', '웃기', '말하기', '화내기'],
  head: ['듣기', '감각기', '보기', '반응', '생각하기', '뇌', '직감', '예감', '외치기', '입', '물기'],
  arm: ['조이기', '때리기', '베기', '주팔', '쏘기', '조작', '찌르기', '반대팔', '휘두르기', '잡기', '던지기'],
  body: ['막기', '호흡기', '멈추기', '받기', '재기', '심장', '비껴내기', '피하기', '견디기', '소화기', '떨어지기'],
  leg: ['달리기', '다가가기', '차기', '주다리', '뛰어오르기', '설치하기', '밟기', '반대다리', '기어가기', '숙이기', '걷기'],
  env: ['쉬기', '일상', '숨기', '기다리기', '나타나기', '인맥', '포획하기', '열기', '도망치기', '퇴로', '쉬지 않기'],
};
const GAPS = ['a', 'b', 'c', 'd', 'e'];          // gap_a = 사회|머리 사이 … gap_e = 다리|환경 사이
const PANIC = ['soc2', 'arm2', 'leg2', 'soc12', 'arm12', 'leg12'];   // 공황: ▲특기 사용불능
// 부위 대미지 → 그 부위 특기 칸 (십자 모양으로 사용불능)
const PARTS = {
  brain: 'head7', armm: 'arm5', legm: 'leg5', digest: 'body11', sense: 'head3', mouth: 'head11',
  breath: 'body3', lego: 'leg9', armo: 'arm9', heart: 'body7',
  conf: 'soc5', status: 'soc9', daily: 'env3', contact: 'env7', retreat: 'env11',
};
const SKILL_IDS = FIELDS.flatMap(f => SKILLS[f].map((_, r) => `${f}${r + 2}`));
const pos = id => [FIELDS.indexOf(id.match(/^[a-z]+/)[0]), +id.match(/\d+$/)[0]];   // [열, 눈]
const idAt = (c, row) => (c >= 0 && c < 6 && row >= 2 && row <= 12 ? `${FIELDS[c]}${row}` : null);
const skillName = id => { const [c, row] = pos(id); return SKILLS[FIELDS[c]][row - 2]; };
// 채팅 카드 특기 표기 《분야n/특기》 (예: 《머리7/뇌》)
const skTag = id => { const [c, row] = pos(id); return `《${FIELD_NAMES[FIELDS[c]]}${row}/${SKILLS[FIELDS[c]][row - 2]}》`; };
const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(v, 10); return Number.isNaN(n) ? null : n; };
// 계산 결과는 값이 바뀐 칸만 쓴다 — 시트를 열 때마다 같은 값을 다시 저장하지 않게
function setChanged(out) {
  const keys = Object.keys(out);
  getAttrs(keys, cur => {
    const diff = {};
    keys.forEach(k => { if (String(cur[k]) !== String(out[k])) diff[k] = out[k]; });
    if (Object.keys(diff).length) setAttrs(diff, { silent: true });
  });
}

// 두 칸 사이 칸 수: 세로 1칸 1, 가로 1열 2(칠한 갭은 1)
function distance(a, b, gaps) {
  const [c1, r1] = pos(a), [c2, r2] = pos(b);
  let d = Math.abs(r1 - r2);
  for (let c = Math.min(c1, c2); c < Math.max(c1, c2); c++) d += gaps[c] ? 1 : 2;
  return d;
}

// 목표치 · 사용불능 · 부위 대미지 합계
// 목표치 = 5 + 가장 가까운 습득 특기까지 칸 수. 사용불능이거나 대용할 특기가 없으면 스페셜(12)만 성공 → 12, 12 초과도 12
function calcSkills() {
  const keys = [...SKILL_IDS.map(id => `sk_${id}`), ...GAPS.map(g => `gap_${g}`), ...Object.keys(PARTS).map(p => `dmg_${p}`), 'cond_panic'];
  getAttrs(keys, v => {
    const gaps = GAPS.map(g => on1(v[`gap_${g}`]));
    const dead = new Set(on1(v.cond_panic) ? PANIC : []);
    let hurt = 0;
    Object.entries(PARTS).forEach(([p, id]) => {
      if (!on1(v[`dmg_${p}`])) return;
      hurt++;
      const [c, row] = pos(id);
      [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dc, dr]) => { const x = idAt(c + dc, row + dr); if (x) dead.add(x); });
    });
    const src = SKILL_IDS.filter(id => on1(v[`sk_${id}`]) && !dead.has(id));
    const out = { dmg_total: hurt };
    SKILL_IDS.forEach(id => {
      const off = dead.has(id);
      out[`sk_${id}_off`] = off ? 1 : 0;
      out[`sk_${id}_tn`] = off || !src.length ? 12 : Math.min(12, 5 + Math.min(...src.map(s => distance(s, id, gaps))));
    });
    setChanged(out);
  });
}
on([...SKILL_IDS.map(id => `change:sk_${id}`), ...GAPS.map(g => `change:gap_${g}`), ...Object.keys(PARTS).map(p => `change:dmg_${p}`), 'change:cond_panic', 'sheet:opened'].join(' '), calcSkills);

// 반복 섹션의 한 칸 값을 모두 모은다: cb({행 id: {칸: 값}})
function readSection(section, fields, cb) {
  getSectionIDs(section, ids => {
    const names = ids.flatMap(id => fields.map(f => `repeating_${section}_${id}_${f}`));
    getAttrs(names, v => cb(Object.fromEntries(ids.map(id => [id, Object.fromEntries(fields.map(f => [f, v[`repeating_${section}_${id}_${f}`]]))]))));
  });
}

// 내구력 = 기본치(입력) + 강도 합계 (헌터: 행복·배덕, 몬스터: 지배력). 행복이 파괴되거나 줄을 지우면 그만큼 내려간다
function calcDurability() {
  getAttrs(['sheet_type', 'dur_base'], v => readSection('happiness', ['power'], hap => readSection('dominance', ['power'], dom => {
    const sum = rows => Object.values(rows).reduce((a, r) => a + (num(r.power) || 0), 0);
    const h = sum(hap), d = sum(dom), n = v.sheet_type === 'monster' ? d : h, base = num(v.dur_base);
    setChanged({ power_total: h, dominance_total: d, dur_sum: n, durability: base === null ? '—' : base + n });
  })));
}
on('change:sheet_type change:dur_base change:repeating_happiness:power remove:repeating_happiness change:repeating_dominance:power remove:repeating_dominance sheet:opened', calcDurability);

// 상주 타입 어빌리티의 코스트 합계
function calcPassiveCost() {
  readSection('abilities', ['type', 'cost'], rows => {
    setChanged({ passive_cost: Object.values(rows).filter(r => r.type === '상주').reduce((a, r) => a + (num(r.cost) || 0), 0) });
  });
}
on('change:repeating_abilities:type change:repeating_abilities:cost remove:repeating_abilities sheet:opened', calcPassiveCost);

// 팔로워 (룰북 3.02): 판정치 [10 − 레벨](최저 5), 내구력 [2 + 레벨]
const followerTn = lv => (lv === null ? '—' : Math.max(5, 10 - lv));
const followerHp = lv => (lv === null ? '—' : 2 + lv);
function calcFollowers() {
  readSection('followers', ['lv'], rows => {
    const out = {};
    Object.entries(rows).forEach(([id, r]) => { const lv = num(r.lv); out[`repeating_followers_${id}_tn`] = followerTn(lv); out[`repeating_followers_${id}_hp`] = followerHp(lv); });
    setChanged(out);
  });
}
on('change:repeating_followers:lv sheet:opened', calcFollowers);

// 몬스터 행동 횟수: 1·2사이클 [헌터 수 − 2]회, 3사이클 [헌터 수 − 1]회
on('change:hunters sheet:opened', () => getAttrs(['hunters'], v => {
  const p = num(v.hunters), f = k => (p === null ? '—' : Math.max(0, p - k));
  setChanged({ acts1: f(2), acts2: f(2), acts3: f(1) });
}));

// 여유 · 혈량 ▲▼
[['reserve', 'reserveup', 1], ['reserve', 'reservedn', -1], ['blood', 'bloodup', 1], ['blood', 'blooddn', -1]].forEach(([attr, btn, d]) => {
  on(`clicked:${btn}`, () => getAttrs([attr], v => setAttrs({ [attr]: Math.max(0, (num(v[attr]) || 0) + d) })));
});

// 어빌리티: 광기 그룹(헌터 전용) 줄 추가
[['addmild', '경증광기'], ['addsevere', '중증광기']].forEach(([btn, name]) => {
  on(`clicked:${btn}`, () => {
    const p = `repeating_abilities_${generateRowID()}_`;
    setAttrs({ [`${p}name`]: name, [`${p}type`]: '상주', [`${p}cost`]: '×', [`${p}skill`]: '없음' });
  });
});

// 빈 목록에 빈 줄을 펼쳐 둔다(값은 비움 — 숨은 row 칸으로 줄만 만든다): 새 캐릭터는 아이템 3칸,
// 버전 3부터 어빌리티 · 행복 · 관계도 비어 있으면 1칸 (예전 시트도 처음 열 때 한 번)
// 버전 2: 아이템 분류가 [아이템 · 레어아이템] 고르기가 됨 — 예전에 적은 다른 분류는 효과 앞에 [분류] 로 옮겨 둔다
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  const ver = num(v.sheet_version) || 0;
  if (ver >= 3) return;
  const out = { sheet_version: 3 }, want = Object.assign(ver ? {} : { items: 3 }, { abilities: 1, happiness: 1, relations: 1 });
  const fill = secs => (secs.length ? getSectionIDs(secs[0], ids => {
    if (!ids.length) for (let i = 0; i < want[secs[0]]; i++) out[`repeating_${secs[0]}_${generateRowID()}_row`] = 1;
    fill(secs.slice(1));
  }) : setAttrs(out, { silent: true }));
  if (ver !== 1) return fill(Object.keys(want));
  readSection('items', ['kind', 'effect'], rows => {
    Object.entries(rows).forEach(([id, r]) => {
      const k = (r.kind || '').trim(), p = `repeating_items_${id}_`;
      if (!k || k === '아이템' || k === '레어아이템') return;
      out[`${p}kind`] = /레어/.test(k) ? '레어아이템' : '아이템';
      if (!/레어/.test(k)) out[`${p}effect`] = `[${k}] ${r.effect || ''}`.trim();
    });
    fill(Object.keys(want));
  });
}));

// 아이템은 최대 6칸 — 6칸이 차면 +Add 를 숨긴다 (Roll20 은 빈 줄을 저장하지 않으므로 값을 적은 줄로 셈 · 예전에 더 적어 둔 줄은 그대로)
on('change:repeating_items remove:repeating_items sheet:opened', () => getSectionIDs('items', ids => setChanged({ items_full: ids.length >= 6 ? 1 : 0 })));

// 몬스터 종족 → 행동력 줄 단추 갈래(모노비스트 학살 · 뱀파이어/흡혈귀/마녀 접촉, 모르면 둘 다), 마녀면 방어력 줄에 사바트 칸
on('change:race change:sheet_type sheet:opened', () => getAttrs(['race', 'sheet_type'], v => {
  const r = v.race || '';
  setChanged({ mkind: /모노|비스트/.test(r) ? 'mono' : /뱀파|흡혈|마녀/.test(r) ? 'vamp' : '', witch: v.sheet_type === 'monster' && /마녀/.test(r) ? 1 : 0 });
}));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸(res · total · skill · target · field · dice)은 매크로 앞쪽 10칸 안에 둔다.
const PART_TABLE = { 2: '뇌', 3: '주팔', 4: '주다리', 5: '소화기', 6: '감각기', 7: '공격한 자가 임의로 지정', 8: '입', 9: '호흡기', 10: '반대다리', 11: '반대팔', 12: '심장' };
const INIT_TABLE = ['《자신감/사회5》', '《지위/사회9》', '《일상/환경3》', '《인맥/환경7》', '《퇴로/환경11》', '《심장/동체7》'];
const NAME_TO_ID = Object.fromEntries(SKILL_IDS.map(id => [skillName(id), id]));

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다(줄바꿈은 공백)
// 줄바꿈은 Roll20 의 %NEWLINE% 로 (날 줄바꿈은 채팅 명령을 끊는다)
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const ask = s => clean(s).replace(/[|,]/g, ' ');     // Roll20 입력창 문구
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));

// 행동판정: 2D6 + (공격력) + 수정치 ≥ 목표치 → 성공 · 실패만. 펌블 · 스페셜은 자동으로 정하지 않는다
//   (펌블치가 오르는 등 룰이 바뀌므로) — 카드에서 주사위 1 은 빨강, 6 은 초록으로 보인다
//   skill: 특기 id (목표치 · 사용불능은 sheet worker 가 계산해 둔 값), pick: 자유 · 전부일 때 고를 특기 목록
//   follower: 팔로워 판정치(특기 없이 판정)
//   사바트(마녀 몬스터 시트에서 체크): 주사위와 상관없이 ok 3 · '사바트' — 카드 전체가 검정+빨강
function actionCheck({ title, sub, skill, pick, follower, atk, effect, flavor }) {
  const need = ['sk_' + (skill || 'soc2') + '_tn', 'sk_' + (skill || 'soc2') + '_off', 'sabbat', 'witch', ...(pick ? SKILL_IDS.map(id => `sk_${id}_tn`) : [])];
  getAttrs(need, v => {
    const isF = follower !== undefined;
    const tnOf = id => num(v[`sk_${id}_tn`]) || 12;
    const opts = pick ? [...SKILL_IDS].sort((a, b) => tnOf(a) - tnOf(b)) : null;
    let s = '&{template:bloodmoon} {{res=[[0]]}} {{ok=[[0]]}} {{total=[[0]]}}' + (isF ? '' : ' {{skill=[[0]]}}') + ' {{target=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}}';
    if (opts) s += ` {{pick=[[?{판정 특기|${opts.map((id, i) => `${skillName(id)} (${tnOf(id)}),${i}`).join('|')}}]]}}`;
    const lead = isF ? `판정치 ${follower}` : opts ? '' : `《${skillName(skill)}》 목표치 ${tnOf(skill)}${on1(v[`sk_${skill}_off`]) ? ' (사용불능 · 스페셜만 성공)' : ''}`;
    s += ` {{mod=[[?{${ask(lead ? `${lead} — 수정치` : '수정치')}|0}]]}}`;
    if (atk) s += ` {{atk=[[${atk}]]}}`;
    s += field('title', title) + field('sub', sub) + field('effect', effect) + field('flavor', flavor);
    post(s, R => {
      const id = opts ? (opts[R.pick.result] || opts[0]) : skill;
      const t = isF ? follower : tnOf(id), tot = R.d1.result + R.d2.result + (atk || 0) + R.mod.result;
      const ok = tot >= t, sab = on1(v.sabbat) && on1(v.witch);
      return Object.assign({ res: sab ? '사바트' : ok ? '성공' : '실패', ok: sab ? 3 : ok ? 1 : 2, total: tot, target: t }, isF ? {} : { skill: skTag(id) });
    });
  });
}

// 판정 단추(메인 페이즈 · 결전 페이즈 탭): 누르면 켜지고(check_mode), 다음에 누른 특기로 그 판정 — 특성치가 수정치로 붙는다. 한 번 굴리면 꺼진다
const CHECKS = {
  hunt: ['수렵', 'attack'], skirm: ['전초전', 'strike'], icpt: ['영격', 'defense'], hinder: ['방해', 'defense'],
  social: ['교류', 'action'], rest: ['휴식', 'action'], procure: ['조달', 'action'],
  destroy: ['파괴', 'attack'], raid: ['습격', 'strike'], recup: ['휴양', 'action'], slaughter: ['학살', 'action'], contact: ['접촉', 'action'],
  retreat: ['후퇴', 'defense'], persuade: ['설득', 'action'],   // 결전 페이즈 탭
};
const STAT_NAMES = { attack: '공격력', strike: '타격력', defense: '방어력', action: '행동력' };
Object.entries(CHECKS).forEach(([k, [name, stat]]) => on(`clicked:chk_${k}`, () => getAttrs(['check_mode', stat], v => {
  const off = v.check_mode === k;
  setAttrs({ check_mode: off ? '' : k, check_label: off ? '' : `${name}판정 · ${STAT_NAMES[stat]} +${num(v[stat]) || 0}` });
})));
on('clicked:chk_cancel', () => setAttrs({ check_mode: '', check_label: '' }));

// 특기 칸 이름 → 주사위 굴림 (판정 단추가 켜져 있으면 그 판정)
on(SKILL_IDS.map(id => `clicked:r${id}`).join(' '), e => {
  const id = (e.triggerName || '').replace(/^clicked:r/, '');
  if (!SKILL_IDS.includes(id)) return;
  getAttrs(['check_mode', ...Object.keys(STAT_NAMES)], v => {
    const ck = CHECKS[v.check_mode];
    if (!ck) return actionCheck({ title: '주사위 굴림', skill: id });
    const n = num(v[ck[1]]) || 0;
    setAttrs({ check_mode: '', check_label: '' });
    actionCheck({ title: `${ck[0]}판정`, sub: `${STAT_NAMES[ck[1]]} +${n}`, skill: id, atk: n });
  });
});

// 반복 섹션 버튼 → 그 행 접두어 (repeating_<section>_<id>_)
const rowOf = (e, sec) => { const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i')); return m ? `repeating_${sec}_${m[1]}_` : null; };
const pickRow = (row, v, keys) => Object.fromEntries(keys.map(k => [k, v[row + k] || '']));
// 목록 줄 채팅 출력(굴림 없음)
const info = (title, sub, rows, effect, flavor) => post('&{template:bloodmoon}' + field('title', title) + field('sub', sub)
  + rows.filter(([, val]) => val !== '').slice(0, 4).map(([k, val], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, val)).join('') + field('effect', effect) + field('flavor', flavor));

// 어빌리티: 지정특기로 행동판정(공격 타입은 【공격력】, 지원 타입은 【행동력】 자동 가산 — 공격판정 · 지원판정). 상주 · 지정특기 없음은 효과만 출력
on('clicked:repeating_abilities:use', e => {
  const row = rowOf(e, 'abilities'); if (!row) return;
  const keys = ['name', 'group', 'type', 'lv', 'cost', 'skill', 'effect', 'flavor'];
  getAttrs([...keys.map(k => row + k), 'attack', 'action'], v => {
    const a = pickRow(row, v, keys), sub = [a.type, a.lv && `Lv ${a.lv}`, a.group, a.cost && `코스트 ${a.cost}`].filter(Boolean).join(' / ');
    const title = a.name || '어빌리티', skill = a.skill.replace(/[《》\s]/g, '');
    if (a.type === '상주' || !skill || skill === '없음') return info(title, sub, [['지정특기', a.skill || '-']], a.effect, a.flavor);
    actionCheck({ title, sub, skill: NAME_TO_ID[skill], pick: !NAME_TO_ID[skill], atk: num(v[{ 공격: 'attack', 지원: 'action' }[a.type]]) || 0, effect: a.effect, flavor: a.flavor });
  });
});

// 팔로워 판정 · 팔로워 어빌리티 1~3 (판정치 = 10 − 레벨, 최저 5)
on('clicked:repeating_followers:roll clicked:repeating_followers:ab1 clicked:repeating_followers:ab2 clicked:repeating_followers:ab3', e => {
  const row = rowOf(e, 'followers'); if (!row) return;
  const k = ((e.triggerName || '').match(/_(ab[123])$/) || [])[1];
  const keys = ['name', 'lv', 'special', ...(k ? ['name', 'type', 'cost', 'skill', 'effect'].map(f => `${k}_${f}`) : [])];
  getAttrs(keys.map(x => row + x), v => {
    const a = pickRow(row, v, keys), who = a.name || '팔로워', lv = num(a.lv), tn = lv === null ? null : Math.max(5, 10 - lv);
    if (!k) return tn === null ? info(`팔로워 · ${who}`, '', [['LV', '미입력']], a.special) : actionCheck({ title: `팔로워 · ${who}`, follower: tn, effect: a.special });
    const ab = a[`${k}_name`] || '어빌리티', ty = a[`${k}_type`], sk = a[`${k}_skill`];
    const sub = [ty, a[`${k}_cost`] && `코스트 ${a[`${k}_cost`]}`].filter(Boolean).join(' / ');
    if (ty === '상주' || sk === '없음' || tn === null) return info(`${who} · ${ab}`, sub, [['지정특기', sk || '-'], ['LV', lv === null ? '미입력' : lv]], a[`${k}_effect`]);
    actionCheck({ title: `${who} · ${ab}`, sub, follower: tn, effect: a[`${k}_effect`] });
  });
});

// 목록 줄 채팅 출력: 아이템 · 행복&배덕 · 관계 · 지배력 (설명은 플레이버로)
on('clicked:repeating_items:say', e => { const row = rowOf(e, 'items'); if (row) getAttrs(['name', 'kind', 'count', 'effect', 'flavor'].map(k => row + k), v => {
  const a = pickRow(row, v, ['name', 'kind', 'count', 'effect', 'flavor']), rare = /레어/.test(a.kind);       // 개요(flavor)는 어빌리티처럼 흐린 글로
  post('&{template:bloodmoon}' + field('title', a.name || '아이템') + field(rare ? 'sub' : 'item', rare ? '레어아이템' : '아이템') + field('count', a.count) + field('effect', a.effect) + field('flavor', a.flavor));
}); });
on('clicked:repeating_happiness:say', e => { const row = rowOf(e, 'happiness'); if (row) getAttrs(['kind', 'name', 'link', 'power', 'flavor'].map(k => row + k), v => { const a = pickRow(row, v, ['kind', 'name', 'link', 'power', 'flavor']); info(`【${a.kind || '행복'}】 ${a.name}`, '', [['링크', a.link && `《${a.link}》`], ['강도', a.power]], '', a.flavor); }); });
on('clicked:repeating_dominance:say', e => { const row = rowOf(e, 'dominance'); if (row) getAttrs(['name', 'link', 'power', 'flavor'].map(k => row + k), v => { const a = pickRow(row, v, ['name', 'link', 'power', 'flavor']); info(`【지배력】 ${a.name}`, '', [['링크', a.link && `《${a.link}》`], ['강도', a.power]], '', a.flavor); }); });
on('clicked:repeating_relations:say', e => { const row = rowOf(e, 'relations'); if (row) getAttrs(['name', 'attr', 'depth', 'flavor'].map(k => row + k), v => { const a = pickRow(row, v, ['name', 'attr', 'depth', 'flavor']); info(`관계 · ${a.name}`, '', [['속성', a.attr], ['심도', a.depth]], '', a.flavor); }); });

// 표 굴림: 랜덤 특기(전체면 분야 1D6 → 눈 2D6) · 신체부위 결정표 · 선제판정표
on('clicked:rskill', () => getAttrs(['rand_field'], v => {
  const f = FIELDS.indexOf(v.rand_field);
  post(`&{template:bloodmoon} {{res=[[0]]}} {{field=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}}${f < 0 ? ' {{f=[[1d6]]}}' : ''} {{title=랜덤 특기}}`, R => {
    const c = f < 0 ? R.f.result - 1 : f, row = R.d1.result + R.d2.result;
    return { res: skTag(`${FIELDS[c]}${row}`), field: FIELD_NAMES[FIELDS[c]] };
  });
}));
on('clicked:rpart', () => post('&{template:bloodmoon} {{res=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}} {{title=신체부위 결정표}}', R => ({ res: PART_TABLE[R.d1.result + R.d2.result] })));
on('clicked:rinit', () => post('&{template:bloodmoon} {{res=[[0]]}} {{die=[[1d6]]}} {{title=선제판정표}}', R => ({ res: INIT_TABLE[R.die.result - 1] })));

const sm = x => (x ? ` ${x > 0 ? '+' : ''}${x}` : '');     // 수정치 글자 ( +3 · -2 · 0 이면 없음)

// 대미지(결전 페이즈 탭): nD6 + 수정치 + 【타격력】. 목표의 여유 · 내구력을 넣었으면 부위 대미지 수를 센다(룰북 6.07)
//   여유를 먼저 깎고, 남은 대미지 ÷ 내구력(버림)이 부위 대미지. 여유를 비우면 팔로워 — 대미지가 내구력 이상이면 무력화.
//   블록 · 회피는 굴린 뒤에 끼어들 수 있어서 목표 칸은 바꾸지 않는다
on('clicked:dmg_up clicked:dmg_dn', e => getAttrs(['dmg_n'], v => {
  const d = /dmg_up$/.test(e.triggerName || '') ? 1 : -1;
  setAttrs({ dmg_n: Math.min(20, Math.max(1, (num(v.dmg_n) || 1) + d)) });
}));
on('clicked:dmg', () => getAttrs(['dmg_n', 'dmg_mod', 'strike', 'tgt_reserve', 'tgt_dur'], v => {
  const n = Math.min(20, Math.max(1, num(v.dmg_n) || 1)), m = num(v.dmg_mod) || 0, st = num(v.strike) || 0;
  const tr = num(v.tgt_reserve), td = num(v.tgt_dur), calc = td !== null && td > 0;
  post(`&{template:bloodmoon} {{res=[[0]]}} {{dmg=[[0]]}}${calc ? ' {{calc=[[0]]}} {{pk=[[0]]}} {{ps=[[0]]}}' : ''} {{nd=[[${n}d6]]}} {{title=대미지}} {{sub=${n}D6${sm(m).replace(' ', '')} · 타격력 +${st}}}`, R => {
    const D = Math.max(0, R.nd.result + m + st), out = { res: D, dmg: R.nd.dice.join(', ') + sm(m) + ` +${st}` };
    if (!calc) return out;
    if (tr === null) return Object.assign(out, { calc: `대미지 ${D} ${D >= td ? '≥' : '<'} 내구력 ${td}`, pk: D >= td ? 1 : 2, ps: D >= td ? '무력화' : '버팀' });
    const r = Math.max(0, tr), left = Math.max(0, D - r), parts = Math.floor(left / td);
    return Object.assign(out, { calc: r && D <= r ? `여유 ${r} → ${r - D}` : `여유 ${r}${r ? ' → 0' : ''} · 남은 ${left} ÷ 내구력 ${td}`, pk: parts ? 1 : 2, ps: `부위 ${parts}` });
  });
}));

// 재기판정(룰북 6.07.03 · 6.07.05): 헌터 1D6, 몬스터 2D6(약점 부위에 부위 대미지를 받은 뒤로는 1D6 — 시트에서 고름) + 수정치가
//   받고 있는 부위 대미지 수(정신부위 포함)를 넘으면 성공. 신체부위 열 곳이 모두 부위 대미지면 자동 실패
const MIND_PARTS = ['conf', 'status', 'daily', 'contact', 'retreat'], BODY_PARTS = Object.keys(PARTS).filter(p => !MIND_PARTS.includes(p));
on('clicked:rise', () => getAttrs(['sheet_type', 'rise_dice', 'rise_mod', 'dmg_total', ...BODY_PARTS.map(p => `dmg_${p}`)], v => {
  const n = num(v.dmg_total) || 0, m = num(v.rise_mod) || 0, d = v.sheet_type === 'monster' && v.rise_dice !== '1' ? 2 : 1;
  const all = BODY_PARTS.every(p => on1(v[`dmg_${p}`]));
  post(`&{template:bloodmoon} {{res=[[0]]}} {{dmg=[[0]]}} {{calc=[[0]]}} {{pk=[[0]]}} {{ps=[[0]]}} {{nd=[[${d}d6]]}} {{title=재기판정}} {{sub=${d}D6${sm(m).replace(' ', '')} · 부위 대미지 ${n}}}`, R => {
    const t = R.nd.result + m, ok = !all && t > n;
    return { res: t, dmg: R.nd.dice.join(', ') + sm(m), calc: all ? '신체부위 모두 부위 대미지 — 자동 실패' : `${t} ${t > n ? '>' : '≤'} 부위 대미지 ${n}`, pk: ok ? 1 : 2, ps: ok ? '성공' : '실패' };
  });
}));

// nD6 + 수정치 (대미지 · 회피 · 방해 등, 수정치는 마이너스 가능)
on('clicked:rnd', () => getAttrs(['nd_count', 'nd_mod'], v => {
  const n = Math.min(20, Math.max(1, num(v.nd_count) || 1)), m = num(v.nd_mod) || 0;
  post(`&{template:bloodmoon} {{res=[[0]]}} {{dice=[[0]]}} {{nd=[[${n}d6]]}} {{mod=[[${m}]]}} {{title=${n}D6${m ? (m > 0 ? '+' : '') + m : ''}}}`,
    R => ({ dice: R.nd.dice.join(', '), res: `${R.nd.result + m}` }));
}));
