// 우타카제 시트 워커 — 다이스 풀 계산 · 행위 판정 · 크리티컬 콜 · 희망 리롤 · 우정
const ABIL = { courage: ['fight', 'explore', 'ride'], wisdom: ['hunt', 'sense', 'study'], love: ['song', 'talk', 'mindtalk'] };
const SK = { fight: '싸움', explore: '모험', ride: '기승', hunt: '사냥', sense: '감각', study: '학문', song: '노래', talk: '설득', mindtalk: '마음말' };
const AN = { courage: '용기', wisdom: '지혜', love: '애정' };
const DRAGON = ['', '바람', '비', '구름', '그림자', '달', '노래'];
const LOOK = {
  look_hair: ['머리색', '은색', '밤색', '빨간색', '금색', '초록색', '파란색'], look_eye: ['눈동자 색', '금색', '갈색', '초록색', '파란색', '은색', '보라색'],
  look_skin: ['피부색', '흰색', '흰색', '황색', '황색', '갈색', '갈색'], gear_head: ['머리 장식', '철투구', '천 반다나', '모피 모자', '가죽 투구', '깃털 머리 장식', '천 모자'],
  gear_body: ['몸 장식', '천 옷', '가죽 옷', '가죽 갑옷', '나무껍질 갑옷', '체인 메일', '철 갑옷'], gear_melee: ['근접 무기', '검', '대검', '곡도', '도끼', '할버드', '창'],
  gear_shoot: ['비행 도구', '투척 나이프', '투석구', '새총', '활', '보우건', '부메랑'], gear_inst: ['악기', '가로피리', '류트', '하프', '세로피리', '오카리나', '뿔피리'],
};
const KEYS = Object.keys(SK), ABS = Object.keys(ABIL), ROWS = [1, 2, 3, 4, 5, 6], MATES = [1, 2, 3, 4];
const abOf = k => ABS.find(a => ABIL[a].includes(k));
const num = x => { const s = String(x == null ? '' : x).trim(); return /^[+-]?\d+$/.test(s) ? parseInt(s, 10) : 0; };
const str = x => String(x == null ? '' : x).trim();

// ── 다이스 풀 = 능력치 + 기능. 캐릭터('')와 동료 카드('mt1_' …). 바뀐 칸만 쓴다
const SETS = ['', ...MATES.map(m => `mt${m}_`)];
const src = p => [...ABS.map(a => p + a), ...KEYS.map(k => `${p}lv_${k}`)];
const pools = list => getAttrs(list.flatMap(p => [...src(p), ...KEYS.map(k => `${p}dp_${k}`)]), v => {
  const out = {};
  for (const p of list) for (const k of KEYS) {
    const a = str(v[p + abOf(k)]), l = str(v[`${p}lv_${k}`]), n = a === '' && l === '' ? '' : String(Math.max(0, num(a) + num(l)));
    if (str(v[`${p}dp_${k}`]) !== n) out[`${p}dp_${k}`] = n;
  }
  if (Object.keys(out).length) setAttrs(out, { silent: true });
});
SETS.forEach(p => on(src(p).map(k => `change:${k}`).join(' '), () => pools([p])));
on('sheet:opened', () => pools(SETS));

// ── 희망 · 우정: 지금 값이 최댓값보다 크면 우정은 최댓값을 올리고, 희망은 최댓값까지만
on('change:hope change:hope_max', () => getAttrs(['hope', 'hope_max'], v => {
  if (str(v.hope_max) !== '' && num(v.hope) > num(v.hope_max)) setAttrs({ hope: num(v.hope_max) }, { silent: true });
}));
ROWS.forEach(r => on(`change:fr${r}_val`, () => getAttrs([`fr${r}_val`, `fr${r}_val_max`], v => {
  if (num(v[`fr${r}_val`]) > num(v[`fr${r}_val_max`])) setAttrs({ [`fr${r}_val_max`]: num(v[`fr${r}_val`]) }, { silent: true });
})));

// ════════ 굴림 — startRoll → finishRoll. computed 칸은 매크로 맨 앞에 둔다 ════════
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const CTX = ['roll_display_to', 'character_name'];
const COMP = ['ok', 'any', 'more', 'hit', 'rest', 'res', 'sub'].map(k => `{{${k}=[[0]]}}`).join(' ');
const post = (v, title, who, tail, done) => startRoll(`${str(v.roll_display_to) ? '/w gm ' : ''}&{template:utakaze} ${COMP} {{title=${clean(title)}}} {{who=${clean(who)}}} ${tail}`,
  r => finishRoll(r.rollId, done(r.results)));

// 행위 판정: 성공 레벨 = 같은 눈이 가장 많은 개수(2개부터), 세트 레벨 = 같은 눈의 조 수. 크리티컬 콜: 용의 다이스와 같은 눈의 개수 × 2, 세트 1
function judge(dice, crit, dif, dragon) {
  const by = [1, 2, 3, 4, 5, 6].map(f => ({ f, n: dice.filter(x => x === f).length })).filter(x => x.n).sort((a, b) => b.n - a.n || b.f - a.f);
  const good = by.filter(x => (crit ? x.f === dragon : x.n > 1)), bad = by.filter(x => !good.includes(x));
  const lv = good.length ? (crit ? good[0].n * 2 : good[0].n) : 0, win = lv > 0 && lv >= dif;
  return {
    ok: win ? 1 : 2, any: good.length ? 1 : 0, more: bad.length ? 1 : 0, hit: good.map(x => Array(x.n).fill(x.f).join(' ')).join(' / ') || '-',
    rest: bad.flatMap(x => Array(x.n).fill(x.f)).sort().join(' ') || '-', res: win ? `${lv}성공 · ${good.length}세트` : lv ? `실패 (${lv}성공)` : '실패',
  };
}
const ASK = '{{cc=[[?{판정|행위 판정,0|크리티컬 콜,1}]]}} {{df=[[?{난이도|없음,0|2|3|4|5|6}]]}}';
// o = { n 다이스 수, title, who, hope 희망 칸, crit, dif(다시 굴릴 때) }
function check(v, o) {
  const n = Math.min(40, o.n), again = o.crit != null, dragon = o.pc ? num(v.uta_dragon) : 0;
  const ask = again ? '' : o.pc && dragon ? ` ${ASK}` : ' {{df=[[?{난이도|없음,0|2|3|4|5|6}]]}}';
  post(v, o.title, o.who, `{{pool=[[${n}d6]]}}${ask}${o.pc ? ' {{cid=@{character_id}}}' : ''}`, R => {
    const crit = again ? o.crit : R.cc ? num(R.cc.result) : 0, dif = again ? o.dif : R.df ? num(R.df.result) : 0;
    if (o.pc) setAttrs({ last_roll: JSON.stringify({ n, title: o.title, crit, dif }) }, { silent: true });
    return Object.assign(judge(R.pool.dice, crit, dif, dragon), { sub: `${crit ? `크리티컬 콜 · 용의 다이스 ${dragon} ${DRAGON[dragon]}` : '행위 판정'}${dif ? ` · 난이도 ${dif}` : ''} · ${n}D6${again ? ' · 리롤' : ''}` });
  });
}
const warn = (v, title, res) => post(v, title, v.character_name, '', () => ({ ok: 2, any: 0, more: 0, hit: '-', rest: '-', res, sub: ' ' }));
KEYS.forEach(k => on(`clicked:s${k}`, () => getAttrs([...CTX, 'uta_dragon', abOf(k), `lv_${k}`], v => {
  const n = num(v[abOf(k)]) + num(v[`lv_${k}`]);
  if (n > 0) check(v, { n, pc: true, title: `${AN[abOf(k)]}＋${SK[k]}`, who: v.character_name });
})));
MATES.forEach(m => KEYS.forEach(k => on(`clicked:m${m}${k}`, () => {
  const p = `mt${m}_`;
  getAttrs([...CTX, `${p}name`, `${p}ride_kind`, p + abOf(k), `${p}lv_${k}`], v => {
    const n = num(v[p + abOf(k)]) + num(v[`${p}lv_${k}`]);
    if (n > 0) check(v, { n, pc: false, title: `${AN[abOf(k)]}＋${k === 'ride' ? str(v[`${p}ride_kind`]) || SK.ride : SK[k]}`, who: v[`${p}name`] });
  });
})));
// 리롤(채팅 카드의 단추): 희망 1 을 쓰고 바로 앞 판정을 다시 굴린다
on('clicked:rr', () => getAttrs([...CTX, 'uta_dragon', 'hope', 'last_roll'], v => {
  let o = null;
  try { o = JSON.parse(v.last_roll || 'null'); } catch (e) { o = null; }
  if (!o || !o.n) return;
  if (num(v.hope) < 1) { warn(v, o.title, '희망 없음'); return; }
  setAttrs({ hope: num(v.hope) - 1 }, { silent: true }, () => check(v, { n: o.n, pc: true, title: o.title, who: v.character_name, crit: o.crit, dif: o.dif }));
}));

// 신체적 특징 · 장비품: 1D6 으로 정한다
Object.keys(LOOK).forEach(a => on(`clicked:r${a.replace('_', '')}`, () => getAttrs(CTX, v => post(v, LOOK[a][0], v.character_name, '{{r=[[1d6]]}}', R => {
  const n = R.r.result, t = LOOK[a][n];
  setAttrs({ [a]: t });
  return { ok: 0, any: 0, more: 0, hit: '-', rest: '-', res: t, sub: `1D6 → ${n}` };
}))));

// 우정 판정: 1D6 이 레벨 + 1 이상이면 우정 1 오름(20 까지). 우정 사용: 우정 1 로 동료의 희망 1D6 회복
const fr = (r, act, f) => on(`clicked:${act}${r}`, () => getAttrs([...CTX, `fr${r}_name`, `fr${r}_val`, `fr${r}_val_max`], v => f(v, str(v[`fr${r}_name`]) || `동료 ${r}`, num(v[`fr${r}_val`]), Math.max(num(v[`fr${r}_val`]), num(v[`fr${r}_val_max`])))));
ROWS.forEach(r => {
  fr(r, 'fj', (v, name, cur, max) => {
    const need = Math.min(5, Math.max(1, Math.ceil(max / 4))) + 1;
    post(v, '우정 판정', v.character_name, '{{r=[[1d6]]}}', R => {
      const n = R.r.result, win = n >= need && max < 20;
      if (win) setAttrs({ [`fr${r}_val`]: cur + 1, [`fr${r}_val_max`]: max + 1 }, { silent: true });
      return { ok: win ? 1 : 2, any: 0, more: 0, hit: '-', rest: '-', res: win ? `우정 ${max} → ${max + 1}` : `우정 ${max} 그대로`, sub: `${clean(name)} · ${need} 이상 · 1D6 → ${n}` };
    });
  });
  fr(r, 'fu', (v, name, cur) => {
    if (cur < 1) { warn(v, '우정 사용', '우정 없음'); return; }
    post(v, '우정 사용', v.character_name, '{{r=[[1d6]]}}', R => {
      setAttrs({ [`fr${r}_val`]: cur - 1 }, { silent: true });
      return { ok: 1, any: 0, more: 0, hit: '-', rest: '-', res: `희망 +${R.r.result}`, sub: `${clean(name)} · 우정 ${cur} → ${cur - 1}` };
    });
  });
});
