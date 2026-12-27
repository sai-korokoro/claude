"""톱니바퀴 탑의 탐공사 Roll20 시트 빌드 (양키 시트의 build.py 를 바탕으로 만듦).

src/skynauts.src.html 의 <!--@...--> 자리를 시트 종류 · 칸으로 채워 sheet/skynauts.html 을,
src/skynauts.src.css 의 /*@GEN*/ 자리를 시트 종류 전환 규칙으로 채워 sheet/skynauts.css 를 만든다.

    python3 build.py
"""
import pathlib
import re
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 시트 종류: attr_sheet_type 의 값 · 드롭다운 이름. 첫째가 기본값
TYPES = [('pc', '캐릭터 시트'), ('ship', '비공정 시트'), ('quest', '퀘스트 시트'), ('flight', '플라이트 시트'), ('trophy', '트로피 시트')]


def head(text, deco=''):
    """머리줄. '한국어|English'. deco: o 양옆 겹줄 · 'o k' 양옆 그물 띠 · 없음"""
    ko, _, en = text.partition('|')
    return f'<div class="h {deco}"><span>{ko}</span>{f"<u>{en}</u>" if en else ""}</div>'


def field(attr, title, kind='text'):
    if kind == 'area':
        return f'<textarea name="attr_{attr}" title="{title}"></textarea>'
    return f'<input type="{kind}" name="attr_{attr}" title="{title}">'


def cell(text, attr, deco='', cls='', kind='text', unit=''):
    """겹선 칸: 머리줄 + 입력칸 (unit 을 주면 뒤에 단위)"""
    body = field(attr, text.partition('|')[0], kind)
    if unit:
        body = f'<div class="un">{body}<span>{unit}</span></div>'
    return f'<div class="bx tp {cls}">{head(text, deco)}{body}</div>'


def types():
    return ''.join(f'<option value="{v}"{" selected" if i == 0 else ""}>{n}</option>' for i, (v, n) in enumerate(TYPES))


def gen_css():
    """고른 종류의 쪽만 보인다. 모르는 값이면 첫째 종류"""
    first, rest = TYPES[0][0], [v for v, _ in TYPES[1:]]
    sels = [f'.t-type{"".join(f":not([value={v}])" for v in rest)} ~ .sn .p-{first}'] + [f'.t-type[value={v}] ~ .sn .p-{v}' for v in rest]
    return ',\n'.join(sels) + '{display:flex}'


def build():
    html = (SRC / 'skynauts.src.html').read_text(encoding='utf-8')
    html = html.replace('<!--@TYPES-->', types())
    # <!--@CELL 머리줄 ; 속성 ; 장식 ; 클래스 ; 종류 ; 단위--> → 겹선 칸
    html = re.sub(r'<!--@CELL (.*?)-->', lambda m: cell(*[x.strip() for x in m.group(1).split(';')]), html)
    assert '<!--@' not in html, re.findall(r'<!--@.*?-->', html)
    css = (SRC / 'skynauts.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.sn')
    OUT.mkdir(exist_ok=True)
    (OUT / 'skynauts.html').write_text(html, encoding='utf-8')
    (OUT / 'skynauts.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'skynauts.html', OUT / 'skynauts.css')
