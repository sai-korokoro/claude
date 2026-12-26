"""취록의 플로리아 Roll20 시트 빌드 (다크 데이즈 드라이브 시트의 build.py 를 바탕으로 만듦).

src/floria.src.html 의 <!--@...--> 자리를 능력치 · 친밀도 · 소지품 · 스킬 · 마법 · 캔버스 …, src/worker.js(sheet worker) ·
src/rolltemplate.html(채팅 카드)로 채워 sheet/floria.html 을, src/floria.src.css 의 /*@GEN*/ 자리를 생명점 줄 긋기 · 대미지 후보 자리 규칙으로 채워 sheet/floria.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

ABILITIES = [('body', '육체'), ('mind', '정신'), ('knack', '요령'), ('wisdom', '지혜'), ('activity', '활동성'), ('agility', '민첩성'), ('harmony', '조화')]
CANVAS = {'c': (11, 2), 'm1': (6, 1), 'm2': (6, 1)}   # 캔버스: 한 변의 칸 수 · 첫 눈. worker.js 의 CV 와 같아야 한다 (test.js 가 견줌)
POINTS = 5                                            # 한 번에 굴리는 대미지 점수 · 후보 표시의 수. worker.js 의 MAX 와 같다


def seq(n):
    return range(1, n + 1)


def txt(name, title, cls=''):
    return f'<input type="text"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="attr_{name}" title="{title}">'


def num(name, title, val=None):
    return f'<input type="number" name="attr_{name}" title="{title}"{"" if val is None else f" value={chr(34)}{val}{chr(34)}"}>'


def hid(cls, name, val=''):
    return f'<input type="hidden" class="{cls}" name="attr_{name}" value="{val}">'


def act(cls, name, title, text=''):
    return f'<button type="action"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="act_{name}" title="{title}">{text}</button>'


def area(name, title):
    return f'<textarea name="attr_{name}" title="{title}"></textarea>'


def bub(name):
    return act('bub', name, '채팅에 출력')


def abilities():
    return '\n'.join(f'<div class="sv"><b>{t}</b>{num(k, t, 3 if k == "harmony" else None)}</div>' for k, t in ABILITIES)


def actpick():
    def one(name, first):
        opts = ''.join(f'<option value="{k}"{" selected" if k == first else ""}>{t}</option>' for k, t in ABILITIES[:4])
        return f'<select name="attr_{name}" title="능력치">{opts}</select>'
    return one('act_a', 'body') + '<span>+</span>' + one('act_b', 'mind')


def bonds():
    return '\n'.join(f'<div class="fr"><input type="checkbox" class="ck" name="attr_bond{i}_used" value="1" title="지원 체크">{txt(f"bond{i}_name", "상대 이름")}<span>에 대한 친밀도</span>{num(f"bond{i}_value", "친밀도")}</div>' for i in seq(6))


def items():
    return '\n'.join(f'<div class="it">{txt(f"it{i}_rank", "레어도")}{txt(f"it{i}_name", "아이템 이름")}</div>' for i in seq(8))


def skills():
    return '\n'.join(f'<div class="tr"><span class="a">{txt(f"sk{i}_name", "스킬 이름")}</span><span class="t">{txt(f"sk{i}_timing", "타이밍")}</span><span class="u">{bub(f"sko{i}")}</span><span class="e">{area(f"sk{i}_effect", "효과")}</span></div>' for i in seq(4))


def magic(key, i, title, cls='', dice=''):
    return (f'<div class="tr{cls}"><span class="a">{txt(f"{key}{i}_name", title)}</span><span class="b">{txt(f"{key}{i}_cost", "코스트")}</span><span class="c">{txt(f"{key}{i}_camp", "진영")}</span>'
            f'<span class="g">{act(f"dic{dice}", f"{key}c{i}", "마법 행사 판정 굴리기")}{bub(f"{key}o{i}")}</span><span class="e">{area(f"{key}{i}_effect", "효과")}</span></div>')


def spells():
    # 첫 줄은 공식 시트에 인쇄된 기본 마법. 인쇄된 문장 대신 코스트 · 진영 · 점수만 적는다 (roll20kit/SUBMIT.md 3장)
    first = (f'<div class="tr"><span class="a fix">기본 마법</span><span class="b fix">△1 또는 □1</span><span class="c fix">어디라도</span>'
             f'<span class="g">{act("dic", "mgc1", "마법 행사 판정 굴리기")}{bub("mgo1")}</span><span class="e fix">대상 하나 · 대미지 1점</span></div>')
    return '\n'.join([first] + [magic('mg', i, '마법 이름') for i in range(2, 6)])


def foes():   # 에너미 5줄 · 간이 에너미 8줄. 간이 에너미는 위험도가 둘이라 판정 단추를 이름 아래에 둔다
    return '\n'.join(magic('foe', i, '스킬 · 마법 이름', ' o-mob' if i > 5 else '', ' o-en') for i in seq(8))


def canvas(k):
    n, off = CANVAS[k]
    r = range(off, off + n)
    out = [f'<div class="cvb"><div class="cv g{n}"><i></i>' + ''.join(f'<i>{x}</i>' for x in r)]
    for y in r:
        out.append(f'<i>{y}</i>' + ''.join(f'<input type="checkbox" class="cel" name="attr_{k}_{y}x{x}" value="1" title="세로 {y} 가로 {x}">' for x in r))
    marks = ''.join(f'<div class="mk">{hid("my", f"{k}_d{i}y")}{hid("mx", f"{k}_d{i}x")}<span name="attr_{k}_d{i}t"></span></div>' for i in seq(POINTS))
    out.append(f'<div class="net"></div><div class="mks">{marks}</div></div>')
    hp, top = ('hp', 20) if k == 'c' else (f'{k}_hp', 5)
    life = ''.join(act('o-en' if v > 10 else '', f'{"" if k == "c" else k}hp{v}', f'생명점 {v}', v) for v in range(top, 0, -1))
    out.append(f'<div class="hw"><b>생명점</b><div class="hp n{top}">{hid("hv", hp, 10 if k == "c" else 5)}{life}</div></div></div>')
    return '\n'.join(out)


def panel(k, cls=''):
    pts = ''.join(f'<option value="{i}"{" selected" if i == 1 else ""}>{i}점</option>' for i in seq(POINTS))
    pad = ''.join(act(f'mv p{d}', f'{k}{d}', f'대미지 칸을 {t}으로 1칸 밀기', a) for d, t, a in (('up', '위쪽', '↑'), ('lt', '왼쪽', '←'), ('rt', '오른쪽', '→'), ('dn', '아래쪽', '↓')))
    return (f'<div class="dmg{cls}"><input type="hidden" name="attr_{k}_cand" value="">{hid("wt", f"{k}_wait", 0)}'
            f'<div class="dr d1"><select name="attr_{k}_pts" title="대미지 점수">{pts}</select>{act("main", f"{k}dmg", "대미지 칸 굴리기", "대미지")}</div>'
            f'<div class="pad">{pad}<span>밀기</span></div>'
            f'<div class="dr d2">{act("go", f"{k}ok", "대미지 칸 확정", "확정")}{act("", f"{k}no", "대미지 칸 취소", "취소")}</div>'
            f'<div class="dr d3">{act("ask", f"{k}wipe", "이 캔버스의 칠한 칸 모두 지우기", "칠한 칸 모두 지우기")}{act("main yes", f"{k}wipeok", "정말 모두 지우기", "정말 모두 지우기")}{act("yes", f"{k}wipeno", "지우지 않기", "취소")}</div></div>')


def minis():
    return '\n'.join(
        f'<div class="col">\n{canvas(k)}\n{panel(k, " hz")}\n<div class="bx"><div class="kv"><b>에너미 이름</b>{txt(f"{k}_name", "에너미 이름", "nm")}</div></div>\n'
        f'<div class="st"><div class="sv"><b>위험도</b>{num(f"{k}_risk", "위험도")}{act("dic", f"{k}cast", "마법 행사 판정 굴리기")}</div><div class="sv"><b>민첩성</b>{txt(f"{k}_agility", "민첩성")}</div></div></div>' for k in ('m1', 'm2'))


def gen_css():
    out = [f'.flo .hv[value="{v}"] ~ button:nth-last-of-type(n+{v + 1}){{color:var(--line);background-image:var(--strike)}}' for v in range(20)]
    for n, off in ((11, 2), (6, 1)):
        pos = [(y, f'{(y - off) * 100 / n:.4f}'.rstrip('0').rstrip('.')) for y in range(off, off + n)]
        out += [f'.flo .g{n} .my[value="{y}"] ~ span{{top:{p}%}}' for y, p in pos] + [f'.flo .g{n} .mx[value="{x}"] ~ span{{left:{p}%}}' for x, p in pos]
    return '\n'.join(out)


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'floria.src.html').read_text(encoding='utf-8')
    for key, val in {
        'ABILITIES': abilities(), 'ACTPICK': actpick(), 'BONDS': bonds(), 'ITEMS': items(), 'SKILLS': skills(), 'SPELLS': spells(),
        'CANVAS': canvas('c'), 'PANEL': panel('c'), 'MINIS': minis(), 'FOES': foes(),
        'ROLLTEMPLATE': optional('rolltemplate.html'),
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'floria.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.flo')
    OUT.mkdir(exist_ok=True)
    (OUT / 'floria.html').write_text(html, encoding='utf-8')
    (OUT / 'floria.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'floria.html', OUT / 'floria.css')
