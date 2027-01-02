"""시라누이 Roll20 시트 빌드. src/ 의 틀 · 워커 · 채팅 카드 · CSS 를 모아 sheet/shiranui.html · shiranui.css 를 만든다.

    python3 art.py      # 장식 그림을 고쳤을 때만
    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea
import art  # noqa: E402

IMG = 'https://raw.githubusercontent.com/Roll20/roll20-character-sheets/master/Shiranui/images/'
HWA = ['화', '조', '풍', '월']
GODS = [('스사노오', '오오가미'), ('아마테라스', '야타가라스'), ('츠쿠요미', '미케츠카미')]
# 언령 12곳: 칸 이름 · 부위 · 고리 위 자리(가로 % · 세로 %)
WORDS = [('shl', '왼어깨', 10.7, 23), ('bkl', '왼등', 30.4, 20.3), ('bk', '등', 50, 15.7), ('bkr', '오른등', 69.6, 20.3), ('shr', '오른어깨', 89.3, 23), ('arl', '왼팔', 16.2, 50), ('arr', '오른팔', 84.1, 50),
         ('hnl', '왼손', 10.7, 77.2), ('chl', '왼가슴', 30.4, 79.5), ('ch', '가슴', 50, 84.5), ('chr', '오른가슴', 69.6, 79.5), ('hnr', '오른손', 89.3, 77.2)]
B = ['소파', '중파', '대파', '손괴', '붕괴']
P = ['경상', '부상', '중상', '파괴', '절단']
# 부위: 칸 이름 · 부위 · 주사위 눈 · 갑주 이름 · 적역의 장갑 이름
PARTS = [('hd', '머리', '', '투구', '머리 장갑'), ('bd', '몸통', '', '동갑', '몸통 장갑'), ('ar', '오른팔', '123', '팔갑', '팔 장갑'), ('al', '왼팔', '456', '팔갑', '팔 장갑'), ('lr', '오른다리', '123', '각반', '다리 장갑'), ('ll', '왼다리', '456', '각반', '다리 장갑')]
SPIDER = [('hd', '머리', ''), ('bd', '몸통', ''), ('ar', '오른팔', '123'), ('al', '왼팔', '456'), ('lr', '오른다리 1', '1'), ('lr2', '오른다리 2', '2'), ('lr3', '오른다리 3', '3'), ('ll', '왼다리 1', '4'), ('ll2', '왼다리 2', '5'), ('ll3', '왼다리 3', '6')]


def inp(name, title, cls='', val=''):
    return f'<input type="text" name="attr_{name}" title="{title}"' + (f' class="{cls}"' if cls else '') + (f' value="{val}"' if val else '') + '>'


def area(name, title, cls=''):
    return f'<textarea name="attr_{name}" title="{title}"' + (f' class="{cls}"' if cls else '') + '></textarea>'


def dic(act, title):
    return f'<button type="action" class="dic" name="act_{act}" title="{title}"></button>'


def hd(t):
    return f'<div class="hd"><span>{t}</span></div>'


def band(t, c=''):
    return f'<div class="band{" " + c if c else ""}"><span>{t}</span></div>'


def sel(name, title):
    return f'<select name="attr_{name}" title="{title}">' + ''.join(f'<option value="{x}"{"" if x else " selected"}>{x}</option>' for x in [''] + HWA) + '</select>'


def chips(act, attr, names, mods=None, title=''):
    """단계 다섯 칸: 누른 칸까지 채움, 지금 단계를 다시 누르면 하나 내림 (worker.js 의 LEVELS)."""
    return (f'<div class="ch"><input type="hidden" class="lv" name="attr_{attr}" value="0">' + ''.join(
        f'<button type="action" class="cp" name="act_{act}{i}" title="{title} {n}"><i></i><span>{n}</span>{f"<u>{mods[i - 1]}</u>" if mods else ""}</button>' for i, n in enumerate(names, 1)) + '</div>')


def gods():
    return ''.join(f'<button type="action" class="god g{i}" name="act_god{i}" title="{g} 계약"><span class="mo"><small>시라누이의 신</small><b>{g}</b></span><i>계</i><em>신의 사자</em><u>{e}</u></button>' for i, (g, e) in enumerate(GODS, 1))


def souls(pre):
    return ''.join(f'<div class="so"><div class="fl"><span>{n}</span></div><div class="sr"><div class="dot"><span>행동력</span></div><div class="io2 gu">{inp(k, n + " 행동력", "big")}{dic(pre + k, n + " 판정")}</div></div></div>' for k, n in (('dragon', '용'), ('wit', '지'), ('human', '인')))


def ring():
    return ''.join(f'<div class="o o-{k}"><span>{n}</span>{inp("word_" + k, n + " 언령")}{sel("word_" + k + "_hwa", n + " 화조풍월")}</div>' for k, n, _, _ in WORDS)


def gauge(k, n):
    return f'<div class="mm"><b>{n}</b><div class="mio"><div><span class="l">최댓값</span>{inp(k + "_max", n + " 최댓값", "big")}</div><div><span class="l">현재값</span>{inp(k, n + " 현재값", "big")}</div></div></div>'


def bless():
    out = ''
    for r in (0, 10):
        out += '<div class="gn">' + ''.join(f'<span>{r + i if (r + i) % 5 == 0 else ""}</span>' for i in range(1, 11)) + '</div><div class="gb">'
        out += ''.join(f'<button type="action" name="act_bless{r + i}" title="가호 {r + i}"><span name="attr_bless{r + i}"></span></button>' for i in range(1, 11)) + '</div>'
    return out


def cell(label, body, c=''):
    return f'<div class="c{" " + c if c else ""}"><span class="l">{label}</span>{body}</div>'


def arts():
    out = ''
    for i in (1, 2):
        a = f'art{i}'
        now = f'<span class="z now" name="attr_{a}_now"></span>'
        out += (f'<div class="art"><div class="ax"><div class="a1"><span class="l">무예명</span>{inp(a + "_name", "무예명")}</div><div class="a2"><span class="l">무력</span>{inp(a + "_power", "무력", "big")}</div></div>'
                f'<div class="po"><div><h3>수</h3>{cell("공격력", "<span class=z>0</span>")}{cell("방어력", now)}</div>'
                f'<div><h3>파</h3>{cell("공격력", now + dic(a + "pa", "파의 자세로 공격"))}{cell("방어력", "<span class=z>0</span>")}</div>'
                f'<div><h3>리</h3>{cell("공격력", inp(a + "_ratk", "리의 자세 공격력", "big") + dic(a + "ri", "리의 자세로 공격"))}{cell("방어력", inp(a + "_rdef", "리의 자세 방어력", "big"))}</div></div></div>')
    return out


def looks():
    out = ''
    for k, n, l in (('hair', '머리', '머리 모양'), ('eye', '눈동자', '인상'), ('body', '몸', '체격')):
        q = ''.join(f'<button type="action" name="act_{k}{i}" title="{n} {h}"><span>{h}</span></button>' for i, h in enumerate(HWA, 1))
        out += (f'<div class="lk gu"><b><span>{n}</span></b><div class="la"><span class="l">색</span>{area(k, n + " 색")}</div><div class="q"><input type="hidden" class="pv" name="attr_{k}_pick" value=""><input type="text" class="hx" name="attr_{k}_hwa" title="{n} 화조풍월">{q}</div>'
                f'<div class="la"><span class="l">{l}</span>{area(k + "_style", l)}</div></div>')
    return out


def under(k, l):
    return f'<div>{band(l, "n")}<div class="gu">{inp(k, l)}</div></div>'


def weapons():
    out = ''.join(band(x, 'n' if i in (1, 2, 3, 4) else '') for i, x in enumerate(('무기의 명칭', '종별', '통타표', '장탄', '수정', '무기 파괴', '무기 낙하')))
    for i in (1, 2, 3):
        w = f'wp{i}'
        out += (f'<div class="wc gu nm">{area(w + "_name", "무기의 명칭")}</div><div class="wc gu">{inp(w + "_kind", "종별")}</div><div class="wc gu hit">{inp(w + "_hit", "통타표")}<span class="l">격</span>{dic(w + "hit", "통타표 굴림")}</div>'
                f'<div class="wc gu">{inp(w + "_ammo", "장탄")}</div><div class="wc gu">{area(w + "_mod", "수정")}</div>{chips(w + "b", w + "_brk", B, title="무기")}'
                f'<div class="dp"><div class="dk"><input type="checkbox" class="ck" name="attr_{w}_drop" value="1" title="무기 낙하"><div><span>무기 낙하</span><small>무기 사용 불가</small></div></div>'
                f'<div class="dr"><div class="dh"><span>줍는 판정</span>{dic(w + "pick", "줍는 판정")}</div><div class="t3"><span>지</span><span>기민</span><span>간단</span></div></div></div>')
    return out


def tile(nm, dice):
    return f'<div class="pn"><span class="t">{nm}</span>' + (f'<span class="fs">{"".join(f"<i>{d}</i>" for d in dice)}</span>' if dice else '') + '</div>'


def wound(k, nm):
    dead = nm in ('머리', '몸통')
    return f'<div class="dm"><div class="lb"><span>통타 단계</span><u>마이너스<br>수정</u></div>{chips(k + "w", k + "_wound", P, ["-10", "-20", "-30", "-40", "사망" if dead else "-50"], nm)}</div>'


def broken(k, nm):
    return f'<div class="dm"><div class="lb"><span>통타 단계</span></div>{chips(k + "a", k + "_brk", B, title=nm + " 장갑")}</div><div class="nt">{area(k + "_note", nm + " 비고")}</div>'


def eq(k, nm):
    return f'<div class="e"><input type="checkbox" class="ck" name="attr_{k}_eq" value="1" title="{nm} 장비"><span>장비</span></div>'


def parts():
    out = f'<div class="bn"><span>부위</span></div>{band("부위 명칭", "n")}{band("부위 통타")}<div class="band two2"><span class="o-pc">갑주</span><span class="o-en">장갑</span></div>{band("장갑 파괴")}{band("비고", "n")}'
    for i, (k, nm, dice, a, b) in enumerate(PARTS):
        out += (tile(nm, dice) + wound(k, nm) + f'<div class="am">{eq(k, nm)}<div class="af"><span class="l o-pc">{a}</span><span class="l o-en">{b}</span>{area(k + "_armor", a)}<div class="ao"><span class="l">수정</span>{inp(k + "_mod", nm + " 수정")}</div></div></div>')
        if i == 0:
            out += '<div class="tot"><span class="tv">장비 갑주에 의한<br>행동순 수정의 합계치</span><div class="tw"><span name="attr_order_mod"></span></div></div>'
        out += broken(k, nm)
    return out


def spider():
    out = f'<div class="bn"><span>부위</span></div>{band("부위 명칭", "n")}{band("부위 통타")}{band("장갑", "n")}{band("장갑 파괴")}{band("비고")}'
    return out + ''.join(tile(nm, d) + wound(k, nm) + eq(k, nm) + broken(k, nm) for k, nm, d in SPIDER)


def states():
    def c(k, n, t, s):
        return (f'<div class="cx"><div class="hk"><input type="checkbox" class="ck" name="attr_{k}" value="1" title="{n}"><span>{n}</span></div><em>행동 제한[방어 0]</em><div class="dot"><span>{t}</span>{dic(k, t)}</div>'
                f'<div class="t3">{"".join(f"<span>{x}</span>" for x in s)}</div></div>')
    return f'<div class="cx"><div class="hk"><span>출혈</span></div>{inp("bleed", "출혈", "big")}</div>' + c('down', '전도', '일어서는 판정', ('용', '운동', '간단')) + c('numb', '마비', '회복하는 판정', ('인', '각성', '간단'))


def foe():
    def g(k, l, c=''):
        return f'<div class="{c}">{band(l, "n")}<div class="gu">{area(k, l)}</div></div>'
    st = ''
    for k, n in (('su', '수'), ('pa', '파'), ('ri', '리')):
        st += (f'<div><h3><span>{n}</span>{inp("foe_" + k + "_dice", n + " 1D6 눈")}</h3><div class="l2">{cell("공격력", inp("foe_" + k + "_atk", n + "의 자세 공격력", "big") + dic("foe" + k, n + "의 자세로 공격"))}{cell("방어력", inp("foe_" + k + "_def", n + "의 자세 방어력", "big"))}</div></div>')
    return (souls('f') + g('foe_power', '무력') + g('foe_fate', '명운') + g('foe_times', '공격 횟수') + g('foe_memory', '기억') + g('foe_arm', '무장', 's2') + g('foe_kind', '종별') + g('foe_hit', '통타표') + g('foe_guard', '장갑', 's3')
            + f'<div class="fp po">{st}</div><div class="al">{band("특수 능력")}<div class="gu">{area("foe_effect", "특수 능력")}</div></div>')


def gen_css():
    v = lambda d: ';'.join(f'--i-{n}:url("{IMG}{n}{d if both else ""}.png")' for n, (_, _, _, both, _) in art.ART.items() if both or not d)
    out = [f'.sh{{{v("")}}}', f'.sheet-darkmode .sh{{{v("-d")}}}']
    out += [f'.sh .o-{k}{{left:{x}%;top:{y}%}}' for k, _, x, y in WORDS]
    fill = ','.join(f'.sh .ch .lv[value="{n}"] ~ button:nth-of-type(-n+{n}) > i' for n in range(1, 6))
    out.append(f'{fill}{{background:var(--accent);box-shadow:inset 0 0 0 2px #ffffff}}')
    pick = ','.join(f'.sh .q .pv[value="{h}"] ~ button[type=action]:nth-of-type({i})' for i, h in enumerate('1234', 1))
    out.append(f'{pick}{{background:var(--accent);border-color:var(--accent);color:#ffffff}}')
    god = ','.join(f'.sh .gods .pv[value="{g}"] ~ .g{i} > i' for i, g in enumerate('123', 1))
    out.append(f'{god}{{background:var(--accent);color:#ffffff}}')
    return '\n'.join(out)


def build():
    html = (SRC / 'shiranui.src.html').read_text(encoding='utf-8')
    for key, val in {
        'GODS': gods(), 'SOULS': souls('p'), 'RING': ring(), 'FIRE': gauge('fire', '도깨비불'), 'FATE': gauge('fate', '명운'), 'BLESS': bless(), 'ARTS': arts(), 'LOOKS': looks(),
        'HWA': ''.join(f'<div><b><span>{h}</span></b>{inp(f"hwa{i}", h, "big")}</div>' for i, h in enumerate(HWA, 1)),
        'BODY1': under('gender', '성별') + under('age', '외견 연령') + under('height', '키(cm/척)'), 'BODY2': under('kimono1', '기모노 색 상') + under('kimono2', '기모노 색 하'),
        'H_WORD': hd('언령'), 'H_ART': hd('무력'), 'H_HWA': hd('화조풍월'), 'H_LOOK': hd('몸의 특징'), 'D_SPIRIT': dic('spirit', '영력 판정'),
        'FOE': foe(), 'WEAPONS': weapons(), 'PARTS': parts(), 'SPIDER': spider(), 'STATES': states(),
        'ROLLTEMPLATE': (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(),
        'WORKER': '<script type="text/worker">\n' + (SRC / 'worker.js').read_text(encoding='utf-8').rstrip() + '\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'shiranui.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    accent = '\n'.join(f'.t-god[value="{i}"] ~ .sh{{--accent:{a}}}\n.sheet-darkmode .t-god[value="{i}"] ~ .sh{{--accent:{d}}}' for i, a, d in ((1, '#005b98', '#3d94cf'), (2, '#025338', '#2f9a72'), (3, '#4f64a8', '#7b90d2')))
    return html.replace('class=z>', 'class="z">'), css.replace('/*@GEN*/', gen_css()).replace('/*@GOD*/', accent)


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.sh')
    (OUT / 'shiranui.html').write_text(html, encoding='utf-8')
    (OUT / 'shiranui.css').write_text(css, encoding='utf-8')
    print('wrote', len(html), len(css))
