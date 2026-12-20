// 시트 덧대기 검사 (2026-12-19): 오래된 코드를 안 지우고 새 규칙을 덧댄 곳을 찾는다
//   node roll20kit/audit.js [시트 …]         → 시트마다 한 줄 요약 + roll20kit/out/audit/<시트>.json
//   node roll20kit/audit.js --show <시트>    → 걸린 규칙마다 원본 CSS 줄 (지우기 전에 사람이 본다)
// 정적: 같은 선택자 두 번(겹친 속성) · 한 규칙에 같은 속성 두 번 · 없는 class 를 가리키는 규칙 · 안 쓰는 HTML class · 쓰는 곳 없는 hidden · 워커 안 쓰는 이름
// 동적: 가상 Roll20(view.js)에서 기본 · 다크 · select/라디오 하나씩 · 체크(짝 · 홀 · 모두) · 편집 모드로 바꿔 가며 규칙끼리 덮어쓰기를 모은다
//   alwaysLost = 맞은 모든 요소에서 늘 진 선언 (← Roll20 기본에 짐 / ← autogrow 감싸개에 짐 표시) · sameVal = 지워도 다음 규칙이 같은 값 (⇒ 그 규칙)
// 거르는 것은 사람이: 상태(시트 종류 · 탭 · 값)에 따라 이기는 규칙, Roll20 기본 모양을 지우는 기본 규칙은 그대로 둔다 (PROCESS.md 6장)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), OUT = path.join(__dirname, 'out', 'audit'); fs.mkdirSync(OUT, { recursive: true });
if (process.argv[2] === '--show') { show(process.argv[3]); process.exit(0); }
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(ROOT).filter(n => fs.existsSync(`${ROOT}/${n}/roll20/sheet/sheet.json`));
const rd = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
const R20 = new Set('charsheet repcontainer repitem repcontrol repcontrol_add repcontrol_edit repcontrol_del editmode itemcontrol sheet-darkmode darkmode inlinerollresult fullcrit fullfail importantroll btn'.split(' '));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const splitTop = (s, sep) => { const out = []; let d = 0, q = null, cur = ''; for (const ch of s) { if (q) { if (ch === q) q = null; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (ch === sep && !d) { out.push(cur.trim()); cur = ''; continue; } cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
function staticCss(css) {
  const rules = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m; const body = strip(css).replace(/@import[^;]*;/g, '');
  while ((m = re.exec(body))) { const sel = m[1].trim().replace(/\s+/g, ' '); const decls = splitTop(m[2], ';').map(d => { const i = d.indexOf(':'); return [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()]; }).filter(d => d[0]);
    rules.push({ sel, parts: splitTop(sel, ','), decls }); }
  const bySel = new Map(); rules.forEach((r, i) => r.parts.forEach(p => { if (!bySel.has(p)) bySel.set(p, []); bySel.get(p).push(i); }));
  const dupSel = [...bySel].filter(([, l]) => l.length > 1).map(([p, l]) => { const props = l.map(i => rules[i].decls.map(d => d[0])); const over = props[0].filter(x => props.slice(1).some(ps => ps.includes(x)));
    return { sel: p, rules: l.map(i => rules[i].sel.slice(0, 90)), overlap: [...new Set(props.flat().filter((x, k, a) => a.indexOf(x) !== k))] }; });
  const dupProp = rules.map(r => { const n = r.decls.map(d => d[0]); const d = n.filter((x, k) => n.indexOf(x) !== k); return d.length ? { sel: r.sel.slice(0, 90), props: [...new Set(d)] } : null; }).filter(Boolean);
  return { rules, dupSel, dupProp };
}
(async () => {
  const b = await chromium.launch(); const all = {};
  for (const n of names) {
    const dir = `${ROOT}/${n}/roll20`, meta = JSON.parse(rd(`${dir}/sheet/sheet.json`));
    const css = rd(`${dir}/sheet/${meta.css}`), html = rd(`${dir}/sheet/${meta.html}`);
    const srcCss = rd(fs.readdirSync(`${dir}/src`).filter(f => f.endsWith('.src.css')).map(f => `${dir}/src/${f}`)[0] || '') || css;
    const worker = (html.match(/<script type="text\/worker">([\s\S]*?)<\/script>/) || [])[1] || '';
    const tmpl = (html.match(/<rolltemplate[\s\S]*?<\/rolltemplate>/g) || []).join('\n');
    const markup = html.replace(/<script type="text\/worker">[\s\S]*?<\/script>/, '').replace(/<rolltemplate[\s\S]*?<\/rolltemplate>/g, '');
    const S = staticCss(css), rep = { dupSel: S.dupSel.filter(d => d.overlap.length), dupProp: S.dupProp };
    // 죽은 클래스: CSS 선택자 클래스가 HTML · 워커 · 카드 어디에도 없음
    const text = (markup + '\n' + tmpl + '\n' + worker).replace(/\bsheet-/g, '');
    const has = t => new RegExp('(^|[^-\\w])' + t.replace(/^sheet-/, '').replace(/[-]/g, '\\-') + '($|[^-\\w])').test(text);
    const deadCls = new Map();
    S.rules.forEach(r => r.parts.forEach(p => { (p.replace(/\[[^\]]*\]/g, '').replace(/url\([^)]*\)/g, '').match(/\.(-?[_a-zA-Z][-\w]*)/g) || []).map(x => x.slice(1)).filter(t => !R20.has(t) && !/^sheet-rolltemplate-/.test(t) && !has(t)).forEach(t => { if (!deadCls.has(t)) deadCls.set(t, []); deadCls.get(t).push(p.slice(0, 80)); }); }));
    rep.deadCls = [...deadCls].map(([t, s]) => ({ cls: t, sels: s.slice(0, 3), n: s.length }));
    // [name=attr_x] 가 HTML 에 없음
    rep.deadName = [...new Set((css.match(/\[name\^?=["']?attr_[\w-]+/g) || []).map(x => x.replace(/.*attr_/, '')))].filter(a => !new RegExp('attr_' + a, 'i').test(markup + tmpl));
    // HTML 클래스가 CSS · 워커 · 카드 어디에서도 안 쓰임
    const cssCls = new Set((strip(css).match(/\.(-?[_a-zA-Z][-\w]*)/g) || []).map(x => x.slice(1).replace(/^sheet-/, '')));
    const htmlCls = new Set(); (markup.match(/class="([^"]*)"/g) || []).forEach(c => c.slice(7, -1).split(/\s+/).filter(Boolean).forEach(t => htmlCls.add(t.replace(/^sheet-/, ''))));
    rep.unusedHtmlCls = [...htmlCls].filter(t => !cssCls.has(t) && !new RegExp('[\'"`. ]' + t + '[\'"` .]').test(worker) && !/^(repcontrol|repitem|repeating_)/.test(t));
    // 쓰는 곳 없는 hidden 입력
    const hid = []; (markup.match(/<input[^>]*type="hidden"[^>]*>/g) || []).forEach(tag => { const nm = (tag.match(/name="attr_([^"]+)"/) || [])[1]; if (!nm) return; const cls = ((tag.match(/class="([^"]*)"/) || [])[1] || '').split(/\s+/).filter(Boolean);
      const rx = new RegExp(nm.replace(/[-]/g, '\\-'), 'gi'); const inHtml = (markup.match(rx) || []).length; const used = rx.test(worker) || new RegExp(nm, 'i').test(tmpl) || inHtml > 1 || cls.some(c => cssCls.has(c.replace(/^sheet-/, '')));
      if (!used) hid.push(nm); });
    rep.unusedHidden = hid;
    // 워커: 안 쓰는 최상위 이름 · 같은 이벤트 여러 번
    const top = [...worker.matchAll(/^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/gm)].map(x => x[1]);
    const top2 = [...worker.matchAll(/^const\s+\{([^}]*)\}\s*=/gm)].flatMap(x => x[1].split(',').map(s => s.trim().split(/\s*:\s*/).pop()));
    rep.unusedTop = [...new Set([...top, ...top2])].filter(v => v && (worker.match(new RegExp('(^|[^\\w$.]|\\.\\.\\.)' + v.replace(/\$/g, '\\$') + '(?![\\w$])', 'g')) || []).length < 2);
    const ev = new Map(); [...worker.matchAll(/\bon\(\s*(['"`])([^'"`]+)\1/g)].forEach(x => x[2].split(/\s+/).filter(Boolean).forEach(e => ev.set(e, (ev.get(e) || 0) + 1)));
    rep.dupEvents = [...ev].filter(([e, c]) => c > 1 && e !== 'sheet:opened').map(([e, c]) => `${e}×${c}`);
    rep.sheetOpened = ev.get('sheet:opened') || 0;
    // 표시 주석
    const MK = /(옛|예전|구버전|이전 판|호환|임시|legacy|deprecated|TODO|FIXME|hack|workaround|덧대|더 이상|안 ?씀|unused|old\b|뒤에서 덮|덮어쓴|override)/i;
    rep.markers = []; for (const [f, t] of [['css', srcCss], ['html', rd(fs.readdirSync(`${dir}/src`).filter(f => f.endsWith('.src.html')).map(f => `${dir}/src/${f}`)[0] || '')], ['worker', rd(`${dir}/src/worker.js`)], ['build', rd(`${dir}/src/build.py`)]])
      t.split('\n').forEach((l, i) => { if (MK.test(l)) rep.markers.push(`${f}:${i + 1}: ${l.trim().slice(0, 150)}`); });
    // 동적: 가상 Roll20 에서 규칙끼리 덮어쓰기 (기본 · 다크 · select/라디오 바꿔 가며 · 체크 모두)
    const vh = `${OUT}/${n}.view.html`; execFileSync('node', [path.join(__dirname, 'view.js'), `${dir}/sheet`, vh], { stdio: 'pipe' });
    const p = await b.newPage({ viewport: { width: 1400, height: 1000 } }); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.setContent('<!doctype html>' + rd(vh), { waitUntil: 'load' }); await p.waitForTimeout(1200);
    const fr = await (await p.$('#sheet')).contentFrame();
    const decls = new Map(), pairs = new Map(), matched = new Set(); let allSel = [];
    const collect = async () => { const r = await fr.evaluate(COLLECT); r.decls.forEach(([t, pr, won, same, lb, ag, nxt]) => { const k = t + '\u0001' + pr; const o = decls.get(k) || { t, p: pr, win: 0, lose: 0, same: 0, sameB: 0, lb: 0, ag: 0 }; o.ag += ag || 0; if (nxt) (o.nx = o.nx || new Set()).add(nxt.slice(0, 80)); o[won ? 'win' : 'lose']++; if (same) o.same++; if (same === 2) o.sameB++; o.lb += lb; decls.set(k, o); });
      r.pairs.forEach(([l, w, pr, lv, wv, el]) => { const k = l + '\u0001' + w + '\u0001' + pr; if (!pairs.has(k)) pairs.set(k, { l, w, p: pr, lv, wv, el }); }); r.matched.forEach(i => matched.add(i)); allSel = r.all; };
    await fr.evaluate(() => document.querySelectorAll('.repcontrol_add').forEach(b => { b.click(); b.click(); })); await p.waitForTimeout(400);   // 반복 줄 요소도 보이게
    await collect();
    await fr.evaluate(() => document.body.classList.add('sheet-darkmode')); await collect(); await fr.evaluate(() => document.body.classList.remove('sheet-darkmode'));
    const ctl = await fr.evaluate(() => { const out = []; document.querySelectorAll('select').forEach((s, i) => { if (!s.closest('.repitem') && s.options.length <= 8) for (let k = 0; k < s.options.length; k++) out.push(['s', i, k]); });
      const seen = new Set(); document.querySelectorAll('input[type=radio]').forEach((r, i) => { if (r.closest('.repitem') && seen.has(r.name)) return; out.push(['r', i]); seen.add(r.name); }); return out.slice(0, 80); });
    for (const c of ctl) { await fr.evaluate(([t, i, k]) => { if (t === 's') { const s = document.querySelectorAll('select')[i]; s.selectedIndex = k; s.dispatchEvent(new Event('change', { bubbles: true })); } else { const r = document.querySelectorAll('input[type=radio]')[i]; r.click(); } }, c); await p.waitForTimeout(60); await collect(); }
    for (const odd of [0, 1, 2]) { await fr.evaluate(o => document.querySelectorAll('input[type=checkbox]').forEach((c, i) => { const want = o === 2 || i % 2 === o; if (c.checked !== want) c.click(); }), odd); await p.waitForTimeout(300); await collect(); }
    await fr.evaluate(() => document.querySelectorAll('.repcontrol_edit').forEach(c => c.click())); await p.waitForTimeout(100); await collect();
    await p.close();
    rep.alwaysLost = [...decls.values()].filter(o => o.lose && !o.win).map(o => `${o.t.slice(0, 100)} { ${o.p} }${o.lb === o.lose ? '  ← Roll20 기본에 짐' : ''}${o.ag === o.lose ? '  ← autogrow 감싸개에 짐' : ''}`);
    rep.sameVal = [...decls.values()].filter(o => o.win && o.same === o.win).map(o => `${o.t.slice(0, 100)} { ${o.p} }${o.sameB ? '  ← 밑이 Roll20 기본' : ''}  ⇒ ${[...(o.nx || [])].join(' | ')}`);
    rep.pairs = [...pairs.values()].map(o => `${o.p}: [${o.l.slice(0, 70)}] ${o.lv} ⇐ [${o.w.slice(0, 70)}] ${o.wv} @${o.el}`);
    rep.unmatched = [...new Set(allSel)].filter(x => !matched.has(x)).map(x => x.slice(0, 110)); rep.unmatchedRules = rep.unmatched.length;
    all[n] = rep; fs.writeFileSync(`${OUT}/${n}.json`, JSON.stringify(rep, null, 1));
    console.log(`${n}: dupSel ${rep.dupSel.length} · dupProp ${rep.dupProp.length} · deadCls ${rep.deadCls.length} · deadName ${rep.deadName.length} · unusedHtmlCls ${rep.unusedHtmlCls.length} · unusedHidden ${rep.unusedHidden.length} · unusedTop ${rep.unusedTop.length} · dupEvents ${rep.dupEvents.length} · markers ${rep.markers.length} · alwaysLost ${rep.alwaysLost.length} · sameVal ${rep.sameVal.length} · pairs ${rep.pairs.length} · unmatched ${rep.unmatchedRules}/${S.rules.length}`);
  }
  await b.close();
})();
// 시트 iframe 안에서: 우리 CSS(두 번째 style) 규칙끼리 같은 요소 · 같은 속성 덮어쓰기
function COLLECT() {
  const st = document.styleSheets[1];
  const top = s => { const out = []; let d = 0, q = null, cur = ''; for (const ch of s) { if (q) { if (ch === q) q = null; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') d--; else if (ch === ',' && !d) { out.push(cur.trim()); cur = ''; continue; } cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
  const paren = (s, i) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')' && !--d) return k; } return s.length - 1; };
  const ident = (s, i) => { while (i < s.length && /[-\w\\\u0080-\uffff]/.test(s[i])) i++; return i; };
  const one = s => { let a = 0, b = 0, c = 0, i = 0; while (i < s.length) { const ch = s[i];
      if (ch === '#') { a++; i = ident(s, i + 1); } else if (ch === '.') { b++; i = ident(s, i + 1); }
      else if (ch === '[') { b++; let q = null, k = i + 1; for (; k < s.length; k++) { if (q) { if (s[k] === q) q = null; } else if (s[k] === '"' || s[k] === "'") q = s[k]; else if (s[k] === ']') break; } i = k + 1; }
      else if (ch === ':') { if (s[i + 1] === ':') { c++; i = ident(s, i + 2); if (s[i] === '(') i = paren(s, i) + 1; continue; }
        const j = ident(s, i + 1), nm = s.slice(i + 1, j).toLowerCase();
        if (s[j] === '(') { const k = paren(s, j), arg = s.slice(j + 1, k); if (nm === 'where') {} else if (['is', 'not', 'has'].includes(nm)) { const sp = spec(arg); a += sp[0]; b += sp[1]; c += sp[2]; } else b++; i = k + 1; }
        else { if (['before', 'after'].includes(nm)) c++; else b++; i = j; } }
      else if (/[a-zA-Z]/.test(ch)) { c++; i = ident(s, i); } else i++; }
    return [a, b, c]; };
  const cmp = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  const spec = s => top(s).map(one).reduce((m, x) => cmp(x, m) > 0 ? x : m, [0, 0, 0]);
  const rules = []; [[document.styleSheets[0], 1], [st, 0]].forEach(([sh, base]) => { for (const r of sh.cssRules) if (r instanceof CSSStyleRule && r.style.length) rules.push({ full: r.selectorText, style: r.style, cssText: r.cssText, base, gen: /span\.mir|div\.auto|textarea\.at/.test(r.selectorText) }); });
  const byEl = new Map(), matched = [];
  rules.forEach((r, i) => { let els; try { els = document.querySelectorAll(r.full.replace(/::?(before|after|placeholder|-webkit-[\w-]+|selection|marker)(\([^)]*\))?/g, '')); } catch (e) { return; } if (!els.length) return; if (!r.base) matched.push(r.full);
    if (/::|:(before|after)\b/.test(r.full)) return;
    // 선택자 묶음마다 그 요소에 맞는 부분의 구체성 (가장 높은 것)
    els.forEach(e => { const sp = top(r.full).filter(x => { try { return e.matches(x); } catch (_) { return false; } }).map(one).reduce((m, x) => cmp(x, m) > 0 ? x : m, [0, 0, 0]); if (!byEl.has(e)) byEl.set(e, []); byEl.get(e).push([i, sp]); }); });
  const pairs = [], decls = [];
  const desc = e => e.tagName.toLowerCase() + (e.getAttribute('name') ? `[${e.getAttribute('name')}]` : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  // 원래 적힌 속성(줄임 속성 그대로) → 그 속성이 펼친 낱 속성들
  const LH = new Map(), longs = nm => { if (!LH.has(nm)) { const d = document.createElement('div').style; d.setProperty(nm, 'inherit'); LH.set(nm, d.length ? [...d] : [nm]); } return LH.get(nm); };
  rules.forEach(r => { const body = r.cssText.slice(r.cssText.indexOf('{') + 1, r.cssText.lastIndexOf('}'));
    r.src = top(body.replace(/;/g, ',')).length ? body.split(/;(?![^(]*\))/).map(x => x.slice(0, x.indexOf(':')).trim()).filter(Boolean) : []; });
  byEl.forEach((idx, e) => { const win = new Map(), run = new Map(), props = new Map();
    idx.forEach(([i, sp]) => { const s = rules[i].style; for (let k = 0; k < s.length; k++) { const p = s[k]; if (!props.has(p)) props.set(p, []); props.get(p).push([i, sp]); } });
    props.forEach((list, p) => { const key = ([i, sp]) => [rules[i].style.getPropertyPriority(p) === 'important' ? 1 : 0, ...sp, i];
      const sorted = list.slice().sort((x, y) => { const a = key(x), b = key(y); for (let k = 0; k < a.length; k++) if (a[k] !== b[k]) return a[k] - b[k]; return 0; });
      win.set(p, sorted[sorted.length - 1][0]); run.set(p, sorted.map(x => x[0])); });
    idx.forEach(([i]) => !rules[i].base && !rules[i].gen && rules[i].src.forEach(sp => { const L = longs(sp).filter(p => win.has(p)); if (!L.length) return;
      // autogrow 감싸개(textarea.at)가 덮는 것: 거울 span 으로 옮겨 가는 속성은 쓰임 · 거울도 안 받는 것(resize · overflow · position · align-self · height auto/100%)은 죽은 선언
      if (L.every(p => win.get(p) !== i && rules[win.get(p)].gen)) { const hv = rules[i].style.getPropertyValue(sp).trim();
        if (/^(resize|overflow|overflow-[xy]|position|align-self|grid-column|grid-row)$/.test(sp) || (sp === 'height' && /^(auto|100%)$/.test(hv))) decls.push([rules[i].full, sp, 0, 0, 0, 1]);
        return; }
      const won = L.some(p => win.get(p) === i);
      const v = p => rules[i].style.getPropertyValue(p);
      // 이긴 경우: 이 속성을 지워도 다음 우리 규칙이 낱 속성마다 같은 값이면 되풀이
      const same = won && L.every(p => { const o = run.get(p), k = o.indexOf(i); if (win.get(p) !== i) return true; const nx = o[k - 1]; return nx != null && v(p) !== '' && rules[nx].style.getPropertyValue(p) === v(p); });   // var() 줄임 속성은 낱 값이 비어 견줄 수 없음
      const nb = won && same && L.some(p => { const o = run.get(p), k = o.indexOf(i); return rules[o[k - 1]]?.base; });
      const nxt = won && same ? (() => { const o = run.get(L[0]), k = o.indexOf(i); return rules[o[k - 1]]?.full || ''; })() : '';
      decls.push([rules[i].full, sp, won ? 1 : 0, same ? (nb ? 2 : 1) : 0, !won && L.every(p => rules[win.get(p)].base) ? 1 : 0, 0, nxt]);
      if (!won) { const w = win.get(L[0]); pairs.push([rules[i].full, rules[w].full, sp, L.map(v).join(' '), L.map(p => rules[win.get(p)].style.getPropertyValue(p)).join(' '), desc(e)]); } })); });
  return { pairs, decls, matched, all: rules.filter(r => !r.base).map(r => r.full) };
}

// --show: 걸린 규칙마다 원본 CSS 줄 (src/*.src.css 가 있으면 그것, 없으면 sheet 의 CSS)
function show(n) {
  const r = JSON.parse(fs.readFileSync(path.join(OUT, n + '.json'), 'utf8')), R = path.join(ROOT, n, 'roll20');
  const src = fs.readdirSync(R + '/src').find(f => f.endsWith('.src.css')); const file = src ? `${R}/src/${src}` : `${R}/sheet/${JSON.parse(fs.readFileSync(R + '/sheet/sheet.json')).css}`;
  const lines = fs.readFileSync(file, 'utf8').split('\n'), norm = s => s.replace(/["'\s]/g, '');
  const find = sel => { const k = norm(sel), out = []; lines.forEach((l, i) => { const re = /([^{}]+)\{([^{}]*)\}/g; let m; while ((m = re.exec(l.replace(/\/\*.*?\*\//g, '')))) if (norm(m[1]) === k) out.push(`${i + 1}: ${m[1].trim().slice(0, 90)}{${m[2].slice(0, 160)}}`); }); return out; };
  console.log('file:', path.relative(ROOT, file));
  for (const k of ['alwaysLost', 'sameVal']) { console.log('## ' + k); r[k].forEach(x => { const m = x.match(/^(.*?) \{ (.*?) \}(.*)$/); console.log(`- {${m[2]}}${m[3]}\n    ${find(m[1]).join('\n    ') || '(원본에서 못 찾음: ' + m[1].slice(0, 80) + ')'}`); }); }
  for (const d of r.dupSel) console.log('## dupSel ' + d.sel + ' [' + d.overlap + ']\n    ' + d.rules.map(s => find(s).join(' / ') || s).join('\n    '));
  for (const k of ['dupProp', 'deadCls', 'deadName', 'unusedHtmlCls', 'unusedHidden', 'unusedTop', 'dupEvents']) if (r[k].length) console.log('## ' + k + '\n  ' + r[k].map(x => typeof x === 'string' ? x : JSON.stringify(x)).join('\n  '));
}
