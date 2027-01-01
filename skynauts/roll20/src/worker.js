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
// 주사위 수 = 2 + 특화한 능력 수 + 「주사위 +」 (둘 다 특화면 4개 — 2026-12-27 사용자 확인). 2 ~ 10개
const DICE_MAX = 10;
const diceOf = (v, a, b) => clamp(2 + (on1(v[`good${a}`]) ? 1 : 0) + (a !== b && on1(v[`good${b}`]) ? 1 : 0) + (num(v.dice_add) || 0), 2, DICE_MAX);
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

// ── 비공정: 대파한 파츠 수 · 항행 불능
seq(5).forEach(n => level('wr', 'ship_wreck', n));
on('change:ship_wreck change:ship_dura sheet:opened', () => getAttrs(['ship_wreck', 'ship_dura'], v => {
  const d = num(v.ship_dura) || 0;
  setChanged({ ship_dead: d > 0 && (num(v.ship_wreck) || 0) >= d ? '1' : '0' });
}));

// ── 선내 맵 (세로 1~6 · 가로 2~12). 같은 이름의 옆 칸을 합친 모양을 낱말로 적고 CSS 가 그린다
//   p 파츠 · l t 왼쪽/위와 같은 파츠 · r b 빈칸인데 왼쪽/위가 파츠 · f 이름을 쓰는 첫 칸(wN hN 크기)
const CELLS = seq(6).flatMap(y => seq(11).map(i => [y, i + 1]));
const cellKeys = CELLS.map(([y, x]) => `cell_${y}_${x}`);
function shapes(v) {
  const at = (y, x) => String(v[`cell_${y}_${x}`] || '').trim(), out = {};
  CELLS.forEach(([y, x]) => {
    const t = at(y, x), L = at(y, x - 1), T = at(y - 1, x), w = [];
    if (!t) { if (L) w.push('r'); if (T) w.push('b'); } else {
      w.push('p');
      if (L === t) w.push('l');
      if (T === t) w.push('t');
      if (L !== t && T !== t) {
        let a = 1, b = 1;
        while (at(y, x + a) === t) a++;
        while (at(y + b, x) === t) b++;
        w.push('f', `w${a}`, `h${b}`);
      }
    }
    out[`cellsh_${y}_${x}`] = w.join(' ');
  });
  return out;
}
on(cellKeys.map(k => `change:${k}`).join(' ') + ' sheet:opened', () => getAttrs(cellKeys, v => setChanged(shapes(v))));
// 운항: 누른 칸의 파손(1) · 화재(2) 를 켜고 끈다
CELLS.forEach(([y, x]) => on(`clicked:m${y}x${x}`, () => getAttrs([`cellst_${y}_${x}`, 'map_tool'], v =>
  setAttrs({ [`cellst_${y}_${x}`]: String((num(v[`cellst_${y}_${x}`]) || 0) ^ (num(v.map_tool) === 2 ? 2 : 1)) }))));

// ── 퀘스트 · 플라이트: 경과 수가 리미트를 넘으면 이름표를 뒤집는다
seq(8).forEach(n => level('rd', 'quest_round', n));
seq(6).forEach(n => level('scn', 'flight_scene', n));
[['quest_round', 'quest_limit', 'quest_over'], ['flight_scene', 'flight_limit', 'flight_over']].forEach(([a, b, o]) =>
  on(`change:${a} change:${b} sheet:opened`, () => getAttrs([a, b], v => { const m = num(v[b]); setChanged({ [o]: m !== null && (num(v[a]) || 0) > m ? '1' : '0' }); })));

// ── 플라이트 에리어도 75칸: 고른 것(0 비공정)을 놓고, 같은 것을 다시 누르면 지운다
const SPOT = ['', '◇', '◎', '♡', '×', '출발', '경유', '도착'];
seq(75).forEach(i => on(`clicked:sp${i}`, () => getAttrs(['flight_tool', 'flight_at', `spot${i}`], v => {
  const t = num(v.flight_tool) || 0;
  if (!t) return setAttrs({ flight_at: num(v.flight_at) === i ? '' : String(i) });
  const n = num(v[`spot${i}`]) === t ? 0 : t;
  setAttrs({ [`spot${i}`]: String(n), [`spott${i}`]: SPOT[n] });
})));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. 굴린 결과로 시트의 값을 바꾸지 않는다 (다시 굴릴 수 있어서)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const text = (v, k) => String(v[k] || '').trim();
const shipName = v => (text(v, 'ship_name') ? `${text(v, 'ship_name')}호` : '');
// o: title 제목 · by 이름 · txt 앞에 오는 글 · kv [[이름, 값] …] 셋까지 (빈 값은 뺀다) · eff 뒤에 오는 글 · warn 알림 | rolls 굴림 칸 | computed 결과 → computed 칸
function post(o, rolls, computed) {
  const kv = (o.kv || []).filter(([, x]) => x !== '' && x != null);
  const s = `&{template:skynauts}${rolls || ''}${field('title', o.title)}${field('by', o.by)}${field('txt', o.txt)}${kv.map(([k, x], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, x)).join('')}${field('eff', o.eff)}${field('warn', o.warn)}`;
  startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
}

// ── 행동 판정: 큰 눈 둘의 합 ≥ 난이도 (비우면 7). 6 이 둘 이상 = 스페셜, 모든 눈 ≤ 펌블치 = 펌블 (스페셜이 먼저)
//   특화한 능력마다 주사위 +1, 취약한 능력마다 펌블치 1 → +1 (2026-12-27 사용자 확인). 식은 BCDice SkynautsBouken 의 nSNt#f 와 같다
const AB = ['', '기술', '감각', '교양', '신체'];
// 난전 · 근거리처럼 펌블치가 오르는 때는 「펌블치 +」 칸에 손으로 적는다. 1 ~ 6
const fumbleOf = (v, a, b) => clamp(1 + (on1(v[`bad${a}`]) ? 1 : 0) + (a !== b && on1(v[`bad${b}`]) ? 1 : 0) + (num(v.fumble_add) || 0), 1, 6);
function check(v, title, a, b) {
  const n = diceOf(v, a, b), fb = fumbleOf(v, a, b), df = num(v.difficulty), t = df === null ? 7 : df, ab = a === b ? AB[a] : `${AB[a]} · ${AB[b]}`;
  const rolls = ` {{ok=[[0]]}} {{total=[[0]]}}${seq(n).map(i => ` {{g${i}=[[0]]}}`).join('')}${seq(n).map(i => ` {{d${i}=[[1d6]]}}`).join('')}`;
  post({ title: `${title || ab} 판정`, by: text(v, 'character_name'), kv: [['능력', ab], ['난이도', String(t)], ['펌블치', String(fb)]] }, rolls, R => {
    const d = seq(n).map(i => R[`d${i}`].result), top = d.map((_, i) => i).sort((x, y) => d[y] - d[x] || x - y).slice(0, 2), total = d[top[0]] + d[top[1]];
    const out = { ok: total === 12 ? 1 : d.every(x => x <= fb) ? 2 : total >= t ? 3 : 4, total };
    d.forEach((_, i) => { out[`g${i + 1}`] = top.includes(i) ? 1 : 0; });
    return out;
  });
}
const CHECK_KEYS = [...ABK, 'dice_add', 'fumble_add', 'difficulty', 'character_name'];
CHECKS.forEach(([name, a, b], i) => on(`clicked:ro${i + 1}`, () => getAttrs(CHECK_KEYS, v => check(v, name, a, b))));
on('clicked:free', () => getAttrs([...CHECK_KEYS, 'free_a', 'free_b'], v => check(v, '', num(v.free_a) || 1, num(v.free_b) || 4)));

// ── 대미지: D46[화재]/2 = 두 발, 한 발마다 세로 1D6 · 가로 2D6 에 떨어져 그 칸과 4 · 6 방향 칸을 맞힌다
//   숫자는 숫자판 방향 (8 위 · 2 아래 · 4 왼쪽 · 6 오른쪽). S = 진동, F = 화재 줄임말
const SHOTS = 9;
function readPower(s) {
  const m = String(s || '').replace(/\s/g, '').replace(/／/g, '/').match(/^D([1-46-9]{0,8})(\[.+\]|SF|FS|S|F)?\/(\d{1,2})$/i);
  if (!m || !+m[3]) return null;
  const sp = !m[2] ? '' : m[2][0] === '[' ? m[2].slice(1, -1) : [...m[2].toUpperCase()].map(c => (c === 'S' ? '진동' : '화재')).join(' · ');
  return { dirs: [5, ...[...m[1]].map(Number)], special: sp, shots: +m[3] };
}
const WP = i => ['name', 'power', 'effect'].map(k => `wp${i}_${k}`);
seq(5).forEach(i => on(`clicked:hit${i}`, () => getAttrs([...WP(i), 'ship_name'], v => {
  const [name, power, effect] = WP(i).map(k => text(v, k)), p = readPower(power), o = { title: name || '포격', by: shipName(v), kv: [['포격력', power]] };
  if (!name && !power) return;
  if (!p) return post({ ...o, eff: effect, warn: power ? '포격력 표기를 읽을 수 없음' : '포격력이 비어 있음' });
  if (p.shots > SHOTS) return post({ ...o, warn: `한 번에 ${SHOTS}발까지` });
  o.kv.push(['특수', p.special]);
  const rolls = CELLS.map(([y, x]) => ` {{c${y}x${x}=[[0]]}}`).join('') + seq(p.shots).map(n => ` {{y${n}=[[1d6]]}} {{x${n}=[[2d6]]}}`).join('');
  post(o, rolls, R => {
    const out = Object.fromEntries(CELLS.map(([y, x]) => [`c${y}x${x}`, 0]));
    seq(p.shots).forEach(n => new Set(p.dirs).forEach(k => {
      const c = `c${R[`y${n}`].result + 1 - Math.floor((k - 1) / 3)}x${R[`x${n}`].result + (k - 1) % 3 - 1}`;
      if (c in out) out[c] = out[c] * 10 + n;   // 두 발이 겹치면 12 처럼 이어 적는다
    }));
    return out;
  });
})));

// ── 항행표
on('clicked:voy', () => getAttrs(['flight_name'], v => post({ title: '항행표', by: text(v, 'flight_name') }, ' {{tres=[[0]]}} {{vy=[[1d6]]}}', R => {
  const d = R.vy.result;
  return { tres: `스폿 ${d < 4 ? 1 : d < 6 ? 2 : 3}개 전진` };
})));

// ── 말풍선: 적은 것을 채팅에 올린다. 빈 줄은 그대로 둔다
seq(SKILL_ROWS).forEach(i => on(`clicked:so${i}`, () => getAttrs([...['name', 'timing', 'effect', 'max', 'used'].map(k => `sk${i}_${k}`), 'character_name'], v => {
  const [name, timing, effect, max] = ['name', 'timing', 'effect', 'max'].map(k => text(v, `sk${i}_${k}`));
  if (name || effect) post({ title: name || '스킬', by: text(v, 'character_name'), kv: [['타이밍', timing], ['사용횟수', num(max) ? `${num(v[`sk${i}_used`]) || 0} / ${num(max)}` : '']], eff: effect });
})));
[['se', 'eq', 5], ['sd', 'dk', 2], ['sw', 'wp', 5, [['포격력', 'power']]], ['sc', 'ct', 1], ['sg', 'en', 1, [['속력', 'speed'], ['연비', 'fuel']]]].forEach(([btn, pre, n, extra = []]) =>
  seq(n).forEach(i => on(`clicked:${btn}${i}`, () => getAttrs([...['name', 'effect', ...extra.map(x => x[1])].map(k => `${pre}${i}_${k}`), 'ship_name'], v => {
    const name = text(v, `${pre}${i}_name`), eff = text(v, `${pre}${i}_effect`), kv = extra.map(([t, k]) => [t, text(v, `${pre}${i}_${k}`)]);
    if (name || eff || kv.some(x => x[1])) post({ title: name || '파츠', by: shipName(v), kv, eff });
  }))));
seq(5).forEach(i => on(`clicked:ss${i}`, () => getAttrs(['name', 'task', 'effect', 'desc'].map(k => `st${i}_${k}`), v => {
  const [name, task, effect, desc] = ['name', 'task', 'effect', 'desc'].map(k => text(v, `st${i}_${k}`));
  if (name || task || effect || desc) post({ title: name || `Stage ${i}`, by: name ? `Stage ${i}` : '', txt: desc, kv: [['대처 태스크', task], ['스테이지 이펙트', effect]] });
})));
