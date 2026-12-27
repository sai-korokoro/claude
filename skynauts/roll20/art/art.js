// 장식 PNG 만들기: 모두 이 파일의 계산으로 새로 그린 것 (공식 PDF 의 그림을 쓰지 않음)
const fs=require('fs'),{chromium}=require('playwright');
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const n=v=>+v.toFixed(2),pl=(p,c='')=>`<path d="M${p.map(q=>n(q[0])+' '+n(q[1])).join('L')}" ${c}/>`;
const W=w=>`stroke-width="${w}"`;
/* 소용돌이: 중심 c, 바깥 반지름 R, 바깥 끝 각 a, 도는 방향 d, 바퀴 수 t. 바깥 → 안 */
const spi=(c,R,a,d,t,k=.21)=>{const o=[];for(let i=0;i<=t*48;i++){const u=i/48*2*Math.PI,r=R*Math.exp(-k*u);o.push([c[0]+r*Math.cos(a+d*u),c[1]+r*Math.sin(a+d*u),r/R])}return o};
const bez=(a,b,c,d,m=24)=>Array.from({length:m-1},(_,i)=>{const t=(i+1)/m,s=1-t;return[0,1].map(j=>s*s*s*a[j]+3*s*s*t*b[j]+3*s*t*t*c[j]+t*t*t*d[j]).concat(1)});
/* 띠: 중심선을 따라 나란한 줄 + 한쪽 그림자 빗금 */
const band=(p,w,offs=[-1,-.55,.6,1],ws=[.55,.28,.28,.55],hatch=1)=>{const N=p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1;return[-y/l,x/l]});
 let s=offs.map((o,j)=>pl(p.map((q,i)=>[q[0]+N[i][0]*o*w*q[2],q[1]+N[i][1]*o*w*q[2]]),W(ws[j]))).join('');
 if(hatch)for(let i=3;i<p.length-3;i+=2){const q=p[i];if(q[2]<.25)continue;const o=1,e=.05+rnd()*.35;s+=pl([[q[0]+N[i][0]*o*w*q[2],q[1]+N[i][1]*o*w*q[2]],[q[0]+N[i][0]*e*w*q[2],q[1]+N[i][1]*e*w*q[2]]],W(.16))}return s};
/* 잎: 밑동 x,y 에서 a 방향으로 길이 l, 폭 w, 휨 b */
const leaf=(x,y,a,l,w,b=0,lw=.4)=>{const f=(u,v)=>{const v2=v+b*u*u*l;return[x+Math.cos(a)*u*l-Math.sin(a)*v2,y+Math.sin(a)*u*l+Math.cos(a)*v2]};
 const e=k=>Array.from({length:13},(_,i)=>{const u=i/12;return f(u,k*w*Math.sin(Math.PI*Math.pow(u,.75))*(1+.12*Math.sin(u*18)))});let s=pl(e(1),W(lw))+pl(e(-1),W(lw))+pl(Array.from({length:9},(_,i)=>f(i/9,0)),W(.22));
 for(const u of[.25,.4,.55,.7])for(const k of[1,-1])s+=pl([f(u-.12,0),f(u+.06,k*w*.68*Math.sin(Math.PI*Math.pow(u,.75)))],W(.16));return s};
const curl=(c,R,a,d,t=1.6,w=1)=>band(spi(c,R,a,d,t,.24),w,[-1,.2,1],[.4,.2,.4],0)+`<circle cx="${c[0]}" cy="${c[1]}" r="${n(R*.13+.25)}" fill="#111" stroke="none"/>`;
const PI=Math.PI;
/* A. 소용돌이 두 개 (78×24) */
const A=()=>{const c1=[17,12],c2=[45,12.6],R1=9.4,R2=7.6;const s1=spi(c1,R1,PI/2,1,2.4).reverse(),s2=spi(c2,R2,-PI/2,1,2.2);
 const a=s1[s1.length-1],b=s2[0],m=bez(a,[a[0]+13,a[1]+.4],[b[0]-13,b[1]-.4],b);
 let s=band([...s1,...m,...s2],1.75);
 for(const [c,r] of[[c1,1.5],[c2,1.25]])s+=`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" ${W(.5)}/><circle cx="${c[0]}" cy="${c[1]}" r="${r*.4}" fill="#111" stroke="none"/>`;
 s+=leaf(27,8.2,-2.5,6.5,1.5,.05)+leaf(28.5,7.6,-1.7,5.6,1.4,.04)+leaf(30.5,7.4,-.95,6.6,1.5,-.03)+curl([32.8,4.2],2.3,2.6,1,1.4,.5);
 s+=leaf(32,17.2,.7,7,1.5,.04)+leaf(30.2,18,1.6,4.6,1.3)+leaf(34.4,16.4,.15,6,1.3,.03)+curl([27.6,20.3],2,-.4,-1,1.3,.45);
 s+=leaf(52.6,15,.62,9.5,2,-.03)+leaf(54,17,.35,12,1.9,-.02)+leaf(57,18.8,.12,13,1.6,-.015)+leaf(62,20.4,.05,12.5,1.2,-.01)+leaf(54,11,-.35,6,1.4,.05)+leaf(56,14,.05,7,1.4,.04);
 s+=pl([[1.2,.6],[1.2,23.4]],W(.5))+pl([[4.6,.6],[4.6,23.4]],W(.5));for(let y=2;y<23;y+=3.4)s+=`<ellipse cx="2.9" cy="${y+.8}" rx="1" ry="1.3" ${W(.3)}/>`+pl([[1.6,y+2.4],[4.2,y+2.4]],W(.2));
 for(let i=0;i<16;i++)s+=pl([[6+i*.5,23.3-i*.02],[5.4+i*.5,21.4-rnd()*1.4+i*.09]],W(.15));return[78,24,s]};
/* B. 조각판 모서리 (56×24): 띠 + 네잎 판 + 잎 세모 */
const pal=(x,y,z)=>{let s=`<rect x="${x}" y="${y}" width="${z}" height="${z}" ${W(.5)}/><rect x="${x+1.3}" y="${y+1.3}" width="${z-2.6}" height="${z-2.6}" ${W(.3)}/>`;const c=[x+z/2,y+z/2];
 for(let i=0;i<4;i++){s+=leaf(...c,PI/4+i*PI/2,z*.46,z*.1,.0,.35)+leaf(...c,i*PI/2,z*.32,z*.07,0,.3)}for(let i=1.6;i<z-1;i+=1.5)for(const q of[[x+i,y+.65],[x+i,y+z-.65],[x+.65,y+i],[x+z-.65,y+i]])s+=`<circle cx="${n(q[0])}" cy="${n(q[1])}" r=".34" fill="#111" stroke="none"/>`;return s+`<circle cx="${c[0]}" cy="${c[1]}" r="1.1" ${W(.4)}/>`};
const B=()=>{let s=pl([[1,.6],[1,23.4]],W(.4))+pl([[5.4,.6],[5.4,23.4]],W(.4));for(let i=0;i<5;i++)s+=leaf(3.2,1+i*4.6,PI/2,4.2,1.3,0,.3);
 s+=pal(7,1,15)+curl([26.4,5.6],3.6,PI,-1,1.5,.9)+leaf(27,10,.5,5,1.4)+leaf(29.4,6.4,.5,6.5,1.5,-.05)+leaf(30.5,3.4,.05,9,1.5,.02)+leaf(38,3,.05,8,1.1,.01)+leaf(24.5,11,1.1,4.6,1.2)
 +pl([[23.4,1],[52,1]],W(.4))+pl([[23.4,2],[48,2]],W(.2))+pl([[23.4,1],[23.4,16]],W(.4));
 s+=curl([11,20.2],2.6,-PI/2,-1,1.4,.6)+leaf(14,19,.1,6,1.2,.03)+leaf(15.6,20.8,0,5.4,1)+leaf(20,18,.02,5,.9)+pl([[7,17],[24,17]],W(.35));
 const e=Array.from({length:30},(_,i)=>{const u=i/29;return[50-u*42,2.6+u*20.6+Math.sin(u*PI*4)*1.7]});return[56,24,s+pl(e,W(.45))]};
/* C. 덩굴 모서리 (72×24): 기둥 + 큰 고리 + 흘러내리는 잔 고리 */
const C=()=>{let s='';for(const x of[1,2.2,5.6,6.8])s+=pl([[x,.6],[x,23.4]],W(.35));s+=`<rect x=".6" y="1" width="6.8" height="3" ${W(.4)}/><rect x=".6" y="20" width="6.800" height="3" ${W(.4)}/>`;
 const s1=spi([16,8.6],6.6,PI,-1,1.9).reverse(),e=s1[s1.length-1],m=bez(e,[e[0]-.2,e[1]+7],[14,21.5],[24,20.4],20),t=bez([24,20.4],[33,19.4],[34,12.5],[41,14.2],20);
 s+=band([...s1,...m,...t.map((q,i)=>[q[0],q[1],1-i*.03])],1.25)+curl([42.6,17.4],3.3,-PI/2,1,1.7,.7)+curl([29.6,15.2],2.5,.9,-1,1.5,.5)+curl([51.6,20.2],2.4,-PI/2,1,1.4,.5);
 return[72,24,s+leaf(22,16,-.9,7,1.6,.06)+leaf(20,17.4,-1.5,5,1.2)+leaf(30,21.4,.1,8,1.2)+leaf(46.2,16.4,.5,7,1.4,-.03)+leaf(45,20.8,.15,6,1.1)+leaf(54.4,20,.3,7,1.2,-.03)+leaf(58,21.8,.05,10,1,.0)+leaf(9,20.6,-.3,5,1.2)+pl([[8,23],[70,23]],W(.25))]};
/* 톱니바퀴 */
const gear=(x,y,R,r,t,h)=>{let p='';for(let i=0;i<t;i++){const a=i/t*2*PI,s=PI/t;[[r,a-s*.9],[r,a-s*.52],[R,a-s*.34],[R,a+s*.34],[r,a+s*.52]].forEach(([q,u],j)=>p+=(i||j?'L':'M')+n(x+q*Math.cos(u))+' '+n(y+q*Math.sin(u)))}return p+`ZM${x-h} ${y}a${h} ${h} 0 1 0 ${2*h} 0a${h} ${h} 0 1 0 ${-2*h} 0Z`};
const GE=(c)=>`<g fill="${c}" stroke="none"><path d="${gear(12,12,11.4,8.7,12,5.9)}" fill-rule="evenodd"/><circle cx="12" cy="12" r="2.500"/></g><path d="M12 7.300A4.700 4.700 0 0 1 16.700 12M12 16.700A4.700 4.700 0 0 1 7.300 12" stroke="${c}" stroke-width="1.700"/>`;
/* 초상화 철제 간판 (150×96) */
const iron=()=>{const x=146;let s=band([[2,24,1],[x,24,1]],1,[-1,1],[.5,.5],0)+pl([[x-1.4,2],[x-1.4,94]],W(.7))+pl([[x+1.2,2],[x+1.2,94]],W(.7));
 s+=band(bez([58,23],[62,2],[118,-4],[x-3,20],40),1.1,[-1,1],[.5,.5],0);for(const c of[[74,7.4],[100,4.2]])s+=`<circle cx="${c[0]}" cy="${c[1]}" r="2.500" ${W(.6)}/><circle cx="${c[0]}" cy="${c[1]}" r="1" fill="#111" stroke="none"/>`;
 s+=`<rect x="28" y="30" width="62" height="25" ${W(.6)}/><rect x="30" y="32" width="58" height="21" ${W(.35)}/>`;for(const q of[34,84])s+=pl([[q,25],[q,30]],W(.8));
 for(const[q,d]of[[28,1],[90,-1]]){s+=curl([q,59],3,-PI/2,d,1.5,.6)+leaf(q,62,PI/2,6,1.4)}
 for(const a of[-.6,0,.6])s+=leaf(4,24,PI+a,a?5:6,1.2);s+=curl([12,20.5],2.6,PI/2,1,1.3,.5)+curl([20,20.700],2.2,PI/2,-1,1.3,.45);
 s+=curl([52,18],4,PI/2,1,1.7,.8)+curl([66,18],4,PI/2,-1,1.7,.8)+leaf(59,22,-PI/2,10,2)+leaf(46,22,-2.6,7,1.5)+leaf(72,22,-.55,7,1.5);
 s+=`<circle cx="122" cy="42" r="12.500" ${W(.7)}/><circle cx="122" cy="42" r="10.500" ${W(.35)}/>`;for(let i=0;i<8;i++)s+=leaf(122,42,i*PI/4,9.6,i%2?1.300:2,0,.35);s+=`<circle cx="122" cy="42" r="2.200" fill="#111" stroke="none"/>`;
 s+=band(bez([99,25],[96,56],[124,60],[x-3,88],40),1.2,[-1,1],[.5,.5],0)+curl([132,65],6,PI,1,2,1)+curl([115,60.500],4,.4,1,1.7,.7)+curl([137,80],3.400,PI,-1,1.5,.6)+leaf(108,56,2.4,7,1.6)+leaf(124,72,2.3,8,1.6)+leaf(134,86,2.200,7,1.4)+leaf(139,55,-1.900,8,1.6)+curl([139,14],4,PI/2,1,1.6,.7)+leaf(136,16,3.6,9,1.7);return[150,96,s]};
/* 왕관 · 별 · 도장 두 개 */
const crown=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})" fill="#111" stroke="none"><path d="M-22 14q22-7 44 0l-1.500 6q-20.500-6-41 0z"/><path d="M-22 11L-29-7q8 1 11 9q1-13 8-16q6 5 6 15l4-19l4 19q0-10 6-15q7 3 8 16q3-8 11-9L22 11q-22-7-44 0z"/><circle cx="-29" cy="-10" r="3"/><circle cx="-10" cy="-18" r="3"/><circle cx="10" cy="-18" r="3"/><circle cx="29" cy="-10" r="3"/><path d="M-1.600-32h3.200v3.400h3.400v3.200h-3.400v5h-3.200v-5h-3.400v-3.200h3.400z"/></g>`;
const star=(x,y,r)=>`<path fill="#111" stroke="none" d="M${Array.from({length:10},(_,i)=>{const a=-PI/2+i*PI/5,q=i%2?r*.42:r;return n(x+q*Math.cos(a))+' '+n(y+q*Math.sin(a))}).join('L')}Z"/>`;
const needle=(y,w)=>`<path fill="#111" stroke="none" d="M${160-w} ${y}L134 ${y-2.300}V${y+2.300}ZM${160+w} ${y}L186 ${y-2.300}V${y+2.300}ZM140 ${y}l8-1.800l8 1.200l4-2l4 2l8-1.200l8 1.800l-8 1.800l-8-1.200l-4 2l-4-2l-8 1.200z"/>`;
const tx=(t,y,z)=>`<text x="160" y="${y}" font-family="MC" font-size="${z}" text-anchor="middle" fill="#111" stroke="none">${t}</text>`;
const worn=()=>{let s='';for(let i=0;i<520;i++){const x=rnd()*320,y=rnd()*180;s+=`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(.3+rnd()*rnd()*3.200)}" ry="${n(.25+rnd()*1.100)}" transform="rotate(${n(rnd()*180)} ${n(x)} ${n(y)})"/>`}return`<mask id="w"><rect width="320" height="180" fill="#fff"/><g fill="#000" stroke="none">${s}</g></mask>`};
const stamp=()=>[320,180,worn()+`<g mask="url(#w)"><rect x="5" y="5" width="310" height="170" rx="20" stroke-width="5"/><rect x="14" y="14" width="292" height="152" rx="13" stroke-width="1.800"/>${crown(160,52,1.050)}${[[50,58,9],[84,48,9],[114,42,8],[206,42,8],[236,48,9],[270,58,9]].map(a=>star(...a)).join('')}${needle(80,130)}${tx('Flight Permission',121,40)}${needle(135,130)}${tx('Sky Harbour Guild',154,17)}</g>`];
const seal=()=>{const P=k=>{const x=160,y=90,a=150-k,b=84-k;return`M${x-a*.72} ${y-b*.8}Q${x-a*.4} ${y-b*.78} ${x-a*.3} ${y-b}Q${x} ${y-b*.86} ${x+a*.3} ${y-b}Q${x+a*.4} ${y-b*.78} ${x+a*.72} ${y-b*.8}Q${x+a*.74} ${y-b*.4} ${x+a} ${y-b*.36}Q${x+a*.88} ${y} ${x+a} ${y+b*.36}Q${x+a*.74} ${y+b*.4} ${x+a*.72} ${y+b*.8}Q${x+a*.4} ${y+b*.78} ${x+a*.3} ${y+b}Q${x} ${y+b*.86} ${x-a*.3} ${y+b}Q${x-a*.4} ${y+b*.78} ${x-a*.72} ${y+b*.8}Q${x-a*.74} ${y+b*.4} ${x-a} ${y+b*.36}Q${x-a*.88} ${y} ${x-a} ${y-b*.36}Q${x-a*.74} ${y-b*.4} ${x-a*.72} ${y-b*.8}Z`};
 return[320,180,`<path d="${P(0)}" stroke-width="5"/><path d="${P(9)}" stroke-width="1.600"/>${crown(160,46,.8)}<g stroke-width="1.800">${[1,-1].map(d=>pl(spi([160+d*52,46],11,d>0?PI:0,d,1.500))+pl(spi([160+d*84,50],8,d>0?PI:0,-d,1.400))+pl(spi([160+d*34,146],8,d>0?PI:0,-d,1.400))+pl(spi([160+d*62,143],7,d>0?PI:0,d,1.300))).join('')}</g>${needle(68,112)}${tx('Flight Permission',106,40)}${needle(117,112)}${tx('Sky Harbour Guild',134,15)}`]};
/* 오목 모서리 칸 (9조각, 30×30): 한 줄 · 겹줄 · 채움 */
const nt=(o,r)=>{const a=o,b=30-o;return`M${a+r} ${a}H${b-r}A${r} ${r} 0 0 0 ${b} ${a+r}V${b-r}A${r} ${r} 0 0 0 ${b-r} ${b}H${a+r}A${r} ${r} 0 0 0 ${a} ${b-r}V${a+r}A${r} ${r} 0 0 0 ${a+r} ${a}Z`};
const N1=[30,30,`<path d="${nt(.6,5)}" stroke-width="1"/>`],N2=[30,30,`<path d="${nt(.6,5)}" stroke-width=".9"/><path d="${nt(2.8,5)}" stroke-width=".7"/>`],N3=[30,30,`<path d="${nt(.6,5)}" stroke-width="1"/><path d="${nt(3,5)}" fill="#111" stroke="none"/>`];
/* 지도 눈금 테두리 (9조각): 모서리 26 + 변 52 */
const rail=()=>{const z=104,w=8,b=[[0,0,26,w],[0,0,w,26],[78,0,26,w],[96,0,w,26],[0,96,26,w],[0,78,w,26],[78,96,26,w],[96,78,w,26],[39,0,26,w],[39,96,26,w],[0,39,w,26],[96,39,w,26]];let s=b.map(q=>`<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" fill="#161616" stroke="none"/>`).join('');
 for(const q of b)for(let i=0;i<12;i++){const v=q[2]>q[3],x=q[0]+rnd()*(q[2]-(v?0:3)),y=q[1]+rnd()*(q[3]-(v?3:0)),l=1.500+rnd()*2.500;s+=`<path d="M${n(x)} ${n(y)}${v?'v':'h'}${n(l)}" stroke="#777" stroke-width=".25"/>`}
 return[z,z,s+`<rect x=".4" y=".4" width="103.200" height="103.200" stroke-width=".8"/><rect x="7.600" y="7.600" width="88.800" height="88.800" stroke-width=".8"/>`]};
/* 붓결 검은 띠 (300×28), 거친 검은 판 (240×40) */
const brush=(w,h,d)=>{let s=`<rect x="1" y="1" width="${w-2}" height="${h-2}" fill="#171717" stroke="none"/>`;let c='';for(let x=0;x<w;x+=.8)for(const t of[0,1]){const l=rnd()*rnd()*d;c+=`<path d="M${n(x)} ${t?h:0}v${n(t?-l:l)}" stroke="#000" stroke-width="${n(.25+rnd()*.45)}"/>`}
 for(let i=0;i<h*4;i++)for(const t of[0,1]){const l=rnd()*rnd()*d;c+=`<path d="M${t?w:0} ${n(rnd()*h)}h${n(t?-l:l)}" stroke="#000" stroke-width=".4"/>`}return[w,h,`<mask id="b"><rect width="${w}" height="${h}" fill="#fff"/>${c}</mask><g mask="url(#b)">${s}</g>`]};
/* 그물 빗금 (60×24) */
const hatch=()=>{let s='';for(let i=-30;i<90;i+=2.300){const j=rnd()*1.200;s+=pl([[i+j,0],[i+14+rnd()*2,24]],W(.3+rnd()*.35))+pl([[i+14+j,0],[i+rnd()*2,24]],W(.3+rnd()*.35));if(rnd()<.35)s+=pl([[i,0],[i+22,24]],W(.3))}return[60,24,s]};
/* 묶은 수첩 (110×92) */
const book=()=>{const L=(p,w=.8)=>pl(p,W(w));let s=`<path d="M8 50Q6 46 11 42L58 6Q62 3 66 5L100 26Q105 29 101 33L55 72Q51 75 46 72Z" stroke-width="1.100"/><path d="M8 50Q5 56 10 62L48 86Q52 88 56 85L101 47Q104 44 102 33" stroke-width="1.100"/>`;
 for(let i=1;i<5;i++)s+=L([[10,50+i*2.600],[49,75+i*2.300],[54,74+i*2.300],[101,35+i*2.400]],.3);
 s+=`<path d="M15 49L60 13Q63 11 66 13L93 29L50 65Z" stroke-width=".6" stroke-dasharray="3 2"/>`;s+=L([[29,29],[74,57]],1)+L([[32,26.500],[77,54.500]],1);s+=`<circle cx="77" cy="58" r="4" stroke-width="1"/><circle cx="77" cy="58" r="1.600" stroke-width=".6"/>`+L([[79,62],[84,74]],.8)+L([[76,62],[78,76]],.8)+`<path d="M15 64l-5 9l5-1l3 4l5-8" stroke-width=".8"/>`;
 for(let i=0;i<34;i++){const x=24+rnd()*50,y=24+rnd()*28;if(Math.abs((x-30)*.62-(y-28))<4||x+y<46||y-28>(x-10)*.55+9||y>86-x*.7+14)continue;s+=L([[x,y],[x+5+rnd()*6,y-4-rnd()*4]],.28)}return[110,92,s]};
const inv=a=>[a[0],a[1],`<g style="filter:invert(1)">${a[2]}</g>`];
const O={'scroll':A(),'carved':B(),'carved-light':inv(B()),'vine':C(),'gear':[24,24,GE('#111')],'gear-light':[24,24,GE('#fff')],'iron':iron(),'stamp':stamp(),'seal':seal(),'notch':N1,'notch-double':N2,'notch-on':N3,'rail':rail(),'brush':brush(300,28,6),'plate':brush(240,40,2.2),'hatch':hatch(),'book':book()};
(async()=>{const b=await chromium.launch(),p=await b.newPage({deviceScaleFactor:1,viewport:{width:1600,height:1200}});
 const f=fs.readFileSync('fonts/mc.woff2').toString('base64');
 for(const[k,[w,h,s]]of Object.entries(O)){const z=/stamp|seal|iron|book/.test(k)?2.5:4;await p.setContent(`<style>@font-face{font-family:MC;src:url(data:font/woff2;base64,${f})}body{margin:0}svg{display:block}</style><svg id="a" xmlns="http://www.w3.org/2000/svg" width="${w*z}" height="${h*z}" viewBox="0 0 ${w} ${h}" fill="none" stroke="#111" stroke-linecap="${/notch/.test(k)?'butt':'round'}" stroke-linejoin="round">${s}</svg>`);await p.evaluate(()=>document.fonts.ready);await p.locator('#a').screenshot({path:`site/images/${k}.png`,omitBackground:true})}
 await p.setViewportSize({width:1300,height:1150});await p.setContent('<body style="background:#fff;margin:8px">'+Object.keys(O).map(k=>`<img style="margin:6px;max-width:420px;${/light/.test(k)?'background:#222':''}" src="data:image/png;base64,${fs.readFileSync(`site/images/${k}.png`).toString('base64')}">`).join(''));await p.waitForTimeout(200);await p.screenshot({path:'art.png'});await b.close()})();
