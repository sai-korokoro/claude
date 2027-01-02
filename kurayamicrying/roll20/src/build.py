"""쿠라야미쿠라인 Roll20 시트 빌드.

src/*.src.* 의 @ 자리를 칸 · 채팅 카드 · 워커로 채워 sheet/kurayamicrying.html · css 를 만든다.

    python3 build.py
"""
import json
import pathlib
import random
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

ABILITY = {'brain': '두뇌', 'mind': '정신', 'body': '육체'}
TYPES = [('pc', '캐릭터 시트'), ('ruin', '파멸자 시트'), ('odd', '괴이 시트')]
EROSION, SANITY, TIES, DICE = 20, 10, 5, 3      # 침식 · 이성 눈금 수, 인연 줄 수, 카드에 그리는 주사위 수
FACES = [(1, 'cr', '대성공'), (2, 'ok', '성공'), (3, 'ng', '실패'), (4, 'fb', '대실패'), (5, 'fb', '파멸'), (6, 'ok', '생환')]      # 워커의 s1~s3
ROWS = [('name', '명칭'), ('timing', '타이밍'), ('target', '대상'), ('dodge', '회피'), ('ban', '금칙'), ('stack', '효과의 중복')]
CHARM = '「같은 장면에 있는 자신 이외의 캐릭터」의 다이스를 전부 다시 굴리게 한다(단, 확보해 둔 눈과 바꾼 뒤에는 다시 굴릴 수 없다).'
WEAPON = '전투 중 「자신을 포함해 같은 장면에 있는 캐릭터 1명」이 공격에 성공했을 때, 대미지를 정하는 데 쓰는 다이스를 하나 늘린다.'
MED = '세션 중 언제든지 자신의 {} 2점 {}. 또는 자신의 【능력치】를 하나 「회복」한다.'


def inp(name, title, cls='', kind='text'):
    return f'<input type="{kind}"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="attr_{name}" title="{title}">'


def num(name, title, cls=''):
    return inp(name, title, cls, 'number')


def area(name, title, cls=''):
    return f'<textarea{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="attr_{name}" title="{title}"></textarea>'


def tick(name, title, text=''):
    return f'<label class="ck kk" title="{title}"><input type="checkbox" name="attr_{name}" value="1"><i></i>{f"<span>{text}</span>" if text else ""}</label>'


def dice(act, name):
    return f'<button type="action" class="rbt" name="act_{act}" title="{name} 판정"><i class="d6"></i><span>{name}</span></button>'


def bubble(act, title):
    return f'<div class="sy"><button type="action" class="ic" name="act_{act}" title="{title}: 채팅으로"><i class="bb"></i></button></div>'


def side(title, body, cls=''):
    return f'<div class="box v{" " + cls if cls else ""}"><div class="lb"><b>{title}</b></div>{body}</div>'


def stats():
    return ''.join(f'<div class="stat"><div class="sh">{dice(k, n)}{tick(k + "_bad", n + " 실조", "실조")}</div>{num(k, n)}</div>' for k, n in ABILITY.items())


def ties():
    rows = ''.join(f'<div class="r"><div class="n"><span>{i}</span></div>{inp(f"tie{i}_name", f"인연 {i} 대상")}{inp(f"tie{i}_feel", f"인연 {i} 감정", "c")}<div>{tick(f"tie{i}_help", f"인연 {i} 원호")}</div></div>' for i in range(1, TIES + 1))
    return f'<div class="r h"><div></div><div>대상</div><div>감정</div><div>원호</div></div>{rows}<div class="itv"><div><b class="x-pc">막간 작성</b><b class="x-ru">막간 개입</b></div><div>{tick("interlude1", "1회째", "1회째")}</div><div>{tick("interlude2", "2회째", "2회째")}</div></div>'


def gauge(key, act, name, n):
    """눌러서 채우는 눈금. 숨은 칸 = 값의 거울 (형제 선택자용)"""
    base = '<input type="hidden" class="g0" name="attr_erosion_base" value="">' if key == 'erosion' else ''
    return (f'<div class="gauge {act}g"><div class="gl"><b>{name}</b></div>{num(key, name) if key == "erosion" else ""}<div class="tk {act}">{base}<input type="hidden" class="g1" name="attr_{key}" value="">'
            + ''.join(f'<button type="action" name="act_{act}{i}" title="{name} {i}">{i}</button>' for i in range(1, n + 1)) + '</div></div>')


def exist(level):
    return f'<div class="ex"><div class="lb"><b>존재점</b></div><div><span>초기치</span>{num("exist_base", "존재점 초기치", "nb")}</div><div><span>현재치</span>{num("exist", "존재점 현재치", "nb")}</div></div>' + level


def items():
    cell = lambda k, n, notes: f'<div><div class="q"><b>{n}</b>{num(k, n + " 수", "nb")}<span>개</span>{bubble("say" + k, n)}</div>{notes}</div>'
    med = f'<p class="x-pc">{MED.format("침식을", "줄인다")}</p><p class="x-ru">{MED.format("존재점을", "회복한다")}</p>'
    return f'<div class="items">{cell("medicine", "약", med)}{cell("charm", "부적", f"<p>{CHARM}</p>")}{cell("weapon", "무기", f"<p>{WEAPON}</p>")}</div>'


def taint(i, heads):
    return f'<div class="th c{len(heads)}">' + ''.join(f'<div class="tc"><span>{t}</span>{inp(f"taint{i}_{k}", f"부정 {i} {t}")}</div>' for k, t in heads) + bubble(f'taint{i}' + ('r' if len(heads) == 6 else ''), f'부정 {i}') + f'</div>{area(f"taint{i}_effect", f"부정 {i} 효과")}'


def madness():
    two = lambda k, n: f'<div class="mr"><div class="ml"><b>{n}</b></div><div>{inp(k + "_name", n + " 이름", "nm")}{area(k, n + " 효과")}</div>{bubble("say" + k, n)}</div>'
    return (f'<div class="mr"><div class="ml"><b>형질</b></div><div>{inp("madness", "형질", "nm")}</div><div class="sy"></div></div>{two("kurayami", "쿠라야미")}{two("tokoyami", "토코야미")}'
            f'<div class="mr"><div class="ml"><b>금기</b></div><div>{area("taboo", "금기")}</div>{bubble("saytaboo", "금기")}</div>')


def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def fill(text, parts, form):
    for key, val in parts.items():
        mark = form.format(key)
        assert mark in text, mark
        text = text.replace(mark, val)
    return text


def template():
    die = lambda i: ''.join(when(f'rollTotal() computed::s{i} {n}', f'<div class="sheet-die sheet-{c}"><b>{{{{computed::d{i}}}}}</b><span>{t}</span></div>') for n, c, t in FACES)
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {'DICE': ''.join(die(i) for i in range(1, DICE + 1))}, '<!--@{}-->')


def rough(nx, ny, depth, seed):
    """붓으로 그은 듯 고르지 않은 가장자리. 시트를 다시 지어도 같은 모양이 나오게 씨앗을 고정한다"""
    r, out = random.Random(seed), []
    j = lambda: f'{max(0, r.uniform(-.8, 1) * depth):.1f}px'
    far = lambda: f'calc(100% - {j()})'
    out += [f'{100 * i / nx:.1f}% {j()}' for i in range(nx)] + [f'{far()} {100 * i / ny:.1f}%' for i in range(ny)]
    out += [f'{100 - 100 * i / nx:.1f}% {far()}' for i in range(nx)] + [f'{j()} {100 - 100 * i / ny:.1f}%' for i in range(ny)]
    return ','.join(out)


def strip(points, t=.75):
    """꺾은선을 두께가 있는 다각형으로 (그림 칸 130 x 300 기준)"""
    return ','.join(f'{x / 1.3:.1f}% {y / 3:.1f}%' for x, y in [(x, y - t) for x, y in points] + [(x, y + t) for x, y in reversed(points)])


def styles():
    shape = json.loads((SRC / 'shapes.json').read_text(encoding='utf-8'))
    steps = lambda mark, decl: '\n'.join(f'.kyk .tk .{mark}[value="{i}"] ~ button[type=action]:nth-of-type(-n+{i}){{{decl}}}' for i in range(1, EROSION + 1))
    return fill((SRC / 'kurayamicrying.src.css').read_text(encoding='utf-8'), {
        'MAN': shape['man'], 'HEART': shape['heart'], 'FLAME': shape['flame'],
        'LINE1': strip([(0, 62), (20, 62), (58, 24)]), 'LINE2': strip([(0, 138), (20, 138), (58, 94)]), 'LINE3': strip([(0, 228), (18, 228), (52, 188)]),
        'ROUGH_LOGO': rough(26, 8, 3, 1), 'ROUGH_PAGE': rough(60, 80, 3, 2), 'ROUGH_MAD': rough(60, 20, 3, 3),
        'BASE': steps('g0', '--on:var(--deep)'), 'FILLED': steps('g1', 'background:var(--on);border-color:var(--on);color:var(--tx)')}, '/*@{}*/')


def build():
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {
        'ABILITY': json.dumps(ABILITY, ensure_ascii=False), 'ITEMS': json.dumps({'medicine': ['약', ''], 'charm': ['부적', CHARM], 'weapon': ['무기', WEAPON]}, ensure_ascii=False),
        'MED': json.dumps([MED.format('침식을', '줄인다'), MED.format('존재점을', '회복한다')], ensure_ascii=False), 'N': json.dumps({'erosion': EROSION, 'sanity': SANITY, 'ties': TIES, 'dice': DICE})}, '/*@{}*/')
    html = fill((SRC / 'kurayamicrying.src.html').read_text(encoding='utf-8'), {
        'TYPES': '<select name="attr_sheet_type" title="시트 종류">' + ''.join(f'<option value="{k}"{" selected" if k == "pc" else ""}>{t}</option>' for k, t in TYPES) + '</select>',
        'NAME': f'<div class="nm1"><div><b>이름</b></div>{inp("character_name", "이름", "big")}</div><div class="nm2"><div class="by"><span>작성자 (</span>{inp("author", "작성자")}<span>)</span></div><div class="nm3"><div><b>성별</b>{inp("sex", "성별")}</div><div><b>나이</b>{inp("age", "나이")}</div></div></div>',
        'LIFE': side('인생경력', '<div class="life">' + ''.join(f'<div><div class="cap">{t}</div>{inp(k, t, "c")}</div>' for k, t in (('job', '직업'), ('experience', '체험'), ('darkness', '마음의 어둠'))) + '</div>'),
        'STATS': stats(), 'TIES': ties(), 'GAUGES': gauge('erosion', 'er', '침식', EROSION) + gauge('sanity', 'sa', '이성', SANITY),
        'START': f'<div><b>침식의 초기치</b></div>{num("erosion_base", "침식의 초기치")}<div><b>이성</b></div>{num("sanity", "이성")}',
        'STATE': f'<div><b>다이스 킵</b>{num("keep", "확보한 눈", "nb")}</div>'
                 '<div><label class="seg sgt" title="평정 · 발광"><input type="checkbox" name="attr_mad" value="1"><i>평정</i><em>발광</em></label></div><div>' + dice('doom', '파멸').replace('<span>파멸', '<span>파멸 판정') + '</div>',
        'EXIST_RUIN': exist(f'<div class="ex2"><div class="lb"><b>괴이이름</b></div>{inp("odd_name", "괴이 이름")}<div class="sync"><i></i>{num("sync_level", "동조 레벨", "nb")}<span>동조 레벨</span></div></div>'),
        'EXIST_ODD': exist(f'<div class="box ex3"><div><b>기본 공격</b>{inp("basic_attack", "기본 공격")}</div></div>'),
        'ODD': f'<div class="box"><div class="f"><b>괴이 이름</b>{inp("character_name", "괴이 이름")}</div><div class="g3"><div class="f"><b>속성</b>{inp("trait", "속성")}</div><div class="f"><b>파멸자/원흉</b>{inp("culprit", "파멸자/원흉")}</div></div></div>',
        'FLAME': inp('odd_level', '괴이 레벨') + '<span>괴이 레벨</span>',
        'ITEMS': side('아이템', items(), 'x-pr'), 'TAINT_RUIN': side('부정', '<div class="taint">' + ''.join(f'<div>{taint(i, ROWS)}</div>' for i in (1, 2)) + '</div>', 'x-ru'),
        'TAINT_ODD': ''.join(f'<div class="ar">{area(f"arch{i}", f"원형 {i}")}<div>{taint(i, ROWS[:5])}</div></div>' for i in range(1, 6)),
        'SETTING': side('설정<span class="x-pr">·소지품</span>', area('setting', '설정 · 소지품', 'set'), 'seto'), 'MADNESS': madness(),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'}, '<!--@{}-->')
    return html, styles()


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.kyk')
    OUT.mkdir(exist_ok=True)
    (OUT / 'kurayamicrying.html').write_text(html, encoding='utf-8')
    (OUT / 'kurayamicrying.css').write_text(css, encoding='utf-8')
    print('wrote', len(html), len(css))
