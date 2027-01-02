"""시트 장식 그림 (모두 새로 그린 SVG — 공식 로고 · 삽화 없음) → sheet/images/*.png. 그림을 고쳤을 때만 돌린다.

    python3 art.py      # 깔려 있는 playwright(node)로 2배 크기 PNG 를 만든다. 이름 끝 -d 는 다크 모드용
"""
import json
import math
import pathlib
import subprocess

OUT = pathlib.Path(__file__).resolve().parent.parent / 'sheet' / 'images'
K, W = '#26272d', '#ffffff'
ART = {}   # 이름: (폭, 높이, 그림, 다크 모드용도 만들지)


def add(name, w, h, body, both=True, vb=None):
    ART[name] = (w, h, body, both, vb or (w, h))


BR = 'M0 2C34 11 60 9 86 1c-2 9 14 13 34 9 30-6 46 7 80 3-34 11-50 0-78 6-16 4-22 10-30 7-9 2-12-6-18-8C52 14 26 19 5 25 8 17 4 10 0 2Z'
add('brush', 240, 26, f'<path d="{BR}" fill="{K}"/><path d="M84 13c5-4 10 0 8 4-2 3-6 2-6-1" fill="none" stroke="{W}" stroke-width="1.5"/><path d="M104 15c24-4 46 1 74-1" fill="none" stroke="{W}" stroke-width=".9"/>', vb=(200, 30))
add('swash', 300, 110, f'<path d="M8 12 292 4l-9 22 12 20-16 12 10 34-180 10L14 98l10-26L2 60l14-20Z" fill="#c9cbd0"/><path d="M40 20 260 14M30 88l210-6" stroke="{W}" stroke-width="2" opacity=".6"/>')
side = 'M24 4C17 42 27 74 15 104c-9 20-1 26 2 37 2 9-9 18-13 27 11 10 1 20 3 34 3 12 15 12 11 29-4 12 9 27 6 62-2 18-3 30 0 43'
add('frame', 280, 340, f'<g fill="none" stroke="{K}" stroke-linecap="round" stroke-linejoin="round"><path d="{side}" stroke-width="8"/><path d="{side}" stroke-width="8" transform="matrix(-1 0 0 1 280 0)"/>'
    '<path d="M14 9c28 9 44 5 62 7 10 10 20 9 30 1 14-9 26 2 40-2 18-9 28 3 42 4 14 3 18-6 32-5 18-2 26 1 46-5M14 331c28-9 44-5 62-7 10-10 20-9 30-1 14 9 26-2 40 2 18 9 28-3 42-4 14-3 18 6 32 5 18 2 26-1 46 5" stroke-width="7"/>'
    f'<path d="M118 17c18-7 28 4 42-2M118 323c18 7 28-4 42 2" stroke="{W}" stroke-width="1.5"/><path d="M19 110c8 3 9 12 2 13M261 110c-8 3-9 12-2 13M76 17c3 8 12 7 12 0M204 17c-3 8-12 7-12 0" stroke-width="3"/></g>')
SW = f'<g fill="none" stroke="{K}" stroke-width="4.5" stroke-linecap="round"><path d="M44 46H24C10 46 4 36 10 29c6-6 14-2 12 4M24 46c10-4 14-12 10-20-4-7-14-7-16-1M34 24c-2-8 4-14 12-12 6 2 6 9 0 9"/></g><g fill="{K}"><circle cx="10" cy="14" r="4"/><circle cx="6" cy="52" r="3"/><circle cx="52" cy="6" r="2.6"/></g>'
add('cloud-l', 60, 58, SW)
add('cloud-r', 60, 58, f'<g transform="matrix(-1 0 0 1 60 0)">{SW}</g>')
add('line', 200, 6, f'<path d="M0 2C40 0 120 1 200 3 130 5 60 6 1 5Z" fill="{K}"/>')
add('line-g', 200, 6, '<path d="M0 2C40 0 120 1 200 3 130 5 60 6 1 5Z" fill="#9a9ca3"/>', False)
add('flame', 60, 80, f'<path d="M30 78C13 78 4 66 4 53c0-13 8-17 10-29 5 4 7 8 7 12C27 28 23 16 35 3c-3 13 6 17 8 28 2-3 3-6 2-11 8 10 11 20 11 33 0 14-9 25-26 25Z" fill="{K}"/><path d="M12 10c5 3 4 8 0 10-3-3-3-6 0-10ZM50 4c3 3 2 6-1 7-2-2-2-4 1-7Z" fill="{K}"/>')
for n, c in (('curl', '#a1a3a9'), ('curl-k', '#74767d')):
    p = f'<path d="M6 16c-5-4-3-12 4-11 5 1 5 8 0 8M12 20c8 2 14-3 13-9-1-5-8-5-8 0M25 16c5 2 9 0 10-4" fill="none" stroke="{c}" stroke-width="2.2" stroke-linecap="round"/>'
    add(n + '-l', 40, 24, p, False)
    add(n + '-r', 40, 24, f'<g transform="matrix(-1 0 0 1 40 0)">{p}</g>', False)
add('oval', 100, 134, f'<ellipse cx="50" cy="67" rx="48" ry="65" fill="#83858c" stroke="{K}" stroke-width="3.5"/><ellipse cx="50" cy="67" rx="38" ry="55" fill="{W}"/>'
    + ''.join(f'<circle cx="{x}" cy="{y}" r="5" fill="#83858c"/>' for x, y in ((13, 48), (87, 48), (13, 86), (87, 86), (28, 22), (72, 22), (28, 112), (72, 112)))
    + f'<circle cx="50" cy="111" r="17" fill="{W}" stroke="{K}" stroke-width="2"/>')
scroll = ''.join(f'<g transform="translate({150 + math.cos(a) * 138:.0f} {112 + math.sin(a) * 104:.0f}) rotate({math.degrees(a) + 90:.0f})"><path d="M-9 4c-1-8 6-12 11-7 4 5-2 10-5 6" fill="none" stroke="{K}" stroke-width="4" stroke-linecap="round"/></g>'
                 for a in [i * math.pi / 8 for i in range(16)])
add('core', 300, 224, f'<ellipse cx="150" cy="112" rx="146" ry="108" fill="#d8dade"/>{scroll}<ellipse cx="150" cy="112" rx="132" ry="98" fill="{K}"/><ellipse cx="150" cy="112" rx="110" ry="80" fill="{W}"/><ellipse cx="150" cy="112" rx="105" ry="75" fill="none" stroke="{K}" stroke-width="2.4" stroke-dasharray=".1 4.4" stroke-linecap="round"/>')
add('vine', 70, 600, f'<rect width="70" height="600" fill="{K}"/><path d="M0 0h62c-4 70-10 90-30 140-22 50-34 70-22 130 10 50 52 90 46 150-4 50-40 60-44 110-4 30 10 50 20 70H0V430c8-30 36-60 20-110C8 280-2 250 0 200ZM70 180c-20 60-44 80-30 130 10 30 26 50 30 90Z" fill="#62646b"/>'
    f'<g fill="none" stroke="{K}" stroke-width="5" stroke-linecap="round"><path d="M14 120c-4-16 18-20 20-5 1 11-12 12-12 4M52 420c8-14 24-2 14 9-7 7-16-1-10-6"/></g>', False)
add('wave', 160, 90, '<g fill="none" stroke="#7a7c84" stroke-width="7" stroke-linecap="round"><path d="M58 52c-6-26 18-46 40-34 18 10 12 34-6 32-12-2-10-16 0-16"/><path d="M26 62h46M92 66h44"/></g>', False)
add('sun', 160, 90, '<path d="M80 6c10-5 20 0 24 7 12 0 18 9 16 18 9 6 9 18 1 24H39c-8-6-8-18 1-24-2-9 4-18 16-18 4-7 14-12 24-7Z" fill="#7a7c84"/>', False)
add('moon', 160, 90, '<g stroke="#8d9097" stroke-width="2.4" stroke-linecap="round">' + ''.join(
    f'<path d="M{80 + math.cos(a) * 48:.0f} {52 + math.sin(a) * 30:.0f}L{80 + math.cos(a) * (72 if i % 2 else 62):.0f} {52 + math.sin(a) * (46 if i % 2 else 40):.0f}"/>' for i, a in enumerate([math.pi + j * math.pi / 10 for j in range(11)])) + '</g>', False)

DARK = {K: '#e4e5e9', W: '#262626', '#c9cbd0': '#4a4b51', '#d8dade': '#3b3c42', '#83858c': '#6b6d74'}


def dark(s):
    for a, b in DARK.items():
        s = s.replace(a, b.upper())
    return s


def svg(w, h, body, vb):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {vb[0]} {vb[1]}" preserveAspectRatio="none">{body}</svg>'


if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = []
    for n, (w, h, body, both, vb) in ART.items():
        jobs.append([str(OUT / f'{n}.png'), w, h, svg(w, h, body, vb)])
        if both:
            jobs.append([str(OUT / f'{n}-d.png'), w, h, svg(w, h, dark(body), vb)])
    js = '''const {chromium}=require('playwright');let s='';process.stdin.on('data',d=>s+=d).on('end',async()=>{const b=await chromium.launch(),p=await b.newPage({deviceScaleFactor:2});
for(const [f,w,h,g] of JSON.parse(s)){await p.setViewportSize({width:w,height:h});await p.setContent('<style>*{margin:0}svg{display:block}</style>'+g);await p.screenshot({path:f,omitBackground:true})}await b.close()})'''
    subprocess.run(['node', '-e', js], input=json.dumps(jobs), text=True, check=True)
    print('그림', len(jobs), '개 →', OUT)
