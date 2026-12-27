// 워커 부하 보기 (2026-12-21): 시트를 열 때 · 칸 하나를 바꿀 때 · 단추를 누를 때 워커가 얼마나 일하는지 센다
//   node roll20kit/workerload.js [시트 …]     (없으면 sheet.json 이 있는 시트 전부)
// r20sim(시트 테스트가 쓰는 Roll20 흉내)과 같은 방식으로 돌리되 getAttrs · setAttrs · 이벤트를 센다.
// 실제 Roll20 에서 버벅임은 대개 ① setAttrs 를 여러 번 나눠 부름(부를 때마다 저장 · 동기화) ② 워커가 바꾼 값이 또 다른 바뀜 이벤트를 부르는 사슬
// ③ 끝없이 서로 부르는 고리 — 이 셋을 본다. 시간(ms)은 이 컴퓨터 기준이라 참고만.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');
const { parseSheet } = require(path.join(ROOT, 'bloodmoon/roll20/test/r20sim.js'));
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(ROOT).filter(n => fs.existsSync(`${ROOT}/${n}/roll20/sheet/sheet.json`));
const LIMIT = 20000;        // 한 동작에 일이 이만큼 넘게 쌓이면 끝없는 고리로 본다

function sim(html) {
  const { worker, defaults, repDefaults } = parseSheet(html);
  const attrs = new Map(), handlers = [];
  let queue = Promise.resolve(), seq = 0, work = 0, stuck = false;
  const c = { h: 0, g: 0, s: 0, k: 0, kc: 0, chain: 0, roll: 0, errors: [] };
  const REP = /^repeating_([a-z0-9]+)_([^_]+)_(.+)$/i;
  const def = k => { const m = k.match(REP); if (m) return repDefaults[m[1].toLowerCase()]?.[m[3].toLowerCase()] ?? ''; return defaults[k] ?? ''; };
  const get = k => { k = k.toLowerCase(); return attrs.has(k) ? attrs.get(k) : def(k); };
  const later = fn => { if (++work > LIMIT) { stuck = true; return; } queue = queue.then(() => new Promise(r => setTimeout(() => { try { fn(); } catch (e) { c.errors.push(String(e.message || e).slice(0, 120)); } r(); }, 0))); };
  const fire = (name, info) => handlers.forEach(([ev, cb]) => { if (ev.split(/\s+/).map(s => s.toLowerCase()).includes(name.toLowerCase())) later(() => { c.h++; cb(info); }); });
  const changed = (k, prev, val, src) => {
    const m = k.match(REP), info = { sourceAttribute: k, sourceType: src, previousValue: prev, newValue: val, triggerName: `change:${k}` };
    fire(`change:${k}`, info);
    if (m) { fire(`change:repeating_${m[1]}:${m[3]}`, info); fire(`change:repeating_${m[1]}`, info); }
  };
  const api = {
    on: (ev, cb) => handlers.push([ev, cb]),
    getAttrs: (ns, cb) => { c.g++; later(() => cb(Object.fromEntries(ns.map(n => [n, String(get(n))])))); },
    setAttrs: (obj, o, cb) => {
      if (typeof o === 'function') { cb = o; o = {}; }
      c.s++;
      later(() => {
        Object.entries(obj).forEach(([k, v]) => { const key = k.toLowerCase(), prev = get(key); attrs.set(key, v); c.k++; if (String(prev) !== String(v)) c.kc++;
          if (!(o && o.silent) && String(prev) !== String(v)) { c.chain++; changed(key, prev, v, 'sheetworker'); } });
        if (cb) later(cb);
      });
    },
    getSectionIDs: (sec, cb) => later(() => { const ids = []; for (const k of attrs.keys()) { const m = k.match(REP); if (m && m[1] === sec.toLowerCase() && !ids.includes(m[2])) ids.push(m[2]); } cb(ids); }),
    generateRowID: () => '-wl' + (++seq).toString(36).padStart(4, '0'),
    removeRepeatingRow: row => later(() => { for (const k of [...attrs.keys()]) if (k.startsWith(row.toLowerCase() + '_')) attrs.delete(k); }),
    startRoll: (macro, cb) => { c.roll++; later(() => { const results = {}; for (const m of macro.matchAll(/\{\{([a-z0-9_]+)=\[\[([\s\S]*?)\]\]\}\}/gi)) results[m[1]] = { result: 1, dice: [1], expression: m[2] }; cb({ rollId: 'r' + c.roll, results }); }); },
    getTranslationByKey: k => k,
    finishRoll: () => {}, console: { log() {}, warn() {}, error() {} },
  };
  vm.createContext(api); vm.runInContext(worker, api);
  const settle = async () => { let q; do { q = queue; await q; } while (q !== queue && !stuck); };
  // 한 동작을 재기: 센 값을 비우고 → 동작 → 다 끝날 때까지
  const measure = async fn => { Object.assign(c, { h: 0, g: 0, s: 0, k: 0, kc: 0, chain: 0, roll: 0, errors: [] }); work = 0; stuck = false; const t = process.hrtime.bigint(); fn(); await settle(); return { ...c, ms: Number(process.hrtime.bigint() - t) / 1e6, stuck }; };
  return { handlers, defaults, repDefaults, attrs, get, fire, changed, measure,
    set: (k, v) => { const key = k.toLowerCase(), prev = get(key); attrs.set(key, String(v)); if (String(prev) !== String(v)) changed(key, prev, String(v), 'player'); } };
}

(async () => {
  for (const n of names) {
    const meta = JSON.parse(fs.readFileSync(`${ROOT}/${n}/roll20/sheet/sheet.json`, 'utf8'));
    const html = fs.readFileSync(`${ROOT}/${n}/roll20/sheet/${meta.html}`, 'utf8');
    const S = sim(html), rows = [];
    const add = (what, r) => rows.push({ what, ...r });
    add('시트 처음 열기', await S.measure(() => S.fire('sheet:opened', { triggerName: 'sheet:opened' })));
    add('시트 다시 열기', await S.measure(() => S.fire('sheet:opened', { triggerName: 'sheet:opened' })));
    // 바뀜 이벤트가 걸린 칸마다 값 하나 바꾸기 (숫자 칸은 +1, 체크는 뒤집기, 글은 'x')
    const evs = new Set(S.handlers.flatMap(([ev]) => ev.split(/\s+/)).map(e => e.toLowerCase()));
    const plain = [...evs].filter(e => e.startsWith('change:') && !e.includes('repeating_')).map(e => e.slice(7));
    for (const a of plain) {
      const cur = String(S.get(a)), v = /^-?\d+$/.test(cur) ? String(+cur + 1) : cur === '1' || cur === 'on' ? '0' : cur === '0' ? '1' : cur + 'x';
      add('칸 ' + a, await S.measure(() => S.set(a, v)));
    }
    // 반복 줄: 섹션마다 줄 하나 넣고 칸 하나 바꾸기
    for (const sec of new Set([...evs].map(e => (e.match(/^change:repeating_([a-z0-9]+)/) || [])[1]).filter(Boolean))) {
      const f = Object.keys(S.repDefaults[sec] || {})[0] || 'name', id = '-row' + sec;
      add(`반복 줄 ${sec}.${f}`, await S.measure(() => S.set(`repeating_${sec}_${id}_${f}`, '1')));
    }
    // 단추 (반복 줄 단추는 뺀다)
    for (const e of [...evs].filter(e => e.startsWith('clicked:') && !e.includes('repeating_') && !e.includes('${')))
      add('단추 ' + e.slice(8), await S.measure(() => S.fire(e, { triggerName: e })));
    // 보고: 무거운 것 위주
    const bad = rows.filter(r => r.stuck || r.errors.length || r.s > 6 || r.chain > 30 || r.h > 40);
    const top = [...rows].sort((a, b) => b.s * 10 + b.chain - (a.s * 10 + a.chain))[0];
    const fmt = r => `${r.what}: 처리 ${r.h} · getAttrs ${r.g} · setAttrs ${r.s}(칸 ${r.k} · 값이 바뀐 칸 ${r.kc}) · 사슬 ${r.chain}${r.roll ? ' · 굴림 ' + r.roll : ''} · ${r.ms.toFixed(1)}ms${r.stuck ? ' · ⚠ 끝없는 고리?' : ''}${r.errors.length ? ' · 오류 ' + r.errors[0] : ''}`;
    console.log(`== ${n}: 동작 ${rows.length}개 · 걸린 것 ${bad.length}개`);
    console.log('   ' + fmt(rows[0])); console.log('   ' + fmt(rows[1]));
    console.log('   가장 무거움 → ' + fmt(top));
    bad.forEach(r => console.log('   ⚠ ' + fmt(r)));
  }
})();
