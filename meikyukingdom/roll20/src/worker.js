// 미궁 킹덤 sheet worker — 화면 넘기기 · 부능력치 · 국력 · 인물 수 · 반복 줄 · 판정 · 행동 · 부하로 달성치 올리기 · 국력 판정 · 대미지 · 채팅 카드
'use strict';
const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };
const text = v => String(v == null ? '' : v).trim();
const signed = n => (n < 0 ? `−${-n}` : `+${n}`);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// ── 목록은 build.py 가 채운다. ACTION = { 이름, 능력치(by), 난이도 앞부분(base), 더하는 칸(plus) }
const ABILITY = /*@ABILITY*/;
const POWER = /*@POWER*/;
const ACTION = /*@ACTION*/;
const FEELING = /*@FEELING*/;
const AB = Object.keys(ABILITY), PW = Object.keys(POWER), SIX = [1, 2, 3, 4, 5, 6];

// ── 화면 · 훈장(누른 칸까지, 같은 칸을 다시 누르면 하나 줄임) · 인물의 감정(하나만)
['character', 'kingdom'].forEach(k => on(`clicked:tab${k}`, () => setAttrs({ screen: k }, { silent: true })));
[1, 2, 3, 4, 5, 6, 7].forEach(n => on(`clicked:medal${n}`, () => getAttrs(['medals'], v => setAttrs({ medals: String(num(v.medals) === n ? n - 1 : n) }, { silent: true }))));
FEELING.forEach(k => on(`change:repeating_person:${k}`, e => {
  const m = String(e.sourceAttribute || '').match(/^(repeating_person_[^_]+_)/i);
  if (m && String(e.newValue) === '1') setAttrs(Object.fromEntries(FEELING.filter(x => x !== k).map(x => [m[1] + x, '0'])), { silent: true });
}));

// ── 계산하는 칸을 한 번에. 바탕이 모두 빈칸이면 비워 두고, 바뀐 칸만 쓴다. 끝수는 모두 올림
const PART = ['class', 'job', 'bonus'], KIND = ['base', 'talent', 'site', 'bonus'];
const INPUTS = [...AB.flatMap(k => PART.map(p => `${k}_${p}`)), ...PW.flatMap(k => KIND.map(p => `${k}_${p}`)), 'level', 'hp_mod', 'vigor_mod', 'dodge_mod', 'followers', 'followers_mod', 'status_scatter', 'down',
  'kingdom_level', 'rooms', 'conquest', 'population_mod'];
const MADE = [...AB, ...PW, 'hp_max', 'vigor_max', 'dodge', 'followers_max', 'carry', 'population_max', 'voice_max', 'voice_start', 'lander_count', 'talent_count', 'monster_count'];
const sum = list => list.reduce((a, x) => a + num(x), 0);
const made = (list, f) => (list.every(x => text(x) === '') ? '' : f());
// 여러 반복 묶음의 줄 번호를 차례로 모은다
const sections = (list, then, got = {}) => (list.length ? getSectionIDs(list[0], ids => sections(list.slice(1), then, { ...got, [list[0]]: ids })) : then(got));
const calc = () => sections(['lander', 'talent', 'monster'], ids => {
  const col = (sec, k) => ids[sec].map(id => `repeating_${sec}_${id}_${k}`), rows = { lander: col('lander', 'name'), talent: col('talent', 'name'), monster: col('monster', 'count') };
  getAttrs([...INPUTS, ...MADE, ...rows.lander, ...rows.talent, ...rows.monster], v => {
    const out = {}, down = num(v.down) === 1;
    AB.forEach(k => { const c = PART.map(p => v[`${k}_${p}`]); out[k] = made(c, () => sum(c)); });
    PW.forEach(k => { const c = KIND.map(p => v[`${k}_${p}`]); out[k] = made(c, () => sum(c)); });
    const { wit, charm, search, valor } = out;
    Object.assign(out, {
      hp_max: made([search, valor, v.level, v.hp_mod], () => sum([search, valor, 5, v.level, v.hp_mod])),
      vigor_max: made([wit, charm, v.vigor_mod], () => Math.max(0, Math.ceil(sum([wit, charm]) / 2) + num(v.vigor_mod) - num(v.status_scatter))),
      dodge: down ? 7 : made([search, v.dodge_mod], () => sum([search, 7, v.dodge_mod])),
      followers_max: made([charm, v.level, v.followers_mod], () => sum([charm, v.level, v.followers_mod])),
      carry: made([v.followers], () => Math.ceil(num(v.followers) / 5)),
      population_max: made([v.rooms, v.conquest, v.population_mod], () => num(v.rooms) * 10 + sum([v.conquest, v.population_mod])),
      voice_max: made([v.kingdom_level], () => 10 + num(v.kingdom_level)),
      lander_count: rows.lander.filter(k => text(v[k])).length || '', talent_count: rows.talent.filter(k => text(v[k])).length || '', monster_count: sum(rows.monster.map(k => v[k])) || '',
    });
    out.voice_start = made([out.order, v.kingdom_level], () => Math.min(10 + num(v.kingdom_level), 5 + num(out.order)));
    const set = {};
    Object.entries(out).forEach(([k, x]) => { if (String(v[k] == null ? '' : v[k]) !== String(x)) set[k] = String(x); });
    if (Object.keys(set).length) setAttrs(set, { silent: true });
  });
});
on([...INPUTS, 'repeating_lander:name', 'repeating_talent:name', 'repeating_monster:count'].map(k => `change:${k}`).join(' ') + ' remove:repeating_lander remove:repeating_talent remove:repeating_monster', calc);

// ── 반복 줄: 새 캐릭터는 인물 여덟 줄, 왕국 쪽 다섯 줄씩으로 시작한다
const START = { person: 8, lander: 5, talent: 5, monster: 5, land: 5 }, SECTIONS = Object.keys(START);
const fresh = sec => ({ [`repeating_${sec}_${generateRowID()}_name`]: '' });
SECTIONS.forEach(sec => on(`clicked:add${sec}`, () => setAttrs(fresh(sec), { silent: true })));
on('sheet:opened', () => getAttrs(['sheet_version'], v => {
  if (num(v.sheet_version) >= 1) { calc(); return; }
  sections(SECTIONS, ids => {
    const out = { sheet_version: '1' };
    SECTIONS.forEach(sec => { if (!ids[sec].length) for (let n = 0; n < START[sec]; n++) Object.assign(out, fresh(sec)); });
    setAttrs(out, { silent: true }, calc);
  });
}));

// ════════ 채팅 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 카드는 src/rolltemplate.html. computed 칸은 매크로 앞쪽에 둔다 (roll20kit/LESSONS.md 2장)
// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다
const clean = s => text(s).replace(/\s+/g, ' ').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]');
const fields = o => Object.entries(o).map(([k, v]) => (clean(v) === '' ? '' : ` {{${k}=${clean(v)}}}`)).join('');
const TPL = '&{template:meikyukingdom}';
const CARD_DICE = /*@CARD*/;   // 카드에 그리는 주사위 수 = 한 번에 굴리는 최대
const ZEROS = [...Array.from({ length: CARD_DICE }, (_, i) => [`d${i + 1}`, `s${i + 1}`]).flat(), 'st', 'nm', 'ach', 'xs', 'xt'].map(k => ` {{${k}=[[0]]}}`).join('');
const minus = n => String(n).replace('-', '−');
const plus = n => (n ? `${n < 0 ? '−' : '+'} ${Math.abs(n)}` : '');

// 카드 하나: 주사위 n 개를 굴려 done(눈들) 이 돌려준 결과를 채운다. looks = 주사위마다의 모양 (1 쓴 눈 · 2 안 쓴 눈 · 3 대미지)
const cast = (v, title, n, info, done) => startRoll(`${TPL}${ZEROS} {{ds=[[${n ? `${n}d6` : 0}]]}}${fields({ title, who: v.character_name, ...info, dice: n || info.plus ? 1 : '' })}`, r => {
  const ds = r.results.ds.dice || [], { looks = [], extra = [], ...out } = done(ds), tail = extra.filter(Boolean).join(' · ');
  for (let i = 0; i < CARD_DICE; i++) { out[`d${i + 1}`] = ds[i] || 0; out[`s${i + 1}`] = ds[i] ? looks[i] || 3 : 0; }
  finishRoll(r.rollId, { st: 0, nm: 0, ...out, ach: minus(out.ach || 0), xs: tail ? 1 : 0, xt: tail || 0 });
});
const say = (v, title, info) => startRoll(`${TPL}${fields({ title, who: v.character_name, ...info })}`, r => finishRoll(r.rollId, {}));

// 달성치를 난이도와 견준다. 난이도가 없으면 이름도 없다
const verdict = (total, diff) => (diff > 0 ? { st: total >= diff ? 1 : 2, nm: total >= diff ? '성공' : '실패' } : {});
const checkName = s => (/판정$/.test(s) ? s : `${s} 판정`);
// 판정: 2D6 + 쓴 희망만큼 더 굴려 큰 둘(격노는 셋 이상이면 작은 둘)을 쓴다. 고른 합이 2(저주 n 이면 n) 이하 = 절대실패 · 달성치 0, 12 = 절대성공
// o = { name 이름, abn · abv 능력치, mod, diff, extra 주사위, curse, rage, gain 6 이 나오면 느는 것, info, after(6 의 수, 달성치 또는 null, 절대실패면 1) }
const judge = (v, o) => {
  const n = 2 + o.extra, rage = o.rage && n > 2;
  cast(v, checkName(o.name), n, { sub: o.diff > 0 ? `난이도 ${o.diff}` : '', abn: o.abn, abv: minus(o.abv), ...o.info, mod: o.mod ? signed(o.mod) : '', rage: rage ? '작은 둘' : '', plus: plus(o.abv + o.mod), res: '달성치' }, ds => {
    const keep = ds.map((d, i) => [d, i]).sort((a, b) => (rage ? a[0] - b[0] : b[0] - a[0])).slice(0, 2).map(x => x[1]), two = ds[keep[0]] + ds[keep[1]];
    const fumble = two <= Math.max(2, o.curse), critical = !fumble && two === 12, ach = fumble ? 0 : two + o.abv + o.mod, six = ds.filter(d => d === 6).length;
    o.after(six, fumble || critical ? null : ach, fumble ? 1 : 0);
    return { looks: ds.map((_, i) => (keep.includes(i) ? 1 : 2)), ach, extra: [six ? `${o.gain} +${six}` : '', fumble ? '백성의 목소리 −1' : ''], ...(fumble ? { st: 2, nm: '절대실패' } : critical ? { st: 1, nm: '절대성공' } : verdict(ach, o.diff)) };
  });
};

// ── 캐릭터: 쓸 희망 = 기력(가진 만큼) + 백성의 목소리(왕국 시트의 값이라 여기서는 적기만). max = 더 굴릴 수 있는 주사위 수
const spend = (v, max) => {
  const voice = clamp(num(v.use_voice), 0, Math.max(0, max)), vigor = clamp(num(v.use_vigor), 0, Math.max(0, Math.min(max - voice, num(v.vigor))));
  return { vigor, dice: vigor + voice, info: { spent: vigor ? `−${vigor}` : '', voice: voice ? `−${voice}` : '' } };
};
const CLEAR = { use_vigor: '', use_voice: '', mod_check: '', mod_diff: '' }, LAST = ['last_name', 'last_total', 'last_diff'];
const CHECK = ['character_name', 'vigor', 'vigor_max', 'status_curse', 'status_rage', ...Object.keys(CLEAR), ...AB];
const check = (v, name, k, diff) => {
  const use = spend(v, CARD_DICE - 2);
  judge(v, {
    name, abn: ABILITY[k], abv: num(v[k]), mod: num(v.mod_check), diff, extra: use.dice, curse: num(v.status_curse), rage: num(v.status_rage) > 0, gain: '기력', info: use.info,
    // 쓴 기력을 빼고 6 의 수만큼 더한다(그릇까지). 부하로 올릴 수 있게 이번 달성치를 남긴다
    after: (six, ach) => setAttrs({ ...CLEAR, vigor: use.vigor || six ? String(clamp(num(v.vigor) - use.vigor + six, 0, Math.max(num(v.vigor_max), num(v.vigor) - use.vigor))) : v.vigor, last_name: ach === null ? '' : checkName(name), last_total: ach === null ? '' : String(ach), last_diff: String(diff) }, { silent: true }),
  });
};
AB.forEach(k => on(`clicked:r${k}`, () => getAttrs(CHECK, v => check(v, ABILITY[k], k, num(v.mod_diff)))));
// 행동: 난이도 = 앞부분 + 더하는 칸. 더하는 칸이 비었으면 다음 판정의 난이도를 쓴다
Object.entries(ACTION).forEach(([key, a]) => a.by.forEach(k => on(`clicked:go${key}${k}`, () => getAttrs([...CHECK, ...(a.plus ? [a.plus] : [])], v => check(v, a.name, k, a.plus && text(v[a.plus]) === '' ? num(v.mod_diff) : a.base + (a.plus ? num(v[a.plus]) : 0))))));

// 판정 뒤: 부하 2 명으로 방금 달성치 +1 (절대성공 · 절대실패에는 못 쓴다)
on('clicked:men', () => getAttrs(['character_name', 'followers', ...LAST], v => {
  if (!text(v.last_name) || num(v.followers) < 2) return;
  const ach = num(v.last_total) + 1, diff = num(v.last_diff);
  setAttrs({ followers: String(num(v.followers) - 2), last_total: String(ach) });
  cast(v, v.last_name, 0, { sub: diff > 0 ? `난이도 ${diff}` : '', men: '−2', res: '달성치' }, () => ({ ach, ...verdict(ach, diff) }));
}));

// ── 왕국: 국력 판정에는 백성의 목소리만 쓰고, 6 이 나오면 백성의 목소리가 는다
PW.forEach(k => on(`clicked:r${k}`, () => getAttrs(['character_name', 'voice', 'voice_max', 'power_voice', 'power_mod', 'power_diff', ...PW], v => {
  const use = clamp(num(v.power_voice), 0, Math.max(0, Math.min(CARD_DICE - 2, num(v.voice))));
  judge(v, {
    name: `${POWER[k]} 레벨`, abn: POWER[k], abv: num(v[k]), mod: num(v.power_mod), diff: num(v.power_diff), extra: use, curse: 0, rage: false, gain: '백성의 목소리', info: { voice: use ? `−${use}` : '' },
    // 쓴 만큼 빼고 6 의 수만큼 더한다(최대까지). 절대실패면 1 줄어든다
    after: (six, ach, lost) => setAttrs({ power_voice: '', power_mod: '', power_diff: '', last_name: '', voice: use || six || lost ? String(clamp(num(v.voice) - use + six - lost, 0, Math.max(num(v.voice_max), num(v.voice) - use))) : v.voice }, { silent: true }),
  });
})));

// ── 대미지: 위력(1D6+3 · 2D6-2 · 3 꼴) + 쓴 희망 D6(무용까지) + 적의 + 수정. 읽지 못한 위력은 굴리지 않고 글로만 보낸다
const power = s => {
  let dice = 0, fixed = 0;
  const rest = text(s).replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/([+-]?)(?:(\d*)d(?:6(?!\d))?(?!\d)|(\d+))/gi, (all, sign, n, c) => { if (c != null) { fixed += (sign === '-' ? -1 : 1) * num(c); return ''; } if (sign === '-') return all; dice += n === '' ? 1 : num(n); return ''; });
  return rest === '' && dice <= CARD_DICE ? { dice, fixed } : null;
};
SIX.forEach(i => {
  const [name, pow, note] = ['name', 'power', 'note'].map(k => `gear${i}_${k}`);
  on(`clicked:dmg${i}`, () => getAttrs(['character_name', 'vigor', 'use_vigor', 'use_voice', 'mod_check', 'valor', 'hostility', name, pow], v => {
    const p = power(v[pow]), title = text(v[name]) || '공격', mod = num(v.mod_check), foe = num(v.hostility);
    if (!text(v[pow])) return;
    if (!p) { say(v, title, { sub: '대미지', power: v[pow] }); return; }
    const use = spend(v, Math.min(num(v.valor), CARD_DICE - p.dice)), fixed = p.fixed + foe + mod;
    setAttrs({ use_vigor: '', use_voice: '', mod_check: '', vigor: use.vigor ? String(num(v.vigor) - use.vigor) : v.vigor }, { silent: true });
    cast(v, title, p.dice + use.dice, { sub: '대미지', power: v[pow], ...use.info, foe: foe ? signed(foe) : '', mod: mod ? signed(mod) : '', plus: plus(fixed), res: '대미지' }, ds => ({ ach: Math.max(0, sum(ds) + fixed) }));
  }));
  on(`clicked:saygear${i}`, () => getAttrs(['character_name', name, pow, note], v => { if (text(v[name])) say(v, v[name], { sub: '장비', power: v[pow], text: v[note] }); }));
  on(`clicked:sayskill${i}`, () => getAttrs(['character_name', `skill${i}_name`, `skill${i}_note`], v => { if (text(v[`skill${i}_name`])) say(v, v[`skill${i}_name`], { sub: '스킬', text: v[`skill${i}_note`] }); }));
});
