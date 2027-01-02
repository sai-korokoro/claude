"""시트 장식 그림 (모두 새로 그린 SVG — 공식 로고 · 삽화 없음) → sheet/images/*.png. 그림을 고쳤을 때만 돌린다.

    python3 art.py      # 깔려 있는 playwright(node)로 2배 크기 PNG 를 만든다. 이름 끝 -d 는 다크 모드용
"""
import json
import math
import pathlib
import subprocess

OUT = pathlib.Path(__file__).resolve().parent.parent / 'sheet' / 'images'
LIGHT = {'g1': '#3d3a3b', 'g2': '#6e6b6c', 'g3': '#bdbbbc', 'g4': '#e3e2e2'}
DARK = {'g1': '#b9b5b7', 'g2': '#8a8688', 'g3': '#5d595b', 'g4': '#423f41'}
ART = {}   # 이름: (폭, 높이, 그림, 다크 모드용도 만들지, viewBox)


def add(name, w, h, body, both=True, vb=None):
    ART[name] = (w, h, body, both, vb or (w, h))


def leaf(x, y, r, k=1.0):
    return f'<path transform="translate({x:.1f} {y:.1f}) rotate({r}) scale({k})" d="M0 0C5-9 16-9 22 0 16 7 6 7 0 0z"/>'


def clover(x, y, k=1.0, c='var(--g1)'):
    return (f'<g fill="{c}" transform="translate({x} {y}) scale({k})">' + ''.join(f'<path transform="rotate({r + 45})" d="M0 0C-9-4-9-13-4-13-1-13 0-11 0-10 0-11 1-13 4-13 9-13 9-4 0 0z"/>' for r in (0, 90, 180, 270))
            + f'<path d="M0 0c2 8 5 12 9 15" fill="none" stroke="{c}" stroke-width="2"/></g>')


side = ''.join(leaf(24 + math.sin(i * .9) * 9, 300 - i * 25, -150 if i % 2 else -35, .9) + leaf(348 - math.sin(i * .9) * 9, 300 - i * 25, -30 if i % 2 else -145, .9) for i in range(9))
add('vine', 372, 350, '<g fill="var(--g1)"><path d="M28 318C10 250 44 200 22 130 14 90 50 60 120 40M344 318c18-68-16-118 6-188 8-40-28-70-98-90" fill="none" stroke="var(--g1)" stroke-width="2.5"/>'
    + side + leaf(60, 70, -40) + leaf(92, 52, -10) + leaf(312, 70, -140) + leaf(280, 52, -170) + '</g>' + clover(112, 26, 1.1) + clover(258, 26, 1.1) + clover(318, 296))
add('stem', 38, 1340, '<path d="M10 1336C4 900 12 440 8 22" stroke="var(--g3)" stroke-width="7" fill="none"/><g fill="var(--g3)">'
    + ''.join(leaf(8, y, -65 if i % 2 else -115, 1.1) for i, y in enumerate((95, 190, 330, 480, 640, 800, 960, 1120))) + '</g>' + clover(9, 22, 1, 'var(--g3)'))
add('clover', 28, 28, clover(14, 13, .9))
add('hero', 382, 392, '''<g stroke="var(--g1)" stroke-width="2" fill="none"><path d="M90 62h44l10 24M292 62h-56l-10 30M88 160h72M294 158h-60M106 244h42M268 226l-50-56M262 326h-24M92 340h52"/></g><g fill="var(--g2)"><path d="M150 200c-22 40-32 110-30 150h142c4-50-6-110-30-150z"/><path d="M120 204c-16-30-20-70-10-92l18 6c-4 24 4 50 24 74zM256 210c20 20 30 50 30 86l-18 4c-6-34-14-54-30-66z"/><path d="M146 372l6 16h30l2-22zM200 366l2 22h30l6-16z"/></g><path fill="var(--g1)" d="M104 118 128 20l12 4-22 98zM98 108l34 10-3 8-34-10z"/><path fill="var(--g3)" d="M134 128c0-48 114-48 114 0 2 30-10 64-28 76h-58c-18-12-30-46-28-76z"/><path fill="var(--g4)" d="M150 138c20 4 60 2 82-4 6 30-8 64-40 66-32-2-46-32-42-62z"/><path fill="var(--g1)" d="M124 122c6-52 46-74 84-64 32 8 48 34 50 60-40 14-94 16-134 4z"/><g fill="var(--g1)"><ellipse cx="172" cy="160" rx="6" ry="10"/><ellipse cx="212" cy="160" rx="6" ry="10"/></g><path d="M184 184q8 6 16 0" stroke="var(--g1)" stroke-width="2.5" fill="none"/><path d="M276 274c26 16 26 64 0 84M276 274v84M258 316h48" fill="none" stroke="var(--g1)" stroke-width="3"/><path fill="var(--g1)" d="M98 356c14-14 34-14 42 0-6 12-32 14-42 0z"/>''')
for i, d in enumerate(('<path d="M25 8 14 22l3 3L30 12l1-5zM12 21l8 8M15 26l-6 6" />','<path d="M7 12c5-2 9-1 12 2 3-3 7-4 12-2v17c-5-2-9-1-12 2-3-3-7-4-12-2zM19 14v17"/>','<path d="M19 31C5 21 7 10 14 10c3 0 5 3 5 5 0-2 2-5 5-5 7 0 9 11-5 21zM13 16c2 0 3 2 3 4M25 16c-2 0-3 2-3 4"/>')):   # 검과 지팡이 · 책 · 하트
    add(f'ab{i + 1}', 38, 38, f'<circle cx="19" cy="19" r="18" fill="#fff"/><g fill="none" stroke="#231f20" stroke-width="2.2" stroke-linejoin="round" transform="translate(3.8 3.8) scale(.8)">{d}</g>', False)


def paint(s, c):
    for k, v in c.items():
        s = s.replace(f'var(--{k})', v)
    return s


def svg(w, h, body, vb):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {vb[0]} {vb[1]}" preserveAspectRatio="none">{body}</svg>'


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = []
    for n, (w, h, body, both, vb) in ART.items():
        jobs.append([str(OUT / f'{n}.png'), w, h, svg(w, h, paint(body, LIGHT), vb)])
        if both:
            jobs.append([str(OUT / f'{n}-d.png'), w, h, svg(w, h, paint(body, DARK), vb)])
    js = '''const {chromium}=require('playwright');let s='';process.stdin.on('data',d=>s+=d).on('end',async()=>{const b=await chromium.launch(),p=await b.newPage({deviceScaleFactor:2});
for(const [f,w,h,g] of JSON.parse(s)){await p.setViewportSize({width:w,height:h});await p.setContent('<style>*{margin:0}svg{display:block}</style>'+g);await p.screenshot({path:f,omitBackground:true})}await b.close()})'''
    subprocess.run(['node', '-e', js], input=json.dumps(jobs), text=True, check=True)
    print('그림', len(jobs), '개 →', OUT)
