"""드라크루주 Roll20 시트 빌드.

src/dracrouge.src.html 의 <!--@...--> 자리를 일화 · 유대 · 행위 줄 · 눈 배정 칩 · 행동순,
src/worker.js(sheet worker) · src/rolltemplate.html(채팅 카드, 주사위 칸은 여기서 만든다)로 채워 sheet/dracrouge.html 을 만든다.
CSS 는 src/dracrouge.src.css 끝에 줄 수(− +)에 따라 줄을 숨기는 규칙 · 행동순 칠하기 규칙을 붙여 sheet/dracrouge.css 로.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

NOIR = ['멸', '질', '욕', '노', '살', '원']
ROUGE = ['연', '우', '신', '애', '경', '주']
MARK = ['지', '워', '지', '지', '않', '는', '유', '대']   # 「지워지지 않는 유대」 칸 글자 (룰북 225쪽: 이 칸을 칠한다)
COUNTS = {'ep': (5, '.eps .rows > .er'), 'bond': (8, '.bond .rows > .brow'), 'a1': (6, '.acts.a1 .rows > .tr'), 'a2': (6, '.acts.a2 .rows > .tr')}
DMAX, GMAX = 12, 6              # 행위 판정 주사위 최대 12 개 · 영광의 눈 최대 6 개
TMAX = DMAX + GMAX              # 눈 배정 칩 수
ORDER = {'K': [['야수'], ['엽사'], ['편력'], ['근위'], ['영주'], ['현자']],
         'H': [['이단'], ['야수'], ['엽사'], ['편력', '장군'], ['근위'], ['영주'], ['현자', '승정']]}


def eps():
    return ''.join(f'<div class="er"><b>일화</b><span><input type="text" name="attr_ep{i}_name" title="일화 {i}"></span>'
                   f'<b>내용</b><span><textarea name="attr_ep{i}_content" title="일화 {i} 내용"></textarea></span>'
                   f'<b class="e2">효과</b><span class="ef"><textarea name="attr_ep{i}_effect" title="일화 {i} 효과"></textarea></span></div>'
                   for i in range(1, 6))


def sel(name, opts, cls, title):
    # required + 빈 첫 값: 비었으면 :invalid → 고른 칸만 칠한다
    return (f'<select class="bb {cls}" name="{name}" title="{title}" required><option value="" selected></option>'
            + ''.join(f'<option value="{o}">{o}</option>' for o in opts) + '</select>')


def bonds():
    rows = []
    for i in range(1, 9):
        nb = ''.join(sel(f'attr_b{i}_n{j}', NOIR, 'nr', f'누아르 {j}') for j in range(1, 6))
        rb = ''.join(sel(f'attr_b{i}_r{j}', ROUGE, 'rg', f'루주 {j}') for j in range(1, 6))
        tgt = ('<span class="me">자신</span>' if i == 1 else f'<input type="text" name="attr_b{i}_t" title="대상 {i}">')
        rows.append(
            f'<div class="brow">{nb}'
            f'<label class="mk"><input type="checkbox" name="attr_b{i}_in" value="1" title="누아르를 지워지지 않는 유대로"><span>{MARK[i - 1]}</span></label>'
            f'<span class="tg"><b>대상</b>{tgt}'
            f'<input type="hidden" class="fl" name="attr_b{i}_nf" value="0"><button type="action" class="full" name="act_bfn{i}" title="누아르 가득 참: 갈증 +1 · 칸 비움">누아르 가득 → 갈증 +1</button>'
            f'<input type="hidden" class="fl" name="attr_b{i}_rf" value="0"><button type="action" class="full rg" name="act_bfr{i}" title="루주 가득 참: 해갈 +1 · 칸 비움">루주 가득 → 해갈 +1</button></span>'
            f'<label class="mk rg"><input type="checkbox" name="attr_b{i}_ir" value="1" title="루주를 지워지지 않는 유대로"><span>{MARK[i - 1]}</span></label>'
            f'{rb}</div>')
    return ''.join(rows)


def acts(p, kind):
    return ''.join(f'<div class="tr"><span class="nm"><input type="text" name="attr_{p}r{i}_name" title="{kind} {i} 명칭"></span>'
                   f'<span><input type="text" name="attr_{p}r{i}_goal" title="목표치"></span><span><input type="text" name="attr_{p}r{i}_range" title="간격"></span>'
                   f'<span><input type="text" name="attr_{p}r{i}_target" title="대상"></span>'
                   f'<span class="ef"><b>효과</b><textarea name="attr_{p}r{i}_effect" title="효과"></textarea></span>'
                   f'<input type="hidden" class="dn" name="attr_{p}r{i}_done" value="0">'
                   f'<span class="gc"><button type="action" class="go" name="act_{p}r{i}" title="고른 눈으로 발동 (채팅에 올림)"></button></span></div>'
                   for i in range(1, 7))


def tray():
    return ''.join(f'<input type="hidden" class="tv" name="attr_t{i}" value=""><input type="hidden" class="tk" name="attr_t{i}_k" value="">'
                   f'<input type="hidden" class="tu" name="attr_t{i}_u" value="0">'
                   f'<label class="tc"><input type="checkbox" name="attr_t{i}_s" value="1" title="눈 고르기"><span class="f" name="attr_t{i}"></span><span class="a" name="attr_t{i}_a"></span></label>'
                   for i in range(1, TMAX + 1))


def order(key):
    return ''.join(f'<li class="o{i}"><span>{", ".join(g)}</span></li>' for i, g in enumerate(ORDER[key], 1))


def dice_slots():
    # 행위 판정 카드: s1 (가장 큰 눈, 갈증이 더해짐) · s2~s12 (0 이면 안 보임) · 영광의 눈 「10」 gl 개
    s1 = ('{{#rollGreater() computed::th 0}}<span class="sheet-d sheet-t">{{computed::s1}}<small>+{{computed::th}}</small></span>{{/rollGreater() computed::th 0}}'
          '{{#^rollGreater() computed::th 0}}<span class="sheet-d">{{computed::s1}}</span>{{/^rollGreater() computed::th 0}}')
    rest = ''.join(f'{{{{#rollGreater() computed::s{i} 0}}}}<span class="sheet-d">{{{{computed::s{i}}}}}</span>{{{{/rollGreater() computed::s{i} 0}}}}' for i in range(2, DMAX + 1))
    glory = ''.join(f'{{{{#rollGreater() computed::gl {k - 1}}}}}<span class="sheet-d sheet-g">10</span>{{{{/rollGreater() computed::gl {k - 1}}}}}' for k in range(1, GMAX + 1))
    return s1 + rest + glory


def res_slots():
    return ''.join(f'{{{{#rollGreater() computed::r{i} 0}}}}<span class="sheet-d">{{{{computed::r{i}}}}}</span>{{{{/rollGreater() computed::r{i} 0}}}}' for i in range(1, 7))


def picked():
    # 행위 발동 카드: 고른 눈 p1~p18 (영광의 눈은 pgN)
    return ''.join(f'{{{{#p{i}}}}}<span class="sheet-d{{{{#pg{i}}}}} sheet-g{{{{/pg{i}}}}}">{{{{p{i}}}}}</span>{{{{/p{i}}}}}' for i in range(1, TMAX + 1))


def count_css():
    out = ['', '/* generated by build.py: rows hidden by the -/+ counts, disabled -/+ at the ends, own road in the action order */']
    for k, (mx, sel_) in COUNTS.items():
        for n in range(1, mx):
            out.append(f'.dr .cn-{k}[value="{n}"] ~ .main {sel_}:nth-child(n+{n + 1}){{display:none}}')
        out.append(f'.dr .cn-{k}[value="1"] ~ .main button[name="act_{k}del"],.dr .cn-{k}[value="{mx}"] ~ .main button[name="act_{k}add"]{{opacity:.35;pointer-events:none}}')
    for i in range(1, 8):
        out.append(f'.dr .ri[value="{i}"] ~ .main .order li.o{i} span{{background:var(--rouge);color:#ffffff;padding:0 6px}}')
    return '\n'.join(out) + '\n'


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'dracrouge.src.html').read_text(encoding='utf-8')
    tpl = (optional('rolltemplate.html').replace('<!--@DICE-->', dice_slots()).replace('<!--@RES-->', res_slots())
           .replace('<!--@PICKED-->', picked()))
    for key, val in {
        'EPS': eps(), 'BONDS': bonds(), 'ACTS1': acts('a1', '전투의 행위'), 'ACTS2': acts('a2', '일상의 행위'), 'TRAY': tray(),
        'ORDER_K': order('K'), 'ORDER_H': order('H'), 'ROLLTEMPLATE': tpl,
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    return html, (SRC / 'dracrouge.src.css').read_text(encoding='utf-8').rstrip() + '\n' + count_css()


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.dr')
    OUT.mkdir(exist_ok=True)
    (OUT / 'dracrouge.html').write_text(html, encoding='utf-8')
    (OUT / 'dracrouge.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'dracrouge.html', OUT / 'dracrouge.css')
