// 건독 리바이스드 sheet worker — 기본% · 성공률 · 이동력 · 내구력 · 유지 코스트 · CP 관리표 · 판정 · 공격 · 대미지 · 채팅 카드
'use strict';
const text = v => String(v == null ? '' : v).trim();
const num = v => { const n = parseInt(text(v).replace(/[−–]/g, '-').replace(/[,\s±]/g, ''), 10); return isNaN(n) ? 0 : n; };
const blank = (v, ks) => ks.every(k => text(v[k]) === '');
const signed = n => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
const minus = n => String(n).replace('-', '−');
const comma = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
// 바뀐 칸만 쓴다. 쓴 칸은 이벤트를 다시 부르지 않는다
const put = (v, to, then) => { const set = {}; Object.entries(to).forEach(([k, x]) => { if (String(v[k] == null ? '' : v[k]) !== String(x)) set[k] = String(x); }); if (Object.keys(set).length) setAttrs(set, { silent: true }, then); else if (then) then(); };
const range = n => Array.from({ length: n }, (_, i) => i + 1);

// ── 스킬: 계 → [이름, 기초 수정의 배수, 스킬]. 비고에 적은 +10 · -10 은 판정에 더한다
const GROUPS = {
  shoot: ['사격계', { pow: 1, dex: 1, int: 1, sen: 1 }, { handgun: '핸드건', rifle: '라이플', smg: 'SMG', heavy: '중화기', snipe: '저격' }],
  melee: ['격투계', { pow: 3, agi: 1 }, { brawl: '격투', armed: '무기전투', throw: '투척', tough: '강인함' }],
  motion: ['운동계', { agi: 3, pow: 1 }, { athletics: '운동', urban: '시가지행동', field: '국지행동' }],
  percept: ['지각계', { sen: 3, int: 1 }, { aware: '상황파악', sense: '감지', mental: '정신력' }],
  negot: ['교섭계', { cha: 3, int: 1 }, { bargain: '교섭술', psych: '심리학', procure: '조달' }],
  culture: ['교양계', { int: 3, cha: 1 }, { tactics: '전술', info: '정보처리', survival: '서바이벌', knowledge: '지식', language: '언어', art: '예술' }],
  tech: ['기술계', { dex: 3, int: 1 }, { sleight: '손감각', mechanic: '메카닉', explosive: '폭발물', medical: '의료', comm: '통신', drive: '조종' }],
};
const SKILL = {}, KEY = {};   // 스킬 속성 → { 계, 이름 } · 이름 → 스킬 속성
Object.entries(GROUPS).forEach(([g, [, , list]]) => Object.entries(list).forEach(([k, name]) => { SKILL[k] = { g, name }; KEY[name] = k; }));
const ABILITY = ['pow', 'dex', 'agi', 'int', 'sen', 'cha', 'con'];
const NOW = ABILITY.filter(k => k !== 'con').map(k => `${k}_now`);
const MODS = Object.keys(GROUPS).flatMap(g => [`${g}_main`, `${g}_sub`]);
const STAT = [...ABILITY, ...NOW, ...MODS, ...Object.keys(SKILL).flatMap(k => [`sk_${k}`, `sk_${k}_note`]), 'cp_mod'];

const ability = (v, k) => num(text(v[`${k}_now`]) === '' ? v[k] : v[`${k}_now`]);   // 현재 칸이 있으면 그것으로
const base = (v, g) => Object.entries(GROUPS[g][1]).reduce((a, [k, m]) => a + ability(v, k) * m, 0);
const groupRate = (v, g) => num(v[`${g}_main`]) + num(v[`${g}_sub`]) + base(v, g);
const level = (v, k) => num(v[`sk_${k}`]);
const rate = (v, k) => groupRate(v, SKILL[k].g) + level(v, k) * 10;
const note = (v, k) => (text(v[`sk_${k}_note`]).replace(/[−–]/g, '-').match(/[+-]\s*\d+/g) || []).reduce((a, x) => a + num(x), 0);
const byCp = k => ['shoot', 'melee', 'motion'].includes(SKILL[k].g) && k !== 'tough';   // CP 틀 벗어남은 강인함에는 안 걸린다
const extras = (v, k) => [['비고', note(v, k)], ['CP', byCp(k) ? num(v.cp_mod) : 0]].filter(x => x[1]);
const sum = list => list.reduce((a, x) => a + x[1], 0);

// 거리 수정 칸: 앞 숫자가 수정, 괄호 안은 조준기를 쓸 때 더하는 값. 비었거나 × 면 쏘지 못한다
const reach = t => { t = text(t).replace(/[−–]/g, '-'); const m = /^[^(\d]*?([+-]?\d+)/.exec(t), p = /\(\s*([+-]?\d+)/.exec(t); return m ? [num(m[1]), p ? num(p[1]) : null] : null; };

// ── 표시 계산: 기본% · 성공률 · 이동력 · 내구력 최대 · 무장의 명중률과 관통력. 능력치를 안 적었으면 비워 둔다
const FIXED = ['vw1_', 'vw2_'];
const WCALC = ['skill', 'pen', 'm0', 'm1', 'm2', 'm3'], WOUT = ['r0', 'r1', 'r2', 'r3', 'q0', 'q1', 'q2', 'q3', 'pent'];
const OUT = [...Object.keys(GROUPS).flatMap(g => [`${g}_base`, `${g}_rate`]), ...Object.keys(SKILL).map(k => `rt_${k}`), 'move', 'move_slow', 'move_full', 'hp_max'];
const calc = () => getSectionIDs('weapons', ids => {
  const W = [...ids.map(id => `repeating_weapons_${id}_`), ...FIXED];
  getAttrs([...STAT, ...OUT, ...W.flatMap(p => [...WCALC, ...WOUT].map(k => p + k))], v => {
    const to = {};
    Object.entries(GROUPS).forEach(([g, [, mul, list]]) => {
      const none = blank(v, Object.keys(mul).flatMap(k => [k, `${k}_now`])), empty = none && blank(v, [`${g}_main`, `${g}_sub`]);
      to[`${g}_base`] = none ? '' : base(v, g); to[`${g}_rate`] = empty ? '' : groupRate(v, g);
      Object.keys(list).forEach(k => { to[`rt_${k}`] = empty && !level(v, k) ? '' : rate(v, k); });
    });
    const still = blank(v, ['agi', 'agi_now', 'sk_athletics']), mv = ability(v, 'agi') + level(v, 'athletics');
    Object.assign(to, { move: still ? '' : mv, move_slow: still ? '' : Math.ceil(mv / 2), move_full: still ? '' : mv * 2 + 20, hp_max: blank(v, ['pow', 'pow_now', 'con']) ? '' : (ability(v, 'pow') + num(v.con)) * 3 });
    W.forEach(p => {
      const k = KEY[v[`${p}skill`]], all = k ? rate(v, k) + sum(extras(v, k)) : 0;
      [0, 1, 2, 3].forEach(i => { const m = k && reach(v[`${p}m${i}`]); to[`${p}r${i}`] = m ? all + m[0] : ''; to[`${p}q${i}`] = m && m[1] !== null ? all + m[0] + m[1] : ''; });
      to[`${p}pent`] = k && text(v[`${p}pen`]) !== '' ? num(v[`${p}pen`]) + level(v, k) : '';
    });
    put(v, to);
  });
});
on([...STAT.filter(k => k !== 'cp_mod').map(k => `change:${k}`), ...WCALC.flatMap(k => [`change:repeating_weapons:${k}`, ...FIXED.map(p => `change:${p}${k}`)]), 'sheet:opened'].join(' '), calc);

// ── NPC 개별 스킬 = 기본% + LV × 10
const NSLOT = Object.keys(GROUPS).flatMap(g => [1, 2, 3].map(i => [g, `n_${g}${i}_`]));
const npcRate = (v, g, p) => num(v[`n_${g}`]) + num(v[`${p}lv`]) * 10;
const NCALC = [...Object.keys(GROUPS).map(g => `n_${g}`), ...NSLOT.flatMap(([, p]) => [`${p}s`, `${p}lv`])];
on([...NCALC.map(k => `change:${k}`), 'sheet:opened'].join(' '), () => getAttrs([...NCALC, ...NSLOT.map(([, p]) => `${p}r`)], v => put(v, Object.fromEntries(NSLOT.map(([g, p]) => [`${p}r`, text(v[`${p}s`]) === '' ? '' : npcRate(v, g, p)])))));

// ── 유지 코스트 합계. 차량은 가격의 1% 와 개조
const COSTS = { upkeep_total: ['life_cost', ...range(16).map(i => `upkeep${i}_cost`)], convert_total: ['v_price', ...range(9).map(i => `convert${i}_cost`)] };
on([...Object.values(COSTS).flat().map(k => `change:${k}`), 'sheet:opened'].join(' '), () => getAttrs([...Object.keys(COSTS), 'v_cost', ...Object.values(COSTS).flat()], v => {
  const one = Math.floor(num(v.v_price) / 100), show = n => (n ? comma(n) : ''), add = (ks, n) => ks.reduce((a, k) => a + num(v[k]), n);
  put(v, { v_cost: show(one), upkeep_total: show(add(COSTS.upkeep_total, 0)), convert_total: show(add(COSTS.convert_total.slice(1), one)) });
}));

// ════════ CP 관리표 ════════
// 아이템마다 칸 하나(at)에 「gm r03 c05 h02 w03 out sel」을 적고 CSS 가 그 글로 덩이를 놓는다. gm = 큰 표, gb = 백팩, out = 틀 밖, sel = 집은 것
const PACK = { 소: [3, 2], 중: [3, 3], 대: [4, 4] };
const step = (list, n) => list[Math.max(0, Math.min(10, n))];
const LISTS = {
  i: { pack: 'backpack', need: ['pow', 'pow_now', 'con', 'backpack', 'cp_mod', 'cp_text'], frame: v => [step([0, 1, 2, 2, 2, 3, 3, 4, 4, 5, 5], ability(v, 'pow')), step([0, 1, 2, 3, 4, 5, 6, 7, 7, 8, 8], num(v.con))] },
  j: { pack: 'v_backpack', need: ['v_load', 'v_backpack'], frame: v => {   // 1VCP = 5×10, 0.5VCP = 5×5. 「5×10」처럼 적어도 된다
    const n = /([\d.]+)\s*V/i.exec(text(v.v_load)), x = /(\d+)\s*[×xX*]\s*(\d+)/.exec(text(v.v_load)), cap = k => Math.min(10, k);
    return n ? (Number(n[1]) <= 0 ? [0, 0] : Number(n[1]) <= .5 ? [5, 5] : [cap(Math.ceil(Number(n[1])) * 5), 10]) : x ? [cap(num(x[1])), cap(num(x[2]))] : [0, 0]; } },
};
const two = n => String(n).padStart(2, '0');
const token = (t, k) => num((new RegExp(`${k}(\\d\\d)`).exec(t) || [])[1]);
// 표를 읽고 edit 로 고친 뒤 바뀐 칸만 쓴다
const grid = (l, edit) => {
  const L = LISTS[l], names = range(26).flatMap(n => [`${l}${n}_w`, `${l}${n}_s`, `${l}${n}_loc`, `${l}${n}_at`]);
  getAttrs([...names, ...L.need, `${l}_pick`, `${l}_fm`, `${l}_fb`], v => {
    const frame = { m: L.frame(v), b: PACK[v[L.pack]] || [0, 0] }, size = { m: [10, 10], b: frame.b };
    const all = range(26).map(n => { const at = text(v[`${l}${n}_at`]), box = (/^g([mb])/.exec(at) || [])[1] || ''; return { n, w: num(v[`${l}${n}_w`]), s: num(v[`${l}${n}_s`]), loc: text(v[`${l}${n}_loc`]), box, r: token(at, 'r'), c: token(at, 'c') }; });
    const T = { all, frame, pick: num(v[`${l}_pick`]), to: {}, l };
    T.free = (x, box, r, c) => r > 0 && c > 0 && x.w > 0 && x.s > 0 && r + x.w - 1 <= size[box][0] && c + x.s - 1 <= size[box][1] && !all.some(y => y !== x && y.box === box && r < y.r + y.w && y.r < r + x.w && c < y.c + y.s && y.c < c + x.s);
    // 틀에서 덜 벗어나는 자리 가운데 맨 앞에 넣는다. 자리가 없으면 표에서 뺀다
    T.place = (x, box) => {
      let best = null; x.box = '';
      range(size[box][0]).forEach(r => range(size[box][1]).forEach(c => { if (T.free(x, box, r, c)) { const o = Math.max(0, r + x.w - 1 - frame[box][0]) + Math.max(0, c + x.s - 1 - frame[box][1]); if (!best || o < best[0]) best = [o, r, c]; } }));
      if (best) Object.assign(x, { box, r: best[1], c: best[2] });
    };
    T.check = x => { if (x.box && !T.free(x, x.box, x.r, x.c)) T.place(x, x.box); };
    edit(T);
    if (T.pick && !(all[T.pick - 1] || {}).box) T.pick = 0;
    const fm = f => (f[0] && f[1] ? `h${two(f[0])} w${two(f[1])}` : ''), to = { ...T.to, [`${l}_pick`]: T.pick || '', [`${l}_fm`]: fm(frame.m), [`${l}_fb`]: fm(frame.b) };
    const over = x => [Math.max(0, x.r + x.w - 1 - frame[x.box][0]), Math.max(0, x.c + x.s - 1 - frame[x.box][1])];
    all.forEach(x => { to[`${l}${x.n}_at`] = !x.box ? '' : `g${x.box} r${two(x.r)} c${two(x.c)} h${two(x.w)} w${two(x.s)}${over(x).some(Boolean) ? ' out' : ''}${T.pick === x.n ? ' sel' : ''}`; });
    if (l !== 'i') return put(v, to);
    const out = all.filter(x => x.box === 'm').map(over), cp = -10 * (Math.max(0, ...out.map(o => o[0])) + Math.max(0, ...out.map(o => o[1])));   // 벗어난 줄마다 -10%
    Object.assign(to, { cp_mod: cp, cp_text: cp ? `−${-cp}%` : '±0%' });
    return put(v, to, num(v.cp_mod) === cp ? null : calc);
  });
};
const inPack = x => /백팩/.test(x.loc);
Object.keys(LISTS).forEach(l => {
  on([...LISTS[l].need.filter(k => !/^cp_/.test(k)).map(k => `change:${k}`), 'sheet:opened'].join(' '), () => grid(l, T => T.all.forEach(T.check)));
  range(26).forEach(n => {
    const x = T => T.all[n - 1];
    on(`change:${l}${n}_w change:${l}${n}_s`, () => grid(l, T => T.check(x(T))));
    if (l === 'i') on(`change:i${n}_loc`, () => grid(l, T => { const box = inPack(x(T)) ? 'b' : 'm'; if (x(T).box && x(T).box !== box) T.place(x(T), box); }));
    on(`clicked:${l}put${n}`, () => grid(l, T => { T.pick = 0; if (x(T).box) x(T).box = ''; else T.place(x(T), inPack(x(T)) ? 'b' : 'm'); }));
    on(`clicked:${l}pick${n}`, () => grid(l, T => { T.pick = T.pick === n ? 0 : n; }));
  });
  // 덩이를 집은 뒤 칸을 누르면 그 칸이 왼쪽 위가 되게 옮긴다. 백팩과 큰 표 사이를 옮기면 보관장소도 따라간다
  [['m', 10], ['b', 4]].forEach(([box, n]) => range(n).forEach(r => range(n).forEach(c => on(`clicked:${l}${box}${two(r)}${two(c)}`, () => grid(l, T => {
    const x = T.all[T.pick - 1]; if (!x || !T.free(x, box, r, c)) return;
    if (l === 'i' && x.box !== box) T.to[`i${x.n}_loc`] = box === 'b' ? '백팩' : '';
    Object.assign(x, { box, r, c }); T.pick = 0;
  })))));
});

// ── 반복 줄: 새 캐릭터는 공식 시트처럼 무장 둘
const newRow = () => ({ [`repeating_weapons_${generateRowID()}_name`]: '' });
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if (num(v.sheet_version) < 1) getSectionIDs('weapons', ids => setAttrs({ sheet_version: 1, ...(ids.length ? {} : { ...newRow(), ...newRow() }) }, { silent: true })); }));
on('clicked:addweapon', () => setAttrs(newRow()));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => text(s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const roll = (k, x) => ` {{${k}=[[${x}]]}}`;
const zeros = ks => ks.map(k => roll(k, 0)).join('');
const TPL = '&{template:gundog}';
const line = s => text(s).replace(/\s+/g, ' ');   // 이름 칸에 친 줄바꿈은 빈칸으로
const head = (title, who) => field('title', line(title)) + field('who', line(who));
const info = list => list.filter(([, x]) => text(x) !== '').slice(0, 8).map(([k, x], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, x)).join('');
const link = (k, label, act) => ` {{${k}=[${label}](~@{character_id}|${act})}}`;

// 쓰는 무장이 사격 · 격투 · 투척 가운데 무엇인가 (펌블표 · 대미지 페널티표를 고른다)
const kind = s => (s === '투척' || s === '폭발물' ? 'throw' : s === '격투' || s === '무기전투' ? 'melee' : 'shoot');
const npcKind = mode => (/\d|단발|점사|연사|액션/.test(text(mode)) ? 'shoot' : 'melee');
const FUMBLE = { shoot: '사격 펌블표', melee: '격투 펌블표', throw: '투척 펌블표' };
const PENALTY = { shoot: '사격 대미지 페널티표', melee: '격투 대미지 페널티표', any: '범용 대미지 페널티표' };
const DICE = /(\d+)\s*D\s*6?\s*(?:([+\-−–])\s*(\d+))?/i;

// 다음 판정의 수정을 읽고 지운다
const COMMON = ['character_name', 'n_name', 'mod_rate', 'mod_mode'];
const takeMods = v => { const m = num(v.mod_rate), two9 = v.mod_mode === '2', set = {}; if (text(v.mod_rate) !== '') set.mod_rate = ''; if (two9) set.mod_mode = '1'; if (Object.keys(set).length) setAttrs(set); return [m, two9]; };

// 판정. o: title · who · rate · lv · adds [[이름, 수정]] · first [이름, 값] · ach [이름, 달성치 수정] · weapon { pen, nd, pd, acts, fum, kind } · hideLv
// 01 = 배어리(늘 성공), 00 = 펌블(무장은 신뢰성이 99 면 99 부터), 성공하고 1의 자리가 0 이면 크리티컬(달성치 20 + LV)
const check = (v, o) => {
  const [md, two9] = takeMods(v), adds = [...(o.adds || []), ['수정', md]].filter(x => x[1]), extra = o.ach ? num(o.ach[1]) : 0, W = o.weapon;
  if (two9 && !W) {   // 달성치 판정: 2D9 + LV, 성공률 수정은 10 의 자리로 (−20% → −2)
    const m = Math.trunc(sum(adds) / 10);
    startRoll(`${TPL}${zeros(['a', 'b', 'ach'])}${roll('ds', '2d10')}${head(o.title, o.who)}${info([['LV', o.lv], ...(m ? [['수정', signed(m)]] : []), ...(extra ? [[o.ach[0], signed(extra)]] : [])])} {{two=달성치}}`, r => {
      const [a, b] = r.results.ds.dice.map(d => d % 10); finishRoll(r.rollId, { a, b, ach: minus(a + b + o.lv + m + extra) });
    });
    return;
  }
  const goal = o.rate + sum(adds), fum = W ? num((/\d+/.exec(text(W.rel)) || [])[0]) || 100 : 100;
  const kv = [...(o.first ? [o.first] : []), ['성공률', `${minus(goal)}%`], ...adds.map(([k, n]) => [k, signed(n)]), ...(o.hideLv ? [] : [['LV', o.lv]]), ...(extra ? [[o.ach[0], signed(extra)]] : [])];
  let go = '';
  if (W) {
    const has = t => DICE.test(text(t));
    go = ` {{pen=${signed(W.pen).replace(/^(.)/, '$1 ')}}}${has(W.nd) ? link('nd', '비관통D', `${W.acts}nd`) + field('ndt', W.nd) : ''}${has(W.pd) ? link('pd', '관통D', `${W.acts}pd`) + field('pdt', W.pd) + link('pc', '관통D', `${W.acts}pd`) + field('pct', `${text(W.pd)} +1D6`) : ''}${link('fb', FUMBLE[W.kind], `f${W.kind}`)}${field('fbn', FUMBLE[W.kind])}`;
  }
  startRoll(`${TPL}${zeros(['a', 'b', 'st', 'res', 'ach', 'tot', 'btn'])}${roll('ds', '1d100')}${head(o.title, o.who)}${info(kv)} {{chk=1}}${go}`, r => {
    const d = r.results.ds.dice[0], a = Math.floor(d / 10) % 10, b = d % 10, bare = d === 1, fumble = !bare && d >= fum, ok = bare || (!fumble && d <= goal), crit = ok && !bare && b === 0;
    const ach = (crit ? 20 : a + b) + o.lv + extra, hit = W && ok, pd = W && DICE.test(text(W.pd)), nd = W && DICE.test(text(W.nd));
    if (hit && crit && pd) getAttrs(['mod_dmg'], x => setAttrs({ mod_dmg: String(num(x.mod_dmg) + 1) }));   // 크리티컬은 다음 대미지에 +1D6
    finishRoll(r.rollId, { a, b, st: crit ? 2 : ok ? 1 : 0, res: bare ? 4 : fumble ? 3 : crit ? 2 : ok ? 1 : 0, ach: minus(ach), tot: minus(ach + (W ? W.pen : 0)), btn: W && fumble ? 3 : !hit ? 0 : crit ? (pd ? 2 : 0) : nd || pd ? 1 : 0 });
  });
};

// 스킬 판정 · 차량 조종 판정
const skill = (k, more, make) => () => getAttrs([...COMMON, ...STAT, ...more], v => { const o = make ? make(v) : {}; check(v, { title: SKILL[k].name, who: v.character_name, rate: rate(v, k), lv: level(v, k), ach: o.ach, adds: [...extras(v, k), ...(o.adds || [])] }); });
Object.keys(SKILL).forEach(k => on(`clicked:r${k}`, skill(k, [])));
const VEHICLE = ['v_handling', 'v_limit', 'v_speed'];
[['vhandling', null], ['vlimit', ['제한 스피드', 'v_limit']], ['vspeed', ['일반 스피드', 'v_speed']]].forEach(([act, s]) => on(`clicked:${act}`, skill('drive', VEHICLE, v => ({ adds: [['조작성', num(v.v_handling)]], ach: s && [s[0], v[s[1]]] }))));

// ── 공격: p = 무장 칸 앞머리, acts = 대미지 단추 앞머리, i = 거리, bracket = 괄호 안 수정까지
const RANGE = ['지근거리', '근거리', '중거리', '장거리'];
const WROLL = ['name', 'mode', 'rel', 'pen', 'nd', 'pd', 'm0', 'm1', 'm2', 'm3'];
const attack = (p, acts, i, bracket) => getAttrs([...COMMON, ...STAT, `${p}skill`, ...WROLL.map(k => p + k)], v => {
  const s = v[`${p}skill`], k = KEY[s], m = reach(v[`${p}m${i}`]); if (!k || !m) return;
  const far = m[0] + (bracket ? num(m[1]) : 0);
  check(v, { title: text(v[`${p}name`]) || s, who: v.character_name, first: [RANGE[i], signed(far)], rate: rate(v, k) + far, lv: level(v, k), adds: extras(v, k), weapon: { rel: v[`${p}rel`], pen: num(v[`${p}pen`]), nd: v[`${p}nd`], pd: v[`${p}pd`], acts, kind: kind(s) } });
});
// NPC 의 명중률은 카드에 적힌 그대로. LV 는 따로 없다
const npcAttack = (p, acts, i) => getAttrs([...COMMON, ...WROLL.map(k => p + k)], v => {
  const m = reach(v[`${p}m${i}`]); if (!m) return;
  check(v, { title: text(v[`${p}name`]) || RANGE[i], who: v.n_name, first: ['거리', RANGE[i]], rate: m[0], lv: 0, hideLv: true, weapon: { rel: v[`${p}rel`], pen: num(v[`${p}pen`]), nd: v[`${p}nd`], pd: v[`${p}pd`], acts, kind: npcKind(v[`${p}mode`]) } });
});

// ── 대미지: 10 이상이면 대미지 페널티표 단추. 비관통이면 표에 +5
const CARD_DICE = 12;   // 카드에 그리는 주사위 수 (build.py 와 같게). 넘는 것은 mr 에 숫자로
const SHOWN = range(CARD_DICE);
const damage = (p, which, npc) => getAttrs(['character_name', 'n_name', 'mod_dmg', `${p}skill`, `${p}name`, `${p}mode`, p + which], v => {
  const m = DICE.exec(text(v[p + which])); if (!m) return;
  const more = num(v.mod_dmg), n = Math.max(1, num(m[1]) + more), plus = m[3] ? (m[2] === '+' ? 1 : -1) * num(m[3]) : 0, thrust = which === 'nd', s = v[`${p}skill`], k = npc ? npcKind(v[`${p}mode`]) : kind(s);
  const t = !npc && s === '폭발물' ? 'any' : k === 'shoot' ? 'shoot' : 'melee';
  if (text(v.mod_dmg) !== '') setAttrs({ mod_dmg: '' });
  startRoll(`${TPL}${zeros([...SHOWN.map(i => `d${i}`), 'mo', 'mr', 'dt', 'btn'])}${roll('ds', `${n}d6`)}${head(text(v[`${p}name`]) || '대미지', npc ? v.n_name : v.character_name)}${info([[thrust ? '비관통D' : '관통D', v[p + which]], ...(more ? [['대미지 보너스', `${signed(more)}D6`]] : [])])} {{dmg=1}}${link('tb', PENALTY[t], `t${t}${thrust ? 'n' : ''}`)}${field('tbn', PENALTY[t])}${field('tbt', thrust ? '2D9+5' : '2D9')}`, r => {
    const ds = r.results.ds.dice, dt = Math.max(0, ds.reduce((a, d) => a + d, 0) + plus);
    finishRoll(r.rollId, { ...Object.fromEntries(SHOWN.map(i => [`d${i}`, ds[i - 1] || 0])), mo: Math.max(0, ds.length - CARD_DICE), mr: ds.slice(CARD_DICE).join(', ') || 0, dt, btn: dt >= 10 ? 4 : 0 });
  });
});

// ── 표: 2D9 (0~9 둘의 합) 숫자까지. 결과는 룰북에서 찾는다
const table = (title, plus) => startRoll(`${TPL}${zeros(['a', 'b', 'ach'])}${roll('ds', '2d10')}${head(title, '')}${info(plus ? [['비관통D', signed(plus)]] : [])} {{two=결과}}`, r => { const [a, b] = r.results.ds.dice.map(d => d % 10); finishRoll(r.rollId, { a, b, ach: a + b + plus }); });
Object.entries(FUMBLE).forEach(([k, t]) => on(`clicked:f${k}`, () => table(t, 0)));
Object.entries(PENALTY).forEach(([k, t]) => { on(`clicked:t${k}`, () => table(t, 0)); on(`clicked:t${k}n`, () => table(t, 5)); });

// ── 무장 단추 잇기: 반복 줄 · 차량 둘 · NPC 셋. 반복 줄 이름은 목록에서 다시 찾아 대소문자를 맞춘다 (채팅 단추 주소에 쓴다)
const row = (e, then) => { const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(/repeating_weapons_([^_\s]+)_/i); if (m) getSectionIDs('weapons', ids => { const id = ids.find(x => x.toLowerCase() === m[1].toLowerCase()); if (id) then(`repeating_weapons_${id}_`); }); };
[0, 1, 2, 3].forEach(i => {
  [['h', false], ['k', true]].forEach(([b, bracket]) => {
    on(`clicked:repeating_weapons:${b}${i}`, e => row(e, p => attack(p, p, i, bracket)));
    [['vx', 'vw1_'], ['vy', 'vw2_']].forEach(([a, p]) => on(`clicked:${a}${b}${i}`, () => attack(p, a, i, bracket)));
  });
  [1, 2, 3].forEach(n => on(`clicked:nw${n}h${i}`, () => npcAttack(`nw${n}_`, `nw${n}`, i)));
});
['nd', 'pd'].forEach(d => {
  on(`clicked:repeating_weapons:${d}`, e => row(e, p => damage(p, d, false)));
  [['vx', 'vw1_'], ['vy', 'vw2_']].forEach(([a, p]) => on(`clicked:${a}${d}`, () => damage(p, d, false)));
  [1, 2, 3].forEach(n => on(`clicked:nw${n}${d}`, () => damage(`nw${n}_`, d, true)));
});

// ── NPC 판정: 기본% · 개별 스킬 · 전술 넷
const npcCheck = (title, need, make) => () => getAttrs([...COMMON, ...need], v => { const o = make(v); if (o) check(v, { title: title || o.title, who: v.n_name, rate: o.rate, lv: o.lv }); });
Object.entries(GROUPS).forEach(([g, [name, , list]]) => {
  on(`clicked:nb${g}`, npcCheck(name, [`n_${g}`], v => ({ rate: num(v[`n_${g}`]), lv: 0 })));
  [1, 2, 3].forEach(i => { const p = `n_${g}${i}_`; on(`clicked:ns${g}${i}`, npcCheck('', [`n_${g}`, `${p}s`, `${p}lv`], v => (text(v[`${p}s`]) === '' ? null : { title: v[`${p}s`], rate: npcRate(v, g, p), lv: num(v[`${p}lv`]) }))); });
  Object.entries(list).filter(([k]) => ['tactics', 'aware', 'tough', 'mental'].includes(k)).forEach(([k, t]) => on(`clicked:nq${k}`, npcCheck(t, [`n_q${k}`, ...[1, 2, 3].flatMap(i => [`n_${g}${i}_s`, `n_${g}${i}_lv`])], v => {   // LV 는 개별 스킬 칸에 있으면 그것
    const i = [1, 2, 3].find(x => v[`n_${g}${x}_s`] === t); return { rate: num(v[`n_q${k}`]), lv: i ? num(v[`n_${g}${i}_lv`]) : 0 }; })));
});

// ── 클래스 아츠: 카드를 보내고 사용함에 체크
range(8).forEach(i => on(`clicked:art${i}`, () => getAttrs(['character_name', `art${i}_name`, `art${i}_effect`], v => {
  if (blank(v, [`art${i}_name`, `art${i}_effect`])) return;
  setAttrs({ [`art${i}_used`]: '1' });
  startRoll(`${TPL}${head(text(v[`art${i}_name`]) || '클래스 아츠', v.character_name)}${field('eff', v[`art${i}_effect`])}`, r => finishRoll(r.rollId, {}));
})));
