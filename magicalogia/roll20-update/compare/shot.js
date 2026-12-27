// 현행 시트와 "새 칸만 끼운" 시트를 나란히 찍고, 있던 칸이 움직였는지 잰다. 사용: node shot.js <작업폴더>
const {chromium}=require('playwright'),fs=require('fs'),D=process.argv[2],R=f=>fs.readFileSync(D+'/'+f,'utf8');
const T=JSON.parse(R('ko.json')),img=n=>'data:image/png;base64,'+fs.readFileSync(`${D}/img/${n}.png`).toString('base64');
const html=R('MagicaLogia.html'),DICE="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12'%3E%3Crect x='1' y='1' width='10' height='10' rx='2' fill='none' stroke='%23555'/%3E%3Ccircle cx='6' cy='6' r='1.5' fill='%23555'/%3E%3C/svg%3E\")";
const css=R('MagicaLogia.css').replace(/^@import.*$/gm,'').replace(/https:\/\/raw\.githubusercontent[^"]*\/img\/(\w+)\.png/g,(_,n)=>img(n)).replace(/content: "b"/g,'content:'+DICE);
// Roll20 이 기본으로 까는 규칙의 근사와, 못 받는 그림의 대체. 양쪽에 똑같이 들어간다.
const base=`body{margin:0;background:#fff;font:14px/20px sans-serif}table{border-collapse:collapse;border-spacing:0}input[type=number]{width:3.5em}button{font:13px/20px sans-serif}.top-area .logo img{width:200px}`;
const pics=`.icon-text-field .icon:before{background-image:url(${img('icon')})!important}.design-text-field .item{background-image:url(${img('medal')})!important}.senario-area .design-text-area{background-image:url(${img('frame')})!important;background-size:100% 100%!important}
.design-graph-bar{background:url(${img('bar1')}) 0 0/100% 100% no-repeat!important}.design-graph-bar.ty2{background-image:url(${img('bar2')})!important}.design-graph-bar:before,.design-graph-bar .tail,.design-graph-bar.ty2:after,.design-graph-bar span:before{background-image:none!important}
.sub-design-title{background-image:url(${img('ban')})!important}.sub-design-title.ty2{background-image:url(${img('ban2')})!important}.sub-design-title.ty3{background-image:url(${img('ban3')})!important}.spell-table{background-image:url(${img('skill')})!important}
.list-checker .options-flag+span,.options-flag+span{color:transparent!important}`;
const sheet=html.replace(/<script type="text\/worker">[\s\S]*?<\/script>/g,'').replace(/<rolltemplate[\s\S]*?<\/rolltemplate>/g,'').replace(/https:\/\/i\.imgur\.com\/41GhxSm\.png/,img('logo'));
const V={character_name:'시라토리 유키',temp_name:'은빛 개똥지빠귀',gender:'여',age:'17',lev:'3',atk:'2',def:'2',bas:'3',point:'12',money:'3',clan:'방랑자',rank:'무소속',cover:'고등학생',innerface:'은빛 날개',effect:'마력 해방',backstory:'금서를 봉인한다.\n대도서관에 빚이 있다.',mp:'9',mp_max:'9',Soul:'이야기',Magic_01_Name:'긴급 소환',Magic_01_skillTarget:'자신',Magic_01_Cost:'없음',Magic_01_Charge:'0',Magic_02_Name:'은의 화살',Magic_02_Cost:'별1',Magic_02_Charge:'1',relation_name_01:'시라토리 아야',relation_fate_01:'3',relation_link_01:'혈연',relation_name_02:'대도서관 사서 레이',relation_fate_02:'2',relation_link_02:'존경'};
// 추가하는 CSS. 새 이름표(ml-)에만 걸고, 있던 선택자는 하나도 쓰지 않는다.
const add=`.ml-type{position:absolute;left:12%;right:12%;top:99px;width:76%;height:16px;background:#fff;border:0;border-bottom:1px solid #111;font:700 12px serif;text-align-last:center}
.ml-un{position:absolute;top:4px;right:33px;width:30px;text-align:center;font-size:9px;line-height:11px;cursor:pointer}.ml-un input{display:block;margin:2px auto 1px;width:13px;height:13px}
.ml-rec{position:absolute;right:0;top:33px;height:17px;padding:0 8px;border:1px solid #111;border-radius:3px;background:#fff;font:11px/15px sans-serif}
.ml-plate{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);background:#fff;border:1px solid #111;padding:2px 12px;font-size:12px;line-height:17px;white-space:nowrap}.ml-plate i{font-style:normal;color:#999;font-weight:400}
.ml-pic{position:absolute;left:44px;top:44px;width:212px;height:180px;background:linear-gradient(#28305a,#7d86a8);display:grid;place-items:center;color:#fff;font-weight:400;font-size:13px}
.ml-d{height:18px;width:42px;-webkit-appearance:auto}.ml-dom{display:inline-block;width:9px;height:9px;transform:rotate(45deg);border:1.5px solid #fff;margin-top:7px;padding:0;background:transparent}
.ml-cost{color:#fff;font-size:13px;white-space:nowrap}.ml-cost input{width:34px;color:#fff;border-bottom:1px solid #fff;font-weight:700}
.ml-aw{position:relative;z-index:1;flex:none;margin:0 0 0 -14px;width:12px;height:12px;border:1px solid #111;border-radius:50%;background:#fff;font:700 8px/10px sans-serif;padding:0;text-align:center}
.ml-duty .icon,.icon-text-field.ml-duty input[type=text]{height:24px}
.ml-say{position:absolute;right:62px;top:8px;width:16px;height:14px;border:1px solid #111;border-radius:4px;background:#fff;font:700 9px/8px sans-serif;padding:0}
input.ml-tab{margin:-4px 0;padding:0;display:inline-block;opacity:0;width:110px;height:20px}input.ml-tab+span{color:#666;background:#bbb;font-size:.85em;text-align:center;display:inline-block;width:110px;height:20px;margin:0 -5px -1px -110px;border:1px solid #666;border-bottom-color:#000}
.ml-bg{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;text-align:left;padding:16px 10px}.ml-bg label{color:#777;font-size:13px}.ml-bg textarea{width:100%;height:44px;border-bottom:1px dashed #333}`;
const HL=`.ml-type,.ml-un,.ml-rec,.ml-plate,.ml-d,.ml-aw,.ml-say,input.ml-tab+span,.ml-bg textarea,.ml-duty{background:#ffd97a!important;outline:2px solid #e89a00}.ml-dom{background:#ffb000!important;outline:2px solid #ffb000}.ml-cost{background:#7a4d00;outline:2px solid #e89a00}.ml-pic{outline:3px solid #e89a00}`;
function patch(){ // 새 칸 끼우기
const q=(s,r=document)=>r.querySelector(s),mk=h=>{const t=document.createElement('template');t.innerHTML=h.trim();return t.content.firstChild};
q('.logo').append(mk('<select class="ml-type"><option>CHARACTER SHEET</option></select>'));
q('[name=attr_cover]').closest('.icon-text-field').after(mk('<div class="icon-text-field ml-duty"><span class="icon">의무</span><span><input type="text" name="attr_duty"></span></div>'));
q('.design-graph-bar.ty1').append(mk('<label class="ml-un"><input type="checkbox" name="attr_mp_unstable">불안정</label>'));
q('.select-group').parentNode.append(mk('<button class="ml-rec">회복</button>'));
const n=q('[name=attr_global_roll_number]');n.nextSibling.replaceWith(mk('<select class="ml-d"><option>D6</option><option>D66</option></select>'));
const f=q('.senario-area .left');f.append(mk('<div class="ml-pic">캐릭터 그림</div>'),mk('<div class="ml-plate"><b>포트레이트</b> ◆ <i>메모</i></div>'));
q('input.tabconf').before(mk('<input type="radio" class="ml-tab">'),mk('<span>원형</span>'),' ');
[3,6,9,12,15,18].forEach(i=>q('.table-title tr').children[i].append(mk('<button class="ml-dom"></button>')));
q('.soul-spec').parentNode.children[0].append(mk('<span class="ml-cost">차감 마력 <input value="0"></span>'));
document.querySelectorAll('[name^=attr_Magic_][name$=_Charge]').forEach(e=>{if(!/_\d\d_/.test(e.name))return;const b=mk('<button class="ml-aw">↑</button>');e.after(b)});
q('.effect.side').append(mk('<button class="ml-say">…</button>'));
q('div.tabconf').append(mk('<div class="ml-bg">'+['외견','생활','사건','마법명의 유래','좋아하는 것','싫어하는 것','소지품','말버릇','비밀','기타'].map(x=>`<div><label>${x}</label><textarea></textarea></div>`).join('')+'</div>'));
}
// ---- 채팅카드: Roll20 템플릿 문법 가운데 이 시트가 쓰는 것만 풀어 준다
const tpl=n=>html.match(new RegExp(`<rolltemplate class="sheet-rolltemplate-${n}">([\\s\\S]*?)</rolltemplate>`))[1];
const num=v=>typeof v==='object'?v.t:Number(v),inl=v=>v&&typeof v==='object'&&'t'in v?`<span class="inlinerollresult ${v.c||''}">${v.t}</span>`:Array.isArray(v)?v.map(inl).join(','):v;
function render(s,d){s=s.replace(/<!--[\s\S]*?-->/g,'');const re=/\{\{([#^\/]?)([^}]*)\}\}/g;let out='',st=[],on=()=>st.every(x=>x),m,i=0;
const get=k=>d[k.replace(/^computed::/,'')];while(m=re.exec(s)){if(on())out+=s.slice(i,m.index);i=re.lastIndex;const [,t,k]=m;
if(t==='/')st.pop();else if(t){let v,h=k.match(/^(roll\w+)\(\) (\S+) (\S+)$/);if(h){const a=get(h[2]),b=/^-?\d+$/.test(h[3])?+h[3]:get(h[3]);v=a!==undefined&&b!==undefined&&{rollTotal:num(a)===num(b),rollLess:num(a)<num(b),rollGreater:num(a)>num(b)}[h[1]]}else{const x=get(k);v=x!==undefined&&x!==''}st.push(t==='#'?v:!v)}
else if(on()){const v=get(k);out+=v===undefined?'':inl(v)}}if(st.length)throw Error('stack');return out+s.slice(i)}
const pre=h=>h.replace(/\[ㅤ\]\([^)]*\)/g,'<a href="#">ㅤ</a>').replace(/class="([^"]*)"/g,(_,c)=>`class="${c.split(/\s+/).map(x=>/^inlinerollresult|^full/.test(x)||!x?x:'sheet-'+x).join(' ')}"`);
// 새 줄: 값이 있을 때만 나온다
const NEW=`{{#total}}<div class="ml-total"><span>합계</span> {{total}}{{#doublet}}<span class="ml-dbl">더블릿 {{doublet}}</span>{{/doublet}}</div>{{/total}}{{#mp_dice}}<div class="ml-dice">{{mp_dice}}</div>{{#mp_why}}<div class="ml-why">{{mp_why}}</div>{{/mp_why}}{{/mp_dice}}`;
const anchor=/(\{\{\/RandomSkill\}\}\s*\{\{\/roll\}\})/,M=tpl('Magic');if((M.match(new RegExp(anchor,'g'))||[]).length!==1)throw Error('anchor');
const M2=M.replace(anchor,'$1\n'+NEW);
const cadd=`.sheet-rolltemplate-Magic .sheet-ml-total{padding:0 0 6px;font-weight:bold}.sheet-rolltemplate-Magic .sheet-ml-dbl{display:inline-block;margin-left:8px;padding:0 7px;background:#222;color:#fff;font-size:.85em}.sheet-rolltemplate-Magic .sheet-ml-dbl .inlinerollresult{color:#fff;font-size:1em;padding:0}.sheet-rolltemplate-Magic .sheet-ml-dice b{display:inline-block;width:26px;margin:0 3px;border:1px solid #bbb;color:#aaa;font-size:16px;line-height:24px}.sheet-rolltemplate-Magic .sheet-ml-dice b.sheet-on{background:#222;border-color:#222;color:#fff}.sheet-rolltemplate-Magic .sheet-ml-why{padding:5px 0 8px;font-size:.85em;color:#666}`;
const r=t=>({t,c:t===6?'fullcrit':t===1?'fullfail':''}),n0={t:0},nm='시라토리 유키';
const mag={name:nm,skillname:'은의 화살',Types:'주문',SkillTarget:'캐릭터 1명',Cost:'별1',SpellEffect:'(효과 칸에 적은 글)',ReciteEffect:'(주구 칸에 적은 글)'};
const C=[
['특기 판정','합계 줄이 붙음','Magic',{name:nm,skillname:'불',target:{t:7},roll:[r(4),r(6)],Correction:n0},{total:{t:10}}],
['특기 판정 (수정치 +1, 더블릿)','합계와 더블릿 줄이 붙음','Magic',{name:nm,skillname:'불',target:{t:7},roll:[r(3),r(3)],Correction:{t:1}},{total:{t:7},doublet:{t:3}}],
['마력 결정 (주사위 1개)','굴린 눈이 붙음','Magic',{name:nm,skillname:'마력 결정',roll:{t:7}},{mp_dice:'<b class="on">4</b>',mp_why:'근원력 3 + 4'}],
['마력 결정 (아방궁 + 불안정)','현행은 1개만 굴림. 최종은 3개 중 가장 낮은 눈','Magic',{name:nm,skillname:'마력 결정',roll:{t:9}},{roll:{t:6},mp_dice:'<b>6</b><b>5</b><b class="on">3</b>',mp_why:'근원력 3 + 3 (아방궁, 불안정)'}],
['마법 선언','같음','Magic',mag,{}],
['회색 단추 (3D6)','같음','Magic',{name:nm,skillname:'불',target:{t:7},roll:[r(2),r(5),r(6)],Correction:n0},{}],
['주사위 5D6','같음','Magic',{name:nm,skillname:'5D6',sorted:'1',s1:r(1),s2:r(2),s3:r(4),s4:r(4),s5:r(6)},{}],
['가변특기','같음','Magic',{name:nm,RandomArea:{t:1},Area:{t:1},RandomSkill:{t:5},roll:undefined},{}],
['상태이상 표','같음','modulation-table',{roll1:{t:3}},{}],
['펌블 표','같음','fumble-table',{roll1:{t:4}},{}]];
(async()=>{const b=await chromium.launch(),res={};
const i18n=T=>document.querySelectorAll('[data-i18n]').forEach(e=>{const v=T[e.dataset.i18n];if(v)e.textContent=v});
const open=async(mode)=>{const p=await b.newPage({viewport:{width:870,height:1400},deviceScaleFactor:2});await p.setContent(`<style>${base}</style><style>${css}</style><style>${pics}</style><div class="charsheet">${sheet}</div>`,{waitUntil:'load'});
await p.evaluate(i18n,T);await p.evaluate(V=>{for(const k in V){const e=document.querySelector(`[name="attr_${k}"]`);if(!e)throw Error(k);e.value=V[k]}document.querySelectorAll('.charsheet *').forEach((e,i)=>e.dataset.k=i)},V);
if(mode){await p.addStyleTag({content:add});await p.evaluate(patch)}return p};
const rects=p=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-k]')].map(e=>{const r=e.getBoundingClientRect(),h=e.closest('.ml-x');return[e.dataset.k,[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10).concat(e.name||e.dataset.i18n||e.className||e.tagName)]})));
const A=await open(0),B=await open(1);
for(const tab of['main','conf']){if(tab=='conf')for(const p of[A,B])await p.evaluate(()=>document.querySelector('input.tabconf').checked=true);
const x=await rects(A),y=await rects(B),mv=Object.keys(x).filter(k=>!y[k]||x[k].slice(0,4).join()!=y[k].slice(0,4).join());
res[tab]={total:Object.keys(x).length,shown:Object.values(x).filter(v=>v[2]&&v[3]).length,moved:mv.map(k=>[x[k][4],x[k].slice(0,4).join(' '),y[k]&&y[k].slice(0,4).join(' ')])};
await A.screenshot({path:`${D}/${tab}_a.png`,fullPage:true});await B.screenshot({path:`${D}/${tab}_b.png`,fullPage:true})}
await B.evaluate(()=>document.querySelector('input.tabmain').checked=true);
res.over=await B.evaluate(()=>[document.documentElement.scrollWidth,[...document.querySelectorAll('[class^=ml-]')].filter(e=>e.getBoundingClientRect().right>858).length]);
await B.evaluate(()=>{document.querySelector('.ml-pic').style.display='none';document.querySelector('.ml-plate').innerHTML='<i>포트레이트</i> ◆ <b>메모</b>'});await B.screenshot({path:D+'/memo_b.png',fullPage:true});
await B.evaluate(()=>{document.querySelector('.ml-pic').style.display='';document.querySelector('.ml-plate').innerHTML='<b>포트레이트</b> ◆ <i>메모</i>'});
await B.addStyleTag({content:HL});await B.screenshot({path:D+'/main_h.png',fullPage:true});await B.evaluate(()=>document.querySelector('input.tabconf').checked=true);await B.screenshot({path:D+'/conf_h.png',fullPage:true});
// 카드: 폭 270 (채팅창). 마지막 열은 "예전 카드 + 새 템플릿"
const p=await b.newPage({viewport:{width:320,height:900},deviceScaleFactor:2});res.cards=[];
for(const[i,[t,note,n,d,x]]of C.entries()){const src=n=='Magic'?[M,M2,M2]:[tpl(n),tpl(n),tpl(n)],dat=[d,{...d,...x},d],h=[];
for(let j=0;j<3;j++){await p.setContent(`<style>${base}body{font-size:13px;width:270px}.inlinerollresult{border:2px solid #fef68e;background:#fef68e;font-weight:bold;padding:0 3px;cursor:help}</style><style>${css}</style><style>${j?cadd:''}</style><div id="c" class="sheet-rolltemplate-${n}">${pre(render(src[j],dat[j]))}</div>`);await p.evaluate(i18n,T);h.push(await p.locator('#c').screenshot({path:`${D}/card${i}_${j}.png`}))}
res.cards.push({t,note,same:h[0].equals(h[1]),old:h[0].equals(h[2])})}
fs.writeFileSync(D+'/res.json',JSON.stringify(res,null,1));console.log(JSON.stringify({...res,main:{...res.main,moved:res.main.moved.slice(0,40),n:res.main.moved.length},conf:{...res.conf,moved:res.conf.moved.slice(0,15),n:res.conf.moved.length}}));await b.close()})();
