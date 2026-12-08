// 원형 칸 배경의 오망성 원진 그림 (목업 32판과 같은 모양) → sheet/images/sigil.png
// CSS 에 data: 그림을 넣으면 Roll20 채팅 카드 CSS 가 빠지므로 PNG 로 만들어 images/ 에 둔다 (LESSONS 1장).
// 중간 회색 선 · 투명 바탕 한 장으로 밝은 · 어두운 화면 공용 (CSS 에서 opacity 로 연하게). 1600×460 (= 800×230 의 2배)
//   node magicalogia/roll20/src/sigil.js
const { chromium } = require('playwright'), path = require('path');
const rad = d => d * Math.PI / 180, f = n => n.toFixed(1);
function sigil(cx, cy, r, sw) {
  const pts = [0, 1, 2, 3, 4].map(k => [cx + r * 0.84 * Math.cos(rad(-90 + 72 * k)), cy + r * 0.84 * Math.sin(rad(-90 + 72 * k))]);
  const star = [0, 2, 4, 1, 3].map(i => pts[i]), inner = [0, 1, 2, 3, 4].map(k => [cx + r * 0.26 * Math.cos(rad(90 + 72 * k)), cy + r * 0.26 * Math.sin(rad(90 + 72 * k))]);
  const d = 'M' + star.map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + 'Z', di = 'M' + inner.map(p => f(p[0]) + ' ' + f(p[1])).join(' L') + 'Z';
  let ticks = ''; for (let a = 0; a < 360; a += 15) ticks += `<path d="M${f(cx + r * 0.9 * Math.cos(rad(a)))} ${f(cy + r * 0.9 * Math.sin(rad(a)))}L${f(cx + r * Math.cos(rad(a)))} ${f(cy + r * Math.sin(rad(a)))}"/>`;
  return `<g stroke-width="${sw}"><circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${f(r * 0.9)}"/>${ticks}<path d="${d}" stroke-linejoin="round"/><path d="${di}"/></g>`;
}
const big = [[170, 92], [400, 92], [630, 92]], small = [[58, 168], [285, 178], [515, 178], [742, 168]];
const links = [[small[0], big[0]], [big[0], small[1]], [small[1], big[1]], [big[1], small[2]], [small[2], big[2]], [big[2], small[3]], [big[0], big[1]], [big[1], big[2]]]
  .map(([a, b]) => `<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 230" width="1600" height="460" fill="none" stroke="#808080"><g stroke-width="1.5">${links}</g>`
  + big.map(([x, y]) => sigil(x, y, 74, 2.2)).join('') + small.map(([x, y]) => sigil(x, y, 46, 1.8)).join('') + '</svg>';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 460 } });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const out = path.join(__dirname, '../sheet/images/sigil.png');
  await p.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: 1600, height: 460 } });
  await b.close(); console.log('wrote', out);
})();
