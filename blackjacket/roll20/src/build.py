"""블랙자켓 RPG Roll20 시트 빌드.

src/blackjacket.src.html 의 <!--@...--> 자리를 카르마 · 에너지 · 기능 · 전장 칸과 worker.js · rolltemplate.html 로 채워 sheet/blackjacket.html 을,
src/blackjacket.src.css 의 /*@GEN*/ 자리를 카르마 켜짐 규칙으로 채워 sheet/blackjacket.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 능력치 · 기능 (공식 시트 순서). worker.js 의 ABIL · SK 와 같아야 한다 (test.js 가 견줌)
ABIL = [('body', '육체', [('melee', '백병'), ('shoot', '사격'), ('motion', '운동'), ('survive', '생존'), ('pilot', '조종')]),
        ('mind', '정신', [('psychic', '영능'), ('mental', '심리'), ('will', '의지'), ('sense', '지각'), ('memory', '추억')]),
        ('env', '환경', [('tactics', '작전'), ('stealth', '은밀'), ('talk', '교섭'), ('science', '과학'), ('money', '경제')])]
ENERGY = [('life', '라이프'), ('sanity', '새니티'), ('credit', '크레딧')]
MOVE = [('ground', '지상'), ('fly', '비행'), ('water', '수중'), ('space', '우주')]


def karma():   # 이름표를 누르면 0
    cell = lambda n: f'<label class="ks n{n}"><input type="radio" name="attr_karma_level" value="{n}"><span>{n}</span></label>'
    return ('<label class="k0"><input type="radio" name="attr_karma_level" value="0" checked><span>카르마 레벨</span></label>'
            + ''.join(cell(n) for n in range(1, 11)))


def energy():
    return ''.join(f'<div class="eb"><b>{n}</b><em>현재치</em><em class="mx">최대치</em><input type="number" name="attr_{k}" title="{n} 현재치">'
                   f'<input type="number" class="mx" name="attr_{k}_max" title="{n} 최대치"></div>' for k, n in ENERGY)


def move():
    return ''.join(f'<label class="mk"><span>{n}</span><input type="checkbox" class="ck" name="attr_move_{k}" value="1"></label>' for k, n in MOVE)


def abilities():
    out = []
    for a, an, sk in ABIL:
        rows = ''.join(f'<div class="sr"><button type="action" class="sn" name="act_s{k}" title="{n} 판정"><i class="dice"></i>〈{n}〉</button>'
                       f'<input type="number" name="attr_lv_{k}" title="{n} 레벨"><em>=</em><span class="rt"><span name="attr_rt_{k}"></span> %</span></div>' for k, n in sk)
        out.append(f'<div class="ag"><div class="av"><b>【{an}】</b><input type="number" name="attr_{a}" title="{an}"></div><em class="pl">+</em>'
                   f'<div class="sk"><div class="sr sh"><b>기능</b><b>레벨</b><b></b><b>성공률</b></div>{rows}</div></div>')
    return '\n'.join(out)


def boxes(k, n):
    return ''.join(f'<input type="checkbox" class="ck" name="attr_{k}{i}" value="1" title="{n} {i}">' for i in range(1, 6))


def scenario():
    count = lambda k, n: f'<div class="ln"><input type="number" name="attr_ev_{k}" title="{n} 횟수">회</div>'
    out = [f'<div class="bx"><b class="t">챌린지</b>{count("challenge", "챌린지")}<div class="ln"><span>리트라이</span>{boxes("retry", "리트라이")}</div></div>']
    out += [f'<div class="bx"><b class="t">{n}</b>{count(k, n)}</div>' for k, n in (('lethal', '리설'), ('query', '쿼리'), ('share', '셰어'), ('track', '사이드 트랙'))]
    out.append(f'<div class="bx"><b class="t">성장점 보너스</b><div class="ln">{boxes("bonus", "성장점 보너스")}점</div></div>')
    return '\n'.join(out)


def areas():
    return ''.join(f'<div class="ze"><em>{n}</em><textarea name="attr_area{n}" title="전장 에리어 {n}"></textarea></div>' for n in (4, 3, 2, 1))


def turns():
    cell = lambda n: f'<div class="tn"><b>{n}</b><input type="text" name="attr_turn{n}" title="턴 카운터 {n}"></div>'
    return ''.join(f'<div>{"".join(cell(n) for n in range(a, a + 10))}</div>' for a in (1, 11))


def gen_css():   # 카르마: 지금 레벨까지 칠한다 (숨은 칸 value 를 Roll20 이 고쳐 줌)
    return '\n'.join(','.join(f'.bj .kar .hv[value="{v}"] ~ label.n{k} span' for k in range(1, v + 1)) + '{background:var(--ink);color:var(--paper)}' for v in range(1, 11))


def build():
    html = (SRC / 'blackjacket.src.html').read_text(encoding='utf-8')
    for key, val in {'KARMA': karma(), 'ENERGY': energy(), 'MOVE': move(), 'ABILITIES': abilities(), 'SCENARIO': scenario(), 'AREAS': areas(), 'TURNS': turns(),
                     'ROLLTEMPLATE': (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(),
                     'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>'}.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'blackjacket.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.bj')
    OUT.mkdir(exist_ok=True)
    (OUT / 'blackjacket.html').write_text(html, encoding='utf-8')
    (OUT / 'blackjacket.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'blackjacket.html', OUT / 'blackjacket.css')
