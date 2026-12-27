"""미궁 킹덤 Roll20 시트 빌드.

src/meikyukingdom.src.html 의 <!--@...--> 자리를 칸 · 줄 · 채팅 카드 · 워커로 채워 sheet/meikyukingdom.html 을,
src/meikyukingdom.src.css 의 /*@...*/ 자리를 미로 · 훈장 규칙으로 채워 sheet/meikyukingdom.css 를 만든다.
능력치 · 국력 · 행동 · 소재 등 목록은 여기 한 곳에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

    python3 build.py
"""
import json
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

CARD_DICE = 20      # 채팅 카드에 그리는 주사위 수 = 한 번에 굴리는 최대
ABILITIES = {'wit': '재치', 'charm': '매력', 'search': '탐색', 'valor': '무용'}
POWERS = {'life': '생활', 'culture': '문화', 'order': '치안', 'army': '군사'}
MATERIALS = {'meat': '고기', 'fang': '이빨', 'iron': '철', 'mana': '마소', 'machine': '기계', 'cloth': '옷감', 'wood': '나무', 'powder': '화약', 'info': '정보', 'leather': '가죽'}   # 3 ~ 12
STATUS = {'poison': '독', 'scatter': '산만', 'obese': '비만', 'curse': '저주', 'sleep': '수면', 'rage': '격노'}
RELATIONS = {'crush': '짝사랑', 'lover': '연인', 'friend': '절친', 'loyalty': '충의', 'foe': '원수'}
GROUPS = {'melee': '육탄', 'shoot': '사격', 'star': '성술', 'summon': '소환', 'science': '과학', 'maze': '미궁', 'talk': '교섭', 'handy': '편리', 'art': '예능', 'tool': '도구', 'secret': '오의'}
FEELINGS = {'loyal': '충성', 'friendly': '우정', 'love': '애정', 'anger': '분노', 'distrust': '불신', 'scorn': '모멸'}
TIES = ['동맹', '우호', '중립', '험악', '적대']
# 행동: 열쇠 → (묶음, 이름, 능력치, 난이도 앞부분, 더하는 칸, 그 이름). court(궁정 인원)는 한 칸을 같이 쓴다
ACTIONS = {
    'attack': ('전투', '공격', ['valor'], 0, 'dc_attack', '목표 회피치'), 'command': ('전투', '호령', ['wit', 'charm'], 0, 'dc_command', '부하 + 회피치'),
    'focus': ('전투', '집중', ['valor'], 9, '', ''), 'flee': ('전투', '도주', ['search'], 0, 'dc_flee', '최고 회피치'),
    'explore': ('캠프', '수색', ['wit', 'search'], 5, 'court', '궁정 인원'), 'trade': ('캠프', '소재 교환', ['charm'], 5, 'dc_trade', '몬스터 레벨'), 'room': ('캠프', '방 정보', ['charm'], 7, 'dc_room', '몬스터 레벨'),
    'recruit': ('캠프', '권유', ['charm'], 9, 'dc_recruit', '몬스터 레벨'), 'craft': ('캠프', '아이템 작성', ['search'], 7, 'dc_craft', '가격'),
    'inspect': ('왕국', '시찰', ['wit', 'charm'], 5, 'court', '궁정 인원'), 'gather': ('왕국', '정보 수집', ['wit', 'search'], 5, 'court', '궁정 인원'),
}
SIX = range(1, 7)


# ── 칸
def q(s):
    return f' class="{s}"' if s else ''


def inp(name, title, cls='', kind='text'):
    return f'<input type="{kind}"{q(cls)} name="attr_{name}" title="{title}">'


def num(name, title, cls=''):
    return inp(name, title, cls, 'number')


def area(name, title, cls=''):
    return f'<textarea{q(cls)} name="attr_{name}" title="{title}"></textarea>'


def out(name, cls=''):
    """워커가 쓰는 값"""
    return f'<div{q(cls)}><span name="attr_{name}"></span></div>'


def btn(act, title, icon, cls='ic', body=''):
    """아이콘 단추: d6 주사위 = 굴림 · bb 말풍선 = 채팅으로 · ps 더하기 = 줄 더하기"""
    return f'<button type="action" class="{cls}" name="act_{act}" title="{title}"><i class="{icon}"></i>{body}</button>'


def roll(act, name):
    return btn(act, f'{name} 판정', 'd6', 'rb', f'<span>{name}</span>')


def tick(name, title, show=False):
    return f'<label class="ck kk" title="{title}"><input type="checkbox" name="attr_{name}" value="1"><i></i>{f"<span>{title}</span>" if show else ""}</label>'


def select(name, title, options):
    return f'<div class="se"><select name="attr_{name}" title="{title}"><option value="" selected></option>' + ''.join(f'<option value="{o}">{o}</option>' for o in options) + '</select></div>'


def band(title, right=''):
    return f'<div class="bd"><b>{title}</b>{right}</div>'


def head(names):
    """머리 칸. < 는 왼쪽 맞춤"""
    return ''.join(f'<div class="hh{" l" if n[:1] == "<" else ""}">{n.lstrip("<")}</div>' for n in names)


def label(name):
    return f'<div class="lb">{name}</div>'


def field(name, title, body=None):
    return f'<div class="f">{label(title)}{body or inp(name, title)}</div>'


def die(n):
    return f'<i class="pd p{n}"></i>'


# ── 캐릭터 화면
def abilities():
    return head(['', '클래스', '잡', '보너스', '합계']) + ''.join(f'<div>{roll("r" + k, t)}</div>' + num(f'{k}_class', f'{t} 클래스') + num(f'{k}_job', f'{t} 잡') + num(f'{k}_bonus', f'{t} 보너스') + out(k, 'v') for k, t in ABILITIES.items())


def derived():
    rows = [('hp', 'HP', 'HP', 'HP 현재'), ('vigor', '그릇<small>기력</small>', '그릇', '현재 기력'), None, ('followers', '부하', '부하', '부하 현재')]
    dodge = label('회피치') + out('dodge', 'v wide') + num('dodge_mod', '회피치 수정')
    return head(['', '현재', '최대', '수정']) + ''.join(dodge if r is None else f'{label(r[1])}{num(r[0], r[3], "v")}{out(r[0] + "_max", "v")}{num(r[0] + "_mod", r[2] + " 수정")}' for r in rows)


def actions():
    def line(key):
        _, name, able, base, var, tip = ACTIONS[key]
        diff = ' + '.join(str(x) for x in (base or '', tip) if x)
        return (f'<div class="ac"><b>{name}</b><div>' + ''.join(f'<button type="action" class="tx" name="act_go{key}{a}" title="{name} 판정 ({ABILITIES[a]})">{ABILITIES[a]}</button>' for a in able)
                + f'</div><div class="df"><span>{diff}</span>{num(var, f"{name} {tip}") if var[:3] == "dc_" else ""}</div></div>')
    group = lambda g: f'<div class="hh">{g}</div>' + ''.join(line(k) for k, a in ACTIONS.items() if a[0] == g)
    return f'<div>{group("전투")}{group("왕국")}</div><div>{group("캠프")}</div>'


# 숨은 .pw(위력)는 값의 거울 — 위력을 적은 줄에만 대미지 단추가 보인다
def gear(i):
    return (f'<div class="r eq"><div class="dc">{die(i)}</div>{area(f"gear{i}_name", "장비", "nn")}<input type="hidden" class="pw" name="attr_gear{i}_power" value="">{inp(f"gear{i}_power", "위력", "c")}'
            f'<div class="dg">{btn(f"dmg{i}", "대미지", "d6")}</div>{area(f"gear{i}_note", "장비 메모")}<div>{btn(f"saygear{i}", "채팅으로", "bb")}</div></div>')


def skill(i):
    return f'<div class="r sk">{area(f"skill{i}_name", "스킬", "nn")}{area(f"skill{i}_note", "스킬 메모")}<div>{btn(f"sayskill{i}", "채팅으로", "bb")}</div></div>'


def materials(prefix, title):
    return ''.join(f'<div><div class="hh"><span>{t}</span><small>{i}</small></div>{num(prefix + k, f"{title} {t}")}</div>' for i, (k, t) in enumerate(MATERIALS.items(), 3))


def person():
    keys = [f'<div>{tick(k, t)}</div>' for k, t in FEELINGS.items()]
    return f'<div class="r pe">{inp("name", "인물")}{num("value", "감정치")}{"".join(keys[:3])}<i></i>{"".join(keys[3:])}</div>'


def groups():
    return (f'<div class="w3">{tick("group_class", "클래스", True)}{inp("group_class_name", "클래스 이름")}</div>' + tick('group_general', '일반', True) + ''.join(tick(f'group_{k}', t, True) for k, t in GROUPS.items())
            + f'<div class="w3">{tick("group_other", "기타", True)}{inp("group_other_name", "기타 이름")}</div>')


def medals():
    return '<input type="hidden" class="mv" name="attr_medals" value="0">' + ''.join(f'<button type="action" name="act_medal{i}" title="훈장 {i}"></button>' for i in range(1, 8))


# ── 왕국 화면
def powers():
    parts = {'base': '기본', 'talent': '인재', 'site': '시설', 'bonus': '보너스'}
    return head(['', *parts.values(), '합계']) + ''.join(f'<div>{roll("r" + k, t + " 레벨")}</div>' + ''.join(num(f'{k}_{p}', f'{t} {n}') for p, n in parts.items()) + out(k, 'v') for k, t in POWERS.items())


def resources():
    cell = lambda cls, name, body: f'<div{q(cls)}><div class="hh">{name}</div>{body}</div>'
    n = lambda cls, key, name, tip='': cell(cls, name, num(key, tip or name))
    return (label('총인구') + n('', 'population', '현재', '총인구 현재') + cell('', '최대', out('population_max', 'o')) + n('', 'rooms', '방 수') + n('', 'conquest', '정복', '정복 보너스') + n('', 'population_mod', '시설', '시설 수정')
            + label('백성') + n('s2', 'people_home', '왕국에 남은 백성') + n('s3', 'people_away', '부하로 나눈 백성')
            + label('백성의<br>목소리') + n('s2', 'voice', '현재', '백성의 목소리 현재') + cell('', '최대', out('voice_max', 'o')) + cell('s2', '세션 시작', out('voice_start', 'o'))
            + label('예산') + n('s2', 'cash', '현금') + n('s3', 'upkeep', '유지비')
            + label('환경') + f'<div class="s3 en">{area("environment", "환경")}</div>' + n('s2', 'dead', '누적 사망자 수'))


def tiles():
    return ('<div class="lb"></div>' + ''.join(f'<div class="lb"><span>{c}</span>{die(c)}</div>' for c in SIX)
            + ''.join(f'<div class="lb y"><span>{r}</span>{die(i)}</div>' + ''.join(area(f'map_{r.lower()}{c}', f'{r}{c}') for c in SIX) for i, r in enumerate('ABCDEF', 1)))


def repeat(section, title, heads, row, foot='', cls=''):
    """반복 줄 묶음: 띠(+ 단추) · 머리 · fieldset · 합계"""
    return (f'<div class="box sc {cls}">{band(title, btn("add" + section, title + " 더하기", "ps"))}{heads}<div class="rows"><fieldset class="repeating_{section}">{row}</fieldset></div>{foot}</div>')


def names(section, title, second, body, cls=''):
    return repeat(section, title, f'<div class="r nr hr {cls}">{head(["<이름", second])}</div>', f'<div class="r nr {cls}">{inp("name", title)}{body}</div>', f'<div class="sum">{label("합계")}{out(section + "_count", "v")}</div>')


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def template():
    # 굴린 주사위: computed::dN = 눈, computed::sN = 0 없음 · 1 쓴 눈 · 2 안 쓴 눈 · 3 대미지
    dice = ''.join(when(f'rollTotal() computed::s{i} {s}', f'<span class="sheet-die{c}">{{{{computed::d{i}}}}}</span>') for i in range(1, CARD_DICE + 1) for s, c in ((1, ' sheet-k'), (2, ' sheet-x'), (3, '')))
    kv = [('abv', '{{abn}}'), ('power', '위력'), ('spent', '기력'), ('voice', '백성의 목소리'), ('men', '부하'), ('foe', '적의'), ('mod', '수정'), ('rage', '격노')]
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {'DICE': dice, 'KV': ''.join(when(k, f'<span class="sheet-kv">{t}<b>{{{{{k}}}}}</b></span>') for k, t in kv)})


# ── 그림: Roll20 은 CSS 에 data 주소를 못 쓰므로 사각형 묶음을 clip-path 로 오려 그린다 (폭 없는 다리로 잇는다. 비스듬한 다리는 잔가시가 남아 가로 · 세로로만)
def rects(boxes):
    return 'clip-path:polygon(' + ','.join(f'{x}px {y}px' for a, b, c, d in boxes for x, y in ((0, 0), (a, 0), (a, b), (c, b), (c, d), (a, d), (a, 0), (0, 0))) + ')'


def maze(cols=20, rows=7, s=13, seed=77):
    """깊이 우선으로 판 미로: 벽, 그리고 왼쪽 가운데에서 오른쪽 위로 빠져나가는 길"""
    def rnd():
        nonlocal seed
        seed = seed * 16807 % 2147483647
        return seed / 2147483647
    start, came, opened, stack = (0, rows // 2), {}, set(), [(0, rows // 2)]
    seen = {start}
    while stack:
        x, y = stack[-1]
        free = [(x + a, y + b) for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1)) if 0 <= x + a < cols and 0 <= y + b < rows and (x + a, y + b) not in seen]
        if not free:
            stack.pop()
            continue
        to = free[int(rnd() * len(free))]
        seen.add(to)
        came[to] = (x, y)
        opened |= {((x, y), to), (to, (x, y))}
        stack.append(to)
    walls = []

    def runs(flags, make):
        begin = None
        for i, on in enumerate([*flags, False]):
            if on and begin is None:
                begin = i
            elif not on and begin is not None:
                walls.append(make(begin, i))
                begin = None
    for y in range(rows + 1):
        runs([y in (0, rows) or ((x, y - 1), (x, y)) not in opened for x in range(cols)], lambda a, b, y=y: (a * s, y * s, b * s + 1, y * s + 1))
    for x in range(cols + 1):
        runs([not (x == 0 and y == rows // 2 or x == cols and y == 1) and (x in (0, cols) or ((x - 1, y), (x, y)) not in opened) for y in range(rows)], lambda a, b, x=x: (x * s, a * s, x * s + 1, b * s + 1))
    path, p = [(cols, 1)], (cols - 1, 1)
    while p:
        path.append(p)
        p = came.get(p)
    path.append((-1, rows // 2))
    line = [(max(0, min(a[0], b[0]) * s + 5), min(a[1], b[1]) * s + 5, min(cols * s + 1, max(a[0], b[0]) * s + 8), max(a[1], b[1]) * s + 8) for a, b in zip(path, path[1:])]
    return f'.mky .mz .wl{{{rects(walls)}}}\n.mky .mz .wy{{{rects(line)}}}'


def fill(text, parts, form='<!--@{}-->'):
    for key, val in parts.items():
        mark = form.format(key)
        assert text.count(mark) >= 1, (mark, text.count(mark))
        text = text.replace(mark, val)
    return text


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {
        'ABILITY': js(ABILITIES), 'POWER': js(POWERS), 'ACTION': js({k: {'name': a[1], 'by': a[2], 'base': a[3], 'plus': a[4]} for k, a in ACTIONS.items()}), 'FEELING': js(list(FEELINGS)), 'CARD': str(CARD_DICE)}, '/*@{}*/')
    html = fill((SRC / 'meikyukingdom.src.html').read_text(encoding='utf-8'), {
        'TITLE': '<div class="tt"><b>미궁 킹덤</b><div class="mz"><i class="wl"></i><i class="wy"></i></div></div>',
        'CLASS': field('class', '클래스') + field('job', '잡') + field('kingdom', '왕국명'), 'LOOKS': field('sex', '성별') + field('age', '나이') + field('background', '배경', area('background', '배경')),
        'MISSION': field('mission', '사명', area('mission', '사명')), 'PLAYER': field('player_name', '플레이어'),
        'ABILITIES': abilities(), 'DERIVED': derived(), 'ACTIONS': actions(), 'SQUADS': ''.join(inp(f'squad{i}_name', '부하 이름') + num(f'squad{i}_count', '부하 수') for i in SIX),
        'GEAR': ''.join(map(gear, SIX)), 'SKILLS': ''.join(map(skill, SIX)), 'POTENTIAL': ''.join(f'<div>{tick(f"potential{i}", f"잠재능력 {i}")}{inp(f"potential{i}_name", f"잠재능력 {i}")}</div>' for i in SIX),
        'MATERIALS': label('소재') + materials('mat_', '소재'),
        'PERSON': repeat('person', '인물', f'<div class="r pe hr">{head(["<이름", "감정치", *list(FEELINGS.values())[:3]])}<i></i>{head(list(FEELINGS.values())[3:])}</div>', person()),
        'TASTES': field('like', '좋아하는 것', area('like', '좋아하는 것')) + field('dislike', '싫어하는 것', area('dislike', '싫어하는 것')), 'GROUPS': groups(), 'MEDALS': medals(),
        'STATUS': label('변조') + ''.join(f'<div><div class="sb">{t}</div>{num("status_" + k, t)}</div>' for k, t in STATUS.items()) + f'<div class="dn">{tick("down", "행동불능", True)}</div>',
        'RELATIONS': label('인간관계') + ''.join(f'<div><div class="hh">{t}</div>{inp("relation_" + k, t)}</div>' for k, t in RELATIONS.items()),
        'SITES': f'<div class="r op hr">{head(["<시설명", "<맵명", "좌표"])}</div><div class="rows">' + ''.join(f'<div class="r op">{inp(f"site{i}_name", "시설명")}{inp(f"site{i}_map", "맵명")}{inp(f"site{i}_place", "좌표", "c")}</div>' for i in SIX) + '</div>',
        'RULERS': field('king', '국왕') + field('religion', '국교'), 'POWERS': powers(), 'RESOURCES': resources(), 'TILES': tiles(), 'STORE': materials('store_', '보관소'),
        'FOLK': names('lander', '랜드메이커', '잡', inp('job', '잡')) + names('talent', '인재', '잡', inp('job', '잡')) + names('monster', '몬스터 백성', '수', num('count', '수'), 'n'),
        'LAND': repeat('land', '토지 상세', f'<div class="r ld hr">{head(["좌표", "<토지명", "<관계", "<비고"])}</div>', f'<div class="r ld">{inp("place", "좌표", "c")}{inp("name", "토지명", "nn")}{select("tie", "관계", TIES)}{area("note", "비고")}</div>'),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    css = fill((SRC / 'meikyukingdom.src.css').read_text(encoding='utf-8'), {'MAZE': maze(), 'MEDALS': ',\n'.join(f'.mky .med .mv[value="{i}"] ~ button[type=action]:nth-of-type(-n+{i})' for i in range(1, 8)) + '{--star:var(--ac)}'}, '/*@{}*/')
    return html, css


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.mky')
    OUT.mkdir(exist_ok=True)
    (OUT / 'meikyukingdom.html').write_text(html, encoding='utf-8')
    (OUT / 'meikyukingdom.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'meikyukingdom.html', len(html), OUT / 'meikyukingdom.css', len(css))
