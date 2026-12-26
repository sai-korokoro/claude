// 에모크로아 TRPG sheet worker — HP · MP 최대 · 판정치 · 포인트 합계 · 감정 속성 · 반복 줄 · 기능 판정 · 공명 판정 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();

// ── 목록은 build.py 가 채운다. 기능: 열쇠 → [이름, 고를 수 있는 능력, 꼴]  꼴 = b 기본 · x EX · k 종류를 적음 · h 판정치가 능력의 절반
const ABILITY = /*@ABILITY*/;
const SKILLS = /*@SKILLS*/;
const EMOTION = /*@EMOTION*/;
const EMO = ['emo_outer', 'emo_inner', 'emo_root'];
const is = (k, f) => SKILLS[k][2].includes(f);
const LEVELED = Object.keys(SKILLS).filter(k => !is(k, 'b')), CHOICE = Object.keys(SKILLS).filter(k => SKILLS[k][1].length > 1);

// 판정치 = 능력치 + 레벨. 기본 기능은 능력치만, 응급처치 · 소생은 능력치 ÷ 2 (올림)
const target = (k, ability, level) => { const n = num(ability); return is(k, 'h') ? Math.ceil(n / 2) : is(k, 'b') ? n : n + level; };
// 기능 포인트: 레벨 1 · 2 · 3 = 1 · 5 · 15, EX 는 두 배
const cost = (k, level) => ([0, 1, 5, 15][level] || 0) * (is(k, 'x') ? 2 : 1);
const pick = (k, v) => (SKILLS[k][1].includes(v) ? v : SKILLS[k][1][0]);

// ── 계산하는 칸을 한 번에. 능력치를 안 적었으면 비워 두고, 바뀐 칸만 쓴다
const ROW = ['skill', 'name', 'ability', 'level', 'target'];
const calc = () => getSectionIDs('extra', ids => {
  const rows = ids.map(id => `repeating_extra_${id}_`), out = {};
  const names = [...Object.keys(ABILITY), ...EMO, ...LEVELED.map(k => `sk_${k}`), ...CHOICE.map(k => `ab_${k}`)];
  const made = ['hp_max', 'mp_max', 'ab_points', 'ab_over', 'sk_points', 'sk_over', ...EMO.map(k => `${k}_kind`), ...Object.keys(SKILLS).map(k => `tg_${k}`)];
  getAttrs([...names, ...made, ...rows.flatMap(r => ROW.map(f => r + f))], v => {
    const blank = k => text(v[k]) === '';
    out.hp_max = blank('body') ? '' : num(v.body) + 10;
    out.mp_max = blank('spirit') && blank('intel') ? '' : num(v.spirit) + num(v.intel);
    out.ab_points = Object.keys(ABILITY).filter(k => k !== 'luck').reduce((a, k) => a + num(v[k]), 0);
    EMO.forEach(k => { out[`${k}_kind`] = EMOTION[v[k]] ? `(${EMOTION[v[k]]})` : ''; });
    let points = 0;
    Object.keys(SKILLS).forEach(k => {
      const lv = is(k, 'b') ? 1 : num(v[`sk_${k}`]), a = SKILLS[k][1].length > 1 ? pick(k, v[`ab_${k}`]) : SKILLS[k][1][0];
      out[`tg_${k}`] = !lv || (blank(a) && is(k, 'b')) ? '' : target(k, v[a], lv);
      if (!is(k, 'b')) points += cost(k, lv);
    });
    rows.forEach(r => {
      const k = SKILLS[v[`${r}skill`]] ? v[`${r}skill`] : 'expert', lv = num(v[`${r}level`]), a = pick(k, v[`${r}ability`]);
      Object.assign(out, { [`${r}name`]: SKILLS[k][0], [`${r}ability`]: a, [`${r}target`]: lv ? target(k, v[a], lv) : '' });
      points += cost(k, lv);
    });
    Object.assign(out, { sk_points: points, ab_over: out.ab_points > 25 ? 1 : 0, sk_over: points > 30 ? 1 : 0 });
    const set = {};
    Object.entries(out).forEach(([k, x]) => { if (String(v[k] == null ? '' : v[k]) !== String(x)) set[k] = String(x); });
    if (Object.keys(set).length) setAttrs(set, { silent: true });
  });
});
on([...Object.keys(ABILITY), ...EMO, ...LEVELED.map(k => `sk_${k}`), ...CHOICE.map(k => `ab_${k}`), 'repeating_extra:skill', 'repeating_extra:ability', 'repeating_extra:level'].map(k => `change:${k}`).join(' ') + ' remove:repeating_extra', calc);

// ── 반복 줄: 새 캐릭터는 공식 시트처럼 잔향 다섯 줄, 그 밖의 기능 둘. 모든 캐릭터는 ∞공명 1 로 시작한다
const echo = () => ({ [`repeating_echo_${generateRowID()}_name`]: '' });
const extra = (k, level) => { const r = `repeating_extra_${generateRowID()}_`; return { [`${r}skill`]: k, [`${r}name`]: SKILLS[k][0], [`${r}ability`]: SKILLS[k][1][0], [`${r}level`]: String(level) }; };
on('sheet:opened', () => getAttrs(['sheet_version', 'resonance', 'res_rise'], v => {
  if (num(v.sheet_version) >= 1) { calc(); return; }
  getSectionIDs('echo', a => getSectionIDs('extra', b => setAttrs({
    sheet_version: 1, resonance: text(v.resonance) || '1', res_rise: text(v.res_rise) || '1',
    ...(a.length ? {} : Object.assign({}, ...[1, 2, 3, 4, 5].map(echo))), ...(b.length ? {} : { ...extra('expert', 0), ...extra('industry', 0) }),
  }, { silent: true }, calc)));
}));
on('clicked:addecho', () => setAttrs(echo()));
on('clicked:addextra', () => setAttrs(extra('expert', 1), { silent: true }, calc));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => text(s).replace(/\s+/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const roll = (k, x) => ` {{${k}=[[${x}]]}}`;

const CARD_DICE = /*@CARD*/;   // 카드에 그리는 주사위 수. 넘는 것은 mr 에 숫자로
const SHOWN = Array.from({ length: CARD_DICE }, (_, i) => i);
const ZEROS = [...SHOWN.flatMap(i => [`d${i + 1}`, `s${i + 1}`]), 'mo', 'mr', 'nm', 'su', 'hw', 'up', 'to'].map(k => roll(k, 0)).join('');
const signed = (base, mod, unit) => `${base + mod}${unit}${mod ? ` (${base} ${mod > 0 ? '+' : '−'} ${Math.abs(mod)})` : ''}`;
const RESULT = n => (n < 0 ? '펌블' : n < 1 ? '실패' : n < 2 ? '싱글' : n < 3 ? '더블' : n < 4 ? '트리플' : n < 10 ? '미라클' : '카타스트로프');

// 판정: 성공수 = 판정치 이하인 주사위 + 1 의 개수 − 10 의 개수. 주사위는 1개 밑으로 안 내려간다. ± 칸은 한 번 쓰면 지운다
const COMMON = ['character_name', 'mod_dice', 'mod_target'];
const check = (v, title, dice, limit, info, more, done) => {
  const md = num(v.mod_dice), mt = num(v.mod_target), n = Math.max(1, dice + md), q = limit + mt;
  if (md || mt) setAttrs({ mod_dice: '', mod_target: '' });
  const kv = info(signed(dice, md, 'D'), signed(limit, mt, ''), md).map(([k, x], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, x)).join('');
  startRoll(`&{template:emoklore}${ZEROS}${roll('ds', `${n}d10`)}${field('title', title)}${field('who', v.character_name)}${kv}${more}`, r => {
    const ds = r.results.ds.dice, count = f => ds.filter(f).length, su = count(d => d <= q) + count(d => d === 1) - count(d => d === 10);
    const out = { mo: Math.max(0, ds.length - CARD_DICE), mr: ds.slice(CARD_DICE).join(', ') || 0, nm: RESULT(su), su: String(su).replace('-', '−') };
    SHOWN.forEach(i => { const d = ds[i]; out[`d${i + 1}`] = d || 0; out[`s${i + 1}`] = !d ? 0 : d === 1 ? 3 : d === 10 ? 4 : d <= q ? 2 : 1; });
    finishRoll(r.rollId, { ...out, ...(done ? done(su, r.results) : {}) });
  });
};

// 기능 판정: 레벨만큼 D10. 안 익힌 기능(레벨 0)은 굴릴 수 없다
const use = (k, v, level, ability, kind) => {
  const lv = is(k, 'b') ? 1 : num(level), a = pick(k, ability);
  if (lv) check(v, SKILLS[k][0] + (is(k, 'k') && text(kind) ? `: ${text(kind)}` : ''), lv, target(k, v[a], lv), (d, t) => [['주사위', d], ['판정치', t], ['능력', ABILITY[a]]], '');
};
Object.keys(SKILLS).forEach(k => on(`clicked:r${k}`, () => getAttrs([...COMMON, ...Object.keys(ABILITY), `sk_${k}`, `ab_${k}`, `kind_${k}`], v => use(k, v, v[`sk_${k}`], v[`ab_${k}`], v[`kind_${k}`]))));
on('clicked:repeating_extra:roll', e => {
  const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(/repeating_extra_([^_\s]+)_/i), r = m && `repeating_extra_${m[1]}_`;
  if (r) getAttrs([...COMMON, ...Object.keys(ABILITY), ...['skill', 'level', 'ability', 'kind'].map(f => r + f)], v => use(SKILLS[v[`${r}skill`]] ? v[`${r}skill`] : 'expert', v, v[`${r}level`], v[`${r}ability`], v[`${r}kind`]));
});

// 공명 판정: ∞공명 레벨만큼 D10 (완전 일치 두 배, 근원 속성 일치 하나 더), 판정치 = 강도. 성공하면 상승만큼 레벨이 오르고 트리플부터 하울링. 상승은 1D3 처럼 적어도 된다
const MATCH = ['없음', '근원 속성 일치', '완전 일치'];
on('clicked:resonate', () => getAttrs([...COMMON, 'resonance', 'res_power', 'res_rise', 'res_match'], v => {
  const lv = Math.max(0, num(v.resonance)), m = MATCH[num(v.res_match)] ? num(v.res_match) : 0, rise = text(v.res_rise).toLowerCase(), dice = /^\d+d\d+$/.test(rise);
  check(v, '공명 판정', m === 2 ? lv * 2 : lv + m, num(v.res_power), (d, t, md) => [['강도', t], ['상승', dice ? rise.toUpperCase() : num(rise)], ['매칭', MATCH[m]], ...(md ? [['주사위', d]] : [])],
    `${roll('ri', dice ? rise : num(rise))} {{reso=1}} {{from=${lv}}}`, (su, r) => {
      const up = su > 0 ? r.ri.result : 0, to = lv + up;
      if (up) setAttrs({ resonance: String(to) });
      return { hw: su > 2 ? 1 : 0, up: up ? 1 : 0, to };
    });
}));
