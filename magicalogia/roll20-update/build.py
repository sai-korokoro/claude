#!/usr/bin/env python3
"""목업 만들기: page.html 의 장식 그림 자리를 기존 시트 미리보기(Magica_Logia/MagicaLogia.png)에서 오려 채운다.
   python3 build.py <MagicaLogia.png>  ->  mockup.html"""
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

