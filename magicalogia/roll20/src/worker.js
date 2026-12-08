// 마기카로기아 sheet worker — 자동 계산 (굴림은 7단계에서 아래에). 칸 이름 — FIELDS.md · PLAN.md 3장
'use strict';

const VERSION = 1;
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? 0 : n; };
const on1 = v => v === '1' || v === 1 || v === 'on';
const sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
// 상태이상 (봉인 · 불운은 개수 칸)
const CONDS = ['drain', 'weak', 'sick', 'cut', 'dead', 'vanish'];
const COUNTS = ['seal', 'misfortune'];

// ── 특기 리스트: 영역 6 × 2~12. 칸 속성 sk_<영역><줄>_got(습득) · _mis(불운) · _t(목표치) · _f(표시 깃발 j 원형 · m 장서 수정)
const DOM = ['star', 'beast', 'force', 'song', 'dream', 'dark'];
const SK = [['황금', '대지', '숲', '길', '바다', '정적', '비', '폭풍', '태양', '천공', '이계'],
  ['살', '벌레', '꽃', '피', '비늘', '혼돈', '이빨', '외침', '분노', '날개', '에로스'],
  ['중력', '바람', '흐름', '물', '파문', '자유', '충격', '우레', '불', '빛', '원환'],
  ['이야기', '선율', '눈물', '이별', '미소', '마음', '승리', '사랑', '정열', '치유', '시간'],
  ['추억', '수수께끼', '거짓', '불안', '잠', '우연', '환각', '광기', '기도', '희망', '미래'],
  ['심연', '부패', '배신', '방황', '나태', '왜곡', '불행', '바보', '악의', '절망', '죽음']];
const CELLS = DOM.flatMap((d, f) => SK[f].map((_, r) => ({ id: `sk_${d}${r + 2}`, f, r })));
const GAPS = [0, 1, 2, 3, 4, 5].map(g => `gap_${g}`);       // 갭 g = g 번째 영역 왼쪽, 0 = 별 왼쪽(칠하면 별 ↔ 어둠 이어짐)
const SK_ATTRS = [...CELLS.flatMap(c => [`${c.id}_got`, `${c.id}_mis`]), ...GAPS, 'special_at', 'fumble_at', 'misfortune_n', 'scars'];

// 영역 a → b 가로 거리: 칠한 갭을 건너면 1, 아니면 2. 별 왼쪽 갭(0)을 칠하면 별 ↔ 어둠이 1 로 이어져 반대로 돌아갈 수 있다
function hcost(a, b, G) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  let d = 0;
  for (let g = lo + 1; g <= hi; g++) d += G[g] ? 1 : 2;
  if (G[0]) { let w = 1; for (let g = 1; g <= lo; g++) w += G[g] ? 1 : 2; for (let g = hi + 1; g <= 5; g++) w += G[g] ? 1 : 2; d = Math.min(d, w); }
  return d;
}
// 목표치 = 5 + (가장 가까운 습득 특기까지 세로 1 · 가로 hcost), 최대 12. 습득 특기가 하나도 없으면 빈칸
// opt.extra = 원형이 가진 특기 칸(5단계) · opt.half = 백화사전(거리 절반 올림) · opt.mods = {칸 id: 판정 보정} (성냥 — 4단계)
// 불운 칸은 목표치 = 스페셜치 (스페셜이 나와야 성공)
function targets(v, opt = {}) {
  const G = GAPS.map(k => on1(v[k])), src = CELLS.filter(c => on1(v[`${c.id}_got`])).concat(opt.extra || []);
  const spc = num(v.special_at) || 12, out = {};
  CELLS.forEach(c => {
    let t = '';
    if (src.length) {
      let best = 99;
      src.forEach(s => { const d = Math.abs(c.r - s.r) + hcost(c.f, s.f, G); best = Math.min(best, opt.half ? Math.ceil(d / 2) : d); });
      t = Math.min(12, 5 + best) - ((opt.mods || {})[c.id] || 0);
    }
    const mis = on1(v[`${c.id}_mis`]);
    out[c.id] = { t: mis ? spc : t, mis, mod: !mis && !!(opt.mods || {})[c.id] };
  });
  return out;
}
// 불운 · 상흔: 영역마다 불운 칸 수 · 상흔 영역(scars = |1|4| 꼴, 1~6)
const misIn = (v, f, except) => CELLS.filter(c => c.f === f && c.id !== except && on1(v[`${c.id}_mis`])).length;
const scarred = (v, f) => String(v.scars || '').includes(`|${f + 1}|`);

function calcTargets() {
  getAttrs(SK_ATTRS, v => {
    const T = targets(v), out = {};
    CELLS.forEach(c => { out[`${c.id}_t`] = String(T[c.id].t); out[`${c.id}_f`] = T[c.id].mod ? 'm' : ''; });
    // 불운 고르기: 불운 수가 체크한 칸 수보다 많으면 칸마다 불운 체크칸이 열린다
    out.mis_pick = num(v.misfortune_n) > CELLS.filter(c => on1(v[`${c.id}_mis`])).length ? '1' : '0';
    setAttrs(out, { silent: true });
  });
}
on([...CELLS.flatMap(c => [`${c.id}_got`, `${c.id}_mis`]), ...GAPS, 'special_at'].map(k => `change:${k}`).join(' '), calcTargets);
// 불운 수가 0 이 되면 불운 체크를 모두 푼다
on('change:misfortune_n', () => getAttrs(['misfortune_n'], v => {
  if (num(v.misfortune_n) > 0) { calcTargets(); return; }
  setAttrs(Object.fromEntries(CELLS.map(c => [`${c.id}_mis`, '0'])), { silent: true }, calcTargets);
}));

// ── 새 캐릭터: 한 번만 기본값
on('sheet:opened', () => {
  getAttrs(['sheet_version'], v => {
    if (num(v.sheet_version) >= VERSION) return;
    setAttrs({ sheet_version: VERSION });
  });
  calcStats(); countMirrors(); calcTargets(); calcMana();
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

// ── 마력 띠: 마름모 칸 수(최대 ≤ 10 → 10칸, 그 위 → 20칸 · 일시적 마력은 현재치 기준) · 칠할 칸 수(0~20)
const DM = 20;
const fill = n => String(Math.max(0, Math.min(DM, n)));
function calcMana() {
  getAttrs(['mp', 'mp_max', 'mp_tmp'], v => setAttrs({
    mp_fill: fill(num(v.mp)), mp_slots: num(v.mp_max) <= 10 ? '10' : '20',
    tmp_fill: fill(num(v.mp_tmp)), tmp_slots: num(v.mp_tmp) <= 10 ? '10' : '20' }, { silent: true }));
}
on('change:mp change:mp_max change:mp_tmp', calcMana);
// 찬 마름모를 누르면 그 칸부터 비우고(13번째 → 12), 빈 마름모를 누르면 그 칸까지 채운다(15번째 → 15)
[['mp', 'mp'], ['tmp', 'mp_tmp']].forEach(([key, attr]) => {
  for (let k = 1; k <= DM; k++) on(`clicked:${key}d${k}`, () => getAttrs([attr], v => setAttrs({ [attr]: String(k <= num(v[attr]) ? k - 1 : k) })));
});

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸(tot · col · dbl · gold · bad · btn · tags)은 매크로 앞쪽에 둔다.

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다 (줄바꿈은 Roll20 의 %NEWLINE%)
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const TPL = '&{template:magicalogia}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));

// 2D6 판정: 펌블 · 스페셜 · 더블릿 · 황금률은 수정 전 눈으로, 흉운 공간(세계 법칙)은 수정 뒤 합이 목표치 미만이면 펌블
// o = { title, sub, target, mod, dn, bg, gold }
function check(v, o) {
  const mod = o.mod || 0;
  const s = `${TPL} {{tot=[[0]]}} {{col=[[0]]}} {{dbl=[[0]]}} {{gold=[[0]]}} {{bad=[[0]]}} {{btn=[[0]]}} {{tags=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}}`
    + ` {{cid=@{character_id}}}${field('title', o.title)}${field('sub', o.sub)}${mod ? field('modt', sign(mod)) : ''}${field('dn', o.dn)}${field('bg', o.bg)}`;
  post(s, R => {
    const a = R.d1.result, b = R.d2.result, n = a + b, t = n + mod;
    const fum = n <= (num(v.fumble_at) || 2), spc = n >= (num(v.special_at) || 12);
    const dbl = a === b ? a : 0, gold = n === 7 && o.gold ? 1 : 0;
    const bad = on1(v.wl_ill) && o.target !== '' && o.target != null && t < o.target && !fum && !spc ? 1 : 0;
    const btn = fum || bad ? 1 : spc ? 2 : 0;
    return { tot: t, col: dbl || (gold ? 7 : 0), dbl, gold, bad, btn, tags: dbl || gold || bad || btn ? 1 : 0 };
  });
}

// 특기 이름 → 그 특기로 판정. 불운 칸이면 목표치 = 스페셜치, 같은 영역에 다른 불운 칸이 있으면 그 수만큼 −1 (「불운 −1」)
const CTX = [...SK_ATTRS, 'wl_ill'];
CELLS.forEach(c => on(`clicked:r${c.id.slice(3)}`, () => getAttrs(CTX, v => {
  const T = targets(v)[c.id], m = misIn(v, c.f, c.id);
  const dn = [T.mis && '불운 — 6, 6으로 성공', m && `불운 ${sign(-m)}`, scarred(v, c.f) && '상흔 — 이 영역의 마소는 쓸 수 없음'].filter(Boolean).join(' · ');
  check(v, { title: `《${SK[c.f][c.r]}》`, sub: T.t === '' ? '' : `목표치 ${T.t}`, target: T.t, mod: -m, dn });
})));

// 혼의 특기: 목표치 5 · 차감 마력만큼 【마력】을 뺀다 · 배경 「혼의 특기에 대해」를 카드 아래에
on('clicked:soul', () => getAttrs([...CTX, 'soul', 'soul_cost', 'mp', 'mp_max', 'bg_soul'], v => {
  const cost = num(v.soul_cost), has = String(v.mp || '').trim() !== '', mp = Math.max(0, num(v.mp) - cost);
  if (has && cost) setAttrs({ mp: String(mp) });
  const dn = cost ? `【마력】 ${sign(-cost)}${has ? ` → ${mp}${String(v.mp_max || '').trim() ? ` / ${num(v.mp_max)}` : ''}` : ''}` : '';
  check(v, { title: `혼의 특기 《${String(v.soul || '').trim() || '—'}》`, sub: '목표치 5', target: 5, dn, bg: v.bg_soul });
}));

// 마력 결정: 【마력】 = 최종 근원력 + 1D6, 최대치도 같게. 기관이 아방궁(희박한 존재) · 세계 법칙 불안정이면 하나씩 더 굴려 가장 낮은 눈
// 카드: 굴린 눈 그림(1 은 빨간 점, 여럿이면 채택한 눈을 검게) · 「눈 + 근원력 = 마력」. f1~f3 = 눈(채택이면 +10, 안 굴림 0)
on('clicked:mpreset', () => getAttrs(['src_final', 'org', 'sheet_type', 'wl_unstable'], v => {
  const why = [v.sheet_type !== 'book' && String(v.org || '').includes('아방궁') && '희박한 존재', on1(v.wl_unstable) && '불안정'].filter(Boolean);
  const n = 1 + why.length, src = num(v.src_final), up = 0;     // up = 장정 (최대치 +2) — 4단계
  const note = [up && `장정 최대치 +${up}`, why.length && `${why.join(' · ')} — 가장 낮은 눈`].filter(Boolean).join(' · ');
  const s = `${TPL} {{tot=[[0]]}} {{mch=[[0]]}} {{mpv=[[0]]}} {{f1=[[0]]}} {{f2=[[0]]}} {{f3=[[0]]}}`
    + [1, 2, 3].slice(0, n).map(j => ` {{m${j}=[[1d6]]}}`).join('') + ` {{mpr=1}}${field('title', '마력 결정')}${field('sub', '근원력 + 1D6')}${field('mpsrc', String(src))}${field('mpnote', note)}`;
  post(s, R => {
    const ds = [1, 2, 3].slice(0, n).map(j => R[`m${j}`].result), d = Math.min(...ds), pick = ds.indexOf(d), tot = src + d, max = tot + up;
    setAttrs({ mp: String(tot), mp_max: String(max) });
    const out = { tot, mch: d, mpv: `${tot} / ${max}`, f1: 0, f2: 0, f3: 0 };
    ds.forEach((x, i) => { out[`f${i + 1}`] = x + (n > 1 && i === pick ? 10 : 0); });
    return out;
  });
}));
