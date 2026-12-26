// 취록의 플로리아 시트 워커 시험: node floria/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/floria.html'), 'utf8');
const CSS = fs.readFileSync(path.join(__dirname, '../sheet/floria.css'), 'utf8');
let pass = 0, fail = 0;
const ck = (name, ok, msg) => { ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, msg); };
const eq = (name, got, want) => ck(name, JSON.stringify(got) === JSON.stringify(want), `\n   got  ${JSON.stringify(got)}\n   want ${JSON.stringify(want)}`);
const has = (name, s, sub) => ck(name, String(s).includes(sub), `— missing ${JSON.stringify(sub)} in ${String(s).slice(0, 500)}`);
const not = (name, s, sub) => ck(name, !String(s).includes(sub), `— unexpected ${JSON.stringify(sub)} in ${String(s).slice(0, 500)}`);
const last = s => s.rolls[s.rolls.length - 1];
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [];
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b) => { s.click(b); await s.settle(); return last(s); };
const painted = (s, k) => [...s.attrs].filter(([n, v]) => new RegExp(`^${k}_\\d+x\\d+$`).test(n) && String(v) === '1').map(([n]) => n.slice(k.length + 1)).sort();
(async () => {
  // ── 새 시트 · 금지 사항 · 칸 수
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'sheet_type', 'hp', 'hp_max', 'harmony', 'm1_hp', 'm2_hp', 'exp', 'cast_stat', 'c_wait', 't_look', 't_cast'), ['1', 'pc', '10', '10', '3', '5', '5', '0', 'knack', '0', '', '']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  for (const [k, lo, hi] of [['c', 2, 12], ['m1', 1, 6], ['m2', 1, 6]]) {
    const ids = [...HTML.matchAll(new RegExp(`name="attr_${k}_(\\d+)x(\\d+)"`, 'g'))].map(m => [+m[1], +m[2]]);
    eq(`cells ${k}`, [ids.length, new Set(ids.map(String)).size, Math.min(...ids.flat()), Math.max(...ids.flat())], [(hi - lo + 1) ** 2, (hi - lo + 1) ** 2, lo, hi]);
  }
  // 단추마다 워커에 받는 곳이 있다: 누르면 굴림이 생기거나 값이 바뀐다
  const acts = [...new Set([...HTML.matchAll(/name="act_([^"]+)"/g)].map(m => m[1]))], dead = [];
  for (const b of acts) {
    const k = (b.match(/^(c|m1|m2)(up|dn|lt|rt|ok|no)$/) || [])[1];
    s = await start({ dice: Array(40).fill(3) }); if (k) await click(s, `${k}dmg`);
    const w = (b.match(/^(c|m1|m2)wipe(ok|no)$/) || [])[1]; if (w) await click(s, `${w}wipe`);
    const n = s.rolls.length, before = JSON.stringify([...s.attrs]); await click(s, b);
    if (s.rolls.length === n && JSON.stringify([...s.attrs]) === before) dead.push(b);
  }
  eq(`every button works (${acts.length})`, dead, []);
  // 글자 표시 span · 숨은 칸의 이름은 워커가 쓰는 이름과 같다
  const names = new Set([...HTML.matchAll(/name="attr_([^"]+)"/g)].map(m => m[1]));
  const wrote = new Set(sims.flatMap(x => [...x.attrs.keys()])); eq('worker writes only sheet fields', [...wrote].filter(k => !names.has(k)), []);

  // ── 목표치 · 판정: 2D6 ≤ 목표치 성공, 1 · 1 펌블
  const ST = { body: '3', mind: '4', knack: '5', wisdom: '2' };
  s = await start({ dice: [3, 4, 4, 4, 1, 1] }, ST);
  eq('targets', g(s, 't_look', 't_cast'), ['7', '9']);
  r = await click(s, 'look'); eq('7 ≤ 7', r.computed, { total: 7, ok: 1 }); has('look sub', r.macro, '{{sub=【요령】+【지혜】 목표치 7}}'); has('computed first', r.macro, '&{template:floria} {{ok=[[0]]}} {{total=[[0]]}}');
  r = await click(s, 'look'); eq('8 > 7', r.computed, { total: 8, ok: 3 });
  r = await click(s, 'look'); eq('fumble', r.computed, { total: 2, ok: 2 });
  s.set('cast_stat', 'body'); await s.settle(); eq('leaf = mind + body', g(s, 't_cast'), ['7']); r = await click(s, 'cast'); has('leaf', r.macro, '【정신】+【육체】 목표치 7');
  s.set('cast_stat', 'wisdom'); await s.settle(); eq('flower = mind + wisdom', g(s, 't_cast'), ['6']);
  s = await start({ dice: [6, 6, 6, 6, 1, 1, 3, 3] }, { ...ST, act_a: 'knack', act_b: 'wisdom', act_mod: '5' });
  r = await click(s, 'deed'); eq('12 ≤ 7 + 5', r.computed, { total: 12, ok: 1 }); has('modifier', r.macro, '【요령】+【지혜】+5 목표치 12');
  s.set('act_mod', '-1'); await s.settle(); r = await click(s, 'deed'); eq('12 > 6', r.computed.ok, 3); has('minus', r.macro, '【요령】+【지혜】-1 목표치 6');
  s.set('act_mod', '9'); await s.settle(); r = await click(s, 'deed'); eq('1 · 1 fails at any target', r.computed.ok, 2);
  s = await start({ dice: [3, 3] }); r = await click(s, 'look'); eq('no abilities → no stamp', r.computed.ok, 0); not('no target', r.macro, '목표치');

  // ── 스킬 · 마법 줄
  s = await start({ dice: [2, 2, 5, 5] }, { ...ST, mg2_name: '예시', mg2_cost: '△3', mg2_camp: '전위', mg2_effect: '글 {{x}}\n둘째', sk1_name: '스킬', sk1_timing: '판정 직전' });
  r = await click(s, 'mgc2'); has('magic row', r.macro, '{{title=예시}} {{line=코스트 △3 / 진영 전위}} {{eff=글 ｛｛x｝｝%NEWLINE%둘째}} {{sub=【정신】+【요령】 목표치 9}}');
  r = await click(s, 'mgc1'); has('basic magic', r.macro, '{{title=기본 마법}} {{line=코스트 △1 또는 □1 / 진영 어디라도}}'); eq('10 > 9', r.computed.ok, 3);
  r = await click(s, 'sko1'); has('skill', r.macro, '{{title=스킬}} {{line=타이밍 판정 직전}}'); not('no dice', r.macro, 'd6');
  r = await click(s, 'mgo3'); has('empty row', r.macro, '{{title=마법}}');

  // ── 생명점: 누른 숫자부터 위를 지우고, 지운 숫자를 누르면 되살린다. 시트 종류를 바꾸면 최대치
  s = await start(); await click(s, 'hp8'); eq('strike 8 up', g(s, 'hp'), ['7']); await click(s, 'hp9'); eq('restore to 9', g(s, 'hp'), ['9']); await click(s, 'hp1'); eq('zero', g(s, 'hp'), ['0']);
  s.set('sheet_type', 'en'); await s.settle(); eq('damaged life is kept', g(s, 'hp', 'hp_max'), ['0', '20']);
  s = await start(); s.set('sheet_type', 'en'); await s.settle(); eq('enemy 20', g(s, 'hp', 'hp_max'), ['20', '20']); s.set('sheet_type', 'pc'); await s.settle(); eq('back to 10', g(s, 'hp', 'hp_max'), ['10', '10']);
  await click(s, 'm2hp3'); eq('second mob only', g(s, 'm1_hp', 'm2_hp', 'hp'), ['5', '2', '10']);
  eq('strike rules 0..19', seqCount(CSS), 20);

  // ── 대미지: 세로 먼저 · 가로 나중, 후보만 뜨고 칸은 그대로
  s = await start({ dice: [3, 4, 2, 3, 3, 3, 4, 4, 3, 4, 2, 3, 6, 5] }, { character_name: '예시', c_pts: '3', c_7x5: '1' });
  r = await click(s, 'cdmg'); eq('cells', ['y1', 'x1', 'y2', 'x2', 'y3', 'x3'].map(k => r.results[k].result), [7, 5, 6, 8, 7, 5]);
  eq('kinds', r.computed, { s1: '칠한 칸', s2: '빈칸', s3: '칠한 칸' }); has('title', r.macro, '{{title=예시 대미지 3점}}'); eq('2d6 per axis', r.results.y1.expression, '2d6');
  eq('markers', g(s, 'c_cand', 'c_wait', 'c_d1y', 'c_d1x', 'c_d1t', 'c_d2y', 'c_d2x', 'c_d2t', 'c_d3y', 'c_d3t'), ['7.5,6.8,7.5', '1', '7', '5', '①③', '6', '8', '②', '', '']);
  eq('nothing painted yet', painted(s, 'c'), ['7x5']);
  const n = s.rolls.length; await click(s, 'cdmg'); eq('no second roll while waiting', s.rolls.length, n);
  // 밀기: 모두 같은 방향. 겹친 후보 ① ③ 은 빈칸으로 옮기면 첫 칸은 직선 수, 둘째는 1D6
  await click(s, 'crt'); eq('pushed right', g(s, 'c_cand', 'c_d1x'), ['7.6,6.9,7.6', '6']);
  r = await click(s, 'cok'); has('first of an overlap counts lines', r.macro, '{{p1=세로 7, 가로 6}} {{n1x=직선 수만큼}}'); has('second of an overlap is 1D6', r.macro, '{{r3=[[1d6]]}}'); not('only one die', r.macro, '{{r1=');
  eq('sum', r.computed, { sum: 6 }); eq('painted', painted(s, 'c'), ['6x9', '7x5', '7x6']); eq('cleared', g(s, 'c_cand', 'c_wait', 'c_d1y', 'c_d1t'), ['', '0', '', '']); eq('life stays by hand', g(s, 'hp'), ['10']);
  // 캔버스 밖: 표시 없음 · 되밀면 다시 보임 · 밖에서 확정하면 색칠 없음
  s = await start({ dice: [1, 1, 6, 6] }); await click(s, 'cdmg'); eq('2 · 12', g(s, 'c_cand'), ['2.12']);
  await click(s, 'cup'); eq('outside is hidden', g(s, 'c_cand', 'c_d1y', 'c_wait'), ['1.12', '', '1']); await click(s, 'cdn'); eq('back inside', g(s, 'c_d1y', 'c_d1x'), ['2', '12']);
  await click(s, 'crt'); r = await click(s, 'cok'); has('outside', r.macro, '{{p1=캔버스 밖}} {{n1x=색칠 없음}}'); eq('no paint outside', painted(s, 'c'), []);
  s = await start({ dice: [1, 1, 6, 6] }); await click(s, 'cdmg'); await click(s, 'cno'); eq('cancel', [...g(s, 'c_cand', 'c_wait'), painted(s, 'c').length], ['', '0', 0]);
  const m = s.rolls.length; await click(s, 'cok'); eq('confirm without candidates', s.rolls.length, m);
  // 칠한 칸 모두 지우기: 한 번 더 눌러야 지워지고, 그 캔버스만 · 생명점은 그대로
  s = await start({ dice: [3, 4, 2, 3, 3, 3, 4, 4] }, { c_2x2: '1', c_12x12: '1', c_7x5: '1', m1_1x1: '1', hp: '4' });
  await click(s, 'cwipeok'); eq('wipe needs the first press', painted(s, 'c').length, 3);
  await click(s, 'cwipe'); eq('first press only asks', [painted(s, 'c').length, g(s, 'c_wait')], [3, ['2']]);
  await click(s, 'cwipeno'); await click(s, 'cwipeok'); eq('keep', [painted(s, 'c').length, g(s, 'c_wait')], [3, ['0']]);
  await click(s, 'cwipe'); await click(s, 'cwipeok'); eq('wiped', [painted(s, 'c'), painted(s, 'm1'), g(s, 'c_wait', 'hp')], [[], ['1x1'], ['0', '4']]); eq('no card', s.rolls.length, 0);
  s.set('c_7x5', '1'); await s.settle(); await click(s, 'cwipe'); await click(s, 'cdmg'); eq('rolling drops the question', g(s, 'c_wait', 'c_cand'), ['1', '7.5']);
  await click(s, 'cwipe'); await click(s, 'cwipeok'); eq('blocked while candidates wait', [painted(s, 'c'), g(s, 'c_wait', 'c_cand')], [['7x5'], ['1', '7.5']]);
  // 간이 캔버스: 축마다 1D6, 두 개체가 따로
  s = await start({ dice: [2, 5, 6, 1] }, { sheet_type: 'mob', m1_name: 'A', m2_name: 'B', m1_risk: '7' });
  r = await click(s, 'm1dmg'); eq('1d6 per axis', [r.results.y1.expression, g(s, 'm1_cand', 'm2_cand')], ['1d6', ['2.5', '']]); await click(s, 'm2dmg'); await click(s, 'm1ok'); eq('separate', [painted(s, 'm1'), painted(s, 'm2'), g(s, 'm2_cand')], [['2x5'], [], ['6.1']]);

  // ── 에너미 판정 · 회복 · 귓속말
  s = await start({ dice: [5, 5, 4, 4, 6] }, { sheet_type: 'en', risk: '10', m1_risk: '7', m1_name: 'A', foe1_name: '공격', roll_display_to: '/w gm ' });
  r = await click(s, 'foec1'); eq('10 ≤ 10', r.computed.ok, 1); has('risk', r.macro, '【위험도】 목표치 10'); eq('whisper', r.macro.startsWith('/w gm &{template:floria}'), true);
  r = await click(s, 'm1cast'); eq('8 > 7', r.computed.ok, 3); has('mob name', r.macro, '{{title=A 마법 행사 판정}}');
  r = await click(s, 'heal'); eq('heal', r.results.n1.result, 6); eq('life stays', g(s, 'hp'), ['20']);
  eq('no worker errors', sims.flatMap(x => x.log).map(e => String(e[1]).split('\n')[0]), []);
  console.log(`${pass} pass, ${fail} fail`); process.exit(fail ? 1 : 0);
})();
function seqCount(css) { return new Set([...css.matchAll(/\.hv\[value="(\d+)"\]/g)].map(m => m[1])).size; }
