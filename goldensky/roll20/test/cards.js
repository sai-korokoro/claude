// 채팅 카드 보기 · 넘침 검사 (가상 Roll20): node goldensky/roll20/test/cards.js [그림을 둘 폴더]
const { chromium } = require('playwright'), { execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '../../..'); let pass = 0, fail = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); ok ? pass++ : fail++; if (!ok) console.log('FAIL', n, JSON.stringify(a), '≠', JSON.stringify(b)); };
const WANT = {
  ko: ['단풍|판정|아이|3 + 마음 2 5', '단풍|판정|아이|3 − 마음 1 2', '단풍|판정|아이|마음 6 / 9 부족', '단풍|특기|여우불|신비 12 − 2 10', '단풍|특기|비 부르기|신비 10 − 8 2', '단풍|특기|꼬리 흔들기|신비 2 / 4 부족', '단풍|막간|신비|2 + 12 14', '단풍|막간|마음|6 + 10 16'],
  en: ['Maple|Check|Child|3 + Feelings 2 5', 'Maple|Check|Child|3 − Feelings 1 2', 'Maple|Check|Child|Feelings 6 / 9 not enough', 'Maple|Power|Foxfire|Wonder 12 − 2 10', 'Maple|Power|Call Rain|Wonder 10 − 8 2', 'Maple|Power|Tail Wag|Wonder 2 / 4 not enough', 'Maple|Interlude|Wonder|2 + 12 14', 'Maple|Interlude|Feelings|6 + 10 16'],
};
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), b = await chromium.launch();
  await Promise.all(['ko', 'en'].flatMap(lang => [false, true].map(async dark => {
    const id = lang + (dark ? '-dark' : ''), dir = path.join(tmp, id), out = path.join(tmp, id + '.html'); fs.cpSync(path.join(__dirname, '../sheet'), dir, { recursive: true });
    if (lang === 'ko') fs.copyFileSync(path.join(__dirname, 'ko.json'), path.join(dir, 'translation.json'));
    execFileSync('node', [path.join(root, 'roll20kit/view.js'), dir, out, path.join(__dirname, 'samples.json')]);
    fs.writeFileSync(out, `<!doctype html><html data-theme="${dark ? 'dark' : 'light'}"><meta charset=utf-8>` + fs.readFileSync(out, 'utf8'));
    const p = await b.newPage({ viewport: { width: 1300, height: 1900 }, deviceScaleFactor: 2 }); p.setDefaultTimeout(8000); p.on('pageerror', e => eq('오류 ' + id, e.message, ''));
    await p.goto('file://' + out, { waitUntil: 'networkidle' }); await p.addStyleTag({ content: '.frame-wrap,#textchat{max-height:none!important}' });
    await p.selectOption('#who', { index: lang === 'ko' ? 1 : 2 }); await p.setChecked('#dark', dark); await p.waitForTimeout(600);
    let n = 0;
    const press = async (sel, ans) => { await (await (await p.$('#sheet')).contentFrame()).click(sel); if (ans !== undefined) { await p.fill('.q .qi', ans); await p.click('.q [data-ok]'); } n++; await p.waitForFunction(n => document.querySelectorAll('#chat .message').length === n, n); await p.waitForTimeout(150); };
    for (const a of ['2', '-1', '9']) await press('[name=act_checkchild]', a);
    await press('.repitem:nth-child(1) [name=act_usepower]'); await press('.repitem:nth-child(2) [name=act_useadditional]'); await press('.repitem:nth-child(2) [name=act_usepower]');
    await press('[name=act_pourwonder]'); await press('[name=act_pourfeelings]');
    const flat = await p.$$eval('#chat .sheet-card', a => a.map(c => [...c.querySelectorAll('.sheet-hd b,.sheet-hd span,.sheet-tt')].map(x => x.textContent.trim()).join('|') + '|' + [...c.querySelector('.sheet-bd').children].map(x => x.textContent.trim()).join(' ')));
    eq('카드 글 ' + id, flat, WANT[lang]);
    // 폭 220~300px 에서 카드 밖으로 나가는 글이 없는지, 안 풀린 틀이 남지 않는지
    for (const w of [220, 270, 300]) eq(`넘침 ${id} ${w}`, await p.$$eval('#chat .sheet-card', (a, w) => a.flatMap(c => { c.parentElement.style.width = w + 'px'; const R = c.getBoundingClientRect(), o = [...c.querySelectorAll('*')].filter(e => { const q = e.getBoundingClientRect(); return q.right > R.right + 1 || q.left < R.left - 1; }).map(e => e.className); c.parentElement.style.width = ''; return o; }), w), []);
    eq('남은 틀 ' + id, await p.$eval('#chat', c => /\{\{|\}\}|NaN|undefined|computed/.test(c.textContent)), false);
    if (process.argv[2]) await (await p.$('#textchat')).screenshot({ path: path.join(process.argv[2], `card-${id}.png`) });
  })));
  await b.close(); fs.rmSync(tmp, { recursive: true }); console.log(`카드 통과 ${pass} · 실패 ${fail}`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
