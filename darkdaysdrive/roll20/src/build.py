"""다크 데이즈 드라이브 Roll20 시트 빌드 (킬데스 비즈니스 · 양키&요그=소토스 시트를 바탕으로 만듦).

src/darkdays.src.html 의 <!--@...--> 자리를 특기 · 관계 · 어빌리티 · 아이템 · 대미지 · 커스터마이즈 · 미션 · 트러블 …,
src/worker.js(sheet worker) · src/rolltemplate.html(채팅 카드)로 채워 sheet/darkdays.html 을,
src/darkdays.src.css 의 /*@GEN*/ 자리를 주사위 눈 규칙으로 채워 sheet/darkdays.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 특기 (공식 시트 순서): 열 글자 · 분야 · 2~12 특기. worker.js 의 SK 와 같아야 한다 (test.js 가 견줌)
FIELDS = [
    ('A', '배경', ['저주', '절망', '고아', '사별', '일반인', '사냥감', '동경', '친구', '도전자', '혈연', '영원']),
    ('B', '일', ['협박', '버리기', '납치', '훔치기', '해킹', '침입', '변장', '속이기', '숨기기', '엿보기', '캐내기']),
    ('C', '수색', ['화장실', '식사', '자연', '운동 시설', '거리', '우애회', '어둠', '사적', '문화 시설', '온천', '숙박']),
    ('D', '취미', ['술', '미식', '댄스', '스포츠', '건강', '패션', '연애', '페스티벌', '음악', '이야기', '학문']),
    ('E', '분위기', ['칠칠맞음', '느긋함', '따뜻함', '밝음', '달콤함', '평범함', '세련됨', '중후함', '조용함', '성실함', '차가움']),
    ('F', '전투법', ['인술', '고무술', '검술', '봉술', '권법', '싸움', '종합격투기', '레슬링', '군대격투술', '사격', '궁술']),
]
GAPS = ['a', 'b', 'c', 'd', 'e']   # 분야 오른쪽 공백 (a = 배경|일 … e = 분위기|전투법). 공식 시트에는 글자가 없다
RELATIONS = ['경멸', '반감', '혼란', '흥미', '공감', '동경']   # 관계 속성 1~6
DAMAGES = ['피로', '통증', '초조', '부진', '쇼크', '부상']     # 대미지 1~6, 칸 두 개씩
BLOOD = [('매료', '캐릭터에 대한 판정 성공 / 한 명의 소지금 랭크 6', '전원 소지금 랭크 2 이하', '미학 트러블'),
         ('괴력', '전투 승리', '전투 패배', '악벽 트러블'),
         ('변신', '캐릭터 외에 대한 판정 성공 / 한 명의 대미지 전부 회복', '전원 무력화', '랜덤 트러블')]
# 주사위 눈 자리 (%)
PIPS = {1: [(50, 50)], 2: [(28, 28), (72, 72)], 3: [(25, 25), (50, 50), (75, 75)], 4: [(28, 28), (72, 28), (28, 72), (72, 72)],
        5: [(25, 25), (75, 25), (50, 50), (25, 75), (75, 75)], 6: [(28, 22), (72, 22), (28, 50), (72, 50), (28, 78), (72, 78)]}


def seq(n):
    return range(1, n + 1)


def pip(n):
    return f'<span class="pip p{n}">{"<i></i>" * n}</span>'


def txt(name, title, cls=''):
    return f'<input type="text"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="attr_{name}" title="{title}">'


def num(name, title):
    return f'<input type="number" name="attr_{name}" title="{title}">'


def area(name, title):
    return f'<textarea name="attr_{name}" title="{title}"></textarea>'


def ck(name, title):
    return f'<input type="checkbox" class="ck" name="attr_{name}" value="1" title="{title}">'


def bub(act):
    return f'<button type="action" class="bub" name="act_{act}" title="채팅에 출력"></button>'


def gap(g):
    return f'<label class="gap"><input type="checkbox" name="attr_gap_{g}" value="1" title="공백 칠하기"><span></span></label>'


def skills():
    out = ['<div class="no corner"></div>' + ''.join(f'<div class="fh">{pip(i + 1)}{name}</div>' + (gap(GAPS[i]) if i < 5 else '') for i, (_, name, _) in enumerate(FIELDS))]
    for r in range(2, 13):
        line = f'<div class="no">{r}</div>'
        for i, (col, _, names) in enumerate(FIELDS):
            n = names[r - 2]
            line += (f'<div class="c"><input type="checkbox" class="own" name="attr_{col}{r}" value="1" title="{n} 습득">'
                     f'<button type="action" class="n" name="act_r{col.lower()}{r}" title="{n} 판정">{n}</button>'
                     f'<span class="tn" name="attr_{col}{r}_value"></span></div>')
            if i < 5:
                line += gap(GAPS[i])
        out.append(line)
    return '\n'.join(out)


def rels():
    opts = '<option value="" selected></option>' + ''.join(f'<option value="{o}">{o}</option>' for o in RELATIONS)
    return '\n'.join(f'<div class="rw rel"><span>{ck(f"rel{i}_used", "협력 사용")}</span><span>{txt(f"rel{i}_name", "관계 이름")}</span><span><select name="attr_rel{i}_attr" title="속성">{opts}</select></span>'
                     f'<span class="cn">{num(f"rel{i}_depth", "심도")}</span><span><button type="action" class="tb" name="act_co{i}" title="협력">협력</button></span></div>' for i in seq(5))


def abilities():
    return '\n'.join(f'<div class="rw abl"><span>{ck(f"ab{i}_used", "사용함")}</span><span class="nm">{txt(f"ab{i}_name", "어빌리티 이름")}</span><span>{area(f"ab{i}_effect", "효과")}</span><span>{bub(f"ao{i}")}</span></div>' for i in seq(3))


def items():
    return '\n'.join(f'<div class="rw itm"><span class="nm">{txt(f"it{i}_name", "아이템 이름")}</span><span>{area(f"it{i}_effect", "효과")}</span><span>{bub(f"io{i}")}</span></div>' for i in seq(3))


def damage():
    return '\n'.join(f'<div class="dg">{pip(i)}<b>{n}</b>{ck(f"dmg{i}_1", n)}{ck(f"dmg{i}_2", f"{n} (두 번째)")}</div>' for i, n in enumerate(DAMAGES, 1))


def blood():
    return '\n'.join(f'<div class="rw bld"><span>{ck(f"blood{i}", f"{n} 사용함")}</span><span class="nm">{n}</span><span>{e}</span><span>{f}</span><span>{c}</span><span>{bub(f"bo{i}")}</span></div>'
                     for i, (n, e, f, c) in enumerate(BLOOD, 1))


def customs():
    return '\n'.join(f'<div class="rw cus"><span class="nm">{txt(f"cu{i}_name", "커스터마이즈 이름")}</span><span>{area(f"cu{i}_effect", "효과")}</span></div>' for i in seq(7))


def lines(key, title):
    return '\n'.join(f'<div class="rw one"><span>{txt(f"{key}{i}", title)}</span></div>' for i in seq(7))


def missions():
    return '\n'.join(
        f'<div class="ms"><div class="hb"><b>미션 {i}</b></div><div class="ln"><em>이름</em>{txt(f"ms{i}_name", f"미션 {i} 이름", "nm")}</div>'
        f'<div class="ln gs"><em>개요</em>{area(f"ms{i}_gist", "개요")}</div><div class="ln"><em>예감</em>{txt(f"ms{i}_omen", "예감")}</div>'
        f'<div class="ln rd"><label class="mk">도달{ck(f"ms{i}_reach", "도달")}</label><label class="mk">달성{ck(f"ms{i}_done", "달성")}</label></div></div>' for i in seq(3))


def troubles():
    return '\n'.join(f'<div class="rw trb"><span class="nm">{txt(f"tr{i}_name", "트러블 이름")}</span><span>{area(f"tr{i}_effect", "출현 효과")}</span><span>{txt(f"tr{i}_omen", "예감")}</span><span>{ck(f"tr{i}_solved", "해결")}</span></div>' for i in seq(9))


def picks(name, opts, first):
    return ''.join(f'<label class="pk k{i}"><input type="radio" name="attr_{name}" value="{v}"{" checked" if v == first else ""}><span>{t}</span></label>' for i, (v, t) in enumerate(opts, 1))


def gen_css():
    out = []
    for face, pts in PIPS.items():   # 눈(3px)은 온 픽셀에 — 양쪽 여백이 같게 (주사위 15px)
        for j, pt in enumerate(pts, 1):
            a, b = (round(15 * n / 100 - 1.5) if n <= 50 else 12 - round(15 * (100 - n) / 100 - 1.5) for n in pt)
            out.append(f'.dd .pip.p{face} i:nth-child({j}){{left:{a}px;top:{b}px}}')
    return '\n'.join(out)


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'darkdays.src.html').read_text(encoding='utf-8')
    for key, val in {
        'SKILLS': skills(), 'RELS': rels(), 'ABILITIES': abilities(), 'ITEMS': items(), 'DAMAGE': damage(), 'BLOOD': blood(),
        'CUSTOMS': customs(), 'SEATS': lines('seat', '승객'), 'LOADS': lines('load', '짐'), 'MISSIONS': missions(), 'TROUBLES': troubles(),
        'STATE': picks('state', [('move', '이동 중'), ('duty', '임무 중')], 'move'), 'TIME': picks('time', [('1', '낮'), ('2', '밤'), ('3', '심야')], '1'),
        'LEVEL': picks('level', [(str(i), str(i)) for i in range(7)], '0'),
        'ROLLTEMPLATE': optional('rolltemplate.html'),
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'darkdays.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.dd')
    OUT.mkdir(exist_ok=True)
    (OUT / 'darkdays.html').write_text(html, encoding='utf-8')
    (OUT / 'darkdays.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'darkdays.html', OUT / 'darkdays.css')
