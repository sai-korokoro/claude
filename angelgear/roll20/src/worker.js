// 엔젤기어 sheet worker — 화면 · 레벨 동그라미 · 최대와 이동 · 아가페 눈금 · 비클 합계 · 반복 줄 · 판정 · 감정표 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const signed = n => (n < 0 ? `−${-n}` : `+${n}`);
const sum = list => list.reduce((a, x) => a + num(x), 0);

// ── 목록은 build.py 가 채운다. SKILL = [이름, 능력치], FREE = 계급의 빈 기능, RIDE = 비클에 타면 바뀌는 능력치, SCALE = 다자인 보너스가 +1 되는 아가페, EMOTION = D66 차례
const ABILITY = /*@ABILITY*/;
const SKILL = /*@SKILL*/;
const FREE = /*@FREE*/;
const RIDE = /*@RIDE*/;
const VEHICLE = /*@VEHICLE*/;
const SCALE = /*@SCALE*/, ANGEL = /*@ANGEL*/, DASEIN = /*@DASEIN*/;
const EMOTION = /*@EMOTION*/;
const SK = Object.keys(SKILL), FR = Object.keys(FREE);
const skillOf = name => SK.find(k => SKILL[k][0] === text(name)) || FR.find(k => FREE[k] === text(name));
const abilityOf = k => (SKILL[k] ? SKILL[k][1] : 'rank');

// ── 반복 줄의 단추. 줄 번호는 이벤트 이름에서 찾고, 대소문자는 목록에 있는 것으로 맞춘다
const sections = (list, then, got = {}) => (list.length ? getSectionIDs(list[0], ids => sections(list.slice(1), then, { ...got, [list[0]]: ids })) : then(got));
const onRow = (sec, act, names, common, then) => on(`clicked:repeating_${sec}:${act}`, e => {
  const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i'));
  if (m) getSectionIDs(sec, ids => {
    const id = ids.find(x => x.toLowerCase() === m[1].toLowerCase()), r = `repeating_${sec}_${id}_`;
    if (id) getAttrs([...common, ...names.map(n => r + n)], v => then(v, Object.fromEntries(names.map(n => [n, v[r + n]])), r));
  });
});

// ── 화면 · 레벨 (1~5. 누른 칸까지, 같은 칸을 다시 누르면 하나 줄임. 비었으면 1)
['character', 'gear'].forEach(k => on(`clicked:tab${k}`, () => setAttrs({ screen: k }, { silent: true })));
const level = v => Math.max(1, num(v)), press = (n, now) => String(level(level(now) === n ? n - 1 : n));
for (let n = 1; n <= /*@LEVEL*/; n++) {
  [...SK, ...FR].forEach(k => on(`clicked:lv${k}${n}`, () => getAttrs([`skill_${k}`], v => setAttrs({ [`skill_${k}`]: press(n, v[`skill_${k}`]) }, { silent: true }))));
  onRow('dasein', `lv${n}`, ['level'], [], (v, row, r) => setAttrs({ [`${r}level`]: press(n, row.level) }, { silent: true }));
}

// ── 계산하는 칸을 한 번에. 바탕이 모두 빈칸이면 비워 두고, 바뀐 칸만 쓴다. 나누기는 버림
const AB = Object.keys(ABILITY), INPUTS = [...AB, 'agape', 'agape_peak', 'riding', 'base_armor', ...RIDE.map(k => `navi_${k}`), ...VEHICLE.map(k => `etc_${k}`)];
const MADE = ['hp_max', 'action', 'move', 'dash', 'agape_step', 'dasein_bonus', 'dasein_max', 'action_ride', ...VEHICLE.flatMap(k => [`sub_${k}`, `sum_${k}`])];
const made = (list, f) => (list.every(x => text(x) === '') ? '' : f());
const calc = () => sections(['vehicle', 'weapon'], ids => {
  const cars = ids.vehicle.map(id => `repeating_vehicle_${id}_`), arms = ids.weapon.map(id => `repeating_weapon_${id}_`);
  getAttrs([...INPUTS, ...MADE, ...cars.flatMap(r => VEHICLE.map(k => r + k)), ...arms.flatMap(r => ['skill', 'hit', 'hit_total'].map(k => r + k))], v => {
    const out = {}, add = list => made(list, () => sum(list));
    out.hp_max = add([v.body, v.spirit]);
    out.action = made([v.sense, v.reason], () => Math.floor(sum([v.sense, v.reason]) / 2));
    out.move = made([out.action], () => out.action + 5); out.dash = made([out.move], () => out.move * 2);
    // 다자인 보너스 · 최대 · 천사화는 아가페가 내려가도 그대로라 최고 값으로 구한다
    const peak = Math.max(num(v.agape), num(v.agape_peak)), angel = peak > ANGEL, bonus = SCALE.filter(x => peak >= x).length;
    out.agape_step = peak > 0 ? (angel ? SCALE.length + 1 : bonus) : ''; out.dasein_bonus = peak > 0 ? (angel ? '천사화' : `+${bonus}`) : ''; out.dasein_max = peak > 0 ? 1 + DASEIN.filter(x => peak >= x).length : '';
    VEHICLE.forEach(k => {
      out[`sub_${k}`] = add(cars.map(r => v[r + k]));
      out[`sum_${k}`] = add([out[`sub_${k}`], v[`etc_${k}`], ...(RIDE.includes(k) ? [v[k], v[`navi_${k}`]] : []), ...(k === 'armor' ? [v.base_armor] : [])]);
    });
    out.action_ride = made([out.sum_sense, out.sum_reason], () => Math.floor(sum([out.sum_sense, out.sum_reason]) / 2));
    arms.forEach(r => { const k = skillOf(v[`${r}skill`]), by = k && abilityOf(k); out[`${r}hit_total`] = k ? add([num(v.riding) === 1 && RIDE.includes(by) ? out[`sum_${by}`] : v[by], v[`${r}hit`]]) : ''; });
    const set = {};
    Object.entries(out).forEach(([k, x]) => { if (text(v[k]) !== String(x)) set[k] = String(x); });
    if (Object.keys(set).length) setAttrs(set, { silent: true });
  });
});
on([...INPUTS.filter(k => k !== 'agape'), ...VEHICLE.map(k => `repeating_vehicle:${k}`), 'repeating_weapon:skill', 'repeating_weapon:hit'].map(k => `change:${k}`).join(' ') + ' remove:repeating_vehicle', calc);
on('change:agape', () => getAttrs(['agape', 'agape_peak'], v => (num(v.agape) > num(v.agape_peak) ? setAttrs({ agape_peak: String(num(v.agape)) }, { silent: true }, calc) : calc())));

// ── 반복 줄: 새 캐릭터는 빈 줄 몇 개로 시작한다
const START = { dasein: 7, weapon: 3, talent: 4, vehicle: 3 }, SECTIONS = Object.keys(START);
const fresh = sec => ({ [`repeating_${sec}_${generateRowID()}_name`]: '' });
SECTIONS.forEach(sec => on(`clicked:add${sec}`, () => setAttrs(fresh(sec), { silent: true })));
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  if (num(v.sheet_version) >= 1) { calc(); return; }
  sections(SECTIONS, ids => {
    const out = { sheet_version: '1' };
    SECTIONS.forEach(sec => { if (!ids[sec].length) for (let n = 0; n < START[sec]; n++) Object.assign(out, fresh(sec)); });
    setAttrs(out, { silent: true }, calc);
  });
}));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => text(s).replace(/\s+/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const fields = o => Object.entries(o).map(([k, v]) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`)).join('');
const TPL = '&{template:angelgear}';
const CARD_DICE = /*@CARD*/, MAX_DICE = /*@MAX*/;   // 낱개로 그리는 주사위 수 (넘으면 눈마다 묶음) · 한 번에 굴리는 최대
const SLOTS = [...Array.from({ length: CARD_DICE }, (_, i) => [`d${i + 1}`, `s${i + 1}`]).flat(), ...[1, 2, 3, 4, 5, 6].flatMap(i => [`g${i}`, `c${i}`]), 'st', 'nm', 'ach'];
const ZEROS = SLOTS.map(k => ` {{${k}=[[0]]}}`).join('');
const minus = n => String(n).replace('-', '−');
const plus = n => (n ? `${n < 0 ? '−' : '+'} ${Math.abs(n)}` : '');
const NAMES = ['character_name'], who = v => v.character_name;

// 카드 하나: 주사위(dice 식)를 굴려 done(눈들) 이 돌려준 결과를 채운다. mark(눈) = 그 눈의 모양
const cast = (v, title, dice, info, mark, done) => startRoll(`${TPL}${ZEROS} {{ds=[[${dice}]]}}${fields({ title, who: who(v), ...info, dice: 1 })}`, r => {
  const ds = [...(r.results.ds.dice || [])], out = { ...Object.fromEntries(SLOTS.map(k => [k, 0])), ...done(ds) };
  if (ds.length <= CARD_DICE) ds.forEach((d, i) => { out[`d${i + 1}`] = d; out[`s${i + 1}`] = mark(d); });
  else [1, 2, 3, 4, 5, 6].forEach(n => { const c = ds.filter(d => d === n).length; if (c) { out[`g${n}`] = mark(n); out[`c${n}`] = c; } });
  finishRoll(r.rollId, { ...out, ach: minus(out.ach) });
});
const say = (v, title, info) => startRoll(`${TPL}${fields({ title, who: who(v), ...info })}`, r => finishRoll(r.rollId, {}));

// 판정: 6면체를 판정치만큼 굴려 기능 레벨 이하인 눈의 수 + 성공 수 수정. 난이도가 있으면 그 이상, 없으면 1 이상이 성공. 100 이상이면 복음 발생
const NEXT = { mod_pool: '', mod_success: '', mod_diff: '' };
const COMMON = [...NAMES, ...Object.keys(NEXT), 'riding', ...AB, ...RIDE.map(k => `sum_${k}`), ...[...SK, ...FR].map(k => `skill_${k}`), ...FR.map(k => `${k}_name`)];
const nameOf = (v, k) => (SKILL[k] ? SKILL[k][0] : text(v[`${k}_name`]) || FREE[k]);
const check = (v, key, title, sub, more = {}) => {
  const by = abilityOf(key), ride = num(v.riding) === 1 && RIDE.includes(by), lv = level(v[`skill_${key}`]), diff = num(v.mod_diff) || num(more.difficulty), add = num(v.mod_success);
  const pool = Math.min(MAX_DICE, Math.max(0, num(ride ? v[`sum_${by}`] : v[by]) + num(more.mod) + num(v.mod_pool)));
  setAttrs(NEXT, { silent: true });
  cast(v, title, pool ? `${pool}d6` : '0', { sub: [sub, diff > 0 && `난이도 ${diff}`].filter(Boolean).join(' · '), pool, level: lv, ride: ride ? '○' : '', ...more.info, plus: plus(add), res: '성공 수' }, d => (d <= lv ? 1 : 2), ds => {
    const n = ds.filter(d => d <= lv).length + add, good = diff > 0 ? n >= diff : n > 0;
    return { ach: n, ...(n >= 100 ? { st: 1, nm: '복음 발생' } : good ? { st: 1, nm: '성공' } : { st: 2, nm: '실패' }) };
  });
};
SK.forEach(k => on(`clicked:r${k}`, () => getAttrs(COMMON, v => check(v, k, `${SKILL[k][0]} 판정`, ABILITY[SKILL[k][1]]))));
FR.forEach(k => on(`clicked:r${k}`, () => getAttrs(COMMON, v => { if (text(v[`${k}_name`])) check(v, k, `${nameOf(v, k)} 판정`, ABILITY.rank); })));

// 무장 · 특기: 사용 기능으로 굴리기 · 채팅으로
onRow('weapon', 'atk', ['name', 'skill', 'hit', 'power', 'versus'], COMMON, (v, row) => { const k = skillOf(row.skill); if (k) check(v, k, text(row.name) || '명중', nameOf(v, k), { mod: row.hit, info: { power: minus(text(row.power)), versus: minus(text(row.versus)) } }); });
onRow('talent', 'roll', ['name', 'skill', 'mod', 'difficulty', 'agape'], COMMON, (v, row) => { const k = skillOf(row.skill); if (k) check(v, k, text(row.name) || '특기', nameOf(v, k), { mod: row.mod, difficulty: row.difficulty, info: { agape: row.agape } }); });
const post = (v, row, sub, keys) => { if (text(row.name)) say(v, row.name, { sub, ...Object.fromEntries(keys.map(k => [k, minus(text(row[k]))])), ...(row.skill ? { skill: nameOf(v, skillOf(row.skill)) } : {}), text: text(row.effect) }); };
const WEAPON = ['kind', 'skill', 'slot', 'hit', 'power', 'versus', 'range'], TALENT = ['timing', 'skill', 'mod', 'difficulty', 'target', 'range', 'agape'];
const SAY = [...NAMES, ...FR.map(k => `${k}_name`)];
onRow('weapon', 'say', ['name', ...WEAPON, 'effect'], SAY, (v, row) => post(v, row, '무장', WEAPON));
onRow('talent', 'say', ['name', ...TALENT, 'effect'], SAY, (v, row) => post(v, row, '특기', TALENT));
for (let n = 1; n <= /*@AUGMENTS*/; n++) on(`clicked:sayaugment${n}`, () => getAttrs([...NAMES, ...['name', 'timing', 'effect'].map(k => `augment${n}_${k}`)], v => post(v, { name: v[`augment${n}_name`], timing: v[`augment${n}_timing`], effect: v[`augment${n}_effect`] }, '오그먼트', ['timing'])));

// 감정표: D66. 나온 감정을 그 줄에 적는다
onRow('dasein', 'emotion', ['name'], NAMES, (v, row, r) => cast(v, '감정표', '2d6', { sub: row.name, emo: 1 }, () => 3, ([a, b]) => {
  const nm = EMOTION[a * 6 + b - 7];
  setAttrs({ [`${r}emotion`]: nm }, { silent: true });
  return { nm };
}));
