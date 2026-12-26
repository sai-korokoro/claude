// 취록의 플로리아 sheet worker — 목표치 계산 · 굴림 · 대미지 칸. 바탕: darkdaysdrive/roll20 의 worker.js
'use strict';

const AB = { body: '육체', mind: '정신', knack: '요령', wisdom: '지혜' };
const seq = n => Array.from({ length: n }, (_, i) => i + 1);
const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
// 능력치 둘의 합 (둘 다 비었으면 null — 목표치 없음)
const pair = (v, a, b) => (num(v[a]) == null && num(v[b]) == null ? null : (num(v[a]) || 0) + (num(v[b]) || 0));
const castStat = v => (['knack', 'body', 'wisdom'].includes(v.cast_stat) ? v.cast_stat : 'knack');

// ── 목표치 표시: 탐색 판정【요령】+【지혜】, 마법 행사 판정【정신】+【매직 스타일의 능력치】
const TKEYS = [...Object.keys(AB), 'cast_stat'];
const calcTargets = () => getAttrs([...TKEYS, 't_look', 't_cast'], v => {
  const out = { t_look: pair(v, 'knack', 'wisdom'), t_cast: pair(v, 'mind', castStat(v)) }, set = {};
  Object.entries(out).forEach(([k, n]) => { const s = n == null ? '' : String(n); if (s !== String(v[k] || '')) set[k] = s; });
  if (Object.keys(set).length) setAttrs(set, { silent: true });
});
on([...TKEYS.map(k => `change:${k}`), 'sheet:opened'].join(' '), calcTargets);
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if (num(v.sheet_version) !== 1) setAttrs({ sheet_version: 1 }, { silent: true }); }));

// ── 생명점: 최대치는 캐릭터 10 · 에너미 20. 시트 종류를 바꿀 때 가득 차 있었으면 새 최대치로
on('change:sheet_type', () => getAttrs(['sheet_type', 'hp', 'hp_max'], v => {
  const max = v.sheet_type === 'en' ? 20 : v.sheet_type === 'mob' ? null : 10;
  if (max == null || num(v.hp_max) === max) return;
  setAttrs({ hp_max: max, hp: num(v.hp) === num(v.hp_max) ? max : Math.min(num(v.hp) || 0, max) });
}));
// 누른 숫자부터 위를 지운다. 이미 지운 숫자를 누르면 그 숫자까지 되살린다
[['', 'hp', 20], ['m1', 'm1_hp', 5], ['m2', 'm2_hp', 5]].forEach(([b, key, top]) => seq(top).forEach(n => on(`clicked:${b}hp${n}`, () => getAttrs([key], v => {
  setAttrs({ [key]: n <= (num(v[key]) || 0) ? n - 1 : n });
}))));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다. 공개: roll_display_to 가 "/w gm " 이면 GM 에게 귓속말

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const head = v => `${String(v.roll_display_to || '').trim() ? '/w gm ' : ''}&{template:floria}`;
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
const sgn = n => (n > 0 ? `+${n}` : String(n));
const text = r => field('line', [['코스트', r.cost], ['진영', r.camp], ['타이밍', r.timing]].filter(x => String(x[1] || '').trim()).map(x => x.join(' ')).join(' / ')) + field('eff', r.eff);

// 판정: 2D6 합이 목표치 이하면 성공, 1 · 1 은 펌블로 늘 실패. ok = 1 성공 · 2 펌블 · 3 실패 · 0 목표치 없음
const judge = (v, title, goal, sub, info = {}) => post(`${head(v)} {{ok=[[0]]}} {{total=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}}`
  + field('title', title) + text(info) + field('sub', [sub, goal != null && `목표치 ${goal}`].filter(Boolean).join(' ')), R => {
  const n = R.d1.result + R.d2.result;
  return { total: n, ok: n === 2 ? 2 : goal == null ? 0 : n <= goal ? 1 : 3 };
});
const press = (btn, keys, cb) => on(`clicked:${btn}`, () => getAttrs(['roll_display_to', ...keys], cb));

press('look', ['knack', 'wisdom'], v => judge(v, '탐색 판정', pair(v, 'knack', 'wisdom'), '【요령】+【지혜】'));
press('deed', [...Object.keys(AB), 'act_a', 'act_b', 'act_mod'], v => {
  const a = AB[v.act_a] ? v.act_a : 'body', b = AB[v.act_b] ? v.act_b : 'mind', m = num(v.act_mod) || 0, t = pair(v, a, b);
  judge(v, '행위 판정', t == null ? null : t + m, `【${AB[a]}】+【${AB[b]}】${m ? sgn(m) : ''}`);
});
press('heal', [], v => post(`${head(v)} {{n1=[[1d6]]}}${field('title', '생명점 회복')}`));

// 마법 행사 판정: 캐릭터 = 능력치 합, 에너미 = 위험도
const cast = (v, title, info) => judge(v, title || '마법 행사 판정', pair(v, 'mind', castStat(v)), `【정신】+【${AB[castStat(v)]}】`, info);
press('cast', TKEYS, v => cast(v));
press('risk', ['risk'], v => judge(v, '마법 행사 판정', num(v.risk), '【위험도】'));
['m1', 'm2'].forEach(k => press(`${k}cast`, [`${k}_name`, `${k}_risk`], v => judge(v, [v[`${k}_name`], '마법 행사 판정'].filter(Boolean).join(' '), num(v[`${k}_risk`]), '【위험도】')));

// 스킬 · 마법 줄: 주사위 = 그 마법의 마법 행사 판정, 말풍선 = 채팅에 출력
const BASIC = { name: '기본 마법', cost: '△1 또는 □1', camp: '어디라도', eff: '대상 하나 · 대미지 1점' };
const keysOf = p => ['name', 'cost', 'camp', 'timing', 'effect'].map(x => `${p}_${x}`);
const rowOf = (v, p) => (p === 'mg1' ? BASIC : { name: v[`${p}_name`], cost: v[`${p}_cost`], camp: v[`${p}_camp`], timing: v[`${p}_timing`], eff: v[`${p}_effect`] });
const say = (btn, p, blank) => press(btn, keysOf(p), v => { const r = rowOf(v, p); post(head(v) + field('title', r.name || blank) + text(r)); });
seq(4).forEach(i => say(`sko${i}`, `sk${i}`, '스킬'));
seq(5).forEach(i => { say(`mgo${i}`, `mg${i}`, '마법'); press(`mgc${i}`, [...TKEYS, ...keysOf(`mg${i}`)], v => { const r = rowOf(v, `mg${i}`); cast(v, r.name, r); }); });
seq(8).forEach(i => { say(`foeo${i}`, `foe${i}`, '스킬 · 마법'); press(`foec${i}`, ['risk', ...keysOf(`foe${i}`)], v => { const r = rowOf(v, `foe${i}`); judge(v, r.name || '마법 행사 판정', num(v.risk), '【위험도】', r); }); });

// ════════ 마법맥 캔버스 — 대미지 칸 ════════
// 굴리면 후보(cand)만 뜨고, 밀기는 후보를 모두 같은 방향으로 1칸 옮긴다. 「확정」이 칸을 칠한다.
// 칸 <k>_<세로>x<가로>, 후보 <k>_cand = "세로.가로,…" (캔버스 밖도 그대로 적어 되밀 수 있게), 화면 표시 = <k>_d1~d5 의 y · x · t
const CV = { c: { n: 11, off: 2, die: '2d6', name: 'character_name' }, m1: { n: 6, off: 1, die: '1d6', name: 'm1_name' }, m2: { n: 6, off: 1, die: '1d6', name: 'm2_name' } };
const MAX = 5, NO = '①②③④⑤';
const inside = (c, p) => p.y >= c.off && p.x >= c.off && p.y < c.off + c.n && p.x < c.off + c.n;
const parse = s => String(s || '').split(',').filter(Boolean).map(t => { const [y, x] = t.split('.').map(Number); return { y, x }; });
// 후보를 화면에: 같은 칸에 겹친 후보는 한 표시에 번호를 이어 적고, 캔버스 밖은 그리지 않는다
function shown(k, list) {
  const cells = new Map(), out = { [`${k}_cand`]: list.map(p => `${p.y}.${p.x}`).join(','), [`${k}_wait`]: list.length ? '1' : '0' };
  list.forEach((p, i) => { if (inside(CV[k], p)) { const id = `${p.y}x${p.x}`; cells.set(id, { ...p, t: (cells.get(id) || { t: '' }).t + NO[i] }); } });
  const marks = [...cells.values()];
  seq(MAX).forEach(i => { const m = marks[i - 1] || { y: '', x: '', t: '' }; ['y', 'x', 't'].forEach(a => { out[`${k}_d${i}${a}`] = String(m[a]); }); });
  return out;
}
// 칸마다 처리: out 캔버스 밖 · dup 같은 마법에서 겹친 칸 · old 이미 칠한 칸 · new 빈칸
function judgeCells(k, v, list) {
  const hit = new Set();
  return list.map(p => {
    const id = `${k}_${p.y}x${p.x}`;
    if (!inside(CV[k], p)) return 'out';
    if (on1(v[id])) return 'old';
    if (hit.has(id)) return 'dup';
    hit.add(id);
    return 'new';
  });
}
Object.entries(CV).forEach(([k, c]) => {
  const range = seq(c.n).map(i => i + c.off - 1), cells = range.flatMap(y => range.map(x => `${k}_${y}x${x}`)), cand = `${k}_cand`;
  const who = (v, s) => field('title', [v[c.name], s].filter(Boolean).join(' '));
  press(`${k}dmg`, [cand, `${k}_pts`, c.name, ...cells], v => {
    if (parse(v[cand]).length) return;
    const n = Math.min(Math.max(num(v[`${k}_pts`]) || 1, 1), MAX);
    post(head(v) + seq(n).map(i => ` {{s${i}=[[0]]}}`).join('') + seq(n).map(i => ` {{y${i}=[[${c.die}]]}} {{x${i}=[[${c.die}]]}}`).join('') + who(v, `대미지 ${n}점`), R => {
      const list = seq(n).map(i => ({ y: R[`y${i}`].result, x: R[`x${i}`].result })), what = { new: '빈칸', old: '칠한 칸', dup: '겹친 칸' };
      setAttrs(shown(k, list), { silent: true });
      return Object.fromEntries(judgeCells(k, v, list).map((s, i) => [`s${i + 1}`, what[s]]));
    });
  });
  [['up', -1, 0], ['dn', 1, 0], ['lt', 0, -1], ['rt', 0, 1]].forEach(([b, dy, dx]) => press(`${k}${b}`, [cand], v => {
    const list = parse(v[cand]);
    if (list.length) setAttrs(shown(k, list.map(p => ({ y: p.y + dy, x: p.x + dx }))), { silent: true });
  }));
  press(`${k}no`, [cand], v => { if (parse(v[cand]).length) setAttrs(shown(k, []), { silent: true }); });
  // 칠한 칸 모두 지우기: 되돌릴 수 없어 한 번 더 묻는다 (<k>_wait 2 = 묻는 중). 대미지 확정을 기다리는 동안은 막는다
  const wait = `${k}_wait`;
  press(`${k}wipe`, [cand], v => { if (!parse(v[cand]).length) setAttrs({ [wait]: '2' }, { silent: true }); });
  press(`${k}wipeno`, [wait], v => { if (String(v[wait]) === '2') setAttrs({ [wait]: '0' }, { silent: true }); });
  press(`${k}wipeok`, [wait, ...cells], v => {
    if (String(v[wait]) === '2') setAttrs({ [wait]: '0', ...Object.fromEntries(cells.filter(id => on1(v[id])).map(id => [id, '0'])) }, { silent: true });
  });
  // 확정: 빈칸은 칠하고 맵에서 직선 수를 센다. 칠한 칸 · 겹친 칸은 1D6. 생명점은 손으로 줄인다
  press(`${k}ok`, [cand, c.name, ...cells], v => {
    const list = parse(v[cand]);
    if (!list.length) return;
    const kinds = judgeCells(k, v, list), dice = kinds.map((s, i) => (s === 'old' || s === 'dup' ? i + 1 : 0)).filter(Boolean);
    const paint = Object.fromEntries(list.filter((p, i) => kinds[i] === 'new').map(p => [`${k}_${p.y}x${p.x}`, '1']));
    setAttrs({ ...paint, ...shown(k, []) }, { silent: true });
    post(head(v) + (dice.length ? ' {{sum=[[0]]}}' : '') + dice.map(i => ` {{r${i}=[[1d6]]}}`).join('') + who(v, '대미지 확정')
      + list.map((p, i) => field(`p${i + 1}`, kinds[i] === 'out' ? '캔버스 밖' : `세로 ${p.y}, 가로 ${p.x}`) + field(`n${i + 1}x`, kinds[i] === 'out' ? '색칠 없음' : kinds[i] === 'new' ? '직선 수만큼' : '')).join(''),
    R => (dice.length ? { sum: dice.reduce((a, i) => a + R[`r${i}`].result, 0) } : {}));
  });
});
