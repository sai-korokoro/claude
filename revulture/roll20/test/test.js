// 광쇄의 리벌처 시트 워커 시험: node revulture/roll20/test/test.js  (블러드문의 Roll20 흉내 r20sim.js 를 같이 쓴다)
const fs = require('fs'), path = require('path');
const { makeSim } = require('../../../bloodmoon/roll20/test/r20sim');
const HTML = fs.readFileSync(process.argv[2] || path.join(__dirname, '../sheet/revulture.html'), 'utf8');
const TPL = HTML.slice(HTML.indexOf('<rolltemplate'), HTML.indexOf('</rolltemplate>')), BODY = HTML.slice(0, HTML.indexOf('<rolltemplate'));
let pass = 0, fail = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '\n   got ', JSON.stringify(got), '\n   want', JSON.stringify(want)); };
const has = (name, s, sub) => { const ok = String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— missing', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const not = (name, s, sub) => { const ok = !String(s).includes(sub); ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, '— unexpected', JSON.stringify(sub), 'in', String(s).slice(0, 900)); };
const g = (s, ...ks) => ks.map(k => String(s.get(k)));
const pool = s => Array.from({ length: 24 }, (_, i) => +s.get(`d${i + 1}`)).join(',').replace(/(,0)+$/, '').replace(/^0$/, '');
const sims = [];
const start = async (opt, attrs = {}) => { const s = makeSim(HTML, opt); sims.push(s); s.open(); await s.settle(); Object.entries(attrs).forEach(([k, v]) => s.set(k, v)); await s.settle(); return s; };
const click = async (s, ...bs) => { const n = s.rolls.length; for (const b of bs) { s.click(b); await s.settle(); } return s.rolls.length > n ? s.rolls[s.rolls.length - 1] : null; };
(async () => {
  // ── 새 시트 · 금지 사항
  let s = await start(), r;
  eq('new', g(s, 'sheet_version', 'sheet_type', 'purge', 'en_n', 'en_cap', 'en_sel', 'en_over', 'e_left', 'e_used', 'e_burn', 'e1_st', 'ma_atk'), ['1', 'ch', '0', '0', '0', '0', '0', '3', '0', '0', '0', '0']);
  eq('no placeholder / table / page tags / label', [/placeholder=/.test(HTML), /<table/i.test(HTML), /<(html|head|body)[\s>]/i.test(HTML), /<label/.test(HTML)], [false, false, false, false]);
  eq('one script element', (HTML.match(/<script/g) || []).length, 1);
  eq('no underscore in act names', (HTML.match(/name="act_[^"]*_/g) || []).length, 0);
  eq('nothing is prefilled', [...BODY.matchAll(/<textarea[^>]*>([^<]+)<\/textarea>/g)].length, 0);
  // 단추마다 title 이 있고 무언가를 한다
  const acts = [...BODY.matchAll(/<button type="action"[^>]*name="act_([a-z0-9]+)"([^>]*)>/g)].map(m => [m[1], /title="[^"]+"/.test(m[2])]);
  eq('buttons', [acts.length, new Set(acts.map(a => a[0])).size, acts.filter(a => !a[1]).length], [125, 125, 0]);
  s = await start({}, { energy: '3', shield: '5', shield_max: '6', s_shield: '4', s_shield_max: '5', durability: '3', s_durability: '2' });
  await click(s, 'gain');
  for (const [a] of acts) {
    if (/^(spend|dec|inc)$/.test(a)) { await click(s, 'gone'); const n = +s.get('en_n'); if (!pool(s).split(',').some(x => +x > 10)) await click(s, `p${n}`); }
    const i = +(/^p(\d+)$/.exec(a) || [])[1]; if (i > +s.get('en_n')) continue;
    if (/^e\d/.test(a)) { s.set('purge', '0'); s.set(`${a.slice(0, 2)}_st`, '0'); await s.settle(); }
    const before = JSON.stringify([...s.attrs]) + s.rolls.length; await click(s, a);
    if (a !== 'dec') not(`act ${a} does something`, JSON.stringify([...s.attrs]) + s.rolls.length === before, 'true');
  }
  const known = new Set([...TPL.matchAll(/\{\{[#^/]?\^?(?:roll\w+\(\) )?(?:computed::)?([a-z]+\d*)/gi)].map(m => m[1]));
  const usedK = new Set(s.rolls.flatMap(x => [...x.macro.matchAll(/\{\{([a-z]+\d*)=/g)].map(m => m[1])));
  eq('macro fields are in the template', [...usedK].filter(k => !known.has(k)), []);
  eq('computed fields are in the template', [...new Set(s.rolls.flatMap(x => Object.keys(x.computed || {})))].filter(k => !new RegExp(`computed::${k}\\b`).test(TPL)), []);
  eq('every roll is finished', s.rolls.filter(x => !x.computed).length, 0);

  // ── 지어드 에너지: 굴려 모으기 · 상한은 2배 · 넘치면 알리기만
  s = await start({ dice: [6, 2, 5, 1, 4, 3, 2, 5, 5, 5, 5, 5, 5, 5, 5, 1] }, { energy: '7', frame: '백야', character_name: '강이안' });
  eq('cap', g(s, 'en_cap'), ['14']);
  r = await click(s, 'gain');
  has('computed first', r.macro, '&{template:revulture} {{d1=[[0]]}}'); has('dice', r.macro, '{{ds=[[7d6]]}}'); has('who', r.macro, '{{title=지어드 에너지 획득}} {{who=백야}} {{pool=1}}');
  eq('pool', [pool(s), ...g(s, 'en_n', 'en_over')], ['6,2,5,1,4,3,2', '7', '0']);
  eq('card', [r.computed.d1, r.computed.d7, r.computed.d8, r.computed.pl], [6, 2, 0, 7]);
  await click(s, 'gain'); eq('at the cap', g(s, 'en_n', 'en_over'), ['14', '0']);
  await click(s, 'gone'); eq('over the cap is kept and flagged', g(s, 'en_n', 'en_over'), ['15', '1']);
  s.set('energy', '8'); await s.settle(); eq('cap follows energy', g(s, 'en_cap', 'en_over'), ['16', '0']);
  s.set('energy', ''); await s.settle(); eq('no energy: no roll', [await click(s, 'gain'), ...g(s, 'en_cap')], [null, '0']);

  // ── 고르기 · 눈 바꾸기 · 소비
  s = await start({ dice: [6, 2, 5, 1] }, { energy: '4' }); await click(s, 'gain');
  await click(s, 'p1', 'p3'); eq('picked', [pool(s), ...g(s, 'en_sel')], ['16,2,15,1', '2']);
  await click(s, 'inc'); eq('+1, max 6', pool(s), '16,2,16,1'); await click(s, 'dec'); eq('-1', pool(s), '15,2,15,1');
  await click(s, 'p1'); eq('unpick', [pool(s), ...g(s, 'en_sel')], ['5,2,15,1', '1']);
  for (let i = 0; i < 7; i++) await click(s, 'dec'); eq('min 1', pool(s), '5,2,11,1');
  r = await click(s, 'spend'); has('spent', r.macro, '{{u1=[[1]]}} {{pool=1}}'); eq('left', [pool(s), r.computed.pl, ...g(s, 'en_n', 'en_sel')], ['5,2,1', 3, '3', '0']);
  eq('nothing picked: no card', await click(s, 'spend'), null);
  await click(s, 'p9'); eq('empty slot', pool(s), '5,2,1');

  // ── 무브
  s = await start({ dice: [3] }, { energy: '1', nmove: '2', nmove_cost: '1', bmove: '6', bmove_cost: '2', character_name: '강이안' });
  r = await click(s, 'mvb'); has('boost', r.macro, '{{title=부스트 무브}} {{who=강이안}} {{k1=거리}} {{v1=6셀까지}} {{k2=소비 에너지}} {{v2=2개}}');
  await click(s, 'gain', 'p1'); r = await click(s, 'mvn'); has('move spends the picked die', r.macro, '{{v1=2셀까지}} {{u1=[[3]]}}'); not('cost is the die', r.macro, '{{k2='); eq('spent', pool(s), '');

  // ── 실드
  s = await start({}, { shield: '6', shield_max: '6', durability: '1' });
  await click(s, 'sh6'); eq('break one', g(s, 'shield'), ['5']); await click(s, 'sh3'); eq('break from 3', g(s, 'shield'), ['2']); await click(s, 'sh6'); eq('restore', g(s, 'shield'), ['6']);
  await click(s, 'dudn', 'dudn'); eq('durability floor', g(s, 'durability'), ['0']); await click(s, 'duup'); eq('durability +', g(s, 'durability'), ['1']);
  await click(s, 'ss4', 'sdup'); eq('sorabami is separate', g(s, 's_shield', 's_durability', 'shield'), ['4', '1', '6']);

  // ── 어택판정: 목표치 이하 히트, 1 은 2히트. 고른 에너지를 소비
  const W = { w1_name: '서리', w1_range: '2~5', w1_cost: '2', w1_target: '소비 에너지 중 [높은 쪽의 눈]', w1_effect: '타겟 1체에 [어택판정 : 6 다이스]를 행합니다.\n3히트', w2_target: '소비에너지 중 낮은 쪽의 눈', w2_effect: '[어택판정: 직전에 이동한 셀 수 + 2다이스]', character_name: '강이안', energy: '3' };
  s = await start({ dice: [4, 3, 6, /**/ 1, 3, 6, 4, 2, 5] }, W);
  await click(s, 'gain', 'p1', 'p2'); r = await click(s, 'w1atk');
  has('dice from the effect', r.macro, '{{ds=[[?{다이스|6}d6]]}}'); has('target from the picked dice', r.macro, '{{tg=[[?{목표치|4}]]}}'); has('head', r.macro, '{{title=서리}} {{who=강이안}} {{k1=사정거리}} {{v1=2~5셀}}');
  has('spent', r.macro, '{{atk=1}} {{u1=[[4]]}} {{u2=[[3]]}}'); has('effect', r.macro, '{{eff=타겟 1체에 [어택판정 : 6 다이스]를 행합니다.%NEWLINE%3히트}}');
  eq('hits', [r.computed.hit, r.computed.cr], [5, 1]); eq('misses are +10', [1, 2, 3, 4, 5, 6, 7].map(i => r.computed[`d${i}`]), [1, 3, 16, 4, 2, 15, 0]); eq('pool after', [pool(s), ...g(s, 'en_n')], ['6', '1']);
  s = await start({ dice: [4, 2, 6] }, W); await click(s, 'gain', 'p1', 'p2'); r = await click(s, 'w2atk'); has('lower die', r.macro, '?{목표치|2}'); has('loose dice', r.macro, '?{다이스|2}d6'); has('no name', r.macro, '{{title=웨폰}}'); eq('spent 2', pool(s), '6');
  for (const [t, w] of [['3', '3'], ['소비 에너지의 눈', '5'], ['소비 에너지가 1개인 경우는 2, 2개인 경우는 4', '3'], ['눈의 합계가 9이상이면 4, 8이하라면 2', '3'], ['', '3']]) { s = await start({ dice: [5] }, { energy: '1', w1_target: t }); await click(s, 'gain', 'p1'); r = await click(s, 'w1atk'); has(`target "${t}"`, r.macro, `?{목표치|${w}}`); }
  s = await start({ dice: Array(22).fill(1) }, { w1_effect: '어택판정: 22다이스' }); r = await click(s, 'w1atk'); eq('22 dice', [r.computed.d20, r.computed.mo, r.computed.mr, r.computed.hit], [1, 2, '1, 1', 44]);
  eq('card draws 20 dice, 8 spent', [/computed::d20 1\b/.test(TPL), /computed::d21\b/.test(TPL), /\{\{#u8\}\}/.test(TPL), /\{\{#u9\}\}/.test(TPL)], [true, false, true, false]);
  s = await start({ dice: Array(10).fill(2) }, { energy: '5' }); await click(s, 'gain', 'gain', ...Array.from({ length: 10 }, (_, i) => `p${i + 1}`)); r = await click(s, 'spend'); has('10 spent', r.macro, '{{u8=[[2]]}} {{um=2, 2}}');

  // ── 감정회로: 사용 → 번아웃 → 더는 못 씀
  s = await start({ dice: [5, 6] }, { energy: '3', e2: '첫 비행', character_name: '강이안' });
  r = await click(s, 'e2en'); has('circuit', r.macro, '{{title=감정회로}} {{who=강이안}} {{mem=첫 비행}} {{do=지어드 에너지 획득}} {{pool=1}}'); eq('used', [pool(s), ...g(s, 'e2_st', 'e_left', 'e_used', 'e_burn')], ['5', '1', '2', '1', '0']);
  r = await click(s, 'e2sp'); has('burnout', r.macro, '{{title=번아웃}}'); has('sphere', r.macro, '{{do=지어드 스피어 집중 전개}}'); not('no dice', r.macro, '{{ds='); eq('burnt', g(s, 'e2_st', 'e_left', 'e_used', 'e_burn'), ['2', '2', '0', '1']);
  eq('burnt out: nothing', [await click(s, 'e2en'), await click(s, 'e2sp')], [null, null]);
  await click(s, 'e2cyc'); eq('mark cycles', g(s, 'e2_st', 'e_left'), ['0', '3']); await click(s, 'e2cyc', 'e1cyc'); eq('marks', g(s, 'e1_st', 'e2_st', 'e_used'), ['1', '1', '2']);

  // ── 퍼지
  s = await start({ dice: [1, 2, 3, 4] }, { energy: '4', shield: '0', shield_max: '5', durability: '0', durability_max: '7' });
  r = await click(s, 'purge'); has('purge card', r.macro, '{{title=퍼지}}'); eq('restored', [pool(s), ...g(s, 'purge', 'shield', 'durability')], ['1,2,3,4', '1', '5', '7']);
  eq('no circuit after purge', await click(s, 'e1en'), null);
  eq('again only clears the mark', [await click(s, 'purge'), pool(s), ...g(s, 'purge', 'shield')], [null, '1,2,3,4', '0', '5']);

  // ── 독트린: 내용만 보내고, 어택판정이 있을 때만 단추
  s = await start({ dice: [4, 5, 1] }, { s_type: '등대형', ma_if: '플라이트 레벨 1~4', ma_do: '[WARNING!!]\n[목표치: 4]의 [어택판정: 14다이스]', rb_do: '2셀 하강' });
  eq('attack flags', g(s, 'ma_atk', 'rb_atk'), ['1', '0']);
  r = await click(s, 'maout'); has('doctrine', r.macro, '{{title=메인 독트린 A}} {{who=등대형 소라바미}} {{eff=[WARNING!!]%NEWLINE%[목표치: 4]의'); not('condition stays hidden', r.macro, '플라이트');
  r = await click(s, 'maatk'); has('doctrine roll', r.macro, '{{ds=[[?{다이스|14}d6]]}}'); has('doctrine target', r.macro, '{{tg=[[?{목표치|4}]]}}'); not('condition stays hidden', r.macro, '플라이트');
  r = await click(s, 'rbout'); has('reaction', r.macro, '{{title=리액션 독트린 B}}'); r = await click(s, 'gout'); has('genocide', r.macro, '{{title=제노사이드 독트린 A}}');
  // 2권에서 늘린 칸: 리액션 · 메인 E, 제노사이드 B · C, 트리거 A ~ C. 공개 조건도 채팅에 안 나간다
  s = await start({ dice: [4, 5, 1] }, { gb_open: '실드 4매 파괴', gb_if: '비밀', gb_do: '[목표치: 3]의 [어택판정: 9다이스]', tc_do: '[어택판정]의 데미지를 경감', re_do: '상승', me_do: '하강' });
  eq('attack flags (new slots)', g(s, 'gb_atk', 'tc_atk'), ['1', '0']);
  r = await click(s, 'gbout'); has('genocide B', r.macro, '{{title=제노사이드 독트린 B}}'); not('open stays hidden', r.macro, '실드 4매'); not('condition stays hidden', r.macro, '비밀');
  r = await click(s, 'tcout'); has('trigger C', r.macro, '{{title=트리거 독트린 C}}'); r = await click(s, 'reout'); has('reaction E', r.macro, '{{title=리액션 독트린 E}}'); r = await click(s, 'meout'); has('main E', r.macro, '{{title=메인 독트린 E}}');
  s = await start({ dice: [1] }, { ma_do: '[어택판정: 7다이스]', g_do: '[목표치: 2]의 [어택판정: 5다이스]' });
  s.set('ma_do', ''); await s.settle(); eq('flag clears', g(s, 'ma_atk'), ['0']);

  // ── 말풍선 · 글 안전
  s = await start({}, { character_name: '강이안', a1_name: '균형 {{x}}', a1_timing: '언제나', a1_effect: '[[1d6]]\n둘째 줄', x1_name: '유탄포', x1_cost: '3', x1_target: '4', z2_name: '눈', z2_story: '비밀 이야기' });
  r = await click(s, 'a1out'); has('ability', r.macro, '{{title=균형 ｛｛x｝｝}} {{who=강이안}} {{k1=타이밍}} {{v1=언제나}} {{eff=[ [1d6] ]%NEWLINE%둘째 줄}}');
  r = await click(s, 'x1out'); has('weapon', r.macro, '{{k1=소비 에너지}} {{v1=3개}} {{k2=목표치}} {{v2=4}}'); r = await click(s, 'y3out'); has('empty', r.macro, '{{title=어빌리티}}');
  r = await click(s, 'z2out'); has('achievement', r.macro, '{{title=눈}}'); not('the story stays on the sheet', r.macro, '비밀');

  eq('worker log', sims.flatMap(x => x.log), []);
  console.log(`${pass} 통과 · ${fail} 실패`); process.exit(fail ? 1 : 0);
})();
