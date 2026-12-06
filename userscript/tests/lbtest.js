// 채팅 아카이브 페이지 로그 백업 창 (v1.125.4 정리 G: 공용 이름표 AIO_TOKENS 를 같이 쓴다) — 창이 뜨고 모양이 이름표 값으로 칠해지는지
// SNAP=1 이면 창 안 모든 요소의 계산된 모양을 JSON 으로 찍는다 (정리 전 · 뒤 견주기용)
const { chromium } = require('playwright'); const fs = require('fs');
const us = fs.readFileSync(process.env.US || require('path').join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  const ok = (name, cond) => console.log((cond ? '✓ ' : '✗ ') + name);
  await p.route('**/campaigns/chatarchive/**', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><head><meta charset="utf-8"></head><body><div class="content">'
    + '<div class="message general"><span class="by">GM:</span> 안녕</div><div class="message general"><span class="by">렌:</span> <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" class="avatar"> 반가워</div><div class="message emote">손을 흔든다</div>'
    + '</div></body></html>' }));
  await p.goto('http://127.0.0.1:8766/campaigns/chatarchive/123/');
  await p.addScriptTag({ content: us }); await p.waitForTimeout(300);
  ok('floating button on the archive page', !!(await p.$('#custom-logbak-toggle')));
  await p.click('#custom-logbak-toggle'); await p.waitForTimeout(300);
  ok('log backup window opens', await p.$eval('#r20-logbak', e => !e.hidden && e.getBoundingClientRect().width > 100).catch(() => false));
  const look = await p.evaluate(() => { const w = document.getElementById('r20-logbak'), cs = getComputedStyle(w); return { bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, font: cs.fontSize, z: cs.zIndex, accent: getComputedStyle(document.documentElement).getPropertyValue('--aio-accent').trim() }; });
  console.log('look:', JSON.stringify(look));
  ok('tokens are on the archive page and the window uses them', look.accent === '#e10085' && look.bg === 'rgb(255, 255, 255)' && look.radius === '8px' && look.font === '12px' && look.z === '10006');
  if (process.env.SNAP) {
    const props = ['display', 'width', 'height', 'margin', 'padding', 'border-top', 'border-left', 'border-radius', 'background-color', 'color', 'font', 'box-shadow', 'outline', 'opacity', 'z-index', 'gap'];
    fs.writeFileSync(process.env.SNAP, JSON.stringify(await p.evaluate(props => [...document.querySelectorAll('#r20-logbak, #r20-logbak *, #custom-logbak-toggle')].map((e, i) => i + ' ' + e.tagName + '.' + e.className + ' ' + props.map(k => getComputedStyle(e).getPropertyValue(k)).join(' | ')), props), null, 1));
  }
  console.log('errors:', JSON.stringify(errs));
  await b.close();
})();
