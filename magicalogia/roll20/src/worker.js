// 마기카로기아 sheet worker — 자동 계산 (굴림은 7단계에서 아래에). 칸 이름 — FIELDS.md · PLAN.md 3장
'use strict';

const VERSION = 1;
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? 0 : n; };
const on1 = v => v === '1' || v === 1 || v === 'on';
const sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
// 상태이상 (봉인 · 불운은 개수 칸)
const CONDS = ['drain', 'weak', 'sick', 'cut', 'dead', 'vanish'];
const COUNTS = ['seal', 'misfortune'];

// ── 새 캐릭터: 한 번만 기본값
on('sheet:opened', () => {
  getAttrs(['sheet_version'], v => {
    if (num(v.sheet_version) >= VERSION) return;
    setAttrs({ sheet_version: VERSION });
  });
  calcStats(); countMirrors();
});

// ── 공격력 · 방어력 · 근원력: 순수 + 보정(상태이상 허약 · 병마 · 차단 −1, 세계 법칙 전투 활성 공 · 방 +1) = 최종치 (0 아래로 안 내려감)
//    장비(공격 수칙 · 영장 · 마족) 보정은 4단계에서 더한다
const STAT_KEYS = ['atk', 'def', 'src'];
function calcStats() {
  getAttrs([...STAT_KEYS, 'cond_weak', 'cond_sick', 'cond_cut', 'wl_battle'], v => {
    const battle = on1(v.wl_battle) ? 1 : 0;
    const bonus = { atk: battle - (on1(v.cond_weak) ? 1 : 0), def: battle - (on1(v.cond_sick) ? 1 : 0), src: -(on1(v.cond_cut) ? 1 : 0) };
    const out = {};
    STAT_KEYS.forEach(k => { out[`${k}_bonus`] = sign(bonus[k]); out[`${k}_final`] = String(Math.max(0, num(v[k]) + bonus[k])); });
    setAttrs(out, { silent: true });
  });
}
on(['atk', 'def', 'src', 'cond_weak', 'cond_sick', 'cond_cut', 'wl_battle'].map(k => `change:${k}`).join(' '), calcStats);

// ── 봉인 · 불운 개수가 1 이상이면 그 상태 이름에 테두리 (숨은 거울)
function countMirrors() {
  getAttrs(COUNTS.map(k => `${k}_n`), v => setAttrs(Object.fromEntries(COUNTS.map(k => [`${k}_on`, num(v[`${k}_n`]) > 0 ? '1' : '0'])), { silent: true }));
}
on(COUNTS.map(k => `change:${k}_n`).join(' '), countMirrors);

// ── 회복: 고른 상태이상(또는 전체)을 지운다
on('clicked:recover', () => {
  getAttrs(['rec_pick'], v => {
    const pick = v.rec_pick || 'all', out = {};
    CONDS.forEach(k => { if (pick === 'all' || pick === k) out[`cond_${k}`] = '0'; });
    COUNTS.forEach(k => { if (pick === 'all' || pick === k) out[`${k}_n`] = ''; });
    setAttrs(out);
  });
});
