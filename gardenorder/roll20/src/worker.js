// 가든 오더 sheet worker — 화면 · 누르는 네모 · 성공률 · 게이지 최대 · 행동치 · 합계 · 반복 줄 · 판정 · 대미지 · 부상표 · 선제치 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const signed = n => (n < 0 ? `−${-n}` : `+${n}`);
const sum = list => list.reduce((a, x) => a + num(x), 0);

// ── 목록은 build.py 가 채운다. SKILL = [이름, 기본 성공률 또는 능력치(× 3)], GAUGE = [네모 수, 능력치, 나누는 수], WOUND = { 보통 · 소울 인코더 → 속성 → [대미지까지, 이름, 결과] }
const ABILITY = /*@ABILITY*/;
const SKILL = /*@SKILL*/;
const TYPE = /*@TYPE*/;
const GAUGE = /*@GAUGE*/;
const WOUND = /*@WOUND*/;
const AB = Object.keys(ABILITY), SK = Object.keys(SKILL), TY = Object.keys(TYPE), GA = Object.keys(GAUGE);
const skillOf = name => SK.find(k => SKILL[k][0] === text(name));

// ── 반복 줄의 단추. 줄 번호는 이벤트 이름에서 찾고, 대소문자는 목록에 있는 것으로 맞춘다
const sections = (list, then, got = {}) => (list.length ? getSectionIDs(list[0], ids => sections(list.slice(1), then, { ...got, [list[0]]: ids })) : then(got));
const onRow = (sec, act, names, common, then) => on(`clicked:repeating_${sec}:${act}`, e => {
  const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i'));
  if (m) getSectionIDs(sec, ids => {
    const id = ids.find(x => x.toLowerCase() === m[1].toLowerCase()), r = `repeating_${sec}_${id}_`;
    if (id) getAttrs([...common, ...names.map(n => r + n)], v => then(v, Object.fromEntries(names.map(n => [n, v[r + n]])), r));
  });
});

// ── 화면 · 누르는 네모 (누른 칸까지, 같은 칸을 다시 누르면 하나 줄임. 최대 다음 칸은 듣지 않는다)
['character', 'gear'].forEach(k => on(`clicked:tab${k}`, () => setAttrs({ screen: k }, { silent: true })));
const press = (n, now, max) => (text(max) !== '' && n > num(max) ? null : String(num(now) === n ? n - 1 : n));
GA.forEach(k => { for (let n = 1; n <= GAUGE[k][0]; n++) on(`clicked:${k}${n}`, () => getAttrs([k, `${k}_max`], v => { const x = press(n, v[k], v[`${k}_max`]); if (x !== null) setAttrs({ [k]: x }, { silent: true }); })); });
['weapon', 'iweapon'].forEach(sec => { for (let n = 1; n <= /*@SHOTS*/; n++) onRow(sec, `shot${n}`, ['shots', 'shots_max'], [], (v, row, r) => { const x = press(n, row.shots, row.shots_max); if (x !== null) setAttrs({ [`${r}shots`]: x }, { silent: true }); }); });

// ── 계산하는 칸을 한 번에. 바탕이 모두 빈칸이면 비워 두고, 바뀐 칸만 쓴다. 나머지는 모두 버림
const INPUTS = [...AB, ...SK.map(k => `skill_${k}`), ...GA.map(k => `${k}_mod`), 'action_mod', ...TY.map(k => `armor_${k}`), 'armor_act'];
const TOTAL = [...TY, 'act'], WORN = ['weapon', 'iweapon', 'plating'];
const MADE = [...AB.map(k => `${k}_rate`), ...SK.flatMap(k => [`skill_${k}_base`, `skill_${k}_rate`, `skill_${k}_crit`]), ...GA.map(k => `${k}_max`), ...TOTAL.map(k => `total_${k}`), 'action', 'grade_total'];
const made = (list, f) => (list.every(x => text(x) === '') ? '' : f());
const crit = rate => Math.max(1, Math.floor(rate / 5));
const calc = () => sections([...WORN, 'implant'], ids => {
  const rows = WORN.flatMap(sec => ids[sec].map(id => `repeating_${sec}_${id}_`)), grades = ids.implant.map(id => `repeating_implant_${id}_grade`);
  getAttrs([...INPUTS, ...MADE, ...grades, ...rows.flatMap(r => [...TOTAL.map(k => r + k), `${r}equipped`])], v => {
    const out = {};
    AB.forEach(k => { out[`${k}_rate`] = made([v[k]], () => num(v[k]) * 5); });
    // 능력치로 구하는 기능은 능력치도 할당도 비었으면 비워 둔다
    SK.forEach(k => {
      const by = SKILL[k][1], fixed = typeof by === 'number', base = fixed ? by : made([v[by]], () => num(v[by]) * 3), rate = made([base, v[`skill_${k}`]], () => sum([base, v[`skill_${k}`]]));
      out[`skill_${k}_base`] = base; out[`skill_${k}_rate`] = rate; out[`skill_${k}_crit`] = rate === '' ? '' : crit(rate);
    });
    GA.forEach(k => { const [, by, part] = GAUGE[k], mod = v[`${k}_mod`]; out[`${k}_max`] = by ? made([v[by], mod], () => Math.max(0, Math.floor(num(v[by]) / part) + num(mod))) : Math.max(0, part + num(mod)); });
    // 무기는 장비 중인 것만, 방어구 · 임플란트는 모두 합계에 넣는다
    const worn = ['armor_', ...rows.filter(r => !/^repeating_weapon_/i.test(r) || num(v[`${r}equipped`]) === 1)];
    TOTAL.forEach(k => { const c = worn.map(r => v[r + k]); out[`total_${k}`] = made(c, () => sum(c)); });
    out.action = made([v.body, v.sense], () => Math.floor(sum([v.body, v.sense]) / 2) + num(out.total_act) + num(v.action_mod));
    out.grade_total = made(grades.map(k => v[k]), () => sum(grades.map(k => v[k])));
    const set = {};
    Object.entries(out).forEach(([k, x]) => { if (text(v[k]) !== String(x)) set[k] = String(x); });
    if (Object.keys(set).length) setAttrs(set, { silent: true });
  });
});
on([...INPUTS, 'repeating_implant:grade', 'repeating_weapon:equipped', ...WORN.flatMap(sec => TOTAL.map(k => `repeating_${sec}:${k}`))].map(k => `change:${k}`).join(' ') + [...WORN, 'implant'].map(sec => ` remove:repeating_${sec}`).join(''), calc);

// ── 반복 줄: 새 캐릭터는 빈 줄 몇 개로 시작한다
const START = { talent: 5, connection: 5, implant: 4, weapon: 4, iweapon: 2, plating: 1, vehicle: 2, carry: 4, own: 4 }, SECTIONS = Object.keys(START);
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
const TPL = '&{template:gardenorder}';
const CARD_DICE = /*@CARD*/;   // 카드에 그리는 주사위 수 = 대미지로 한 번에 굴리는 최대
const ZEROS = [...Array.from({ length: CARD_DICE }, (_, i) => [`d${i + 1}`, `s${i + 1}`]).flat(), 'st', 'nm', 'ach'].map(k => ` {{${k}=[[0]]}}`).join('');
const minus = n => String(n).replace('-', '−');
const plus = n => (n ? `${n < 0 ? '−' : '+'} ${Math.abs(n)}` : '');
const NAMES = ['callsign', 'character_name'], who = v => text(v.callsign) || v.character_name;

// 카드 하나: 주사위(dice 식)를 굴려 done(눈들) 이 돌려준 결과를 채운다. show = 눈을 그리는지 (D100 은 결과 줄에 눈만)
const cast = (v, title, dice, show, info, done) => startRoll(`${TPL}${ZEROS} {{ds=[[${dice}]]}}${fields({ title, who: who(v), ...info, dice: show || info.plus ? 1 : '' })}`, r => {
  const ds = r.results.ds.dice || [], out = { st: 0, nm: 0, ...done(ds) };
  for (let i = 0; i < CARD_DICE; i++) { const on = show && ds[i]; out[`d${i + 1}`] = on ? ds[i] : 0; out[`s${i + 1}`] = on ? 1 : 0; }
  finishRoll(r.rollId, { ...out, ach: minus(out.ach || 0) });
});
const say = (v, title, info) => startRoll(`${TPL}${fields({ title, who: who(v), ...info })}`, r => finishRoll(r.rollId, {}));

// 판정: D100. 성공률 = (기능 + 수정) ÷ 연속 횟수, C값은 나누기 전의 성공률로 구한다. 펌블(96 이상, 성공률 100 이상이면 99 이상)이 크리티컬보다 앞서고 01 은 언제나 크리티컬
const NEXT = { mod_rate: '', mod_crit: '', repeat: '' }, COMMON = [...NAMES, ...Object.keys(NEXT)];
const check = (v, title, sub, rate) => {
  const mod = num(v.mod_rate), times = Math.max(1, num(v.repeat)), full = num(rate) + mod, goal = Math.max(0, Math.floor(full / times)), c = crit(full) + num(v.mod_crit), fumble = goal < 100 ? 96 : 99;
  const info = { sub, rate: `${goal}%`, crit: c, mod: mod ? signed(mod) : '', rep: times > 1 ? `${times}회` : '' };
  if (times > 1 && goal < 50) { say(v, title, { ...info, wound: '연속 공격 불가' }); return; }   // 횟수로 나눈 성공률이 50 미만. 고쳐 다시 굴리게 칸은 그대로 둔다
  setAttrs(NEXT, { silent: true });
  cast(v, title, '1d100', false, { ...info, res: 'D100' }, ([d]) => ({ ach: d, ...(d >= fumble ? { st: 2, nm: '펌블' } : d <= c || d === 1 ? { st: 1, nm: '크리티컬' } : d <= goal ? { st: 1, nm: '성공' } : { st: 2, nm: '실패' }) }));
};
AB.forEach(k => on(`clicked:r${k}`, () => getAttrs([...COMMON, `${k}_rate`], v => check(v, `${ABILITY[k]} 판정`, '능력치', v[`${k}_rate`]))));
SK.forEach(k => on(`clicked:s${k}`, () => getAttrs([...COMMON, `skill_${k}_rate`], v => check(v, `${SKILL[k][0]} 판정`, '기능', v[`skill_${k}_rate`]))));

// 선제치: 1D10 + 행동치
on('clicked:initiative', () => getAttrs([...NAMES, 'action'], v => cast(v, '선제치', '1d10', true, { plus: plus(num(v.action)), res: '합계' }, ([d]) => ({ ach: d + num(v.action) }))));

// 부상표: 속성과 대미지로 찾는다. 주사위는 없다
on('clicked:wound', () => getAttrs([...NAMES, 'wound_type', 'wound_damage', 'soul_encoder'], v => {
  const soul = num(v.soul_encoder) === 1, key = TY.find(k => TYPE[k] === v.wound_type), n = num(v.wound_damage);
  if (!key || n < 1) return;
  const [, name, result] = WOUND[soul ? 'soul' : 'body'][key].find(x => n <= x[0]);
  setAttrs({ wound_damage: '' }, { silent: true });
  say(v, name, { sub: `${soul ? '소울 인코더 ' : ''}부상표 · ${v.wound_type} ${n}`, wound: result });
}));

// ── 장비: 공격 판정 · 대미지 · 채팅으로. 대미지는 공격력(2D6+7 꼴, 주사위는 한 종류)을 굴리고, 읽지 못하면 글로만 보낸다
const power = s => {
  let dice = 0, fixed = 0, side = 0, bad = false;
  const rest = text(s).replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/([+-]?)(?:(\d*)d(\d*)|(\d+))/gi, (all, sign, n, f, c) => {
    if (c != null) { fixed += (sign === '-' ? -1 : 1) * num(c); return ''; }
    const face = f === '' ? 6 : num(f);
    if (sign === '-' || face < 2 || (side && side !== face)) bad = true;
    side = face; dice += n === '' ? 1 : num(n); return '';
  });
  return rest === '' && !bad && dice <= CARD_DICE ? { dice, fixed, side } : null;
};
const guards = row => { const list = TY.filter(k => num(row[k])).map(k => `${TYPE[k]} ${row[k]}`); return list.length ? `방어력 ${list.join(' · ')}` : ''; };
const SPEC = ['kind', 'type', 'power', 'target', 'range', 'act', 'suppress', 'skill'], pick = row => Object.fromEntries(SPEC.map(k => [k, minus(text(row[k]))]));
const post = (v, row, sub) => { if (text(row.name)) say(v, row.name, { sub, ...pick(row), text: [guards(row), text(row.note)].filter(Boolean).join(' / ') }); };
[['weapon', '장비품'], ['iweapon', '임플란트 무기']].forEach(([sec, title]) => {
  onRow(sec, 'say', ['name', ...SPEC, ...TY, 'note'], NAMES, (v, row) => post(v, row, title));
  onRow(sec, 'atk', ['name', 'skill'], [...COMMON, ...SK.map(k => `skill_${k}_rate`)], (v, row) => { const k = skillOf(row.skill); if (k) check(v, text(row.name) || '공격', SKILL[k][0], v[`skill_${k}_rate`]); });
  onRow(sec, 'dmg', ['name', 'type', 'power'], NAMES, (v, row) => {
    const p = power(row.power), name = text(row.name) || '공격', info = { sub: '대미지', type: row.type, power: minus(text(row.power)) };
    if (!text(row.power)) return;
    if (!p) { say(v, name, info); return; }
    cast(v, name, p.dice ? `${p.dice}d${p.side}` : '0', p.dice > 0, { ...info, plus: plus(p.fixed), res: '대미지' }, ds => ({ ach: Math.max(0, sum(ds) + p.fixed) }));
  });
});
onRow('plating', 'say', ['name', 'act', ...TY, 'note'], NAMES, (v, row) => post(v, row, '임플란트 장갑'));
on('clicked:sayarmor', () => getAttrs([...NAMES, ...['name', 'act', ...TY, 'note'].map(k => `armor_${k}`)], v => post(v, Object.fromEntries(['name', 'act', ...TY, 'note'].map(k => [k, v[`armor_${k}`]])), '방어구')));
onRow('talent', 'say', ['name', 'effect'], NAMES, (v, row) => { if (text(row.name)) say(v, row.name, { sub: '특기', text: row.effect }); });
