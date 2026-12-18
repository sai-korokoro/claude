// 정적 점검 (회귀 묶음 밖): node tests/staticaudit.js
// 이름 없는 아이콘 단추 · 움직임 줄이기 · 안 쓰는 함수 · localStorage 직접 읽기 · Chrome 이 이미 해 주는 일을 손으로 하는 곳
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const lines = src.split('\n');
const lineOf = i => src.slice(0, i).split('\n').length;
const out = (t, arr, n = 12) => { console.log(`\n== ${t}: ${arr.length}`); arr.slice(0, n).forEach(x => console.log('  ' + x)); };

// 1. 아이콘만 있는 <button …>…</button> 글 중 aria-label · title 이 없는 것 (글자가 2자 이상이면 이름이 있는 것으로 본다)
const noName = [];
for (const m of src.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
  const attrs = m[1], inner = m[2].replace(/<[^>]+>/g, '').replace(/\$\{[^}]*\}/g, 'X').trim();
  if (/aria-label|title=/.test(attrs)) continue;
  if (/\$\{/.test(m[2].replace(/<[^>]+>/g, ''))) continue;      // 글자가 변수로 들어감 (\${이름})
  // 빈 단추인데 바로 뒤(40줄)에서 그 이름으로 찾아 글자 · 이름을 넣는 것
  const cls = (attrs.match(/class=\\?"([^"\\]+)/) || [])[1]?.split(/\s+/).filter(c => !c.startsWith('aio-')) || [];
  const after = src.slice(m.index, m.index + 4000).split('\n').slice(0, 40).join('\n');
  if (!inner && cls.some(c => after.includes('.' + c)) && /\.textContent\s*=|aria-label|\.title\s*=/.test(after.slice(m[0].length))) continue;
  if (inner.length >= 2 && !/^[\s✕×▲▼◀▶▸▾…+\-−⋯⠿↺↻⛶❐☰⚙📷🔍]+$/u.test(inner)) continue;
  noName.push(`L${lineOf(m.index)} ${m[0].slice(0, 90).replace(/\s+/g, ' ')}`);
}
out('이름(aria-label · title) 없는 아이콘 단추 (HTML 글)', noName, 40);

// 2. transition · animation 이 있는 규칙 줄 vs 움직임 줄이기 블록
const anim = [];
lines.forEach((l, i) => { if (/(?:^|[;{\s])(?:transition|animation)\s*:/.test(l) && !/none/.test(l.split(/transition|animation/)[1] || '')) anim.push(`L${i + 1} ${l.trim().slice(0, 100)}`); });
out('transition · animation 쓰는 줄', anim, 40);

// 3. 맨 바깥 · 모듈 안의 "const 이름 = (…) =>" 함수 중 이름이 한 번만 나오는 것 (정의만 있고 안 씀)
const defs = [...src.matchAll(/\bconst\s+([A-Za-z_$][\w$]{2,})\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>/g)];
const count = new Map();
for (const m of src.matchAll(/[A-Za-z_$][\w$]*/g)) count.set(m[0], (count.get(m[0]) || 0) + 1);
const unused = [...new Set(defs.filter(m => count.get(m[1]) === 1 && !/=\s*\(\s*\(/.test(m[0])).map(m => `L${lineOf(m.index)} ${m[1]}`))];
out('정의만 있고 이름이 다시 안 나오는 함수', unused, 40);

// 4. localStorage.getItem 직접 읽기 (aioPref.get 으로 바꿀 수 있는 곳)
const lsGet = []; lines.forEach((l, i) => { if (/localStorage\.getItem\(/.test(l) && !/^const aioPref|get: k =>/.test(l.trim())) lsGet.push(`L${i + 1} ${l.trim().slice(0, 100)}`); });
out('localStorage.getItem 직접', lsGet);

// 5. Chrome 기능으로 대신할 수 있는 손수 구현
// 줄 끝 '// audit-ok: 까닭' = 본 뒤 그대로 두기로 한 곳 (까닭을 꼭 적는다)
const pat = (t, re) => { const a = []; lines.forEach((l, i) => { if (re.test(l) && !/audit-ok:/.test(l)) a.push(`L${i + 1} ${l.trim().slice(0, 110)}`); }); out(t, a, 30); };
pat('textarea 높이를 scrollHeight 로 맞추는 곳 (→ CSS field-sizing:content)', /scrollHeight.*style\.height|style\.height.*scrollHeight/);   // 스크롤 자리 계산은 빼고
pat('창 안 Tab 가두기 · Esc 닫기를 손으로 (→ <dialog> showModal)', /e\.key !== "Tab"|key === "Tab"/);
pat('바깥 누르면 닫기를 document 감시로 (→ popover 속성)', /document\.addEventListener\("(pointerdown|mousedown|click)"[^)]*contains/);
pat('Firefox 등 다른 브라우저용 대체 코드', /@supports not selector|-moz-|webkit-user-select|userAgent/);
