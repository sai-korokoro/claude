// 톱니바퀴 탑의 탐공사 sheet worker — 자동 계산 · 누르는 칸. 바탕: yankee/roll20/src/worker.js, setChanged 는 블러드문
'use strict';

const seq = n => Array.from({ length: n }, (_, i) => i + 1);
const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// 바뀐 칸만 쓴다
function setChanged(out) {
  const keys = Object.keys(out);
  getAttrs(keys, cur => {
    const diff = {};
    keys.forEach(k => { if (String(cur[k]) !== String(out[k])) diff[k] = out[k]; });
    if (Object.keys(diff).length) setAttrs(diff, { silent: true });
  });
}

// ── 행동 판정: 이름 · 능력 둘 (1 기술 · 2 감각 · 3 교양 · 4 신체). build.py 의 CHECKS 와 같아야 한다 (test.js 가 견줌)
const CHECKS = [['포격', 1, 2], ['수리', 1, 3], ['조타', 2, 3], ['백병', 4, 1], ['침입', 4, 1], ['정찰', 4, 2], ['진동', 4, 2], ['소화', 4, 3]];
const ABK = seq(4).flatMap(i => [`good${i}`, `bad${i}`]);
// 주사위 수 = 2 + 특화한 능력 수 + 「주사위 +」. 둘 다 특화일 때 +2 인지는 확인 중 (PLAN.md R1)
const diceOf = (v, a, b) => Math.max(2, 2 + (on1(v[`good${a}`]) ? 1 : 0) + (a !== b && on1(v[`good${b}`]) ? 1 : 0) + (num(v.dice_add) || 0));
on([...ABK, 'dice_add'].map(k => `change:${k}`).join(' ') + ' sheet:opened', () => getAttrs([...ABK, 'dice_add'], v =>
  setChanged(Object.fromEntries(CHECKS.map(([, a, b], i) => [`dice${i + 1}`, String(diceOf(v, a, b))])))));
// 한 능력은 특화 · 취약 가운데 하나만
seq(4).forEach(i => [['good', 'bad'], ['bad', 'good']].forEach(([a, b]) =>
  on(`change:${a}${i}`, e => { if (on1(e.newValue)) setAttrs({ [`${b}${i}`]: '0' }); })));

// ── 누른 칸까지 채운다. 켜진 마지막 칸을 다시 누르면 하나 줄인다
const level = (btn, key, n) => on(`clicked:${btn}${n}`, () => getAttrs([key], v => setAttrs({ [key]: String((num(v[key]) || 0) === n ? n - 1 : n) })));

// ── 생명점: 칸은 18개. 토큰 막대로 넘치거나 모자란 값이 들어와도 그림은 0~18 로
seq(18).forEach(n => level('hp', 'hp', n));
on('change:hp change:hp_max sheet:opened', () => getAttrs(['hp', 'hp_max'], v => {
  const m = num(v.hp_max);
  setChanged({ hp_on: String(clamp(num(v.hp) || 0, 0, 18)), hp_cap: m === null ? '' : String(clamp(m, 0, 18)) });
}));

// ── 스킬 사용횟수 (u스킬n칸): 최대 사용횟수를 넘는 칸은 눌러도 그대로
const SKILL_ROWS = 7;
seq(SKILL_ROWS).forEach(i => {
  const used = `sk${i}_used`, max = `sk${i}_max`;
  seq(4).forEach(n => on(`clicked:u${i}n${n}`, () => getAttrs([used, max], v => {
    if (n <= (num(v[max]) || 0)) setAttrs({ [used]: String((num(v[used]) || 0) === n ? n - 1 : n) });
  })));
  on(`change:${max}`, () => getAttrs([used, max], v => { const m = Math.max(0, num(v[max]) || 0); if ((num(v[used]) || 0) > m) setAttrs({ [used]: String(m) }); }));
});
