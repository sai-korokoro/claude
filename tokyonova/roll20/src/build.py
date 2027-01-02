"""도쿄 노바 THE AXLERATION Roll20 시트 빌드.

src/tokyonova.src.html 의 <!--@...--> 자리를 기능 · 아웃핏 · 레코드 시트 칸과 worker.js · rolltemplate.html 로 채워 sheet/tokyonova.html 을,
src/tokyonova.src.css 로 sheet/tokyonova.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

SUIT = [('s', '♠', '이성'), ('c', '♣', '감정'), ('h', '♥', '생명'), ('d', '♦', '외계')]
AB = [('reason', '이성', 'REASON'), ('passion', '감정', 'PASSION'), ('life', '생명', 'LIFE'), ('mundane', '외계', 'MUNDANE')]
# 일반 기능: 공식 시트의 줄 순서. (열쇠, 이름, 인쇄된 수트) · g1~g19 는 이름을 적는 칸. worker.js 의 SK 와 같아야 한다 (test.js 가 견줌)
SK = [('medical', '의료', 's'), ('g1', '예술:', ''), ('g2', '사회:N◎VA', ''), ('g3', '커넥션:', ''),
      ('shoot', '★사격', 's'), ('motion', '운동', 'h'), ('g4', '', ''), ('g5', '', ''),
      ('sense', '지각', 's'), ('dodge', '★회피', 'h'), ('g6', '', ''), ('g7', '', ''),
      ('brain', '전뇌', 's'), ('g8', '★조종:', ''), ('g9', '', ''), ('g10', '', ''),
      ('g11', '제작:', ''), ('melee', '★백병', 'h'), ('g12', '', ''), ('g13', '', ''),
      ('psych', '★심리', 'c'), ('press', '★압력', 'd'), ('g14', '', ''), ('g15', '', ''),
      ('ego', '★자아', 'c'), ('credit', '★신용', 'd'), ('g16', '', ''), ('g17', '', ''),
      ('talk', '교섭', 'c'), ('stealth', '은밀', 'd'), ('g18', '', ''), ('g19', '', '')]
# 반복 표: 이름 · 영문 · 격자 class · [칸, 머리글, 꼴]  (꼴: t 글이 늘어나는 칸, i 한 줄 칸)
T = {'weapon': ('무기', 'WEAPON', [('hide', '은', 'i'), ('atk', '공', 'i'), ('guard', '수', 'i'), ('range', '사', 't'), ('ctl', '전제', 't'), ('part', '부위', 't')]),
     'armor': ('방어구', 'ARMOR', [('hide', '은', 'i'), ('def', '방(S／P／I)', 'i'), ('pen', '제', 'i'), ('ctl', '전제', 't'), ('part', '부위', 't')]),
     'cyber': ('사이버웨어', 'CYBERWARE', [('hide', '은', 'i'), ('ctl', '전제', 't'), ('part', '부위', 't')]),
     'tron': ('트론', 'TRON', [('hide', '은', 'i'), ('slot', '슬', 'i'), ('ctl', '전제', 't'), ('part', '부위', 't')]),
     'vehicle': ('비클', 'VEHICLE', [('hide', '은', 'i'), ('atk', '공', 'i'), ('sf', 'SF', 'i'), ('def', '방(S／P／I)', 'i'), ('pen', '제', 'i'), ('crew', '승무원', 'i'), ('slot', '슬', 'i'),
                                   ('ctl', '전제', 't'), ('part', '부위', 't')]),
     'house': ('주거', 'RESIDENCE', [('entry', '등', 'i'), ('sec', '세', 'i'), ('part', '부위', 't')]),
     'item': ('기타', 'OTHERS', [('hide', '은', 'i'), ('ctl', '전제', 't'), ('part', '부위', 't')])}
STYLE = [('gskill', '기능', 't'), ('cap', '상한', 'i'), ('timing', '타이밍', 't'), ('target', '대상', 't'), ('range', '사정거리', 't'), ('diff', '목표치', 't'), ('vs', '대결', 't')]


def box(name, title, kind='i', cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<textarea name="attr_{name}" title="{title}"{c}></textarea>' if kind == 't' else f'<input type="text" name="attr_{name}" title="{title}"{c}>'


def check(name, title, cls='ck', val='1'):
    return f'<input type="checkbox" class="{cls}" name="attr_{name}" value="{val}" title="{title}">'


def suits(pre, on=''):   # ( 레벨 ) ♠♣♥♦
    lv = '1' if on else ''
    return (f'<span class="lv">(<input type="number" name="attr_{pre}lv" value="{lv}" title="레벨">)</span>'
            + ''.join(f'<label class="su"><input type="checkbox" name="attr_{pre}{k}" value="1" title="{g}{n}"{" checked" if k == on else ""}><span>{g}&#xFE0E;</span></label>' for k, g, n in SUIT))


def band(ko, en, right='', cols='', cls=''):
    return (f'<div class="band{" " + cls if cls else ""}"><div class="bt"><b>{ko}</b><i>{en}</i>{f"<em>{right}</em>" if right else ""}<u></u><s></s><s></s><s></s><s></s></div>{cols}</div>')


def tag(ko, en, cls=''):
    return f'<div class="tg{" " + cls if cls else ""}"><b>{ko}</b><i>{en}</i></div>'


def field(ko, en, name, cls='', kind='text'):
    return f'<div class="fd {cls}">{tag(ko, en)}<input type="{kind}" name="attr_{name}" title="{ko}"></div>'


def skills():
    out = []
    for k, n, s in SK:
        if k[0] == 'g' and k[1:].isdigit():
            head = f'<button type="action" class="go" name="act_k{k}" title="판정"></button><textarea name="attr_sk_{k}_name" title="기능 이름">{n}</textarea>'
        else:
            head = f'<button type="action" class="sn" name="act_k{k}" title="{n} 판정">{n}</button>'
        out.append(f'<div class="sc">{head}{suits(f"sk_{k}_", s)}</div>')
    return '\n'.join(out)


def heads(key, cols):
    return f'<div class="gr g-{key} hd"><span>이름</span>{"".join(f"<span>{h}</span>" for _, h, _ in cols)}<span class="l">해설</span><span>참조</span></div>'


def tail():   # 해설 · 참조 + 말풍선
    return ('<span class="l"><textarea name="attr_effect" title="해설"></textarea></span>'
            '<span class="rf"><input type="text" name="attr_ref" title="참조"><button type="action" class="bub" name="act_po" title="채팅에 출력"></button></span>')


def table(key):
    ko, en, cols = T[key]
    cells = ''.join(f'<span>{box(c, h, k)}</span>' for c, h, k in cols)
    total = ('<div class="gr g-armor sum"><span>합계</span><span class="v"><span name="attr_def_sum"></span></span><span class="v"><span name="attr_pen_sum"></span></span><span class="e"></span></div>'
             if key == 'armor' else '')
    return (f'{band(ko, en, cols=heads(key, cols))}<div class="tb"><fieldset class="repeating_{key}"><div class="gr g-{key}"><span class="nm"><textarea name="attr_name" title="이름"></textarea></span>'
            f'{cells}{tail()}</div></fieldset>{total}</div>')


def styleskill():
    cols = [('lv', '레벨', '')] + STYLE
    cells = ''.join(f'<span>{box(c, h, k)}</span>' for c, h, k in STYLE)
    return (f'{band("스타일 기능", "STYLE SKILL", cols=heads("skill", cols))}<div class="tb"><fieldset class="repeating_skill"><div class="gr g-skill"><span class="nm"><button type="action" class="go" name="act_sk" title="판정"></button>'
            f'<textarea name="attr_name" title="이름"></textarea></span><span class="sv">{suits("")}</span>{cells}{tail()}</div></fieldset></div>')


def styles():
    out = []
    for i in (1, 2, 3):
        mark = lambda a, g, t: f'<label class="pk"><input type="radio" name="attr_{a}" value="{i}" title="{t}"><span>{g}</span></label>'
        out.append(f'<div><div class="st">{mark("persona", "◎", "페르소나")}{mark("keystyle", "●", "키")}<input type="text" name="attr_st{i}_name" title="스타일"></div>'
                   f'<div class="dw">{tag("신업", "DIVINE WORK")}<input type="text" name="attr_st{i}_divine" title="신업">{check(f"st{i}_used", "신업 사용")}</div></div>')
    return '\n'.join(out)


def abilities():
    return ''.join(f'<div><input type="number" name="attr_{k}" title="{n} 능력치"><em>／</em><input type="number" name="attr_{k}_ctl" title="{n} 제어치"></div>' for k, n, _ in AB)


def abhead():
    return '<div class="abh">' + ''.join(f'<button type="action" name="act_c{k}" title="{n} 제어 판정">{'◆' if i == 3 else SUIT[i][1]}&#xFE0E;{n}<i>{e}</i></button>' for i, (k, n, e) in enumerate(AB)) + '</div>'


def lines(pre, n, title):
    return ''.join(f'<div class="ln"><input type="text" name="attr_{pre}{i}" title="{title} {i}"></div>' for i in range(1, n + 1))


XP = [('프리액트', None), ('룰러의 의뢰를 해냈다', 1), ('회장 준비, 연락 등을 했다', 1), ('메인 액트', None), ('액트에 끝까지 참가했다', 5), ('좋은 롤플레이를 했다', 5),
      ('PS를 달성했다', 5), ('다른 플레이어를 돕는 언동을 했다', 5), ('액트 진행을 도왔다', 5)]


def exp():
    out, i = [], 0
    for t, p in XP:
        if p is None:
            out.append(f'<b class="xh">{t}</b>')
            continue
        i += 1
        out.append(f'<div class="xl"><span>・{t}</span>{check(f"xp{i}", t)}<em>{p}점</em></div>')
    out.append('<div class="xl"><span>・신업을 잘 사용했다</span><input type="number" name="attr_xp_divine" title="신업을 잘 사용했다"><em>점</em></div>')
    out.append(f'<div class="xl"><span>・신에 등장했다／{"".join(check(f"xp_scene{i}", f"신에 등장했다 {i}") for i in range(1, 6))}(최대 5)</span><span class="xv" name="attr_xp_scene"></span><em>점</em></div>')
    out.append('<div class="xt"><span>합계:</span><span class="xv" name="attr_xp_total"></span><em>점</em></div>')
    return '\n'.join(out)


def conns():
    return ''.join(f'<div class="cn"><input type="text" name="attr_con{i}_name" title="커넥션 {i}">{suits(f"con{i}_")}</div>' for i in range(1, 6))


def damage():
    return ''.join(f'<div class="dm"><input type="text" name="attr_dmg{i}_chart" title="차트 {i}"><input type="text" name="attr_dmg{i}_no" title="번호 {i}"><input type="text" name="attr_dmg{i}_note" title="비고 {i}"></div>' for i in range(1, 8))


def build():
    html = (SRC / 'tokyonova.src.html').read_text(encoding='utf-8')
    F = lambda *a, **k: field(*a, **k)
    part = {
        'HANDLE': F('이름', 'HANDLE', 'character_name', 'f1'), 'POST': F('소속', 'POST', 'post', 'f2'), 'RANK': F('시민 랭크', 'RANK', 'rank', 'f3'), 'EXP': F('소비 경험점', 'EXP', 'exp_used', 'f4', 'number'),
        'BODY': ''.join(F(a, b, c, 'f5') for a, b, c in (('나이', 'AGE', 'age'), ('성별', 'GENDER', 'gender'), ('키', 'HEIGHT', 'height'), ('체중', 'WEIGHT', 'weight'),
                                                       ('눈동자 색', 'EYES', 'eyes'), ('머리 색', 'HAIR', 'hair'), ('피부색', 'SKIN', 'skin'))),
        'B_LIFE': band('라이프패스', 'LIFE PASS', cols='<div class="lph"><span>이름</span><span>설정</span></div>'),
        'LIFE': ''.join(f'<div><b>{n}</b><textarea name="attr_lp_{k}" title="{n}"></textarea></div>' for k, n in (('birth', '출신'), ('career', '경험'), ('meet', '해후'))),
        'B_STYLE': band('스타일', 'STYLES', '◎:페르소나　●:키'), 'STYLES': styles(),
        'B_AB': band('능력치／제어치', 'ABILITY', cols=abhead(), cls='w2'), 'ABILITIES': abilities(),
        'B_SKILL': band('일반 기능', 'SKILL', '★:액션 기능', '<div class="skh">' + '<span><b>이름</b><em>레벨</em><em>수트</em></span>' * 4 + '</div>'), 'SKILLS': skills(),
        'STYLESKILL': styleskill(), 'OUTFIT': '\n'.join(table(k) for k in T),
        'CAST': F('캐스트', 'CASTS', 'character_name', 'f6'), 'RULER': F('룰러', 'RULER', 'ruler', 'f6'), 'PLAYER': F('플레이어', 'PLAYER', 'player', 'f6'), 'DATE': F('날짜', 'DATE', 'play_date', 'f6'),
        'B_DIVINE': band('신업', 'DIVINE WORK'), 'DIVINE': ''.join(f'<div><input type="text" name="attr_st{i}_divine" title="신업">{check(f"st{i}_used", "신업 사용")}</div>' for i in (1, 2, 3)),
        'CSNOW': F('CS', '컴뱃 스피드', 'cs_now', 'f7', 'number'), 'AR': F('AR', '액션 랭크', 'ar', 'f7', 'number'),
        'B_CONN': band('커넥션', 'CONNECTION'), 'CONN': conns(), 'B_ADDR': band('어드레스', 'ADDRESS'), 'ADDR': lines('addr', 5, '어드레스'),
        'REWARD': F('보수점', 'REWARD', 'reward', 'f8', 'number'), 'B_XP': band('경험점', 'EXP'), 'XP': exp(),
        'B_PS': band('PS', 'Purpose in this Scenario'), 'PS': lines('ps', 4, 'PS'),
        'B_DMG': band('대미지', 'DAMAGE', cols='<div class="dm hd"><span>차트</span><span>번호</span><span>비고</span></div>'), 'DMG': damage(), 'B_MEMO': band('메모', 'MEMO'),
        'ROLLTEMPLATE': (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(),
        'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>'}
    for key, val in part.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    assert '<!--@' not in html
    return html, (SRC / 'tokyonova.src.css').read_text(encoding='utf-8')


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.tnx')
    OUT.mkdir(exist_ok=True)
    (OUT / 'tokyonova.html').write_text(html, encoding='utf-8')
    (OUT / 'tokyonova.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'tokyonova.html', OUT / 'tokyonova.css')
