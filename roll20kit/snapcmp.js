// 화면 비교 (2026-12-19): node roll20kit/snapcmp.js <기준> <고친 판> [기준2] → 바이트가 다른 그림만 픽셀로 견줘, 눈에 띄게 다른 것(채널 차 > 96 인 픽셀이 있거나 크기가 다름)만 보고.
// C 가 있으면 A 또는 C 중 하나와 같으면 통과 (기준을 두 번 찍어 흔들림을 거른다)
const { chromium } = require('playwright'), fs = require('fs'); const [, , A, B, C] = process.argv;
(async () => { const br = await chromium.launch(); const p = await br.newPage();
  const cmp = (a, c) => p.evaluate(async ([a, c]) => { if (a === 'UNSTABLE' || c === 'UNSTABLE') return { unstable: 1 };
    const load = s => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = 'data:image/png;base64,' + s; });
    const [x, y] = await Promise.all([load(a), load(c)]); if (x.width !== y.width) return { size: `${x.width}x${x.height}/${y.width}x${y.height}` };
    const H = Math.min(x.height, y.height), T = x.height > y.height ? x : y;   // 높이만 다르면: 겹친 위쪽은 같고 남는 아래가 빈 흰 칸인지
    const cv2 = (n, h) => { const k = document.createElement('canvas'); k.width = n.width; k.height = h; const g = k.getContext('2d'); g.drawImage(n, 0, 0); return g.getImageData(0, 0, n.width, h).data; };
    const cv = n => cv2(n, H);
    if (x.height !== y.height) { const t = cv2(T, T.height); let blank = true; const W4 = T.width * 4, s0 = H * W4; for (let i = s0; i < t.length; i++) if (Math.abs(t[i] - t[s0 + (i - s0) % W4]) > 8) { blank = false; break; } if (!blank) return { size: `${x.width}x${x.height}/${y.width}x${y.height}` }; }
    const d1 = cv(x), d2 = cv(y); let big = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let i = 0; i < d1.length; i += 4) { const dd = Math.max(Math.abs(d1[i] - d2[i]), Math.abs(d1[i + 1] - d2[i + 1]), Math.abs(d1[i + 2] - d2[i + 2])); if (dd > 96) { big++; const px = (i / 4) % x.width, py = Math.floor(i / 4 / x.width); x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py); } }
    return big ? { big, box: [x0, y0, x1, y1] } : null; }, [a, c]);
  const rd = f => { const b = fs.readFileSync(f); return b.toString() === 'UNSTABLE' ? 'UNSTABLE' : b.toString('base64'); };
  const files = fs.readdirSync(A).filter(f => f.endsWith('.png')); const bad = [];
  for (const f of files) { if (!fs.existsSync(`${B}/${f}`)) { bad.push(f + ' missing'); continue; }
    const b = fs.readFileSync(`${B}/${f}`); if (b.equals(fs.readFileSync(`${A}/${f}`)) || (C && fs.existsSync(`${C}/${f}`) && b.equals(fs.readFileSync(`${C}/${f}`)))) continue;
    let r = await cmp(rd(`${A}/${f}`), rd(`${B}/${f}`)); if (r && C && fs.existsSync(`${C}/${f}`)) { const r2 = await cmp(rd(`${C}/${f}`), rd(`${B}/${f}`)); if (!r2) r = null; }
    if (r) bad.push(f + ' ' + JSON.stringify(r)); }
  console.log(`${B.split('/').pop()}: ${files.length} shots, ${bad.length} differ${bad.length ? '\n  ' + bad.join('\n  ') : ''}`); await br.close(); })();
