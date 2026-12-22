// CSS 점검: 공용 부품을 두고 새로 만든 모양 · 단계 밖 값 · 같은 선언을 따로 쓴 규칙을 찾는다 (2026-12-16)
//   node tests/cssaudit.js 기준판.user.js      → 기준판에 없던 규칙만 따로 표시 (--all 이면 전체)
//   node tests/cssaudit.js                    → 전체 수가 LIMIT 보다 늘면 ✗ (run.sh 에서 돈다 — 새 CSS 가 공용 부품을 두고 새로 만들지 않게)
// 브라우저(CSSOM)로 읽혀 중첩을 펼친 뒤 본다 (cssom-same.js 와 같은 방식).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const cur = path.join(__dirname, '..', 'roll20-layout2-allinone.user.js');
const blocks = f => { const src = fs.readFileSync(f, 'utf8'), out = [], re = /const (?:CORE_CSS|LB_CSS) = `|addCss\(`/g; let m;
  const tpl = name => (src.match(new RegExp('const ' + name + ' = `([^`]*)`')) || [])[1] || '';
  // 다른 CSS 를 끼워 넣는 자리도 펼쳐서 본다 (공용 부품 · 스크롤 막대 · 서랍 틀)
  const drawer = (src.match(/const drawerCss = \(P, pane, hh\) => `([^`]*)`/) || [])[1] || '';
  const expand = t => t.replace('${AIO_TOKENS}', tpl('AIO_TOKENS')).replace('${AIO_PARTS_CSS}', tpl('AIO_PARTS_CSS')).replace('${AIO_SCROLL_CSS}', tpl('AIO_SCROLL_CSS'))
    .replace(/\$\{drawerCss\("(\w+)", "(\w+)", (\d+)\)\}/g, (_, P, pane, hh) => drawer.replace(/\$\{P\}/g, P).replace(/\$\{pane\}/g, pane).replace(/\$\{hh\}/g, hh));
  while ((m = re.exec(src))) { const s = m.index + m[0].length; out.push(expand(src.slice(s, src.indexOf('`', s))).replace(/\$\{[^}]*\}/g, 'X')); } return out.join('\n'); };
// HTML 글 · JS 가 직접 넣는 색 (style="color:#…" · .style.x = "#…") — 이것도 변수로
const inlineColors = f => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [i + 1, l])
  .filter(([, l]) => /style="[^"]*(#[0-9a-f]{3,6}\b|rgba?\()|\.style\.(color|background\w*|border\w*|boxShadow)\s*=[^;]*["'](#[0-9a-f]{3,6}|rgba?\()/i.test(l));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const flat = txt => p.evaluate(txt => {
    const split = s => { const o = []; let d = 0, c = ''; for (const ch of s) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (ch === ',' && !d) { o.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) o.push(c.trim()); return o; };
    const out = [];
    const walk = (rules, par, ctx) => { for (const r of rules) {
      if (r instanceof CSSStyleRule) {
        let sel = r.selectorText;
        if (par != null) sel = split(sel).map(s => s.includes('&') ? s.split('&').join(par) : par + ' ' + s).join(', ');
        if (r.style.cssText) out.push({ sel, ctx, decl: r.style.cssText, props: [...r.style].map(k => [k, r.style.getPropertyValue(k)]) });
        if (r.cssRules?.length) walk(r.cssRules, sel, ctx);
      } else if (r.cssRules) walk(r.cssRules, par, ctx + r.cssText.slice(0, r.cssText.indexOf('{')).trim() + ' » ');
    } };
    const sh = new CSSStyleSheet(); sh.replaceSync(txt); walk(sh.cssRules, null, '');
    return out;
  }, txt);
  const now = await flat(blocks(cur));
  const CHECK = !process.argv[2];
  const base = process.argv[2] && process.argv[2] !== '--all' ? new Set((await flat(blocks(process.argv[2]))).map(r => r.ctx + r.sel + '{' + r.decl)) : null;
  const isNew = r => !base || !base.has(r.ctx + r.sel + '{' + r.decl);
  const fresh = now.filter(isNew);
  console.log(`규칙 ${now.length}개${base ? ` · 기준판에 없던 것 ${fresh.length}개` : ''}`);
  const px = v => (v.match(/(-?[\d.]+)px/g) || []).map(x => parseFloat(x));
  // 늘면 안 되는 수 (2026-12-18 v1.139.4 정리 뒤). 남은 것은 단추가 아니라 다른 부품이다:
  //   단추 6 — 목차 접기 손잡이(.tsw) · 장면 고르기 안내 띠(#r20-scb) · 일괄 편집기 체크 칸(.r20be-cb · cb2 한 규칙)
  //            · 카드 그림 칸(.r20be-thumb) · 파트 목록(넓을 때 목록 줄 · 좁을 때 칩 — 규칙 2개)
  //   입력칸 — 토큰 설정 창(.r20ts)은 Roll20 이 만든 입력칸이라 뺀다 (숫자만 맞춤)
  //   :has 1 — 페이지 설정 창 '이름 옆 칸 줄' 다음 것의 clear (앞이 표식이라 재 보니 1ms 아래)
  //   높이 밖 25 — 글 줄 · 머리줄 · 썸네일 · 글칸(textarea) · 이모지 칸 · 구분선처럼 내용 높이를 따르는 것 (단추 · 입력칸은 0)
  const LIMIT = { fs: 0, hoff: 25, hraw: 0, radius: 0, color: 0, ring: 0, btn: 0, inline: 0, nostyle: 0, input: 0, has: 1 };
  const bad = [];
  const show = (key, title, list, f) => {
    if (CHECK) { if (list.length > LIMIT[key]) bad.push(`✗ ${title}: ${list.length} > ${LIMIT[key]}\n` + list.map(r => '    ' + (r.ctx || '') + r.sel + '  →  ' + f(r)).join('\n')); else console.log(`${title}: ${list.length}`); return; }
    console.log(`\n== ${title}: ${list.length}`); list.forEach(r => console.log('  ' + (r.ctx || '') + r.sel + '  →  ' + f(r)));
  };
  const get = (r, k) => (r.props.find(([x]) => x === k) || [])[1] || '';
  // 1) 단계 밖 값 (변수를 안 쓴 숫자)
  const FS_OK = [8, 9, 20, 21];
  show('fs', '글자 크기 숫자 (변수 아님 · 8 9 20 21 제외 · 0 은 글 숨기기)', fresh.filter(r => { const v = get(r, 'font-size'); return v && !v.includes('var(') && px(v).some(x => x && !FS_OK.includes(x)); }), r => get(r, 'font-size'));
  // 큰 방에서 느려지는 선택자 (v1.152.4 — 채팅 한 줄마다 75ms): 페이지 전체가 다시 계산되는 html · body :has(…) 와,
  // 조상에 :has(…) 를 두고 끝이 * 나 태그 이름뿐인 것 → JS 가 붙이는 표식(class · data-…)으로
  const LAST = q => { let d = 0, k = q.length; for (let i = q.length - 1; i >= 0; i--) { const c = q[i]; if (c === ')' || c === ']') d++; if (c === '(' || c === '[') d--; if (!d && /[ >+~]/.test(c)) { k = i; return [q.slice(0, i), q.slice(i + 1)]; } } return ['', q]; };
  const splitSel = s => { const o = []; let d = 0, c = ''; for (const ch of s) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (ch === ',' && !d) { o.push(c.trim()); c = ''; } else c += ch; } o.push(c.trim()); return o; };
  show('has', '큰 방에서 느려지는 :has', fresh.filter(r => splitSel(r.sel).some(q => { const [up, last] = LAST(q); return /(^|[\s(,])(html|body|:root)[\w.#-]*:has\(/.test(q) || /:has\(/.test(up) && last === '*'; })), r => r.decl.slice(0, 60));
  const H = ['height', 'min-height'];
  // 단추 · 줄만 본다: 공용 부품 정의(.aio-*) · 그림(svg · img · video · 썸네일) · 체크 · 슬라이더 · Roll20 덮어쓰기(body.r20xx-on …)는 빼고
  const NOT_CTRL = r => /\.aio-|^(html )?body\.|\b(svg|img|video)\b|input\[type="?(range|checkbox|radio)|\.th\b|-av\b|-thumb|\.cs-switch|:is\(x\)/.test(r.sel);
  show('hoff', '높이 숫자 22 · 26 · 30 밖 (단추 · 줄)', fresh.filter(r => !NOT_CTRL(r) && H.some(k => { const v = get(r, k); return v && !v.includes('var(') && px(v).some(x => x > 12 && x < 48 && ![22, 26, 30].includes(x)); })), r => H.map(k => get(r, k) && `${k}:${get(r, k)}`).filter(Boolean).join(' '));
  show('hraw', '높이 숫자 22 · 26 · 30 (→ --aio-h-sm · --aio-h · --aio-h-lg)', fresh.filter(r => !NOT_CTRL(r) && H.some(k => { const v = get(r, k); return v && !v.includes('var(') && px(v).some(x => [22, 26, 30].includes(x)); })), r => H.map(k => get(r, k) && `${k}:${get(r, k)}`).filter(Boolean).join(' '));
  show('radius', '모서리 숫자 (→ --aio-r-sm · --aio-r · --aio-r-lg · --aio-r-pill)', fresh.filter(r => { const v = get(r, 'border-radius'); return v && !v.includes('var(') && !/^(0|50%|0px)$/.test(v); }), r => get(r, 'border-radius'));
  show('color', '직접 쓴 색 (변수 아님 · 변수 정의 :root 빼고)', fresh.filter(r => r.sel !== ':root' && r.props.some(([k, v]) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(v.replace(/var\([^)]*\)/g, '')))), r => r.props.filter(([k, v]) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(v.replace(/var\([^)]*\)/g, ''))).map(([k, v]) => `${k}:${v}`).join(' '));
  show('ring', '고리 · 띠를 직접 (→ --aio-ring-in · --aio-mark · --aio-drop-*)', fresh.filter(r => /inset 0 0 0 2px|inset 3px 0 0|inset 0 -2px 0/.test(get(r, 'box-shadow'))), r => get(r, 'box-shadow'));
  // 화면 글(HTML · el · aioMk)에서 <button> 에 붙은 이름들 — 이름에 button 이 없어도 단추 규칙을 찾으려고
  const SRC = fs.readFileSync(cur, 'utf8');
  const BTN_NAMES = new Set([...SRC.matchAll(/<button type=\\?"(?:button|submit)\\?"[^>]*?class=\\?"([^"\\$]+)/g), ...SRC.matchAll(/el\("button", \{[^}]*?class: "([^"$]+)"/g), ...SRC.matchAll(/aioMk\("button", "([^"]+)"/g)]
    .filter(m => !/aio-/.test(m[1])).flatMap(m => m[1].trim().split(/\s+/)).filter(Boolean));      // 공용 부품을 이미 단 단추의 이름은 빼고
  const lastHasBtnName = r => r.sel.split(/,\s*/).some(q => (q.trim().split(/[ >+~]+/).pop().match(/\.[\w-]+/g) || []).some(c => BTN_NAMES.has(c.slice(1))));
  // 2) 공용 부품을 두고 단추 모양을 새로 (높이 · 안쪽 여백 · 테두리 · 모서리 · 바탕 · 손가락 중 4개 이상)
  //    테두리나 바탕이 있는 것만 (목록 줄처럼 글만 있는 줄은 뺀다). 0 · 없음 · 투명 · 물려받기처럼 '모양을 지우는' 값은 세지 않는다. 공용 부품(.aio-*) 규칙 · Roll20 단추 덮어쓰기(body.r20xx-on …)는 뺀다
  const BTN = ['height', 'padding-top', 'border-top-width', 'border-top-left-radius', 'background-color', 'cursor', 'font-size'];
  const real = v => v && !/^(0|0px|none|transparent|rgba\(0, 0, 0, 0\)|auto|inherit|initial|normal|default)$/.test(v);
  //    var() 가 든 줄임 속성(border: 1px solid var(--…))은 브라우저가 낱개 속성을 비워 두므로 줄임 속성 글에서 본다
  const SH = { 'padding-top': 'padding', 'border-top-width': 'border', 'border-top-left-radius': 'border-radius', 'background-color': 'background', 'font-size': 'font' };
  const has = (r, k) => real(get(r, k)) || (!get(r, k) && SH[k] && (r.decl.match(new RegExp('(?:^|; )' + SH[k] + ': ([^;]+)')) || [])[1]?.split(' ').some(real));
  const btnN = r => BTN.filter(k => has(r, k)).length;
  show('btn', '단추 모양을 따로 만든 규칙 (→ .aio-btn · .aio-ib · .aio-chip · .aio-seg 부터)', fresh.filter(r => (/button|btn/.test(r.sel) || get(r, 'cursor') === 'pointer' || /--aio-r-pill/.test(r.decl) || lastHasBtnName(r)) && !/\.aio-|^(html )?body\./.test(r.sel) && (has(r, 'border-top-width') || has(r, 'background-color')) && btnN(r) >= 4), r => btnN(r) + '개 속성');
  // 2-1) 입력칸을 따로 만든 규칙 (→ .aio-in): input · textarea · select 이거나, 화면 글에서 입력칸에 붙은 이름
  const IN_NAMES = new Set([...SRC.matchAll(/<(?:input|textarea|select)\b[^>]*?class=\\?"([^"\\$]+)/g), ...SRC.matchAll(/el\("(?:input|textarea|select)", \{[^}]*?class: "([^"$]+)"/g)]
    .filter(m => !/aio-/.test(m[1])).flatMap(m => m[1].trim().split(/\s+/)).filter(Boolean));
  const isInputRule = r => r.sel.split(/,\s*/).some(q => { const last = q.trim().split(/[ >+~]+/).pop();
    return !/type=["']?(checkbox|radio|range|color|file|number)/.test(last) && (/^(input|textarea|select)\b/.test(last) || (last.match(/\.[\w-]+/g) || []).some(c => IN_NAMES.has(c.slice(1)))); });
  show('input', '입력칸 모양을 따로 만든 규칙 (→ .aio-in)', fresh.filter(r => !/\.aio-|^(html )?body\.|textchat-input|\.ui-dialog|\.el-|^\.r20ts\b/.test(r.sel) && isInputRule(r) && has(r, 'border-top-width') && (has(r, 'height') || has(r, 'padding-top'))), r => btnN(r) + '개 속성');
  // 단추인데 공용 부품(aio-*) 이름도 없고, 그 이름을 쓰는 CSS 규칙도 없는 것 — 공용으로 바꾸다 빠뜨리면 모양이 없어진다
  const src = fs.readFileSync(cur, 'utf8');
  const btnCls = [...src.matchAll(/<button type=\\?"(?:button|submit)\\?"[^>]*?class=\\?"([^"\\$]+)/g), ...src.matchAll(/el\("button", \{[^}]*?class: "([^"$]+)"/g)]
    // 바로 앞(400자)에 공용 틀(.aio-tabs · .aio-nav · .aio-seg · .aio-pm · .aio-menu)이 열려 있으면 그 틀의 단추
    .filter(m => !/class: "[^"]*aio-(tabs|nav|seg|pm|menu)\b[^"]*"[^]*$/.test(src.slice(Math.max(0, m.index - 400), m.index)))
    .map(m => [src.slice(0, m.index).split('\n').length, m[1].trim()]).filter(([, c]) => c && !/aio-/.test(c));
  // '자기 모양 규칙' = 그 이름이 맨 끝 요소에 있고(:hover 같은 상태 없이) 테두리 · 바탕 · 여백 · 높이 중 하나를 정하는 규칙
  const own = x => now.some(r => r.sel.split(/,\s*/).some(q => new RegExp('\\.' + x.replace(/-/g, '\\-') + '(?=$|\\)|,)').test(q.trim()))
    && /(^|; )(border|background|padding|height|width)[\w-]*:/.test(r.decl));
  const noStyle = btnCls.filter(([, c]) => !c.split(/\s+/).some(own));
  show('nostyle', '모양이 하나도 없는 단추 (공용 부품 이름 · 자기 CSS 규칙 모두 없음)', noStyle.map(([n, c]) => ({ sel: 'L' + n, ctx: '', decl: c, props: [] })), r => r.decl);
  const inl = inlineColors(cur);
  show('inline', 'HTML · JS 가 직접 넣는 색 (→ style="color:var(--aio-…)")', inl.map(([n, l]) => ({ sel: 'L' + n, ctx: '', decl: l.trim().slice(0, 140), props: [] })), r => r.decl);
  if (CHECK) { console.log(bad.length ? bad.join('\n') : 'errors: []'); await b.close(); return; }
  // 3) 같은 선언을 다른 선택자로 여러 번 (합칠 수 있는 것)
  const by = new Map(); now.forEach(r => { const k = r.ctx + r.decl; if (!by.has(k)) by.set(k, []); by.get(k).push(r); });
  const dup = [...by.values()].filter(g => g.length > 1 && g.some(isNew));
  console.log(`\n== 선언이 똑같은 규칙 묶음 (새 규칙이 끼어 있는 것): ${dup.length}`);
  dup.forEach(g => console.log('  ' + g.map(r => (isNew(r) ? '*' : '') + r.sel).join('  |  ') + '\n      ' + g[0].decl.slice(0, 160)));
  // 4) 새 규칙 목록 (사람이 훑어보며 공용 부품과 겹치는지 보는 용 — 너무 길면 파일로: node tests/cssaudit.js 기준 > out.txt)
  if (process.env.LIST) { console.log(`\n== 새 규칙 ${fresh.length}개`); fresh.forEach(r => console.log('  ' + r.ctx + r.sel + ' { ' + r.decl.slice(0, 200) + ' }')); }
  await b.close();
})();
