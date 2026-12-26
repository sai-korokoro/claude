// 모노톤 뮤지엄 RPG 개정판 sheet worker — 보너스 · 전투치표 · 이동 · 방어 수정 · 포인트 최대 · 반복 줄 · 판정 · 대미지 · 징조표 · 이탈능력 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const signed = n => (n < 0 ? `−${-n}` : `+${n}`);

// ── 목록은 build.py 가 채운다. CHECK = 판정에 쓰는 값(전투치 넷 + 능력치), TOTAL = 전투치마다 현재치의 속성 이름
const ABILITY = /*@ABILITY*/;
const CHECK = /*@CHECK*/;
const TOTAL = /*@TOTAL*/;
const SLOTS = /*@SLOTS*/;
const TYPES = /*@TYPES*/;
const OMENS = /*@OMENS*/;
const AB = Object.keys(ABILITY), LINES = Object.keys(TOTAL), C = ['c1', 'c2', 'c3'], SHARED = SLOTS.slice(2), HANDS = SLOTS.slice(0, 2);

// 베이스: 두 능력의 기본치에서. 끝수는 버린다
const bonus = n => Math.floor(n / 3);
const BASE = {
  hit: ['body', 'sense', (a, b) => (bonus(a) + bonus(b)) / 2], dodge: ['sense', 'will', (a, b) => (bonus(a) + bonus(b)) / 2], magic: ['will', 'empathy', (a, b) => (bonus(a) + bonus(b)) / 2], resist: ['empathy', 'sewing', (a, b) => (bonus(a) + bonus(b)) / 2],
  act: ['sense', 'empathy', (a, b) => bonus(a) + bonus(b)], hp: ['body', 'sense', (a, b) => (a + b) / 2 + 10], mp: ['will', 'empathy', (a, b) => (a + b) / 2],
};

// ── 계산하는 칸을 한 번에. 아무것도 안 적은 줄은 비워 두고, 바뀐 칸만 쓴다
const STEPS = /*@STEPS*/;      // HP · MP 막대의 눈금 수
const INPUTS = [...AB, 'class1_level', 'class2_level', 'class3_level', 'detach_base', 'hp', 'mp', 'stock_bonus', ...LINES.flatMap(k => [...C, ...SLOTS].map(x => `${k}_${x}`)), ...[...C, ...SHARED].map(x => `atk_${x}`),
  ...HANDS.flatMap(h => [`${h}_atk`, `${h}_type`]), ...TYPES.flatMap(t => SLOTS.map(s => `def_${t}_${s}`))];
const MADE = ['level', 'detach_rolls', 'hp_bar', 'mp_bar', 'atk_sub', 'move', 'dash', 'stock_max', 'wealth_max', 'dev_count', ...AB.map(k => `${k}_bonus`), ...LINES.flatMap(k => [`${k}_base`, `${k}_sub`, TOTAL[k]]), ...HANDS.flatMap(h => [`${h}_power`, `${h}_label`]), ...TYPES.map(t => `def_${t}`)];
const add = list => (list.every(x => text(x) === '') ? '' : list.reduce((a, x) => a + num(x), 0));
const bar = (now, max) => (num(max) < 1 || num(now) < 1 ? 0 : num(now) >= num(max) ? STEPS : Math.min(STEPS - 1, Math.max(1, Math.round(num(now) / num(max) * STEPS))));
const calc = () => getSectionIDs('deviation', ids => {
  const names = ids.map(id => `repeating_deviation_${id}_name`);
  getAttrs([...INPUTS, ...MADE, ...names], v => {
    const out = {}, blank = k => text(v[k]) === '', cells = (k, list) => list.map(x => v[`${k}_${x}`]);
    AB.forEach(k => { out[`${k}_bonus`] = blank(k) ? '' : bonus(num(v[k])); });
    LINES.forEach(k => {
      const [a, b, f] = BASE[k];
      out[`${k}_base`] = blank(a) && blank(b) ? '' : Math.floor(f(num(v[a]), num(v[b])));
      out[`${k}_sub`] = add([out[`${k}_base`], ...cells(k, C)]);
      out[TOTAL[k]] = add([out[`${k}_sub`], ...cells(k, SLOTS)]);
    });
    out.atk_sub = add(cells('atk', C));
    HANDS.forEach(h => {
      const p = out[`${h}_power`] = add([out.atk_sub, ...cells('atk', SHARED), v[`${h}_atk`]]);
      out[`${h}_label`] = text(`${text(v[`${h}_type`])} ${p === '' ? '' : signed(p)}`);
    });
    TYPES.forEach(t => { out[`def_${t}`] = add(cells(`def_${t}`, SLOTS)); });
    const social = out.social_bonus;
    Object.assign(out, {
      level: add([v.class1_level, v.class2_level, v.class3_level]), detach_rolls: Math.max(0, 8 - Math.floor(num(v.detach_base) / 2)), hp_bar: bar(v.hp, out.hp_max), mp_bar: bar(v.mp, out.mp_max),
      move: out.act === '' ? '' : out.act + 5, dash: out.act === '' ? '' : (out.act + 5) * 2, stock_max: social === '' && blank('stock_bonus') ? '' : num(social) * 10 + 10 + num(v.stock_bonus), wealth_max: social,
      dev_count: `${names.filter(k => !blank(k)).length}개`,
    });
    const set = {};
    Object.entries(out).forEach(([k, x]) => { if (String(v[k] == null ? '' : v[k]) !== String(x)) set[k] = String(x); });
    if (Object.keys(set).length) setAttrs(set, { silent: true });
  });
});
on([...INPUTS, 'repeating_deviation:name'].map(k => `change:${k}`).join(' ') + ' remove:repeating_deviation', calc);

// ── 반복 줄: 새 캐릭터는 이탈능력 · 파트너 · 아이템 세 줄, 특기 다섯 줄로 시작한다
const START = { deviation: 3, partner: 3, skill: 5, item: 3 }, SECTIONS = Object.keys(START);
const fresh = sec => { const r = `repeating_${sec}_${generateRowID()}_`; return { [`${r}name`]: '', ...(sec === 'skill' ? { [`${r}level`]: '1' } : {}) }; };
SECTIONS.forEach(sec => on(`clicked:add${sec}`, () => setAttrs(fresh(sec), { silent: true })));
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  if (num(v.sheet_version) >= 1) { calc(); return; }
  const out = { sheet_version: '1' }, next = i => {
    if (i === SECTIONS.length) { setAttrs(out, { silent: true }, calc); return; }
    getSectionIDs(SECTIONS[i], ids => { if (!ids.length) for (let n = 0; n < START[SECTIONS[i]]; n++) Object.assign(out, fresh(SECTIONS[i])); next(i + 1); });
  };
  next(0);
}));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => text(s).replace(/\s+/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const fields = o => Object.entries(o).map(([k, v]) => field(k, v)).join('');
const TPL = '&{template:monotone}';
const CARD_DICE = /*@CARD*/;   // 카드에 그리는 주사위 수. 넘는 것은 mr 에 숫자로
const SHOWN = Array.from({ length: CARD_DICE }, (_, i) => i);
const ZEROS = [...SHOWN.flatMap(i => [`d${i + 1}`, `s${i + 1}`]), 'mo', 'mr', 'st', 'nm', 'ach'].map(k => ` {{${k}=[[0]]}}`).join('');
const minus = n => String(n).replace('-', '−');
const plus = n => (n ? `${n < 0 ? '−' : '+'} ${Math.abs(n)}` : '');

// 주사위 카드: 굴린 눈을 그리고 done(합) 이 돌려준 결과를 채운다. look = 주사위 모양 (1 보통 · 2 크리티컬 · 3 펌블)
const cast = (v, title, dice, head, tail, done) => startRoll(`${TPL}${ZEROS} {{ds=[[${dice}d6]]}} {{dice=1}}${fields({ title, who: v.character_name, ...head })}${fields(tail)}`, r => {
  const ds = r.results.ds.dice, { look, ...out } = done(ds.reduce((a, d) => a + d, 0));
  SHOWN.forEach(i => { out[`d${i + 1}`] = ds[i] || 0; out[`s${i + 1}`] = ds[i] ? look || 1 : 0; });
  finishRoll(r.rollId, { ...out, mo: Math.max(0, ds.length - CARD_DICE), mr: ds.slice(CARD_DICE).join(', ') || 0 });
});
const say = (v, title, info) => startRoll(`${TPL}${fields({ title, who: v.character_name, ...info })}`, r => finishRoll(r.rollId, {}));

// 판정: 2D6 + 판정치 + 수정. 출목이 크리티컬치(빈칸은 12) 이상이면 크리티컬, 2 이면 펌블. 난이도가 숫자면 성공 · 실패도 적는다. 다음 판정 칸은 한 번 쓰면 지운다
const COMMON = ['character_name', 'mod_check', 'mod_crit'];
const attrOf = k => (ABILITY[k] ? `${k}_bonus` : k);
const check = (v, title, value, info, diff) => {
  const m = num(v.mod_check), crit = num(v.mod_crit) || 12, d = text(diff);
  if (text(v.mod_check) || text(v.mod_crit)) setAttrs({ mod_check: '', mod_crit: '' });
  cast(v, title, 2, { ...info, value: minus(value), mod: m ? signed(m) : '', crit: crit < 12 ? crit : '', diff: d }, { check: 1, plus: plus(value + m) }, sum => {
    const ach = sum + value + m, st = sum >= crit ? 1 : sum <= 2 ? 2 : /^\d+$/.test(d) ? 1 : 0;
    return { st, look: sum >= crit ? 2 : st === 2 ? 3 : 1, nm: sum >= crit ? '크리티컬' : ach >= num(d) ? '성공' : '실패', ach: minus(ach) };
  });
};
Object.keys(CHECK).forEach(k => on(`clicked:r${k}`, () => getAttrs([...COMMON, attrOf(k)], v => check(v, CHECK[k], num(v[attrOf(k)]), {}, ''))));

// 대미지: nD6 + 고정값, 속성을 함께 적는다. 무기는 1D6 + 공격력
const damage = (v, title, type, dice, fixed) => cast(v, title, Math.max(1, dice), {}, { dmg: text(type) || '−', plus: plus(fixed) }, sum => ({ ach: minus(sum + fixed) }));
HANDS.forEach(h => on(`clicked:dmg${h}`, () => getAttrs([...COMMON, `${h}_name`, `${h}_type`, `${h}_power`], v => damage(v, text(v[`${h}_name`]) || '대미지', v[`${h}_type`], 1, num(v[`${h}_power`])))));

// 징조표: 2D6 의 이름만
Object.keys(OMENS).forEach(k => on(`clicked:omen${k}`, () => getAttrs(COMMON, v => cast(v, `징조표 (${OMENS[k][0]})`, 2, {}, { omen: 1 }, sum => ({ nm: OMENS[k][1][sum - 2] })))));

// ── 반복 줄의 단추. 줄 번호는 이벤트 이름에서 찾고, 대소문자는 목록에 있는 것으로 맞춘다
const onRow = (sec, act, names, then) => on(`clicked:repeating_${sec}:${act}`, e => {
  const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i'));
  if (m) getSectionIDs(sec, ids => {
    const id = ids.find(x => x.toLowerCase() === m[1].toLowerCase()), r = `repeating_${sec}_${id}_`;
    if (id) getAttrs([...COMMON, 'detach', ...Object.keys(CHECK).map(attrOf), ...names.map(n => r + n)], v => then(v, Object.fromEntries(names.map(n => [n, v[r + n]]))));
  });
});
const INFO = ['timing', 'target', 'range', 'cost', 'limit'];
const info = (row, keys) => ({ ...Object.fromEntries(keys.map(k => [k, row[k]])), eff: row.effect });

// 이탈능력: 카드를 보내고 박탈치에 코스트를 더한다
onRow('deviation', 'use', ['name', 'timing', 'cost', 'limit', 'effect'], (v, row) => {
  if (!text(row.name)) return;
  const cost = num(row.cost), from = num(v.detach), to = from + cost;
  if (cost) setAttrs({ detach: String(to) });
  say(v, row.name, { ...info(row, ['timing', 'limit']), ...(cost ? { dev: 1, from, to } : {}) });
});
onRow('skill', 'roll', ['name', 'check', 'check_mod', 'difficulty', 'effect', ...INFO], (v, row) => { if (CHECK[row.check]) check(v, text(row.name) || CHECK[row.check], num(v[attrOf(row.check)]) + num(row.check_mod), info(row, INFO), row.difficulty); });
onRow('skill', 'say', ['name', 'effect', ...INFO], (v, row) => { if (text(row.name)) say(v, row.name, info(row, INFO)); });
onRow('skill', 'dmg', ['name', 'dmg_type', 'dmg_dice', 'dmg_bonus'], (v, row) => { if (text(row.dmg_type)) damage(v, text(row.name) || '대미지', row.dmg_type, num(row.dmg_dice), num(row.dmg_bonus)); });
onRow('item', 'say', ['name', 'kind', 'timing', 'count', 'limit', 'effect'], (v, row) => { if (text(row.name)) say(v, row.name, info(row, ['kind', 'timing', 'count', 'limit'])); });
