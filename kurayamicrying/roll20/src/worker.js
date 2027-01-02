// 쿠라야미쿠라인 sheet worker — 눈금 · 광기 접기 · 능력치 판정 · 파멸 판정 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const ABILITY = /*@ABILITY*/, ITEMS = /*@ITEMS*/, MED = /*@MED*/, N = /*@N*/;
const GREAT = 1, FUMBLE = 10;   // 1 은 대성공, 10 은 대실패

// ── 눈금: 누른 칸까지 채우고, 맨 끝 칸을 다시 누르면 하나 줄인다
[['erosion', 'er'], ['sanity', 'sa']].forEach(([key, act]) => {
  for (let i = 1; i <= N[key]; i++) on(`clicked:${act}${i}`, () => getAttrs([key], v => setAttrs({ [key]: String(num(v[key]) === i ? i - 1 : i) }, { silent: true })));
});

// ── 광기는 남에게 보이지 않게 접는 칸이라 시트를 열 때 접어 둔다
on('clicked:fold', () => getAttrs(['madness_open'], v => setAttrs({ madness_open: num(v.madness_open) ? '' : '1' }, { silent: true })));
on('sheet:opened', () => getAttrs(['sheet_version', 'madness_open'], v => {
  const set = {};
  if (num(v.sheet_version) < 1) Object.assign(set, { sheet_version: '1', sanity: String(N.sanity) });   // 이성은 누구나 10 에서 시작
  if (text(v.madness_open)) set.madness_open = '';
  if (Object.keys(set).length) setAttrs(set, { silent: true });
}));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => text(s).replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, ' / ').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/@｛/g, '＠｛');
const fields = o => Object.entries(o).map(([k, v]) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`)).join('');
const TPL = '&{template:kurayamicrying}';
const SLOTS = Array.from({ length: N.dice }, (_, i) => [`d${i + 1}`, `s${i + 1}`]).flat();
const ZEROS = SLOTS.map(k => ` {{${k}=[[0]]}}`).join('');
const say = (v, title, info) => startRoll(`${TPL}${fields({ title, who: v.character_name, ...info })}`, r => finishRoll(r.rollId, {}));
const cast = (v, count, title, info, judge) => startRoll(`${TPL}${ZEROS} {{ds=[[${count}d10]]}}${fields({ title, who: v.character_name, ...info, dice: 1 })}`, r => {
  const out = Object.fromEntries(SLOTS.map(k => [k, 0]));
  r.results.ds.dice.forEach((d, i) => { out[`d${i + 1}`] = d; out[`s${i + 1}`] = judge(d); });
  finishRoll(r.rollId, out);
});

// 능력치 판정: 평정이면 2개, 발광이면 3개. 실조한 능력치는 10 말고는 모두 실패
Object.entries(ABILITY).forEach(([k, name]) => on(`clicked:${k}`, () => getAttrs(['character_name', 'sheet_type', 'mad', k, `${k}_bad`], v => {
  const mad = v.sheet_type !== 'ruin' && num(v.mad) === 1, bad = num(v[`${k}_bad`]) === 1, goal = num(v[k]);
  cast(v, mad ? 3 : 2, `${name} 판정`, { info: [`목표치 ${goal} 이하`, mad && '발광', bad && '실조'].filter(Boolean).join(' · '), red: mad ? 1 : '' },
    d => (d === FUMBLE ? 4 : bad ? 3 : d === GREAT ? 1 : d <= goal ? 2 : 3));
})));

// 파멸 판정: 1 개만 굴린다. 목표치 = 침식 − (이성 + 인연의 수). 이하이거나 1 이면 파멸, 10 이면 생환
const TIE = Array.from({ length: N.ties }, (_, i) => `tie${i + 1}_name`);
on('clicked:doom', () => getAttrs(['character_name', 'erosion', 'sanity', ...TIE], v => {
  const ties = TIE.filter(k => text(v[k])).length, goal = num(v.erosion) - (num(v.sanity) + ties);
  cast(v, 1, '파멸 판정', { info: `목표치 ${String(goal).replace('-', '−')} = 침식 ${num(v.erosion)} − (이성 ${num(v.sanity)} + 인연 ${ties})`, red: 1 }, d => (d !== FUMBLE && (d === GREAT || d <= goal) ? 5 : 6));
}));

// 채팅으로: 아이템 · 광기 · 부정
Object.entries(ITEMS).forEach(([k, [name, rule]]) => on(`clicked:say${k}`, () => getAttrs(['character_name', 'sheet_type'], v => say(v, name, { text: rule || MED[v.sheet_type === 'ruin' ? 1 : 0] }))));
[['kurayami', '쿠라야미'], ['tokoyami', '토코야미'], ['taboo', '금기']].forEach(([k, name]) => on(`clicked:say${k}`, () => getAttrs(['character_name', k, `${k}_name`], v => {
  if (text(v[k]) || text(v[`${k}_name`])) say(v, name, { name: v[`${k}_name`], text: v[k], red: 1 });
})));
const HEADS = [['timing', '타이밍'], ['target', '대상'], ['dodge', '회피'], ['ban', '금칙'], ['stack', '효과의 중복']];
const taint = (i, act, heads) => on(`clicked:${act}`, () => { const p = `taint${i}_`; getAttrs(['character_name', `${p}name`, `${p}effect`, ...heads.map(([k]) => p + k)], v => {
  if (text(v[`${p}name`])) say(v, v[`${p}name`], { info: heads.filter(([k]) => text(v[p + k])).map(([k, t]) => `${t} ${text(v[p + k])}`).join(' · '), text: v[`${p}effect`] });
}); });
[1, 2, 3, 4, 5].forEach(i => taint(i, `taint${i}`, HEADS.slice(0, 4)));
[1, 2].forEach(i => taint(i, `taint${i}r`, HEADS));
