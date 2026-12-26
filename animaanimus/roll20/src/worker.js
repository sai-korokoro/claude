// 아니마 아니무스 sheet worker — 혼백치 · 내구력 최대 · 반복 줄 · 메모리아 사용 · 판정 · 이능력 사용 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();

// ── 혼백치 = 두 능력치의 합 ÷ 10 (버림), 내구력 최대 = 20 − 혼백치 셋의 합. 능력치를 안 적었으면 비워 둔다
const SPIRIT = { grit: ['기개', 'str', 'agi'], reason: ['이지', 'int', 'sen'], desire: ['욕망', 'wil', 'cha'] };
const ABILITY = Object.values(SPIRIT).flatMap(g => g.slice(1));
const spirit = (v, g) => { const two = SPIRIT[g].slice(1).map(k => v[k]); return two.every(x => text(x) === '') ? '' : Math.floor(two.reduce((a, x) => a + num(x), 0) / 10); };
const calc = () => getAttrs([...ABILITY, ...Object.keys(SPIRIT).map(g => `sp_${g}`), 'hp_max'], v => {
  const to = {}, sp = Object.keys(SPIRIT).map(g => [`sp_${g}`, spirit(v, g)]), set = {};
  sp.forEach(([k, x]) => { to[k] = x; });
  to.hp_max = sp.every(([, x]) => x === '') ? '' : 20 - sp.reduce((a, [, x]) => a + num(x), 0);
  Object.entries(to).forEach(([k, x]) => { if (String(v[k] == null ? '' : v[k]) !== String(x)) set[k] = String(x); });
  if (Object.keys(set).length) setAttrs(set, { silent: true });
});
on([...ABILITY.map(k => `change:${k}`), 'sheet:opened'].join(' '), calc);

// ── 반복 줄: 새 캐릭터는 공식 시트처럼 메모리아 둘 · 이능력 둘
const newRow = (sec, f) => ({ [`repeating_${sec}_${generateRowID()}_${f}`]: '' });
const ROWS = [['memoria', 'target'], ['powers', 'target']];
on('sheet:opened', () => getAttrs(['sheet_version'], v => { if (num(v.sheet_version) < 1) getSectionIDs('memoria', a => getSectionIDs('powers', b => {
  const set = { sheet_version: 1, soul_max: 30 };
  ROWS.forEach(([sec, f], i) => { if (!(i ? b : a).length) Object.assign(set, newRow(sec, f), newRow(sec, f)); });
  setAttrs(set, { silent: true });
})); }));
on('clicked:addmemoria', () => setAttrs(newRow(...ROWS[0])));
on('clicked:addpower', () => setAttrs(newRow(...ROWS[1])));

// ── 메모리아를 쓰면 다음 판정에 주사위 하나. 체크를 풀면 아직 안 굴린 것만 되돌린다
on('change:repeating_memoria:used change:partner_used', e => { if (e.sourceType === 'player') getAttrs(['mod_dice'], v => {
  const now = num(v.mod_dice), on1 = num(e.newValue) === 1;
  if (on1 || now > 0) setAttrs({ mod_dice: String(now + (on1 ? 1 : -1) || '') });
}); });

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다. 줄바꿈은 Roll20 의 %NEWLINE% 로
const clean = s => text(s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const field = (k, v) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`);
const roll = (k, x) => ` {{${k}=[[${x}]]}}`;
const TPL = '&{template:anima}';
const head = (v, title) => `${roll('col', num(v.initiative))}${field('title', title)}${field('who', v.character_name)}`;
const info = list => list.filter(([, x]) => text(x) !== '').map(([k, x], i) => field(`k${i + 1}`, k) + field(`v${i + 1}`, x)).join('');

const CARD_DICE = 14;   // 카드에 그리는 주사위 수 (build.py 와 같게). 넘는 것은 mr 에 숫자로
const SHOWN = Array.from({ length: CARD_DICE }, (_, i) => i);
const ZEROS = [...SHOWN.flatMap(i => [`d${i + 1}`, `s${i + 1}`]), 'mo', 'mr', 'res', 'ach', 'dmg'].map(k => roll(k, 0)).join('');
const signed = (base, mod, unit) => `${base + mod}${unit}${mod ? ` (${base} ${mod > 0 ? '+' : '−'} ${Math.abs(mod)})` : ''}`;

// 판정: 성공치 이하인 주사위 수 = 달성치, 1 이 하나라도 있으면 크리티컬로 +2. 주사위는 1개, 성공치는 1~9 를 벗어나지 않는다. 수정은 한 번 쓰면 지운다
const COMMON = ['character_name', 'initiative', 'mod_dice', 'mod_target'];
const check = (v, title, before, [dname, dice], [tname, target], pow) => {
  const md = num(v.mod_dice), mt = num(v.mod_target), n = Math.max(1, dice + md), q = Math.min(9, Math.max(1, target + mt));
  if (md || mt) setAttrs({ mod_dice: '', mod_target: '' });
  startRoll(`${TPL}${ZEROS}${roll('ds', `${n}d10`)}${head(v, title)}${info([...before, [dname, signed(dice, md, 'D')], [tname, signed(target, mt, '')]])}${pow == null ? '' : ` {{atk=1}} {{pow=${pow}}}`}`, r => {
    const ds = r.results.ds.dice, hit = ds.filter(d => d <= q).length, crit = ds.includes(1), ach = hit + (crit ? 2 : 0), out = { mo: Math.max(0, ds.length - CARD_DICE), mr: ds.slice(CARD_DICE).join(', ') || 0 };
    SHOWN.forEach(i => { const d = ds[i]; out[`d${i + 1}`] = d || 0; out[`s${i + 1}`] = !d ? 0 : d === 1 ? 3 : d <= q ? 2 : 1; });
    finishRoll(r.rollId, { ...out, res: crit ? 2 : hit ? 1 : 0, ach, dmg: ach + (pow || 0) });
  });
};

// 기능 판정: 혼백치만큼 D10, 성공치 능숙 7 · 보통 3 · 서툶 1
const LEVEL = { 7: '능숙', 3: '보통', 1: '서툶' };
const SKILLS = {
  grit: { brawl: '격투', athletics: '운동', chase: '추적/도주', coerce: '위압', pilot: '조종' },
  reason: { computer: '컴퓨터', medicine: '의학', stealth: '은밀', perceive: '지각', culture: '교양' },
  desire: { negotiate: '교섭', procure: '조달', crime: '범죄', ego: '자아', art: '예술' },
};
Object.entries(SKILLS).forEach(([g, list]) => Object.entries(list).forEach(([k, name]) => on(`clicked:r${k}`, () => getAttrs([...COMMON, ...ABILITY, `sk_${k}`], v => {
  const lv = LEVEL[num(v[`sk_${k}`])] ? num(v[`sk_${k}`]) : 3;
  check(v, name, [], [SPIRIT[g][0], num(spirit(v, g))], [LEVEL[lv], lv]);
}))));

// 소울 웨폰 판정: 공격치 합계만큼 D10, 성공치 7. 대미지 = 달성치 + 위력치 합계 (주박만큼 내리되 1 아래로는 안 내려간다)
on('clicked:weapon', () => getAttrs([...COMMON, 'weapon_name', 'weapon_target', 'atk_total', 'pow_total', 'bs_bind'], v => {
  const bind = Math.max(0, num(v.bs_bind)), pow = num(v.pow_total);
  check(v, text(v.weapon_name) || '소울 웨폰', [['대상', v.weapon_target]], ['공격치', num(v.atk_total)], ['성공치', 7], bind ? Math.max(1, pow - bind) : pow);
}));

// 이능력 사용: 카드를 보내고, 대가가 숫자나 「각 n」이면 내 혼에서 뺀다 (「편 n」은 누가 낼지 둘이 정한다). 혼 칸이 비었으면 최대치에서
const FIELDS = ['name', 'timing', 'target', 'cost', 'effect'];
const use = (pre, fallback, after) => getAttrs(['character_name', 'initiative', 'soul', ...FIELDS.map(k => pre + k)], v => {
  const g = k => v[pre + k], m = /^(?:각\s*)?(\d+)$/.exec(text(g('cost'))), cost = m ? num(m[1]) : 0, now = text(v.soul) === '' ? 30 : num(v.soul), left = now - cost;
  const set = { ...(cost && left >= 0 ? { soul: String(left) } : {}), ...(left >= 0 || !cost ? after : {}) };
  if (Object.keys(set).length) setAttrs(set);
  startRoll(`${TPL}${head(v, text(g('name')) || fallback)}${info([['타이밍', g('timing')], ['대상', g('target')], ['대가', g('cost')]])}${field('eff', g('effect'))}${!cost ? '' : left >= 0 ? ` {{soul=${left}}} {{from=${now}}}` : ` {{soul=${now}}} {{lack=1}}`}`,
    r => finishRoll(r.rollId, {}));
});
const rowOf = (e, sec) => { const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i')); return m ? `repeating_${sec}_${m[1]}_` : null; };
on('clicked:repeating_powers:use', e => { const row = rowOf(e, 'powers'); if (row) use(row, '이능력', {}); });
on('clicked:usefuse', () => use('fuse_', '합체 이능력', { fuse_used: '1' }));
