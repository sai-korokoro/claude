"""아니마 아니무스 Roll20 시트 빌드.

src/anima.src.html 의 <!--@...--> 자리를 능력치 · 기능 · 표 · 채팅 카드 · 워커로 채워 sheet/animaanimus.html 을,
src/anima.src.css 의 /*@SHAPES*/ 자리를 좌표로 그린 그림(가시 반지 · 10면체 · 인물 · 연필)으로 채워 sheet/animaanimus.css 를 만든다.

    python3 build.py
"""
import math
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

CARD_DICE = 14      # 채팅 카드에 그리는 주사위 수 (worker.js 의 CARD_DICE 와 같아야 한다 — test.js 가 견줌). 나머지는 숫자로
# 혼백치: (속성, 이름, 능력치 둘, 기능 다섯). 기능 속성은 sk_<이름>, 판정 단추는 r<이름> — worker.js 의 SKILLS 와 같다
GROUPS = [
    ('grit', '기개', [('str', '근력'), ('agi', '민첩')], [('brawl', '격투'), ('athletics', '운동'), ('chase', '추적/도주'), ('coerce', '위압'), ('pilot', '조종')]),
    ('reason', '이지', [('int', '지능'), ('sen', '감각')], [('computer', '컴퓨터'), ('medicine', '의학'), ('stealth', '은밀'), ('perceive', '지각'), ('culture', '교양')]),
    ('desire', '욕망', [('wil', '의지'), ('cha', '매력')], [('negotiate', '교섭'), ('procure', '조달'), ('crime', '범죄'), ('ego', '자아'), ('art', '예술')]),
]
LEVELS = [(7, '능숙'), (3, '보통'), (1, '서툶')]


# ── 칸
def inp(name, title, kind='text'):
    return f'<input type="{kind}" name="attr_{name}" title="{title}">'


def num(name, title):
    return inp(name, title, 'number')


def area(name, title):
    return f'<textarea name="attr_{name}" title="{title}"></textarea>'


def check(name, title):
    return f'<label class="ck" title="{title}"><input type="checkbox" name="attr_{name}" value="1"><span></span></label>'


def btn(cls, act, title):
    return f'<button type="action" class="{cls}" name="act_{act}" title="{title}"></button>'


def mods():
    return f'<div class="md"><span>주사위 ±</span>{num("mod_dice", "다음 판정의 주사위 수정")}<span>성공치 ±</span>{num("mod_target", "다음 판정의 성공치 수정")}</div>'


# ── 능력치 → 혼백치 → 기능
def skill(key, name):
    marks = ''.join(f'<label class="lv{" g" if v == 7 else ""}" title="{t}"><input type="radio" name="attr_sk_{key}" value="{v}"{" checked" if v == 3 else ""}><span>{v}</span></label>' for v, t in LEVELS)
    return f'<div class="sk"><button type="action" class="skb" name="act_r{key}" title="{name} 판정"><i class="d10"></i><span>{name}</span></button><div class="lvs">{marks}</div></div>'


def group(key, name, abilities, skills):
    abs_ = ''.join(f'<div class="ab"><b>{t}</b>{num(k, t)}</div>' for k, t in abilities)
    return (f'<div class="gp"><div class="abs">{abs_}</div><div class="cn"></div>\n'
            f'<div class="gb"><div class="gh"><div class="k"><span name="attr_sp_{key}"></span></div><b class="gn">{name}</b><div class="gl"><span>능숙</span><span>보통</span><span>서툶</span></div></div>\n'
            + '\n'.join(skill(*s) for s in skills) + '</div></div>')


# ── 메모리아 · 이능력 줄. 앞의 숨은 칸은 사용 체크의 거울 (쓴 줄을 흐리게)
def memoria(pre, first):
    def emo(v, key, title):
        return f'<div class="em"><label class="ck o" title="표출 감정: {title}"><input type="radio" name="attr_{pre}emo" value="{v}"><span></span></label>{area(pre + key, f"감정({title})")}</div>'
    return (f'<div class="tr mr"><input type="hidden" class="uf" name="attr_{pre}used" value="0"><input type="radio" class="none" name="attr_{pre}emo" value="" checked><div class="nm">{first}</div><div>{area(pre + "target", "대상")}</div>'
            f'{emo("p", "pos", "긍정")}{emo("n", "neg", "부정")}<div class="c us">{check(pre + "used", "메모리아 사용")}</div></div>')


def power():
    return (f'<div class="tr pr"><div class="nm">{area("name", "이능력")}{btn("bub", "use", "이능력 사용")}</div><div>{area("timing", "타이밍")}</div><div class="c">{inp("target", "대상")}</div>'
            f'<div class="c">{inp("cost", "대가")}</div><div>{area("effect", "효과")}</div><div class="c">{inp("page", "참조 쪽")}</div></div>')


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def card_dice():
    """굴린 주사위: computed::dN = 눈, computed::sN = 0 없음 · 1 성공치보다 큼 · 2 성공치 이하 · 3 크리티컬(1)"""
    return ''.join(when(f'rollTotal() computed::s{i} {s}', f'<span class="sheet-die{c}">{{{{computed::d{i}}}}}</span>')
                   for i in range(1, CARD_DICE + 1) for s, c in ((1, ''), (2, ' sheet-ht'), (3, ' sheet-cr')))


def template():
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    for key, val in {'COLOR': ''.join(when(f'rollTotal() col {i}', f'<span class="sheet-c{i}"></span>') for i in (1, 2)), 'DICE': card_dice(),
                     'KV': ''.join(when(f'k{i}', f'<span class="sheet-kv">{{{{k{i}}}}}<b>{{{{v{i}}}}}</b></span>') for i in (1, 2, 3))}.items():
        assert f'<!--@{key}-->' in t, key
        t = t.replace(f'<!--@{key}-->', val)
    return t


# ── 그림: Roll20 은 CSS 에 data 주소를 못 쓰므로 다각형으로 오려 그린다
def poly(points, w, h, rule=''):
    f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    return f'clip-path:polygon({rule}{",".join(f"{f(x / w * 100)}% {f(y / h * 100)}%" for x, y in points)})'


def ring():
    """가시 반지 (150 x 150). 한 곳(-38.4도)이 끊겨 다른 반지가 지나가고, 맞은편 반지는 이것을 반 바퀴 돌린 것"""
    gap, half = -38.4, 11
    at = lambda r, a: (75 + r * math.cos(math.radians(a)), 75 + r * math.sin(math.radians(a)))
    angles = [gap + half + (360 - 2 * half) * i / 68 for i in range(69)]
    thorns = []
    for i in range(17):
        a = gap + 20 + 20 * i
        if a < gap + 342 and math.cos(math.radians(a)) <= .5:       # 겹치는 쪽에는 가시를 내지 않는다
            thorns.append((a, 9 if i % 2 else 14))
    outer = [(a, at(59, a)) for a in angles if not any(abs(a - t) < 4.3 for t, _ in thorns)]
    for t, size in thorns:
        outer += [(t - 4.3, at(59, t - 4.3)), (t + 2.9, at(59 + size, t + 2.9)), (t + 4.3, at(59, t + 4.3))]
    outer = [p for _, p in sorted(outer)]
    thick = outer + [at(53, a) for a in reversed(angles)]
    thin = [at(47.8, a) for a in angles] + [at(46.2, a) for a in reversed(angles)]
    return poly(thick + thin + [thin[0], thick[-1]], 150, 150)      # 얇은 안쪽 고리는 폭 없는 다리로 잇는다


def inset(face, d):
    """볼록 다각형을 d 만큼 안으로"""
    n = len(face)
    cx, cy = sum(x for x, _ in face) / n, sum(y for _, y in face) / n
    lines = []
    for i in range(n):
        (x1, y1), (x2, y2) = face[i], face[(i + 1) % n]
        a, b = y2 - y1, x1 - x2
        size = math.hypot(a, b)
        a, b = a / size, b / size
        c = a * x1 + b * y1
        if a * cx + b * cy > c:
            a, b, c = -a, -b, -c
        lines.append((a, b, c - d))
    out = []
    for i in range(n):
        (a1, b1, c1), (a2, b2, c2) = lines[i - 1], lines[i]
        det = a1 * b2 - a2 * b1
        out.append(((c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det))
    return out


def d10():
    """10면체 (20 x 21): 바깥 육각형에서 면 다섯을 뺀 선 그림"""
    top, bot, r1, r2, l1, l2 = (10, 1.2), (10, 19.8), (18.8, 8.3), (18.8, 12.7), (1.2, 8.3), (1.2, 12.7)
    a, b, m = (5.2, 11.3), (14.8, 11.3), (10, 14)
    out = inset([top, r1, r2, bot, l2, l1], -.75)
    pts = out + [out[0]]
    for face in ([top, b, m, a], [top, a, l2, l1], [top, r1, r2, b], [a, m, bot, l2], [b, r2, bot, m]):
        hole = inset(face, .75)
        pts += hole + [hole[0], out[0]]
    return poly(pts, 20, 21, 'evenodd,')


def person():
    """초상화가 없을 때의 윤곽 (150 x 190)"""
    out = [(75, 44)]

    def curve(p0, p1, p2, p3):
        for i in range(1, 9):
            t = i / 8
            out.append(tuple((1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * p1[k] + 3 * (1 - t) * t * t * p2[k] + t ** 3 * p3[k] for k in (0, 1)))

    k = .5523
    curve((75, 44), (75 + 28 * k, 44), (103, 75 - 31 * k), (103, 75))
    curve((103, 75), (103, 90), (96, 102), (88, 108))
    curve((88, 119), (110, 124), (128, 134), (134, 151))
    out.append((134, 190))
    return poly(out + [(150 - x, y) for x, y in reversed(out)], 150, 190)


def shapes():
    pencil = [(8.7, 2.9), (11.1, 5.3), (4.6, 11.8), (0.7, 13.3), (2.2, 9.4), (8.7, 2.9), (9.8, 1.8), (11, 0.6), (13.4, 3), (12.2, 4.2), (9.8, 1.8)]   # 몸통 + 폭 없는 다리 + 꼭지
    done = [(1, 7.4), (2.8, 5.6), (5.4, 8.2), (11.2, 2.4), (13, 4.2), (5.4, 11.8)]
    return '\n'.join([f'.anm .rg{{{ring()}}}', f'.anm .d10{{{d10()}}}', f'.anm .por i{{{person()}}}',
                      f'.anm .repcontrol button.repcontrol_edit::before{{{poly(pencil, 14, 14)}}}', f'.anm .repcontainer.editmode ~ .repcontrol button.repcontrol_edit::before{{{poly(done, 14, 14)}}}'])


def build():
    html = (SRC / 'anima.src.html').read_text(encoding='utf-8')
    for key, val in {
        'GROUPS': '\n'.join(group(*g) for g in GROUPS), 'MODS': mods(), 'MEMORIA': memoria('', area('name', '메모리아 이름')), 'PARTNER': memoria('partner_', '<b>파트너</b>'), 'POWER': power(),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'anima.src.css').read_text(encoding='utf-8')
    assert '/*@SHAPES*/' in css
    return html, css.replace('/*@SHAPES*/', shapes())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.anm')
    OUT.mkdir(exist_ok=True)
    (OUT / 'animaanimus.html').write_text(html, encoding='utf-8')
    (OUT / 'animaanimus.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'animaanimus.html', len(html), OUT / 'animaanimus.css', len(css))
