"""같은 값 되풀이 지우기 (audit.js 다음에): python3 roll20kit/rmsame.py <시트> [건너뛸 '선택자|속성' ...]
audit json 의 sameVal 중 Roll20 기본이 밑인 것 · 원본에 그 속성 이름이 그대로 없는 것(줄임 속성의 일부)은 건너뛴다."""
import json, re, sys, os
n = sys.argv[1]; skip = set(sys.argv[2:])
HERE = os.path.dirname(os.path.abspath(__file__))
R = os.path.join(HERE, '..', n, 'roll20')
src = [f for f in os.listdir(R + '/src') if f.endswith('.src.css')]
path = f'{R}/src/{src[0]}' if src else f'{R}/sheet/' + json.load(open(R + '/sheet/sheet.json'))['css']
css = open(path, encoding='utf-8').read()
rep = json.load(open(os.path.join(HERE, 'out', 'audit', n + '.json')))
norm = lambda s: re.sub(r'["\'\s]', '', s)
def split_decls(body):
    out, d, cur = [], 0, ''
    for ch in body:
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        if ch == ';' and d == 0: out.append(cur); cur = ''; continue
        cur += ch
    if cur.strip(): out.append(cur)
    return out
done, skipped = [], []
for x in rep['sameVal']:
    m = re.match(r'^(.*?) \{ (.*?) \}(.*)$', x)
    sel, prop, rest = m.group(1), m.group(2), m.group(3)
    if 'Roll20 기본' in rest or f'{sel}|{prop}' in skip: skipped.append(f'{sel}|{prop}'); continue
    hit = False
    for rm in re.finditer(r'([^{}]+)\{([^{}]*)\}', css):
        s0 = re.sub(r'/\*.*?\*/', '', rm.group(1), flags=re.S)
        if norm(s0) != norm(sel): continue
        ds = split_decls(rm.group(2))
        keep = [d for d in ds if d.split(':', 1)[0].strip().lower() != prop]
        if len(keep) == len(ds): continue
        body = ';'.join(keep)
        if keep:
            new = rm.group(1) + '{' + body + '}'
        else:   # 빈 규칙은 통째로 (그 줄이 규칙 하나뿐이면 줄도)
            new = ''
        a, b = rm.span()
        if not new:   # 규칙이 통째로 빠지면: 선택자 앞 줄바꿈(rm.group(1) 에 들어 있음)은 두고 뒤 줄바꿈을 지워 빈 줄이 안 남게
            new = re.match(r'\s*', rm.group(1)).group(0)
            if '\n' in new and css[b:b + 1] == '\n': b += 1
        css = css[:a] + new + css[b:]; hit = True; done.append(f'{sel} {{{prop}}}'); break
    if not hit: skipped.append(f'{sel}|{prop} (원본 없음)')
open(path, 'w', encoding='utf-8').write(css)
print(f'{n}: 지움 {len(done)}'); [print('   -', d) for d in done]; print('   건너뜀:', len(skipped)); [print('   ·', s) for s in skipped]
