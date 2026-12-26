// 로스트 레코드 sheet worker — 판정 · 레코드 사용 · FBE · 세이브/로드 · 회상/고별 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const txt = v => String(v == null ? '' : v).trim();
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
const AB = { fight: '투쟁', harmony: '조화', survival: '생존' }, ABS = Object.keys(AB);
const REGRET = ['', '응보', '확인', '구제', '후견', '구가', '부흥'];
const BATTERY = 20;                       // 배터리 칸 수 (build.py 와 같게)
const kept = v => txt(v.power) !== '';    // 전력 칸을 쓰는 시트인가 — 비워 두면 전력을 따지지 않는다

// ════════ 파생 값 ════════ FBE 발동 단추(이름 · 수 · 쓸 수 있는지)와 고른 레코드의 이름
const REC = seq(6, i => [`r${i}`, `r${i}_type`, `r${i}_fbe`]).flat();
const NEED = [...REC, 'power', 'fbe_used', 'rec'], SHOW = ['love', 'hate'].flatMap(k => [`${k}_n`, `${k}_names`, `${k}_ok`]).concat('rec_name');
const label = (v, i) => txt(v[`r${i}`]) || txt(v[`r${i}_fbe`]) || '사용';
const fbeOf = (v, t) => seq(6, i => i).filter(i => num(v[`r${i}_type`]) === t && txt(v[`r${i}_fbe`]));
const usable = (v, n) => n > 0 && !num(v.fbe_used) && (!kept(v) || n <= num(v.power));
const derived = v => {
  const i = kept(v) && num(v.power) < 1 ? 0 : num(v.rec), o = { rec: String(i), rec_name: i ? label(v, i) : '' };   // 전력 0 이면 레코드를 쓸 수 없다
  ['love', 'hate'].forEach((k, j) => { const a = fbeOf(v, j + 1); o[`${k}_n`] = String(a.length); o[`${k}_names`] = a.map(i => txt(v[`r${i}_fbe`])).join(' · '); o[`${k}_ok`] = usable(v, a.length) ? '1' : '0'; });
  return o;
};
// 값과 파생 값을 한 번에 넣는다 (바뀐 칸만, 다른 이벤트를 부르지 않게 silent)
const apply = (set = {}) => getAttrs([...NEED, ...SHOW, ...Object.keys(set)], v => {
  const to = { ...set, ...derived({ ...v, ...set }) }, out = {};
  Object.keys(to).forEach(k => { if (String(v[k]) !== String(to[k])) out[k] = to[k]; });
  if (Object.keys(out).length) setAttrs(out, { silent: true });
});
on([...NEED.map(k => `change:${k}`), 'sheet:opened'].join(' '), () => apply());
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if (num(v.sheet_version) < 1) setAttrs({ sheet_version: 1 }, { silent: true }); }));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => txt(s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const roll = (k, x) => ` {{${k}=[[${x}]]}}`;
const pairs = (a, b, rows) => rows.filter(([, x]) => txt(x)).map(([k, x], i) => field(a + (i + 1), k) + field(b + (i + 1), x)).join('');
const kv = rows => pairs('k', 'v', rows);
const zeros = a => a.map(k => roll(k, 0)).join('');
const TPL = '&{template:lostrecord}';
const head = (title, who) => field('title', title) + field('who', who);
const send = s => startRoll(TPL + s, r => finishRoll(r.rollId, {}));

// ── 판정: 2D6(레코드를 쓰면 3D6 중 높은 2개) + 능력치 + 수정치. 6 · 6 은 자동 성공
const cast = o => startRoll(`${TPL}${zeros(['d1', 'd2', 'd3', 'tot', 'ok', 'got'])}${roll('ds', o.rec ? '3d6' : '2d6')}${head(o.n ? `${o.n} · ${AB[o.k]}` : `${AB[o.k]} 판정`, o.who)}`
  + `${kv([[AB[o.k], o.v], ['수정치', o.m ? (o.m > 0 ? '+' : '') + o.m : ''], ['난이도', o.dif || ''], ['레코드', o.rec], ['미련으로 리롤', o.re]])} {{chk=1}}`, r => {
  const d = r.results.ds.dice, top = d.map((_, i) => i).sort((a, b) => d[b] - d[a] || a - b).slice(0, 2), sum = top.reduce((s, i) => s + d[i], 0), tot = sum + o.v + o.m, auto = sum === 12;
  const out = { tot, ok: auto ? 3 : !o.dif ? 0 : tot >= o.dif ? 1 : 2 };
  out.got = o.n === '일반 발굴' && (out.ok === 1 || auto) ? (tot >= 13 ? 3 : tot >= 10 ? 2 : 1) : 0;
  seq(3, i => { out[`d${i}`] = d[i - 1] ? d[i - 1] + (top.includes(i - 1) ? 0 : 10) : 0; });
  finishRoll(r.rollId, out);
});
[['fight', 'fight'], ['fightatk', 'fight', '공격'], ['fightdig', 'fight', '무기 발굴', 10], ['harmony', 'harmony'], ['harmonyask', 'harmony', '제안'],
  ['survival', 'survival'], ['survivalrun', 'survival', '이탈'], ['survivaldig', 'survival', '일반 발굴', 7]].forEach(([b, k, n, dif]) => on(`clicked:${b}`, () => getAttrs([k, 'mod', 'diff', 'character_name', ...NEED], v => {
  const i = num(v.rec), p = num(v.power), rec = i ? label(v, i) : '';
  const o = { k, n: n || '', v: num(v[k]), m: num(v.mod), dif: dif || num(v.diff), rec, who: txt(v.character_name) };
  apply({ rec: '0', mod: '0', diff: '', last: JSON.stringify(o), ...(rec && kept(v) ? { power: String(p - 1) } : {}) });
  cast(o);
})));
// 미련으로 리롤: 직전 판정을 같은 값으로 다시 굴린다
seq(6, i => on(`clicked:u${i}roll`, () => getAttrs(['last', `u${i}`, `u${i}_re`], v => {
  let o = null; try { o = JSON.parse(v.last); } catch (e) { /* 아직 굴린 판정이 없음 */ }
  if (o && AB[o.k] && num(v[`u${i}_re`])) cast({ ...o, re: txt(v[`u${i}`]) || '사용' });
})));

// ── 전력 · 휴식
const power = f => getAttrs(['power', 'power_max'], v => apply({ power: String(Math.max(0, txt(v.power_max) ? Math.min(num(v.power_max), f(num(v.power))) : f(num(v.power)))) }));
on('clicked:powup', () => power(p => p + 1));
on('clicked:powdn', () => power(p => p - 1));
seq(BATTERY, i => on(`clicked:p${i}`, () => power(p => (p === i ? i - 1 : i))));
on('clicked:rest', () => getAttrs(['power', 'power_max', 'character_name'], v => {
  if (!txt(v.power_max)) return;
  apply({ power: String(num(v.power_max)) });
  send(head('휴식', v.character_name) + kv([['전력', `${num(v.power)} → ${num(v.power_max)}`]]));
}));

// ── 세이브 · 로드. 줄 = 미련 u · 레코드 r · 메모 m
const LINES = [['미련', 'u', 6], ['레코드', 'r', 6], ['메모', 'm', 7]], LK = LINES.flatMap(([, p, n]) => seq(n, i => p + i));
const SAVE = ABS.map(k => `${k}_save`), filled = (v, k) => txt(v[k]) || (k[0] === 'r' && txt(v[`${k}_fbe`]));
const COST = p => `?{세이브|${p > 0 ? '전력 1 소비,1|' : ''}재생 · 종료 페이즈 (전력 없이),0}`;
on('clicked:save', () => getAttrs([...ABS, 'power', 'character_name'], w => {
  startRoll(`${TPL}${zeros(['pc', 'pa', 'pb'])}${kept(w) ? roll('cost', COST(num(w.power))) : ''}${head('세이브', w.character_name)}${kv(ABS.map(k => [AB[k], w[k]]))} {{sav=1}}`, r => getAttrs([...ABS, ...LK, ...seq(6, i => `r${i}_fbe`), 'power'], v => {
    const c = r.results.cost ? r.results.cost.result : 0, p = num(v.power), set = c ? { power: String(p - c) } : {};
    ABS.forEach(k => { set[`${k}_save`] = txt(v[k]); });
    LK.forEach(k => { if (filled(v, k)) set[`${k}_sv`] = '1'; });
    apply(set);
    finishRoll(r.rollId, { pc: c, pa: p, pb: p - c });
  }));
}));
// 로드: 능력치만 세이브 값으로. 세이브 안 한 줄은 지우지 않고 몇 줄인지 알린다
on('clicked:load', () => getAttrs([...ABS, ...SAVE, ...LK, ...LK.map(k => `${k}_sv`), ...seq(6, i => `r${i}_fbe`), 'character_name'], v => {
  const set = {}, was = k => txt(v[k]), now = k => txt(v[`${k}_save`]) || was(k);
  ABS.forEach(k => { set[k] = now(k); });
  apply(set);
  const lost = LINES.map(([t, p, n]) => [t, seq(n, i => p + i).filter(k => filled(v, k) && !num(v[`${k}_sv`])).length || '']);
  send(head('로드', v.character_name) + kv(ABS.map(k => [AB[k], was(k) === now(k) ? was(k) : `${was(k) || 0} → ${now(k)}`])) + pairs('l', 'w', lost));
}));

// ════════ 미련 ════════ 내용 고르기 · 회상(리롤) · 고별(대상이 레코드의 빈 줄로)
const toggle = (k, x) => getAttrs([k], v => apply({ [k]: num(v[k]) === x ? '0' : String(x) }));
seq(6, i => {
  seq(6, t => on(`clicked:u${i}t${t}`, () => toggle(`u${i}_type`, t)));
  const card = (v, title, mark) => { if (txt(v[`u${i}`])) send(head(title, v.character_name) + field('tgt', v[`u${i}`]) + ` {{${mark}=1}}` + kv([['미련', REGRET[num(v[`u${i}_type`])]]])); };
  on(`clicked:u${i}re`, () => getAttrs([`u${i}`, `u${i}_type`, `u${i}_re`, 'character_name'], v => {
    if (num(v[`u${i}_re`])) { apply({ [`u${i}_re`]: '0' }); return; }
    apply({ [`u${i}_re`]: '1', recall: '1' }); card(v, '회상', 'recall');
  }));
  on(`clicked:u${i}bye`, () => getAttrs([`u${i}`, `u${i}_type`, `u${i}_bye`, 'character_name', ...REC], v => {
    if (num(v[`u${i}_bye`])) { apply({ [`u${i}_bye`]: '0' }); return; }
    const t = txt(v[`u${i}`]), set = { [`u${i}_bye`]: '1', farewell: '1' }, rows = seq(6, j => j), to = rows.find(j => !txt(v[`r${j}`]) && !txt(v[`r${j}_fbe`]));
    if (t && to && !rows.some(j => txt(v[`r${j}`]) === t)) { set[`r${to}`] = t; set[`r${to}_sv`] = '0'; }
    apply(set); card(v, '고별', 'bye');
  }));
});

// ════════ 레코드 ════════ 사랑/증오 · 판정에 쓰기 · FBE 발동
seq(6, i => {
  on(`clicked:r${i}love`, () => toggle(`r${i}_type`, 1));
  on(`clicked:r${i}hate`, () => toggle(`r${i}_type`, 2));
  on(`clicked:r${i}use`, () => toggle('rec', i));
});
on('clicked:recoff', () => apply({ rec: '0' }));
[['fbelove', 1, '사랑'], ['fbehate', 2, '증오']].forEach(([b, t, name]) => on(`clicked:${b}`, () => getAttrs([...NEED, ...seq(6, i => `r${i}_effect`), 'character_name'], v => {
  const a = fbeOf(v, t), p = num(v.power);
  if (!usable(v, a.length)) return;
  apply({ fbe_used: '1', ...(kept(v) ? { power: String(p - a.length) } : {}) });
  send(head(`${name} FBE`, v.character_name) + kv([['전력', kept(v) ? `${p} → ${p - a.length}` : '']]) + a.map((i, n) => field(`f${n + 1}`, v[`r${i}_fbe`]) + field(`e${n + 1}`, v[`r${i}_effect`])).join(''));
})));

// ════════ 퀘스트 시트 ════════
const QUEST = [['개요', 'q_summary'], ['당사자', 'q_people'], ['현황', 'q_now'], ['결과 예측', 'q_result'], ['관계자', 'q_related']];
on('clicked:quest', () => getAttrs(['q_name', ...QUEST.map(q => q[1])], v => send(field('title', '퀘스트') + field('tgt', v.q_name) + ' {{qst=1}}' + pairs('f', 'e', QUEST.map(([t, k]) => [t, v[k]])))));
