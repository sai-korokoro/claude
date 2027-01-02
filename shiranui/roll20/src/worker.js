// 시라누이 sheet worker — 단계 · 가호 · 고르기 칸, 통타 수정 합계, [∞D66] 굴림
'use strict';

const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? 0 : n; };
const on1 = v => String(v) === '1';
const HWA = ['화', '조', '풍', '월'], GODS = ['스사노오', '아마테라스', '츠쿠요미'];
const BASE = ['hd', 'bd', 'ar', 'al', 'lr', 'll'], MORE = ['lr2', 'lr3', 'll2', 'll3'], ALL = [...BASE, ...MORE], ARTS = [1, 2], WEAPONS = [1, 2, 3];

on('clicked:tab1', () => setAttrs({ tab: '1' }));
on('clicked:tab2', () => setAttrs({ tab: '2' }));

// ── 누른 단계까지 채우고, 지금 단계를 다시 누르면 하나 내린다
const LEVELS = [...ALL.flatMap(k => [[`${k}w`, `${k}_wound`], [`${k}a`, `${k}_brk`]]), ...WEAPONS.map(i => [`wp${i}b`, `wp${i}_brk`])];
LEVELS.forEach(([b, k]) => [1, 2, 3, 4, 5].forEach(n => on(`clicked:${b}${n}`, () => getAttrs([k], v => setAttrs({ [k]: String(num(v[k]) === n ? n - 1 : n) })))));

// ── 하나 고르기 (다시 누르면 비움). 글 값은 X, 화면을 가르는 번호는 X_pick (CSS 에 한글을 못 쓰므로). 글 값이 밖에서 바뀌어도 번호를 맞춘다
const pick = (b, k, p, list) => {
  list.forEach((x, i) => on(`clicked:${b}${i + 1}`, () => getAttrs([k], v => setAttrs({ [k]: v[k] === x ? '' : x }))));
  on(`change:${k} sheet:opened`, () => getAttrs([k, p], v => { const n = String(list.indexOf(v[k]) + 1 || ''); if (n !== String(v[p] || '')) setAttrs({ [p]: n }, { silent: true }); }));
};
pick('god', 'god', 'god_pick', GODS);
['hair', 'eye', 'body'].forEach(k => pick(k, `${k}_hwa`, `${k}_pick`, HWA));

// ── 가호 칸: 빈칸 → / (얻음) → × (씀) → 빈칸
for (let i = 1; i <= 20; i++) on(`clicked:bless${i}`, () => getAttrs([`bless${i}`], v => setAttrs({ [`bless${i}`]: { '': '/', '/': '×' }[v[`bless${i}`] || ''] || '' })));

// ── 통타 단계의 마이너스 수정 합계 (머리 · 몸통의 절단은 수정이 아니다) + 전도 -30. 거미형만 다리 여섯을 센다
const PKEYS = ['sheet_type', 'down', ...ALL.map(k => `${k}_wound`)];
const penalty = v => (v.sheet_type === 'spider' ? ALL : BASE).reduce((a, k) => { const n = num(v[`${k}_wound`]); return a - (n === 5 && (k === 'hd' || k === 'bd') ? 0 : n * 10); }, on1(v.down) ? -30 : 0);
const calc = () => getAttrs([...PKEYS, ...ARTS.map(i => `art${i}_power`), ...BASE.flatMap(k => [`${k}_eq`, `${k}_mod`])], v => {
  const p = penalty(v), out = {};
  ARTS.forEach(i => { const s = String(v[`art${i}_power`] || '').trim(); out[`art${i}_now`] = s ? String(Math.max(0, num(s) + p)) : ''; });
  const worn = BASE.filter(k => on1(v[`${k}_eq`]) && String(v[`${k}_mod`] || '').trim());
  out.order_mod = worn.length ? String(worn.reduce((a, k) => a + num(v[`${k}_mod`]), 0)) : '';
  setAttrs(out, { silent: true });
});
on([...PKEYS, ...ARTS.map(i => `art${i}_power`), ...BASE.flatMap(k => [`${k}_eq`, `${k}_mod`])].map(k => `change:${k}`).join(' ') + ' sheet:opened', calc);

// ════════ 굴림 [∞D66] ════════
// 겹눈이 아니면 작은 눈 = 십의 자리, 1·1 이 아닌 겹눈은 눈 × 10 을 세고 두 개를 더 굴려 더한다. 처음이 1·1 이면 0 이고 실수.
// 도깨비불을 태우면 굴린 눈 중 두 개를 골라 십의 자리를 마음대로 정한다 → 기대값이 가장 큰 짝을 고른다 (이어 굴리기의 기대값 33.5)
const CHAIN = 8, MORE_AVG = 33.5;
const value = (a, b) => (a === b ? (a === 1 ? 0 : a * 10) : Math.min(a, b) * 10 + Math.max(a, b));
function best(d) {
  if (d.length === 2) { const [a, b] = d.slice().sort((x, y) => x - y); return [a, b, value(a, b)]; }
  let top = null, sc = -1;
  d.forEach((a, i) => d.forEach((b, j) => {
    if (i === j) return;
    const v = a === b ? value(a, a) : a * 10 + b, s = v + (a === b && a > 1 ? MORE_AVG : 0);
    if (s > sc) { sc = s; top = [a, b, v]; }
  }));
  return top;
}
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, ' ').replace(/[{}]/g, '').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const sgn = n => (n < 0 ? ` − ${-n}` : ` + ${n}`);
const KEYS = ['n', 'burn', 'tot', 'bad', 'calc', 'all', ...Array.from({ length: CHAIN }, (_, i) => [`f${i + 1}`, `g${i + 1}`, `v${i + 1}`]).flat()];

// base 바탕 값 · mod 수정을 물을 때의 처음 값 (null 이면 묻지 않음) · burn 도깨비불을 태울 수 있는 판정인지 · foeDef 적의 방어력을 묻는지
function roll(v, { title, sub, base = 0, mod = null, ask = '수정', burn, foeDef }) {
  const have = burn && (v.sheet_type || 'pc') === 'pc' ? Math.min(20, Math.max(0, num(v.fire))) : 0;
  const dice = have ? `?{태우는 도깨비불|${Array.from({ length: have + 1 }, (_, i) => `${i},${i + 2}d6`).join('|')}}` : '2d6';
  const s = `${String(v.roll_display_to || '').trim() ? '/w gm ' : ''}&{template:shiranui}${KEYS.map(k => ` {{${k}=[[0]]}}`).join('')}`
    + ` {{title=${clean(title)}}}${sub ? ` {{sub=${clean(sub)}}}` : ''}${clean(v.character_name) ? ` {{name=${clean(v.character_name)}}}` : ''} {{d=[[${dice}]]}}`
    + Array.from({ length: CHAIN - 1 }, (_, i) => ` {{x${i + 2}=[[2d6]]}}`).join('') + (mod === null ? '' : ` {{m=[[?{${ask}|${mod}}]]}}`) + (foeDef ? ' {{df=[[?{적의 방어력|0}]]}}' : '');
  startRoll(s, r => {
    const R = r.results, d = R.d.dice, out = { n: 1 }, used = d.length - 2, m = R.m ? R.m.result : 0, df = R.df ? R.df.result : 0;
    let [a, b, x] = best(d), sum = x;
    out.f1 = a; out.g1 = b; out.v1 = x;
    const bad = a === 1 && b === 1;
    while (a === b && a > 1 && out.n < CHAIN) {
      [a, b, x] = best(R[`x${out.n + 1}`].dice); out.n += 1; sum += x;
      out[`f${out.n}`] = a; out[`g${out.n}`] = b; out[`v${out.n}`] = x;
    }
    out.bad = bad ? 1 : 0;
    out.tot = bad ? 0 : base + m + sum - df;
    out.calc = bad ? '판정치' : [base || null, sum].filter(z => z !== null).join(' + ') + (m ? sgn(m) : '') + (df ? sgn(-df) : '');
    out.burn = used;
    out.all = used ? d.join(' · ') : '';
    finishRoll(r.rollId, out);
    if (used) setAttrs({ fire: String(num(v.fire) - used) });
  });
}
const COMMON = [...PKEYS, 'fire', 'character_name', 'roll_display_to'];
const act = (b, keys, make) => on(`clicked:${b}`, () => getAttrs([...COMMON, ...keys], v => roll(v, make(v))));

// 행위 판정: 인별첩 p… · 적역 f…
const SOUL = { dragon: '용', wit: '지', human: '인' };
const deed = (b, k, title, sub) => act(b, [k], v => ({ title, sub, base: num(v[k]), mod: penalty(v), burn: true }));
Object.entries(SOUL).forEach(([k, n]) => { deed(`p${k}`, k, n, '행위 판정'); deed(`f${k}`, k, n, '행위 판정'); });
deed('down', 'dragon', '일어서는 판정', '용 · 운동 · 간단');
deed('numb', 'human', '회복하는 판정', '인 · 각성 · 간단');
WEAPONS.forEach(i => deed(`wp${i}pick`, 'wit', '줍는 판정', '지 · 기민 · 간단'));
act('spirit', ['spirit'], v => ({ title: '영력', base: num(v.spirit), mod: 0 }));

// 공격 판정: 파의 자세는 통타 수정이 이미 든 값(artN_now)으로
ARTS.forEach(i => {
  act(`art${i}pa`, [`art${i}_name`, `art${i}_power`], v => ({ title: `${v[`art${i}_name`]} 공격`, sub: '파의 자세', base: Math.max(0, num(v[`art${i}_power`]) + penalty(v)), mod: 0, burn: true, foeDef: true }));
  act(`art${i}ri`, [`art${i}_name`, `art${i}_ratk`], v => ({ title: `${v[`art${i}_name`]} 공격`, sub: '리의 자세', base: num(v[`art${i}_ratk`]), mod: 0, burn: true, foeDef: true }));
});
[['su', '수'], ['pa', '파'], ['ri', '리']].forEach(([k, n]) => act(`foe${k}`, [`foe_${k}_atk`, 'foe_arm'], v => ({ title: `${v.foe_arm} 공격`, sub: `${n}의 자세`, base: num(v[`foe_${k}_atk`]), mod: k === 'pa' ? penalty(v) : 0, foeDef: true })));
// 통타표: [∞D66] + 통타 수정치
WEAPONS.forEach(i => act(`wp${i}hit`, [`wp${i}_name`, `wp${i}_hit`], v => ({ title: '통타표', sub: [v[`wp${i}_name`], v[`wp${i}_hit`] && `${String(v[`wp${i}_hit`]).replace(/격$/, '')}격`].filter(Boolean).join(' · '), mod: 0, ask: '통타 수정치' })));
