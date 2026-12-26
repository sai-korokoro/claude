// 언성듀엣 sheet worker. 바탕: darkdaysdrive/roll20 의 worker.js
'use strict';

const seq = n => Array.from({ length: n }, (_, i) => i + 1);
const on1 = v => v === '1' || v === 1 || v === 'on';
const num = v => { const n = parseInt(String(v == null ? '' : v).trim(), 10); return Number.isNaN(n) ? null : n; };

on('sheet:opened', () => setAttrs({ sheet_version: 1 }, { silent: true }));

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const TPL = '&{template:unsungduet}';
const post = (s, computed) => startRoll(TPL + s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));

const ROLE = { b: '바인더', s: '시프터' };
const shift = (v, p) => v[`p${p}_role`] === 's';                                   // 시프터인가
const who = (v, p) => String(v[`p${p}_name`] || '').trim() || ROLE[v[`p${p}_role`]] || ROLE.b;
const night = (v, p) => (shift(v, p) ? ' {{night=1}}' : '');
const verdict = (total, depth) => (depth == null ? 0 : total >= depth ? 1 : 2);     // 이계심도 이상이면 성공
const PLUS = ' {{plus=[프래그먼트 효과 +2](~@{character_id}|plus)}}';

// 판정: 바인더 2D6 의 합 · 시프터 1D10. 바인더의 값은 「프래그먼트 효과 +2」 가 이어 쓰게 적어 둔다 (채팅 단추는 이름만 넘겨 준다)
seq(2).forEach(p => on(`clicked:judge${p}`, () => getAttrs([`p${p}_role`, `p${p}_name`, 'depth'], v => {
  const s = shift(v, p), depth = num(v.depth);
  post(` {{ok=[[0]]}} {{total=[[0]]}}${s ? ' {{t1=[[1d10]]}}' : ' {{d1=[[1d6]]}} {{d2=[[1d6]]}}'}${night(v, p)}`
    + `${field('title', `${ROLE[s ? 's' : 'b']} 판정`)}${field('sub', who(v, p))}${field('depth', depth)}${s ? '' : PLUS}`, R => {
    const total = s ? R.t1.result : R.d1.result + R.d2.result;
    if (!s) setAttrs({ last_sum: total, last_p: p }, { silent: true });
    return { ok: verdict(total, depth), total };
  });
})));

// 프래그먼트 효과: 마지막 바인더 판정에 +2, 빈 마름모를 앞에서부터 하나 채운다. 7번째부터는 이계화로 늘린 횟수
const EFF = seq(18).map(i => `feff${i}`);
on('clicked:plus', () => getAttrs([...EFF, 'last_sum', 'last_p', 'p1_name', 'p2_name', 'p1_role', 'p2_role', 'depth'], v => {
  const before = num(v.last_sum), free = EFF.find(k => !on1(v[k]));
  if (before == null) return;
  if (!free) return post(`${field('title', '프래그먼트 효과')}${field('plain', '남은 횟수 없음')}`);
  const n = EFF.filter(k => on1(v[k])).length + 1, total = before + 2, depth = num(v.depth);
  setAttrs({ [free]: '1', last_sum: total }, { silent: true });
  post(` {{ok=[[0]]}} {{total=[[0]]}}${field('title', '프래그먼트 효과')}${field('sub', n > 6 ? `이계화 ${n}번째` : `${n}번째`)}`
    + `${field('who', who(v, v.last_p))}${field('before', before)}${field('depth', depth)}${PLUS}`, () => ({ ok: verdict(total, depth), total }));
}));

// 프래그먼트 · 베리언트: 채팅에 출력 (망각이면 베리언트까지)
seq(2).forEach(p => seq(6).forEach(i => {
  const k = `p${p}_frag${i}`;
  on(`clicked:say${p}${i}`, () => getAttrs([`${k}_name`, `${k}_var`, `${k}_lost`, `p${p}_name`, `p${p}_role`], v => {
    const lost = on1(v[`${k}_lost`]), name = String(v[`${k}_name`] || '').trim(), vari = lost ? String(v[`${k}_var`] || '').trim() : '';
    if (name || vari) post(`${night(v, p)}${field('title', lost ? '베리언트' : '프래그먼트')}${field('sub', who(v, p))}${field(lost ? 'lost' : 'frag', name)}${field('vari', vari)}`);
  }));
}));

// 베리언트 저항: 1D6, 나온 수만큼 두 사람의 망각을 되돌린다 (고르는 것은 손으로)
on('clicked:resist', () => post(` {{total=[[0]]}} {{r1=[[1d6]]}} {{dusk=1}}${field('title', '베리언트 저항')}`, R => ({ total: R.r1.result })));
