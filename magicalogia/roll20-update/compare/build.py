"""python3 build.py <작업폴더> : shot.js 결과로 compare.html 을 만든다."""
import base64,io,json,sys
from PIL import Image
d=sys.argv[1]+'/'; r=json.load(open(d+'res.json'))
def u(f,q=82):
    b=io.BytesIO(); Image.open(d+f+'.png').convert('RGB').save(b,'WEBP',quality=q,method=6); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
assert all(c['old'] for c in r['cards']), '예전 카드의 모양이 달라짐'
moved=[m for m in r['main']['moved'] if m[1].split()[2:]!=['0','0']]
h=open('page.html',encoding='utf8').read()
for k,v in {'@SHOWN':f"{r['main']['shown']:,}",'@STAY':f"{r['main']['shown']-len(moved):,}",
 '@IMG':json.dumps({k:u(k) for k in('main_a','main_b','main_h','memo_b','conf_a','conf_b','conf_h')}),
 '@CARDS':json.dumps([{**c,'a':u(f'card{i}_0',90),'b':u(f'card{i}_1',90)} for i,c in enumerate(r['cards'])],ensure_ascii=False)}.items():
    assert h.count(k)==1,k; h=h.replace(k,v)
open(d+'compare.html','w',encoding='utf8').write(h)
print('보이는 칸',r['main']['shown'],'움직인 칸',len(moved),'|',[m[0] for m in moved],'| 설정',len(r['conf']['moved']),'| 넘침',r['over'],'| 카드',[c['same'] for c in r['cards']])
