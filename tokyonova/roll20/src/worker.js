// 도쿄 노바 THE AXLERATION 시트 워커 — CS · 방어력 합계 · 경험점 계산, 낸 카드로 판정, 채팅 출력
const AB = { reason: '이성', passion: '감정', life: '생명', mundane: '외계' }, ABS = Object.keys(AB);
const SUIT = ['s', 'c', 'h', 'd'], MARK = ['♠', '♣', '♥', '♦'];
const SK = { medical: '의료', shoot: '사격', motion: '운동', sense: '지각', dodge: '회피', brain: '전뇌', melee: '백병', psych: '심리', press: '압력', ego: '자아', credit: '신용', talk: '교섭', stealth: '은밀' };
const SLOTS = Array.from({ length: 19 }, (_, i) => `g${i + 1}`), KEYS = [...Object.keys(SK), ...SLOTS];
const CONS = [1, 2, 3, 4, 5].map(i => `con${i}`);
const num = x => { const s = String(x == null ? '' : x).trim().replace(/[−－]/, '-').replace('＋', '+'); return /^[+-]?\d+$/.test(s) ? parseInt(s, 10) : null; };
const put = (v, out) => {   // 바뀐 칸만 쓴다
  const diff = {};
  for (const k of Object.keys(out)) if (String(v[k] == null ? '' : v[k]) !== String(out[k])) diff[k] = out[k];
  if (Object.keys(diff).length) setAttrs(diff, { silent: true });
};

// ── CS = (이성 + 감정 + 생명) ÷ 2 + 수정 (끝수는 버림). 레코드 시트의 CS 는 여기서 새로 적고, 액트 중에는 손으로 고친다
const CSK = ['reason', 'passion', 'life', 'cs_mod'];
const speed = () => getAttrs([...CSK, 'cs', 'cs_now'], v => {
  const n = CSK.slice(0, 3).map(k => num(v[k])), cs = n.every(x => x === null) ? '' : String(Math.floor(n.reduce((a, b) => a + (b || 0), 0) / 2) + (num(v.cs_mod) || 0));
  if (String(v.cs || '') !== cs) put(v, { cs, cs_now: cs });
});
on(CSK.map(k => `change:${k}`).join(' '), speed);

// ── 수트를 칠하면 레벨이 따라 오른다 (5레벨부터는 수트 없이 레벨만 오르므로 레벨은 따로 적을 수 있다)
const level = (pre, off) => getAttrs([...SUIT.map(s => pre + s), `${pre}lv`], v => {
  const n = SUIT.filter(s => String(v[pre + s]) === '1').length, lv = num(v[`${pre}lv`]) || 0;
  if (n > lv || (off && lv === n + 1)) put(v, { [`${pre}lv`]: n || '' });
});
[...KEYS.map(k => `sk_${k}_`), ...CONS.map(c => `${c}_`)].forEach(pre => on(SUIT.map(s => `change:${pre}${s}`).join(' '), e => level(pre, String(e.newValue) !== '1')));
const rowOf = e => (/repeating_([a-z]+)_([^_\s]+)_/i.exec(`${e.sourceAttribute || ''} ${e.triggerName || ''}`) || []).slice(1);
on(SUIT.map(s => `change:repeating_skill:${s}`).join(' '), e => { const [, id] = rowOf(e); if (id) level(`repeating_skill_${id}_`, String(e.newValue) !== '1'); });

// ── 방어구 합계
const armor = () => getSectionIDs('armor', ids => {
  const f = ids.reduce((a, i) => a.concat(`repeating_armor_${i}_def`, `repeating_armor_${i}_pen`), []);
  getAttrs([...f, 'def_sum', 'pen_sum'], v => {
    const d = ids.map(i => String(v[`repeating_armor_${i}_def`] || '').split(/[／/]/)).filter(x => x.length === 3), p = ids.map(i => num(v[`repeating_armor_${i}_pen`])).filter(x => x !== null);
    const at = k => d.reduce((a, x) => a + (num(x[k]) || 0), 0);
    put(v, { def_sum: d.length ? [0, 1, 2].map(at).join('／') : '／　／', pen_sum: p.length ? p.reduce((a, b) => a + b, 0) : '' });
  });
});
on('change:repeating_armor:def change:repeating_armor:pen remove:repeating_armor', armor);

// ── 경험점
const XP = { xp1: 1, xp2: 1, xp3: 5, xp4: 5, xp5: 5, xp6: 5, xp7: 5 }, SCENE = [1, 2, 3, 4, 5].map(i => `xp_scene${i}`);
const exp = () => getAttrs([...Object.keys(XP), ...SCENE, 'xp_divine', 'xp_scene', 'xp_total'], v => {
  const s = SCENE.filter(k => String(v[k]) === '1').length, t = Object.keys(XP).reduce((a, k) => a + (String(v[k]) === '1' ? XP[k] : 0), s + (num(v.xp_divine) || 0));
  put(v, { xp_scene: s || '', xp_total: t || '' });
});
on([...Object.keys(XP), ...SCENE, 'xp_divine'].map(k => `change:${k}`).join(' '), exp);

// ── 새 시트: 공식 시트와 같은 수의 빈 줄 (한 번만)
const ROWS = { skill: 10, weapon: 3, armor: 3, cyber: 7, tron: 4, vehicle: 2, house: 2, item: 8 };
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  if ((num(v.sheet_version) || 0) >= 1) { speed(); armor(); exp(); return; }
  const secs = Object.keys(ROWS), out = { sheet_version: 1 };
  const next = i => {
    if (i === secs.length) return setAttrs(out, { silent: true }, () => { speed(); armor(); exp(); });
    getSectionIDs(secs[i], ids => {
      if (!ids.length) for (let n = 0; n < ROWS[secs[i]]; n++) out[`repeating_${secs[i]}_${generateRowID()}_name`] = '';
      next(i + 1);
    });
  };
  next(0);
}));

// ════════ 판정 — 낸 카드를 물어본 뒤 startRoll → finishRoll. computed 칸은 매크로에 미리 자리를 둔다 ════════
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const HEAD = '&{template:tokyonova}';
const SPOT = ['ok', 'rd', 'big', 'cn', 'cm', 'fr', 'tv', 'ex'].map(k => ` {{${k}=[[0]]}}`).join('');
const NO = ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'];
const ask = mod => ` {{f=[[?{카드|손패에서,0|패산에서,1}]]}} {{s=[[?{수트|${ABS.map((a, i) => `${MARK[i]} ${AB[a]},${i}`).join('|')}}]]}} {{n=[[?{숫자|${NO.map((x, i) => `${x},${i + 1}`).join('|')}}]]}}${mod ? ' {{m=[[?{수정치|0}]]}}' : ''}`;
const sgn = n => (n > 0 ? `+${n}` : String(n));

// ok 1 성립 · 2 성립하지 않음 · 3 치명적 실패(패산에서 그림패) · 4 성공 · 5 실패(제어 판정)
function judge(v, own, ctl, r) {
  const deck = r.f.result === 1, s = r.s.result, n = r.n.result, m = r.m ? r.m.result : 0, ab = num(v[ABS[s]]) || 0, pt = n === 1 ? 11 : Math.min(n, 10);
  const c = { rd: s > 1 ? 1 : 0, cn: String(NO[n - 1]), cm: MARK[s], fr: deck ? '패산' : '손패', big: 0, tv: '', ex: '' }, sum = `${AB[ABS[s]]} ${ab} + 카드 ${pt}`;
  if (ctl != null) {
    if (s !== ctl) return { ...c, ok: 5, ex: '수트가 다르다' };
    const lim = num(v[`${ABS[s]}_ctl`]) || 0;
    return { ...c, ok: ab + pt <= lim ? 4 : 5, big: 1, tv: String(ab + pt), ex: `${sum}, 제어치 ${lim}` };
  }
  if (deck && n > 10) return { ...c, ok: 3, ex: '패산에서 그림패' };
  if (!own[s]) return { ...c, ok: 2, ex: '수트가 다르다' };
  const t = ab + pt + m, ace = n === 1 && t < 21;   // A 는 11 로 세거나 달성치를 21 로 바꾼다 (높은 쪽)
  return { ...c, ok: 1, big: 1, tv: String(ace ? 21 : t), ex: ace ? 'A는 21' : sum + (m ? `, 수정 ${sgn(m)}` : '') };
}
const post = (v, title, own, ctl, tail = '') => startRoll(`${HEAD}${SPOT}${field('title', title)}${field('who', v.character_name)} {{jd=1}}${ask(ctl == null)}${tail}`,
  r => finishRoll(r.rollId, judge(v, own, ctl, r.results)));
const BASE = ['character_name', ...ABS, ...ABS.map(a => `${a}_ctl`)];

KEYS.forEach(k => on(`clicked:k${k}`, () => getAttrs([...BASE, `sk_${k}_name`, ...SUIT.map(s => `sk_${k}_${s}`)], v =>
  post(v, `〈${SK[k] || String(v[`sk_${k}_name`] || '').replace(/^★/, '').trim() || '기능'}〉 판정`, SUIT.map(s => String(v[`sk_${k}_${s}`]) === '1'), null))));
ABS.forEach((a, i) => on(`clicked:c${a}`, () => getAttrs(BASE, v => post(v, `${AB[a]} 제어 판정`, null, i))));

// ── 줄 출력: 이름 + 칸 + 해설. 스타일 기능의 판정 단추는 수트가 있을 때만 카드를 묻는다
const LABEL = { gskill: '기능', cap: '상한', timing: '타이밍', target: '대상', range: '사정거리', diff: '목표치', vs: '대결', hide: '은닉', atk: '공격력', guard: '받기', sf: '스피드 팩터', def: '방어력', pen: '제어 수정',
  crew: '승무원', slot: '슬롯', entry: '등장 목표치', sec: '시큐리티', ctl: '전뇌 제어치', part: '부위' };
const COLS = { skill: ['gskill', 'cap', 'timing', 'target', 'range', 'diff', 'vs'], weapon: ['hide', 'atk', 'guard', 'range', 'ctl', 'part'], armor: ['hide', 'def', 'pen', 'ctl', 'part'], cyber: ['hide', 'ctl', 'part'],
  tron: ['hide', 'slot', 'ctl', 'part'], vehicle: ['hide', 'atk', 'sf', 'def', 'pen', 'crew', 'slot', 'ctl', 'part'], house: ['entry', 'sec', 'part'], item: ['hide', 'ctl', 'part'] };
const row = (sec, act, roll) => on(`clicked:repeating_${sec}:${act}`, e => {
  const [, id] = rowOf(e);
  if (!id) return;
  const at = f => `repeating_${sec}_${id}_${f}`, names = ['name', 'lv', ...SUIT, ...COLS[sec], 'effect', 'ref'];
  getAttrs([...BASE, ...names.map(at)], v => {
    const p = f => String(v[at(f)] || '').trim(), own = SUIT.map(s => p(s) === '1'), name = p('name') || (sec === 'skill' ? '스타일 기능' : '아웃핏');
    const info = [...(sec === 'skill' && p('lv') ? [`레벨 ${p('lv')}`] : []), ...COLS[sec].filter(p).map(f => `${LABEL[f]} ${p(f)}`), ...(p('ref') ? [`참조 ${p('ref')}`] : [])].join('　');
    const tail = field('info', info) + field('eff', p('effect'));
    if (roll && own.some(Boolean)) return post(v, `〈${name}〉 판정`, own, null, tail);
    startRoll(`${HEAD}${field('title', name)}${field('who', v.character_name)}${tail}`, r => finishRoll(r.rollId, {}));
  });
});
Object.keys(COLS).forEach(sec => row(sec, 'po', false));
row('skill', 'sk', true);
