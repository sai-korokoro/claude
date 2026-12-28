// 천재군사가 되자 sheet worker — 시트 종류별 첫 줄 · 반복 줄 · 결전 에리어 집계 · 판정 · 대미지 · 전략 포인트 · 진군 판정 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const sum = list => list.reduce((a, x) => a + num(x), 0);
const minus = n => String(n).replace('-', '−');
const signed = n => (n < 0 ? `−${-n}` : `+${n}`);

// ── 목록은 build.py 가 채운다
const SKILLS = /*@SKILLS*/, STATUS = /*@STATUS*/;
const SKILL_KEYS = Object.entries(SKILLS).flatMap(([k, names]) => names.map((n, i) => [`${k}${i + 1}`, n]));
const keyOf = name => (SKILL_KEYS.find(([, n]) => n === text(name)) || [])[0];

// ── 반복 줄. 줄 번호는 이벤트 이름에서 찾고, 대소문자는 목록에 있는 것으로 맞춘다
const onRow = (event, sec, names, common, then) => on(event, e => {
  const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i'));
  if (m) getSectionIDs(sec, ids => {
    const id = ids.find(x => x.toLowerCase() === m[1].toLowerCase()), r = `repeating_${sec}_${id}_`;
    if (id) getAttrs([...common, ...names.map(n => r + n)], v => then(v, Object.fromEntries(names.map(n => [n, v[r + n]])), r));
  });
});
// 시트마다 처음 펼 때 빈 줄 몇 개로 시작한다. rows_made 에 적어 두어, 다 지운 줄이 되살아나지 않게 한다
const START = { ally: 4, talent: 4, skill: 3, unit: 6 }, USES = { gunshi: ['skill', 'ally'], hero: ['skill', 'talent'], nation: [], battle: ['unit'] };
const fresh = sec => ({ [`repeating_${sec}_${generateRowID()}_name`]: '' });
const ready = () => getAttrs(['sheet_type', 'rows_made'], v => {
  const made = text(v.rows_made).split(' ').filter(Boolean), need = (USES[v.sheet_type] || []).filter(s => !made.includes(s)), out = {};
  const next = list => {
    if (!list.length) { setAttrs({ ...out, rows_made: [...made, ...need].join(' ') }, { silent: true }); return; }
    getSectionIDs(list[0], ids => { if (!ids.length) for (let n = 0; n < START[list[0]]; n++) Object.assign(out, fresh(list[0])); next(list.slice(1)); });
  };
  if (need.length) next(need);
});
Object.keys(START).forEach(sec => {
  on(`clicked:add${sec}`, () => setAttrs(fresh(sec), { silent: true }));
  // 마지막 줄: 화면에 보이는 차례(줄을 옮겼으면 옮긴 차례)의 맨 끝. 한 줄은 남긴다
  on(`clicked:cut${sec}`, () => getSectionIDs(sec, ids => getAttrs([`_reporder_repeating_${sec}`], v => {
    const order = text(v[`_reporder_repeating_${sec}`]).toLowerCase().split(','), at = id => { const i = order.indexOf(id.toLowerCase()); return i < 0 ? order.length : i; };
    const rows = [...ids].sort((a, b) => at(a) - at(b));
    if (rows.length < 2) return;
    removeRepeatingRow(`repeating_${sec}_${rows[rows.length - 1]}`);
    if (sec === 'unit') count();
  })));
});

// ── 결전: 에리어마다 아군과 적군의 이름 · 수, 진군 판정의 결과
// 결전 시트에 인쇄된 규칙: 아군이 적으면 패배, 같으면 침공전일 때만 패배, 그 밖은 승리, 아군이 없으면 대패. 패배는 가장 높은 공격력, 대패는 공격력의 합만큼 거점 HP 가 준다
const PLACES = ['1', '2', '3', '4', 'hq'], UNIT = ['side', 'name', 'area', 'attack'];
const march = (allies, enemies, war) => {
  const power = enemies.map(u => num(u.attack));
  if (!allies.length && !enemies.length) return { name: '', loss: 0 };
  if (enemies.length && !allies.length) return { name: '대패', loss: sum(power) };
  if (allies.length < enemies.length || (allies.length === enemies.length && war === 'invasion')) return { name: '패배', loss: Math.max(0, ...power) };
  return { name: '승리', loss: 0 };
};
const field = then => getSectionIDs('unit', ids => {
  const made = PLACES.flatMap(p => ['ally', 'ally_names', 'enemy', 'enemy_names', ...(p === 'hq' ? [] : ['state', 'result'])].map(k => `area${p}_${k}`));
  getAttrs(['war', 'base_hp', ...made, ...ids.flatMap(id => UNIT.map(k => `repeating_unit_${id}_${k}`))], v => {
    const units = ids.map(id => Object.fromEntries(UNIT.map(k => [k, text(v[`repeating_unit_${id}_${k}`])]))).filter(u => u.name || num(u.attack));
    then(v, PLACES.map(p => {
      const at = side => units.filter(u => u.area === p && u.side === side), allies = at('ally'), enemies = at('enemy');
      return { p, allies, enemies, ...(p === 'hq' ? {} : march(allies, enemies, v.war)) };
    }));
  });
});
const count = () => field((v, areas) => {
  const out = {}, names = list => list.map(u => u.name || '?').join(', ');
  areas.forEach(a => {
    Object.assign(out, { [`area${a.p}_ally`]: a.allies.length, [`area${a.p}_ally_names`]: names(a.allies), [`area${a.p}_enemy`]: a.enemies.length, [`area${a.p}_enemy_names`]: names(a.enemies) });
    if (a.p !== 'hq') Object.assign(out, { [`area${a.p}_state`]: a.name === '' ? '' : a.name === '승리' ? 'win' : 'lose', [`area${a.p}_result`]: a.loss ? `${a.name} -${a.loss}` : a.name });
  });
  const set = Object.fromEntries(Object.entries(out).filter(([k, x]) => text(v[k]) !== String(x)).map(([k, x]) => [k, String(x)]));
  if (Object.keys(set).length) setAttrs(set, { silent: true });
});
on(['change:war', ...UNIT.map(k => `change:repeating_unit:${k}`), 'remove:repeating_unit'].join(' '), count);
on('change:sheet_type', ready);
on('sheet:opened', () => { ready(); getAttrs(['sheet_version'], v => { if (num(v.sheet_version) < 1) setAttrs({ sheet_version: '1' }, { silent: true }); }); });

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => text(s).replace(/\s+/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const fields = o => Object.entries(o).map(([k, v]) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`)).join('');
const TPL = '&{template:tensaigunshi}', MAX_DICE = /*@CARD*/;   // 한 번에 굴리는 최대 = 카드에 그리는 6면체 수
const SLOTS = ['j1', 's1', 'j2', 's2', 'ok', 'sp', 'fm', 'ex', 'sum', 'nm', 'fr', 'to', 'df', ...Array.from({ length: MAX_DICE + 1 }, (_, i) => [`d${i + 1}`, `f${i + 1}`]).flat()];
const ZEROS = SLOTS.map(k => ` {{${k}=[[0]]}}`).join('');
const many = n => Math.max(0, Math.min(num(n), MAX_DICE));
const dice = (n, sides) => `[[${n > 0 ? `${n}d${sides}` : 0}]]`;
// 굴림 하나. rolls = { 이름: 식 }, settle(이름마다의 눈) 이 computed 칸을 돌려준다
const cast = (info, rolls, settle) => startRoll(`${TPL}${ZEROS}${Object.entries(rolls).map(([k, x]) => ` {{${k}=${x}}}`).join('')}${fields(info)}`, r => {
  const got = Object.fromEntries(Object.keys(rolls).map(k => [k, [...(r.results[k].dice || [])]]));
  finishRoll(r.rollId, { ...Object.fromEntries(SLOTS.map(k => [k, 0])), ...settle(got) });
});
const pool = ds => ({ sum: sum(ds), ...Object.fromEntries(ds.flatMap((d, i) => [[`d${i + 1}`, d], [`f${i + 1}`, 1]])) });

// 판정 (룰 서머리): 주사위 둘 가운데 4 이상이 있으면 성공, 6 이나 10 이 있으면 스페셜, 1 이 있으면 펌블
const judge = ([a, b]) => {
  const look = d => (d === 6 || d === 10 ? 3 : d === 1 ? 4 : d < 4 ? 2 : 1), any = f => ([a, b].some(f) ? 1 : 0);
  return { j1: a, s1: look(a), j2: b, s2: look(b), ok: any(d => d > 3) || 2, sp: any(d => d === 6 || d === 10), fm: any(d => d === 1) };
};
const check = (title, who, good, note) => cast({ title, who, [good ? 'ten' : 'six']: 1, note: note || (good ? '유리' : '') }, { jd: dice(2, good ? 10 : 6) }, got => judge(got.jd));
SKILL_KEYS.forEach(([k, name]) => on(`clicked:${k}`, () => getAttrs(['character_name', `skill_${k}`], v => check(`${name} 판정`, v.character_name, num(v[`skill_${k}`])))));
on('clicked:rollsix', () => getAttrs(['character_name'], v => check('판정', v.character_name, 0)));
on('clicked:rollten', () => getAttrs(['character_name'], v => check('판정', v.character_name, 1)));
// 원호: 준영걸 · 인재의 소지 기능으로 유리한 판정. 쓴 표시를 켠다
['ally', 'talent'].forEach(sec => onRow(`clicked:repeating_${sec}:aid`, sec, ['name', 'skill'], ['character_name'], (v, row, r) => {
  setAttrs({ [`${r}used`]: '1' }, { silent: true });
  check(`${text(row.skill)} 판정`.trim(), v.character_name, 1, `유리 · 원호 ${text(row.name)}`.trim());
}));

// 공격력만큼 6면체 (준영걸 · 결전의 부대)
['ally', 'unit'].forEach(sec => onRow(`clicked:repeating_${sec}:hit`, sec, ['name', 'attack'], [], (v, row) => {
  const n = many(row.attack);
  cast({ title: '공격', who: row.name, pool: 1, total: '대미지', expr: `${n}D6` }, { dd: dice(n, 6) }, got => pool(got.dd));
}));
// 일기당천: 판정이 실패해도 공격력만큼 대미지, 스페셜이면 +1D6
on('clicked:solo', () => getAttrs(['character_name', 'solo_skill', 'attack', ...SKILL_KEYS.map(([k]) => `skill_${k}`)], v => {
  const k = keyOf(v.solo_skill), good = k && num(v[`skill_${k}`]), n = many(v.attack);
  cast({ title: '일기당천', who: v.character_name, skill: v.solo_skill, attack: v.attack, [good ? 'ten' : 'six']: 1, note: good ? '유리' : '', pool: 1, total: '대미지', expr: `${n}D6` }, { jd: dice(2, good ? 10 : 6), dd: dice(n, 6), xd: dice(1, 6) }, got => {
    const j = judge(got.jd);
    return { ...j, ...pool([...got.dd, ...(j.sp ? got.xd : [])]), ex: j.sp };
  });
}));

// ── 전략 포인트. 0 아래로는 내려가지 않는다
const spend = (now, step, why, rolled) => cast({ title: '전략 포인트', who: why, [step > 0 ? 'up' : 'down']: 1, pool: rolled ? 1 : '' }, rolled ? { dd: dice(1, 6) } : {}, got => {
  const d = rolled ? got.dd[0] : 0, diff = step === 'dice' ? -d : step, to = Math.max(0, now + diff);
  setAttrs({ strategy: String(to) }, { silent: true });
  return { ...(rolled ? pool([d]) : {}), fr: now, to, df: signed(diff) };
});
const POINTS = { spopen: [6, '게임 개시'], spspecial: [1, '스페셜'], spdamage: [-2, '대미지 +1D6', true], spforce: [-3, '강제 성공'], spsave: ['dice', '격파 무효', true] };
Object.entries(POINTS).forEach(([k, [step, why, rolled]]) => on(`clicked:${k}`, () => getAttrs(['strategy'], v => spend(num(v.strategy), step, why, rolled))));
on('clicked:spcost', () => getAttrs(['strategy', 'next_cost'], v => { if (num(v.next_cost) > 0) spend(num(v.strategy), -num(v.next_cost), '코스트'); }));
// 역전계략: 공개된 이레귤러 수만큼 6면체를 굴려 전략 포인트에 더한다. 세션 1회 표시를 켠다
on('clicked:reverse', () => getAttrs(['character_name', 'strategy', 'irregulars'], v => {
  const n = many(v.irregulars);
  cast({ title: '역전계략', who: v.character_name, irregulars: String(n), pool: 1, gain: '전략 포인트', expr: `${n}D6` }, { dd: dice(n, 6) }, got => {
    const p = pool(got.dd);
    setAttrs({ strategy: String(num(v.strategy) + p.sum), reverse_used: '1' }, { silent: true });
    return { ...p, sum: `+${p.sum}` };
  });
}));

// ── 변조 1D6 · 신뢰 부스트 · 스킬을 채팅으로
on('clicked:status', () => getAttrs(['character_name'], v => cast({ title: '변조', who: v.character_name, pool: 1, named: 1 }, { dd: dice(1, 6) }, got => {
  setAttrs({ [`status${got.dd[0]}`]: '1' }, { silent: true });
  return { ...pool(got.dd), nm: STATUS[got.dd[0] - 1] };
})));
on('clicked:boost', () => getAttrs(['character_name', 'trust'], v => {
  setAttrs({ trust_open: '1' }, { silent: true });
  cast({ title: '신뢰 부스트', who: v.character_name, text: v.trust, poolten: 1, gain: '방어력', expr: '이번 라운드' }, { dd: dice(1, 10) }, got => ({ ...pool(got.dd), sum: `+${got.dd[0]}` }));
}));
onRow('clicked:repeating_skill:say', 'skill', ['name', 'timing', 'cost', 'effect'], ['character_name'], (v, row) => {
  if (text(row.name) || text(row.effect)) cast({ title: text(row.name) || '스킬', who: v.character_name, timing: row.timing, cost: row.cost, text: row.effect }, {}, () => ({}));
});

// ── 결전: 진군 판정(거점 HP 는 보여 주기만 하고 손으로 고친다) · 다음 라운드
on('clicked:march', () => field((v, areas) => {
  const list = areas.filter(a => a.p !== 'hq'), loss = sum(list.map(a => a.loss)), hp = num(v.base_hp), info = {};
  list.forEach(a => { info[`c${a.p}`] = `아군 ${a.allies.length} : 적군 ${a.enemies.length}`; info[`${a.loss ? 'l' : 'r'}${a.p}`] = a.loss ? `${a.name} ${minus(-a.loss)}` : a.name || '없음'; });
  setAttrs({ phase: '5' }, { silent: true });
  cast({ title: '진군 판정', who: v.war === 'invasion' ? '침공전' : v.war === 'defense' ? '방위전' : '', march: 1, ...info, [loss ? 'hploss' : 'hpsame']: loss ? `${minus(-loss)} (${hp} → ${Math.max(0, hp - loss)})` : '그대로' }, {}, () => ({}));
}));
on('clicked:next', () => getSectionIDs('unit', ids => getAttrs(['round'], v => setAttrs({ round: String(num(v.round) + 1), phase: '1', ...Object.fromEntries(ids.map(id => [`repeating_unit_${id}_done`, '0'])) }, { silent: true }))));
