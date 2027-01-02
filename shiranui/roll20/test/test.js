// 시라누이 시트 워커 시험: node shiranui/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(path.join(__dirname, '../sheet/shiranui.html'), 'utf8'), CSS = fs.readFileSync(path.join(__dirname, '../sheet/shiranui.css'), 'utf8');
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const sims = [];
const start = async (attrs = {}, dice = [], queries = {}) => { const s = makeSim(HTML, { dice, queries }); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, ...bs) => { for (const b of bs) { s.click(b); await s.settle(); } return s.rolls[s.rolls.length - 1]; };
const pick = (r, ...ks) => ks.map(k => r.computed[k]);
(async () => {
  // ── 금지 사항 · 단추와 워커의 짝
  eq('html', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<label/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML), (HTML.match(/<script/g) || []).length], [false, false, false, false, 1]);
  const acts = [...HTML.matchAll(/name="act_([^"]+)"/g)].map(m => m[1]), heard = new Set();
  { const s = makeSim(HTML, {}); sims.push(s); for (const a of new Set(acts)) { const n = s.rolls.length, b = JSON.stringify([...s.attrs]); s.click(a); await s.settle(); if (s.rolls.length > n || JSON.stringify([...s.attrs]) !== b) heard.add(a); } }
  eq('every button does something', [...new Set(acts)].filter(a => !heard.has(a) && !/^tab1$|^wp\db\d|w\d$|a\d$/.test(a)), []);
  for (const f of new Set([...CSS.matchAll(/images\/([\w-]+\.png)/g)].map(m => m[1]))) eq('image ' + f, fs.existsSync(path.join(__dirname, '../sheet/images', f)), true);

  // ── 단계 · 고르기 · 가호
  let s = await start(), r;
  eq('new', g(s, 'sheet_type', 'tab', 'art1_now', 'order_mod'), ['pc', '1', '', '']);
  await click(s, 'arw3'); eq('level 3', g(s, 'ar_wound'), ['3']); await click(s, 'arw3'); eq('again → 2', g(s, 'ar_wound'), ['2']); await click(s, 'arw5'); eq('5', g(s, 'ar_wound'), ['5']);
  await click(s, 'wp2b1', 'hda4'); eq('breaks', g(s, 'wp2_brk', 'hd_brk'), ['1', '4']); await click(s, 'wp2b1'); eq('clear', g(s, 'wp2_brk'), ['0']);
  await click(s, 'god2', 'hair3'); eq('pick', g(s, 'god', 'god_pick', 'hair_hwa', 'hair_pick'), ['아마테라스', '2', '풍', '3']);
  await click(s, 'god2'); eq('unpick', g(s, 'god', 'god_pick'), ['', '']);
  s.set('eye_hwa', '월'); await s.settle(); eq('set from outside', g(s, 'eye_pick'), ['4']);
  await click(s, 'bless7'); eq('bless', g(s, 'bless7'), ['/']); await click(s, 'bless7'); eq('bless used', g(s, 'bless7'), ['×']); await click(s, 'bless7'); eq('bless empty', g(s, 'bless7'), ['']);
  await click(s, 'tab2'); eq('tab', g(s, 'tab'), ['2']);

  // ── 통타 수정 · 갑주 수정 합계
  s = await start({ art1_power: '60', bd_wound: '1', ar_wound: '2', lr2_wound: '5', hd_eq: '1', hd_mod: '-10', bd_eq: '1', bd_mod: '−10', ar_mod: '-10' });
  eq('power now −30, spider leg ignored', g(s, 'art1_now', 'order_mod'), ['30', '-20']);
  s.set('down', '1'); await s.settle(); eq('down −30', g(s, 'art1_now'), ['0']);
  s.set('down', '0'); s.set('hd_wound', '5'); await s.settle(); eq('head cut is no number', g(s, 'art1_now'), ['30']);

  // ── [∞D66] 룰북 보기 셋: 3·5 = 35, 3·3 → 5·6 = 86, 2·2 → 6·6 → 1·4 = 94
  s = await start({ dragon: '50' }, [5, 3]); r = await click(s, 'pdragon'); eq('35', pick(r, 'n', 'v1', 'tot', 'bad', 'calc', 'burn'), [1, 35, 85, 0, '50 + 35', 0]); eq('no fire → no query', /태우는/.test(r.macro), false);
  s = await start({ dragon: '50' }, [3, 3, 6, 5]); r = await click(s, 'pdragon'); eq('86', pick(r, 'n', 'v1', 'v2', 'tot'), [2, 30, 56, 136]);
  s = await start({ dragon: '50' }, [2, 2, 6, 6, 4, 1]); r = await click(s, 'pdragon'); eq('94', pick(r, 'n', 'tot'), [3, 144]);
  s = await start({ dragon: '50' }, [1, 1]); r = await click(s, 'pdragon'); eq('fumble', pick(r, 'n', 'tot', 'bad'), [1, 0, 1]);
  s = await start({ dragon: '50' }, [4, 4, 1, 1]); r = await click(s, 'pdragon'); eq('1·1 in the chain adds 0', pick(r, 'n', 'tot', 'bad'), [2, 90, 0]);
  s = await start({ dragon: '50' }, Array(40).fill(6)); r = await click(s, 'pdragon'); eq('chain cap', pick(r, 'n', 'tot'), [8, 530]);

  // ── 도깨비불: 태운 만큼 주사위가 늘고 현재값이 준다. 십의 자리는 마음대로
  s = await start({ fire: '4', wit: '30' }, [1, 2, 6, 5], { '태우는 도깨비불': '4d6' }); r = await click(s, 'pwit'); eq('burn 2: 65', pick(r, 'f1', 'g1', 'tot', 'burn', 'all'), [6, 5, 95, 2, '1 · 2 · 6 · 5']); eq('fire spent', g(s, 'fire'), ['2']);
  eq('query list', /\?\{태우는 도깨비불\|0,2d6\|1,3d6\|2,4d6\|3,5d6\|4,6d6\}/.test(r.macro), true);
  s = await start({ fire: '3' }, [1, 1, 5, 5, 6, 1, 2], { '태우는 도깨비불': '5d6' }); r = await click(s, 'pwit'); eq('5·5 and again', pick(r, 'n', 'f1', 'v1', 'v2', 'tot'), [2, 5, 50, 12, 62]);
  s = await start({ fire: '1' }, [3, 3, 6], { '태우는 도깨비불': '3d6' }); r = await click(s, 'pwit'); eq('63.5 beats 63', pick(r, 'f1', 'g1'), [3, 3]);
  s = await start({ fire: '1' }, [1, 1, 1], { '태우는 도깨비불': '3d6' }); r = await click(s, 'pwit'); eq('all ones', pick(r, 'bad', 'tot'), [1, 0]);

  // ── 공격 · 영력 · 통타표 · 적역
  s = await start({ art1_name: '검', art1_power: '60', art1_ratk: '30', bd_wound: '1', spirit: '20', wit: '30', wp1_name: '단총', wp1_hit: '총', fire: '0' }, [3, 5, 3, 5, 3, 5, 3, 5, 3, 5], { '적의 방어력': '20', '통타 수정치': '10' });
  r = await click(s, 'art1pa'); eq('pa: 50 + 35 − 20', pick(r, 'tot', 'calc'), [65, '50 + 35 − 20']); eq('title', /\{\{title=검 공격\}\} \{\{sub=파의 자세\}\}/.test(r.macro), true);
  s.dice.splice(0, 99, 3, 5); r = await click(s, 'art1ri'); eq('ri', pick(r, 'tot'), [45]);
  s.dice.splice(0, 99, 3, 5); r = await click(s, 'spirit'); eq('spirit', pick(r, 'tot'), [55]);
  s.dice.splice(0, 99, 3, 5); r = await click(s, 'wp1hit'); eq('hit table', pick(r, 'tot', 'calc'), [45, '35 + 10']); eq('hit sub', /\{\{sub=단총 · 총격\}\}/.test(r.macro), true);
  eq('penalty offered', /\?\{수정\|-10\}/.test((await click(s, 'wp1pick')).macro), true);
  s = await start({ sheet_type: 'foe', foe_arm: '이빨', foe_pa_atk: '160', fire: '5', roll_display_to: '/w gm ', character_name: '이누가미' }, [3, 5]);
  r = await click(s, 'foepa'); eq('foe', [r.computed.tot, r.macro.startsWith('/w gm &{template:shiranui}'), /태우는/.test(r.macro), /\{\{name=이누가미\}\}/.test(r.macro)], [195, true, false, true]);

  const logs = sims.flatMap(x => x.log); eq('no warnings', logs, []);
  console.log(`통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
