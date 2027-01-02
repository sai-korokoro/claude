"""우타카제 Roll20 시트 빌드.

src/utakaze.src.html 의 <!--@...--> 자리를 기능 · 고르기 표 · 희망 · 우정 · 동료 카드 등과 worker.js · rolltemplate.html 로 채워 sheet/utakaze.html 을,
src/utakaze.src.css 의 /*@GEN*/ 자리를 켜짐 규칙(희망 · 우정 · 키 눈금)으로 채워 sheet/utakaze.css 를 만든다. 장식 그림은 art.py 가 따로 그린다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 능력 · 기능 (공식 시트 순서, 첫 기능이 전투 기능). worker.js 의 ABIL · SK 와 같아야 한다 (test.js 가 견줌)
ABIL = [('courage', '용기', [('fight', '싸움'), ('explore', '모험'), ('ride', '기승')]),
        ('wisdom', '지혜', [('hunt', '사냥'), ('sense', '감각'), ('study', '학문')]),
        ('love', '애정', [('song', '노래'), ('talk', '설득'), ('mindtalk', '마음말')])]
DRAGON = ['바람', '비', '구름', '그림자', '달', '노래']
# 신체적 특징 · 장비품: (속성, 이름, 1D6 표, 동그라미 왼쪽, 위)
LOOK = [('look_hair', '머리색', ['은색', '밤색', '빨간색', '금색', '초록색', '파란색'], 0, 112),
        ('look_eye', '눈동자 색', ['금색', '갈색', '초록색', '파란색', '은색', '보라색'], 276, 0),
        ('look_skin', '피부색', ['흰색', '흰색', '황색', '황색', '갈색', '갈색'], 0, 8),
        ('gear_head', '머리 장식', ['철투구', '천 반다나', '모피 모자', '가죽 투구', '깃털 머리 장식', '천 모자'], 276, 108),
        ('gear_body', '몸 장식', ['천 옷', '가죽 옷', '가죽 갑옷', '나무껍질 갑옷', '체인 메일', '철 갑옷'], 250, 206),
        ('gear_melee', '근접 무기', ['검', '대검', '곡도', '도끼', '할버드', '창'], 14, 214),
        ('gear_shoot', '비행 도구', ['투척 나이프', '투석구', '새총', '활', '보우건', '부메랑'], 276, 300),
        ('gear_inst', '악기', ['가로피리', '류트', '하프', '세로피리', '오카리나', '뿔피리'], 0, 298)]
LV = ['신우<small>(新友)</small>', '친우<small>(親友)</small>', '신우<small>(信友)</small>', '심우<small>(心友)</small>', '진우<small>(真友)</small>']
RULER = [21, 20, 19, 18, 17, 16, 15, 10, 5, 0]
THIRD = ['기승', '질주', '비행', '도약', '기어가기', '잠수']

dd = lambda n: f'<i class="dd f{n}"></i>'
none = lambda attr: f'<input type="radio" class="r0" name="attr_{attr}" value="" checked>'   # 처음부터 첫 칸이 골라지지 않게 두는 빈 라디오


def abilities():
    out = []
    for i, (a, an, sk) in enumerate(ABIL):
        rows = ''.join(
            f'<div class="sk{" fi" if j == 0 else ""}"><b>{n}</b><input type="number" name="attr_lv_{k}" title="{n}">'
            f'<button type="action" class="po" name="act_s{k}" title="{n} 판정"><small>{an}＋{n}</small><span><span name="attr_dp_{k}"></span>{dd(5)}</span></button></div>' for j, (k, n) in enumerate(sk))
        out.append(f'<div class="ab"><div class="an"><b>【{an}】</b><span class="ic ic{i + 1}"></span><input type="number" name="attr_{a}" title="{an}"></div><div>{rows}</div></div>')
    return '\n'.join(out)


def dragon():
    return none('uta_dragon') + ''.join(f'<label class="dr"><input type="radio" name="attr_uta_dragon" value="{i}"><span>{n}{dd(i)}</span></label>' for i, n in enumerate(DRAGON, 1))


def hope():
    return ''.join(f'<label class="tk n{i}"><input type="radio" name="attr_hope" value="{i}"><em>{i}</em><span></span></label>' for i in range(1, 21))


def rings():
    return '\n'.join(f'<div class="ci" style="left:{x}px;top:{y}px"><button type="action" class="cb" name="act_r{a.replace("_", "")}" title="{n} 1D6"><span>{n}</span>{dd(5)}</button><textarea name="attr_{a}" title="{n}"></textarea></div>'
                     for a, n, _, x, y in LOOK)


def choices():
    def six(a, n, u):
        return f'<div><b>{n}<br>({u})</b><p class="six">{none(a)}' + ''.join(f'<label class="op"><input type="radio" name="attr_{a}" value="{v}"><span>{dd(i)}{v}</span></label>' for i, v in enumerate(range(16, 22), 1)) + '</p></div>'

    def row(a, n, opts):
        cells = ''
        for i, o in enumerate(opts, 1):
            if i > 1 and opts[i - 2] == o:
                continue
            cells += f'<label class="op"><input type="radio" name="attr_{a}" value="{o}"><span>{dd(i)}{dd(i + 1) if i < 6 and opts[i] == o else ""}{o}</span></label>'
        return f'<div><b>{n}</b><p>{none(a)}{cells}</p></div>'
    return '\n'.join([six('age', '나이', '살'), six('height', '키', 'cm')] + [row(a, n, o) for a, n, o, _, _ in LOOK])


def ruler():
    return ''.join(f'<em class="cm{c}" style="top:{1.5 + (21 - c) * 4.5}%">◂{c}</em>' for c in RULER)


def friends():
    out = ['<div class="frr"><div class="fn fh">우타카제<br>의 동료</div>' + ''.join(
        f'<div class="lv"><b>Lv {i + 1}<br>{n}</b><p>{"".join(dd(x) for x in range(i + 2, 7))}</p><div>{"".join(f"<span>{i * 4 + j}</span>" for j in range(1, 5))}</div></div>' for i, n in enumerate(LV)) + '<span></span></div>']
    for r in range(1, 7):
        a = f'fr{r}_val'
        cells = ''.join(f'<div class="bx g{g}">' + ''.join(f'<label class="tk n{g * 4 + j}"><input type="radio" name="attr_{a}" value="{g * 4 + j}"><span></span></label>' for j in range(1, 5)) + '</div>' for g in range(5))
        out.append(f'<div class="frr"><input type="radio" class="r0" name="attr_{a}" value="0" checked><input type="hidden" class="hv" name="attr_{a}" value="0"><input type="hidden" class="hx" name="attr_{a}_max" value="0">'
                   f'<div class="fn"><input type="text" name="attr_fr{r}_name" title="우타카제의 동료 {r}"><span><em>최대</em><input type="number" name="attr_{a}_max" title="우정 최댓값 {r}"></span></div>{cells}'
                   f'<div class="fb"><button type="action" class="ms" name="act_fj{r}" title="우정 판정">{dd(3)}</button><button type="action" class="ms" name="act_fu{r}" title="우정 사용">사용</button></div></div>')
    return '\n'.join(out)


def bag():
    return ''.join(f'<div class="br"><textarea name="attr_item{i}_name" title="소지품 {i}"></textarea><textarea name="attr_item{i}_effect" title="설명·효과 {i}"></textarea></div>' for i in range(1, 6))


def mates():
    out = []
    for m in range(1, 5):
        p = f'mt{m}_'
        tb = ''
        for a, an, sk in ABIL:
            rows = ''
            for j, (k, n) in enumerate(sk):
                nm = (f'<select name="attr_{p}ride_kind" title="셋째 기능">' + ''.join(f'<option value="{o}"{" selected" if o == n else ""}>{o}</option>' for o in THIRD) + '</select>') if k == 'ride' else f'<span>〈{n}〉</span>'
                rows += (f'<div class="tr{" fi" if j == 0 else ""}">{nm}<input type="number" name="attr_{p}lv_{k}" title="{n}">'
                         f'<button type="action" class="po" name="act_m{m}{k}" title="{n} 판정"><span name="attr_{p}dp_{k}"></span>{dd(5)}</button></div>')
            tb += f'<div class="tg"><b>【{an}】</b><input type="number" name="attr_{p}{a}" title="{an}"><div>{rows}</div></div>'
        way = ''.join(f'<span>〈{n}〉</span><input type="text" name="attr_{p}{k}" title="{n} 공격 방법">' for k, n in (('fight', '싸움'), ('hunt', '사냥'), ('song', '노래')))
        out.append(f'<div class="cd"><div class="rw"><span class="cl"></span><div class="pi"><input type="text" name="attr_{p}name" title="이름"></div><div class="pi pw"><b>【희망】</b><input type="number" name="attr_{p}hope" title="희망 현재치"><em>/</em><input type="number" name="attr_{p}hope_max" title="희망 최대치"></div></div>'
                   f'<div class="rw"><div class="pi"><b>종별</b><input type="text" name="attr_{p}kind" title="종별"></div><div class="pi pw"><b>크기</b><input type="text" name="attr_{p}size" title="크기"></div></div>'
                   f'<div class="tb"><div class="th2"><b>능력치</b><b>기능치</b><b>다이스 풀</b></div>{tb}</div>'
                   f'<div class="lo"><div class="lc"><div class="b0 am"><b>공격<br>방법</b><div>{way}</div></div><div class="b0"><b>특성</b><textarea name="attr_{p}trait" title="특성"></textarea></div></div><div class="b0"><b>초상·메모</b><textarea name="attr_{p}memo" title="메모"></textarea></div></div></div>')
    return '\n'.join(out)


def members():
    role = ['리더', '스토리텔러', '멤버', '멤버', '멤버', '멤버']
    return ''.join(f'<div class="t1">{dd(i)}<input type="text" name="attr_mem{i}_name" title="이름 {i}"><b>{r}</b><label class="ckl"><input type="checkbox" class="ck" name="attr_mem{i}_pc" value="1"><span>PC</span></label></div>' for i, r in enumerate(role, 1))


def npcs():
    return ''.join(f'<div class="t2"><textarea name="attr_npc{i}_name" title="이름 {i}"></textarea><textarea name="attr_npc{i}_kind" title="종족 {i}"></textarea><textarea name="attr_npc{i}_note" title="특징·메모 {i}"></textarea></div>' for i in range(1, 8))


def gen_css():   # 희망 · 우정: 최댓값까지 굵은 테두리, 지금 값까지 칠한다. 키 눈금: 적은 키를 짚는다 (숨은 칸 value 를 Roll20 이 고쳐 줌)
    on = lambda c, v: ','.join(f'.uk .{c}[value="{v}"] ~ * label.n{k} span' for k in range(1, v + 1))
    return '\n'.join([on('hx', v) + '{border:2px solid var(--ink)}' for v in range(1, 21)] + [on('hv', v) + '{background:var(--ink);box-shadow:inset 0 0 0 2px var(--paper)}' for v in range(1, 21)]
                     + [','.join(f'.uk .hh[value="{c}"] ~ .rul em.cm{c}' for c in RULER) + '{background:var(--ink);color:var(--paper);border-radius:8px;padding:0 4px}'])


def build():
    html = (SRC / 'utakaze.src.html').read_text(encoding='utf-8')
    for key, val in {'ABILITIES': abilities(), 'DRAGON': dragon(), 'HOPE': hope(), 'RINGS': rings(), 'CHOICES': choices(), 'RULER': ruler(), 'FRIENDS': friends(), 'BAG': bag(),
                     'MATES': mates(), 'MEMBERS': members(), 'NPCS': npcs(),
                     'ROLLTEMPLATE': (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(),
                     'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>'}.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'utakaze.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.uk')
    OUT.mkdir(exist_ok=True)
    (OUT / 'utakaze.html').write_text(html, encoding='utf-8')
    (OUT / 'utakaze.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'utakaze.html', OUT / 'utakaze.css')
