const {makeSim}=require('./sim.js'),fs=require('fs'),assert=require('assert');
const M='/home/user/blood-moon-korean-/Magica_Logia/',O=fs.readFileSync(__dirname+'/old.html','utf8'),N=fs.readFileSync(M+'MagicaLogia.html','utf8');
const tr=JSON.parse(fs.readFileSync(M+'translation.json')),ko={...tr,...JSON.parse(fs.readFileSync(M+'translations/ko.json')),scar:'상흔',relic:'유물'};
let ok=0;const T=(n,c,x='')=>{if(c)ok++;else{console.log('FAIL',n,x);process.exitCode=1}};
const btn=(h,re)=>{const m=[...h.matchAll(/<button\b[\s\S]*?>/g)].map(x=>x[0]).filter(x=>re.test(x));return m.map(x=>(x.match(/value=(?:'([^']*)'|"([^"]*)")/)||[]).slice(1).find(v=>v!==undefined))};
const errs=s=>s.log.filter(l=>l[0]!='log');
(async()=>{
// 1. 속성과 단추
const at=h=>new Set([...h.matchAll(/name="attr_([^"]+)"/g)].map(x=>x[1])),a=at(O),b=at(N);
T('attr kept',[...a].every(x=>b.has(x)));console.log('attrs',a.size,'→',b.size,[...b].filter(x=>!a.has(x)).join(' '));
const rb=h=>[...h.matchAll(/<button\b[^>]*?>/g)].map(x=>x[0]).filter(x=>/name=.roll_/.test(x));
T('roll buttons byte-identical',JSON.stringify(rb(O))==JSON.stringify(rb(N)),rb(O).length+' '+rb(N).length);console.log('roll buttons',rb(N).length);
const bal=['div','span','table','td','tr','button','label','select','em','b'].map(t=>[t,...[O,N].map(h=>(h.match(new RegExp('<'+t+'\\b','g'))||[]).length-(h.match(new RegExp('</'+t+'>','g'))||[]).length)]).filter(x=>x[1]!=x[2]);T('tag balance',!bal.length,JSON.stringify(bal));
const keys=[...N.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)].map(x=>x[1]),okeys=new Set([...O.matchAll(/data-i18n(?:-\w+)?="([^"]+)"/g)].map(x=>x[1]));T('i18n keys',keys.filter(k=>!okeys.has(k)).every(k=>tr[k]));
// 2. 목표치: 같은 순서로 바꾸면 옛 워커와 같음
let seed=7;const rnd=n=>(seed=(seed*1103515245+12345)%2147483648)%n,D='ABCDEF',cells=[];for(const d of D)for(let i=2;i<13;i++)cells.push(d+i);
const o=makeSim(O),n=makeSim(N,{tr:ko});const sk=['','@{gold}','@{bug}','@{wind}','@{love}','@{hope}','@{fool}'];let same=0;const G=+process.argv[2]||60;
for(let g=0;g<G;g++){const st=[];for(let i=0;i<3;i++)st.push([cells[rnd(66)],String(rnd(2))]);st.push([['Z','A','B','C','D','E','MuLian','MuoChie'][rnd(8)],String(rnd(2))]);if(rnd(3)==0)st.push(['unluck_skill',sk[rnd(7)]]);
for(const s of[o,n]){st.forEach(([k,v])=>s.set(k,v));await s.settle()}if(cells.every(c=>o.get(c+'_value')===n.get(c+'_value')))same++}
T('targets',same==G,same);console.log('목표치',same+'/'+G);T('no errors',!errs(n).length,JSON.stringify(errs(n)).slice(0,300));
// 3. 장서 굴림: 새 기능을 안 쓰면 굴림 글과 결과가 옛것과 같음
const mb=btn(O,/name="act_roll"/);let cmp=0;for(const v of mb){for(const asg of['','@{gold}','@{fluid-0}','@{fluid-3}']){const R=[];for(const h of[O,N]){const s=makeSim(h,{dice:[3,2,5,4,6],tr:ko});const p=v.includes('prefix-')?s.addRow('acitems',{Magic_Name:'x'}):'';const pre=p?p+'_Magic_':(v.match(/Magic_\d\d_/)||[''])[0];if(pre){s.set(pre+'Name','은의 화살');s.set(pre+'Cost','별2');s.set(pre+'Charge','5');s.set(pre+'Correction','1');s.set(pre+'Types','@{spell}');s.set(pre+'Assigned_Skill',asg)}s.set('character_name','유키');await s.settle();s.press('roll',v,p||undefined);await s.settle();R.push(JSON.stringify([s.rolls.map(r=>[r.macro,r.computed]),s.get(pre+'Charge'),s.get('magic_correction')]));T('err',!errs(s).length,JSON.stringify(errs(s)))}
T('magic same',R[0]==R[1],R.join('\n'));cmp++}}console.log('장서 굴림 비교',cmp);
for(const k of['1','5','25']){const R=[];for(const h of[O,N]){const s=makeSim(h,{dice:[6,1,4,2,5],tr:ko});s.set('global_roll_number',k);s.press('common',btn(O,/act_common/)[0]);await s.settle();R.push(JSON.stringify(s.rolls))}T('common '+k,R[0]==R[1])}
// 4. 새 기능
const mk=(q={},dice=[])=>{const s=makeSim(N,{tr:ko,dice,queries:q});s.set('bas','3');s.set('character_name','유키');return s},V=x=>btn(N,new RegExp(`name="?${x}`))[0],mpv=V('act_mpdecide'),last=s=>s.rolls[s.rolls.length-1];
const oldmp=btn(O,/roll_mp/)[0].replace(/\s/g,'');T('mp value',(mpv+'{{roll=[[@{bas}+1d6]]}}').replace(/\s/g,'')==oldmp);
for(const[rank,u,j,bl,want]of[['',0,0,0,1],['아방궁',0,1,0,2],['아방궁',1,0,1,3],['',1,0,0,2]]){const s=mk({},[4,2,2]);s.set('rank',rank);s.set('mp_unstable',u?'1':'0');if(bl)s.set('status_05','1');if(j)s.addRow('acitems',{Magic_Name:'장정'});s.set('mp','9');await s.settle();s.press('mpdecide',mpv);await s.settle();const r=last(s),c=r.computed;
T('mp n',want==1?/roll=/.test(r.macro)&&!r.results.mp1:!!r.results['mp'+want]&&!r.results['mp'+(want+1)],r.macro);if(want>1)T('low',c.low1===0&&c.low2===1&&(want<3||c.low3===1),JSON.stringify(c));T('jang',/Correction=\[\[2/.test(r.macro)==!!j);T('mp same',s.get('mp')=='9');if(bl)T('block',r.results.mp1.result==6);console.log(' ',r.macro)}
{const s=mk();s.set('mp','9');s.set('mp_max','10');s.set('soul_cost','2');await s.settle();s.press('rollsoul',V('act_rollsoul'));await s.settle();T('soul',s.get('mp')==7);T('soul card',last(s).macro.includes('target=[[6]]'));
s.set('soul_cost','0');await s.settle();s.press('rollsoul',V('act_rollsoul'));await s.settle();T('soul0',s.get('mp')==7);
s.set('Magic_02_Charge','5');const row=s.addRow('acitems',{Magic_Charge:'1'});await s.settle();for(let i=0;i<5;i++){s.press('aid','02');await s.settle()}T('aid max',s.get('mp')==10&&s.get('Magic_02_Charge')==2,s.get('mp')+' '+s.get('Magic_02_Charge'));s.set('mp','3');s.press('aid','',row);await s.settle();s.press('aid','',row);await s.settle();T('aid row',s.get('mp')==4&&s.get(row+'_Magic_Charge')==0);
for(let i=1;i<9;i++)s.set('status_0'+i,'1');await s.settle();s.press('recover');await s.settle();T('recover',[1,2,3,4,5,6].every(i=>s.get('status_0'+i)=='0')&&s.get('status_07')=='1'&&s.get('status_08')=='1');T('err',!errs(s).length,JSON.stringify(errs(s)))}
for(const lang of[ko,tr]){const s=makeSim(N,{tr:lang});s.set('relation_fate_01',lang==ko?'상흔':'Scar');s.set('relation_link_01',lang==ko?'별':'Star');s.set('relation_link_02',lang==ko?'유물':'relic');s.set('relation_link_03',lang==ko?'어둠 영역':'darkness');await s.settle();T('scar',s.get('scar_A')=='1'&&'BCDEF'.split('').every(d=>s.get('scar_'+d)=='0'));T('relic',s.get('relation_relic_02')=='1'&&s.get('relation_relic_01')=='0');s.set('relation_link_01','');await s.settle();T('scar off',s.get('scar_A')=='0')}
for(const pick of[0,1,2,3])for(const rep of[0,1]){const s=mk({Recite:String(pick)},[3,4]);const v=mb.find(x=>rep?x.includes('prefix-'):x.includes('Magic_02_')),row=rep?s.addRow('acitems',{Magic_Name:'a'}):undefined,p=rep?row+'_Magic_':'Magic_02_';s.set(p+'Recite','바람이여');s.set(p+'Assigned_Skill','@{gold}');s.set(p+'Correction','1');await s.settle();s.press('roll',v,row);await s.settle();const r=last(s);T('ask first',s.rolls.length==2&&s.rolls[0].macro.startsWith('! '));T('corr',r.results.Correction.result==(pick==1?2:1)&&s.get('magic_correction')==(pick==1?2:1));T('note',/\(.+\)}}/.test(r.macro)==(pick>1),r.macro);T('used',(s.get(p+'target_1')||'0')==(pick?(rep?'magic_7':'magic02_7'):'0'),s.get(p+'target_1'));
if(pick){s.press('roll',v,row);await s.settle();T('no ask again',s.rolls.length==3)}T('err',!errs(s).length,JSON.stringify(errs(s)))}
{const s=mk({},[5,2]);s.set('dice_kind','66');await s.settle();s.press('common',V('act_common'));await s.settle();T('d66',last(s).computed.s1==2&&last(s).computed.s2==5&&/D66/.test(last(s).macro));}
for(const h of[O,N]){const s=makeSim(h,{tr:ko});s.set('skill','특기');s.open();await s.settle();console.log(h==O?'옛':'새','시트 열 때 오류',errs(s).length)}
console.log('통과',ok)})();
