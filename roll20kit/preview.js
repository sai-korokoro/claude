// 빈 시트 미리보기 png: view.js 가 만든 페이지의 시트 iframe 을 내용 높이만큼 · 폭 870px · 배율 1 로 찍는다 (2026-12-06 — 그 전 미리보기와 픽셀까지 같음)
//   node roll20kit/view.js <시트 폴더> /tmp/v.html && node roll20kit/preview.js /tmp/v.html <시트 폴더>/<이름>.png
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [, , view, out] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  await p.setContent('<!doctype html>' + fs.readFileSync(view, 'utf8'), { waitUntil: 'load' }); await p.waitForTimeout(1500);
  const h = await p.$eval('iframe', f => Math.ceil(f.contentDocument.querySelector('.charsheet').getBoundingClientRect().bottom) + 12);     // 예전 미리보기와 같은 아래 여백
  await p.$eval('iframe', (f, h) => { f.style.height = h + 'px'; f.closest('.frame-wrap').style.maxHeight = 'none'; }, h); await p.waitForTimeout(500);
  await (await p.$('iframe')).screenshot({ path: out });
  console.log(out, h); await b.close();
})();
