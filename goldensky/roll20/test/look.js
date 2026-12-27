// 넘침 · 잘림 · 겹침 검사 (가상 Roll20): node goldensky/roll20/test/look.js [화면 그림을 둘 폴더]
// 한국어 · 영어 × 밝은 · 어두운 × 견본(빈 시트 · 목업 값 · 긴 글) × 폭 480~1600 · 배율 50~200%
// 한국어는 시험할 때만 test/ko.json 으로 바꾼다 (Roll20 은 번역을 Crowdin 으로만 받는다)
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '../../..'), sheet = path.join(__dirname, '../sheet'), shots = process.argv[2];
const ko = JSON.parse(fs.readFileSync(path.join(__dirname, 'ko.json'), 'utf8'));
const WIDTHS = [480, 640, 800, 840, 870, 1000, 1200, 1400, 1600], ZOOMS = [0.5, 0.75, 1.25, 1.5, 2];
// Roll20 처럼 data-i18n 은 글을, data-i18n-속성 은 그 속성을 바꾼다
const toKo = h => h.replace(/(<(\w+)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>)[^<]*(?=<\/\2>)/g, (a, open, tag, k) => open + ko[k])
  .replace(/\b(title|placeholder)="[^"]*" data-i18n-\1="([^"]+)"/g, (a, at, k) => `${at}="${ko[k]}" data-i18n-${at}="${k}"`);
function page(lang, tmp) {
  const dir = path.join(tmp, lang); fs.cpSync(sheet, dir, { recursive: true });
  const f = path.join(dir, 'goldenskystories.html'); if (lang === 'ko') fs.writeFileSync(f, toKo(fs.readFileSync(f, 'utf8')));
  const out = path.join(tmp, lang + '.html');
  execFileSync('node', [path.join(root, 'roll20kit/view.js'), dir, out, path.join(__dirname, 'samples.json')]);
  let h = fs.readFileSync(out, 'utf8'); const mark = '<div class="charsheet">'; if (h.split(mark).length !== 2) throw new Error('view.js 의 charsheet 자리가 바뀜');
  fs.writeFileSync(out, '<!doctype html><meta charset=utf-8>' + h.replace(mark, `<div class="charsheet lang-${lang}">`)); return out;
}
const inspect = () => {
  const gs = document.querySelector('.gs'), z = gs.getBoundingClientRect().width / gs.offsetWidth, bad = [], T = 1.2 * z;
  const vis = e => e.checkVisibility({ visibilityProperty: true, opacityProperty: false }) && !e.closest('.vh') && e.getClientRects().length;
  const nm = e => (e.getAttribute('name') || '') + '.' + e.className + ':' + (e.value || e.textContent || '').trim().slice(0, 14);
  const G = gs.getBoundingClientRect();
  // 1. 잘림: 입력칸 · 이름표의 글이 칸보다 크다. 2. 넘침: 시트나 상자 밖으로 나간다
  const items = [];
  gs.querySelectorAll('input:not([type=hidden]),textarea,button,span:not(.mir),b,p').forEach(e => {
    if (!vis(e)) return; const s = getComputedStyle(e);
    if (e.matches('input[type=text],input[type=number],textarea') && (e.scrollWidth > e.clientWidth + 1 || e.tagName === 'TEXTAREA' && e.scrollHeight > e.clientHeight + 1)) bad.push('잘림 ' + nm(e));
    const r = e.getBoundingClientRect(), box = e.matches('.leaf') ? null : e.closest('.bx,.pill');
    if (r.left < G.left - T || r.right > G.right + T || r.top < G.top - T || r.bottom > G.bottom + T) bad.push('시트 밖 ' + nm(e));
    if (box) { const b = box.getBoundingClientRect(); if (r.left < b.left - T || r.right > b.right + T || r.top < b.top - T || r.bottom > b.bottom + T) bad.push('상자 밖 ' + nm(e)); }
    let q = r;
    if (e.matches('span,b,p')) {           // 글은 실제로 그려진 자리로 견준다
      if (![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) return;
      const g = document.createRange(); g.selectNodeContents(e); q = g.getBoundingClientRect();
      if (s.display !== 'inline') q = { left: q.left, right: q.right, top: r.top, bottom: r.bottom, width: q.width, height: r.height };   // 세로는 줄 상자로 (글꼴의 위아래 여백은 빼고)
      const pr = e.parentElement.getBoundingClientRect();
      if (s.display !== 'inline' && (q.left < r.left - T || q.right > r.right + T)) bad.push('글 넘침 ' + nm(e));
      if (q.left < pr.left - T && !e.matches('.leaf') || q.right > pr.right + T && !e.matches('.leaf')) bad.push('글이 부모 밖 ' + nm(e));
    }
    if (q.width && q.height) items.push([e, q]);
  });
  // 3. 겹침: 서로 품지 않은 글 · 칸 · 단추의 자리가 겹친다
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const [a, A] = items[i], [b, B] = items[j]; if (a.contains(b) || b.contains(a) || a.closest('.st') && a.closest('.st') === b.closest('.st')) continue;
    if (Math.min(A.right, B.right) - Math.max(A.left, B.left) > T && Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top) > T) bad.push(`겹침 ${nm(a)} × ${nm(b)}`);
  }
  return { bad, n: items.length };
};
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), b = await chromium.launch(), fails = new Map(); let views = 0, seen = 0;
  const fail = (w, x) => { if (!fails.has(x)) fails.set(x, []); fails.get(x).push(w); };
  await Promise.all(['en', 'ko'].map(async lang => {
    const p = await b.newPage({ viewport: { width: 1300, height: 1000 }, deviceScaleFactor: 2 });
    p.on('pageerror', e => fail(lang, '오류: ' + e.message));
    await p.goto('file://' + page(lang, tmp), { waitUntil: 'networkidle' });
    await p.addStyleTag({ content: '.frame-wrap{max-height:none!important;max-width:none!important;overflow:visible!important}.win{max-width:none!important}' });
    const names = await p.$$eval('#who option', o => o.map(x => x.textContent));
    for (const dark of [false, true]) for (let i = 0; i < names.length; i++) {
      await p.setChecked('#dark', dark); await p.selectOption('#who', { index: i }); await p.waitForTimeout(500);
      const f = await (await p.$('#sheet')).contentFrame();
      const fonts = await f.evaluate(async () => { const o = []; for (const x of ['24px "Yeon Sung"', '700 14px "Noto Sans KR"']) if (!(await document.fonts.load(x, '가A')).length) o.push(x); await document.fonts.ready; return o; });
      if (fonts.length) fail(lang, '글꼴이 안 실림 ' + fonts);
      const look = async (w, z) => { await p.$eval('#sheet', (e, w) => { e.style.width = w + 'px'; }, w); await f.evaluate(z => { document.documentElement.style.zoom = z; }, z); await p.waitForTimeout(40);
        const r = await f.evaluate(inspect); views++; seen += r.n; r.bad.forEach(x => fail(`${lang} ${dark ? '어두운' : '밝은'} ${names[i]} ${w}px ×${z}`, x)); };
      for (const w of WIDTHS) await look(w, 1);
      for (const z of ZOOMS) await look(870 * z, z);
      await look(870, 1); await p.waitForTimeout(100);
      if (shots) await (await f.$('.gs')).screenshot({ path: path.join(shots, `gs-${lang}-${dark ? 'dark' : 'light'}-${i}.png`) });
    }
    await p.close();
  }));
  await b.close(); fs.rmSync(tmp, { recursive: true });
  [...fails].slice(0, 60).forEach(([x, w]) => console.log('FAIL', x, `(${w.length}번, 예: ${w[0]})`));
  console.log(`화면 ${views}개 · 견준 칸 ${seen}개 · 어긋남 ${fails.size}가지`);
  process.exit(fails.size ? 1 : 0);
})();
