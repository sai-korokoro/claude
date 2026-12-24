// 양키&요그=소토스 sheet worker — 자동 계산 (굴림은 아래 "굴림" 구역). 바탕: killdeath/roll20/src/worker.js
'use strict';

// ── 특기 리스트: 열 A~F = 약점 · 동아리 · 중학 시절 · 취미 · 스타일 · 취향, 특기 칸 A2~F12, 목표치 A2_value~
const COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
const FIELD_NAMES = ['약점', '동아리', '중학 시절', '취미', '스타일', '취향'];
const SK = [
  ['어른', '공부', '패배', '곤충', '부모', '이성', '고독', '고소', '어둠', '호러', '아이'],
  ['유도', '프로레슬링', '태권도', '가라테', '복싱', '귀가', '검도', '야구', '응원단', '과학', '문과'],
  ['악동', '통일', '아르바이트', '학원·교습', '싸움', '땡땡이', '모범생', '놀러 다니기', '흉내 내기', '동아리', '아무것도 안 함'],
  ['음흉', '차·바이크', '집안일', '요리', '운동', '수행', '패션', '어울리기', '잠자기', '게임', '독서'],
  ['적당적당', '바보', '오라오라', '열혈', '경파', '자연체', '연파', '자기애', '시커먼 속내', '쿨', '인텔리'],
  ['빈둥거리기', '식사', '역전', '가족', '지배', '칭찬받기', '연애', '우정', '승리', '돈', '정적']];
const GAPS = ['gap_a', 'gap_b', 'gap_c', 'gap_d', 'gap_e'];   // k 번째 공백 = k 번째 분야 오른쪽 (E 는 처음부터 칠함)
const SKILL_IDS = COLS.flatMap(c => SK[0].map((_, r) => `${c}${r + 2}`));
const SKILL_ROWS = 8, FRIEND_ROWS = 6, NPC_ROWS = 6, WEAPON_ROWS = 3;
const seq = n => Array.from({ length: n }, (_, i) => i + 1);

const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
const pos = id => ({ f: COLS.indexOf(id[0]), r: +id.slice(1) - 2 });
const norm = s => String(s || '').replace(/[《》〈〉<>\s·・]/g, '');
// 특기 표기 《특기/분야n》 (룰북 표기 — 《오라오라/스타일4》). 특기 리스트에 없는 이름은 《이름》 그대로
const skTag = (s, name) => (s ? `《${SK[s.f][s.r]}/${FIELD_NAMES[s.f]}${s.r + 2}》` : `《${name}》`);
// 지정 특기 칸의 글 → 특기. 「동아리」는 중학 시절 특기 이름이기도 하고 분야 이름이기도 하므로 '특기/분야n' 꼴은 앞부분만 본다
const findSkill = s => {
  const n = norm(String(s || '').split('/')[0]);
  for (let f = 0; f < 6; f++) { const r = SK[f].findIndex(x => norm(x) === n); if (r >= 0) return { f, r, id: `${COLS[f]}${r + 2}` }; }
  return null;
};

// ── 목표치 = 5 + 거리 (세로 한 칸 1, 옆 분야 2 · 칠한 공백을 건너면 1). 열혈 수정 · 우정 수정이 붙으므로 상한 없이 그대로 보인다
function dist(a, b, gap) {
  let d = Math.abs(a.r - b.r);
  for (let k = Math.min(a.f, b.f); k < Math.max(a.f, b.f); k++) d += gap[k];
  return d;
}
const TKEYS = [...SKILL_IDS, ...GAPS];
function targets(v) {
  const gap = GAPS.map(g => (on1(v[g]) ? 1 : 2));
  const src = SKILL_IDS.filter(id => on1(v[id])).map(pos);
  const out = {};
  SKILL_IDS.forEach(id => { const p = pos(id); out[id] = src.length ? 5 + Math.min(...src.map(s => dist(s, p, gap))) : null; });
  return out;
}
const calcTargets = () => getAttrs(TKEYS, v => {
  const T = targets(v);
  setAttrs(Object.fromEntries(SKILL_IDS.map(id => [`${id}_value`, T[id] == null ? '' : String(T[id])])), { silent: true });
});
on([...TKEYS.map(k => `change:${k.toLowerCase()}`), 'sheet:opened'].join(' '), calcTargets);

// ── 펌블치 · 스페셜치: 기본 2 · 12 + 손 수정
const calcFumble = () => getAttrs(['fumble_adj', 'special_adj'], v => setAttrs({ fumble: 2 + (num(v.fumble_adj) || 0), special: 12 + (num(v.special_adj) || 0) }, { silent: true }));
on('change:fumble_adj change:special_adj sheet:opened', calcFumble);
[['fup', 'fumble_adj', 1], ['fdn', 'fumble_adj', -1], ['sup', 'special_adj', 1], ['sdn', 'special_adj', -1]].forEach(([b, k, d]) => {
  on(`clicked:${b}`, () => getAttrs([k], v => setAttrs({ [k]: Math.max(-12, Math.min(12, (num(v[k]) || 0) + d)) })));
});
on('clicked:frs', () => setAttrs({ fumble_adj: 0 }));
on('clicked:srs', () => setAttrs({ special_adj: 0 }));

// ── 텐션 · 지금 공격력/맷집
//   캐릭터: 1 전의 상실 · 2 공포(공격력 · 맷집 0) · 3 텐션 다운(공격력 0) · 4 보통 · 5 텐션 업(+1) · 6 진짜 빡침(+2) · 7 분노 MAX(+2D6). 화상이면 오르지 않는다
//   배드 양키: 격파되지 않은 병대 NPC 의 공격력 · 맷집을 더하고, 사신의 가호 1점 이상이면 둘 다 +2. 화상이면 공격력 −2 (최저 0)
const TENS = ['', '전의 상실', '공포', '텐션 다운', '보통', '텐션 업', '진짜 빡침', '분노 MAX'];
const tensTag = s => s.replace(/^(?!.*텐션)/, '텐션 ');   // 「텐션 업」처럼 이름에 이미 들어 있으면 덧붙이지 않는다
const tenOf = v => { const t = num(v.tension); return t === null ? 4 : Math.max(1, Math.min(7, t)); };
const typeOf = v => v.sheet_type || 'pc';
const NPCK = seq(NPC_ROWS).flatMap(i => [`npc${i}_atk`, `npc${i}_grit`, `npc${i}_out`]);
const PKEYS = ['sheet_type', 'attack', 'grit', 'tension', 'cond3', 'gaho', ...NPCK];
function power(v) {
  let a = num(v.attack) || 0, g = num(v.grit) || 0, dice = '';
  const burn = on1(v.cond3);
  if (typeOf(v) === 'by') {
    seq(NPC_ROWS).forEach(i => { if (!on1(v[`npc${i}_out`])) { a += num(v[`npc${i}_atk`]) || 0; g += num(v[`npc${i}_grit`]) || 0; } });
    if ((num(v.gaho) || 0) >= 1) { a += 2; g += 2; }
    if (burn) a = Math.max(0, a - 2);
  } else {
    const t = tenOf(v);
    if (t <= 3) a = 0;
    if (t <= 2) g = 0;
    if (!burn) { if (t === 5) a += 1; if (t === 6) a += 2; if (t === 7) dice = '2D6'; }
  }
  return { a, g, dice, text: dice ? `${a} + ${dice}` : String(a) };
}
const calcPower = () => getAttrs(PKEYS, v => {
  const p = power(v);
  setAttrs({ attack_now: p.text, grit_now: String(p.g), gaho_on: String(Math.max(0, Math.min(5, num(v.gaho) || 0))) }, { silent: true });
});
on([...PKEYS.map(k => `change:${k}`), 'sheet:opened'].join(' '), calcPower);
const step = d => getAttrs(['tension'], v => setAttrs({ tension: String(Math.max(1, Math.min(7, tenOf(v) + d))) }));
on('clicked:tup', () => step(1));
on('clicked:tdn', () => step(-1));

// ── 새 시트: 캐릭터의 처음 HP 는 15 (비어 있을 때만)
on('sheet:opened', () => getAttrs(['sheet_version', 'HP'], v => {
  if ((num(v.sheet_version) || 0) < 1) setAttrs({ sheet_version: 1, ...(String(v.HP || '').trim() ? {} : { HP: 15 }) }, { silent: true });
}));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다. 공개: roll_display_to 가 "/w gm " 이면 GM 에게 귓속말

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const prefix = v => (String(v.roll_display_to || '').trim() ? '/w gm ' : '');
const TPL = '&{template:yankee}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
const info = (v, { title, sub, warn, eff, kv = [] }) => post(`${prefix(v)}${TPL}${field('title', title)}${field('sub', sub)}${field('warn', warn)}`
  + kv.map(([k, x], i) => (x ? field(`k${i + 1}`, k) + field(`v${i + 1}`, x) : '')).join('') + field('eff', eff));

const fumOf = v => { const f = num(v.fumble); return f === null ? 2 : f; };
const spcOf = v => { const s = num(v.special); return s === null ? 12 : s; };
const sgn = n => (n > 0 ? `+${n}` : String(n));
const CTX = [...TKEYS, ...PKEYS, 'roll_display_to', 'fumble', 'special', 'mod', 'cond2', 'cond4', 'cond6'];
const withCtx = (extra, cb) => getAttrs([...new Set([...CTX, ...extra])], v => cb(v, targets(v)));
const FUMBLE = ['텐션 −1', '랜덤 변조 1개', '나에게 【우정도】가 있는 PC 전원 리스펙트 체크', '배드 양키의 사신의 가호 +1', '【HP】 −1D6', '텐션 +1'];

// 판정: 눈(2D6 합) ≤ 펌블치 → 펌블, ≥ 스페셜치 → 스페셜 (겹치면 스페셜치 = 펌블치 + 1 — 룰북 2·03·03), 아니면 눈 + 수정이 목표치 이상이면 성공
//   dmg: { expr, text } 를 주면 성공했을 때 대미지를 보인다. npc: 병대 NPC (펌블치 2 · 스페셜치 12 고정, 텐션 · 펌블 표 없음)
//   hot: 열혈 판정 — 특기를 굴려 정하고 텐션 수정을 목표치에 더한다
function check(v, { title, sub, warn, target, adds = [], dmg, eff, asu, afa = [], npc, hot, T }) {
  const pc = !npc && typeOf(v) === 'pc', fb = npc ? 2 : fumOf(v), sp = npc ? 12 : spcOf(v), t0 = tenOf(v);
  const list = [...adds];
  if (!npc) {
    if (num(v.mod)) list.push(['수정치', num(v.mod)]);
    if (on1(v.cond6)) list.push(['눈 가리기', -2]);
    if (hot && on1(v.cond2)) list.push(['저주', -2]);
  }
  const add = list.reduce((a, x) => a + x[1], 0);
  const parts = [sub, target != null && `목표치 ${target}`, ...list.map(([n, x]) => `${n} ${sgn(x)}`), !npc && fb !== 2 && `펌블치 ${fb}`, !npc && sp !== 12 && `스페셜치 ${sp}`].filter(Boolean);
  const fail = [...(pc && on1(v.cond4) ? ['골절 — 【HP】 −5'] : []), ...afa].join(' · ');
  const s = `${prefix(v)}${TPL} {{ok=[[0]]}} {{total=[[0]]}}${hot ? ' {{tgx=[[0]]}}' : ''}${pc ? ' {{fbx=[[0]]}}' : ''}${hot ? ' {{h1=[[1d6]]}} {{h2=[[1d6]]}} {{h3=[[1d6]]}}' : ''}`
    + ` {{d1=[[1d6]]}} {{d2=[[1d6]]}}${pc ? ' {{fd=[[1d6]]}}' : ''}${dmg ? ` {{dmg=[[${dmg.expr}]]}}` : ''}${add ? field('add', sgn(add)) : ''}`
    + `${field('title', title)}${field('sub', parts.join(' · '))}${field('warn', warn)}${dmg ? field('dms', dmg.text) : ''}${pc && !hot ? field('asp', '텐션 +1') : ''}${field('asu', asu)}${field('afa', fail)}${field('eff', eff)}`;
  post(s, R => {
    const n = R.d1.result + R.d2.result, tot = n + add, out = { total: tot };
    let tg = target;
    if (hot) {
      const p = { f: R.h1.result - 1, r: R.h2.result + R.h3.result - 2 }, base = T[`${COLS[p.f]}${p.r + 2}`], m = [0, 0, 0, 7, 5, 3, 1, -1][t0];
      tg = base == null ? null : t0 <= 2 ? 99 : base + m;
      out.tgx = `${skTag(p)} ${base == null ? '' : t0 <= 2 ? '절대 실패' : `목표치 ${base} ${m < 0 ? '−' : '+'} ${Math.abs(m)} = ${tg}`}`.trim();
    }
    out.ok = hot && t0 <= 2 ? 4 : n <= fb ? 2 : n >= sp ? 1 : tg == null ? 0 : tot >= tg ? 3 : 4;
    if (pc) out.fbx = FUMBLE[R.fd.result - 1];
    return out;
  });
}

// 특기 칸 이름 → 그 특기로 판정
on(SKILL_IDS.map(id => `clicked:r${id.toLowerCase()}`).join(' '), e => {
  const m = (e.triggerName || '').match(/clicked:r([a-f])(\d+)$/i);
  if (!m) return;
  const id = m[1].toUpperCase() + m[2];
  withCtx([], (v, T) => check(v, { title: `${skTag(pos(id))} 판정`, target: T[id] }));
});
on('clicked:hot', () => withCtx([], (v, T) => check(v, { title: '열혈 판정', sub: tensTag(TENS[tenOf(v)]), hot: true, T, asu: '【HP】 1 · 텐션 +1', afa: ['텐션 −1'] })));

// 대미지 = 기본 대미지 + 지금 공격력. 효과 글의 "(2D6+4)점 대미지 / 대미지 5점" 에서 기본 대미지를 찾는다
const DICE = /(\d+\s*[dD]\s*6(?:\s*[+\-−]\s*\d+)?|\d+)/.source;
const baseDamage = t => { const m = String(t || '').match(new RegExp(`${DICE}\\s*\\)?\\s*점의?\\s*대미지|대미지\\s*\\(?\\s*${DICE}\\s*\\)?\\s*점`)); return m ? (m[1] || m[2]).replace(/\s/g, '').replace(/−/g, '-').toUpperCase() : null; };
const damage = (v, base, label) => { const p = power(v); return { expr: `(${base}) + ${p.a}${p.dice ? ` + ${p.dice}` : ''}`, text: `${label || base} + 공격력 ${p.text}` }; };
on('clicked:dmg', () => withCtx([], v => { const d = damage(v, '?{기본 대미지|5}', '기본'); post(`${prefix(v)}${TPL} {{pdm=[[${d.expr}]]}}${field('title', '대미지')}${field('dms', d.text)}`); }));

// 양키 스킬: 주사위 = 지정 특기로 판정 (타입 공격이면 대미지까지), 말풍선 = 채팅에 출력. 지정 특기가 없는 보조 · 상주는 굴리지 않고 출력만
const NEED = { 전의상실: 1, 공포: 2, 텐션다운: 3, 보통: 4, 텐션업: 5, 진짜빡침: 6, 분노MAX: 7 };
const row = k => ['name', 'type', 'skill', 'tension', 'effect'].map(x => `sk${k}_${x}`);
const read = (v, k) => { const [name, type, skill, tension, effect] = row(k).map(x => String(v[x] || '').trim()); return { name: name || '양키 스킬', type, skill: skill.replace(/[《》]/g, '').trim(), tension, effect }; };
const tooLow = (v, need) => { const n = NEED[String(need || '').replace(/\s/g, '').replace(/max/i, 'MAX')]; return typeOf(v) === 'pc' && n && tenOf(v) < n ? `텐션 부족 — ${need} 이상 (지금 ${TENS[tenOf(v)]})` : ''; };
const show = (v, k) => { const s = read(v, k); info(v, { title: `【${s.name}】`, sub: [s.type, s.skill && s.skill !== '없음' && skTag(findSkill(s.skill), s.skill), typeOf(v) === 'pc' && s.tension && tensTag(s.tension)].filter(Boolean).join(' · '), warn: tooLow(v, s.tension), eff: s.effect }); };
const isWeapon = s => norm(s.name) === '무기공격';
seq(SKILL_ROWS).forEach(k => {
  on(`clicked:so${k}`, () => withCtx(row(k), v => show(v, k)));
  on(`clicked:sk${k}`, () => withCtx(row(k), (v, T) => {
    const s = read(v, k), p = findSkill(s.skill), none = !s.skill || s.skill === '없음';
    if (none && s.type !== '공격') return show(v, k);
    const o = { title: `【${s.name}】`, sub: [s.type, none ? '지정 특기 없음' : skTag(p, s.skill)].filter(Boolean).join(' · '), target: p ? T[p.id] : null, warn: tooLow(v, s.tension), eff: s.effect };
    if (isWeapon(s)) return weaponRoll(v, o, '?{무기 위력|1D6+2}', '?{다루기 힘듦|0}');
    const b = s.type === '공격' ? baseDamage(s.effect) : null;
    check(v, { ...o, dmg: b ? damage(v, b) : null });
  }));
});

// 무기 공격: 달성치 − 다루기 힘듦, 대미지 = 무기 위력 + 공격력. 물음 창으로 받을 때는 다루기 힘듦을 굴림 칸(hard)으로 받아 나중에 뺀다
function weaponRoll(v, o, power0, hard) {
  const pc = typeOf(v) === 'pc', d = damage(v, power0, '무기 위력'), blind = on1(v.cond6) ? -2 : 0, md = num(v.mod) || 0, fb = fumOf(v), sp = spcOf(v);
  const sub = [o.sub, o.target != null && `목표치 ${o.target}`, md && `수정치 ${sgn(md)}`, blind && '눈 가리기 -2'].filter(Boolean).join(' · ');
  post(`${prefix(v)}${TPL} {{ok=[[0]]}} {{total=[[0]]}}${pc ? ' {{fbx=[[0]]}}' : ''} {{d1=[[1d6]]}} {{d2=[[1d6]]}}${pc ? ' {{fd=[[1d6]]}}' : ''} {{add=[[0 - (${hard}) + ${md + blind}]]}} {{dmg=[[${d.expr}]]}}`
    + `${field('title', o.title)}${field('sub', sub)}${field('warn', o.warn)}${field('dms', d.text)}${pc ? field('asp', '텐션 +1') : ''}${pc && on1(v.cond4) ? field('afa', '골절 — 【HP】 −5') : ''}${field('eff', o.eff)}`, R => {
    const n = R.d1.result + R.d2.result, tot = n + R.add.result;
    return { total: tot, ok: n <= fb ? 2 : n >= sp ? 1 : o.target == null ? 0 : tot >= o.target ? 3 : 4, ...(pc ? { fbx: FUMBLE[R.fd.result - 1] } : {}) };
  });
}
// 무기 줄의 주사위: 양키 스킬 줄에서 【무기 공격】을 찾아 그 지정 특기로 판정
seq(WEAPON_ROWS).forEach(i => {
  const keys = ['name', 'hard', 'power', 'effect'].map(x => `wp${i}_${x}`);
  on(`clicked:wp${i}`, () => withCtx([...keys, ...seq(SKILL_ROWS).flatMap(row)], (v, T) => {
    const [name, hard, pw, eff] = keys.map(k => String(v[k] || '').trim()), s = seq(SKILL_ROWS).map(k => read(v, k)).find(isWeapon), p = s && findSkill(s.skill);
    const o = { title: `【무기 공격】 ${name}`.trim(), sub: [p ? skTag(p) : '지정 특기 없음', `다루기 힘듦 ${num(hard) || 0}`].join(' · '), target: p ? T[p.id] : null, warn: s ? tooLow(v, s.tension) : '', eff };
    const ok = /^\d+(D6)?([+-]\d+)?$/i.test(pw.replace(/\s/g, '').replace(/−/g, '-'));   // "없음"(권총) 처럼 수가 아니면 대미지 없이 판정만
    if (ok) weaponRoll(v, o, pw.replace(/\s/g, '').replace(/−/g, '-'), String(num(hard) || 0));
    else check(v, { ...o, adds: num(hard) ? [['다루기 힘듦', -num(hard)]] : [] });
  }));
});

// 친구: 우정 수정 = 리스펙트에 체크하고 달성치 +우정도, 투 플라톤 = 리스펙트에 체크하고 추가 대미지 우정도D6 (이미 체크돼 있으면 못 쓴다)
seq(FRIEND_ROWS).forEach(i => {
  const keys = ['name', 'rel', 'resp', 'val'].map(x => `da${i}_${x}`);
  const use = (btn, title, run) => on(`clicked:${btn}${i}`, () => getAttrs([...keys, 'roll_display_to'], v => {
    const nm = String(v[keys[0]] || '').trim(), n = Math.max(0, num(v[keys[3]]) || 0), t = `${title}${nm ? ` — ${nm}` : ''}`;
    if (on1(v[keys[2]])) return info(v, { title: t, warn: '리스펙트에 이미 체크 — 쓸 수 없음' });
    if (!n) return info(v, { title: t, warn: '우정도 0' });
    setAttrs({ [keys[2]]: '1' });
    run(v, t, n);
  }));
  use('ff', '우정 수정', (v, t, n) => info(v, { title: t, kv: [['달성치', `+${n}`]] }));
  use('tp', '투 플라톤', (v, t, n) => post(`${prefix(v)}${TPL} {{pdm=[[${n}D6]]}}${field('title', t)}${field('dms', `추가 대미지 우정도 ${n}D6`)}`));
});

// 병대 NPC 의 공격 (룰북 6·05): 때리기 2D6 이 5 이상이면 5 + 공격력, 무기 공격 2D6 − 다루기 힘듦이 7 이상이면 무기 위력 + 공격력
seq(NPC_ROWS).forEach(i => {
  const keys = [`npc${i}_name`, `npc${i}_kind`, `npc${i}_atk`];
  const head = (v, what) => ({ title: `【${what}】 ${String(v[keys[0]] || v[keys[1]] || '병대 NPC').trim()}`, sub: String(v[keys[1]] || '').trim() });
  on(`clicked:npa${i}`, () => withCtx(keys, v => { const a = num(v[keys[2]]) || 0; check(v, { ...head(v, '때리기'), target: 5, npc: true, dmg: { expr: `5 + ${a}`, text: `5 + 공격력 ${a}` } }); }));
  on(`clicked:npb${i}`, () => withCtx(keys, v => {
    const a = num(v[keys[2]]) || 0, h = head(v, '무기 공격');
    post(`${prefix(v)}${TPL} {{ok=[[0]]}} {{total=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}} {{add=[[0 - (?{다루기 힘듦|0})]]}} {{dmg=[[(?{무기 위력|1D6+2}) + ${a}]]}}${field('title', h.title)}${field('sub', [h.sub, '목표치 7'].filter(Boolean).join(' · '))}${field('dms', `무기 위력 + 공격력 ${a}`)}`, R => {
      const n = R.d1.result + R.d2.result, tot = n + R.add.result;
      return { total: tot, ok: n <= 2 ? 2 : n >= 12 ? 1 : tot >= 7 ? 3 : 4 };
    });
  }));
});

// 아이템: 하나 쓰고 채팅에 올린다. 반창고 HP +5 (출혈이면 오르지 않음 · 최대 HP 까지), 텐션 업 아이템 텐션 +1
[['band', '반창고'], ['up', '텐션 업 아이템'], ['potion', '포션'], ['charm', '부적']].forEach(([k, name]) => {
  on(`clicked:it${k}`, () => getAttrs([`it_${k}`, 'HP', 'HP_max', 'tension', 'cond5', 'sheet_type', 'roll_display_to'], v => {
    const left = num(v[`it_${k}`]) || 0;
    if (left <= 0) return info(v, { title: name, warn: '남은 개수가 없음' });
    const set = { [`it_${k}`]: left - 1 }, hp = num(v.HP) || 0, max = num(v.HP_max) || 50;
    let eff = { potion: '변조 1개 회복', charm: '판정 다시 굴림' }[k];
    if (k === 'band') { if (on1(v.cond5)) eff = '출혈 — 【HP】가 오르지 않음'; else { set.HP = Math.min(max, hp + 5); eff = `【HP】 ${hp} → ${set.HP}`; } }
    if (k === 'up' && typeOf(v) === 'pc') { const t = tenOf(v), n = Math.min(7, t + 1); set.tension = String(n); eff = `텐션 ${TENS[t]} → ${TENS[n]}`; }
    if (k === 'up' && typeOf(v) !== 'pc') eff = '텐션 +1';
    setAttrs(set);
    info(v, { title: name, sub: `남은 개수 ${left - 1}`, eff });
  }));
});

// 랜덤 특기 (1D6 분야 · 2D6 특기) · 변조 (1D6) · 1D6 · 2D6 · D66 (작은 눈이 십의 자리)
const CONDS = ['독', '저주', '화상', '골절', '출혈', '눈 가리기'];
const simple = (btn, cb) => on(`clicked:${btn}`, () => getAttrs(['roll_display_to'], cb));
simple('rsk', v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}} {{te2=[[1d6]]}} {{te3=[[1d6]]}}${field('title', '랜덤 특기')}`,
  R => ({ tres: skTag({ f: R.te1.result - 1, r: R.te2.result + R.te3.result - 2 }) })));
simple('rcd', v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}}${field('title', '랜덤 변조')}`, R => ({ tres: CONDS[R.te1.result - 1] })));
simple('nd1', v => post(`${prefix(v)}${TPL} {{total=[[0]]}} {{n1=[[1d6]]}}${field('title', '1D6')}`, R => ({ total: R.n1.result })));
simple('nd2', v => post(`${prefix(v)}${TPL} {{total=[[0]]}} {{n1=[[1d6]]}} {{n2=[[1d6]]}}${field('title', '2D6')}`, R => ({ total: R.n1.result + R.n2.result })));
simple('nd66', v => post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}} {{te2=[[1d6]]}}${field('title', 'D66')}`,
  R => ({ tres: String(Math.min(R.te1.result, R.te2.result) * 10 + Math.max(R.te1.result, R.te2.result)) })));

// GM 귓속말은 시트의 롤 단추(value 가 /w gm 으로 시작)로 보낸다 — 워커를 거치지 않는 Roll20 기본 방식
