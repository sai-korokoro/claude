// 드라크루주 sheet worker — 유대 가득 참 · 줄 수 · 행동순 · 행위 판정(눈 배정) · 행위 발동 · 저항 판정 · 타락표 · 해갈
'use strict';

const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
const on1 = v => v === '1' || v === 1 || v === 'on';
const range = n => Array.from({ length: n }, (_, i) => i + 1);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const DMAX = 12, GMAX = 6, TMAX = DMAX + GMAX;   // build.py 와 같게
const COUNTS = { ep: [1, 5, 1], bond: [1, 8, 4], a1: [1, 6, 3], a2: [1, 6, 3] };   // [최소, 최대, 처음]

// ── 새 시트
const thirstHi = t => ((num(t) || 0) >= 3 ? 1 : 0);   // 갈증 3 이상이면 칸을 칠함 (타락표, 226쪽)
on('sheet:opened', () => getAttrs(['sheet_version', 'thirst', 'road', 'sheet_type', 'thirst_hi', 'road_i'], v => {
  const out = { thirst_hi: thirstHi(v.thirst), road_i: roadIndex(v) };
  Object.keys(out).forEach(k => { if (String(v[k]) === String(out[k])) delete out[k]; });   // 다시 열 때 같은 값을 또 쓰지 않는다
  if ((num(v.sheet_version) || 0) < 1) Object.assign(out, { sheet_version: 1, sheet_type: v.sheet_type || 'k', ep_n: 1, bond_n: 4, a1_n: 3, a2_n: 3, thirst: num(v.thirst) || 0 });
  if (Object.keys(out).length) setAttrs(out, { silent: true });
}));

// ── 줄 수 − + (공식 시트 칸 수가 최대). − 는 줄을 숨기기만 하고 값은 남긴다
Object.entries(COUNTS).forEach(([k, [mn, mx, first]]) => {
  const key = `${k}_n`, cur = v => { const n = num(v[key]); return n == null ? first : n; };
  on(`clicked:${k}add`, () => getAttrs([key], v => setAttrs({ [key]: clamp(cur(v) + 1, mn, mx) })));
  on(`clicked:${k}del`, () => getAttrs([key], v => setAttrs({ [key]: clamp(cur(v) - 1, mn, mx) })));
});

// ── 행동순: 자기 「길」 을 칠함 (이단 시트는 이단 · 장군 · 승정이 끼어 있음)
const ORDER = { k: [['야수'], ['엽사'], ['편력'], ['근위'], ['영주'], ['현자']], h: [['이단'], ['야수'], ['엽사'], ['편력', '장군'], ['근위'], ['영주'], ['현자', '승정']] };
function roadIndex(v) {
  const r = String(v.road || '').trim();
  return r ? ORDER[v.sheet_type === 'h' ? 'h' : 'k'].findIndex(g => g.includes(r)) + 1 : 0;
}
on('change:road change:sheet_type', () => getAttrs(['road', 'sheet_type'], v => setAttrs({ road_i: roadIndex(v) }, { silent: true })));

on('change:thirst', () => getAttrs(['thirst'], v => setAttrs({ thirst_hi: thirstHi(v.thirst) }, { silent: true })));

// ── 유대 (224 · 225쪽): 칸 하나 = 1점. 한쪽 다섯 칸이 차면 「가득」 단추 → 누아르는 【갈증】 +1, 루주는 【해갈】 +1, 그 유대는 사라짐.
//    지워지지 않는 유대(옆 칸을 칠함)는 사라지지 않고 1점으로 → 첫 칸만 남긴다
range(8).forEach(i => {
  const side = s => range(5).map(j => `b${i}_${s}${j}`);
  const N = side('n'), R = side('r');
  on([...N, ...R].map(k => `change:${k}`).join(' '), () => getAttrs([...N, ...R], v => setAttrs({
    [`b${i}_nf`]: N.every(k => v[k]) ? 1 : 0, [`b${i}_rf`]: R.every(k => v[k]) ? 1 : 0 }, { silent: true })));
  [['n', N, 'thirst'], ['r', R, 'relief']].forEach(([s, keys, gain]) => on(`clicked:bf${s}${i}`, () => getAttrs([...keys, `b${i}_i${s}`, gain], v => {
    if (!keys.every(k => v[k])) return;
    const keep = on1(v[`b${i}_i${s}`]), out = { [`b${i}_${s}f`]: 0, [gain]: (num(v[gain]) || 0) + 1 };
    keys.forEach((k, j) => { out[k] = keep && j === 0 ? v[k] : ''; });
    if (gain === 'thirst') out.thirst_hi = thirstHi(out.thirst);
    setAttrs(out, { silent: true });
  })));
});

// ════════ 채팅 카드 ════════
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const prefix = v => (String(v.roll_vis || '') === 'gm' ? '/w gm ' : '');
const TPL = '&{template:dracrouge}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
const TKEYS = range(TMAX).flatMap(i => [`t${i}`, `t${i}_k`, `t${i}_u`, `t${i}_s`]);
const DONE = ['a1', 'a2'].flatMap(p => range(6).map(i => `${p}r${i}_done`));

// 행위 판정 (234 · 235쪽): 4D6 + 【갈채점】(1점 = 1개) ± 효과. 1 · 6 이 둘마다 영광의 눈 「10」 하나 (굴린 눈으로 셈).
//   【갈증】 1 이상이면 가장 큰 눈 하나에 갈증 값을 더함 (7 이상 가능, 영광의 눈에는 안 더함).
//   쓴 갈채점은 시트에서 뺀다. 굴린 눈은 「눈 배정」 칩으로 남겨 행위 ▶ 에 쓴다
function actRoll(v, reroll) {
  const pt = v.sheet_type === 'h' ? '외포점' : '갈채점', have = Math.max(0, num(v.cheer) || 0);
  const qc = `?{${pt} 사용 (보통 0 · 1, 종막은 라운드 수까지)|0}`;
  const head = reroll ? `{{n=[[${clamp(num(v.last_n) || 4, 1, DMAX)}]]}} {{c=[[0]]}}` : `{{n=[[4+${qc}+?{주사위 증감 (행위 · 일화 효과)|0}]]}} {{c=[[${qc}]]}}`;
  const s = `${prefix(v)}${TPL} {{title=행위 판정}} {{act=1}} ${head} {{dice=[[${DMAX}d6]]}} {{ch=[[0]]}} {{th=[[0]]}} {{gl=[[0]]}}`
    + range(DMAX).map(i => ` {{s${i}=[[0]]}}`).join('') + (reroll ? ' {{rr=1}}' : '');
  startRoll(s, r => {
    const R = r.results, ask = Math.max(0, (R.c && R.c.result) || 0), c = Math.min(ask, have);
    const n = clamp(((R.n && R.n.result) || 1) - ask + c, 1, DMAX);
    const raw = ((R.dice && R.dice.dice) || []).slice(0, n);
    const gl = Math.min(GMAX, Math.floor(raw.filter(x => x === 1).length / 2) + Math.floor(raw.filter(x => x === 6).length / 2));
    const th = Math.max(0, num(v.thirst) || 0), mod = [...raw].sort((a, b) => b - a).map((x, i) => (i === 0 ? x + th : x));
    const comp = { th, gl, ch: [`${n}D6`, c ? `${pt} ${c} 사용` : '', ask > c ? `${pt} 모자람 (${have})` : '', gl ? `영광의 눈 ${gl}` : '', th ? `갈증 +${th}` : ''].filter(Boolean).join(' · ') };
    range(DMAX).forEach(i => { comp[`s${i}`] = mod[i - 1] || 0; });
    finishRoll(r.rollId, comp);
    const out = { last_n: n, tray_n: n + gl, tsum: 0 };
    if (c) out.cheer = have - c;
    range(TMAX).forEach(i => {
      const d = i <= n, g = !d && i <= n + gl, t = d && i === 1 && th > 0;
      Object.assign(out, { [`t${i}`]: d ? mod[i - 1] : g ? 10 : '', [`t${i}_k`]: t ? 't' : g ? 'g' : '', [`t${i}_a`]: t ? `+${th}` : '', [`t${i}_u`]: 0, [`t${i}_s`]: 0 });
    });
    DONE.forEach(k => { out[k] = 0; });
    setAttrs(out, { silent: true });   // 합(tsum)도 같이 쓰므로 칸마다 다시 셈할 것이 없다
  });
}
const RK = ['sheet_type', 'cheer', 'thirst', 'roll_vis', 'last_n'];
on('clicked:act', () => getAttrs(RK, v => actRoll(v, false)));
on('clicked:reroll', () => getAttrs(RK, v => { if (num(v.last_n)) actRoll(v, true); }));   // 자신에 대한 누아르 (225쪽)

// 눈 배정: 고른 눈(쓰지 않은 것)의 합
const pickedOf = v => range(TMAX).filter(i => on1(v[`t${i}_s`]) && !on1(v[`t${i}_u`]) && String(v[`t${i}`]) !== '');
on(range(TMAX).map(i => `change:t${i}_s`).join(' '), () => getAttrs(TKEYS, v => setAttrs({ tsum: pickedOf(v).reduce((a, i) => a + (num(v[`t${i}`]) || 0), 0) }, { silent: true })));
on('clicked:tclr', () => {
  const out = { tray_n: 0, tsum: 0 };
  range(TMAX).forEach(i => Object.assign(out, { [`t${i}`]: '', [`t${i}_k`]: '', [`t${i}_a`]: '', [`t${i}_u`]: 0, [`t${i}_s`]: 0 }));
  DONE.forEach(k => { out[k] = 0; });
  setAttrs(out, { silent: true });
});

// 행위 ▶ (235 · 236쪽): 고른 눈의 합 = 판정치 ≥ 목표치 → 발동. 한 눈은 한 행위에만(쓴 눈은 흐리게), 같은 행위는 한 판정에 한 번
[['a1', '전투의 행위'], ['a2', '일상의 행위']].forEach(([p, kind]) => range(6).forEach(i => {
  const r = `${p}r${i}`, F = ['name', 'goal', 'range', 'target', 'effect', 'done'].map(f => `${r}_${f}`);
  on(`clicked:${r}`, () => getAttrs([...F, ...TKEYS, 'roll_vis'], v => {
    const name = String(v[`${r}_name`] || '').trim();
    if (!name) return;
    const pk = pickedOf(v), again = pk.length > 0 && on1(v[`${r}_done`]);
    let s = `${prefix(v)}${TPL}${field('title', name)}${field('head', kind)}`;
    if (pk.length && !again) {
      const vals = pk.map(k => num(v[`t${k}`]) || 0), sum = vals.reduce((a, b) => a + b, 0), goal = num(v[`${r}_goal`]);
      s += vals.map((x, j) => ` {{p${j + 1}=${x}}}${v[`t${pk[j]}_k`] === 'g' ? ` {{pg${j + 1}=1}}` : ''}`).join('') + ` {{us=${sum}}}`;
      if (goal != null) s += `${field('ug', v[`${r}_goal`])} {{${sum >= goal ? 'aok' : 'ang'}=1}}`;
      const out = { tsum: 0, [`${r}_done`]: 1 };
      pk.forEach(k => { out[`t${k}_u`] = 1; out[`t${k}_s`] = 0; });
      setAttrs(out, { silent: true });
    }
    s += field('range', v[`${r}_range`]) + field('target', v[`${r}_target`]);
    s += field('note', again ? '같은 행위는 한 판정에 한 번만' : pk.length ? '' : '고른 눈 없음 — 눈을 누른 뒤 ▶');
    s += field('eff', v[`${r}_effect`]);
    post(s);
  }));
}));

// 저항 판정 (236 · 237쪽): 【저항할 힘】 만큼 굴려 합 = 판정치. 갈채점 · 영광의 눈 없음.
//   대상이 자신이면 목표치 이상, 다른 이면 목표치 초과 → 타파. 목표치를 0 으로 두면 도장 없음
on('clicked:res', () => getAttrs(['roll_vis'], v => {
  const s = `${prefix(v)}${TPL} {{title=저항 판정}} {{res=1}} {{n=[[?{저항할 힘 사용 (라운드마다 2)|2}]]}} {{goal=[[?{상대 행위의 목표치 (모르면 0)|0}]]}}`
    + ` {{self=[[?{그 행위의 대상|다른 이,0|자신,1}]]}} {{dice=[[6d6]]}} {{ch=[[0]]}} {{rs=[[0]]}} {{rok=[[0]]}}` + range(6).map(i => ` {{r${i}=[[0]]}}`).join('');
  post(s, R => {
    const n = clamp((R.n && R.n.result) || 1, 1, 6), ds = ((R.dice && R.dice.dice) || []).slice(0, n), sum = ds.reduce((a, b) => a + b, 0);
    const goal = (R.goal && R.goal.result) || 0, self = R.self && R.self.result === 1;
    const out = { rs: sum, rok: goal > 0 ? ((self ? sum >= goal : sum > goal) ? 1 : 2) : 0,
      ch: `저항할 힘 ${n} · 대상 ${self ? '자신' : '다른 이'}${goal > 0 ? ` · 목표치 ${goal} ${self ? '이상' : '초과'}` : ''}` };
    range(6).forEach(i => { out[`r${i}`] = ds[i - 1] || 0; });
    return out;
  });
}));

// 타락표 (226 · 227쪽): 〔2D6 − 갈증〕 값만 (표 내용은 룰북)
on('clicked:fall', () => getAttrs(['thirst', 'roll_vis'], v => {
  const th = Math.max(0, num(v.thirst) || 0);
  post(`${prefix(v)}${TPL} {{title=타락표}} {{fall=1}} {{d=[[2d6]]}} {{ch=[[0]]}} {{f1=[[0]]}} {{f2=[[0]]}} {{fv=[[0]]}}`, R => {
    const ds = (R.d && R.d.dice) || [0, 0];
    return { ch: `2D6 − 갈증 ${th}`, f1: ds[0] || 0, f2: ds[1] || 0, fv: (ds[0] || 0) + (ds[1] || 0) - th };
  });
}));

// 해갈 사용 (226쪽): 해갈 1 소비 → 갈증 1 감소
on('clicked:quench', () => getAttrs(['thirst', 'relief', 'roll_vis'], v => {
  const t = num(v.thirst) || 0, rl = num(v.relief) || 0;
  if (t < 1 || rl < 1) return;
  setAttrs({ thirst: t - 1, relief: rl - 1 });
  post(`${prefix(v)}${TPL} {{title=해갈}}${field('note', `해갈 1 소비 → 갈증 ${t} → ${t - 1}`)}`);
}));
