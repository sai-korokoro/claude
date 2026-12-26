"""에모크로아 TRPG Roll20 시트 빌드.

src/emoklore.src.html 의 <!--@...--> 자리를 능력치 · 기능 · 채팅 카드 · 워커로 채워 sheet/emoklore.html 을,
src/emoklore.src.css 의 /*@...*/ 자리를 눈금 규칙과 좌표로 그린 그림(파형 · 10면체 · 인물 · 연필)으로 채워 sheet/emoklore.css 를 만든다.
능력치 · 기능 · 감정 목록은 여기 한 곳에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

    python3 build.py
"""
import json
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

CARD_DICE = 20      # 채팅 카드에 그리는 주사위 수. 나머지는 숫자로
ABILITIES = {'body': '신체', 'dex': '재주', 'spirit': '정신', 'sense': '오감', 'intel': '지력', 'charm': '매력', 'social': '사회', 'luck': '운세'}
# 기능: 열쇠, 이름, 고를 수 있는 능력, 꼴 — b 기본(＊, 레벨 1 고정) · x EX(★, 포인트 두 배) · k 종류를 적음 · h 판정치가 능력의 절반(올림)이고 레벨을 안 더함
GROUPS = [
    ('조사계 기능', [('investigate', '조사', 'dex', 'b'), ('search', '검색', 'intel', ''), ('insight', '통찰', 'intel', ''), ('mapping', '지리', 'dex sense', ''), ('intuition', '직감', 'spirit luck', ''), ('appraise', '감정', 'sense intel', '')]),
    ('지각계 기능', [('perceive', '지각', 'sense', 'b'), ('observe', '관찰안', 'sense', ''), ('listen', '청각', 'sense', ''), ('taste', '감선', 'sense', ''), ('danger', '위기 감지', 'sense luck', ''), ('psychic', '영감', 'spirit luck', 'x')]),
    ('교섭계 기능', [('negotiate', '교섭', 'charm', 'b'), ('manners', '사교술', 'social', ''), ('debate', '논쟁', 'intel', ''), ('allure', '매료', 'charm', ''), ('psychology', '심리', 'spirit intel', '')]),
    ('지식계 기능', [('knowledge', '지식', 'intel', 'b'), ('expert', '전문 지식', 'intel', 'k'), ('news', '뉴스', 'social', 'b'), ('informed', '정보통', 'sense social', ''), ('industry', '업계', 'social charm', 'k')]),
    ('운동계 기능', [('athletics', '운동', 'body', 'b'), ('speed', '속도', 'body', ''), ('strength', '힘', 'body', ''), ('acrobat', '곡예', 'body dex', ''), ('dive', '다이빙', 'body', ''), ('brawl', '격투', 'body', 'b'), ('martial', '무술', 'body', 'k'), ('throwing', '투척', 'dex', 'b'), ('shooting', '사격', 'dex sense', 'xk'), ('secret', '오의', 'body spirit dex', 'xk')]),
    ('생존계 기능', [('survival', '생존', 'body', 'b'), ('endure', '내구', 'body', ''), ('ego', '자아', 'spirit', 'b'), ('grit', '끈기', 'spirit', ''), ('firstaid', '응급처치', 'intel', 'bh'), ('medicine', '의술', 'dex intel', ''), ('revive', '소생', 'intel spirit', 'xh')]),
    ('특수 기능', [('craft', '세공', 'dex', 'b'), ('technique', '기교', 'dex', 'k'), ('art', '예술', 'dex spirit sense', 'k'), ('pilot', '조종', 'dex sense intel', 'k'), ('cipher', '암호', 'intel', ''), ('computer', '전뇌', 'intel', ''), ('conceal', '은폐', 'dex social luck', ''), ('fortune', '행운', 'luck', 'b'), ('greatluck', '강운', 'luck', 'x')]),
]
SKILLS = [s for _, g in GROUPS for s in g]
KINDS = [s for s in SKILLS if 'k' in s[3]]      # 여러 번 익힐 수 있는 기능 → 「그 밖의 기능」 줄
EMOTIONS = {
    '욕망': '자기 과시,소유,본능,파괴,우월감,나태,도피,호기심,스릴', '정념': '기쁨,분노,슬픔,행복,불안,혐오,공포,질투,원망', '이상': '정의,숭배,선악,희망,향상,이성,승리,질서,동경,무아',
    '관계': '우정,사랑,연심,의존,존경,경멸,보호,지배,봉사,어리광', '상처': '후회,고독,체념,절망,부정,의문,죄책감,광기,열등감',
}
COLS = '<span>레벨</span><span>능력</span><span>판정치</span>'


# ── 칸
def inp(name, title, kind='text'):
    return f'<input type="{kind}" name="attr_{name}" title="{title}">'


def num(name, title):
    return inp(name, title, 'number')


def area(name, title):
    return f'<textarea name="attr_{name}" title="{title}"></textarea>'


def btn(cls, act, title, body=''):
    return f'<button type="action" class="{cls}" name="act_{act}" title="{title}">{body}</button>'


def meter(attr, n, title, cls, cell, none=''):
    """누른 칸까지 차는 눈금: 숨은 거울(.cur) 뒤의 형제 .mt 가 값만큼 켜진다 (규칙은 meter_css). 지금 값의 칸에는 한 칸 줄이는 .z 가 덮인다"""
    def radio(c, v, body=''):
        return f'<label class="mk {c}" title="{title} {v}"><input type="radio" name="attr_{attr}" value="{v}">{body}</label>'
    cells = ''.join(f'<div class="q">{radio("f", i, cell(i))}{radio("z", i - 1)}</div>' for i in range(1, n + 1))
    return f'<input type="hidden" class="cur" name="attr_{attr}" value="{none}"><input type="radio" class="none" name="attr_{attr}" value="{none}" checked>', f'<div class="mt {cls}">{cells}</div>'


# ── 머리 · 신상
AMP = [14, 20, 26, 32, 38, 45, 52, 59, 66, 74]      # 레벨마다 파형의 높이, 막대 다섯의 비율
PAT = [(.35, .7, 1, .6, .3), (.3, .8, .55, 1, .4), (.5, 1, .65, .85, .3)]


def wave():
    cur, mt = meter('resonance', 10, '∞공명', 'wv', lambda i: f'<span class="bars">{"<i></i>" * 5}</span><b>{i}</b>')
    return cur + f'<div class="lvb"><b>∞공명</b>{num("resonance", "∞공명 레벨")}</div>' + mt


def vital(attr, name, n):
    cur, mt = meter(attr, n, name, 'gz', lambda i: '<span></span>')
    return f'<div class="vt">{cur}<input type="hidden" class="mx" name="attr_{attr}_max" value=""><div class="vn"><b>{name}</b>{num(attr, name)}<span>/</span><span name="attr_{attr}_max"></span></div>{mt}</div>'


def emotion(attr, name):
    opts = '<option value="" selected></option>' + ''.join(f'<optgroup label="{k}">' + ''.join(f'<option value="{e}">{e}</option>' for e in v.split(',')) + '</optgroup>' for k, v in EMOTIONS.items())
    return f'<div class="dm"><b>{name}</b><select name="attr_{attr}" title="{name} 감정">{opts}</select><span name="attr_{attr}_kind"></span></div>'


# ── 기능 줄: 이름(누르면 판정) · 종류 | 레벨 | 능력 | 판정치
def choice(attr, keys, title, first=None):
    return f'<div class="a se"><select name="attr_{attr}" title="{title}">' + ''.join(f'<option value="{k}"{" selected" if k == (first or keys[0]) else ""}>{ABILITIES[k]}</option>' for k in keys) + '</select></div>'


def levels(attr):
    return meter(attr, 3, '레벨', 'lv', lambda i: '<span></span>', '0')


def skill(key, name, abilities, form):
    keys, base = abilities.split(), 'b' in form
    mark = '＊' if base else '★' if 'x' in form else ''
    cur, mt = ('', '<div class="lv bs"><div class="q"><span></span></div></div>') if base else levels(f'sk_{key}')
    return (f'<div class="rw">{cur}<div class="n">' + btn('nb', f'r{key}', f'{name} 판정', (f'<sup>{mark}</sup>' if mark else '') + f'<span>{name}</span>')
            + (area(f'kind_{key}', f'{name} 종류') if 'k' in form else '') + f'</div>{mt}'
            + (choice(f'ab_{key}', keys, f'{name} 능력') if len(keys) > 1 else f'<div class="a"><span>{ABILITIES[keys[0]]}</span></div>') + f'<div class="tg"><span name="attr_tg_{key}"></span></div></div>')


def group(name, skills):
    return f'<div><div class="gh"><b>{name}</b>{COLS}</div>\n' + '\n'.join(skill(*s) for s in skills) + '</div>'


def extra():
    """그 밖의 기능: 기능을 바꾸면 고를 수 있는 능력도 바뀐다 (extra_css). 이름 글자는 워커가 넣는다"""
    cur, mt = levels('level')
    opts = ''.join(f'<option value="{s[0]}"{" selected" if s is KINDS[0] else ""}>{s[1]}</option>' for s in KINDS)
    return (f'<div class="rw">{cur}<input type="hidden" class="ks" name="attr_skill" value="{KINDS[0][0]}"><div class="n">' + btn('nb', 'roll', '판정', '<sup>★</sup><span name="attr_name"></span>')
            + f'<div class="se pk"><select name="attr_skill" title="기능">{opts}</select></div>{area("kind", "종류")}</div>{mt}{choice("ability", list(ABILITIES), "능력", KINDS[0][2])}<div class="tg"><span name="attr_target"></span></div></div>')


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def template():
    # 굴린 주사위: computed::dN = 눈, computed::sN = 0 없음 · 1 판정치보다 큼 · 2 판정치 이하 · 3 이 1 · 4 가 10
    dice = ''.join(when(f'rollTotal() computed::s{i} {s}', f'<span class="sheet-die{c}">{{{{computed::d{i}}}}}</span>')
                   for i in range(1, CARD_DICE + 1) for s, c in ((1, ''), (2, ' sheet-ht'), (3, ' sheet-on'), (4, ' sheet-tn')))
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    return fill(t, {'DICE': dice, 'KV': ''.join(when(f'k{i}', f'<span class="sheet-kv">{{{{k{i}}}}}<b>{{{{v{i}}}}}</b></span>') for i in (1, 2, 3, 4))})


# ── 그림: Roll20 은 CSS 에 data 주소를 못 쓰므로 다각형으로 오려 그린다
def poly(points, w, h, rule=''):
    f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    return f'clip-path:polygon({rule}{",".join(f"{f(x / w * 100)}% {f(y / h * 100)}%" for x, y in points)})'


def d10():
    """10면체 (34 x 36): 바깥 육각형에서 면 넷을 뺀다"""
    pts = [(17, 0), (34, 12), (34, 24), (17, 36), (0, 24), (0, 12), (17, 0)]
    for hole in ([(17, 5), (10, 20), (17, 24), (24, 20)], [(7, 21), (4, 14), (4, 22), (14, 30)], [(27, 21), (30, 14), (30, 22), (20, 30)]):
        pts += hole + [hole[0], (17, 0)]
    return poly(pts, 34, 36, 'evenodd,')


def person():
    """초상화가 없을 때의 윤곽 (178 x 172): 단발머리 인물의 왼쪽 반을 그려 뒤집는다"""
    start = (89, 0)
    curves = [((59, 0), (40, 21), (40, 53)), ((40, 62), (42, 70), (45, 78)), ((41, 92), (33, 98), (24, 102)), ((34, 104), (44, 103), (52, 99)), ((56, 104), (61, 108), (66, 111)),
              ((66, 111), (66, 126), (66, 126)), ((35, 131), (7, 143), (0, 172))]
    out = [start]
    for a, b, c in curves:
        p0 = out[-1]
        for i in range(1, 9):
            t = i / 8
            out.append(tuple((1 - t) ** 3 * p0[k] + 3 * (1 - t) ** 2 * t * a[k] + 3 * (1 - t) * t * t * b[k] + t ** 3 * c[k] for k in (0, 1)))
    return poly(out + [(178 - x, y) for x, y in reversed(out[1:])], 178, 172)


def shapes():
    pencil = [(8.7, 2.9), (11.1, 5.3), (4.6, 11.8), (0.7, 13.3), (2.2, 9.4), (8.7, 2.9), (9.8, 1.8), (11, 0.6), (13.4, 3), (12.2, 4.2), (9.8, 1.8)]   # 몸통 + 폭 없는 다리 + 꼭지
    done = [(1, 7.4), (2.8, 5.6), (5.4, 8.2), (11.2, 2.4), (13, 4.2), (5.4, 11.8)]
    bars = {}
    for c, h in enumerate(AMP):
        for b, q in enumerate(PAT[c % 3]):
            bars.setdefault(int(h * q + .5), []).append(f'.emk .wv .q:nth-child({c + 1}) i:nth-child({b + 1})')
    return '\n'.join([f'.emk .d10{{{d10()}}}', f'.emk .por i{{{person()}}}', f'.emk .repcontrol button.repcontrol_edit::before{{{poly(pencil, 14, 14)}}}',
                      f'.emk .repcontainer.editmode ~ .repcontrol button.repcontrol_edit::before{{{poly(done, 14, 14)}}}'] + [f'{",".join(s)}{{height:{h}px}}' for h, s in sorted(bars.items())])


def meter_css():
    """눈금: 값보다 큰 칸은 꺼지고(--c), 지금 값의 칸에는 .z 가 덮인다. 최대치를 넘는 HP · MP 칸은 점선"""
    zero = ['""', '"0"']
    off = [','.join(f'.emk .cur[value={z}] ~ .mt .q' for z in zero) + ',.emk .cur[value^="-"] ~ .mt .q{--c:var(--dim)}'] + [f'.emk .cur[value="{v}"] ~ .mt .q:nth-child(n+{v + 1}){{--c:var(--dim)}}' for v in range(1, 16)]
    cover = ','.join(f'.emk .cur[value="{v}"] ~ .mt .q:nth-child({v}) label.mk.z' for v in range(1, 17)) + '{display:block}'
    over = ','.join(f'.emk .mx[value="{v}"] ~ .gz .q:nth-child(n+{v + 1}) span' for v in range(1, 16)) + '{background:none;border:1px dashed var(--line)}'
    calm = ','.join(f'.emk .cur[value={z}] ~ .lvb input[type=number]' for z in zero + [f'"{v}"' for v in range(1, 10)]) + '{--fg:var(--cy)}'
    return '\n'.join(off + [cover, over, calm])


def extra_css():
    """그 밖의 기능의 기능마다: 쓸 수 없는 능력은 목록에서 빼고, 하나뿐이면 고르기 표시를 없앤다. EX 는 별표"""
    row = lambda k, rest: f'.emk .ks[value="{k}"] ~ {rest}'
    one = [k for k, _, a, _ in KINDS if ' ' not in a]
    return '\n'.join([row(k, '.a option') + ''.join(f':not([value="{x}"])' for x in a.split()) + '{display:none}' for k, _, a, _ in KINDS]
                     + [','.join(row(k, '.a::after') for k in one) + '{display:none}', ','.join(row(k, '.a select') for k in one) + '{pointer-events:none}',
                        ','.join(row(k, '.n sup') for k, _, a, f in KINDS if 'x' in f) + '{display:block}'])


def fill(text, parts, form='<!--@{}-->'):
    for key, val in parts.items():
        mark = form.format(key)
        assert text.count(mark) == 1, (mark, text.count(mark))
        text = text.replace(mark, val)
    return text


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {
        'ABILITY': js(ABILITIES), 'SKILLS': '{\n' + ',\n'.join(f'  {k}: {js([n, a.split(), f])}' for k, n, a, f in SKILLS) + '\n}', 'EMOTION': js({e: k for k, v in EMOTIONS.items() for e in v.split(',')}), 'CARD': str(CARD_DICE)}, '/*@{}*/')
    html = fill((SRC / 'emoklore.src.html').read_text(encoding='utf-8'), {
        'WAVE': wave(), 'HP': vital('hp', 'HP', 16), 'MP': vital('mp', 'MP', 12), 'EMOTIONS': ''.join(emotion(*e) for e in (('emo_outer', '겉'), ('emo_inner', '속'), ('emo_root', '근원'))),
        'ABILITIES': ''.join(f'<div class="ab"><b>{t}</b>{num(k, t)}</div>' for k, t in ABILITIES.items()), 'LEFT': '\n'.join(group(*g) for g in GROUPS[:4]), 'RIGHT': '\n'.join(group(*g) for g in GROUPS[4:]),
        'COLS1': COLS, 'COLS2': COLS, 'EXTRA': extra(), 'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    css = fill((SRC / 'emoklore.src.css').read_text(encoding='utf-8'), {'METER': meter_css(), 'EXTRA': extra_css(), 'SHAPES': shapes()}, '/*@{}*/')
    return html, css


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.emk')
    OUT.mkdir(exist_ok=True)
    (OUT / 'emoklore.html').write_text(html, encoding='utf-8')
    (OUT / 'emoklore.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'emoklore.html', len(html), OUT / 'emoklore.css', len(css))
