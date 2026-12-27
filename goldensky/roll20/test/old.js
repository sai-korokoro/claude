// 옛 시트(1.0)로 적은 캐릭터가 새 시트에서 어떻게 보이는지: node goldensky/roll20/test/old.js
// 칸마다 '옛 화면에 보이던 것'과 '새 화면에 보이는 것'을 견준다. 시트를 여는 것만으로 저장된 값이 바뀌지 않는지도 본다
// 저장된 적 없는 칸은 Roll20 이 지금 시트의 기본값으로 보여 준다 → 옛 칸은 옛 기본값, 새 칸은 새 기본값으로 그린다
const fs = require('fs'), path = require('path'), { makeSim, parseSheet } = require('../../../bloodmoon/roll20/test/r20sim');
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'original-fields.json'), 'utf8'));
const read = f => fs.readFileSync(path.join(__dirname, '../sheet', f), 'utf8'), HTML = read('goldenskystories.html'), CSS = read('goldenskystories.css');
const { defaults, repDefaults } = parseSheet(HTML), ko = JSON.parse(fs.readFileSync(path.join(__dirname, 'ko.json'), 'utf8'));
let pass = 0, fail = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; if (!ok) console.log('FAIL', n, '\n   ', JSON.stringify(a), '\n   ', JSON.stringify(b)); };

// 숫자 칸은 숫자가 아닌 글을 비워서 보여 준다 (HTML 규칙)
const number = v => (/^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(v) ? v : '');
// 옛 화면. 라디오는 고른 것이 없으면 아무것도 안 켜짐 — 원제작자가 실제 방에서 찍은 미리보기 그림(원본 gss.png)의 'Kitty' 줄이 그렇다
const oldSees = (o, v) => { const x = v === undefined ? o.def : v; return { number: () => number(x), radio: () => (o.values.includes(x) ? +x : 0), checkbox: () => o.values.includes(x) }[o.types[0]]?.() ?? x; };
// 새 화면. 강도는 시트 CSS 에서 실제로 칠해지는 네모의 수
const LIT = CSS.split('\n').find(l => l.startsWith('.gs .sq .lv[value='));
const lit = v => LIT.split('{')[0].split(',').filter(s => s.includes(`[value="${v}"]`)).length;
const PLACE = { yourtownconnection2: k => (k === 'ko' ? ko.acceptance : 'Acceptance') };
const newSees = (o, name, sec, v, lang = 'en') => { const def = (sec ? repDefaults[sec] : defaults)[name], x = v === undefined ? def : v; if (def === undefined) return '칸 없음'; return { number: () => number(x), radio: () => lit(x), checkbox: () => x === o.values[0] }[o.types[0]]?.() ?? (x === '' && PLACE[name] ? PLACE[name](lang) : x); };

const FIELDS = Object.entries(OLD).map(([k, o]) => { const [sec, name] = k.includes(':') ? k.replace('repeating_', '').split(':') : ['', k]; return { k, o, sec, name }; });
let seed = 7; const rnd = n => (seed = (seed * 48271) % 2147483647) % n, pick = a => a[rnd(a.length)];
const TEXTS = ['단풍', 'Rabbit henge', '"따옴표" \'작은\' <b>&amp;', '{{a}} [[1d6]] @{x}', '아주 긴 글 '.repeat(30).trim(), ' ', '3'];
const value = o => ({ number: () => pick(['0', '1', '2', '7', '12', '20', '35', '-1', '2.5']), radio: () => pick(o.values), checkbox: () => pick(['10', '0']) }[o.types[0]] || (() => pick(TEXTS)))();
const check = async (label, attrs) => {
  const s = makeSim(HTML, { tr: ko }); Object.entries(attrs).forEach(([k, v]) => s.attrs.set(k, v)); s.open(); await s.settle();
  eq(`${label}: 저장된 값 그대로`, Object.fromEntries(Object.keys(attrs).map(k => [k, s.attrs.get(k)])), attrs);
  eq(`${label}: 새로 생긴 값은 합계뿐`, [...s.attrs.keys()].filter(k => !(k in attrs) && !/^sum_(you|partner)$/.test(k)), []);
  const rows = {}; Object.keys(attrs).forEach(k => { const m = k.match(/^repeating_([a-z]+)_([^_]+)_/); if (m) (rows[m[1]] ||= new Set()).add(m[2]); });
  const diff = [], see = (o, name, sec, key) => { const a = oldSees(o, attrs[key]), b = newSees(o, name, sec, attrs[key]); if (a !== b) diff.push([key, a, b]); };
  FIELDS.forEach(({ o, sec, name }) => (sec ? [...(rows[sec] || [])].forEach(id => see(o, name, sec, `repeating_${sec}_${id}_${name}`)) : see(o, name, '', name)));
  eq(`${label}: 화면`, diff, []); eq(`${label}: 워커 오류`, s.log, []);
  return s;
};
(async () => {
  // 1. 아무것도 안 적은 캐릭터 · 원본 미리보기 그림의 캐릭터(Kitty 줄은 상대 강도를 안 건드림)
  await check('빈 캐릭터', {});
  let s = await check('미리보기 그림의 캐릭터', { character_name: 'Bunny', trueform: 'Rabbit henge', age: '8', yourtownconnection1: 'Shy', wonder: '3', feelings: '2', memories: '2', 'repeating_connections_-a_connection1': 'Friendly', 'repeating_connections_-a_connection2': 'Standoffish', 'repeating_connections_-a_partner': 'Kitty' });
  eq('미리보기 그림의 합계', [s.get('sum_you'), s.get('sum_partner')], ['3', '2']);
  // 2. 칸 하나씩만 적은 캐릭터 · 아무렇게나 적은 캐릭터 200명
  for (const { k, o, sec, name } of FIELDS) for (const v of o.values.length ? o.values : ['0', '7', '']) if (!(name in PLACE && v === '')) await check(`${k}=${v}`, { [sec ? `repeating_${sec}_-r_${name}` : name]: v }).catch(e => eq(k, e.message, ''));
  for (let i = 0; i < 200; i++) {
    const a = {};
    FIELDS.forEach(({ o, sec, name }) => { if (!sec) { if (rnd(3)) a[name] = value(o); } else for (let r = 0; r < 3; r++) if (rnd(3)) a[`repeating_${sec}_-r${r}_${name}`] = value(o); });
    await check(`캐릭터 ${i}`, a);
  }
  // 3. 안 건드린 세 칸
  const w = OLD.wonder, t = OLD.yourtownconnection2, p = OLD['repeating_connections:repconxpartner'];
  eq('안 건드린 신비: 둘 다 빈칸', [oldSees(w), newSees(w, 'wonder', '')], ['', '']);
  eq('안 건드린 마을 인연 내용', [oldSees(t), newSees(t, 'yourtownconnection2', ''), newSees(t, 'yourtownconnection2', '', undefined, 'ko')], ['Acceptance', 'Acceptance', '수용']);
  eq('안 건드린 상대 강도: 둘 다 0', [oldSees(p), newSees(p, 'repconxpartner', 'connections')], [0, 0]);
  // 안 건드린 신비에서 단추를 누르면 0 부터 센다. Roll20 이 기본값 @{conxyou} 를 글로 주든 비워서 주든 같다
  for (const v of [undefined, '']) { s = makeSim(HTML, { tr: ko }); if (v !== undefined) s.attrs.set('wonder', v); s.click('wonderup'); await s.settle(); eq(`신비 ${v} + 1`, s.get('wonder'), '1'); s.click('pourwonder'); await s.settle(); eq(`신비 ${v} 막간`, s.get('wonder'), '3'); }
  // 안 건드린 상대 강도에서 네모를 누르면 그 수가 된다
  s = makeSim(HTML, {}); const r = s.addRow('connections', { partner: 'Kitty' }); await s.settle(); s.click('partner2', r); await s.settle(); eq('상대 강도 0 → 2', [s.get(`${r}_repconxpartner`), s.get('sum_partner')], ['2', '4']);
  // 4. 다르게 보이는 단 하나: 일부러 지워 둔 마을 인연 내용에는 기본 글이 다시 보인다 (저장된 값은 빈칸 그대로)
  eq('지워 둔 마을 인연 내용', [oldSees(t, ''), newSees(t, 'yourtownconnection2', '', '')], ['', 'Acceptance']);
  console.log(`옛 캐릭터 통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})();
