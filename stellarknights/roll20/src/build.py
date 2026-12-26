"""은검의 스텔라나이츠 Roll20 시트 빌드.

src/stella.src.html 의 <!--@...--> 자리를 인물 줄 · 스킬 카드 · 채팅 카드 · 워커로 채워 sheet/stellarknights.html 을,
src/stella.src.css 의 /*@CARD*/ · /*@GEN*/ 자리를 주사위 눈 · 꽃의 문장 색 규칙으로 채워 sheet/stellarknights.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

SKILLS = range(1, 7)
SET_DICE = 12       # 스킬 칸에 그리는 세트 주사위 수. 더 많으면 옆에 수를 적는다
CARD_DICE = 16      # 채팅 카드에 그리는 주사위 수 (worker.js 의 CARD_DICE 와 같아야 한다 — test.js 가 견줌). 나머지는 숫자로
ROW_DICE = 6        # 차지 판정 카드의 스킬 줄에 그리는 수. 더 많으면 ×n
# 꽃의 문장 색 (worker.js 의 colorOf): 0 그 밖 · 1 검은 · 2 붉은 · 3 노란 · 4 푸른 · 5 하얀 · 6 보라 → 칠 · 그 위의 눈/글자
COLORS = [('#707070', '#ffffff'), ('#111111', '#ffffff'), ('#b5122b', '#ffffff'), ('#f0bf00', '#1c1c1c'), ('#1f56b3', '#ffffff'), ('#ffffff', '#1c1c1c'), ('#6b2fa3', '#ffffff')]
# 주사위 눈 자리 (눈 하나 = 주사위의 30% 크기 배경, background-position %)
PIPS = {1: ['50% 50%'], 2: ['12% 12%', '88% 88%'], 3: ['8% 8%', '50% 50%', '92% 92%'], 4: ['12% 12%', '88% 12%', '12% 88%', '88% 88%'],
        5: ['8% 8%', '92% 8%', '50% 50%', '8% 92%', '92% 92%'], 6: ['12% 4%', '88% 4%', '12% 50%', '88% 50%', '12% 96%', '88% 96%']}


def text(name, title, kind='text'):
    return f'<input type="{kind}" name="attr_{name}" title="{title}">'


def line(label, name):
    return f'<div class="ln"><div class="fd"><b>{label}</b>{text(name, label)}</div></div>'


def profile(p, key):
    """브링거(b) · 시스(s) 인물 줄. 스텔라나이트 시트와 자기소개 카드가 같은 속성을 쓴다 (한 번만 적으면 됨).
    희망/절망은 라디오가 아니라 단추 — 같은 이름의 라디오가 두 장에 있으면 한쪽만 켜진다"""
    name = 'character_name' if p == 'b' else 's_name'
    out = [f'<div class="ln"><div class="fd"><b>이름</b>{text(name, "이름")}</div><div class="fd sm"><b>나이</b>{text(p + "_age", "나이")}</div><div class="fd sm"><b>성별</b>{text(p + "_sex", "성별")}</div></div>',
           line('소속 조직', p + '_org'), line('당신의 이야기', p + '_story'),
           f'<div class="ln"><div class="fd"><input type="hidden" class="hv" name="attr_{p}_hd" value=""><button type="action" class="hd hdh" name="act_{p}hope" title="희망">희망</button><b class="sl">/</b>'
           f'<button type="action" class="hd hdd" name="act_{p}desp" title="절망">절망</button>{text(p + "_hope", "희망/절망")}</div></div>',
           line('소원', p + '_wish'),
           f'<div class="ln"><div class="fd"><b>성격</b>{text(p + "_nature1", "성격")}<em>그리고</em>{text(p + "_nature2", "성격")}</div></div>',
           f'<div class="ln"><div class="fd"><b>꽃의 문장</b>{text(p + "_color", "꽃의 문장: 색")}<em>색의</em>{text(p + "_flower", "꽃의 문장: 꽃")}</div></div>']
    return '\n'.join(out + ([line('변신 키워드', p + '_keyword')] if key else []))


def skill(n):
    # No.1 은 공식 시트에 인쇄된 이름 · 종류 · 사용 타이밍만. 효과 문장은 룰북 글이라 빈 칸으로 둔다 (roll20kit/SUBMIT.md 3장)
    if n == 1:
        name, kind = '<strong>기사의 소양</strong>', '<div class="kl"><span>종류:</span><span>공격/이동</span></div><div class="kl"><span>사용 타이밍:</span><span>자기 차례</span></div>'
    else:
        name = text(f'k{n}_name', '스킬 이름')
        kind = f'<div class="kl"><span>종류:</span>{text(f"k{n}_type", "종류")}</div><div class="kl"><span>사용 타이밍:</span><textarea name="attr_k{n}_timing" title="사용 타이밍"></textarea></div>'
    return (f'<div class="sk"><div class="skh"><b class="no">No.{n}</b>{name}<button type="action" class="bub" name="act_k{n}out" title="스킬 사용"></button></div>'
            f'<div class="kv">{kind}</div><div class="ef"><b>효과</b><textarea name="attr_k{n}_effect" title="효과"></textarea></div>'
            f'<div class="set"><input type="hidden" class="sv" name="attr_k{n}_set" value="0"><input type="hidden" class="av" name="attr_k{n}_atk" value="{1 if n == 1 else 0}">'
            f'<div class="dd">{f"""<i class="die p{n}"></i>""" * SET_DICE}<span class="more" name="attr_k{n}_set"></span></div>'
            f'<button type="action" class="pm" name="act_k{n}dn" title="세트 주사위 -1">−</button><button type="action" class="pm" name="act_k{n}up" title="세트 주사위 +1">+</button>'
            f'<button type="action" class="die p5 dic" name="act_k{n}atk" title="공격 판정"></button></div></div>')


def intro(p, title):
    star = '<i class="star"></i>'
    return (f'<div class="icd z{p}"><div class="vine">{star * 7}</div><div class="vine vr">{star * 7}</div>'
            f'<div class="ich"><i class="bar"></i><div class="rib"><span>{title}</span></div><i class="bar br2"></i><button type="action" class="bub" name="act_say{p}" title="자기소개 카드 보내기"></button></div>\n'
            f'{profile(p, False)}\n<div class="memo"><b>캐릭터의 말버릇, 대사</b><textarea name="attr_{p}_line" title="캐릭터의 말버릇, 대사"></textarea></div><div class="sig">Stellar Knights</div></div>')


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def card_marks(field, cls, values):
    """값 → 표시 <span class="sheet-c2">. 뒤에 오는 형제가 색 · 눈을 받는다"""
    return ''.join(when(f'rollTotal() {field} {v}', f'<span class="sheet-{cls}{v}"></span>') for v in values)


def card_dice():
    """굴린 주사위: computed::dN = 눈 (실패한 주사위는 눈 + 10, 없으면 0)"""
    out = []
    for i in range(1, CARD_DICE + 1):
        for miss in (0, 10):
            for f in range(1, 7):
                out.append(when(f'rollTotal() computed::d{i} {f + miss}', f'<span class="sheet-die sheet-p{f}{" sheet-ms" if miss else ""}">{f}</span>'))
    return ''.join(out)


def card_rows():
    out = []
    for n in SKILLS:
        c = f'computed::c{n}'
        die = f'<span class="sheet-die sheet-p{n}">{n}</span>'
        more = ''.join(when(f'rollGreater() {c} {k}', die) for k in range(1, ROW_DICE)) + when(f'rollGreater() {c} {ROW_DICE}', f'<b>×{{{{{c}}}}}</b>')
        out.append(when(f'rollGreater() {c} 0', f'<div class="sheet-rw"><span class="sheet-no">No.{n}</span><span class="sheet-nm">{{{{s{n}}}}}</span><span class="sheet-dd">{die}{more}</span></div>'))
    return ''.join(out)


def card_set():
    return ''.join(when(f'rollGreater() left {k}', '<span class="sheet-die"></span>') for k in range(ROW_DICE)) + when(f'rollGreater() left {ROW_DICE}', '<b>×{{left}}</b>') + '<span class="sheet-die sheet-ms"></span>'


def template():
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    for key, val in {'COLOR': card_marks('col', 'c', range(1, 7)), 'FACE': card_marks('no', 'n', SKILLS), 'DICE': card_dice(), 'ROWS': card_rows(), 'SET': card_set(),
                     'KV': ''.join(when(f'k{i}', f'<span class="sheet-kv">{{{{k{i}}}}}<b>{{{{v{i}}}}}</b></span>') for i in (1, 2)),
                     'LIST': ''.join(when(f'q{i}', f'<div class="sheet-pl"><b>{{{{p{i}}}}}</b><span>{{{{q{i}}}}}</span></div>') for i in range(1, 9))}.items():
        assert f'<!--@{key}-->' in t, key
        t = t.replace(f'<!--@{key}-->', val)
    return t


# ── 만들어 넣는 CSS
def pips(sel):
    return [f'{sel(n)}{{background-image:{",".join(["var(--dot)"] * n)};background-position:{",".join(pos)}}}' for n, pos in PIPS.items()]


def card_css():
    r = '.sheet-rolltemplate-stella'
    out = pips(lambda n: f'{r} .sheet-die.sheet-p{n},{r} .sheet-n{n} ~ .sheet-bd .sheet-st .sheet-die')
    out += [f'{r} .sheet-c{i} ~ .sheet-hd,{r} .sheet-c{i} ~ .sheet-bd{{--ac:{a};--on:{b}}}' for i, (a, b) in enumerate(COLORS) if i]
    return '\n'.join(out)


def gen_css():
    out = pips(lambda n: f'.stl .die.p{n}')
    for p in 'bs':
        out += [f'.c{p}[value="{i}"] ~ .stl .z{p}{{--ac:{a};--on:{b}}}' for i, (a, b) in enumerate(COLORS) if i]
    out.append('.stl .hv[value="h"] ~ button[type=action].hd.hdh,.stl .hv[value="d"] ~ button[type=action].hd.hdd{color:var(--ink);text-decoration:underline;text-underline-offset:4px}')
    # 세트 주사위: 값만큼만 보이고, 그리는 수를 넘을 때만 수를 적는다
    out += [f'.stl .sv[value="{v}"] ~ .dd i:nth-of-type(n+{v + 1})' + '{display:none}' for v in range(SET_DICE)]
    out.append(','.join(f'.stl .sv[value="{v}"] ~ .dd .more' for v in range(SET_DICE + 1)) + '{display:none}')
    return '\n'.join(out)


def build():
    html = (SRC / 'stella.src.html').read_text(encoding='utf-8')
    for key, val in {
        'PROF_B': profile('b', True), 'PROF_S': profile('s', True), 'SKILLS': '\n'.join(skill(n) for n in SKILLS),
        'INTRO_B': intro('b', '브링거'), 'INTRO_S': intro('s', '시스'), 'ROLLTEMPLATE': template(),
        'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'stella.src.css').read_text(encoding='utf-8')
    assert '/*@CARD*/' in css and '/*@GEN*/' in css
    return html, css.replace('/*@CARD*/', card_css()).replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.stl')
    OUT.mkdir(exist_ok=True)
    (OUT / 'stellarknights.html').write_text(html, encoding='utf-8')
    (OUT / 'stellarknights.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'stellarknights.html', len(html), OUT / 'stellarknights.css', len(css))
