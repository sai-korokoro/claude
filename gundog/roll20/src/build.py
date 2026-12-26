"""건독 리바이스드 Roll20 시트 빌드.

src/gundog.src.html 의 <!--@...--> 자리를 스킬 계 · 무장 · 아이템 · CP 관리표 · NPC 칸 · 채팅 카드 · 워커로 채워 sheet/gundog.html 을,
src/gundog.src.css 의 /*@...*/ 자리를 CP 관리표 자리 규칙과 좌표로 그린 그림(10면체 · 인물 · 연필)으로 채워 sheet/gundog.css 를 만든다.

    python3 build.py
"""
import importlib.util
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
ROOT = SRC.parents[2]
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(ROOT / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

_spec = importlib.util.spec_from_file_location('anima_build', ROOT / 'animaanimus/roll20/src/build.py')
anima = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(anima)      # 10면체 · 인물 윤곽 다각형을 같이 쓴다

CARD_DICE = 12      # 대미지 카드에 그리는 주사위 수 (worker.js 와 같아야 한다 — test.js 가 견줌)
ITEMS = 26
# 속성 이름은 worker.js 의 GROUPS 와 같다 (test.js 가 견줌)
ABILITIES = [('pow', '근력', 'Physical'), ('dex', '재주', 'Dexterity'), ('agi', '민첩', 'Quickness'), ('int', '지력', 'Intelligence'),
             ('sen', '감각', 'Sense'), ('cha', '매력', 'Charisma'), ('con', '체격', 'Constitution'), ('app', '외견', 'Appearance')]
GROUPS = [
    ('shoot', '사격계', '근력+재주+지력+감각', [('handgun', '핸드건'), ('rifle', '라이플'), ('smg', 'SMG'), ('heavy', '중화기'), ('snipe', '저격')]),
    ('melee', '격투계', '근력 × 3 + 민첩', [('brawl', '격투'), ('armed', '무기전투'), ('throw', '투척'), ('tough', '강인함')]),
    ('motion', '운동계', '민첩 × 3 + 근력', [('athletics', '운동'), ('urban', '시가지행동'), ('field', '국지행동')]),
    ('percept', '지각계', '감각 × 3 + 지력', [('aware', '상황파악'), ('sense', '감지'), ('mental', '정신력')]),
    ('negot', '교섭계', '매력 × 3 + 지력', [('bargain', '교섭술'), ('psych', '심리학'), ('procure', '조달')]),
    ('culture', '교양계', '지력 × 3 + 매력', [('tactics', '전술'), ('info', '정보처리'), ('survival', '서바이벌'), ('knowledge', '지식'), ('language', '언어'), ('art', '예술')]),
    ('tech', '기술계', '재주 × 3 + 지력', [('sleight', '손감각'), ('mechanic', '메카닉'), ('explosive', '폭발물'), ('medical', '의료'), ('comm', '통신'), ('drive', '조종')]),
]
PRO = {'정보처리': '오퍼레이터', '메카닉': '메카닉', '폭발물': '메카닉', '의료': '메딕', '통신': '오퍼레이터'}
RANGES = [('지근거리', '~5/0'), ('근거리', '6~25/1~2'), ('중거리', '26~50/3~4'), ('장거리', '51~200/5')]
WEAPON_SKILLS = [s for _, s in GROUPS[0][3]] + ['격투', '무기전투', '투척', '폭발물']
QUICK = [('tactics', '전술', '전술'), ('aware', '상황파악', '상황 파악'), ('tough', '강인함', '강인함'), ('mental', '정신력', '정신력')]


# ── 칸
def inp(name, title, cls='', kind='text'):
    c = f' class="{cls}"' if cls else ''
    return f'<input type="{kind}"{c} name="attr_{name}" title="{title}">'


def num(name, title, cls=''):
    return inp(name, title, f'nu {cls}'.strip(), 'number')


def area(name, title):
    return f'<textarea name="attr_{name}" title="{title}"></textarea>'


def long(name, title, cls=''):
    """긴 이름은 줄이 바뀌며 칸이 늘어난다"""
    return f'<div class="{("nb " + cls).strip()}">{area(name, title)}</div>'


def out(name, cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<span{c} name="attr_{name}"></span>'


def mirror(name, cls, val=''):
    """형제 선택자용 숨은 거울"""
    return f'<input type="hidden" class="{cls}" name="attr_{name}" value="{val}">'


def btn(act, title, body='', cls=''):
    c = f' class="{cls}"' if cls else ''
    return f'<button type="action"{c} name="act_{act}" title="{title}">{body}</button>'


def g(text, cls='', style=''):
    return f'<div class="{("g " + cls).strip()}"{f" style={chr(34)}{style}{chr(34)}" if style else ""}><span>{text}</span></div>'


def k(text):
    return f'<div class="k"><span>{text}</span></div>'


def bar(text, eng='', mid=''):
    return f'<div class="bar"><b>{text}</b>{mid}{f"<em>{eng}</em>" if eng else ""}</div>'


D10, D6, ARROW = '<i class="d10"></i>', '<i class="d6"></i>', '<i class="arw"></i>'


def rate_mod():
    return f'<div class="md" title="다음 판정의 성공률 수정"><span>성공률 ±</span>{num("mod_rate", "다음 판정의 성공률 수정")}<span>%</span></div>'


def damage_mod():
    return f'<div class="md" title="다음 대미지 굴림에 더할 주사위"><span>대미지 ±</span>{num("mod_dmg", "다음 대미지 굴림에 더할 주사위")}<span>D6</span></div>'


def modes():
    return ''.join(f'<label class="rd" title="다음 판정: {t}"><input type="radio" name="attr_mod_mode" value="{v}"{" checked" if v == 1 else ""}><i></i><span>{t}</span></label>' for v, t in ((1, 'DR'), (2, '달성치 판정')))


# ── Character Sheet
def ident():
    f = lambda name, label, cls: f'<div class="f {cls}"><b>{label}</b>{inp(name, label)}</div>'
    rows = [('character_name', 'NAME', 'f0'), ('nationality', 'NATIONALITY', 'fl'), ('occupation', 'OCCUPATION', 'fr'), ('sex', 'SEX', 'fa'), ('age', 'AGE', 'fb'), ('blood', 'BLOOD TYPE', 'fr'),
            ('height', 'HEIGHT', 'fl'), ('weight', 'WEIGHT', 'fr'), ('hair', 'COLOR HAIR', 'fc'), ('eyes', 'COLOR EYES', 'fc'), ('skin', 'COLOR SKIN', 'fc')]
    langs = ''.join(f'<div>{inp(f"lang{i}", f"LANGUAGE {i}")}{inp(f"lang{i + 1}", f"LANGUAGE {i + 1}")}</div>' for i in (1, 3, 5))
    return ''.join(f(*r) for r in rows) + f'\n<div class="lg"><b>LANGUAGE</b><span>기본 언어/영어 English</span>{langs}</div>'


def abilities():
    o = []
    for i, (a, name, eng) in enumerate(ABILITIES):
        now = '<div class="no"></div>' if a == 'con' else num(a + '_now', name + ' 현재')
        o.append(f'<div class="an{" r" if i > 5 else ""}"><b>{name}</b><em>{eng}</em></div>{num(a, name + " 기본", "a")}{now}')
    return '\n'.join(o)


def careers():
    o = [f'<div><b>{r}</b>{inp(f"career{i}", f"경력 {r}", "w")}{inp(f"career{i}_a", f"경력 {r} 스킬", "sk1")}{inp(f"career{i}_b", f"경력 {r} 스킬", "sk1 sk2")}</div>' for i, r in enumerate('ⅠⅡⅢⅣⅤ', 1)]
    return '\n'.join(o) + '\n<div class="bs"><b>B<br>S</b>' + ''.join(inp(f'bs{i}', 'BS 스킬', 'sk1' + (' sk2' if i > 1 else '')) for i in (1, 2, 3)) + '</div>'


def arts():
    return '\n'.join(f'<div class="ar"><div class="at0"><label class="ck" title="사용함"><input type="checkbox" name="attr_art{i}_used" value="1"><span></span></label>{long(f"art{i}_name", "클래스 아츠")}{btn(f"art{i}", "클래스 아츠 사용", cls="bub")}</div>'
                     f'<div class="e"><span>효과:</span>{area(f"art{i}_effect", "효과")}</div></div>' for i in range(1, 9))


def group(key, name, base, skills):
    def skill(s, t):
        letters = ''.join(f'<i>{c}</i>' for c in t) if t != 'SMG' else ''.join(f'<i>{c}</i>' for c in t)
        if t in PRO:
            letters = letters[:-4] + '<sup>※</sup></i>'
        note = f'<div class="nt">{inp(f"sk_{s}_note", t + " 비고")}{f"<em>전문: {PRO[t]}</em>" if t in PRO else ""}</div>'
        return f'<div class="sr">{btn("r" + s, t + " 판정", f"{D10}<span class={chr(34)}jn{chr(34)}>{letters}</span>")}{num("sk_" + s, t + " LV")}{out("rt_" + s, "pc")}{note}</div>'
    head = (f'<div class="sh"><div class="t"><b>{name}</b><span>기초수정({base})</span></div><div class="bp">{g("기본%")}{out(key + "_rate")}</div>'
            f'{g("메인 클래스 수정", "n1")}{g("서브 클래스 수정", "n2")}{g("기초 수정", "n3")}'
            f'<div class="v n1">{num(key + "_main", name + " 메인 클래스 수정")}<i class="op p"></i></div><div class="v n2">{num(key + "_sub", name + " 서브 클래스 수정")}<i class="op p"></i></div><div class="v n3">{out(key + "_base")}<i class="op q"></i></div></div>')
    cols = f'<div class="sr hr">{g("개별 스킬")}{g("LV")}{g("LV수정+기본%", "lvh")}{g("비 고")}</div>'
    return f'<div class="sg">{head}\n{cols}\n' + '\n'.join(skill(*s) for s in skills) + '</div>'


# ── 무장. pre = '' (반복 줄) · 'vw1_' · 'vw2_', act = 단추 이름 앞머리
def damage_cell(attr, act, title):
    return f'<div class="c">{mirror(attr, "dv")}{inp(attr, title)}{btn(act, title + " 굴림", D6, "dmb")}</div>'


def weapon(pre='', act=''):
    heads = ['사용 스킬', '사격 모드', '신뢰성', '사정거리', '장탄수', '필요근력', '휴대치', '소음레벨']
    opts = '<option value="" selected></option>' + ''.join(f'<option value="{s}">{s}</option>' for s in WEAPON_SKILLS)
    p = pre
    left = (f'<div class="wl"><div class="w1">{k("무장 이름")}{long(p + "name", "무장 이름")}</div><div class="de"><span>설명:</span>{area(p + "desc", "설명")}</div>\n'
            f'<div class="wg">{"".join(g(h, "tight" if i == 7 else "") for i, h in enumerate(heads))}\n'
            f'<div class="y"><select name="attr_{p}skill" title="사용 스킬">{opts}</select></div><div class="y">{inp(p + "mode", "사격 모드")}</div><div class="y n">{inp(p + "rel", "신뢰성")}</div><div class="y n">{inp(p + "range", "사정거리")}</div>'
            f'<div class="y am">{num(p + "ammo", "남은 탄 수")}<span>/</span>{num(p + "ammo_max", "장탄수")}</div><div class="y n">{inp(p + "str", "필요근력")}</div><div class="y n">{inp(p + "cp", "휴대치")}</div><div class="y n">{inp(p + "noise", "소음레벨")}</div></div></div>')
    dist = ''.join(f'<div class="d d{i}"><span>{t}</span><i>({r})</i></div>' for i, (t, r) in enumerate(RANGES))
    mod = ''.join(f'<div class="q">{inp(f"{p}m{i}", t + " 수정")}</div>' for i, (t, _) in enumerate(RANGES))
    hit = ''.join(f'<div class="hz">{mirror(f"{p}r{i}", "hv")}{btn(f"{act}h{i}", t + " 공격", out(f"{p}r{i}") + D10)}{mirror(f"{p}q{i}", "hv")}{btn(f"{act}k{i}", t + " 공격 (괄호 안 수정)", f"<b>(</b>{out(f"{p}q{i}")}<b>)</b>", "bk0")}</div>' for i, (t, _) in enumerate(RANGES))
    pen = f'<div class="pe"><span>관통력 [</span>{inp(p + "pen", "관통력")}<span>] + 〈{out(p + "skill")}〉LV = [</span>{out(p + "pent", "pt")}<span>]</span></div>'
    dm = f'<div class="dm">{k("비관통D")}{damage_cell(p + "nd", act + "nd", "비관통D")}{k("관통D")}{damage_cell(p + "pd", act + "pd", "관통D")}</div>'
    return f'<div class="wp">{left}\n<div class="wr">{dist}\n{mod}\n{hit}\n{pen}\n{dm}</div></div>'


# ── 아이템 · CP 관리표. l = i (아이템 시트) · j (차량). at 칸의 글 「gm r03 c05 h02 w03 out sel」을 CSS 가 읽어 덩이를 놓는다
def letter(i):
    return chr(64 + i)


def items(l, loc):
    rows = []
    for i in range(1, ITEMS + 1):
        c = letter(i)
        rows.append(f'<div class="ir">{mirror(f"{l}{i}_at", "tk")}{btn(f"{l}put{i}", "CP 관리표에 넣기 · 빼기", c, "lt")}{long(f"{l}{i}_name", c + " 아이템 이름")}<div class="sz">{num(f"{l}{i}_w", c + " 무게")}<span>×</span>{num(f"{l}{i}_s", c + " 크기")}</div>'
                    + (f'<div class="lc">{inp(f"{l}{i}_loc", c + " 보관장소")}</div>' if loc else '') + '</div>')
    return f'{bar("아이템", "Item")}<div class="it{"" if loc else " nl"}"><div class="ir h"><span>아이템 이름</span><span>휴대치</span>{"<span>보관장소</span>" if loc else ""}</div>\n' + '\n'.join(rows) + '</div>'


def grid(l, box, n):
    cells = ''.join(f'<button type="action" class="z" name="act_{l}{box}{r:02}{c:02}" tabindex="-1"></button>' for r in range(1, n + 1) for c in range(1, n + 1))
    blocks = ''.join(f'{mirror(f"{l}{i}_at", "tk")}{btn(f"{l}pick{i}", "옮기기", f"<b>{letter(i)}</b>{out(f"{l}{i}_name")}", "bk")}' for i in range(1, ITEMS + 1))
    return f'{mirror(f"{l}_pick", "pkv")}{mirror(f"{l}_f{box}", "fmv")}<div class="gf g{box}"><div class="fi"></div><div class="zs">{cells}</div>\n{blocks}\n<div class="fr"></div></div>'


def cp_table(l, person):
    size, weight = ['1', '2', '3', '4', '5', '6', '7~8', '9~10'], ['1', '2~4', '5~6', '7~8', '9~10']
    note = lambda a, i: f'<i>({a[i]})</i>' if person and i < len(a) else ''
    heads = ''.join(f'<div class="c0" style="grid-area:2/{i + 3}"><span>{i + 1}</span>{note(size, i)}</div><div class="c0" style="grid-area:{i + 3}/2"><span>{i + 1}</span>{note(weight, i)}</div>' for i in range(10))
    return (f'{bar("CP 관리표", "CP Control")}<div class="cp"><div class="z0"></div><div class="ht">{ARROW}<span>크기{"(【체격】)" if person else ""}</span></div><div class="hl">{ARROW}<span>무게{"(【근력】)" if person else ""}</span></div>\n'
            f'{heads}\n{grid(l, "m", 10)}</div>')


def backpack(l, attr):
    rows = ''.join(f'<label class="bz" title="백팩 {r[0]}"><input type="radio" name="attr_{attr}" value="{r[0]}">{"".join(f"<span>{x}</span>" for x in r)}</label>' for r in (('소', '2×2', '3×2'), ('중', '2×3', '3×3'), ('대', '3×3', '4×4')))
    return (f'<div class="bkp">{k("백팩 내용물")}<div class="bzh">{g("사이즈")}{g("휴대치")}{g("CP 틀")}</div><input type="radio" class="none" name="attr_{attr}" value="" checked>{rows}</div>\n'
            f'<div class="bp1"><div class="ht">{ARROW}<span>크기</span></div><div class="hl">{ARROW}<span>무게</span></div>{grid(l, "b", 4)}</div>')


def reward():
    """효과는 룰북 글이라 직접 적는다"""
    return ''.join(f'<div class="r"><span>{i}포인트</span>{long(f"rp{i}_effect", f"{i}포인트 효과")}</div>' for i in (1, 2, 3))


def upkeep(pre, n, first, title, total):
    rows = '\n'.join(f'<div class="ur"><b>{i}</b><div>{inp(f"{pre}{i}_name", f"{i} {title}")}</div><div>{inp(f"{pre}{i}_cost", f"{i} 유지 코스트", "nu")}</div><div>{inp(f"{pre}{i}_memo", f"{i} 메모")}</div></div>' for i in range(1, n + 1))
    return (f'<div class="up"><div class="ur h"><span>{title}</span><span>유지 코스트</span><span>메 모</span></div>\n{first}\n{rows}\n'
            f'<div class="ur t">{k("유지 코스트 합계")}{out(total, "o")}</div></div>')


def armor(i):
    p = f'armor{i}_'
    return (f'<div class="am1"><div class="a1">{k("방어구 이름")}{long(p + "name", "방어구 이름")}<div class="de"><span>설명:</span>{area(p + "desc", "설명")}</div></div>'
            f'<div class="a2">{g("장갑치")}{g("방어치")}<div class="y">{num(p + "armor", "장갑치")}</div><div class="y">{num(p + "guard", "방어치")}</div>{g("장비부위")}{g("필요근력")}<div class="y">{inp(p + "part", "장비부위")}</div><div class="y">{num(p + "str", "필요근력")}</div></div></div>')


# ── NPC 카드
def npc_abilities():
    return ''.join(f'<div class="nr"><span>{t}</span>{num("n_" + a, "NPC " + t)}</div>' for a, t, _ in ABILITIES)


def npc_bases():
    return ''.join(f'<div class="nr">{btn("nb" + key, name + " 판정", f"{D10}<span>{name[:2]}</span>")}{num("n_" + key, f"NPC {name} 기본%")}</div>' for key, name, _, _ in GROUPS)


def npc_skills():
    def slot(key, skills, i):
        p = f'n_{key}{i}_'
        opts = '<option value="" selected></option>' + ''.join(f'<option value="{t}">{t}</option>' for _, t in skills)
        return f'<div><select name="attr_{p}s" title="개별 스킬">{opts}</select>{num(p + "lv", "LV")}{mirror(p + "r", "hv")}{btn(f"ns{key}{i}", "개별 스킬 판정", out(p + "r") + D10)}</div>'
    return '\n'.join('<div class="ns">' + ''.join(slot(key, sk, i) for i in (1, 2, 3)) + '</div>' for key, _, _, sk in GROUPS)


def npc_quick():
    return ''.join(f'<div class="qk">{k(shown)}<div class="c">{num("n_q" + key, "NPC " + name)}{btn("nq" + key, name + " 판정", D10)}</div></div>' for key, name, shown in QUICK)


def npc_weapons():
    o = []
    for i in (1, 2, 3):
        p = f'nw{i}_'
        hits = ''.join(f'<div class="c">{mirror(f"{p}m{j}", "nv")}{inp(f"{p}m{j}", t + " 명중률")}{btn(f"nw{i}h{j}", t + " 공격", D10, "dmb")}</div>' for j, (t, _) in enumerate(RANGES))
        o.append(f'<div class="nt1">{long(p + "name", "무기 이름")}<div>{inp(p + "mode", "사격 모드")}</div><div class="n">{inp(p + "range", "사정거리")}</div><div class="n">{inp(p + "rel", "신뢰성")}</div>{hits}<div class="n">{inp(p + "pen", "관통")}</div>'
                 f'{damage_cell(p + "nd", f"nw{i}nd", "비관통D")}{damage_cell(p + "pd", f"nw{i}pd", "관통D")}<div class="n">{inp(p + "ammo", "장탄수×예비 탄창")}</div><div class="mm">{area(p + "memo", "메모")}</div></div>')
    return '\n'.join(o)


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def template():
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    link = lambda key, label, icon, text='': when(key, f'<span class="sheet-gb"><span>{label}</span><b>{text or f"{{{{{key}t}}}}"}</b><i class="sheet-{icon}"></i>{{{{{key}}}}}</span>')
    two = '{{computed::a}}', '{{computed::b}}'
    face = lambda s, cls: when(f'rollTotal() computed::st {s}', ''.join(f'<span class="sheet-die{cls}">{x}</span>' for x in two))
    parts = {
        'KV': ''.join(when(f'k{i}', f'<span class="sheet-kv">{{{{k{i}}}}}<b>{{{{v{i}}}}}</b></span>') for i in range(1, 9)),
        'FACES': face(0, ' sheet-ms') + face(1, '') + face(2, ' sheet-cr'),
        'PAIR': ''.join(f'<span class="sheet-die">{x}</span>' for x in two),
        'DICE': ''.join(when(f'rollGreater() computed::d{i} 0', f'<span class="sheet-die sheet-sq">{{{{computed::d{i}}}}}</span>') for i in range(1, CARD_DICE + 1)),
        'RES': ''.join(when(f'rollTotal() computed::res {i}', w) for i, w in enumerate(('실패', '성공', '<span class="sheet-ac">크리티컬</span>', '<span class="sheet-ac">펌블</span>', '배어리'))),
        'ACH': when('rollTotal() computed::st 1', '<b>{{computed::ach}}</b>') + when('rollTotal() computed::st 2', '<b class="sheet-ac">{{computed::ach}}</b>'),
        'BOTH': link('nd', '비관통D', 'd6') + link('pd', '관통D', 'd6'), 'CRIT': link('pc', '관통D', 'd6'), 'FUMBLE': link('fb', '{{fbn}}', 'd10', '2D9'), 'PENALTY': link('tb', '{{tbn}}', 'd10', '{{tbt}}'),
    }
    for key, val in parts.items():
        assert f'<!--@{key}-->' in t, key
        t = t.replace(f'<!--@{key}-->', val)
    return t


# ── CSS: at 칸의 글로 덩이를 놓는 규칙, 틀(fm) 크기
def place():
    o = []
    for n in range(1, 11):
        for t, d in (('r', f'grid-row-start:{n}'), ('c', f'grid-column-start:{n}'), ('h', f'grid-row-end:span {n}'), ('w', f'grid-column-end:span {n}')):
            o.append(f'.gd.s .tk[value*="{t}{n:02}"] + .bk{{{d}}}')
        for t, d in (('h', f'grid-row-end:span {n}'), ('w', f'grid-column-end:span {n}')):
            o.append(f'.gd.s .fmv[value*="{t}{n:02}"] + .gf > .fi,.gd.s .fmv[value*="{t}{n:02}"] + .gf > .fr{{{d}}}')
    return '\n'.join(o)


def shapes():
    pencil = [(8.7, 2.9), (11.1, 5.3), (4.6, 11.8), (0.7, 13.3), (2.2, 9.4), (8.7, 2.9), (9.8, 1.8), (11, 0.6), (13.4, 3), (12.2, 4.2), (9.8, 1.8)]
    done = [(1, 7.4), (2.8, 5.6), (5.4, 8.2), (11.2, 2.4), (13, 4.2), (5.4, 11.8)]
    return '\n'.join([f'.gd.s .d10{{{anima.d10()}}}', f'.gd.s .por i{{{anima.person()}}}', f'.gd.s .repcontrol button.repcontrol_edit::before{{{anima.poly(pencil, 14, 14)}}}',
                      f'.gd.s .repcontainer.editmode ~ .repcontrol button.repcontrol_edit::before{{{anima.poly(done, 14, 14)}}}'])


def fill(text, parts, mark):
    for key, val in parts.items():
        m = mark % key
        assert m in text, m
        text = text.replace(m, val)
    return text


def build():
    life = f'<div class="ur l"><div class="k"><span>생활 랭크</span>{inp("life_rank", "생활 랭크")}</div><div>{inp("life_cost", "생활 랭크 유지 코스트", "nu")}</div><div>{inp("life_memo", "생활 랭크 메모")}</div></div>'
    price = f'<div class="ur l"><div class="k"><span>차량 가격</span>{inp("v_price", "차량 가격")}</div>{out("v_cost", "o")}<div>{inp("v_price_memo", "차량 가격 메모")}</div></div>'
    html = fill((SRC / 'gundog.src.html').read_text(encoding='utf-8'), {
        'IDENT': ident(), 'ABILITIES': abilities(), 'CAREERS': careers(), 'ARTS': arts(), 'GROUPS1': '\n'.join(group(*x) for x in GROUPS[:4]), 'GROUPS2': '\n'.join(group(*x) for x in GROUPS[4:]),
        'REWARD': reward(), 'MODES': modes(), 'RATE': rate_mod(), 'DAMAGE': damage_mod(), 'WEAPON': weapon(), 'VWEAPON1': weapon('vw1_', 'vx'), 'VWEAPON2': weapon('vw2_', 'vy'),
        'ARMORS': armor(1) + '\n' + armor(2), 'ITEMS': items('i', True), 'VITEMS': items('j', False), 'CP': cp_table('i', True), 'VCP': cp_table('j', False), 'PACK': backpack('i', 'backpack'), 'VPACK': backpack('j', 'v_backpack'),
        'UPKEEP': upkeep('upkeep', 16, life, '아이템 이름', 'upkeep_total'), 'CONVERT': upkeep('convert', 9, price, '개조명', 'convert_total'),
        'NABILITIES': npc_abilities(), 'NBASES': npc_bases(), 'NSKILLS': npc_skills(), 'NQUICK': npc_quick(), 'NWEAPONS': npc_weapons(),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>'}, '<!--@%s-->')
    css = fill((SRC / 'gundog.src.css').read_text(encoding='utf-8'), {'PLACE': place(), 'SHAPES': shapes(), 'D10': anima.d10()}, '/*@%s*/')
    return html, css


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.gd.s')
    OUT.mkdir(exist_ok=True)
    (OUT / 'gundog.html').write_text(html, encoding='utf-8')
    (OUT / 'gundog.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'gundog.html', len(html), OUT / 'gundog.css', len(css))
