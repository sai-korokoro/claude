// 은검의 스텔라나이츠 sheet worker — 꽃의 문장 색 · 세트 주사위 · 차지 판정 · 공격 판정 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const NS = [1, 2, 3, 4, 5, 6];
const FIRST = { name: '기사의 소양', type: '공격/이동', timing: '자기 차례' };   // No.1 은 시트에 인쇄된 스킬

// ── 꽃의 문장 색 → 리본 · 주사위 색 번호 (0 그 밖 · 1 검은 · 2 붉은 · 3 노란 · 4 푸른 · 5 하얀 · 6 보라). 종류에 「공격」이 있는 스킬만 공격 판정 단추
const HUES = [['검', '까'], ['붉', '빨'], ['노란', '노랑', '노랗'], ['푸', '파'], ['하얀', '하양', '흰'], ['보라', '보랏']];
const colorOf = t => HUES.findIndex(l => l.some(x => String(t || '').trim().startsWith(x))) + 1;
const LOOK = ['b_color', 's_color', ...NS.slice(1).map(n => `k${n}_type`)];
const look = () => getAttrs([...LOOK, 'b_tint', 's_tint', ...NS.map(n => `k${n}_atk`)], v => {
  const to = { b_tint: colorOf(v.b_color), s_tint: colorOf(v.s_color) }, set = {};
  NS.forEach(n => { to[`k${n}_atk`] = n === 1 || /공격/.test(v[`k${n}_type`]) ? 1 : 0; });
  Object.entries(to).forEach(([k, x]) => { if (String(v[k]) !== String(x)) set[k] = String(x); });
  if (Object.keys(set).length) setAttrs(set, { silent: true });
});
on([...LOOK.map(k => `change:${k}`), 'sheet:opened'].join(' '), look);
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if (num(v.sheet_version) < 1) setAttrs({ sheet_version: 1 }, { silent: true }); }));

// ── 희망/절망 (h · d): 고른 것을 다시 누르면 비운다
const HD = { h: '희망', d: '절망' };
['b', 's'].forEach(p => [['hope', 'h'], ['desp', 'd']].forEach(([b, t]) => on(`clicked:${p}${b}`, () => getAttrs([`${p}_hd`], v => setAttrs({ [`${p}_hd`]: v[`${p}_hd`] === t ? '' : t })))));

// ── 세트 주사위 − +
NS.forEach(n => [['up', 1], ['dn', -1]].forEach(([b, d]) => on(`clicked:k${n}${b}`, () => getAttrs([`k${n}_set`], v => setAttrs({ [`k${n}_set`]: String(Math.max(0, num(v[`k${n}_set`]) + d)) })))));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => String(s == null ? '' : s).trim().replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const roll = (k, x) => ` {{${k}=[[${x}]]}}`;
const TPL = '&{template:stella}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));
const head = (v, p, title, who) => `${roll('col', colorOf(v[`${p}_color`]))}${field('title', title)}${field('who', who)}`;

const CARD_DICE = 16;   // 카드에 그리는 주사위 수 (build.py 와 같게). 넘는 것은 mr 에 숫자로
const DICE = Array.from({ length: CARD_DICE }, (_, i) => `d${i + 1}`);
const zeros = keys => keys.map(k => roll(k, 0)).join('');
const faces = (dice, miss) => ({
  ...Object.fromEntries(DICE.map((k, i) => [k, dice[i] ? dice[i] + (miss(dice[i]) ? 10 : 0) : 0])),
  mo: Math.max(0, dice.length - CARD_DICE), mr: dice.slice(CARD_DICE).join(', ') || 0,
});
const skillOf = (v, n) => (n === 1 ? { ...FIRST, effect: v.k1_effect } : { name: v[`k${n}_name`], type: v[`k${n}_type`], timing: v[`k${n}_timing`], effect: v[`k${n}_effect`] });
const skillKeys = n => (n === 1 ? ['k1_effect'] : ['name', 'type', 'timing', 'effect'].map(k => `k${n}_${k}`));
const title = (s, n) => (String(s.name || '').trim() ? s.name : `No.${n}`);
const SETS = NS.map(n => `k${n}_set`);

// 차지 판정: (차지 주사위 수 + 현재 라운드 수)D6 → 나온 눈과 같은 번호의 스킬에 세트 주사위로 놓는다
on('clicked:charge', () => getAttrs(['character_name', 'b_color', 'charge_dice', 'round', ...NS.slice(1).map(n => `k${n}_name`)], v => {
  const n = num(v.charge_dice) + num(v.round);
  if (n < 1) return;
  startRoll(`${TPL}${zeros([...NS.map(k => `c${k}`), ...DICE, 'mo', 'mr'])}${roll('ds', `${n}d6`)}${head(v, 'b', '차지 판정', v.character_name)} {{chg=1}}`
    + field('k1', '차지 주사위 수') + field('v1', num(v.charge_dice)) + field('k2', '현재 라운드 수') + field('v2', num(v.round))
    + NS.map(k => field(`s${k}`, skillOf(v, k).name)).join(''), r => {
    const dice = r.results.ds.dice, cnt = k => dice.filter(d => d === k).length;
    finishRoll(r.rollId, { ...faces(dice, () => false), ...Object.fromEntries(NS.map(k => [`c${k}`, cnt(k)])) });
    getAttrs(SETS, s => setAttrs(Object.fromEntries(NS.filter(cnt).map(k => [`k${k}_set`, String(num(s[`k${k}_set`]) + cnt(k))]))));
  });
}));

NS.forEach(n => {
  // 스킬 사용: 카드를 보내고 세트 주사위가 있으면 하나 뺀다
  on(`clicked:k${n}out`, () => getAttrs(['character_name', 'b_color', `k${n}_set`, ...skillKeys(n)], v => {
    const s = skillOf(v, n), set = num(v[`k${n}_set`]), kv = [['종류', s.type], ['사용 타이밍', s.timing]].filter(([, x]) => String(x || '').trim());
    if (set > 0) setAttrs({ [`k${n}_set`]: String(set - 1) });
    post(`${TPL}${head(v, 'b', title(s, n), v.character_name)}${kv.map(([k, x], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, x)).join('')}${field('eff', s.effect)}`
      + (set > 0 ? `${roll('no', n)}${roll('left', set - 1)} {{use=1}}` : ''));
  }));
  // 공격 판정: 눈이 상대의 방어력 이상이면 성공. 주사위 수는 효과 글의 「공격 판정: 주사위 N개」를 먼저 채워 묻는다 (기사의 소양은 2개)
  on(`clicked:k${n}atk`, () => getAttrs(['character_name', 'b_color', ...skillKeys(n)], v => {
    const s = skillOf(v, n), m = /공격\s*판정\s*[:：]\s*주사위\s*(\d+)\s*개/.exec(s.effect || '');
    post(`${TPL}${zeros([...DICE, 'mo', 'mr', 'nd', 'hit'])}${roll('ds', `?{주사위 수|${m ? m[1] : n === 1 ? 2 : 1}}d6`)}${roll('df', '?{상대의 방어력|3}')}${head(v, 'b', title(s, n), v.character_name)} {{atk=1}}`,
      r => { const dice = r.ds.dice, df = r.df.result; return { ...faces(dice, d => d < df), nd: dice.length, hit: dice.filter(d => d >= df).length }; });
  }));
});

// 자기소개 카드
[['b', '브링거', 'character_name'], ['s', '시스', 's_name']].forEach(([p, who, name]) => {
  const K = ['age', 'sex', 'org', 'story', 'hd', 'hope', 'wish', 'nature1', 'nature2', 'color', 'flower', 'line'];
  on(`clicked:say${p}`, () => getAttrs([name, ...K.map(k => `${p}_${k}`)], v => {
    const g = k => String(v[`${p}_${k}`] || '').trim(), pair = (a, w, b) => (a && b ? `${a}${w}${b}` : a || b);
    const color = g('color'), rows = [['나이', g('age')], ['성별', g('sex')], ['소속 조직', g('org')], ['당신의 이야기', g('story')], [HD[g('hd')] || '희망/절망', g('hope')], ['소원', g('wish')],
      ['성격', pair(g('nature1'), ' 그리고 ', g('nature2'))], ['꽃의 문장', pair(color, /색$/.test(color) ? '의 ' : '색의 ', g('flower'))]].filter(([, x]) => x);
    post(`${TPL}${head(v, p, String(v[name] || '').trim() || who, who)}${rows.map(([k, x], i) => field(`p${i + 1}`, k) + field(`q${i + 1}`, x)).join('')}${field('say', g('line'))}`);
  }));
});
