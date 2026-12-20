// 시트 화면 찍기 (정리 전후 픽셀 비교용 · 2026-12-19): node roll20kit/snap.js <시트> <출력 폴더>  → 비교는 snapcmp.js
// 가상 Roll20(view.js)에서 반복 줄 두 개씩 넣고 찍는다. 같은 판을 두 번 찍어(기준 둘) 흔들리는 그림을 거른 뒤 고친 판과 견준다
// 기본 · 다크 · select/라디오 바꿔 가며 · 체크(짝 · 홀 · 모두) · 편집 모드 · 채팅 카드(난수 고정)
const { chromium } = require('playwright'), fs = require('fs'), { execFileSync } = require('child_process');
const [, , n, out] = process.argv, ROOT = require('path').join(__dirname, '..'), dir = `${ROOT}/${n}/roll20/sheet`;
if (!n || !out) { console.error('쓰는 법: node roll20kit/snap.js <시트> <출력 폴더>'); process.exit(2); }
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const vh = `${out}/view.html`; execFileSync('node', [require('path').join(__dirname, 'view.js'), dir, vh], { stdio: 'pipe' });
const SEED = `Math.random = () => (window.top.__r ?? 0.5);`;   // 주사위 눈 고정 (난수를 쓰는 차례가 매번 달라도 같은 그림)
(async () => {
  const b = await chromium.launch();
  const open = async () => { const p = await b.newPage({ viewport: { width: 1400, height: 1200 } }); await p.addInitScript(SEED); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.setContent('<!doctype html>' + fs.readFileSync(vh, 'utf8'), { waitUntil: 'networkidle' });
    await p.evaluate(SEED);   // setContent 는 init script 가 안 돌아서 직접
    await p.addStyleTag({ content: '.frame-wrap{max-height:none!important;overflow:visible!important}#textchat{max-height:none!important}.tstamp{visibility:hidden}' });
    await p.waitForTimeout(800); const fr = await (await p.$('#sheet')).contentFrame(); await fr.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); return [p, fr]; };
  let [p, fr] = await open(); let k = 0;
  const shot = async name => { await p.waitForTimeout(450); const h = await fr.evaluate(() => Math.min(Math.ceil(document.querySelector('.charsheet').getBoundingClientRect().height) + 20, 12000));   // 시트 밖으로 넘친 것(가짜 스크롤 높이)은 빼고
    await p.evaluate(h => { document.querySelector('#sheet').style.height = h + 'px'; }, h); await p.waitForTimeout(60);
    const el = await p.$('#sheet'), file = `${out}/${String(k++).padStart(3, '0')}-${name}.png`;
    try { await el.screenshot({ path: file, timeout: 8000 }); } catch (e) { try { const bb = await el.boundingBox(); await p.setViewportSize({ width: 1400, height: Math.min(Math.ceil(bb.y + bb.height) + 10, 9000) }); await p.screenshot({ path: file, clip: { x: bb.x, y: bb.y, width: bb.width, height: Math.min(bb.height, 8900 - bb.y) } }); } catch (e2) { fs.writeFileSync(file, 'UNSTABLE'); } await p.setViewportSize({ width: 1400, height: 1200 }); } };   // 크기가 계속 바뀌는 칸이 있으면 그 자리 그대로
  await p.waitForTimeout(1000);   // sheet:opened 워커가 기본 줄을 다 넣은 뒤에
  await fr.evaluate(() => document.querySelectorAll('.repcontrol_add').forEach(x => { x.click(); x.click(); })); await p.waitForTimeout(900);
  await shot('default');
  await fr.evaluate(() => document.body.classList.add('sheet-darkmode')); await shot('dark'); await fr.evaluate(() => document.body.classList.remove('sheet-darkmode'));
  const ctl = await fr.evaluate(() => { const o = []; document.querySelectorAll('select').forEach((s, i) => { if (!s.closest('.repitem') && s.options.length <= 8) for (let j = 0; j < s.options.length; j++) o.push(['s', i, j]); });
    const seen = new Set(); document.querySelectorAll('input[type=radio]').forEach((r, i) => { if (r.closest('.repitem') && seen.has(r.name)) return; o.push(['r', i]); seen.add(r.name); }); return o.slice(0, 60); });
  for (const c of ctl) { await fr.evaluate(([t, i, j]) => { if (t === 's') { const s = document.querySelectorAll('select')[i]; s.selectedIndex = j; s.dispatchEvent(new Event('change', { bubbles: true })); } else document.querySelectorAll('input[type=radio]')[i].click(); }, c); await shot(c.join('')); }
  for (const o of [0, 1, 2]) { await fr.evaluate(o => document.querySelectorAll('input[type=checkbox]').forEach((c, i) => { const w = o === 2 || i % 2 === o; if (c.checked !== w) c.click(); }), o); await p.waitForTimeout(1500); await shot('chk' + o); }
  await fr.evaluate(() => document.body.classList.add('sheet-darkmode')); await shot('chk-dark'); await fr.evaluate(() => document.body.classList.remove('sheet-darkmode'));
  await fr.evaluate(() => document.querySelectorAll('.repcontrol_edit').forEach(c => c.click())); await shot('edit');
  await p.close();
  // 채팅 카드: 눈을 4 · 6 · 1 로 고정해 단추 앞쪽 몇 개를 눌러 본다 (묻는 창은 첫 답)
  for (const r of [0.5, 0.999, 0]) {
    [p, fr] = await open(); await p.evaluate(r => { window.__r = r; }, r);
    const btns = await fr.evaluate(() => [...document.querySelectorAll('button[type=action]')].map((x, i) => [i, x.getAttribute('name'), x.offsetParent !== null]).filter(x => x[2] && !/add|del|clear|reset|fix|copy/i.test(x[1])).map(x => x[0]));
    const pick = btns.filter((_, i) => i % Math.max(1, Math.floor(btns.length / 10)) === 0).slice(0, 10);
    for (const i of pick) { await fr.evaluate(i => document.querySelectorAll('button[type=action]')[i].click(), i);
      for (let t = 0; t < 6; t++) { await p.waitForTimeout(350); const q = await p.$('.q [data-i], .q [data-ok]'); if (!q) break; await q.click(); } await p.waitForTimeout(300); }
    await p.waitForTimeout(600); await (await p.$('#chat')).screenshot({ path: `${out}/${String(k++).padStart(3, '0')}-chat${r}.png` }); await p.close(); }
  await b.close(); console.log(`${n}: ${k} shots`);
})().catch(e => { console.error(n, e.message); process.exit(1); });
