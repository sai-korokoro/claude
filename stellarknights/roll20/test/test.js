// 은검의 스텔라나이츠 시트 워커 시험: node stellarknights/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/stellarknights.html'), 'utf8');
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 700)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 700)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [], N = [1, 2, 3, 4, 5, 6], SETS = N.map(n => `k${n}_set`);
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, b) => { const n = s.rolls.length; s.click(b); await s.settle(); return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'sheet_type', 'round', 'b_tint', 's_tint', ...SETS), ['1', 'st', '1', '0', '0', '0', '0', '0', '0', '0', '0']);
  eq('attack buttons on a new sheet', g(s, ...N.map(n => `k${n}_atk`)), ['1', '0', '0', '0', '0', '0']);
  eq('no placeholder / table / page tags', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML)], [false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('no rulebook sentence for skill 1', [/행한다|이동한다|1회씩/.test(HTML), /name="attr_k1_effect"[^>]*><\/textarea>/.test(HTML)], [false, true]);
  // 단추마다 title 과 워커의 clicked 가 있다
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons', [acts.length, acts.filter(a => !a[1]).length], [35, 0]);
  s = await start({}, { charge_dice: '1' });
  for (const [a] of acts) { const before = JSON.stringify([...s.attrs]) + s.rolls.length; await click(s, a); if (!/dn$/.test(a)) not(`act ${a} does something`, JSON.stringify([...s.attrs]) + s.rolls.length === before, 'true'); }
  // 매크로의 칸은 모두 템플릿에 있다
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1]));
  const used = new Set(s.rolls.flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...used].filter(k => !known.has(k)), []);

  // ── 꽃의 문장 색: 브링거와 시스가 따로
  s = await start();
  for (const [t, c] of [['검은', 1], ['붉은', 2], ['노란', 3], ['푸른', 4], ['하얀', 5], ['보라', 6], [' 보랏빛', 6], ['흰', 5], ['은', 0], ['', 0]]) { s.set('b_color', t); await s.settle(); eq(`color ${t}`, g(s, 'b_tint', 's_tint'), [String(c), '0']); }
  s.set('s_color', '붉은'); await s.settle(); eq('sheath color', g(s, 'b_tint', 's_tint'), ['0', '2']);

  // ── 희망/절망
  await click(s, 'bhope'); eq('hope', g(s, 'b_hd', 's_hd'), ['h', '']);
  await click(s, 'bdesp'); eq('despair', g(s, 'b_hd'), ['d']);
  await click(s, 'bdesp'); eq('again clears', g(s, 'b_hd'), ['']);

  // ── 세트 주사위 − + : 0 아래로는 안 내려간다
  await click(s, 'k3up'); await click(s, 'k3up'); eq('set +2', g(s, ...SETS), ['0', '0', '2', '0', '0', '0']);
  await click(s, 'k3dn'); await click(s, 'k3dn'); await click(s, 'k3dn'); eq('set floor 0', g(s, 'k3_set'), ['0']);

  // ── 공격 판정 단추는 종류에 「공격」이 있을 때만
  for (const [t, w] of [['공격', '1'], ['공격/책략', '1'], ['방어', '0'], ['', '0']]) { s.set('k4_type', t); await s.settle(); eq(`type ${t}`, g(s, 'k4_atk'), [w]); }

  // ── 차지 판정: (차지 주사위 수 + 현재 라운드 수)D6, 눈마다 그 번호의 스킬에
  s = await start({ dice: [2, 5, 2, 6, 1, 2] }, { character_name: '서이연', b_color: '푸른', charge_dice: '4', round: '2', k2_name: '별을 꿰는 창', k2_set: '1' });
  r = await click(s, 'charge');
  has('computed first', r.macro, '&{template:stella} {{c1=[[0]]}}'); has('dice', r.macro, '{{ds=[[6d6]]}}'); has('color', r.macro, '{{col=[[4]]}}'); has('names', r.macro, '{{s1=기사의 소양}} {{s2=별을 꿰는 창}}'); not('no empty name', r.macro, '{{s3=');
  eq('placed', g(s, ...SETS), ['1', '4', '0', '0', '1', '1']);
  eq('card counts', N.map(n => r.computed[`c${n}`]), [1, 3, 0, 0, 1, 1]);
  eq('card dice', [1, 2, 3, 4, 5, 6, 7].map(i => r.computed[`d${i}`]), [2, 5, 2, 6, 1, 2, 0]);
  eq('no overflow', [r.computed.mo, r.computed.mr], [0, 0]);
  s = await start({}, { charge_dice: '0', round: '0' }); eq('0 dice: no roll', await click(s, 'charge'), null);
  s = await start({ dice: Array(18).fill(6) }, { charge_dice: '17', round: '1' }); r = await click(s, 'charge');
  eq('18 dice', [r.computed.d16, r.computed.mo, r.computed.mr, s.get('k6_set')], [6, 2, '6, 6', '18']);
  eq('card draws 16 dice', [/computed::d16 1\b/.test(TPL), /computed::d17/.test(TPL)], [true, false]);

  // ── 스킬 사용: 카드 + 세트 주사위 −1
  s = await start({}, { character_name: '서이연', k2_name: '별을 꿰는 창', k2_type: '공격', k2_timing: '자기 차례', k2_effect: '첫 줄 {{x}} [[1d6]]\n둘째 줄', k2_set: '2' });
  r = await click(s, 'k2out');
  has('title', r.macro, '{{title=별을 꿰는 창}} {{who=서이연}}'); has('kv', r.macro, '{{k1=종류}} {{v1=공격}} {{k2=사용 타이밍}} {{v2=자기 차례}}');
  has('text is safe', r.macro, '{{eff=첫 줄 ｛｛x｝｝ [ [1d6] ]%NEWLINE%둘째 줄}}'); has('left', r.macro, '{{no=[[2]]}} {{left=[[1]]}} {{use=1}}');
  eq('one die used', g(s, 'k2_set'), ['1']);
  await click(s, 'k2out'); r = await click(s, 'k2out'); not('no die: no row', r.macro, '{{use='); eq('stays 0', g(s, 'k2_set'), ['0']);
  r = await click(s, 'k1out'); has('skill 1', r.macro, '{{title=기사의 소양}}'); has('skill 1 kv', r.macro, '{{v1=공격/이동}} {{k2=사용 타이밍}} {{v2=자기 차례}}'); not('no effect', r.macro, '{{eff=');
  r = await click(s, 'k5out'); has('empty skill', r.macro, '{{title=No.5}}'); not('empty kv', r.macro, '{{k1=');

  // ── 공격 판정: 방어력 이상이 성공
  s = await start({ dice: [3, 2, 6, 1] }, { k2_type: '공격', k2_effect: '[공격 판정: 주사위 4개]' });
  r = await click(s, 'k2atk');
  has('dice from the effect', r.macro, '?{주사위 수|4}d6'); has('defence', r.macro, '{{df=[[?{상대의 방어력|3}]]}}');
  eq('hits', [r.computed.hit, r.computed.nd, r.computed.d1, r.computed.d2, r.computed.d3, r.computed.d4, r.computed.d5], [2, 4, 3, 12, 6, 11, 0]);
  r = await click(s, 'k1atk'); has('skill 1: 2 dice', r.macro, '?{주사위 수|2}d6');
  s.set('k3_effect', '【공격 판정：주사위3개】'); r = await click(s, 'k3atk'); has('loose spelling', r.macro, '?{주사위 수|3}d6');
  r = await click(s, 'k5atk'); has('default 1', r.macro, '?{주사위 수|1}d6');

  // ── 자기소개 카드
  s = await start({}, { character_name: '서이연', s_name: '윤하루', b_color: '푸른색', b_flower: '코스모스', b_nature1: '다정함', b_nature2: '고집쟁이', b_hd: 'h', b_hope: '새벽', b_line: '첫 줄\n둘째 줄', s_color: '보라', s_flower: '아네모네', s_nature2: '겁이 많음', s_hope: '약속' });
  r = await click(s, 'sayb');
  has('bringer', r.macro, '{{title=서이연}} {{who=브링거}}'); has('hope word', r.macro, '{{p1=희망}} {{q1=새벽}}'); has('nature', r.macro, '{{q2=다정함 그리고 고집쟁이}}'); has('emblem', r.macro, '{{p3=꽃의 문장}} {{q3=푸른색의 코스모스}}'); has('line', r.macro, '{{say=첫 줄%NEWLINE%둘째 줄}}');
  r = await click(s, 'says');
  has('sheath', r.macro, '{{col=[[6]]}} {{title=윤하루}} {{who=시스}}'); has('hope not chosen', r.macro, '{{p1=희망/절망}} {{q1=약속}}'); has('one nature', r.macro, '{{q2=겁이 많음}}'); has('emblem', r.macro, '{{q3=보라색의 아네모네}}');
  not('no keyword', r.macro, '변신'); has('eight rows in the template', TPL, '{{#q8}}');

  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
