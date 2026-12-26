"""로스트 레코드 Roll20 시트 빌드.

src/lostrecord.src.html 의 <!--@...--> 자리를 프로필 · 능력치 · 미련 · 레코드 · 퀘스트 · 에리어 줄, 채팅 카드, 워커로 채워 sheet/lostrecord.html 을,
src/lostrecord.src.css 의 /*@CARD*/ · /*@GEN*/ 자리를 주사위 눈 · 부서지는 픽셀 · 배터리 · 고른 단추 규칙으로 채워 sheet/lostrecord.css 를 만든다.

    python3 build.py
"""
import pathlib
import re
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

BATTERY = 20        # 배터리 칸 수 (worker.js 의 BATTERY 와 같게)
REGRET = ['응보', '확인', '구제', '후견', '구가', '부흥']
CLASSES = ['복수자', '수집자', '속죄자', '수호자', '방탕자', '재건자']
SIX = range(1, 7)
# 주사위 눈 자리 (눈 하나 = 주사위의 27% 크기 배경, background-position %)
PIPS = {1: ['50% 50%'], 2: ['14% 14%', '86% 86%'], 3: ['9% 9%', '50% 50%', '91% 91%'], 4: ['14% 14%', '86% 14%', '14% 86%', '86% 86%'],
        5: ['9% 9%', '91% 9%', '50% 50%', '9% 91%', '91% 91%'], 6: ['14% 5%', '86% 5%', '14% 50%', '86% 50%', '14% 95%', '86% 95%']}


def field(name, title, kind='text', cls=''):
    return f'<input type="{kind}"{f""" class="{cls}" """.rstrip() if cls else ""} name="attr_{name}" title="{title}">'


def area(name, title, cls=''):
    return f'<textarea{f""" class="{cls}" """.rstrip() if cls else ""} name="attr_{name}" title="{title}"></textarea>'


def act(name, title, cls='', text=''):
    return f'<button type="action"{f""" class="{cls}" """.rstrip() if cls else ""} name="act_{name}" title="{title}">{text}</button>'


def mirror(name, cls, val=''):
    return f'<input type="hidden" class="{cls}" name="attr_{name}" value="{val}">'


def check(name, title, cls='sq'):
    return f'<input type="checkbox" class="{cls}" name="attr_{name}" value="1" title="{title}">'


def lines(f, seq):
    return '\n'.join(f(i) for i in seq)


# ── 접는 구역
def summary(spec):
    kind, _, rest = spec.partition(' ')
    if kind == 'names':
        return f'<div class="sm nl">{"".join(f"""<span name="attr_{k}"></span>""" for k in rest.split())}</div>'
    if kind == 'nums':
        out = []
        for item in rest.split():
            label, keys = item.split('=')
            out.append(f'<div>{label}<b>{" / ".join(f"""<span name="attr_{k}"></span>""" for k in keys.split("/"))}</b></div>')
        return f'<div class="sm">{"".join(out)}</div>'
    return ''


def sections(html):
    def head(m):
        key, title, cls, spec = m.group(1).split('|')
        return (f'<div class="sec{" " + cls if cls else ""}"><input type="checkbox" class="fk" name="attr_fo_{key}" value="1" title="{title} 접기 · 펼치기">'
                f'<div class="hh"><b><i class="ar"></i>{title}</b>{summary(spec)}<i class="rl"></i></div><div class="fb">')
    html, n = re.subn(r'<!--@sec ([^>]*?)-->', head, html)
    assert n == html.count('<!--@end-->'), '구역 @sec · @end 짝이 안 맞음'
    return html.replace('<!--@end-->', '</div></div>')


# ── 시트 조각
def profile():
    ln = lambda t, k, c: f'<div class="ln {c}"><b>{t}</b>{field(k, t)}</div>'
    opts = '<option value="" selected></option>' + ''.join(f'<option value="{c}">{c}</option>' for c in CLASSES)
    return '\n'.join([ln('이름', 'character_name', 's4 nm'), f'<div class="ln s2"><b>클래스</b><select name="attr_class" title="클래스">{opts}</select></div>',
                      ln('나이', 'age', 's2'), ln('성별', 'gender', 's2'), ln('사후 경과 연수', 'years', 's2'), ln('지위', 'position', 's3'), ln('외모', 'look', 's3'),
                      ln('성격', 'nature', 's2'), ln('태도', 'attitude', 's2'), ln('말투', 'tone', 's2')])


def ability(k, t, extra):
    btn = act(k, f'{t} 판정', 'tx k', '<i class="die p5"></i>판정') + ''.join(act(k + b, f'{h} · {t}', 'tx', n) for b, n, h in extra)
    return f'<div class="aw"><div class="r1"><b>{t}</b>{field(k, t, "number", "big")}<div class="sv"><b>세이브</b>{field(k + "_save", t + " 세이브", "number")}</div></div><div class="bt">{btn}</div></div>'


def save(k, *more):
    """세이브 칸: 줄이 비어 있으면(앞의 거울 칸이 모두 빈 값) 안 보인다"""
    return f'<div class="c c0">{"".join(mirror(m, "nw") for m in more)}{mirror(k, "nv")}{check(k + "_sv", "세이브", "sq sx")}</div>'


def regret(i):
    k = f'u{i}'
    chips = ''.join(act(f'{k}t{n}', t, '', t) for n, t in enumerate(REGRET, 1))
    return (f'<div class="tr un">{mirror(k + "_bye", "yb", "0")}{save(k)}{field(k, "대상")}<div class="ch">{mirror(k + "_type", "ty", "0")}{chips}</div>'
            f'<div class="c">{mirror(k + "_re", "on", "0")}{act(k + "re", "회상 · 리롤", "sq")}{act(k + "roll", "미련으로 리롤", "ic die p5")}</div><div class="c">{mirror(k + "_bye", "on", "0")}{act(k + "bye", "고별", "sq")}</div></div>')


def record(i):
    k = f'r{i}'
    return (f'<div class="tr rd n{i}">{save(k, k + "_fbe")}{field(k, "키워드")}<div class="ch lh">{mirror(k + "_type", "ty", "0")}{act(k + "love", "사랑", "", "사랑")}{act(k + "hate", "증오", "", "증오")}</div>'
            f'{field(k + "_fbe", "FBE")}{area(k + "_effect", "효과 · 참조")}<div class="c">{act(k + "use", "레코드를 사용 · 3D6", "sq")}</div></div>')


def fbe():
    out = []
    for k, t in (('love', '사랑'), ('hate', '증오')):
        text = f'<i class="tg {k}">{t}</i><b>FBE 발동</b><span class="fn" name="attr_{k}_names"></span><i>전력 <span name="attr_{k}_n">0</span></i>'
        out.append(f'<div>{mirror(k + "_ok", "fo", "0")}{act("fbe" + k, t + " FBE 발동", "", text)}</div>')
    return '\n'.join(out)


def steps(g):
    rows = '\n'.join(f'<div class="tr sp"><div class="c c0">{check(f"q{g}{i}_done", "해결")}</div>{field(f"q{g}{i}_step", "스텝")}{area(f"q{g}{i}_method", "메소드")}</div>' for i in SIX)
    return f'  <div class="tbx o-qu">\n    <div class="tr sp th"><b></b><b>스텝</b><b>메소드</b></div>\n{rows}\n  </div>'


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def kv(a, b, n):
    return ''.join(when(f'{a}{i}', f'<span class="sheet-kv">{{{{{a}{i}}}}}<b>{{{{{b}{i}}}}}</b></span>') for i in range(1, n + 1))


def card_dice():
    """굴린 주사위: computed::dN = 눈 (안 고른 주사위는 눈 + 10, 없으면 0)"""
    return ''.join(when(f'rollTotal() computed::d{i} {f + x}', f'<span class="sheet-die sheet-p{f}{c}">{f}</span>') for i in (1, 2, 3) for x, c in ((0, ''), (10, ' sheet-no')) for f in SIX)


def template():
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    for key, val in {'KV': kv('k', 'v', 6), 'LOST': kv('l', 'w', 3), 'DICE': card_dice(),
                     'FX': ''.join(when(f'f{i}', f'<b>{{{{f{i}}}}}</b><span>{{{{e{i}}}}}</span>') for i in SIX)}.items():
        assert f'<!--@{key}-->' in t, key
        t = t.replace(f'<!--@{key}-->', val)
    return t


# ── 만들어 넣는 CSS
def pips(sel):
    return [f'{sel(n)}{{background-image:{",".join(["var(--d)"] * n)};background-position:{",".join(pos)}}}' for n, pos in PIPS.items()]


def dust(cols, rows, u, seed, power):
    """오른쪽으로 갈수록 성겨지는 정사각형들. 줄마다 그라데이션으로 — 그림자로 찍으면 화면 배율 125% · 150% 에서 칸 사이에 금이 보인다"""
    x, grid = seed, [[''] * cols for _ in range(rows)]

    def rnd():   # 목업과 같은 무늬가 나오게 같은 난수
        nonlocal x
        x = x * 16807 % 2147483647
        return x / 2147483647
    for c in range(cols):
        for r in range(rows):
            keep, blue = rnd() < .09 + .91 * (1 - c / cols) ** power, rnd() < .16 and c > 2
            grid[r][c] = ('var(--sk)' if blue else 'var(--px)') if keep else 'transparent'

    def strip(row, y, h):
        runs = []
        for c, color in enumerate(row):
            if runs and runs[-1][0] == color:
                runs[-1][2] = c + 1
            else:
                runs.append([color, c, c + 1])
        return f'linear-gradient(90deg,{",".join(f"{k} {a * u}px {b * u}px" for k, a, b in runs)}) 0 {y}px/{cols * u}px {h}px no-repeat'
    # 줄과 줄 사이: 위아래 색이 같은 곳만 2px 로 덧대 금을 가린다
    seams = [strip([a if a == b else 'transparent' for a, b in zip(grid[r], grid[r + 1])], (r + 1) * u - 1, 2) for r in range(rows - 1)]
    return 'background:' + ','.join(seams + [strip(row, r * u, u) for r, row in enumerate(grid)])


def card_css():
    root = '.sheet-rolltemplate-lostrecord'
    return '\n'.join(pips(lambda n: f'{root} .sheet-die.sheet-p{n}') + [f'{root} .sheet-du1{{{dust(56, 3, 4, 80, .25)}}}', f'{root} .sheet-du2{{{dust(56, 3, 4, 80, 1)}}}'])


def gen_css():
    b = 'button[type=action]'
    on, dark = '{background:var(--sk);color:var(--on);font-weight:600}', '{background:var(--ink);color:var(--paper);font-weight:600}'
    out = [f'.lrc .du{{{dust(41, 4, 7, 2024, 1.3)}}}'] + pips(lambda n: f'.lrc .die.p{n},.lrc {b}.die.p{n}')
    # 고른 내용 (미련 여섯 가지 · 사랑/증오)
    out.append(',\n'.join(f'.lrc .ty[value="{n}"] ~ {b}:nth-of-type({n})' for n in SIX) + on)
    out.append(f'.lrc .lh .ty[value="2"] ~ {b}:nth-of-type(2)' + dark)
    # 판정에 쓸 레코드
    out.append(',\n'.join(f'.t-rec[value="{n}"] ~ .lrc .n{n} {b}.sq' for n in SIX) + '{background:var(--sk);box-shadow:inset 0 0 0 2px var(--paper)}')
    # 배터리: 최대값까지 빈 칸, 현재값까지 찬 칸
    out.append(',\n'.join(f'.lrc .xm[value="{n}"] ~ {b}:nth-of-type(-n+{n})' for n in range(1, BATTERY + 1)) + '{display:block}')
    out.append(',\n'.join(f'.lrc .xc[value="{n}"] ~ {b}:nth-of-type(-n+{n})' for n in range(1, BATTERY + 1)) + '{background:var(--sk)}')
    return '\n'.join(out)


def build():
    html = sections((SRC / 'lostrecord.src.html').read_text(encoding='utf-8'))
    for key, val in {
        'PROFILE': profile(), 'BATTERY': ''.join(act(f'p{i}', f'전력 {i}') for i in range(1, BATTERY + 1)),
        'ABILITIES': '\n'.join([ability('fight', '투쟁', [('atk', '공격', '공격'), ('dig', '발굴', '무기 발굴 · 난이도 10')]), ability('harmony', '조화', [('ask', '제안', '제안')]),
                                ability('survival', '생존', [('run', '이탈', '이탈'), ('dig', '발굴', '일반 발굴 · 난이도 7')])]),
        'REGRETS': lines(regret, SIX), 'RECORDS': lines(record, SIX), 'FBE': fbe(),
        'MEMOS': lines(lambda i: f'<div class="tr me">{save(f"m{i}")}{area(f"m{i}", "메모")}</div>', range(1, 8)),
        'QUEST': '\n'.join(f'<div><b>{t}</b>{area(k, t)}</div>' for t, k in (('개요', 'q_summary'), ('당사자', 'q_people'), ('현황', 'q_now'), ('결과 예측', 'q_result'), ('관계자', 'q_related'))),
        'STEPS': '\n'.join(steps(g) for g in 'abc'),
        'AREAS': lines(lambda i: '<div class="tr ea">' + ''.join(area(f'g{i}_{k}', t) for k, t in (('name', '에리어명'), ('npc', 'NPC'), ('item', '아이템'), ('etc', '기타'))) + '</div>', range(1, 8)),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert html.count(mark) == 1, mark
        html = html.replace(mark, val)
    css = (SRC / 'lostrecord.src.css').read_text(encoding='utf-8')
    assert '/*@CARD*/' in css and '/*@GEN*/' in css
    return html, css.replace('/*@CARD*/', card_css()).replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.lrc')
    OUT.mkdir(exist_ok=True)
    (OUT / 'lostrecord.html').write_text(html, encoding='utf-8')
    (OUT / 'lostrecord.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'lostrecord.html', len(html), OUT / 'lostrecord.css', len(css))
