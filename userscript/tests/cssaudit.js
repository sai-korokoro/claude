// CSS 점검: 공용 부품을 두고 새로 만든 모양 · 단계 밖 값 · 같은 선언을 따로 쓴 규칙을 찾는다 (2026-12-16)
//   node tests/cssaudit.js 기준판.user.js      → 기준판에 없던 규칙만 따로 표시 (--all 이면 전체)
//   node tests/cssaudit.js                    → 전체 수가 LIMIT 보다 늘면 ✗ (run.sh 에서 돈다 — 새 CSS 가 공용 부품을 두고 새로 만들지 않게)
// 브라우저(CSSOM)로 읽혀 중첩을 펼친 뒤 본다 (cssom-same.js 와 같은 방식).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const cur = path.join(__dirname, '..', 'roll20-layout2-allinone.user.js');
const blocks = f => { const src = fs.readFileSync(f, 'utf8'), out = [], re = /const CORE_CSS = `|addCss\(`/g; let m;
  const tokens = (src.match(/const AIO_TOKENS = `([^`]*)`/) || [])[1] || '';
  while ((m = re.exec(src))) { const s = m.index + m[0].length; out.push(src.slice(s, src.indexOf('`', s)).replace('${AIO_TOKENS}', tokens).replace(/\$\{[^}]*\}/g, 'X')); } return out.join('\n'); };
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
  // 늘면 안 되는 수 (2026-12-17 v1.139.3 정리 뒤). 남은 것은 단추가 아니라 다른 부품이다:
  //   단추 7 — 목차 접기 손잡이(.tsw) · 빠른 찾기 결과 묶음 머리줄(.qf-bh) · 장면 고르기 안내 띠(#r20-scb) · 일괄 편집기 체크 칸(.r20be-cb · cb2 한 규칙)
  //            · 카드 그림 칸(.r20be-thumb) · 파트 목록(넓을 때 목록 줄 · 좁을 때 칩 — 규칙 2개)
  //   높이 밖 25 — 글 줄 · 머리줄 · 썸네일 · 글칸(textarea) · 이모지 칸 · 구분선처럼 내용 높이를 따르는 것 (단추 · 입력칸은 0)
  const LIMIT = { fs: 0, hoff: 25, hraw: 0, radius: 0, color: 0, ring: 0, btn: 7 };
  const bad = [];
  const show = (key, title, list, f) => {
    if (CHECK) { if (list.length > LIMIT[key]) bad.push(`✗ ${title}: ${list.length} > ${LIMIT[key]}\n` + list.map(r => '    ' + (r.ctx || '') + r.sel + '  →  ' + f(r)).join('\n')); else console.log(`${title}: ${list.length}`); return; }
    console.log(`\n== ${title}: ${list.length}`); list.forEach(r => console.log('  ' + (r.ctx || '') + r.sel + '  →  ' + f(r)));
  };
  const get = (r, k) => (r.props.find(([x]) => x === k) || [])[1] || '';
  // 1) 단계 밖 값 (변수를 안 쓴 숫자)
  const FS_OK = [8, 9, 20, 21];
  show('fs', '글자 크기 숫자 (변수 아님 · 8 9 20 21 제외 · 0 은 글 숨기기)', fresh.filter(r => { const v = get(r, 'font-size'); return v && !v.includes('var(') && px(v).some(x => x && !FS_OK.includes(x)); }), r => get(r, 'font-size'));
  const H = ['height', 'min-height'];
  // 단추 · 줄만 본다: 공용 부품 정의(.aio-*) · 그림(svg · img · video · 썸네일) · 체크 · 슬라이더 · Roll20 덮어쓰기(body.r20xx-on …)는 빼고
  const NOT_CTRL = r => /\.aio-|^(html )?body\.|\b(svg|img|video)\b|input\[type="?(range|checkbox|radio)|\.th\b|-av\b|-thumb|\.cs-switch|:is\(x\)/.test(r.sel);
  show('hoff', '높이 숫자 22 · 26 · 30 밖 (단추 · 줄)', fresh.filter(r => !NOT_CTRL(r) && H.some(k => { const v = get(r, k); return v && !v.includes('var(') && px(v).some(x => x > 12 && x < 48 && ![22, 26, 30].includes(x)); })), r => H.map(k => get(r, k) && `${k}:${get(r, k)}`).filter(Boolean).join(' '));
  show('hraw', '높이 숫자 22 · 26 · 30 (→ --aio-h-sm · --aio-h · --aio-h-lg)', fresh.filter(r => !NOT_CTRL(r) && H.some(k => { const v = get(r, k); return v && !v.includes('var(') && px(v).some(x => [22, 26, 30].includes(x)); })), r => H.map(k => get(r, k) && `${k}:${get(r, k)}`).filter(Boolean).join(' '));
  show('radius', '모서리 숫자 (→ --aio-r-sm · --aio-r · --aio-r-lg · --aio-r-pill)', fresh.filter(r => { const v = get(r, 'border-radius'); return v && !v.includes('var(') && !/^(0|50%|0px)$/.test(v); }), r => get(r, 'border-radius'));
  show('color', '직접 쓴 색 (변수 아님 · 변수 정의 :root 빼고)', fresh.filter(r => r.sel !== ':root' && r.props.some(([k, v]) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(v.replace(/var\([^)]*\)/g, '')))), r => r.props.filter(([k, v]) => /#[0-9a-f]{3,8}\b|rgba?\(/i.test(v.replace(/var\([^)]*\)/g, ''))).map(([k, v]) => `${k}:${v}`).join(' '));
  show('ring', '고리 · 띠를 직접 (→ --aio-ring-in · --aio-mark · --aio-drop-*)', fresh.filter(r => /inset 0 0 0 2px|inset 3px 0 0|inset 0 -2px 0/.test(get(r, 'box-shadow'))), r => get(r, 'box-shadow'));
  // 2) 공용 부품을 두고 단추 모양을 새로 (높이 · 안쪽 여백 · 테두리 · 모서리 · 바탕 · 손가락 중 4개 이상)
  //    테두리나 바탕이 있는 것만 (목록 줄처럼 글만 있는 줄은 뺀다). 0 · 없음 · 투명 · 물려받기처럼 '모양을 지우는' 값은 세지 않는다. 공용 부품(.aio-*) 규칙 · Roll20 단추 덮어쓰기(body.r20xx-on …)는 뺀다
  const BTN = ['height', 'padding-top', 'border-top-width', 'border-top-left-radius', 'background-color', 'cursor', 'font-size'];
  const real = v => v && !/^(0|0px|none|transparent|rgba\(0, 0, 0, 0\)|auto|inherit|initial|normal|default)$/.test(v);
  //    var() 가 든 줄임 속성(border: 1px solid var(--…))은 브라우저가 낱개 속성을 비워 두므로 줄임 속성 글에서 본다
  const SH = { 'padding-top': 'padding', 'border-top-width': 'border', 'border-top-left-radius': 'border-radius', 'background-color': 'background', 'font-size': 'font' };
  const has = (r, k) => real(get(r, k)) || (!get(r, k) && SH[k] && (r.decl.match(new RegExp('(?:^|; )' + SH[k] + ': ([^;]+)')) || [])[1]?.split(' ').some(real));
  const btnN = r => BTN.filter(k => has(r, k)).length;
  show('btn', '단추 모양을 따로 만든 규칙 (→ .aio-btn · .aio-ib · .aio-chip · .aio-seg 부터)', fresh.filter(r => (/button|btn/.test(r.sel) || get(r, 'cursor') === 'pointer' || /--aio-r-pill/.test(r.decl)) && !/\.aio-|^(html )?body\./.test(r.sel) && (has(r, 'border-top-width') || has(r, 'background-color')) && btnN(r) >= 4), r => btnN(r) + '개 속성');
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
