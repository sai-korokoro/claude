// 벤탱글 sheet worker — 무기 펼치기 · 최대와 펌블치 · 유지비 · 반복 줄 · 카르마 판정 · 레벨 판정 · 리로드 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const signed = n => (n < 0 ? `−${-n}` : `+${n}`);
const sum = list => list.reduce((a, x) => a + num(x), 0);

// ── 목록은 build.py 가 채운다. KARMA = 카르마 판정 여섯 (CREDIT 은 판정치 - 7 크레딧을 얻는 셋)
const KARMA = /*@KARMAS*/, CREDIT = /*@CREDIT*/;
const WEAPONS = /*@WEAPONS*/, WKEYS = ['name', 'range', 'damage_type', 'damage', 'upkeep', 'note', 'mod', 'special'];
const SPECIAL = 12, FUMBLE = 2, KARMA_MAX = 10, GAP = 5, UP = 2;   // UP: 스페셜 · 상대 펌블 · 갭 보너스마다 늘어나는 대미지
const CUSTOM = WEAPONS.map(n => `custom${n}`), PRICED = ['wear', ...CUSTOM];

// ── 반복 줄. 줄 번호는 이벤트 이름에서 찾고, 대소문자는 목록에 있는 것으로 맞춘다
const sections = (list, then, got = {}) => (list.length ? getSectionIDs(list[0], ids => sections(list.slice(1), then, { ...got, [list[0]]: ids })) : then(got));
const onRow = (event, sec, names, common, then) => on(event, e => {
  const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i'));
  if (m) getSectionIDs(sec, ids => {
    const id = ids.find(x => x.toLowerCase() === m[1].toLowerCase()), r = `repeating_${sec}_${id}_`;
    if (id) getAttrs([...common, ...names.map(n => r + n)], v => then(v, Object.fromEntries(names.map(n => [n, v[r + n]])), r, e));
  });
});

// ── 계산하는 칸을 한 번에. 바탕이 모두 빈칸이면 비워 두고, 바뀐 칸만 쓴다
const INPUTS = ['level', 'pride_base', 'bs', 'special_mod', 'debt', ...WEAPONS.map(n => `weapon${n}_upkeep`)];
const MADE = ['pride_max', 'fumble', 'special', 'interest', 'keep_level', 'keep_weapon', 'keep_gear', 'keep_total'];
const made = (list, f) => (list.every(x => text(x) === '') ? '' : f());
const tenth = v => (text(v) === '' ? '' : String(Math.ceil(num(v) / 10)));
const calc = () => sections(PRICED, ids => {
  const rows = PRICED.flatMap(s => ids[s].map(id => `repeating_${s}_${id}_upkeep`));
  getAttrs([...INPUTS, ...MADE, ...rows], v => {
    const out = {}, add = list => made(list, () => sum(list));
    out.pride_max = made([v.pride_base], () => num(v.pride_base) * 2);
    out.fumble = FUMBLE + num(v.bs); out.special = SPECIAL + num(v.special_mod);
    out.interest = tenth(v.debt);
    out.keep_level = made([v.level], () => num(v.level) * 10);
    out.keep_weapon = add(WEAPONS.map(n => v[`weapon${n}_upkeep`]));
    out.keep_gear = add(rows.map(k => v[k]));
    out.keep_total = add([out.keep_level, out.keep_weapon, out.keep_gear]);
    const set = {};
    Object.entries(out).forEach(([k, x]) => { if (text(v[k]) !== String(x)) set[k] = String(x); });
    if (Object.keys(set).length) setAttrs(set, { silent: true });
  });
});
on([...INPUTS, ...PRICED.map(s => `repeating_${s}:upkeep`)].map(k => `change:${k}`).join(' ') + PRICED.map(s => ` remove:repeating_${s}`).join(''), calc);
// 가격을 적으면 유지비는 10분의 1. 손으로 고친 유지비는 건드리지 않는다
PRICED.forEach(s => onRow(`change:repeating_${s}:price`, s, ['price', 'upkeep'], [], (v, row, r, e) => {
  if (text(row.upkeep) === '' || text(row.upkeep) === tenth(e.previousValue)) setAttrs({ [`${r}upkeep`]: tenth(row.price) }, { silent: true }, calc);
}));

// ── 반복 줄: 새 캐릭터는 빈 줄 몇 개로 시작한다
const START = { ...Object.fromEntries(CUSTOM.map(s => [s, 3])), power: 3, wear: 3, contact: 2, item: 2 }, SECTIONS = Object.keys(START);
const fresh = sec => ({ [`repeating_${sec}_${generateRowID()}_name`]: '' });
SECTIONS.forEach(sec => on(`clicked:add${sec}`, () => setAttrs(fresh(sec), { silent: true })));
on('clicked:more', () => getAttrs(['more_weapons'], v => setAttrs({ more_weapons: num(v.more_weapons) ? '' : '1' }, { silent: true })));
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
const TPL = '&{template:ventangle}';
const MAX_DICE = /*@CARD*/;   // 한 번에 굴리는 최대 = 카드에 그리는 주사위 수
const SLOTS = [...Array.from({ length: MAX_DICE }, (_, i) => [`d${i + 1}`, `s${i + 1}`]).flat(), 'kn', 'cf', 'cr', 'lf', 'ln', 'st', 'nm', 'ach'];
const ZEROS = SLOTS.map(k => ` {{${k}=[[0]]}}`).join('');
const minus = n => String(n).replace('-', '−');
const plus = n => (n ? `${n < 0 ? '−' : '+'} ${Math.abs(n)}` : '');
const say = (v, title, info) => startRoll(`${TPL}${fields({ title, who: v.character_name, ...info })}`, r => finishRoll(r.rollId, {}));

// 높은 두 개를 고른다: 합과 고른 자리
const pick = ds => {
  const two = ds.map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
  return { total: two.reduce((s, i) => s + ds[i], 0), two };
};
// 판정 하나. q = 판정의 조건 (리로드가 같은 조건으로 다시 굴릴 수 있게 last_roll 에 남긴다). settle(고른 눈의 합, 1D6) 이 결과를 돌려준다
const cast = (q, info, settle) => startRoll(`${TPL}${ZEROS} {{ds=[[${2 + q.adv}d6]]}} {{fd=[[1d6]]}}${fields({ title: q.title, who: q.who, ...info, mod: q.shown ? signed(q.shown) : '', adv: q.adv || '', plus: plus(q.mod), dice: 1 })}`, r => {
  const ds = [...r.results.ds.dice], { total, two } = pick(ds), out = { ...Object.fromEntries(SLOTS.map(k => [k, 0])), ...settle(total, r.results.fd.result) };
  ds.forEach((d, i) => { out[`d${i + 1}`] = d; out[`s${i + 1}`] = two.includes(i) ? 1 : 2; });
  finishRoll(r.rollId, { ...out, ach: minus(out.ach) });
});
const sub = (q, s) => (q.again ? `${s} · 리로드` : s);

// 카르마 판정: 판정치가 카르마 이상이면 성공. 스페셜이 아니면 카르마 +1. 펌블이면 프라이드 대미지 1D6 (배리어가 있으니 깎지는 않는다)
const karma = q => cast(q, { sub: sub(q, '카르마 판정'), target: q.target, karma: minus(q.target) }, (dice, d6) => {
  const total = dice + q.mod, nm = dice <= q.fumble ? '펌블' : dice >= q.special ? '스페셜' : total >= q.target ? '성공' : '실패', good = nm === '스페셜' || nm === '성공';
  const up = nm === '스페셜' || q.target >= KARMA_MAX ? 0 : 1, credit = good && CREDIT.includes(q.key) ? total - 7 : 0;
  // 다시 굴렸으면 앞 판정에서 오른 만큼 되돌리고 이번 것을 더한다
  getAttrs(['karma', 'karma_base'], v => setAttrs({ karma: String(q.again ? num(v.karma) - q.up + up : q.target + up), last_roll: JSON.stringify({ ...q, up }) }, { silent: true }));
  return { kn: q.target + up, ...(credit > 0 ? { cf: 1, cr: `+${credit}` } : {}), ...(nm === '펌블' ? { lf: 1, ln: `프라이드 대미지 ${d6}점` } : {}), st: good ? 1 : nm === '펌블' ? 2 : 3, nm, ach: total };
});

// 레벨 판정: 상대 판정치보다 높아야 성공 (같으면 둘 다 실패). 상대를 비워 두면 판정치와 대미지만
const level = q => cast(q, { sub: sub(q, '레벨 판정'), level: q.level, foe: minus(q.foe) }, dice => {
  const total = dice + q.mod, has = q.foe !== '', fumble = dice <= q.fumble, special = !fumble && dice >= q.special, win = !fumble && (special || (has && total > q.foe)), gap = !fumble && has && total - q.foe >= GAP;
  const nm = fumble ? '펌블' : special ? '스페셜' : !has ? '판정치' : total > q.foe ? '성공' : total === q.foe ? '같은 값' : '실패';
  const more = [special && '스페셜', q.foeFumble && '상대 펌블', gap && '갭 보너스'].filter(Boolean), hit = q.damage > 0 && (win || (!has && !fumble));
  setAttrs({ last_roll: JSON.stringify(q) }, { silent: true });
  return { ...(hit ? { lf: 1, ln: `${clean(`${q.type} 대미지`)} ${q.damage + more.length * UP}점${more.length ? ` (${more.map(x => `${x} +${UP}`).join(', ')})` : ''}` } : {}), st: win ? 1 : fumble ? 2 : 3, nm, ach: total };
});

// 다음 판정의 칸은 한 번 쓰고 지운다. 어드밴티지는 가진 만큼만 쓴다
const NEXT = { next_advantage: '', next_mod: '', next_target: '', next_ambush: '0', next_foe_fumble: '0' };
const COMMON = ['character_name', 'advantage', 'bs', 'special_mod', ...Object.keys(NEXT)];
const spend = v => {
  const adv = Math.max(0, Math.min(num(v.next_advantage), num(v.advantage), MAX_DICE - 2));
  setAttrs({ ...NEXT, ...(adv ? { advantage: String(num(v.advantage) - adv) } : {}) }, { silent: true });
  return adv;
};
Object.keys(KARMA).forEach(k => on(`clicked:karma${k}`, () => getAttrs([...COMMON, 'karma', 'karma_base', `karma_${k}`], v => {
  const mod = num(v[`karma_${k}`]) + num(v.next_mod);
  karma({ kind: 'karma', key: k, title: `${KARMA[k]} 판정`, who: v.character_name, target: num(text(v.karma) === '' ? v.karma_base : v.karma), mod, shown: mod, adv: spend(v), fumble: FUMBLE + num(v.bs), special: SPECIAL + num(v.special_mod) });
})));
WEAPONS.forEach(n => {
  const w = `weapon${n}_`, keys = [...COMMON, 'level', ...WKEYS.map(k => w + k)];
  on(`clicked:attack${n}`, () => getAttrs(keys, v => {
    const mod = num(v[`${w}mod`]) + num(v.next_mod) + (num(v.next_ambush) ? 2 : 0), lv = num(v.level);
    level({ kind: 'level', title: text(v[`${w}name`]) || `무기 ${n}`, who: v.character_name, level: lv, mod: lv + mod, shown: mod, adv: spend(v), fumble: FUMBLE + num(v.bs), special: SPECIAL + num(v.special_mod) + num(v[`${w}special`]),
      foe: text(v.next_target) === '' ? '' : num(v.next_target), foeFumble: num(v.next_foe_fumble) === 1, type: text(v[`${w}damage_type`]), damage: num(v[`${w}damage`]) });
  }));
  on(`clicked:say${n}`, () => sections([`custom${n}`], ids => {
    const rows = ids[`custom${n}`].map(id => `repeating_custom${n}_${id}_`);
    getAttrs([...keys, ...rows.flatMap(r => [`${r}name`, `${r}effect`])], v => {
      if (!text(v[`${w}name`])) return;
      const parts = rows.filter(r => text(v[`${r}name`])).map(r => [v[`${r}name`], v[`${r}effect`]].map(text).filter(Boolean).join(': '));
      say(v, v[`${w}name`], { sub: '무기', range: v[`${w}range`], damage: [v[`${w}damage_type`], v[`${w}damage`]].map(text).filter(Boolean).join(' '), text: [text(v[`${w}note`]), ...parts].filter(Boolean).join(' / ') });
    });
  }));
});
// 리로드: 1점을 써서 바로 앞 판정을 같은 조건으로 다시 굴린다
on('clicked:reroll', () => getAttrs(['reload', 'last_roll'], v => {
  if (num(v.reload) < 1 || !text(v.last_roll)) return;
  const q = { ...JSON.parse(v.last_roll), again: true };
  setAttrs({ reload: String(num(v.reload) - 1) }, { silent: true });
  (q.kind === 'karma' ? karma : level)(q);
}));

// 파워 · 웨어 · 인맥 · 아이템: 채팅으로
const SAY = { power: ['파워', ['kind']], wear: ['웨어', []], contact: ['인맥', ['kind', 'relation']], item: ['아이템', ['count']] };
Object.entries(SAY).forEach(([sec, [name, keys]]) => onRow(`clicked:repeating_${sec}:say`, sec, ['name', 'effect', ...keys], ['character_name'], (v, row) => {
  if (text(row.name)) say(v, row.name, { sub: name, ...Object.fromEntries(keys.map(k => [k, row[k]])), text: row.effect });
}));
