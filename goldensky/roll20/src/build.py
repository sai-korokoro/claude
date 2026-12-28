"""저녁노을 어스름(Golden Sky Stories) Roll20 시트 빌드 (탐공사 시트의 build.py 와 같은 틀).

src/goldenskystories.src.html 의 <!--@이름 …--> 자리를 채워 sheet/goldenskystories.html 을,
src/goldenskystories.src.css 의 /*@GEN*/ 자리를 켜진 칸 규칙으로 채워 sheet/goldenskystories.css 를 만든다.
화면의 이름은 모두 sheet/translation.json 의 키로 쓴다. 원래 있던 키 24개(src/original-translation.json)는 글까지 그대로 두고 (credits 의 오타 tranlation 하나만 고침), 새 키는 src/i18n.json 에 적는다.

    python3 build.py
"""
import html as H
import json
import pathlib
import re
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

OLD = json.loads((SRC / 'original-translation.json').read_text(encoding='utf-8'))
NEW = json.loads((SRC / 'i18n.json').read_text(encoding='utf-8'))
assert not set(OLD) & set(NEW)
TEXT = {**OLD, **NEW}

LEVELS, PIPS = 5, 20
SQUARE = [13, 15, 18, 21, 25]   # 인연 강도 1~5 네모의 크기
ATTRIBUTES = ['henge', 'animal', 'adult', 'child']


def t(key, cls=''):
    """번역되는 이름"""
    c = f' class="{cls}"' if cls else ''
    return f'<span{c} data-i18n="{key}">{H.escape(TEXT[key], quote=False)}</span>'


def leaf(key):
    return t(key, 'leaf')


def title(key):
    return f'title="{TEXT[key]}" data-i18n-title="{key}"'


def field(key, attr, kind='text', value='', ph=''):
    """입력칸. key 는 보조 기기가 읽는 이름, ph 는 비었을 때 보이는 글자의 번역 키"""
    p = f' placeholder="{TEXT[ph]}" data-i18n-placeholder="{ph}"' if ph else ''
    if kind == 'area':
        return f'<textarea name="attr_{attr}" {title(key)}{p} spellcheck="false"></textarea>'
    v = f' value="{value}"' if value else ''
    s = ' spellcheck="false"' if kind == 'text' else ''
    return f'<input type="{kind}" name="attr_{attr}"{v} {title(key)}{p}{s}>'


def row(key, attr, kind='text'):
    return f'<div class="f">{t(key)}{field(key, attr, kind)}</div>'


def cell(key, attr, ph='', cls=''):
    """인연 줄의 가운데 맞춤 칸"""
    return f'<div class="u {cls}">{field(key, attr, "area", ph=ph)}</div>'


def act(name, cls, inner='', tip=''):
    return f'<button type="action" class="{cls}" name="act_{name}"{" " + title(tip) if tip else ""}>{inner}</button>'


def named(key, tail):
    """화면에는 안 보이고 보조 기기만 읽는 단추 이름"""
    return f'<span class="vh">{t(key)} {tail}</span>'


def stepper(key, value=''):
    return (act(key + 'down', 'ib mi', named(key, '-1')) + f'<div class="num">{field(key, key, "number", value)}</div>'
            + act(key + 'up', 'ib pl', named(key, '+1')))


def level(attr, key, value='', button=''):
    """인연 강도 1~5. 값은 숨은 칸(원본의 라디오와 같은 이름 · 값 · 기본값), 네모는 단추. 상대 쪽은 5부터"""
    side, order = ('me', range(1, LEVELS + 1)) if key == 'you' else ('yo', range(LEVELS, 0, -1))
    return (f'<div class="sq {side}"><input type="hidden" class="lv" name="attr_{attr}" value="{value}">'
            + ''.join(act(f'{button}{n}', f'q{n}', named(key, n)) for n in order) + '</div>')


def star(attr):
    return f'<div class="st"><input type="checkbox" name="attr_{attr}" value="10" title="&#9733;"><span class="s0">&#9734;</span><span class="s1">&#9733;</span></div>'


def pour(key, total, cls):
    return act('pour' + key, f'pour {cls}', f'<span class="vh">{t(key)}</span><span>+<span name="attr_{total}"></span></span>')


MARKS = {
    'TEMPLATE': lambda: (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(),
    'WORKER': lambda: f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>',
    'T': t, 'LEAF': leaf, 'IN': field, 'FIELD': row, 'U': cell, 'LEVEL': level, 'STAR': star, 'STEPPER': stepper, 'POUR': pour,
    'SAY': lambda name: act(name, 'ib', '<i class="sy"></i>', 'power'),
    'DEL': lambda: act('del', 'ib x', '', 'remove'),
    'PIPS': lambda: ''.join(act(f'dream{i}', '', named('dreams', i)) for i in range(1, PIPS + 1)),
    'ATTRIBUTES': lambda: '\n'.join(f'<div>{act("check" + k, "", t(k) + "<i class=sy></i>", "check")}{field(k, k + "attribute", "number")}</div>'.replace('class=sy', 'class="sy"') for k in ATTRIBUTES),
}


def gen_css():
    out = [f'.gs .sq .q{i}{{--w:{w}px}}' for i, w in enumerate(SQUARE, 1)]
    # 강도 n 이면 크기 1~n 의 네모를 칠한다
    out.append(','.join(f'.gs .sq .lv[value="{v}"] ~ .q{n}::before' for v in range(1, LEVELS + 1) for n in range(1, v + 1)) + '{background:currentColor;border-color:currentColor}')
    # 꿈: 칸은 칠해 두고 값을 넘는 칸만 비운다 — 20 을 넘는 값도 모두 칠해져 보인다
    out.append(','.join(['.gs .pips .dv[value^="-"] ~ button::before', '.gs .pips .dv[value=""] ~ button::before']
                        + [f'.gs .pips .dv[value="{v}"] ~ button:nth-of-type(n+{v + 1})::before' for v in range(PIPS)]) + '{background:none}')
    return '\n'.join(out)


def build():
    html = (SRC / 'goldenskystories.src.html').read_text(encoding='utf-8')

    def fill(m):
        args = [x.strip() for x in m.group(2).split(';')] if m.group(2).strip() else []
        return MARKS[m.group(1)](*args)

    html = re.sub(r'<!--@([A-Z]+)(.*?)-->', fill, html)
    html = html.replace('<div class="pips">', '<div class="pips"><input type="hidden" class="dv" name="attr_dreams" value="">')
    assert '<!--@' not in html
    unknown = set(re.findall(r'data-i18n(?:-[a-z]+)?="([^"]+)"', html)) - set(TEXT)
    assert not unknown, unknown
    css = (SRC / 'goldenskystories.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return autogrow.wrap(html), autogrow.css(css.replace('/*@GEN*/', gen_css()), '.gs')


if __name__ == '__main__':
    html, css = build()
    OUT.mkdir(exist_ok=True)
    (OUT / 'goldenskystories.html').write_text(html, encoding='utf-8')
    (OUT / 'goldenskystories.css').write_text(css, encoding='utf-8')
    # 원래 24줄은 바이트까지 그대로 두고 새 키만 끝에 붙인다
    old = (SRC / 'original-translation.json').read_text(encoding='utf-8').rstrip()
    assert old.endswith('"\n}')
    text = old[:-2] + ',\n' + ',\n'.join(f'\t{json.dumps(k)}:{json.dumps(v, ensure_ascii=False)}' for k, v in NEW.items()) + '\n}\n'
    assert json.loads(text) == TEXT
    (OUT / 'translation.json').write_text(text, encoding='utf-8')
    print(f'wrote {OUT} · 번역 키 {len(OLD)} + {len(NEW)}')
