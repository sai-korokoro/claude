#!/usr/bin/env python3
"""목업 만들기: page.html 의 장식 그림 자리를 기존 시트 미리보기(Magica_Logia/MagicaLogia.png)에서 오려 채운다.
   python3 build.py <MagicaLogia.png>  ->  mockup.html + new-layout.html (../roll20/mockup.html 에서 시트만 남긴 것, CHANGE LAYOUT 화면)"""
import base64, io, sys
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGB')
def uri(box, wipe=None, fill='white'):
    c = im.crop(box)
    if wipe: ImageDraw.Draw(c).rectangle(wipe, fill=fill)
    b = io.BytesIO(); c.save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
h = open('page.html', encoding='utf8').read()
for k, v in {'@FRAME': uri((16, 182, 243, 387), (40, 32, 190, 165)), '@BAN': uri((19, 716, 172, 745)), '@SKILL': uri((16, 429, 656, 699), (22, 10, 618, 256), '#000')}.items():
    assert h.count(k) == 1, k
    h = h.replace(k, v)
open('mockup.html', 'w', encoding='utf8').write(h)

o = open('../roll20/mockup.html', encoding='utf8').read()
o += """<style>html,body{overflow-x:hidden;margin:0!important;padding:0!important;background:#fff!important}.nl-x{display:none!important}.sheet{margin:0 auto!important;border:0!important;box-shadow:none!important;resize:none!important}</style>
<script>{const s=document.querySelector('.sheet'),K={pc:'n',book:'b',app:'y',en:'e'},t=document.getElementById('type');
for(let e=s;e&&e!==document.body;e=e.parentElement){for(const c of e.parentElement.children)if(c!==e&&!/^(SCRIPT|STYLE|LINK)$/.test(c.tagName))c.classList.add('nl-x');if(e!==s)e.style.cssText+=';padding:0;margin:0;max-width:none;display:block'}
const v=K[location.hash.slice(1)];if(v){t.value=v;t.dispatchEvent(new Event('change',{bubbles:true}))}
const say=()=>parent.postMessage({h:Math.ceil(s.getBoundingClientRect().height)+20,t:Object.keys(K).find(k=>K[k]===t.value)},'*');
new ResizeObserver(say).observe(s);t.addEventListener('change',say);say()}</script>
"""
open('new-layout.html', 'w', encoding='utf8').write(o)
