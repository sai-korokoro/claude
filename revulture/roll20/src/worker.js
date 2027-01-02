// 광쇄의 리벌처 sheet worker — 지어드 에너지 · 실드 · 감정회로 · 퍼지 · 어택판정 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const txt = v => String(v == null ? '' : v).trim();
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));

// ════════ 지어드 에너지 ════════
// d1~d24 = 가진 에너지의 눈 (1~6, 고른 것은 +10, 빈칸 0). 늘 앞에서부터 채운다.
// 상한(지어드 에너지 × 2)을 넘겨도 무엇을 버릴지는 플레이어 몫 → 다 넣어 두고 en_over 로 알리기만 한다
const SLOTS = 24, EN = seq(SLOTS, i => `d${i}`), POOL = [...EN, 'energy'];
const read = v => EN.map(k => num(v[k])).filter(Boolean);
const face = x => (x > 10 ? x - 10 : x);
const cap = v => Math.max(0, num(v.energy)) * 2;
const put = (a, v) => {
  const p = a.slice(0, SLOTS);
  return { ...Object.fromEntries(EN.map((k, i) => [k, String(p[i] || 0)])), en_n: String(p.length), en_sel: String(p.filter(x => x > 10).length), en_cap: String(cap(v)), en_over: p.length > cap(v) ? '1' : '0' };
};
const change = f => getAttrs(POOL, v => setAttrs(put(f(read(v)), v), { silent: true }));
EN.forEach((k, i) => on(`clicked:p${i + 1}`, () => change(a => a.map((x, j) => (j === i ? (x > 10 ? x - 10 : x + 10) : x)))));
[['inc', 1], ['dec', -1]].forEach(([b, d]) => on(`clicked:${b}`, () => change(a => a.map(x => (x > 10 ? 10 + Math.min(6, Math.max(1, x - 10 + d)) : x)))));

// ── 파생 값: 상한 · 독트린의 어택판정 단추 (내용에 「어택판정: N」이 있을 때만)
const DOC = ['ra', 'rb', 'rc', 'rd', 're', 'ma', 'mb', 'mc', 'md', 'me', 'g', 'gb', 'gc', 'ta', 'tb', 'tc'];
const derive = () => getAttrs([...POOL, 'en_cap', 'en_over', ...DOC.flatMap(k => [`${k}_do`, `${k}_atk`])], v => {
  const to = { en_cap: cap(v), en_over: read(v).length > cap(v) ? 1 : 0 }, set = {};
  DOC.forEach(k => { to[`${k}_atk`] = /어택\s*판정\s*[:：]?\s*[\[\d]/.test(v[`${k}_do`]) ? 1 : 0; });
  Object.entries(to).forEach(([k, x]) => { if (String(v[k]) !== String(x)) set[k] = String(x); });
  if (Object.keys(set).length) setAttrs(set, { silent: true });
});
on(['change:energy', ...DOC.map(k => `change:${k}_do`), 'sheet:opened'].join(' '), derive);
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if (num(v.sheet_version) < 1) setAttrs({ sheet_version: 1 }, { silent: true }); }));

// ════════ 실드 ════════ 남은 칸을 누르면 그 칸부터 깨지고, 깨진 칸을 누르면 그 칸까지 되살아난다
[['sh', 'shield'], ['ss', 's_shield']].forEach(([b, k]) => seq(12, i => on(`clicked:${b}${i}`, () => getAttrs([k], v => setAttrs({ [k]: String(i <= num(v[k]) ? i - 1 : i) })))));
[['du', 'durability'], ['sd', 's_durability']].forEach(([b, k]) => [['up', 1], ['dn', -1]].forEach(([s, d]) => on(`clicked:${b}${s}`, () => getAttrs([k], v => setAttrs({ [k]: String(Math.max(0, num(v[k]) + d)) })))));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => txt(s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const roll = (k, x) => ` {{${k}=[[${x}]]}}`;
const kv = rows => rows.filter(([, x]) => txt(x)).map(([k, x], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, x)).join('');
const CARD_DICE = 20, CARD_USED = 8;   // 카드에 그리는 주사위 수 (build.py 와 같게)
const DICE = seq(CARD_DICE, i => `d${i}`);
const TPL = '&{template:revulture}';
const zeros = [...DICE, 'mo', 'mr', 'pl', 'hit', 'cr'].map(k => roll(k, 0)).join('');
const faces = (dice, miss) => ({ ...Object.fromEntries(DICE.map((k, i) => [k, dice[i] ? dice[i] + (miss(dice[i]) ? 10 : 0) : 0])), mo: Math.max(0, dice.length - CARD_DICE), mr: dice.slice(CARD_DICE).join(', ') || 0 });
const used = a => a.slice(0, CARD_USED).map((x, i) => roll(`u${i + 1}`, x)).join('') + field('um', a.slice(CARD_USED).join(', '));
const send = s => startRoll(TPL + s, r => finishRoll(r.rollId, {}));
const rig = v => txt(v.frame) || v.character_name;

// 고른 에너지를 빼고 그 눈을 돌려준다
const picked = v => read(v).filter(x => x > 10).map(face);
const take = v => setAttrs(put(read(v).filter(x => x <= 10), v), { silent: true });
// 에너지 n개를 굴려 넣고 카드를 보낸다. extra(v) = 함께 바꿀 값
const gain = (n, head, v, extra) => startRoll(`${TPL}${zeros}${roll('ds', `${n}d6`)}${head} {{pool=1}}`, r => {
  const dice = r.results.ds.dice;
  getAttrs(POOL, w => {
    const a = [...read(w), ...dice];
    setAttrs({ ...put(a, w), ...(extra || {}) }, { silent: true });
    finishRoll(r.rollId, { ...faces(dice, () => false), pl: Math.min(SLOTS, a.length) });
  });
});
[['gain', v => num(v.energy)], ['gone', () => 1]].forEach(([b, f]) => on(`clicked:${b}`, () => getAttrs(['energy', 'frame', 'character_name'], v => {
  if (f(v) > 0) gain(f(v), field('title', '지어드 에너지 획득') + field('who', rig(v)), v);
})));
on('clicked:spend', () => getAttrs([...POOL, 'frame', 'character_name'], v => {
  const a = picked(v);
  if (!a.length) return;
  take(v);
  startRoll(`${TPL}${roll('pl', 0)}${field('title', '지어드 에너지 소비')}${field('who', rig(v))}${used(a)} {{pool=1}}`, r => finishRoll(r.rollId, { pl: read(v).length - a.length }));
}));
[['mvn', 'nmove', '노멀 무브'], ['mvb', 'bmove', '부스트 무브']].forEach(([b, k, name]) => on(`clicked:${b}`, () => getAttrs([...POOL, k, `${k}_cost`, 'frame', 'character_name'], v => {
  const a = picked(v), far = txt(v[k]), cost = txt(v[`${k}_cost`]);
  if (a.length) take(v);
  send(field('title', name) + field('who', rig(v)) + kv([['거리', far && `${far}셀까지`], ['소비 에너지', a.length ? '' : cost && `${cost}개`]]) + used(a));
})));

// ── 퍼지: 실드 · 내구력을 초기치로, 지어드 에너지만큼 획득. 다시 누르면 표시만 지운다
on('clicked:purge', () => getAttrs(['purge', 'shield_max', 'durability_max', 'energy', 'frame', 'character_name'], v => {
  if (num(v.purge)) { setAttrs({ purge: '0' }); return; }
  const set = { purge: '1', shield: txt(v.shield_max), durability: txt(v.durability_max) };
  if (num(v.energy) > 0) gain(num(v.energy), field('title', '퍼지') + field('who', rig(v)), v, set);
  else { setAttrs(set); send(field('title', '퍼지') + field('who', rig(v))); }
}));

// ── 감정회로: 0 남음 · 1 사용 · 2 번아웃
const CIRCUIT = [1, 2, 3], ST = CIRCUIT.map(i => `e${i}_st`);
const circuit = (v, i, to) => {
  const a = CIRCUIT.map(k => (k === i ? to : num(v[`e${k}_st`]))), cnt = x => String(a.filter(y => y === x).length);
  return { [`e${i}_st`]: String(to), e_left: cnt(0), e_used: cnt(1), e_burn: cnt(2) };
};
CIRCUIT.forEach(i => {
  on(`clicked:e${i}cyc`, () => getAttrs(ST, v => setAttrs(circuit(v, i, (num(v[`e${i}_st`]) + 1) % 3), { silent: true })));
  [['en', '지어드 에너지 획득'], ['sp', '지어드 스피어 집중 전개']].forEach(([b, what]) => on(`clicked:e${i}${b}`, () => getAttrs([...ST, `e${i}`, 'purge', 'character_name'], v => {
    const st = num(v[`e${i}_st`]);
    if (st > 1 || num(v.purge)) return;
    const head = field('title', st ? '번아웃' : '감정회로') + field('who', v.character_name) + field('mem', v[`e${i}`]) + field('do', what), set = circuit(v, i, st + 1);
    if (b === 'en') gain(1, head, v, set);
    else { setAttrs(set, { silent: true }); send(head); }
  })));
});

// ── 어택판정: 목표치 이하 = 히트, 1 = 크리티컬(2히트). 주사위 수 · 목표치는 적힌 글에서 읽어 먼저 채워 묻는다
const diceIn = t => { const m = /어택\s*판정\s*[:：]?\s*(\d+)\s*다이스/.exec(t || '') || /(\d+)\s*다이스/.exec(t || ''); return m ? m[1] : 1; };
const attack = (head, n, target, tail, done) => startRoll(`${TPL}${zeros}${roll('ds', `?{다이스|${n}}d6`)}${head}${kv(tail.kv || [])}${roll('tg', `?{목표치|${target}}`)} {{atk=1}}${tail.used || ''}${field('eff', tail.eff)}`, r => {
  const dice = r.results.ds.dice, t = r.results.tg.result, hit = dice.filter(d => d <= t).length, cr = t > 0 ? dice.filter(d => d === 1).length : 0;
  finishRoll(r.rollId, { ...faces(dice, d => d > t), hit: hit + cr, cr });
  if (done) done();
});
// 목표치: 숫자면 그대로, 「낮은 · 높은 쪽의 눈」 「소비 에너지의 눈」은 고른 에너지에서, 그 밖은 3
const targetOf = (t, a) => (/^\d+$/.test(txt(t)) ? txt(t) : a.length && /낮/.test(t) ? Math.min(...a) : a.length && /높|의\s*눈/.test(t) ? Math.max(...a) : 3);
const WK = k => ['name', 'range', 'cost', 'target', 'effect'].map(x => `${k}_${x}`);
const cell = x => (txt(x) ? `${txt(x)}셀` : '');
['w1', 'w2'].forEach(k => on(`clicked:${k}atk`, () => getAttrs([...WK(k), ...POOL, 'character_name'], v => {
  const a = picked(v);
  attack(field('title', txt(v[`${k}_name`]) || '웨폰') + field('who', v.character_name), diceIn(v[`${k}_effect`]), targetOf(v[`${k}_target`], a),
    { kv: [['사정거리', cell(v[`${k}_range`])]], used: used(a), eff: v[`${k}_effect`] }, a.length ? () => take(v) : null);
})));

// ── 소라바미의 독트린: 채팅에는 내용만 (조건은 미션 중 공개되지 않는다)
const DOC_NAME = k => `${{ r: '리액션', m: '메인', g: '제노사이드', t: '트리거' }[k[0]]} 독트린 ${(k[1] || 'a').toUpperCase()}`;
const foe = v => (txt(v.s_type) ? `${txt(v.s_type)} 소라바미` : '소라바미');
DOC.forEach(k => {
  const head = v => field('title', DOC_NAME(k)) + field('who', foe(v));
  on(`clicked:${k}out`, () => getAttrs([`${k}_do`, 's_type'], v => send(head(v) + field('eff', v[`${k}_do`]))));
  on(`clicked:${k}atk`, () => getAttrs([`${k}_do`, 's_type'], v => { const m = /목표치\s*[:：]?\s*(\d)/.exec(v[`${k}_do`] || ''); attack(head(v), diceIn(v[`${k}_do`]), m ? m[1] : 3, { eff: v[`${k}_do`] }); }));
});

// ── 말풍선: 웨폰 · 어빌리티 · 어치브먼트를 그대로 보낸다
['w1', 'w2', 'x1', 'x2', 'x3', 'x4'].forEach(k => on(`clicked:${k}out`, () => getAttrs([...WK(k), 'character_name'], v => {
  const g = x => txt(v[`${k}_${x}`]);
  send(field('title', g('name') || '웨폰') + field('who', v.character_name) + kv([['사정거리', cell(g('range'))], ['소비 에너지', g('cost') && `${g('cost')}개`], ['목표치', g('target')]]) + field('eff', g('effect')));
})));
[['a', 4, '어빌리티'], ['y', 6, '어빌리티'], ['z', 6, '어치브먼트']].forEach(([p, n, name]) => seq(n, i => on(`clicked:${p}${i}out`, () => getAttrs([`${p}${i}_name`, `${p}${i}_timing`, `${p}${i}_effect`, 'character_name'], v => {
  const g = x => v[`${p}${i}_${x}`];
  send(field('title', txt(g('name')) || name) + field('who', v.character_name) + kv([['타이밍', g('timing')]]) + field('eff', g('effect')));
}))));
