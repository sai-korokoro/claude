// 옛 시트와 칸 이름 · 자리 · 종류 · 기본값 견주기: node goldensky/roll20/test/fields.js [원본 goldenskystories.html]
// 원본을 주면 test/original-fields.json 을 새로 뽑고, 안 주면 저장해 둔 것과 견준다
const fs = require('fs'), path = require('path'), J = path.join(__dirname, 'original-fields.json');
function read(html) {
  const out = {}; let sec = '';
  for (const m of html.matchAll(/<fieldset class="(repeating_[a-z0-9]+)"|<\/fieldset>|<(input|textarea|select|img)\b([^>]*?)\/?>/g)) {
    if (!m[2]) { sec = m[1] || ''; continue; }
    const at = k => (m[3].match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`)) || [])[1], name = (at('name') || '').replace(/^attr_/, ''); if (!at('name')) continue;
    const key = (sec ? sec + ':' : '') + name, type = m[2] === 'input' ? at('type') : m[2], v = at('value') || '', on = /\schecked/.test(m[3]);
    const o = out[key] ||= { types: [], def: '', values: [] };
    if (!o.types.includes(type)) o.types.push(type);
    if (type === 'radio' || type === 'checkbox') { o.values.push(v); if (on) o.def = v; } else if (v) o.def = v;
  }
  return out;
}
if (process.argv[2]) fs.writeFileSync(J, JSON.stringify(read(fs.readFileSync(process.argv[2], 'utf8')), null, 1) + '\n');
const old = JSON.parse(fs.readFileSync(J, 'utf8')), html = fs.readFileSync(path.join(__dirname, '../sheet/goldenskystories.html'), 'utf8'), now = read(html), bad = [];
// 일부러 바꾼 기본값: 저장되는 글 대신 언어마다 바뀌는 흐린 글자 (PLAN.md)
const PLACEHOLDER = { yourtownconnection2: 'Acceptance' };
const same = { text: ['text', 'textarea'], textarea: ['textarea'], number: ['number'], checkbox: ['checkbox'], radio: ['hidden'] };
for (const [k, o] of Object.entries(old)) {
  const n = now[k]; if (!n) { bad.push(`${k}: 없음`); continue; }
  if (!n.types.some(t => same[o.types[0]].includes(t))) bad.push(`${k}: 종류 ${o.types} → ${n.types}`);
  if (k in PLACEHOLDER) { if (n.def || !new RegExp(`name="attr_${k}"[^>]*placeholder="${PLACEHOLDER[k]}" data-i18n-placeholder=`).test(html)) bad.push(`${k}: 자리 글자가 아님`); }
  else if (n.def !== o.def) bad.push(`${k}: 기본값 '${o.def}' → '${n.def}'`);
  if (o.types[0] === 'checkbox' && String(n.values) !== String(o.values)) bad.push(`${k}: 체크 값 ${o.values} → ${n.values}`);
}
// 강도 단추가 1~5 모두 있는지
for (const b of ['townyou', 'townpartner', 'you', 'partner']) for (let i = 1; i <= 5; i++) if (html.split(`name="act_${b}${i}"`).length !== 2) bad.push(`단추 ${b}${i}`);
const secs = o => [...new Set(Object.keys(o).filter(k => k.includes(':')).map(k => k.split(':')[0]))].sort().join();
if (secs(old) !== secs(now)) bad.push(`반복 목록 ${secs(old)} → ${secs(now)}`);
if (Object.keys(old).length !== 31 || secs(old).split(',').length !== 4) bad.push(`원본 칸 ${Object.keys(old).length} (31 이어야 함)`);
if (/<table|<img[^>]*src=|url\(/i.test(html)) bad.push('표 또는 그림');
if ((html.match(/ placeholder=/g) || []).length !== 1) bad.push('자리 글자는 수용 하나만');
bad.forEach(x => console.log('FAIL', x));
console.log(`원본 칸 ${Object.keys(old).length} · 반복 목록 ${secs(old).split(',').length} · 어긋남 ${bad.length} · 새 칸: ${Object.keys(now).filter(k => !old[k]).join(', ')}`);
process.exit(bad.length ? 1 : 0);
