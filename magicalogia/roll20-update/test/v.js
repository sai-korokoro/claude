const fs=require('fs'),{chromium}=require('playwright'),C='/tmp/claude-0/s/352762774842/scratchpad/cmp/';
const M='/home/user/blood-moon-korean-/Magica_Logia/';
let src=fs.readFileSync('/home/user/claude/magicalogia/roll20-update/compare/shot.js','utf8');
// shot.js 의 준비 부분(기본 규칙 · 그림 대체 · 예시 값 · 카드 풀이)을 그대로 쓴다
src=src.slice(0,src.indexOf('(async()=>{const b=await'));
const load=(html,css)=>{const R=f=>f=='MagicaLogia.html'?html:f=='MagicaLogia.css'?css:fs.readFileSync(C+f,'utf8');return new Function('require','process','RR',src.replace(/R=f=>fs\.readFileSync\([^;]*?'utf8'\);/,'R=RR;')+';return{base,css,pics,sheet,V,T,tpl,render,pre,C}')(require,{argv:['','',C]},R)};
const O=load(fs.readFileSync(__dirname+'/old.html','utf8'),fs.readFileSync(C+'MagicaLogia.css','utf8')),N=load(fs.readFileSync(M+'MagicaLogia.html','utf8'),fs.readFileSync(M+'MagicaLogia.css','utf8'));
const KO={'duty-line':'의무','mp-unstable':'불안정',recover:'회복','soul-cost':'차감 마력',desire:'욕구'};
(async()=>{const b=await chromium.launch();
const open=async(L,w,ko)=>{const p=await b.newPage({viewport:{width:w,height:1400},deviceScaleFactor:2});await p.setContent(`<style>${L.base}</style><style>${L.css}</style><style>${L.pics}</style><div class="charsheet">${L.sheet}</div>`);
await p.evaluate(([T,V])=>{document.querySelectorAll('[data-i18n]').forEach(e=>{const v=T[e.dataset.i18n];if(v)e.textContent=v});for(const k in V){document.querySelector(`[name="attr_${k}"]`).value=V[k]}},[{...L.T,...(ko?KO:{})},L.V]);await p.evaluate(()=>document.fonts.ready);return p};
const rects=p=>p.evaluate(()=>{const c={},o={};document.querySelectorAll('.charsheet [name],.charsheet [data-i18n]').forEach(e=>{const n=(e.getAttribute('name')||e.dataset.i18n)+'/'+e.tagName+(e.type||'');const i=c[n]=(c[n]||0)+1,r=e.getBoundingClientRect();if(r.width&&r.height)o[n+'#'+i]=[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10)});return o});
await Promise.all([[870,1],[870,0],[380,1]].map(async([w,ko])=>{const A=await open(O,w,ko),B=await open(N,w,ko);
const x=await rects(A),y=await rects(B),mv=Object.keys(x).filter(k=>!y[k]||x[k].join()!=y[k].join());
console.log(w,ko?'한국어':'영어','칸',Object.keys(x).length,'움직임',mv.length,mv.map(k=>k+' '+x[k]+' → '+y[k]).join('\n   '));
for(const [o,n] of [['roll_mp','act_mpdecide'],['roll_rollsoul','act_rollsoul']])console.log('  단추',n,x[Object.keys(x).find(k=>k.startsWith(o+'/'))]+'',y[Object.keys(y).find(k=>k.startsWith(n+'/'))]+'');const sw=p=>p.evaluate(()=>document.documentElement.scrollWidth);console.log('  폭',await sw(A),await sw(B));
await B.screenshot({path:`${__dirname}/v/new_${w}_${ko}.png`});
if(w>800){await B.evaluate(()=>{const s=(n,v)=>document.querySelectorAll(`[name="attr_${n}"]`).forEach(e=>{e.setAttribute('value',v);if(e.type=='checkbox')e.checked=true});['status_03','status_04','status_05','scar_B','relation_relic_01'].forEach(n=>s(n,'1'))});
await B.screenshot({path:`${__dirname}/v/on_${w}_${ko}.png`,fullPage:true})}
}));
// 카드
const p=await b.newPage({viewport:{width:320,height:900},deviceScaleFactor:2});const bas=(n)=>({t:3+n,c:n==6?'fullcrit':n==1?'fullfail':''});const out=[];
const card=async(L,n,d,f)=>{await p.setContent(`<style>${L.base}body{font-size:13px;width:270px}.inlinerollresult{border:2px solid #fef68e;background:#fef68e;font-weight:bold;padding:0 3px}</style><style>${L.css}</style><div id="c" class="sheet-rolltemplate-${n}">${L.pre(L.render(L.tpl(n),d))}</div>`);await p.evaluate(T=>document.querySelectorAll('[data-i18n]').forEach(e=>{const v=T[e.dataset.i18n];if(v)e.textContent=v}),L.T);await p.evaluate(()=>document.fonts.ready);return p.locator('#c').screenshot(f?{path:__dirname+'/v/'+f}:{})};
for(const c of O.C)out.push((await card(O,c[2],c[3])).equals(await card(N,c[2],c[3])));console.log('카드 같음',out.filter(Boolean).length+'/'+out.length);
const base={name:'시라토리 유키',skillname:'마력 결정'};
await card(N,'Magic',{...base,mpmulti:'1',mp1:bas(1),low1:{t:1},mp2:bas(6),low2:{t:0},mp3:bas(1),low3:{t:1},Correction:{t:2}},'mp3.png');
await card(N,'Magic',{...base,mpmulti:'1',mp1:bas(4),low1:{t:0},mp2:bas(3),low2:{t:1}},'mp2.png');
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
