// CSS 덮어쓰기 기록 (회귀 묶음 밖 · 손으로 돌림): node -r ./cssover-hook.js <테스트>.js → out/cssover/<테스트>.json
// 테스트가 띄운 화면에서 올인원 CSS(#r20-addon-style) 규칙끼리 같은 요소 · 같은 속성을 서로 덮어쓰는 것을 모은다.
// 모은 것은 node cssover.js 로 본다 (덧댄 규칙 · 늘 덮여서 안 쓰이는 선언 · 같은 값 되풀이)
const pw = require('playwright'), path = require('path'), fs = require('fs');
const name = path.basename(process.argv[1] || 'x', '.js');
const OUT = path.join(__dirname, 'out', 'cssover'); fs.mkdirSync(OUT, { recursive: true });
const pairs = new Map(), decls = new Map();
const COLLECT = () => {
  const st = document.getElementById('r20-addon-style');
  if (!st?.sheet) return null;
  const top = s => { const out = []; let d = 0, q = null, cur = ''; for (const ch of s) { if (q) { if (ch === q) q = null; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; continue; } cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
  const resolve = (sel, parent) => top(sel).map(p => p.includes('&') ? p.replace(/&/g, `:is(${parent})`) : `:is(${parent}) ${p}`).join(', ');
  const paren = (s, i) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')' && !--d) return k; } return s.length - 1; };
  const ident = (s, i) => { while (i < s.length && /[-\w\\\u0080-\uffff]/.test(s[i])) i++; return i; };
  const one = s => { let a = 0, b = 0, c = 0, i = 0;
    while (i < s.length) { const ch = s[i];
      if (ch === '#') { a++; i = ident(s, i + 1); }
      else if (ch === '.') { b++; i = ident(s, i + 1); }
      else if (ch === '[') { b++; let q = null, k = i + 1; for (; k < s.length; k++) { if (q) { if (s[k] === q) q = null; } else if (s[k] === '"' || s[k] === "'") q = s[k]; else if (s[k] === ']') break; } i = k + 1; }
      else if (ch === ':') {
        if (s[i + 1] === ':') { c++; i = ident(s, i + 2); if (s[i] === '(') i = paren(s, i) + 1; continue; }
        const j = ident(s, i + 1), nm = s.slice(i + 1, j).toLowerCase();
        if (s[j] === '(') { const k = paren(s, j), arg = s.slice(j + 1, k);
          if (nm === 'where') {} else if (['is', 'not', 'has', 'matches'].includes(nm)) { const sp = spec(arg); a += sp[0]; b += sp[1]; c += sp[2]; } else b++;
          i = k + 1; }
        else { if (['before', 'after', 'first-line', 'first-letter'].includes(nm)) c++; else b++; i = j; }
      }
      else if (ch === '*') i++;
      else if (/[a-zA-Z]/.test(ch)) { c++; i = ident(s, i); }
      else i++;
    }
    return [a, b, c]; };
  const cmp = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  const spec = s => top(s).map(one).reduce((m, x) => cmp(x, m) > 0 ? x : m, [0, 0, 0]);
  const rules = [];
  const walk = (list, parent, ptxt) => { for (const r of list) {
    if (r instanceof CSSStyleRule) {
      const full = parent ? resolve(r.selectorText, parent) : r.selectorText, txt = (ptxt ? ptxt + ' { ' : '') + r.selectorText;
      if (r.style.length) rules.push({ full, txt, style: r.style });
      if (r.cssRules?.length) walk(r.cssRules, full, txt);
    } else if (r instanceof CSSMediaRule) { if (matchMedia(r.conditionText).matches) walk(r.cssRules, parent, ptxt); }
    else if (r.cssRules && !(r instanceof CSSContainerRule)) walk(r.cssRules, parent, ptxt);
  } };
  walk(st.sheet.cssRules, null, '');
  const byEl = new Map();
  rules.forEach((r, i) => {
    if (/::|:(before|after)\b/.test(r.full)) return;                      // 가상 요소는 요소로 못 찾음
    let els; try { els = document.querySelectorAll(r.full); } catch (e) { return; }
    if (!els.length) return;
    r.sp = spec(r.full);
    els.forEach(e => { if (!byEl.has(e)) byEl.set(e, []); byEl.get(e).push(i); });
  });
  const pairs = [], decls = [];
  const desc = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  byEl.forEach((idx, e) => {
    const props = new Map();
    idx.forEach(i => { const s = rules[i].style; for (let k = 0; k < s.length; k++) { const p = s[k]; if (!props.has(p)) props.set(p, []); props.get(p).push(i); } });
    props.forEach((list, p) => {
      const key = i => [rules[i].style.getPropertyPriority(p) === 'important' ? 1 : 0, ...rules[i].sp, i];
      const sorted = list.slice().sort((x, y) => { const a = key(x), b = key(y); for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] - b[k]; return 0; });
      const win = sorted[sorted.length - 1], run = sorted[sorted.length - 2], val = i => rules[i].style.getPropertyValue(p), pri = i => rules[i].style.getPropertyPriority(p);
      // 이긴 선언을 지워도 바로 밑 우리 규칙이 같은 값이면(우선순위도 같게) 되풀이
      decls.push([rules[win].txt, p, 1, run != null && val(win) !== '' && val(run) === val(win) && pri(run) === pri(win) ? 1 : 0]);
      sorted.slice(0, -1).forEach(l => { decls.push([rules[l].txt, p, 0, 0]);
        pairs.push([rules[l].txt, rules[win].txt, p, rules[l].style.getPropertyValue(p), rules[win].style.getPropertyValue(p), desc(e)]); });
    });
  });
  return { pairs, decls };
};
const collect = async page => { try { const r = await page.evaluate(COLLECT); if (!r) return;
  r.pairs.forEach(([l, w, p, lv, wv, el]) => { const k = l + '\u0001' + w + '\u0001' + p; const o = pairs.get(k) || { l, w, p, lv, wv, el, n: 0 }; o.n++; pairs.set(k, o); });
  r.decls.forEach(([t, p, won, same]) => { const k = t + '\u0001' + p; const o = decls.get(k) || { t, p, win: 0, lose: 0, same: 0 }; o[won ? 'win' : 'lose']++; o.same += same; decls.set(k, o); });
} catch (e) { /* 페이지가 바뀌는 중 */ } };
const save = () => fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify({ pairs: [...pairs.values()], decls: [...decls.values()] }));
process.on('exit', save);
const launch = pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch = async (...a) => {
  const b = await launch(...a), pages = new Set();
  const wrap = p => { pages.add(p); const wt = p.waitForTimeout.bind(p); let last = 0;
    p.waitForTimeout = async ms => { const r = await wt(ms); if (Date.now() - last > 1200) { await collect(p); last = Date.now(); } return r; }; return p; };
  const np = b.newPage.bind(b); b.newPage = async (...x) => wrap(await np(...x));
  const nc = b.newContext.bind(b); b.newContext = async (...x) => { const c = await nc(...x); const cp = c.newPage.bind(c); c.newPage = async (...y) => wrap(await cp(...y)); return c; };
  const cl = b.close.bind(b); b.close = async () => { for (const p of pages) if (!p.isClosed()) await collect(p); save(); return cl(); };
  return b;
};
