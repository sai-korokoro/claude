"""광쇄의 리벌처 Roll20 시트 빌드.

src/revulture.src.html 의 <!--@...--> 자리를 인물 칸 · 웨폰 · 독트린 · 감정회로 · 채팅 카드 · 워커로 채워 sheet/revulture.html 을,
src/revulture.src.css 의 /*@CARD*/ · /*@GEN*/ 자리를 주사위 눈 · 실드 칸 · 에너지 칸 규칙으로 채워 sheet/revulture.css 를 만든다.

    python3 build.py
"""
import pathlib
import re
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

SLOTS = 24          # 에너지 칸 (worker.js 의 SLOTS 와 같게): 상한 16 (지어드 에너지 8 × 2) + 한 번에 굴리는 8
CARD_DICE = 20      # 채팅 카드에 그리는 주사위 수 · 소비 에너지 수 (worker.js 와 같게 — test.js 가 견줌)
CARD_USED = 8
# 주사위 눈 자리 (눈 하나 = 주사위의 27% 크기 배경, background-position %)
PIPS = {1: ['50% 50%'], 2: ['14% 14%', '86% 86%'], 3: ['9% 9%', '50% 50%', '91% 91%'], 4: ['14% 14%', '86% 14%', '14% 86%', '86% 86%'],
        5: ['9% 9%', '91% 9%', '50% 50%', '9% 91%', '91% 91%'], 6: ['14% 5%', '86% 5%', '14% 50%', '86% 50%', '14% 95%', '86% 95%']}
# 머리의 빛 조각: 오른쪽, 위, 너비, 높이, 투명도, 색, 모양
SHARDS = [(4, -3, 46, 38, 1, '--pk', '46% 0,100% 38%,62% 100%,0 60%'), (46, 3, 20, 23, .9, '#ffffff', '70% 0,100% 55%,30% 100%,0 40%'), (64, -2, 17, 15, .8, '--pk', '0 20%,100% 0,55% 100%'),
          (71, 15, 14, 11, .8, '#ffffff', '30% 0,100% 45%,0 100%'), (91, 6, 8, 14, .5, '#ffffff', '60% 0,100% 100%,0 60%'), (104, 17, 7, 6, .8, '--pk', '0 0,100% 40%,40% 100%'), (118, 9, 4, 6, .4, '#ffffff', '50% 0,100% 80%,0 100%')]


def field(name, title, kind='text', cls=''):
    return f'<input type="{kind}"{f""" class="{cls}" """.rstrip() if cls else ""} name="attr_{name}" title="{title}">'


def area(name, title, cls=''):
    return f'<textarea{f""" class="{cls}" """.rstrip() if cls else ""} name="attr_{name}" title="{title}"></textarea>'


def act(name, title, cls, text=''):
    return f'<button type="action" class="{cls}" name="act_{name}" title="{title}">{text}</button>'


# ── 접는 구역
def summary(spec):
    kind, _, rest = spec.partition(' ')
    if kind == 'names':
        return f'<div class="sm nl">{"".join(f"""<span name="attr_{k}"></span>""" for k in rest.split())}</div>'
    if kind == 'nums':
        out = []
        for item in rest.split():
            label, keys = item.split('=')
            vals = ' / '.join(f'<span name="attr_{k.split(":")[0]}">{k.split(":")[1] if ":" in k else ""}</span>' for k in keys.split('/'))
            out.append(f'<div>{label}<b>{vals}</b></div>')
        return f'<div class="sm">{"".join(out)}</div>'
    return ''


def sections(html):
    def head(m):
        key, title, cls, spec = m.group(1).split('|')
        right = act('purge', '퍼지', 'tx pg', '퍼지') if key == 'rv' else ''
        return (f'<div class="sec{" " + cls if cls else ""}"><input type="checkbox" class="fk" name="attr_fo_{key}" value="1" title="{title} 접기 · 펼치기">'
                f'<div class="hh"><b><i class="ar"></i>{title}</b>{summary(spec)}<i class="rl"></i>{right}</div><div class="fb">')
    html, n = re.subn(r'<!--@sec ([^>]*?)-->', head, html)
    assert n == html.count('<!--@end-->'), '구역 @sec · @end 짝이 안 맞음'
    return html.replace('<!--@end-->', '</div></div>')


# ── 시트 조각
def person(p):
    """자기(p='') · 파트너(p='p_'). 적성 이름은 시트 종류에 따라 바뀐다"""
    ch, fi = ('슈발리에', '피앙세') if not p else ('피앙세', '슈발리에')
    rows = [f'<div class="ln nm"><b>이름</b>{field(p + "name" if p else "character_name", "이름")}<em class="lo">로스트</em></div>',
            f'<div class="ln"><b><span class="o-ch">{ch} 적성</span><span class="o-fi">{fi} 적성</span></b>{field(p + "apt", "적성")}</div>']
    rows += [f'<div class="ln"><b>{t}</b>{field(p + k, t)}</div>' for t, k in (('당신의 이야기', 'story'), ('불리고 싶은 호칭', 'want'), ('파트너를 부르는 호칭', 'call'))]
    return f'<div class="per {"pn" if p else "ow"}">' + '\n'.join(rows) + f'\n<div class="ln me"><b>설정 메모</b>{area(p + "memo", "설정 메모")}</div></div>'


def shield(p, box, dur):
    s, d = p + 'shield', p + 'durability'
    cells = ''.join(act(f'{box}{i}', f'실드 {i}매째', 'sb') for i in range(1, 13))
    return (f'<div class="nx"><b>실드 매수</b><div class="sh"><div class="big">{field(s, "실드 매수", "number")}<span>/</span>{field(s + "_max", "실드 매수 초기치", "number", "mx")}</div>'
            f'<div class="hx"><input type="hidden" class="xm" name="attr_{s}_max" value=""><input type="hidden" class="xc" name="attr_{s}" value="">{cells}</div></div></div>\n'
            f'<div class="nx"><b>실드 내구력<span class="pm">{act(dur + "dn", "실드 내구력 -1", "", "−")}{act(dur + "up", "실드 내구력 +1", "", "+")}</span></b>'
            f'<div class="big">{field(d, "실드 내구력", "number")}<span>/</span>{field(d + "_max", "실드 내구력 초기치", "number", "mx")}</div></div>').replace(' class=""', '')


def moves():
    return '\n'.join(f'<div class="nx mo"><b>{t}{act(b, t, "ic bub")}</b><div class="big">{field(k, t + " 거리", "number")}<small>셀까지</small></div>'
                     f'<div class="mv">소비 에너지{field(k + "_cost", t + " 소비 에너지", "number")}개</div></div>' for t, k, b in (('노멀 무브', 'nmove', 'mvn'), ('부스트 무브', 'bmove', 'mvb')))


def weapon(k, atk):
    return (f'<div class="wp"><div class="wh">{field(k + "_name", "웨폰 이름")}{act(k + "out", "웨폰 보내기", "ic bub")}{act(k + "atk", "어택판정", "ic die p5 dic") if atk else ""}</div>'
            f'<div class="kv"><div><b>사정거리</b>{field(k + "_range", "사정거리", cls="ce")}<b>셀</b></div><div><b>소비 에너지</b>{field(k + "_cost", "소비 에너지", cls="ce")}<b>개</b></div>'
            f'<div class="wd"><b>목표치</b>{field(k + "_target", "목표치")}</div></div>{area(k + "_effect", "효과", "" if atk else "lo1")}</div>')


def abilities(p, n):
    rows = [f'<div class="ab">{field(f"{p}{i}_name", "어빌리티")}{area(f"{p}{i}_timing", "타이밍", "tm")}{area(f"{p}{i}_effect", "효과")}{act(f"{p}{i}out", "어빌리티 보내기", "ic bub")}</div>' for i in range(1, n + 1)]
    return '<div class="ab th"><b>이름</b><b>타이밍</b><b>효과</b></div>\n' + '\n'.join(rows)


def doctrine(k, mark):
    gn = k[0] == 'g'   # 제노사이드는 공개 조건이 한 줄 더 있다
    top = f'<em>공개 조건</em>{area(k + "_open", "공개 조건", "if")}' if gn else ''
    return (f'<div class="dq{" gn" if gn else " tg" if k[0] == "t" else ""}"><b>{mark}</b>{top}{"<em>조건</em>" if gn else ""}{area(k + "_if", "조건", "if")}<div class="rt"><input type="hidden" class="af" name="attr_{k}_atk" value="0">'
            f'{act(k + "out", "내용 보내기", "ic bub")}{act(k + "atk", "어택판정", "ic die p5 dic")}</div>{area(k + "_do", "내용")}</div>')


def emotion(i):
    return (f'<div class="em"><input type="hidden" class="es" name="attr_e{i}_st" value="0">{act(f"e{i}cyc", "사용 · 번아웃", "cc")}<i class="tr"></i>'
            f'<div class="eb">{area(f"e{i}", "감정회로")}</div><div class="ec">{act(f"e{i}en", "지어드 에너지 획득", "ic die p1 dic o-ch")}{act(f"e{i}sp", "지어드 스피어 집중 전개", "ic shd o-ch")}</div></div>')


def achievement(i):
    k = f'z{i}'
    return (f'<div class="wp"><div class="wh">{field(k + "_name", "어치브먼트")}{act(k + "out", "어치브먼트 보내기", "ic bub")}</div><div class="kv"><div class="wd"><b>타이밍</b>{field(k + "_timing", "타이밍")}</div></div>'
            f'{area(k + "_effect", "효과", "lo1")}<b class="st">설정 &amp; 미니 스토리</b>{area(k + "_story", "설정 &amp; 미니 스토리", "lo1")}</div>')


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def pip_die(key, cls=''):
    return ''.join(when(f'rollTotal() {key} {f}', f'<span class="sheet-die sheet-p{f}{cls}">{f}</span>') for f in range(1, 7))


def card_dice():
    """굴린 주사위: computed::dN = 눈 (빗나간 주사위는 눈 + 10, 없으면 0). 1 은 빗나가지 않는다"""
    out = []
    for i in range(1, CARD_DICE + 1):
        out.append(pip_die(f'computed::d{i}'))
        out += [when(f'rollTotal() computed::d{i} {f + 10}', f'<span class="sheet-die sheet-p{f} sheet-ms">{f}</span>') for f in range(1, 7)]
    return ''.join(out)


def template():
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    for key, val in {'DICE': card_dice(), 'USED': ''.join(when(f'u{i}', pip_die(f'u{i}')) for i in range(1, CARD_USED + 1)),
                     'KV': ''.join(when(f'k{i}', f'<span class="sheet-kv">{{{{k{i}}}}}<b>{{{{v{i}}}}}</b></span>') for i in (1, 2, 3)) + '{{#atk}}<span class="sheet-kv">목표치<b>{{tg}}</b></span>{{/atk}}'}.items():
        assert f'<!--@{key}-->' in t, key
        t = t.replace(f'<!--@{key}-->', val)
    return t


# ── 만들어 넣는 CSS
def pips(sel):
    return [f'{sel(n)}{{background-image:{",".join(["var(--d)"] * n)};background-position:{",".join(pos)}}}' for n, pos in PIPS.items()]


def card_css():
    return '\n'.join(pips(lambda n: f'.sheet-rolltemplate-revulture .sheet-die.sheet-p{n}'))


def gen_css():
    b = 'button[type=action]'
    out = [f'.rvt .tb .s{i}{{right:{r}px;top:{t}px;width:{w}px;height:{h}px;opacity:{o};background:{c if c[0] == "#" else f"var({c})"};clip-path:polygon({p})}}' for i, (r, t, w, h, o, c, p) in enumerate(SHARDS, 1)]
    # 시트의 주사위 그림 · 에너지 칸의 눈 (고른 것은 +10)
    out += pips(lambda n: f'.rvt i.die.p{n},.rvt {b}.die.p{n},.rvt .ev[value="{n}"] + {b}.die,.rvt .ev[value="{n + 10}"] + {b}.die')
    # 에너지 칸: 상한만큼 빈칸을 보이고 (상한을 모르면 12칸), 든 칸은 늘 보인다
    out += [f'.rvt .sl .cp[value="{c}"] ~ {b}.die:nth-of-type(-n+{c or 12})' + '{display:block}' for c in range(0, SLOTS + 1, 2)]
    # 실드: 초기치까지 깨진 칸, 그 위에 남은 칸
    out += [f'.rvt .xm[value="{n}"] ~ {b}.sb:nth-of-type(-n+{n})' for n in range(1, 13)]
    broken = ',\n'.join(out[-12:]); out = out[:-12]
    out.append(broken + '{pointer-events:auto;border-color:var(--sub);background:linear-gradient(42deg,transparent 46%,var(--sub) 46% 54%,transparent 54%),linear-gradient(-42deg,transparent 46%,var(--sub) 46% 54%,transparent 54%)}')
    out.append(',\n'.join(f'.rvt .xc[value="{n}"] ~ {b}.sb:nth-of-type(-n+{n})' for n in range(1, 13)) + '{pointer-events:auto;border-color:var(--ink);background:var(--pk)}')
    return '\n'.join(out)


def build():
    html = sections((SRC / 'revulture.src.html').read_text(encoding='utf-8'))
    for key, val in {
        'SHARDS': ''.join(f'<i class="s{i + 1}"></i>' for i in range(len(SHARDS))), 'OWN': person(''), 'PARTNER': person('p_'),
        'SHIELD': shield('', 'sh', 'du'), 'S_SHIELD': shield('s_', 'ss', 'sd'), 'MOVES': moves(),
        'POOL': ''.join(f'<input type="hidden" class="ev" name="attr_d{i}" value="0">{act(f"p{i}", "에너지 고르기", "die")}' for i in range(1, SLOTS + 1)),
        'WEAPONS': '\n'.join(weapon(f'w{i}', True) for i in (1, 2)), 'ABILITIES': abilities('a', 4),
        'DOCTRINES': '\n'.join(doctrine(p + x, x.upper()) for x in 'abcde' for p in 'rm'),
        'GENOCIDE': '\n'.join(doctrine(g, x) + '\n' + doctrine(t, x) for g, t, x in (('g', 'ta', 'A'), ('gb', 'tb', 'B'), ('gc', 'tc', 'C'))),
        'EMOTIONS': '\n'.join(emotion(i) for i in (1, 2, 3)), 'AR_WEAPONS': '\n'.join(weapon(f'x{i}', False) for i in range(1, 5)), 'AR_ABILITIES': abilities('y', 6),
        'AR_ACHIEVEMENTS': '\n'.join(achievement(i) for i in range(1, 7)), 'ROLLTEMPLATE': template(),
        'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert html.count(mark) == 1, mark
        html = html.replace(mark, val)
    css = (SRC / 'revulture.src.css').read_text(encoding='utf-8')
    assert '/*@CARD*/' in css and '/*@GEN*/' in css
    return html, css.replace('/*@CARD*/', card_css()).replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.rvt')
    OUT.mkdir(exist_ok=True)
    (OUT / 'revulture.html').write_text(html, encoding='utf-8')
    (OUT / 'revulture.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'revulture.html', len(html), OUT / 'revulture.css', len(css))
