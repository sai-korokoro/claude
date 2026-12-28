"""톱니바퀴 탑의 탐공사 Roll20 시트 빌드 (양키 시트의 build.py 를 바탕으로 만듦).

src/skynauts.src.html 의 <!--@...--> 자리를 시트 종류 · 칸 · src/worker.js 로 채워 sheet/skynauts.html 을,
src/skynauts.src.css 의 /*@GEN*/ 자리를 시트 종류 전환 · 켜진 칸 규칙으로 채워 sheet/skynauts.css 를 만든다.

    python3 build.py
"""
import pathlib
import re
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 시트 종류: attr_sheet_type 의 값 · 드롭다운 이름. 첫째가 기본값
TYPES = [('pc', '캐릭터 시트'), ('ship', '비공정 시트'), ('quest', '퀘스트 시트'), ('flight', '플라이트 시트'), ('trophy', '트로피 시트')]

ABILITIES = ['기술', '감각', '교양', '신체']
# 행동 판정 요약본: 이름 · 능력 둘 (1부터). worker.js 의 CHECKS 와 같아야 한다 (test.js 가 견줌)
CHECKS = [('포격', 1, 2), ('수리', 1, 3), ('조타', 2, 3), ('백병', 4, 1), ('침입', 4, 1), ('정찰', 4, 2), ('진동', 4, 2), ('소화', 4, 3)]
BAD_STATUS = ['배멀미', '감기', '숙취', '부상', '열병']
HP_PIPS, USES = 18, 4
DICE_MAX, SHOTS = 10, 9   # 채팅 카드가 그리는 주사위 · 발 수. worker.js 와 같아야 한다 (test.js 가 견줌)
MAP_ROWS, MAP_COLS = range(1, 7), range(2, 13)   # 선내 맵: 세로 1~6 (1D6) · 가로 2~12 (2D6)
RANGES = ['난전', '근거리', '중거리', '원거리']
ROUNDS, SCENES, WRECKS, CLUES, STAGES, TROPHIES = 8, 6, 5, 6, 5, 4
SPOT_COLS, SPOTS = 15, 75   # 플라이트 에리어도
# 플라이트 에리어도에 놓는 것 (0 은 비공정). worker.js 의 SPOT 과 같아야 한다 (test.js 가 견줌)
SPOT = [('비공정', '비공정'), ('◇', '항행계'), ('◎', '조우계'), ('♡', '선내계'), ('×', '곤란계'), ('출발', '출발'), ('경유', '경유'), ('도착', '도착')]


def head(text, deco=''):
    """머리줄. '한국어|English'. deco: o 양옆 겹줄 · 'o k' 양옆 그물 띠 · 없음"""
    ko, _, en = text.partition('|')
    return f'<div class="h {deco}"><span>{ko}</span>{f"<u>{en}</u>" if en else ""}</div>'


def field(attr, title, kind='text', cls=''):
    c = f' class="{cls}"' if cls else ''
    if kind == 'area':
        return f'<textarea{c} name="attr_{attr}" title="{title}"></textarea>'
    return f'<input type="{kind}"{c} name="attr_{attr}" title="{title}">'


def cell(text, attr, deco='', cls='', kind='text', unit=''):
    """겹선 칸: 머리줄 + 입력칸 (unit 을 주면 뒤에 단위)"""
    body = field(attr, text.partition('|')[0], kind)
    if unit:
        body = f'<div class="un">{body}<span>{unit}</span></div>'
    return f'<div class="bx tp {cls}">{head(text, deco)}{body}</div>'


def check(attr, title, cls=''):
    """체크칸: 투명한 checkbox 가 칸을 덮고 옆의 span 이 모양을 그린다"""
    return f'<div class="ck {cls}"><input type="checkbox" name="attr_{attr}" value="1" title="{title}"><span></span></div>'


def mirror(cls, attr, value=''):
    """형제 선택자용 숨은 칸"""
    return f'<input type="hidden" class="{cls}" name="attr_{attr}" value="{value}">'


def die():
    return f'<i class="die">{"<i></i>" * 9}</i>'


def say(act, title):
    return f'<button type="action" class="ib" name="act_{act}" title="{title}"><i class="bub"></i></button>'


def abilities():
    return '\n'.join(f'<div class="ab"><b>{n}</b><div><span>특화</span>{check(f"good{i}", n + " 특화")}</div><div><span>취약</span>{check(f"bad{i}", n + " 취약")}</div></div>'
                     for i, n in enumerate(ABILITIES, 1))


def checks():
    out = [''.join(mirror(f'{c}{i}', f'{k}{i}', 0) for c, k in (('g', 'good'), ('d', 'bad')) for i in range(1, 5))
           + ''.join(mirror(f'n{i}', f'dice{i}', 2) for i in range(1, len(CHECKS) + 1))]
    for i, (n, a, b) in enumerate(CHECKS, 1):
        chip = '·'.join(f'<u class="a{x}">{ABILITIES[x - 1]}</u>' for x in (a, b))
        out.append(f'<button type="action" class="j{i}" name="act_ro{i}" title="{n} 판정">{die()}<b>{n}</b><em>{chip}</em><small><span name="attr_dice{i}">2</span>D6</small></button>')
    return '\n'.join(out)


def ability_options(sel):
    return ''.join(f'<option value="{i}"{" selected" if i == sel else ""}>{n}</option>' for i, n in enumerate(ABILITIES, 1))


def hp():
    return ''.join(('<i></i>' if i == 11 else '') + f'<button type="action" name="act_hp{i}" title="생명점 {i}"><span>{"" if i % 5 else i}</span></button>' for i in range(1, HP_PIPS + 1))


def bad_status():
    return ''.join(f'<div class="bt"><input type="checkbox" name="attr_bs{i}" value="1" title="{n}"><b>{n}</b><i></i></div>' for i, n in enumerate(BAD_STATUS, 1))


def skills(title, first, last):
    out = [f'<div class="bx">{head(title, "o")}<div class="tr sk hd"><span>스킬명</span><span>타이밍</span><span>효과</span><span class="two">사용횟수</span><span></span></div>']
    for i in range(int(first), int(last) + 1):
        pips = ''.join(f'<button type="action" name="act_u{i}n{n}" title="사용 {n}"><i></i></button>' for n in range(1, USES + 1))
        out.append(f'<div class="tr sk">{field(f"sk{i}_name", "스킬명", "area", "sb")}{field(f"sk{i}_timing", "타이밍", "area")}{field(f"sk{i}_effect", "효과", "area")}'
                   f'{field(f"sk{i}_max", "최대 사용횟수", "number")}<div class="us">{mirror("mx", f"sk{i}_max")}{mirror("ud", f"sk{i}_used", 0)}{pips}</div>{say(f"so{i}", "스킬 보내기")}</div>')
    return '\n'.join(out) + '</div>'


def relations():
    return '\n'.join(f'<div><input type="text" name="attr_rel{i}_name" title="유대 상대 {i}"><em>에 대한 유대</em>{check(f"rel{i}_used", "지원 체크", "dm")}</div>' for i in range(1, 7))


def radio(attr, value, title, inner, checked=False):
    return f'<div><input type="radio" name="attr_{attr}" value="{value}"{" checked" if checked else ""} title="{title}"><span>{inner}</span></div>'


def blank_radio(attr):
    """아무것도 안 고른 처음 상태 (없으면 Roll20 이 첫 라디오를 기본값으로 고른다)"""
    return f'<input type="radio" class="nov" name="attr_{attr}" value="" checked>'


def seg(cls, attr, items, default):
    """붙은 고르기 단추. items: (값, 이름, 설명)"""
    return f'<div class="seg {cls}">{"".join(radio(attr, v, t, n, v == default) for v, n, t in items)}</div>'


def ship_map():
    out = ['<b class="k0"></b>' + ''.join(f'<b>{x}</b>' for x in MAP_COLS)]
    for y in MAP_ROWS:
        line = f'<b class="k">{y}</b>'
        for x in MAP_COLS:
            edge = (' r1' if y == 1 else '') + (' c2' if x == 2 else '')
            # sh = 워커가 계산한 모양 낱말 (p 파츠 · l t 왼쪽 위와 이어짐 · r b 옆이 파츠 · f 이름 자리 · wN hN 크기), hs = 상태 (1 파손 · 2 화재 · 3 둘 다)
            line += (f'<div class="cl{edge}">{mirror("sh", f"cellsh_{y}_{x}")}{mirror("hs", f"cellst_{y}_{x}", 0)}'
                     f'<input type="text" name="attr_cell_{y}_{x}" title="세로 {y} 가로 {x} 파츠"><div class="pn"><em><span name="attr_cell_{y}_{x}"></span></em></div><i class="ln"></i><i class="br"></i><i class="fi"></i>'
                     f'<button type="action" name="act_m{y}x{x}" title="세로 {y} 가로 {x}"></button></div>')
        out.append(line)
    return '\n'.join(out)


def phlogiston():
    return blank_radio('phlogiston') + ''.join(radio('phlogiston', n, f'플로지스톤 {n}', n or '!') for n in (5, 4, 3, 2, 1, 0))


def ranges():
    return blank_radio('range') + ''.join(radio('range', i, n, n) for i, n in enumerate(RANGES, 1))


def level(act, attr, n, title, cls='ro'):
    """누른 칸까지 채우는 동그라미"""
    pips = ''.join(f'<button type="action" name="act_{act}{i}" title="{title} {i}"><i></i></button>' for i in range(1, n + 1))
    return f'<div class="lv {cls}">{mirror("v", attr, 0)}{pips}</div>'


def clues():
    return ''.join(check(f'clue{i}', f'실마리 {i}') for i in range(1, CLUES + 1))


def parts(title, pre, act, n, cls='', extra=(), hd=True):
    """파츠 표. extra: (속성 끝, 이름, 종류). 무장계(w)는 대미지 주사위가 더 있다"""
    weapon = cls == 'w'
    out = [f'<div class="bx {"fill" if pre == "dk" else ""}">{head(title, "o")}']
    if hd:
        out.append(f'<div class="tr pa {cls} hd"><span>파츠명</span>{"".join(f"<span>{t}</span>" for _, t, _ in extra)}<span>효과</span>{"<span></span>" * (2 if weapon else 1)}</div>')
    for i in range(1, n + 1):
        out.append(f'<div class="tr pa {cls}">{field(f"{pre}{i}_name", "파츠명", "area", "sb")}{"".join(field(f"{pre}{i}_{k}", t, ty, "ctr") for k, t, ty in extra)}{field(f"{pre}{i}_effect", "효과", "area")}'
                   + (f'<button type="action" class="ib" name="act_hit{i}" title="대미지">{die()}</button>' if weapon else '') + say(f'{act}{i}', '파츠 보내기') + '</div>')
    return '\n'.join(out) + '</div>'


def stages():
    return '\n'.join(
        f'<div class="sg"><div class="rw"><div class="n">Stage {i}</div><div class="lb">스테이지명</div><input type="text" name="attr_st{i}_name" title="스테이지명">{say(f"ss{i}", "스테이지 보내기")}</div>'
        f'<div class="lb">대처 태스크</div>{field(f"st{i}_task", "대처 태스크", "area")}<div class="lb r2">스테이지<br>이펙트</div>{field(f"st{i}_effect", "스테이지 이펙트", "area")}'
        f'<div class="lb">묘사</div><div class="w3">{field(f"st{i}_desc", "묘사", "area")}</div></div>' for i in range(1, STAGES + 1))


def spots():
    return mirror('at', 'flight_at') + '\n' + '\n'.join(
        f'<div class="sp">{mirror("sv", f"spot{i}", 0)}<button type="action" name="act_sp{i}" title="{i}번 칸"><span name="attr_spott{i}"></span></button></div>' for i in range(1, SPOTS + 1))


def trophies():
    one = lambda i: ('<div class="ty">' + cell('트로피의 이름', f'tr{i}_name', 'o', 's6') + cell('획득한 날', f'tr{i}_date', '', 's2') + cell('획득한 시나리오명', f'tr{i}_scenario', '', 's4')
                     + cell('트로피의 내용', f'tr{i}_content', 'o', 's6 tall', 'area') + cell('선택한 효과', f'tr{i}_effect', 'o', 's6', 'area') + cell('배치 장소', f'tr{i}_place', 'o', 's6', 'area') + '</div>')
    return '\n<i class="gr mini"></i>\n'.join(one(i) for i in range(1, TROPHIES + 1))


def either(cond, yes, no):
    """롤 템플릿의 두 갈래: computed 칸이 어떤 수이면 yes, 아니면 no"""
    return f'{{{{#{cond}}}}}{yes}{{{{/{cond}}}}}{{{{#^{cond}}}}}{no}{{{{/^{cond}}}}}'


def rolltemplate():
    face = lambda key: ''.join(f'{{{{#rollTotal() {key} {n}}}}}<i class="sheet-p{n}"></i>{{{{/rollTotal() {key} {n}}}}}' for n in range(1, 7))
    die6 = lambda key, box: f'<span class="sheet-die">{box}{face(key)}{{{{{key}}}}}</span>'
    # 늘 있는 것(주사위 둘 · 첫 발)은 {{#d1}} · {{#y1}} 묶음 안이라 다시 묶지 않는다: 같은 이름을 겹쳐 묶지 않으려고
    when = lambda key, n, least, body: body if n <= least else f'{{{{#{key}{n}}}}}{body}{{{{/{key}{n}}}}}'
    dice = ''.join(when('d', i, 2, die6(f'd{i}', either(f'rollTotal() computed::g{i} 1', '<b class="sheet-keep"></b>', '<b></b>'))) for i in range(1, DICE_MAX + 1))
    grid = '<b></b>' + ''.join(f'<b>{x}</b>' for x in MAP_COLS) + ''.join(
        f'<b>{y}</b>' + ''.join(either(f'rollTotal() computed::c{y}x{x} 0', '<i></i>', f'<i class="sheet-hit">{{{{computed::c{y}x{x}}}}}</i>') for x in MAP_COLS) for y in MAP_ROWS)
    shots = ''.join(when('y', i, 1, f'<span>{i} <b>세로 {{{{y{i}}}}} · 가로 {{{{x{i}}}}}</b></span>') for i in range(1, SHOTS + 1))
    t = (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip()
    return t.replace('<!--@DICE-->', dice).replace('<!--@VOY-->', die6('vy', '<b class="sheet-keep"></b>')).replace('<!--@MAP-->', grid).replace('<!--@SHOTS-->', shots)


def types():
    return ''.join(f'<option value="{v}"{" selected" if i == 0 else ""}>{n}</option>' for i, (v, n) in enumerate(TYPES))


def gen_css():
    """시트 종류 전환(모르는 값이면 첫째 종류) · 숨은 칸의 값으로 켜지는 칸"""
    first, rest = TYPES[0][0], [v for v, _ in TYPES[1:]]
    sels = [f'.t-type{"".join(f":not([value={v}])" for v in rest)} ~ .sn .p-{first}'] + [f'.t-type[value={v}] ~ .sn .p-{v}' for v in rest]
    out = [',\n'.join(sels) + '{display:flex}']
    # 특화 = 검은 칸, 취약 = 점선 칸. 주사위가 2개가 아니면 굵게
    for i in range(1, 5):
        out.append(f'.sn .jr .g{i}[value="1"] ~ button .a{i}{{background:var(--ink);color:var(--paper)}}')
        out.append(f'.sn .jr .d{i}[value="1"] ~ button .a{i}{{border-style:dashed;color:var(--sub);text-decoration:line-through}}')
    out.append(','.join(f'.sn .jr .n{i}:not([value="2"]) ~ .j{i} small' for i in range(1, len(CHECKS) + 1)) + '{color:var(--ink);font-weight:700}')
    # 생명점: hp_on 까지 채우고 hp_cap 을 넘는 칸은 흐리게
    out.append(','.join(f'.sn .hp .on[value="{v}"] ~ .pips button:nth-of-type(-n+{v}) span' for v in range(1, HP_PIPS + 1)) + '{background:var(--nfl);color:var(--paper)}')
    out.append(','.join(f'.sn .hp .cap[value="{v}"] ~ .pips button:nth-of-type(n+{v + 1})' for v in range(HP_PIPS)) + '{opacity:.28}')
    # 사용횟수: 최대가 비었거나 0 이면 모두, 아니면 최대를 넘는 칸을 흐리게
    out.append(','.join([f'.sn .us .mx[value="{v}"] ~ button' for v in ('', 0)] + [f'.sn .us .mx[value="{v}"] ~ button:nth-of-type(n+{v + 1})' for v in range(1, USES)]) + '{opacity:.3;cursor:default}')
    out.append(','.join(f'.sn .us .ud[value="{v}"] ~ button:nth-of-type(-n+{v}) i::after' for v in range(1, USES + 1)) + '{content:""}')
    # 선내 맵: 이름 자리의 크기
    for k, prop, n in (('w', 'width', 11), ('h', 'height', 6)):
        out += [f'.sn .cl .sh[value~="{k}{i}"] ~ .pn{{{prop}:{i * 100}%}}' for i in range(2, n + 1)]
    # 누른 칸까지 (라운드 · 씬 · 대파), 비공정 위치
    out.append(','.join(f'.sn .lv .v[value="{v}"] ~ button:nth-of-type(-n+{v}) i::after' for v in range(1, ROUNDS + 1)) + '{content:""}')
    me = [f'.sn .fm .at[value="{i}"] ~ .sp:nth-of-type({i})' for i in range(1, SPOTS + 1)]
    out.append(','.join(f'{s}::before' for s in me) + '{content:""}')
    out.append(','.join(f'{s} button span' for s in me) + '{width:26px;height:26px;border:0;border-radius:50%;padding:0 0 1.4px;font:400 16px/24.6px var(--sans);background:var(--paper);color:var(--ink)}')
    out.append(','.join(f'{s} .sv:not([value="1"]):not([value="2"]):not([value="3"]):not([value="4"]) ~ button span' for s in me) + '{padding:1.5px 0 0;font:500 11px/26px var(--ttl)}')
    return '\n'.join(out)


def build():
    html = (SRC / 'skynauts.src.html').read_text(encoding='utf-8')
    for key, val in {'TYPES': types(), 'ABILITIES': abilities(), 'CHECKS': checks(), 'DIE': die(), 'DIE2': die(), 'OPT_A': ability_options(1), 'OPT_B': ability_options(4),
                     'HP': hp(), 'BAD_STATUS': bad_status(), 'RELATIONS': relations(), 'HEAD_AB': head('능력|Ability', 'o k'), 'HEAD_CK': head('행동 판정 요약본', 'o k'),
                     'HEAD_REL': head('유대|Relation', 'o'),
                     'HEAD_SHIP': head("선명|Ship's Name", 'o'), 'MAP': ship_map(), 'PHLOGISTON': phlogiston(), 'RANGES': ranges(), 'WRECKS': level('wr', 'ship_wreck', WRECKS, '대파한 파츠'),
                     'SEG_TOOL': seg('mk', 'map_tool', [(1, '파손', '누르면 파손'), (2, '화재', '누르면 화재')], 1), 'SEG_MODE': seg('md', 'map_mode', [(1, '운항', '칸을 눌러 표시'), (0, '설계', '파츠 이름 적기')], 0),
                     'EQUIP': parts('설비계|Equip', 'eq', 'se', 5), 'DECK': parts('정찰계|Deck', 'dk', 'sd', 2),
                     'WEAPON': parts('무장계|Weapon', 'wp', 'sw', 5, 'w', [('power', '포격력', 'text')]), 'CONTROL': parts('조타계|Control', 'ct', 'sc', 1, hd=False),
                     'ENGINE': parts('기관계|Engine', 'en', 'sg', 1, 'e', [('speed', '속력', 'number'), ('fuel', '연비', 'number')]),
                     'STAGES': stages(), 'ROUNDS': level('rd', 'quest_round', ROUNDS, '라운드'), 'HEAD_SCENE': head('경과 씬 수', 'o'), 'SCENES': level('scn', 'flight_scene', SCENES, '씬'),
                     'HEAD_CLUE': head('실마리', 'o'), 'CLUES': clues(), 'SPOTS': spots(), 'TROPHIES': trophies(),
                     'SEG_SPOT': seg('', 'flight_tool', [(i, n, t) for i, (n, t) in enumerate(SPOT)], 0),
                     'ROLLTEMPLATE': rolltemplate(),
                     'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>'}.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    # <!--@SKILLS 머리줄 ; 첫 줄 ; 끝 줄-->
    html = re.sub(r'<!--@SKILLS (.*?)-->', lambda m: skills(*[x.strip() for x in m.group(1).split(';')]), html)
    # <!--@CELL 머리줄 ; 속성 ; 장식 ; 클래스 ; 종류 ; 단위--> → 겹선 칸
    html = re.sub(r'<!--@CELL (.*?)-->', lambda m: cell(*[x.strip() for x in m.group(1).split(';')]), html)
    assert '<!--@' not in html, re.findall(r'<!--@.*?-->', html)
    css = (SRC / 'skynauts.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.sn')
    OUT.mkdir(exist_ok=True)
    (OUT / 'skynauts.html').write_text(html, encoding='utf-8')
    (OUT / 'skynauts.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'skynauts.html', OUT / 'skynauts.css')
