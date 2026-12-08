// 마기카로기아 sheet worker — 자동 계산 (굴림은 7단계에서 아래에). 칸 이름 — FIELDS.md · PLAN.md 3장
'use strict';

const VERSION = 1;
const num = v => { const n = parseInt(String(v == null ? '' : v).replace(/[−－]/g, '-').trim(), 10); return Number.isNaN(n) ? 0 : n; };
const on1 = v => v === '1' || v === 1 || v === 'on';
const sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
// 상태이상 (봉인 · 불운은 개수 칸)
const CONDS = ['drain', 'weak', 'sick', 'cut', 'dead', 'vanish'];
const COUNTS = ['seal', 'misfortune'];

// ── 특기 리스트: 영역 6 × 2~12. 칸 속성 sk_<영역><줄>_got(습득) · _mis(불운) · _t(목표치) · _f(표시 깃발 j 원형 · m 장서 수정)
const DOM = ['star', 'beast', 'force', 'song', 'dream', 'dark'];
const rowOf = (e, sec) => { const m = `${e.sourceAttribute || ''} ${e.triggerName || ''}`.match(new RegExp(`repeating_${sec}_([^_\\s]+)_`, 'i')); return m ? `repeating_${sec}_${m[1]}_` : null; };
const SK = [['황금', '대지', '숲', '길', '바다', '정적', '비', '폭풍', '태양', '천공', '이계'],
  ['살', '벌레', '꽃', '피', '비늘', '혼돈', '이빨', '외침', '분노', '날개', '에로스'],
  ['중력', '바람', '흐름', '물', '파문', '자유', '충격', '우레', '불', '빛', '원환'],
  ['이야기', '선율', '눈물', '이별', '미소', '마음', '승리', '사랑', '정열', '치유', '시간'],
  ['추억', '수수께끼', '거짓', '불안', '잠', '우연', '환각', '광기', '기도', '희망', '미래'],
  ['심연', '부패', '배신', '방황', '나태', '왜곡', '불행', '바보', '악의', '절망', '죽음']];
const CELLS = DOM.flatMap((d, f) => SK[f].map((_, r) => ({ id: `sk_${d}${r + 2}`, f, r })));
const SK_ATTRS = [...CELLS.flatMap(c => [`${c.id}_got`, `${c.id}_mis`]), 'own_dom', 'special_at', 'fumble_at', 'misfortune_n', 'scars'];

// 갭: 자기 영역(머리줄 마름모) 양옆이 칠해진다. 별 → 갭 0 · 1, 어둠 → 갭 5 · 0 (별 왼쪽), 그 밖 d → d · d+1 (룰북 1.09.01)
const gapsOf = v => { const d = num(v.own_dom) - 1, G = [0, 0, 0, 0, 0, 0]; if (d >= 0 && d <= 5) { G[d] = 1; G[(d + 1) % 6] = 1; } return G; };
// 영역 a → b 가로 거리: 칠한 갭을 건너면 1, 아니면 2. 별과 어둠은 이어지지 않는다 —
// 이어 주는 장서(번역)가 켜져 있을 때만 별 ↔ 어둠으로 돌아갈 수 있고, 그 경계가 갭 0
function hcost(a, b, G, join) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  let d = 0;
  for (let g = lo + 1; g <= hi; g++) d += G[g] ? 1 : 2;
  if (join) { let w = G[0] ? 1 : 2; for (let g = 1; g <= lo; g++) w += G[g] ? 1 : 2; for (let g = hi + 1; g <= 5; g++) w += G[g] ? 1 : 2; d = Math.min(d, w); }
  return d;
}
// 목표치 = 5 + (가장 가까운 습득 특기까지 세로 1 · 가로 hcost), 최대 12. 습득 특기가 하나도 없으면 빈칸
// opt.extra = 원형이 가진 특기 칸(5단계) · opt.half = 백화사전(거리 절반 올림) · opt.mods = {칸 id: 판정 보정} (성냥 — 4단계)
// 불운 칸은 목표치 = 스페셜치 (스페셜이 나와야 성공)
function targets(v, opt = {}) {
  const G = gapsOf(v), src = CELLS.filter(c => on1(v[`${c.id}_got`])).concat(opt.extra || []);
  const spc = num(v.special_at) || 12, out = {};
  CELLS.forEach(c => {
    let t = '';
    if (src.length) {
      let best = 99;
      src.forEach(s => { const d = Math.abs(c.r - s.r) + hcost(c.f, s.f, G, opt.join); best = Math.min(best, opt.half ? Math.ceil(d / 2) : d); });
      t = Math.min(12, 5 + best) - ((opt.mods || {})[c.id] || 0);
    }
    const mis = on1(v[`${c.id}_mis`]);
    out[c.id] = { t: mis ? spc : t, mis, mod: !mis && !!(opt.mods || {})[c.id] };
  });
  return out;
}
// 불운 · 상흔: 영역마다 불운 칸 수 · 상흔 영역(scars = |1|4| 꼴, 1~6)
const misIn = (v, f, except) => CELLS.filter(c => c.f === f && c.id !== except && on1(v[`${c.id}_mis`])).length;
const scarred = (v, f) => String(v.scars || '').includes(`|${f + 1}|`);

// ── 관계 10줄 · 반복 줄(장서 · 예행자 장서 · 단장 · 소양)
const DOM_KO = ['별', '짐승', '힘', '노래', '꿈', '어둠'];
const ANC = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const ANC_ATTRS = ANC.flatMap(i => ['use', 'name', 'fate', 'att', 'set', 'want'].map(f => `anc${i}_${f}`));
const SEC = { spells: ['name', 'type', 'skill', 'cost', 'target', 'charge', 'seal', 'eff', 'jg', 'jgd', 'img', 'dan'],
  yspells: ['name', 'type', 'skill', 'cost', 'target', 'seal', 'eff', 'jg', 'jgd', 'img', 'auto'], leaders: ['name', 'mp', 'seal', 'host'],
  archetypes: ['st', 'perm', 'name', 'skill', 'lv', 'blk', 'add', 'bst', 'cast', 'ward', 'mana', 'plus', 'minus', 'sg', 'memo', 'dmg'], npcs: ['dan'],
  traits: ['att', 'skill', 'off'] };
const STAT_KEYS = ['atk', 'def', 'src'];
const BASE = ['sheet_type', 'rank', ...STAT_KEYS, 'cond_weak', 'cond_sick', 'cond_cut', 'wl_battle', 'wl_ill', 'opt_easy', 'opt_inf',
  'mp', 'mp_max', 'mp_tmp', 'soul', 'own_dom', 'join_on', 'org', 'seal_n', 'jk_sp', ...SK_ATTRS, ...ANC_ATTRS];
const findSkill = name => { const n = String(name || '').replace(/[《》〈〉<>\s]/g, ''); return n ? CELLS.find(c => SK[c.f][c.r] === n) || null : null; };
const digits = s => { const m = String(s || '').match(/\d+/); return m ? +m[0] : 0; };
const typeOf = v => v.sheet_type || 'pc';

// 반복 줄의 칸을 모두 모은다. 줄 차례는 Roll20 의 _reporder_ (Modify 로 옮긴 차례) → 나머지는 만든 차례
function gather(extra, cb) {
  const secs = Object.keys(SEC);
  getSectionIDs('spells', a => getSectionIDs('yspells', b => getSectionIDs('leaders', c => getSectionIDs('archetypes', d => getSectionIDs('npcs', e => getSectionIDs('traits', t => {
    const ids = { spells: a, yspells: b, leaders: c, archetypes: d, npcs: e, traits: t };
    const keys = [...BASE, ...extra, ...secs.map(k => `_reporder_repeating_${k}`), ...secs.flatMap(k => ids[k].flatMap(id => SEC[k].map(f => `repeating_${k}_${id}_${f}`)))];
    getAttrs(keys, v => {
      const R = {};
      secs.forEach(k => {
        const order = String(v[`_reporder_repeating_${k}`] || '').toLowerCase().split(',').filter(Boolean);
        const list = ids[k].slice().sort((x, y) => { const i = order.indexOf(x.toLowerCase()), j = order.indexOf(y.toLowerCase()); return (i < 0 ? 1e9 : i) - (j < 0 ? 1e9 : j); });
        R[k] = list.map(id => { const r = { id, p: `repeating_${k}_${id}_` }; SEC[k].forEach(f => { r[f] = String(v[r.p + f] == null ? '' : v[r.p + f]); }); return r; });
      });
      cb(v, R);
    });
  }))))));
}

// ── 장서 데이터 중 시트가 알아서 반영하는 장비 마법 (이름이 같고 타입이 장비이며 켜져 있을 때)
// d3 = 그 타입 마법 판정이 주사위 3개(충전 2 이상) · mod = 그 타입 마법 판정 +1 · mods = 특기 칸 판정 보정(성냥: 《불》 +2)
const AUTO = { '괴완': { d3: 'spell', need: 2 }, '환기': { d3: 'summon', need: 2 }, '압창': { mod: 'spell' }, '마술 언어': { mod: 'summon' },
  '성냥': { skill: 'sk_force10', v: 2 }, '공격 수칙': { atk: 1 }, '영장': { def: 1 }, '마족': { src: 1 }, '야수 변화': { beast: 2 },
  '황금률': { gold: 1 }, '화현': { hwa: 1 }, '특약': { tyak: 1 }, '장정': { reset: 2 }, '백화사전': { half: 1 }, '공각': { trueX: 1 },
  '번역': { join: 1 } };   // 번역: 특기를 대신 쓸 때 별 · 어둠이 이어진 것으로
// 각성(진정한 모습을 쓴 장면) · 천은(그 장면)은 장면 동안만 이어지므로, 장서에 있으면 「별·어둠 잇기」 체크칸을 보이고 그 체크로 잇는다
const JOIN_SCENE = ['각성', '천은'];
const joinAvail = (v, R) => listOf(v, R).some(r => JOIN_SCENE.includes(r.name.trim()));
// 장비가 켜져 있나: 간이 장비 규칙 · 무한의 마소(에너미) · 예행자는 충전 없이, 아니면 충전 ≥ 코스트 숫자(괴완 · 환기는 2)
const freeOf = v => on1(v.opt_easy) || (typeOf(v) === 'enemy' && on1(v.opt_inf)) || typeOf(v) === 'apprentice';
const needOf = r => { const a = AUTO[r.name.trim()]; return (a && a.need) || digits(r.cost); };
const equipOn = (v, r) => r.type === 'equip' && (freeOf(v) || !needOf(r) || (noCharge(r) ? 0 : num(r.charge)) >= needOf(r));
const listOf = (v, R) => (typeOf(v) === 'apprentice' ? R.yspells : R.spells);
function fxOf(v, R) {
  const o = { d3: {}, mod: { summon: [], spell: [] }, atk: 0, def: 0, src: 0, beast: 0, trueX: 0, mods: {}, gold: 0, hwa: 0, tyak: 0, reset: 0, half: 0, join: 0 };
  listOf(v, R).forEach(r => {
    const n = r.name.trim(), a = AUTO[n];
    if (!a || !equipOn(v, r)) return;
    if (a.d3) o.d3[a.d3] = 1;
    if (a.mod) o.mod[a.mod].push(n);
    if (a.skill) o.mods[a.skill] = (o.mods[a.skill] || 0) + a.v;
    ['atk', 'def', 'src', 'beast', 'trueX', 'gold', 'hwa', 'tyak', 'reset', 'half', 'join'].forEach(k => { if (a[k]) o[k] += a[k]; });
  });
  if (!o.join && joinAvail(v, R) && on1(v.join_on)) o.join = 1;
  // 예행자 소양의 특기 = 습득한 특기 (룰북 2.05.01 — 특기 리스트에 동그라미). 사용 불능 체크한 소양의 특기는 빠진다
  o.trait = typeOf(v) === 'apprentice' ? R.traits.filter(r => !on1(r.off)).map(r => findSkill(r.skill)).filter(Boolean) : [];
  o.extra = arcHeld(R).concat(o.trait);
  return o;
}
const targetsOf = (v, F) => targets(v, { half: F.half, mods: F.mods, join: F.join, extra: F.extra });

// ── 원형: 특기는 쉼표로 여럿(종령), 영역 = 첫 특기의 영역. 「상시」 + 「소환중」 원형의 특기는 가진 것으로 (목표치 출발점, 이름에 점선 동그라미)
const ARC_ST = ['미소환', '소환중', '파괴됨', '소멸함'];
const arcSkills = r => String(r.skill || '').split(/[,，·、]/).map(findSkill).filter(Boolean);
const arcHeld = R => R.archetypes.filter(r => on1(r.perm) && r.st === '1').flatMap(arcSkills);
// 저항 목표치 = 5 + 원형 특기에서 주문 지정특기까지 거리 (원형 영역 양옆 갭은 칠한 것으로), 최대 12.
// 【워드X】: 주문 지정특기가 원형 영역이면 X 와 견줘 낮은 쪽 (워드로 낮아지면 밑줄)
function resist(r, sp) {
  const ss = arcSkills(r), b = findSkill(sp);
  if (!ss.length || !b) return null;
  const A = ss[0].f, G = [0, 0, 0, 0, 0, 0]; G[A] = 1; G[(A + 1) % 6] = 1;
  let t = Math.min(12, 5 + Math.min(...ss.map(a => Math.abs(a.r - b.r) + hcost(a.f, b.f, G, false)))), w = 0;
  const wd = num(r.ward);
  if (wd && A === b.f && wd < t) { t = wd; w = 1; }
  return { t, w };
}
const hpOf = r => Math.min(5, num(r.blk));
const EFX = [['blk', '블록'], ['add', '추가 대미지'], ['bst', '부스트'], ['cast', '캐스트'], ['ward', '워드'], ['mana', '마나'], ['plus', '플러스'], ['minus', '마이너스'], ['sg', '스펠 가드']];
const efxTxt = r => EFX.filter(([k]) => (k === 'cast' ? on1(r[k]) : String(r[k] || '').trim())).map(([k, n]) => `【${n}${k === 'cast' ? '' : String(r[k]).trim()}】`).join(' ');
// 자기 영역 = 특기 리스트 머리줄에서 마름모를 채운 영역 (화현). 혼의 특기는 이름이 같아도 66 특기와 별개라 쓰지 않는다
const ownDom = v => { const d = num(v.own_dom); return d >= 1 && d <= 6 ? d - 1 : -1; };
// 머리줄 영역 이름을 누르면 자기 영역으로, 같은 영역을 다시 누르면 해제 (갭도 지워짐)
[1, 2, 3, 4, 5, 6].forEach(n => on(`clicked:dom${n}`, () => getAttrs(['own_dom'], v => setAttrs({ own_dom: String(v.own_dom) === String(n) ? '' : String(n) }))));
// 지정특기가 「없음」인 장서는 충전 못 함 (마소를 담을 특기가 없다)
const noCharge = r => String(r.skill || '').replace(/\s/g, '') === '없음';

// ── 다시 계산: 능력치 최종치 · 목표치 · 관계 갈래와 상흔 · 해방 칸 · 특약 · 충전 한도 · 장서 줄 표시 · 봉인 고르기 · 금서의 마력
function recalc() {
  gather([], (v, R) => {
    const F = fxOf(v, R), out = {};
    const battle = on1(v.wl_battle) ? 1 : 0;
    const b = { atk: F.atk + battle - (on1(v.cond_weak) ? 1 : 0), def: F.def + battle - (on1(v.cond_sick) ? 1 : 0), src: F.src - (on1(v.cond_cut) ? 1 : 0) };
    STAT_KEYS.forEach(k => { out[`${k}_bonus`] = sign(b[k]); out[`${k}_final`] = String(Math.max(0, num(v[k]) + b[k])); });
    out.src_cap = String(Math.min(7, Math.max(0, num(v.src) + b.src)));
    const T = targetsOf(v, F);
    const held = new Set(F.extra.map(c => c.id)), tr = new Set(F.trait.map(c => c.id));
    CELLS.forEach(c => { out[`${c.id}_t`] = String(T[c.id].t); out[`${c.id}_f`] = (tr.has(c.id) ? 's' : held.has(c.id) ? 'j' : '') + (T[c.id].mod ? 'm' : ''); });
    gapsOf(v).forEach((x, g) => { out[`gap_${g}`] = String(x); });
    out.join_avail = joinAvail(v, R) ? '1' : '0';
    // 불운 고르기: 불운 수가 체크한 칸 수보다 많으면 칸마다 불운 체크칸이 열린다
    out.mis_pick = num(v.misfortune_n) > CELLS.filter(c => on1(v[`${c.id}_mis`])).length ? '1' : '0';
    // 관계: 운명 · 속성 중 하나가 「상흔」, 다른 쪽이 영역 이름이면 그 영역이 상흔 · 「유물」이면 욕구 줄 · 속성 「아이템」
    const sc = [];
    ANC.forEach(i => {
      const f = String(v[`anc${i}_fate`] || '').trim(), a = String(v[`anc${i}_att`] || '').trim();
      const fi = f === '상흔' ? DOM_KO.indexOf(a) : a === '상흔' ? DOM_KO.indexOf(f) : -1;
      if (fi >= 0) sc.push(fi + 1);
      out[`anc${i}_k`] = fi >= 0 ? 'scar' : f === '유물' || a === '유물' ? 'relic' : a === '아이템' ? 'item' : '';
    });
    out.scars = sc.length ? `|${[...new Set(sc)].sort().join('|')}|` : '';
    out.true_slots = String(Math.min(3, 1 + F.trueX));
    out.tyak_show = F.tyak && String(v.mp_max || '').trim() !== '' && num(v.mp) + num(v.mp_tmp) <= Math.ceil(num(v.mp_max) / 2) ? '1' : '0';
    // 장서 줄: 장비 + 지정특기 없음 → 💬, 아니면 🎲 · 배지(괴완 · 환기 「3」 / 압창 · 마술 언어 「+n」)
    const badge = ty => [F.d3[ty] && '3', (F.mod[ty] || []).length && `+${F.mod[ty].length}`].filter(Boolean).join(' ');
    const lead = R.leaders;
    ['spells', 'yspells'].forEach(k => R[k].forEach(r => {
      out[`${r.p}mode`] = r.type === 'equip' && /^(없음|-|—)?$/.test(r.skill.trim()) ? 'say' : 'roll';
      out[`${r.p}badge`] = r.type === 'summon' || r.type === 'spell' ? badge(r.type) : '';
      if (k === 'spells') { const d = lead[num(r.dan) - 1]; out[`${r.p}dan_name`] = d ? d.name : ''; out[`${r.p}dan_off`] = d && on1(d.seal) ? '1' : '0'; }
      // 지정특기 「없음」: 충전 동그라미 잠금 · 남은 충전은 비움
      if (k === 'spells') { out[`${r.p}nochg`] = noCharge(r) ? '1' : '0'; if (noCharge(r) && num(r.charge)) out[`${r.p}charge`] = '0'; }
    }));
    // NPC 의 빙의된 단장: 번호 → 이름 (봉인되면 취소선)
    R.npcs.forEach(r => { const d = lead[num(r.dan) - 1]; out[`${r.p}dan_name`] = d ? d.name : ''; out[`${r.p}dan_off`] = d && on1(d.seal) ? '1' : '0'; });
    // 봉인 고르기: 봉인 수가 봉인한 마법 수보다 많으면 소환 · 주문 줄마다 봉 칸이 열린다
    out.seal_pick = num(v.seal_n) > [...R.spells, ...R.yspells].filter(r => on1(r.seal)).length ? '1' : '0';
    // 원형: 사역 수(소환중) / 근원력 · 내구력 ◆ · 부스트 🎲 · 저항 목표치. 예행자는 소환 장서가 있을 때만 원형 관리
    const jon = R.archetypes.filter(r => r.st === '1' && r.name.trim()).length;
    out.jk_on = String(jon); out.jk_over = jon > num(out.src_cap) ? '1' : '0';
    out.jk_show = typeOf(v) !== 'apprentice' || R.yspells.some(r => r.type === 'summon' && r.name.trim()) ? '1' : '0';
    R.archetypes.forEach(r => {
      const bl = hpOf(r), res = resist(r, v.jk_sp);
      out[`${r.p}hp_n`] = String(bl); out[`${r.p}hp_rem`] = String(Math.max(0, bl - num(r.dmg)));
      out[`${r.p}bst_on`] = num(r.bst) > 0 ? '1' : '0';
      out[`${r.p}res_t`] = res ? String(res.t) : ''; out[`${r.p}res_w`] = res && res.w ? '1' : '0';
    });
    out.dan_sum_list = lead.length ? `${lead.map(d => num(d.mp)).join(' + ')} =` : '';
    out.dan_sum = lead.length ? String(lead.reduce((a, d) => a + num(d.mp), 0)) : '';
    setAttrs(out, { silent: true });
  });
}
const RECALC_ON = ['sheet_type', 'rank', ...STAT_KEYS, 'cond_weak', 'cond_sick', 'cond_cut', 'wl_battle', 'opt_easy', 'opt_inf', 'mp', 'mp_max', 'mp_tmp', 'seal_n',
  ...CELLS.flatMap(c => [`${c.id}_got`, `${c.id}_mis`]), 'own_dom', 'join_on', 'jk_sp', 'special_at', ...ANC.flatMap(i => [`anc${i}_fate`, `anc${i}_att`])];
on([...RECALC_ON.map(k => `change:${k}`), ...Object.keys(SEC).flatMap(k => [`change:repeating_${k}`, `remove:repeating_${k}`])].join(' '), recalc);

// 불운 수가 0 이 되면 불운 체크를, 봉인 수가 0 이 되면 봉인한 마법을 모두 푼다
on('change:misfortune_n', () => getAttrs(['misfortune_n'], v => {
  if (num(v.misfortune_n) > 0) { recalc(); return; }
  setAttrs(Object.fromEntries(CELLS.map(c => [`${c.id}_mis`, '0'])), { silent: true }, recalc);
}));
on('change:seal_n', () => gather([], (v, R) => {
  if (num(v.seal_n) > 0) return;
  const out = {}; [...R.spells, ...R.yspells].forEach(r => { if (on1(r.seal)) out[`${r.p}seal`] = '0'; });
  setAttrs(out, { silent: true }, recalc);
}));

// ── 줄 채우기 (더하기만, 지우지 않음): 장서 = 계제 + 2 줄(계제 3~7) · 예행자 장서 = 관계 속성 「장서」 · 「마법」 수 (이름은 앵커 이름을 따라감)
// 예행자 소양 = 기본 3줄
// 한 번에 하나만 (바뀜이 몰려 와도 줄을 겹쳐 만들지 않게 — 도는 중에 또 부르면 끝난 뒤 한 번 더)
let ensuring = false, ensureAgain = false;
function ensureRows() {
  if (ensuring) { ensureAgain = true; return; }
  ensuring = true;
  const done = () => { ensuring = false; if (ensureAgain) { ensureAgain = false; ensureRows(); } else recalc(); };
  gather([], (v, R) => {
    const t = typeOf(v), out = {};
    if (t === 'pc' || t === 'book') {
      const want = Math.min(7, Math.max(3, num(v.rank) || 3)) + 2;
      for (let k = R.spells.length; k < want; k++) out[`repeating_spells_${generateRowID()}_charge`] = '0';
    }
    if (t === 'apprentice') {
      const names = ANC.filter(i => /^(장서|마법)$/.test(String(v[`anc${i}_att`] || '').trim())).map(i => String(v[`anc${i}_name`] || '').replace(/[《》]/g, '').trim());
      names.forEach((nm, i) => {
        const r = R.yspells[i];
        if (!r) { const p = `repeating_yspells_${generateRowID()}_`; out[`${p}name`] = nm; out[`${p}auto`] = '1'; }
        else if ((!r.name || r.auto === '1') && r.name !== nm) { out[`${r.p}name`] = nm; out[`${r.p}auto`] = '1'; }
      });
    }
    if (t === 'apprentice') for (let k = R.traits.length; k < 3; k++) out[`repeating_traits_${generateRowID()}_off`] = '0';
    if (Object.keys(out).length) setAttrs(out, { silent: true }, done); else done();
  });
}
on(['sheet_type', 'rank', ...ANC.flatMap(i => [`anc${i}_name`, `anc${i}_att`])].map(k => `change:${k}`).join(' '), ensureRows);
// 예행자 장서 이름을 직접 고치면 앵커 이름을 더는 따라가지 않음
on('change:repeating_yspells:name', e => { if (e.sourceType === 'player') { const row = rowOf(e, 'yspells'); if (row) setAttrs({ [`${row}auto`]: '0' }, { silent: true }); } });

// ── 새 캐릭터: 한 번만 기본값 · 열 때마다 다시 계산
on('sheet:opened', () => {
  getAttrs(['sheet_version'], v => {
    if (num(v.sheet_version) >= VERSION) return;
    setAttrs({ sheet_version: VERSION });
  });
  countMirrors(); calcMana(); ensureRows(); recalc();
});

// ── 봉인 · 불운 개수가 1 이상이면 그 상태 이름에 테두리 (숨은 거울)
function countMirrors() {
  getAttrs(COUNTS.map(k => `${k}_n`), v => setAttrs(Object.fromEntries(COUNTS.map(k => [`${k}_on`, num(v[`${k}_n`]) > 0 ? '1' : '0'])), { silent: true }));
}
on(COUNTS.map(k => `change:${k}_n`).join(' '), countMirrors);

// ── 회복: 고른 상태이상(또는 전체)을 지운다
on('clicked:recover', () => {
  getAttrs(['rec_pick'], v => {
    const pick = v.rec_pick || 'all', out = {};
    CONDS.forEach(k => { if (pick === 'all' || pick === k) out[`cond_${k}`] = '0'; });
    COUNTS.forEach(k => { if (pick === 'all' || pick === k) out[`${k}_n`] = ''; });
    setAttrs(out);
  });
});

// ── 마력 띠: 마름모 칸 수(최대 ≤ 10 → 10칸, 그 위 → 20칸 · 일시적 마력은 현재치 기준) · 칠할 칸 수(0~20)
const DM = 20;
const fill = n => String(Math.max(0, Math.min(DM, n)));
function calcMana() {
  getAttrs(['mp', 'mp_max', 'mp_tmp'], v => setAttrs({
    mp_fill: fill(num(v.mp)), mp_slots: num(v.mp_max) <= 10 ? '10' : '20',
    tmp_fill: fill(num(v.mp_tmp)), tmp_slots: num(v.mp_tmp) <= 10 ? '10' : '20' }, { silent: true }));
}
on('change:mp change:mp_max change:mp_tmp', calcMana);
// 찬 마름모를 누르면 그 칸부터 비우고(13번째 → 12), 빈 마름모를 누르면 그 칸까지 채운다(15번째 → 15)
[['mp', 'mp'], ['tmp', 'mp_tmp']].forEach(([key, attr]) => {
  for (let k = 1; k <= DM; k++) on(`clicked:${key}d${k}`, () => getAttrs([attr], v => setAttrs({ [attr]: String(k <= num(v[attr]) ? k - 1 : k) })));
});

// ════════ 굴림 — Custom Roll Parsing (startRoll → finishRoll) ════════
// 채팅 카드 템플릿은 src/rolltemplate.html. computed 칸(tot · col · dbl · gold · bad · btn · tags)은 매크로 앞쪽에 둔다.

// 매크로에 넣는 글: 템플릿 · 인라인 굴림 · 속성 호출을 깨뜨리는 문자를 바꾼다 (줄바꿈은 Roll20 의 %NEWLINE%)
const clean = s => String(s == null ? '' : s).replace(/\r?\n/g, '%NEWLINE%').replace(/\{/g, '｛').replace(/\}/g, '｝')
  .replace(/\[\[/g, '[ [').replace(/\]\]/g, '] ]').replace(/([@%&])\{/g, '$1 {').trim();
const field = (k, v) => (v === '' || v == null ? '' : ` {{${k}=${clean(v)}}}`);
const TPL = '&{template:magicalogia}';
const post = (s, computed) => startRoll(s, r => finishRoll(r.rollId, computed ? computed(r.results) : {}));

// 그림: Roll20 은 확장자가 그림인 주소만 그림으로 보이므로 없으면 #.png 를 붙인다
const imgUrl = u => { const s = String(u || '').trim().replace(/\s/g, '%20').replace(/\)/g, '%29'); return !/^https?:\/\//i.test(s) ? '' : /\.(png|jpe?g|gif|webp)([?#].*)?$/i.test(s) ? s : `${s}#.png`; };
const imgField = (k, u, alt) => { const s = imgUrl(u); return s ? ` {{${k}=[${alt}](${s})}}` : ''; };
const JC_Q = '?{주구 영창|안 함,0|판정 +1,1|저항판정 −1,2|자기 영역 마소 1점 발생,3}';

// 2D6 판정: 펌블 · 스페셜 · 더블릿 · 황금률 · 화현은 수정 전 눈으로, 흉운 공간(세계 법칙)은 수정 뒤 합이 목표치 미만이면 펌블
// o = { title, sub, target, mod, dn, bg, fx, jgt, img, ask(주구 영창 묻기), after(R) }. F = 장비 효과(황금률 · 화현)
function check(v, F, o) {
  const mod = o.mod || 0, dom = ownDom(v), hwa = F.hwa && dom >= 0;
  const s = `${TPL} {{tot=[[0]]}} {{col=[[0]]}} {{dbl=[[0]]}} {{gold=[[0]]}} {{bad=[[0]]}} {{btn=[[0]]}} {{tags=[[0]]}} {{hwa=[[0]]}} {{d1=[[1d6]]}} {{d2=[[1d6]]}}`
    + `${o.ask ? ` {{jc=[[${JC_Q}]]}}` : ''} {{cid=@{character_id}}}${field('title', o.title)}${field('sub', o.sub)}`
    + `${mod ? field('modt', sign(mod)) : ''}${o.ask ? field('modt1', sign(mod + 1)) : ''}${hwa ? field('hwad', DOM_KO[dom]) : ''}`
    + `${field('dn', o.dn)}${field('fx', o.fx)}${field('jgt', o.jgt)}${field('bg', o.bg)}${imgField('img', o.img, o.title || '그림')}`;
  post(s, R => {
    const a = R.d1.result, b = R.d2.result, n = a + b, jc = R.jc ? R.jc.result : 0, t = n + mod + (jc === 1 ? 1 : 0);
    const fum = n <= (num(v.fumble_at) || 2), spc = n >= (num(v.special_at) || 12);
    const dbl = a === b ? a : 0, gold = n === 7 && F.gold ? 1 : 0, hw = hwa && (a === dom + 1 || b === dom + 1) ? 1 : 0;
    const bad = on1(v.wl_ill) && o.target !== '' && o.target != null && t < o.target && !fum && !spc ? 1 : 0;
    const btn = fum || bad ? 1 : spc ? 2 : 0;
    if (o.after) o.after(R);
    return { tot: t, col: dbl || (gold ? 7 : 0), dbl, gold, bad, btn, tags: dbl || gold || bad || btn || hw ? 1 : 0, hwa: hw };
  });
}
// 판정 카드 둘째 줄: 불운 · 상흔 (지정특기가 특기 리스트에 있을 때)
const skillNotes = (v, c, T) => [T.mis && '불운 — 6, 6으로 성공', misIn(v, c.f, c.id) && `불운 ${sign(-misIn(v, c.f, c.id))}`, scarred(v, c.f) && '상흔 — 이 영역의 마소는 쓸 수 없음'];

// 특기 이름 → 그 특기로 판정. 불운 칸이면 목표치 = 스페셜치, 같은 영역에 다른 불운 칸이 있으면 그 수만큼 −1 (「불운 −1」)
const CTX = ['wl_ill', 'fumble_at', 'special_at', 'misfortune_n'];
const skillCheck = c => gather(CTX, (v, R) => {
  const F = fxOf(v, R), T = targetsOf(v, F)[c.id];
  check(v, F, { title: `《${SK[c.f][c.r]}》`, sub: T.t === '' ? '' : `목표치 ${T.t}`, target: T.t, mod: -misIn(v, c.f, c.id), dn: skillNotes(v, c, T).filter(Boolean).join(' · ') });
});
CELLS.forEach(c => on(`clicked:r${c.id.slice(3)}`, () => skillCheck(c)));

// ── 랜덤 특기: 영역 1D6 · 특기 2D6 (영역이 정해져 있으면 2D6 만) → 카드의 [판정] 으로 그 특기 판정
// 지정특기 「가변」 = 전체 · 「가변(별)」 = 별 영역 · 「가변(자기 영역)」 = 마름모를 채운 영역 (안 골랐으면 전체)
// 고른 특기와 장서 줄은 rnd_cell · rnd_row · rnd_sec 에 남겨 두고, 카드 단추(숨은 act_vroll)가 그것으로 굴린다
const varDom = (v, sk) => {
  const m = String(sk || '').replace(/\s/g, '').match(/^가변(?:\((.*)\))?$/);
  if (!m) return null;
  const k = (m[1] || '').replace(/영역$/, ''), i = DOM_KO.indexOf(k);
  return i >= 0 ? i : k === '자기' ? ownDom(v) : -1;
};
function rollRandom(title, sub, dom, keep) {
  const s = `${TPL} {{rsk=[[0]]}}${dom < 0 ? ' {{rd=[[1d6]]}}' : ''} {{r1=[[1d6]]}} {{r2=[[1d6]]}} {{rnd=1}} {{cid=@{character_id}}}${field('title', title)}${field('sub', sub)}`;
  post(s, R => {
    const f = dom < 0 ? R.rd.result - 1 : dom, r = R.r1.result + R.r2.result - 2, c = CELLS.find(x => x.f === f && x.r === r);
    setAttrs({ rnd_cell: c.id, ...keep });
    return { rsk: `${DOM_KO[f]} · 《${SK[f][r]}》` };
  });
}
// 로고의 랜덤 특기: 앞의 영역 고르기 (전체 = 영역도 1D6)
on('clicked:rskill', () => getAttrs(['rnd_dom'], v => {
  const d = num(v.rnd_dom) - 1, ok = d >= 0 && d <= 5;
  rollRandom('랜덤 특기', ok ? DOM_KO[d] : '', ok ? d : -1, { rnd_row: '', rnd_sec: '' });
}));
on('clicked:vroll', () => getAttrs(['rnd_cell', 'rnd_row', 'rnd_sec'], v => {
  const c = CELLS.find(x => x.id === v.rnd_cell); if (!c) return;
  if (v.rnd_row && SEC[v.rnd_sec]) rollSpell(v.rnd_sec, v.rnd_row, c); else skillCheck(c);
}));

// 혼의 특기: 목표치 6 · 차감 마력만큼 【마력】을 뺀다 · 배경 「혼의 특기에 대해」를 카드 아래에
on('clicked:soul', () => gather([...CTX, 'soul_cost', 'bg_soul'], (v, R) => {
  const cost = num(v.soul_cost), has = String(v.mp || '').trim() !== '', mp = Math.max(0, num(v.mp) - cost);
  if (has && cost) setAttrs({ mp: String(mp) });
  const dn = cost ? `【마력】 ${sign(-cost)}${has ? ` → ${mp}${String(v.mp_max || '').trim() ? ` / ${num(v.mp_max)}` : ''}` : ''}` : '';
  check(v, fxOf(v, R), { title: `혼의 특기 《${String(v.soul || '').trim() || '—'}》`, sub: '목표치 6', target: 6, dn, bg: v.bg_soul });
}));

// 일상 특기 (예행자): 목표치 = 일상 특기 목표치 칸 (처음 7, 공적점으로 낮춤 — 룰북 2.05)
on('clicked:daily', () => gather([...CTX, 'daily_skill', 'daily_target'], (v, R) => {
  const t = num(v.daily_target) || 7;
  check(v, fxOf(v, R), { title: `일상 특기 《${String(v.daily_skill || '').trim() || '—'}》`, sub: `목표치 ${t}`, target: t });
}));

// ── 장서 · 마법 · 예행자 장서
const TYPE_KO = { summon: '소환', spell: '주문', equip: '장비' };
const meta = r => [TYPE_KO[r.type], r.cost.trim() && !/^없음$/.test(r.cost.trim()) && `코스트 ${r.cost.trim()}`, r.target.trim() && `목표 ${r.target.trim()}`];
// 판정 🎲: 지정특기가 특기 리스트에 있으면 그 목표치. 괴완(주문) · 환기(소환)가 켜져 있으면 주사위 3개(합계 없음)
// 압창(주문) · 마술 언어(소환) +1 · 같은 영역 불운 −1. 주구가 있고 아직 영창 안 했으면 질문 창 → 고른 효과를 카드에, 주구 영창 체크
function rollSpell(sec, row, forced) {
  gather(CTX, (v, R) => {
    const r = R[sec].find(x => x.p === row); if (!r) return;
    const vd = forced ? null : varDom(v, r.skill);
    if (vd !== null) { rollRandom(`《${r.name.trim() || '—'}》`, r.skill.trim(), vd, { rnd_row: row, rnd_sec: sec }); return; }
    const F = fxOf(v, R), c = forced || findSkill(r.skill), T = c ? targetsOf(v, F)[c.id] : null;
    const mods = (F.mod[r.type] || []), d = sec === 'spells' && typeOf(v) === 'enemy' ? R.leaders[num(r.dan) - 1] : null;
    const info = [...meta(r), ...mods.map(n => `${n} +1`), on1(r.seal) && '봉인 — 【마력】 2점을 써서 사용', d && `단장 ${num(r.dan)} · ${d.name}`, ...(c ? skillNotes(v, c, T) : [])].filter(Boolean).join(' · ');
    const title = `《${r.name.trim() || '—'}》`, sub = c ? `《${SK[c.f][c.r]}》 목표치 ${T.t}` : r.skill.trim();
    const ask = r.jg.trim() !== '' && !on1(r.jgd);
    const after = Rr => { if (Rr.jc && Rr.jc.result > 0) setAttrs({ [`${r.p}jgd`]: '1' }); };
    if (F.d3[r.type]) {
      const s = `${TPL}${ask ? ` {{jc=[[${JC_Q}]]}}` : ''} {{e1=[[1d6]]}} {{e2=[[1d6]]}} {{e3=[[1d6]]}}${field('d3l', r.type === 'spell' ? '괴완' : '환기')}${field('title', title)}${field('sub', sub)}`
        + `${field('dn', info)}${field('fx', r.eff)}${field('jgt', r.jg)}${imgField('img', r.img, title)}`;
      post(s, Rr => { after(Rr); return {}; });
      return;
    }
    check(v, F, { title, sub, target: T ? T.t : '', mod: mods.length - (c ? misIn(v, c.f, c.id) : 0), dn: info, fx: r.eff, jgt: r.jg, img: r.img, ask, after });
  });
}
// 장비 💬 (지정특기 없음): 효과 · 충전 / 필요 — 켜짐 · 꺼짐
function saySpell(sec, row) {
  gather([], (v, R) => {
    const r = R[sec].find(x => x.p === row); if (!r) return;
    const need = needOf(r), st = sec === 'spells' && !freeOf(v) ? `충전 ${num(r.charge)} / ${need} — ${equipOn(v, r) ? '켜짐' : '꺼짐'}` : '';
    const title = `《${r.name.trim() || '—'}》`;
    post(`${TPL}${field('title', title)}${field('sub', meta(r).slice(0, 2).filter(Boolean).join(' · '))}${field('dn', st)}${field('fx', r.eff)}${imgField('img', r.img, title)}`);
  });
}
['spells', 'yspells'].forEach(sec => {
  on(`clicked:repeating_${sec}:roll`, e => { const row = rowOf(e, sec); if (row) rollSpell(sec, row); });
  on(`clicked:repeating_${sec}:say`, e => { const row = rowOf(e, sec); if (row) saySpell(sec, row); });
});
// 충전 동그라미: 찬 칸을 누르면 거기부터 비우고, 빈 칸을 누르면 거기까지 (최종 근원력 밖은 못 누름)
[1, 2, 3, 4, 5, 6, 7].forEach(k => on(`clicked:repeating_spells:c${k}`, e => {
  const row = rowOf(e, 'spells'); if (!row) return;
  getAttrs([`${row}charge`, `${row}skill`, 'src_cap'], v => { if (k > num(v.src_cap) || noCharge({ skill: v[`${row}skill`] })) return; setAttrs({ [`${row}charge`]: String(k <= num(v[`${row}charge`]) ? k - 1 : k) }); });
}));
// 에이드: 충전 마소 1점 → 【마력】 1점 (최대치까지)
on('clicked:repeating_spells:aid', e => {
  const row = rowOf(e, 'spells'); if (!row) return;
  getAttrs([`${row}charge`, `${row}name`, 'mp', 'mp_max'], v => {
    const ch = num(v[`${row}charge`]), mp = num(v.mp), max = num(v.mp_max);
    if (ch <= 0 || mp >= max) return;
    setAttrs({ [`${row}charge`]: String(ch - 1), mp: String(mp + 1) });
    post(`${TPL}${field('title', `에이드 · 《${String(v[`${row}name`] || '').trim() || '—'}》`)}${field('fx', `충전 마소 1 → 【마력】 ${mp} → ${mp + 1} / ${max}`)}`);
  });
});

// ── 원형: 내구력 ◆ (찬 칸 누르면 거기부터 대미지, 빈 칸 누르면 거기까지 회복 · 다 깎이면 소멸함, 회복하면 소환중) · 부스트 nD6 · 저항 · 스펙 💬
// 주사위 여러 개(쉼표로, 합계 없음): q1~q10
const dlist = n => Array.from({ length: Math.max(0, Math.min(10, n)) }, (_, i) => ` {{q${i + 1}=[[1d6]]}}`).join('');
[1, 2, 3, 4, 5].forEach(k => on(`clicked:repeating_archetypes:hp${k}`, e => {
  const row = rowOf(e, 'archetypes'); if (!row) return;
  getAttrs([`${row}blk`, `${row}dmg`, `${row}st`], v => {
    const bl = Math.min(5, num(v[`${row}blk`])), rem = Math.max(0, bl - num(v[`${row}dmg`])), nr = k - 1 < rem ? k - 1 : k, dmg = bl - nr, out = { [`${row}dmg`]: String(dmg) };
    if (bl && dmg >= bl) out[`${row}st`] = '3'; else if (v[`${row}st`] === '3') out[`${row}st`] = '1';
    setAttrs(out);
  });
}));
on('clicked:repeating_archetypes:boost', e => {
  const row = rowOf(e, 'archetypes'); if (!row) return;
  getAttrs([`${row}name`, `${row}bst`], v => {
    const n = Math.min(10, num(v[`${row}bst`])); if (!n) return;
    post(`${TPL}${field('title', `《${String(v[`${row}name`] || '').trim() || '—'}》 부스트`)}${field('sub', `${n}D6`)}${dlist(n)}${field('dn', '공격 · 방어 주사위 중 한쪽에 더함')}`);
  });
});
on('clicked:repeating_archetypes:resist', e => {
  const row = rowOf(e, 'archetypes'); if (!row) return;
  gather(CTX, (v, R) => {
    const r = R.archetypes.find(x => x.p === row), res = r && resist(r, v.jk_sp); if (!res) return;
    check(v, { gold: 0, hwa: 0 }, { title: `《${r.name.trim() || '—'}》`, sub: `목표치 ${res.t}${res.w ? ' · 워드' : ''}`, target: res.t });
  });
});
on('clicked:repeating_archetypes:spec', e => {
  const row = rowOf(e, 'archetypes'); if (!row) return;
  gather([], (v, R) => {
    const r = R.archetypes.find(x => x.p === row); if (!r) return;
    const bl = hpOf(r), dn = [ARC_ST[num(r.st)] || '', on1(r.perm) && '상시', bl && `내구력 ${Math.max(0, bl - num(r.dmg))} / ${bl}`].filter(Boolean).join(' · ');
    post(`${TPL}${field('title', `《${r.name.trim() || '—'}》`)}${field('sub', `레벨 ${r.lv.trim() || '—'} · ${r.skill.trim() || '—'}`)}${field('dn', dn)}${field('fx', efxTxt(r) || '이펙트 없음')}${field('bg', r.memo)}`);
  });
});

// ── 관계 💬: 이름 · 운명 · 속성 · 운명의 힘 · 설정(아이템은 효과) · 욕구(유물)
ANC.forEach(i => on(`clicked:anc${i}`, () => getAttrs(['use', 'name', 'fate', 'att', 'set', 'want'].map(f => `anc${i}_${f}`), v => {
  const g = f => String(v[`anc${i}_${f}`] || '').trim(), item = g('att') === '아이템';
  const sub = [g('fate') && (item ? `${g('fate')}개` : `운명 ${g('fate')}`), g('att')].filter(Boolean).join(' · ');
  const dn = [on1(v[`anc${i}_use`]) && '운명의 힘 사용함', g('want') && (g('fate') === '유물' || g('att') === '유물') && `욕구 ${g('want')}`].filter(Boolean).join(' · ');
  post(`${TPL}${field('title', g('name') || '—')}${field('sub', sub)}${field('dn', dn)}${field('fx', v[`anc${i}_set`])}`);
})));

// ── 배경 항목 💬: 「항목 이름 · 그 칸 글」 · 글 · 그림 (진정한 모습에 대해 💬 = 진정한 모습 카드)
[['bglord', 'lord', '주권'], ['bgsocial', 'social', '사회적 신분', 'social'], ['bglook', 'look', '외견'], ['bglife', 'life', '생활'], ['bgetc', 'etc', '기타']].forEach(([btn, key, label, head]) =>
  on(`clicked:${btn}`, () => getAttrs([`bg_${key}`, `img_${key}`, ...(head ? [head] : [])], v => {
    const title = [label, head && String(v[head] || '').trim()].filter(Boolean).join(' · ');
    post(`${TPL}${field('title', title)}${field('bg', v[`bg_${key}`])}${imgField('img', v[`img_${key}`], title)}`);
  })));

// ── 핸드아웃: 한 장 = 비밀(k) | 개요(f), +앞면만 · +뒷면만 은 반쪽 · 💬 = 그 면을 채팅에 (제목 아래 구분선 없이 「∽∽ 개요 ∽∽」)
['f', 'k'].forEach(k => {
  on(`clicked:hoadd${k}`, () => setAttrs({ [`repeating_handouts_${generateRowID()}_kind`]: k }));
  on(`clicked:repeating_handouts:ho${k}`, e => {
    const row = rowOf(e, 'handouts'); if (!row) return;
    const f = k === 'k' ? 'secret' : 'outline';
    getAttrs([`${row}title`, `${row}${f}`], v => post(`${TPL}${field('title', String(v[`${row}title`] || '').trim() || '핸드아웃')} {{hd=1}}${field('hlab', k === 'k' ? '비밀' : '개요')}${field('fx', v[`${row}${f}`])}`));
  });
});

// ── 소양 🎲 (예행자): 특기로 판정 · 카드에 속성 · 설정 · 설정 강도 · 조력
// 특기를 적으면 속성 = 그 특기의 영역 (룰북 2.05.01 「소양의 특기에 대응하는 분야」 — 직접 고쳐도 됨)
on('change:repeating_traits:skill', e => {
  const row = rowOf(e, 'traits'), c = findSkill(e.newValue);
  if (row && c && e.sourceType === 'player') setAttrs({ [`${row}att`]: DOM_KO[c.f] });
});
on('clicked:repeating_traits:roll', e => {
  const row = rowOf(e, 'traits'); if (!row) return;
  gather([...CTX, ...['att', 'set', 'str', 'skill', 'help', 'eff', 'off'].map(f => `${row}${f}`)], (v, R) => {
    const g = f => String(v[`${row}${f}`] || '').trim(), F = fxOf(v, R), c = findSkill(g('skill')), T = c ? targetsOf(v, F)[c.id] : null;
    const dn = ['소양', g('att'), g('set'), g('str') && `설정 강도 ${g('str')}`, g('help') && `조력 ${g('help')}`, on1(g('off')) && '사용 불능', ...(c ? skillNotes(v, c, T) : [])].filter(Boolean).join(' · ');
    check(v, F, { title: c ? `《${SK[c.f][c.r]}》` : `《${g('skill') || '—'}》`, sub: c ? `목표치 ${T.t}` : '', target: T ? T.t : '', mod: c ? -misIn(v, c.f, c.id) : 0, dn, fx: v[`${row}eff`] });
  });
});

// ── 진정한 모습: 해방 체크 하나마다 야수 변화(켜짐)만큼 【마력】 최대치 · 현재치 ± · 💬 = 효과 · 배경 「진정한 모습에 대해」
on('change:true_1 change:true_2 change:true_3', e => {
  if (e.sourceType !== 'player') return;
  gather([], (v, R) => {
    const F = fxOf(v, R), d = F.beast * (on1(e.newValue) ? 1 : -1);
    if (!F.beast) return;
    setAttrs({ mp: String(Math.max(0, num(v.mp) + d)), mp_max: String(Math.max(0, num(v.mp_max) + d)) });
  });
});
on('clicked:true', () => getAttrs(['true_form', 'true_eff', 'true_1', 'true_2', 'true_3', 'bg_true', 'img_true'], v => {
  const n = [1, 2, 3].filter(k => on1(v[`true_${k}`])).length, title = `진정한 모습 · ${String(v.true_form || '').trim() || '—'}`;
  post(`${TPL}${field('title', title)}${field('sub', n ? `해방 ${n}` : '')}${field('fx', String(v.true_eff || '').trim() && `효과 — ${String(v.true_eff).trim()}`)}${field('bg', v.bg_true)}${imgField('img', v.img_true, title)}`);
}));

// 마력 결정: 【마력】 = 최종 근원력 + 1D6, 최대치도 같게(장정이면 최대치 +2). 기관이 아방궁(희박한 존재) · 세계 법칙 불안정이면 하나씩 더 굴려 가장 낮은 눈
// 카드: 굴린 눈 그림(1 은 빨간 점, 여럿이면 채택한 눈을 검게) · 「눈 + 근원력 = 마력」. f1~f3 = 눈(채택이면 +10, 안 굴림 0)
// 예행자는 최대치만 정하고 현재치는 그대로(비었으면 1), 최대치를 넘으면 최대치로 (룰북 2.06.01)
on('clicked:mpreset', () => gather(['src_final', 'wl_unstable'], (v, R) => {
  const why = [v.sheet_type !== 'book' && String(v.org || '').includes('아방궁') && '희박한 존재', on1(v.wl_unstable) && '불안정'].filter(Boolean);
  const n = 1 + why.length, src = num(v.src_final), up = fxOf(v, R).reset;
  const ap = typeOf(v) === 'apprentice', cur = String(v.mp || '').trim() === '' ? 1 : num(v.mp);
  const note = [up && `장정 최대치 +${up}`, why.length && `${why.join(' · ')} — 가장 낮은 눈`, ap && '예행자 — 최대치만'].filter(Boolean).join(' · ');
  const s = `${TPL} {{tot=[[0]]}} {{mch=[[0]]}} {{mpv=[[0]]}} {{f1=[[0]]}} {{f2=[[0]]}} {{f3=[[0]]}}`
    + [1, 2, 3].slice(0, n).map(j => ` {{m${j}=[[1d6]]}}`).join('') + ` {{mpr=1}}${field('title', '마력 결정')}${field('sub', '근원력 + 1D6')}${field('mpsrc', String(src))}${field('mpnote', note)}`;
  post(s, R => {
    const ds = [1, 2, 3].slice(0, n).map(j => R[`m${j}`].result), d = Math.min(...ds), pick = ds.indexOf(d), tot = src + d, max = tot + up;
    const mp = ap ? Math.min(cur, max) : tot;
    setAttrs({ mp: String(mp), mp_max: String(max) });
    const out = { tot, mch: d, mpv: `${mp} / ${max}`, f1: 0, f2: 0, f3: 0 };
    ds.forEach((x, i) => { out[`f${i + 1}`] = x + (n > 1 && i === pick ? 10 : 0); });
    return out;
  });
}));

// ════════ 표 · 주사위 카드 ════════
// 굴림표 글은 빌드 때 src/tables.json(공식 한국어 규칙 요약본)에서 들어온다
const TABLES = /*@TABLES*/{};
// 표 굴림: 2D6 은 「3+5 = 8」, 1D6 은 눈 하나 · 아래에 그 줄의 글 (computed: ttot 합 · tres 글)
function rollTable(key, sub) {
  const t = TABLES[key]; if (!t) return;
  const two = t.dice === '2D6';
  const s = `${TPL} {{ttot=[[0]]}} {{tres=[[0]]}} {{t1=[[1d6]]}}${two ? ' {{t2=[[1d6]]}}' : ''} {{tbl=1}}${field('title', t.title)}${field('sub', sub || t.dice)}`;
  post(s, R => { const n = R.t1.result + (two ? R.t2.result : 0); return { ttot: n, tres: t.rows[String(n)] || '' }; });
}
[['tscene', 'scene'], ['tfumble', 'fumble'], ['tcond', 'cond'], ['tevent', 'event'], ['tfate', 'fate']].forEach(([btn, key]) => on(`clicked:${btn}`, () => rollTable(key)));
// NPC 🎲: 그 NPC 를 목표로 사건표
on('clicked:repeating_npcs:ev', e => {
  const row = rowOf(e, 'npcs'); if (!row) return;
  getAttrs([`${row}name`], v => rollTable('event', `2D6 · 목표 ${String(v[`${row}name`] || '').trim() || '—'}`));
});
// nD6 (1~10) · 1D6(카드의 스페셜 단추) · D66(낮은 눈이 십의 자리) — 합계 없이 눈만
const nd = (title, n, dn) => post(`${TPL}${field('title', title)}${n ? dlist(n) : ''}${field('dn', n ? dn : '굴릴 주사위 없음')}`);
on('clicked:nd', () => getAttrs(['nd_n'], v => { const n = Math.max(1, Math.min(10, num(v.nd_n) || 1)); nd(`${n}D6`, n); }));
on('clicked:d1', () => nd('1D6', 1));
on('clicked:d66', () => post(`${TPL} {{d66v=[[0]]}} {{da=[[1d6]]}} {{db=[[1d6]]}} {{d66=1}}${field('title', 'D66')}`,
  R => { const a = R.da.result, b = R.db.result; return { d66v: Number(`${Math.min(a, b)}${Math.max(a, b)}`) }; }));
// 공격력 · 방어력 🎲: 최종치만큼 D6 (랜덤 플롯 — 눈만)
[['ratk', 'atk', '공격력'], ['rdef', 'def', '방어력']].forEach(([btn, k, label]) => on(`clicked:${btn}`, () => getAttrs([`${k}_final`], v => {
  const n = Math.min(10, num(v[`${k}_final`]));
  post(`${TPL}${field('title', label)}${field('sub', `${n}D6`)}${n ? dlist(n) : ''}${field('dn', n ? '' : '굴릴 주사위 없음')}`);
})));
