// 사무라이 블레이드 sheet worker — 자동 계산 (굴림은 아래 "굴림" 구역)
'use strict';

// ── 특기 리스트: 열 A~F = 재능 · 숙달 · 이지 · 신체 · 감성 · 심연, 특기 칸 A2~F12, 기본 목표치 A2_value~
const COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
const FIELD_NAMES = ['재능', '숙달', '이지', '신체', '감성', '심연'];
const SK = [
  ['질서', '괴물', '인덕', '천계', '방패', '몽', '신기', '성신', '의료', '기도', '애'],
  ['현세', '이형', '경비', '규정', '맨손', '지', '곤봉', '수행', '기계', '각인', '희'],
  ['창조', '요괴', '교섭', '계승', '총', '수', '활', '탐구', '학문', '주문', '비'],
  ['파괴', '짐승', '운동', '혈통', '도검', '화', '장병', '파사', '조종', '기공', '노'],
  ['상야', '빙의', '지각', '운명', '편쇄', '풍', '닌구', '환상', '전뇌', '염력', '락'],
  ['혼돈', '죽음', '은밀', '신비', '발톱', '영', '주물', '윤회', '범죄', '마법', '증']];
const SKILL_IDS = COLS.flatMap(c => SK[0].map((_, r) => `${c}${r + 2}`));
const ITEMS = ['방진', '병기', '영측', '약품', '탈것', '호부'];

const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? null : n; };
const pos = id => ({ f: COLS.indexOf(id[0]), r: +id.slice(1) - 2 });
// 특기 표기 《분야n/특기》 (룰북 표기 — 모술11/유언비어). 특기 리스트에 없는 이름은 《이름》 그대로
const skTag = (s, name) => (s ? `《${FIELD_NAMES[s.f]}${s.r + 2}/${SK[s.f][s.r]}》` : `《${name}》`);
// 2026-12 번역 바꾸기 전 이름 → 지금 이름 (예전에 적어 둔 어빌리티 기능 칸도 그대로 판정)
const OLD_SK = { 꿈: '몽', 사랑: '애', 규칙: '규정', 땅: '지', 기쁨: '희', 물: '수', 슬픔: '비', 불꽃: '화', 분노: '노', 바람: '풍', 안락: '락', 조아: '발톱', 영혼: '영', 미움: '증' };
const findSkill = s => {
  let n = String(s || '').replace(/[《》〈〉<>\s]/g, '');
  n = OLD_SK[n] || n;
  for (let f = 0; f < 6; f++) { const r = SK[f].findIndex(x => x === n); if (r >= 0) return { f, r, id: `${COLS[f]}${r + 2}` }; }
  return null;
};

// ── 기본 목표치 = 5 + 칸 수 (룰북 150쪽): 세로 한 칸 1, 옆 분야는 분야 1 + 공백 1, 칠한 공백은 없는 것으로. 상한 없음 (특급 《운동》 22 예시).
//    판정 때 난이도를 더한다
const GAPS = ['gap_a', 'gap_b', 'gap_c', 'gap_d', 'gap_e'];
function dist(a, b, gap) {
  let d = Math.abs(a.r - b.r);
  for (let k = Math.min(a.f, b.f); k < Math.max(a.f, b.f); k++) d += gap[k];
  return d;
}
const TKEYS = [...SKILL_IDS, ...GAPS];
function targets(v) {
  const gap = GAPS.map(g => (on1(v[g]) ? 1 : 2)), src = SKILL_IDS.filter(id => on1(v[id])).map(pos), out = {};
  SKILL_IDS.forEach(id => { const p = pos(id); out[id] = src.length ? 5 + Math.min(...src.map(s => dist(s, p, gap))) : null; });
  return out;
}
const calcTargets = () => getAttrs(TKEYS, v => {
  const T = targets(v);
  setAttrs(Object.fromEntries(SKILL_IDS.map(id => [`${id}_value`, T[id] == null ? '' : String(T[id])])), { silent: true });
});
on([...TKEYS.map(k => `change:${k.toLowerCase()}`), 'sheet:opened'].join(' '), calcTargets);

// ── 생명력 기본치 = 레벨 (룰북 113쪽 ⑨, 레벨이 바뀌면 다시 맞춤 · 그 뒤 손으로 고쳐도 됨) · 총합 = 기본치 + 장비품
on('change:level', () => getAttrs(['level'], v => { const lv = num(v.level); if (lv != null) setAttrs({ hp_base: lv }); }));
on('change:hp_base change:hp_equip sheet:opened', () => getAttrs(['hp_base', 'hp_equip'], v => {
  const b = num(v.hp_base), e = num(v.hp_equip);
  setAttrs({ hp_max: b == null && e == null ? '' : (b || 0) + (e || 0) }, { silent: true });
}));


// ── 아이템 개수 칸 (0~3): 누른 칸까지, 채워진 마지막 칸을 다시 누르면 하나 줄임
for (let i = 1; i <= 6; i++) for (let k = 1; k <= 3; k++) on(`clicked:it${i}c${k}`, () => getAttrs([`it${i}_n`], v => setAttrs({ [`it${i}_n`]: (num(v[`it${i}_n`]) || 0) === k ? k - 1 : k })));

// ── 새 시트
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if ((num(v.sheet_version) || 0) < 1) setAttrs({ sheet_version: 1 }, { silent: true }); }));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸(ok · total · tres)은 매크로 앞쪽에 둔다.
// 공개: roll_display_to 가 "/w gm " 이면 GM 에게 귓속말

// 줄바꿈은 Roll20 의 %NEWLINE% 로 (날 줄바꿈은 채팅 명령을 끊는다)
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const prefix = v => (String(v.roll_display_to || '').trim() ? '/w gm ' : '');
const TPL = '&{template:samuraiblade}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
const info = (v, { title, sub, eff, note }) => post(`${prefix(v)}${TPL}${field('title', title)}${field('sub', sub)}${field('note', note)}${field('eff', eff)}`);

const sgn = n => (n > 0 ? `+${n}` : String(n));
const DIF = { 0: '하급', 5: '중급', 10: '상급', 15: '특급' };
const CTX = [...TKEYS, 'roll_display_to', 'mod', 'boost', 'dif', 'awakened', 'gs1', 'gs2', 'bs2', 'defense'];
const withCtx = (extra, cb) => getAttrs([...CTX, ...extra], v => cb(v, targets(v)));

// 행위 판정 (룰북 150 · 151쪽): 2D6 + 부스트 1 마다 1D6, 모든 눈의 합 + 수정 = 달성치 ≥ 목표치면 성공.
//   6 이 2개 이상 = 스페셜 (달성치와 관계없이 성공), 1 이 2개 이상 = 펌블 (실패 · 펌블 표). 둘 다면 스페셜.
//   공격 판정의 스페셜 = 크리티컬 히트: 대미지 × 6 의 개수 (165쪽).
// 목표치 = 기본 목표치 + 난이도 (BS 주박이면 한 단계 위). 【각성】 부스트 +1, 공격(타이밍에 '공격') 때 GS 고양 +1, 방어 판정 때 GS 축복 +1
const MAXD = 12;
const FUMBLE = ['부조 — 뭔가 상태가 이상하다. 이 사이클 동안 화투와 어빌리티를 사용할 수 없게 된다.', '불운 — 정신 차려 보니 없어졌다! 임의의 아이템 1개를 잃어버린다.',
  '습격 — 방심했다! 자신의 【생명력】을 1D6점 잃는다.', '계산 밖 — 통한의 실수! 자신 이외의 PC의 【생명력】을 1D6점 잃게 한다.',
  '책모 — 적의 음모인가? 무작위로 【BS】 1개를 받는다.', '소실 — 화투가 사라진다! 자신에게 손패가 있을 경우, 원하는 손패 1장을 버린다.'];
function judge(dice, add, t, ft) {
  const six = dice.filter(d => d === 6).length, one = dice.filter(d => d === 1).length, total = dice.reduce((a, d) => a + d, 0) + add;
  const ok = six >= 2 ? 1 : one >= 2 ? 2 : t == null ? 0 : total >= t ? 3 : 4;
  return ok === 2 ? { ok, total, six, fres: FUMBLE[(ft || 1) - 1] } : { ok, total, six };
}
// 크리티컬 히트(공격의 스페셜): 대미지 × 6 의 개수 — 도장 밑에 짧게
const critOf = (r, attack) => (attack && r.ok === 1 ? `대미지×${r.six}` : '');
// 마지막 판정 (주사위 고치기 단추가 씀): last_dice = 눈을 이어 적은 글 (최대 12개), last_roll = 다시 계산에 필요한 것 (JSON)
const remember = (dice, roll) => setAttrs({ last_dice: dice.join(''), last_roll: JSON.stringify(roll) }, { silent: true });
function check(v, T, { title, id, attack = false, eff, head }) {
  const p = pos(id), base = T[id], defense = !attack && on1(v.defense);
  const sel = [0, 5, 10, 15].includes(num(v.dif)) ? num(v.dif) : 0, curse = on1(v.bs2) ? 5 : 0, dif = Math.min(15, sel + curse);
  const boost = Math.max(0, num(v.boost) || 0) + (on1(v.awakened) ? 1 : 0) + (attack && on1(v.gs1) ? 1 : 0) + (defense && on1(v.gs2) ? 1 : 0);
  const nd = Math.min(MAXD, 2 + boost), m = num(v.mod) || 0, t = base == null ? null : base + dif;
  const sub = [head, defense && '방어 판정', `${DIF[dif]}${dif ? ` +${dif}` : ''}`, t != null && `목표치 ${t}`, boost && `부스트 +${boost}`, m && `수정치 ${sgn(m)}`].filter(Boolean).join(' · ');
  const notes = [curse && 'BS 주박 · 난이도 한 단계 위', on1(v.awakened) && '각성 · 부스트 +1', attack && on1(v.gs1) && 'GS 고양 · 부스트 +1', defense && on1(v.gs2) && 'GS 축복 · 부스트 +1'].filter(Boolean).join(' / ');
  const ks = Array.from({ length: nd }, (_, i) => `d${i + 1}`);
  const s = `${prefix(v)}${TPL} {{ok=[[0]]}} {{total=[[0]]}} {{fres=[[0]]}} {{crit=[[0]]}} ${ks.map(k => `{{${k}=[[1d6]]}}`).join(' ')} {{ft=[[1d6]]}}`
    + `${attack ? ' {{atk=1}}' : ''}${m ? field('add', sgn(m)) : ''}${field('title', title)}${field('sub', sub)}${field('note', notes)}${field('eff', eff)}`;
  post(s, R => {
    const dice = ks.map(k => R[k].result), r = judge(dice, m, t, R.ft.result);
    remember(dice, { title, t, m, attack, eff: eff || '' });
    const out = { ok: r.ok, total: r.total, crit: critOf(r, attack) };
    if (r.fres) out.fres = r.fres;
    return out;
  });
}

// ── 주사위 고치기: 마지막 판정의 눈을 물음 창에 보여 주고, 고친 눈으로 다시 계산 (룰북 152쪽 화투 「다시 굴리기」,
//    【운명유전】 · 【명경지수】 같은 눈 바꾸기). 바꿀 눈은 숫자를 고쳐 적고, 다시 굴릴 눈은 0. 앞자리 0 은 숫자에서 빠지므로 왼쪽을 0 으로 채움
const FIXQ = '주사위 눈 (바꿀 눈은 고쳐 적고 다시 굴릴 눈은 0)';
on('clicked:fix', () => getAttrs(['roll_display_to', 'last_dice', 'last_roll'], v => {
  let L = null;
  try { L = JSON.parse(v.last_roll || 'null'); } catch (e) { L = null; }
  const old = String(v.last_dice || '').replace(/[^1-6]/g, '').split('').map(Number);
  if (!L || !old.length) return info(v, { title: '주사위 고치기', eff: '고칠 판정이 없습니다. 판정을 먼저 굴려 주세요.' });
  const n = old.length, idx = Array.from({ length: n }, (_, i) => i + 1);
  const s = `${prefix(v)}${TPL} {{fsub=[[0]]}} {{ok=[[0]]}} {{total=[[0]]}} {{fres=[[0]]}} {{crit=[[0]]}}`
    + ` ${idx.map(i => `{{f${i}=[[0]]}}`).join(' ')} {{fq=[[?{${FIXQ}|${old.join('')}}]]}} ${idx.map(i => `{{x${i}=[[1d6]]}}`).join(' ')} {{ft=[[1d6]]}} {{fx=1}}`
    + `${L.attack ? ' {{atk=1}}' : ''}${L.m ? field('add', sgn(L.m)) : ''}${field('title', `${L.title || '판정'} · 주사위 고침`)}${field('eff', L.eff)}`;
  post(s, R => {
    const typed = String(Math.abs(Math.round(R.fq.result || 0))).padStart(n, '0').slice(0, n).split('').map(Number);
    let re = 0;
    const dice = typed.map((d, i) => (d === 0 ? (re++, R[`x${i + 1}`].result) : d >= 1 && d <= 6 ? d : old[i]));
    const r = judge(dice, L.m || 0, L.t == null ? null : L.t, R.ft.result);
    remember(dice, L);
    const out = { fsub: `${old.join(' ')} → ${dice.join(' ')}${re ? ` (다시 굴림 ${re}개)` : ''}`, ok: r.ok, total: r.total, crit: critOf(r, L.attack),
      ...Object.fromEntries(dice.map((d, i) => [`f${i + 1}`, d])) };
    if (r.fres) out.fres = r.fres;
    return out;
  });
}));

// 특기 칸 이름 → 그 특기로 판정
on(SKILL_IDS.map(id => `clicked:r${id.toLowerCase()}`).join(' '), e => {
  const m = (e.triggerName || '').match(/clicked:r([a-f])(\d+)$/i);
  if (!m) return;
  const id = m[1].toUpperCase() + m[2], p = pos(id);
  withCtx([], (v, T) => check(v, T, { title: `${skTag(p)} 판정`, id }));
});

// 어빌리티: 기능 칸의 특기로 판정 (특기가 아니면 효과만 채팅에)
for (let lv = 1; lv <= 7; lv++) {
  const keys = ['name', 'cond', 'timing', 'skill', 'range', 'target', 'count', 'effect'].map(k => `ab${lv}_${k}`);
  on(`clicked:ab${lv}`, () => withCtx(keys, (v, T) => {
    const g = k => (v[`ab${lv}_${k}`] || '').trim(), nm = g('name') || '어빌리티', tim = g('timing'), sk = g('skill').replace(/[《》]/g, ''), s = findSkill(sk);
    if (!s) return info(v, { title: `【${nm}】`, sub: [tim && `타이밍 ${tim}`, g('target') && `대상 ${g('target')}`, g('count') && `회수 ${g('count')}`].filter(Boolean).join(' · '), eff: v[`ab${lv}_effect`] });
    check(v, T, { title: `【${nm}】`, id: s.id, attack: /공격/.test(tim), eff: v[`ab${lv}_effect`], head: [tim, skTag(s, sk)].filter(Boolean).join(' · ') });
  }));
}

// 아이템 사용: 개수 하나 줄이고 채팅에
ITEMS.forEach((n, i) => on(`clicked:it${i + 1}`, () => getAttrs([`it${i + 1}_n`, 'roll_display_to'], v => {
  const left = Math.max(0, Math.min(3, num(v[`it${i + 1}_n`]) || 0));
  if (!left) return info(v, { title: `【아이템】 ${n}`, note: '남은 개수 0' });
  setAttrs({ [`it${i + 1}_n`]: left - 1 });
  info(v, { title: `【아이템】 ${n} 사용`, sub: `남은 개수 ${left} → ${left - 1}` });
})));

// 굴림표 (범용 장면 · 카르마 장면 = 2D6, 펌블 · 감정 = 1D6)
const TABLES = [['범용 장면 표', 2, { 2: '피 냄새가 콧속을 간질인다. 사건인가 사고인가? 무령도가 싸움의 기척을 알린다.', 3: '청렴한 분위기가 감돈다. 귀를 기울이면 새나 벌레 소리, 바람에 흔들리는 나무 소리가 들려온다.', 4: '높은 건물의 옥상. 주위를 한눈에 둘러볼 수 있는 곳에 서서 아래를 내려다본다.', 5: '세계의 끝 같은 암흑. 어둠 속에서 누군가의 기척이 꿈틀거린다…….', 6: '평온한 시간이 지나간다. 잠시나마 싸움을 잊을 수 있을 것 같다.', 7: '밝은 햇살에 감싸인다. 설령 절망의 구렁텅이에 있더라도 한 가닥 희망을 확신할 수 있다. 이 장면에서 개시 판정을 할 경우 「부스트+1」할 수 있다.', 8: '봉마의 시각, 상야와 현세의 경계선이 흔들리는 시각. 어디선가 분명치 않은 목소리나 소리가 새어 나온다.', 9: '갑자기 하늘을 구름이 뒤덮는다. 비가 내리기 시작하자 사람들이 처마를 찾아 뛰어간다.', 10: '한 줄기 바람이 지나간다. 머리카락과 옷이 크게 흔들리고, 무언가 일어날 예감이 든다.', 11: '사람들이 오가고 거리의 소란이 들려온다. 여느 때의 번화가 풍경이지만…….', 12: '이건…… 꿈인가? 끝났을 터인 과거가 기억 속에서 되살아난다.' }],
  ['카르마 장면 표', 2, { 2: '과거 기억의 한 페이지. 세피아 빛 세계는 마치 오래된 사진 같다.', 3: '눈이 내리는 차가운 하늘 아래, 온통 은빛 세계가 펼쳐져 있다.', 4: '청렴한 숲 속, 나뭇잎 사이로 햇살이 쏟아진다.', 5: '칠흑 같은 어둠. 하지만 어딘가 다정함을 느낄 수 있다.', 6: '하늘 가득한 별. 금방이라도 별이 쏟아질 것 같다.', 7: '커다란 빛에 감싸인 실루엣이 서서히 형태를 띠며 나타난다.', 8: '풀과 나무가 흔들리는 초원, 먼 하늘에 무지개가 걸려 있다.', 9: '바람이 휘몰아치는 옛 전장. 지난날의 싸움이 흔적으로 남아 있다.', 10: '마천루의 거리. 네온 속에는 자기 혼자밖에 없다.', 11: '쨍쨍 빛나는 태양 아래, 바다의 파도 소리가 들려온다.', 12: '미래 세계의 풍경. 그 세계에 자신은 있는 것일까!?' }],
  ['펌블 표', 1, { 1: '부조 — 뭔가 상태가 이상하다. 이 사이클 동안 화투와 어빌리티를 사용할 수 없게 된다.', 2: '불운 — 정신 차려 보니 없어졌다! 임의의 아이템 1개를 잃어버린다.', 3: '습격 — 방심했다! 자신의 【생명력】을 1D6점 잃는다.', 4: '계산 밖 — 통한의 실수! 자신 이외의 PC의 【생명력】을 1D6점 잃게 한다.', 5: '책모 — 적의 음모인가? 무작위로 【BS】 1개를 받는다.', 6: '소실 — 화투가 사라진다! 자신에게 손패가 있을 경우, 원하는 손패 1장을 버린다.' }],
  ['감정 표', 1, { 1: '공감(+감정) / 불신(−감정)', 2: '우정(+감정) / 분노(−감정)', 3: '애정(+감정) / 질투(−감정)', 4: '충성(+감정) / 모멸(−감정)', 5: '동경(+감정) / 열등감(−감정)', 6: '광신(+감정) / 살의(−감정)' }]];
TABLES.forEach(([n, d, tab], i) => on(`clicked:t${i + 1}`, () => getAttrs(['roll_display_to'], v => {
  post(`${prefix(v)}${TPL} {{tres=[[0]]}} {{te1=[[1d6]]}}${d === 2 ? ' {{te2=[[1d6]]}}' : ''}${field('title', n)}`,
    R => ({ tres: tab[R.te1.result + (d === 2 ? R.te2.result : 0)] || '' }));
})));
[1, 2].forEach(n => on(`clicked:nd${n}`, () => getAttrs(['roll_display_to'], v => {
  const ks = Array.from({ length: n }, (_, i) => `n${i + 1}`);
  post(`${prefix(v)}${TPL} {{total=[[0]]}} ${ks.map(k => `{{${k}=[[1d6]]}}`).join(' ')}${field('title', `${n}D6`)}`, R => ({ total: ks.reduce((a, k) => a + R[k].result, 0) }));
})));

// GM 귓속말은 시트의 롤 단추(value 가 /w gm 으로 시작)로 보낸다 — 워커를 거치지 않는 Roll20 기본 방식
