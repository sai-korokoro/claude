"""모노톤 뮤지엄 RPG 개정판 Roll20 시트 빌드.

src/monotone.src.html 의 <!--@...--> 자리를 능력치 · 전투치표 · 반복 줄 · 채팅 카드 · 워커로 채워 sheet/monotone.html 을,
src/monotone.src.css 의 /*@...*/ 자리를 HP · MP 막대 길이와 다각형 그림(연필 · 체크)으로 채워 sheet/monotone.css 를 만든다.
능력치 · 전투치 · 장비 칸 · 속성 · 징조표 목록은 여기 한 곳에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

    python3 build.py
"""
import json
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

CARD_DICE = 20      # 채팅 카드에 그리는 주사위 수. 나머지는 숫자로
BAR_STEPS = 40      # HP · MP 막대의 눈금 수
ABILITIES = {'body': '육체', 'sense': '지각', 'will': '의지', 'empathy': '감응', 'social': '사회', 'sewing': '재봉'}
# 전투치: 열쇠 → 이름, 베이스 칸의 툴팁(식은 worker.js 의 BASE), 현재치의 속성 이름
COMBAT = {
    'hit': ('명중', '(육체 + 지각) ÷ 2', 'hit'), 'dodge': ('회피', '(지각 + 의지) ÷ 2', 'dodge'), 'magic': ('주술', '(의지 + 감응) ÷ 2', 'magic'), 'resist': ('저항', '(감응 + 재봉) ÷ 2', 'resist'),
    'act': ('행동', '지각 + 감응', 'act'), 'hp': ('내구', '(육체 기본치 + 지각 기본치) ÷ 2 + 10', 'hp_max'), 'mp': ('정신', '(의지 기본치 + 감응 기본치) ÷ 2', 'mp_max'),
}
ROLLED = ['hit', 'dodge', 'magic', 'resist']        # 판정에 쓰는 전투치
SLOTS = {'right': '무기 우', 'left': '무기 좌', 'armor': '방어구', 'acc1': '액세서리 1', 'acc2': '액세서리 2', 'etc': '기타'}
TYPES = {'slash': '참', 'pierce': '관', 'blunt': '타', 'spell': '술', 'sew': '봉'}
STATUS = {'pressure': '중압', 'dismay': '낭패', 'poison': '사독', 'paralysis': '마비', 'offguard': '방심', 'stall': '실속'}
# 징조표: 2D6 의 2 ~ 12 (이름만)
OMENS = {
    'fight': ('전투', '졸도,출신 상실,육체 붕괴,마비,중압,파트너 상실,사독,색채 박탈,방심,경험 상실,신역의 기적'),
    'calm': ('비전투', '폭주 충동,출신 상실,칠흑의 날개,균열,빛바래는 체구,파트너 상실,무영,영혼 포식,짐승과 같이,경험 상실,허무의 물방울'),
}


# ── 칸
def inp(name, title, kind='text', cls=''):
    return f'<input type="{kind}"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="attr_{name}" title="{title}">'


def num(name, title, cls=''):
    return inp(name, title, 'number', cls)


def area(name, title, cls=''):
    return f'<textarea{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} name="attr_{name}" title="{title}"></textarea>'


def out(name, cls='', tag='span', title=''):
    """워커가 쓰는 값"""
    return f'<{tag}{f" class={chr(34)}{cls}{chr(34)}" if cls else ""}{f" title={chr(34)}{title}{chr(34)}" if title else ""}><span name="attr_{name}"></span></{tag}>'


def btn(act, title, icon='d6', body='', cls='ic'):
    """아이콘 단추: d6 주사위 = 굴림 · d2 눈 둘 = 표 · bb 말풍선 = 채팅으로 · ps 더하기 = 줄 더하기"""
    return f'<button type="action" class="{cls}" name="act_{act}" title="{title}"><i class="{icon}"></i>{body}</button>'


def select(name, title, options, first=''):
    return f'<div class="se"><select name="attr_{name}" title="{title}"><option value="" selected>{first}</option>' + ''.join(f'<option value="{k}">{v}</option>' for k, v in options) + '</select></div>'


def check(name, title, cls='', body=''):
    return f'<label class="mk {cls}" title="{title}"><input type="checkbox" name="attr_{name}" value="1"><span class="bk"></span>{f"<b>{body}</b>" if body else ""}</label>'


def band(title, right=''):
    return f'<div class="bd hq"><b>{title}</b>{right}</div>'


def head(cls, names):
    """표의 머리 줄. * 는 가운데 맞춤"""
    return f'<div class="tr hr {cls}">' + ''.join(f'<span{" class={0}c{0}".format(chr(34)) if n[:1] == "*" else ""}>{n.lstrip("*")}</span>' for n in names) + '</div>'


# ── 능력치 · 현재값
def abilities():
    rows = [lambda k, t: btn(f'r{k}', f'{t} 판정', body=f'<span>{t}</span>', cls='an'), lambda k, t: num(k, f'{t} 기본치'), lambda k, t: out(f'{k}_bonus', 'bo', 'div')]
    return '\n    '.join(f'<b class="{c}">{t}</b>' + ''.join(row(*a) for a in ABILITIES.items()) for (c, t), row in zip([('big', '능력치'), ('', '기본치'), ('', '보너스')], rows))


def vital(key, name):
    return (f'<div class="vt"><div class="vn"><b>{name}</b>{num(key, name)}<span>/</span>{out(f"{key}_max")}</div>'
            f'<input type="hidden" class="br" name="attr_{key}_bar" value="0"><div class="ln"><i></i></div></div>')


def statuses():
    return ''.join(f'<div>{check(f"bs_{k}", t, "x", t)}' + (f'<span>LV</span>{num("bs_poison_level", "사독 레벨")}' if k == 'poison' else '') + '</div>' for k, t in STATUS.items())


# ── 전투치표: 이름 | 베이스 | 클래스 셋 | 미장비 | 장비 여섯 | 현재치
def combat():
    first = ['<div class="hh hq m"><b class="big">전투치</b></div>', '<div class="hh hq m"><b>베이스</b></div>']
    first += [f'<div class="hh hq"><b>클래스</b><div class="cn"><span name="attr_class{i}"></span><span name="attr_class{i}_level"></span></div></div>' for i in (1, 2, 3)]
    first += ['<div class="hh hq m"><b>미장비</b></div>'] + [f'<div class="hh hq"><b>{t}</b><div class="cn">{area(f"{s}_name", f"{t} 이름")}</div></div>' for s, t in SLOTS.items()] + ['<div class="hh hq m"><b class="big">현재치</b></div>']

    def total(attr, act='', title='', note='', cls=''):
        return f'<div class="cu hq {cls}"><div>{btn(act, title) if act else f"<em>{note}</em>"}{out(attr, "to")}</div></div>'
    rows = [''.join(first)]
    for k, (t, tip, whole) in COMBAT.items():
        rows.append(f'<b class="rn">{t}</b>' + out(f'{k}_base', 'bv', 'div', tip) + ''.join(num(f'{k}_c{i}', f'{t} 클래스 {i}') for i in (1, 2, 3)) + out(f'{k}_sub', 'sv', 'div')
                    + ''.join(num(f'{k}_{s}', f'{t} {n}') for s, n in SLOTS.items()) + (total(whole, f'r{k}', f'{t} 판정') if k in ROLLED else total(whole, note={'hp': 'HP', 'mp': 'MP'}.get(k, ''))))
    # 공격력: 두 줄. 무기 칸에는 속성과 공격력
    weapon = lambda s: f'<div class="wp">{select(f"{s}_type", f"{SLOTS[s]} 속성", [(t, t) for t in TYPES.values()])}{num(f"{s}_atk", f"{SLOTS[s]} 공격력")}</div>'
    rows.append('<b class="rn r2">공격력</b><div class="no r2"></div>' + ''.join(num(f'atk_c{i}', f'공격력 클래스 {i}', 'r2') for i in (1, 2, 3)) + out('atk_sub', 'sv r2', 'div') + weapon('right') + '<div class="no"></div>'
                + ''.join(num(f'atk_{s}', f'공격력 {SLOTS[s]}', 'r2') for s in list(SLOTS)[2:]) + total('right_label', 'dmgright', '대미지 (무기 우)', cls='pw') + '\n    <div class="no"></div>' + weapon('left') + total('left_label', 'dmgleft', '대미지 (무기 좌)', cls='pw'))
    # 이동 · 방어 수정 · 사정거리
    rows.append('<div class="mv">' + ''.join(f'<div><b class="hq">{t}</b><div>{out(k)}<em>m</em></div></div>' for k, t in (('move', '전투이동'), ('dash', '전력이동'))) + '</div><div class="gd hq"><b>방어</b><b>수정</b></div>')
    rows += [f'<b class="rn s">{t}</b>' + ''.join(num(f'def_{k}_{s}', f'방어 수정 {t} {n}', 's') for s, n in SLOTS.items()) + total(f'def_{k}', cls='s') for k, t in TYPES.items()]
    rows.append('<b class="rn s w2">사정거리</b>' + ''.join(inp(f'{s}_range', f'{n} 사정거리', cls='s') if s in ('right', 'left') else '<div class="no s"></div>' for s, n in SLOTS.items()) + '<div class="cu hq s"></div>')
    return '\n    '.join(rows)


# ── 배역 · 반복 줄. 숨은 .lo(상실) · .jc(판정치) · .dt(대미지 속성)는 값의 거울 — 뒤의 줄이 따라간다
def role(key, name):
    return (f'<input type="hidden" class="lo" name="attr_{key}_lost" value="0"><div class="tr ro"><b>{name}</b>{area(f"{key}_name", name, "nn")}{area(f"{key}_effect", f"{name} 특성 / 효과")}<div class="k">{check(f"{key}_lost", "상실", "x")}</div></div>')


def deviation():
    return f'<div class="tr dv">{area("name", "이탈능력", "nn")}{area("timing", "타이밍")}{area("cost", "코스트", "c")}{area("limit", "제한", "c")}{area("effect", "효과")}{btn("use", "이탈능력 사용", "bb")}</div>'


def partner():
    return f'<input type="hidden" class="lo" name="attr_lost" value="0"><div class="tr pa">{area("name", "파트너", "nn")}<div class="k">{check("fixed", "고정")}</div>{area("emotion", "감정")}<div class="k">{check("lost", "상실", "x")}</div></div>'


def skill():
    checks = [(k, COMBAT[k][0]) for k in ROLLED] + list(ABILITIES.items())
    return ('<input type="hidden" class="jc" name="attr_check" value=""><input type="hidden" class="dt" name="attr_dmg_type" value=""><div class="tr sk">'
            f'<div class="dc">{btn("roll", "판정")}</div>{area("name", "특기", "nn")}{num("level", "레벨")}{area("kind", "종별", "c")}{area("timing", "타이밍")}'
            f'<div class="jd">{select("check", "판정치", checks, "자동 성공")}{num("check_mod", "판정치 수정")}</div>'
            + ''.join(area(k, t, 'c') for k, t in (('difficulty', '난이도'), ('target', '대상'), ('range', '사정거리'), ('cost', '코스트'), ('limit', '제한')))
            + f'<div class="sy">{btn("say", "채팅으로", "bb")}</div><div class="ef">{area("effect", "효과")}<div class="dg">{btn("dmg", "대미지")}{select("dmg_type", "대미지 속성", [(t, t) for t in TYPES.values()], "대미지")}'
            f'{num("dmg_dice", "대미지 주사위")}<span>D6 +</span>{num("dmg_bonus", "대미지 고정값")}</div></div></div>')


def item():
    return f'<div class="tr it">{area("name", "아이템", "nn")}{area("kind", "종별")}{area("timing", "타이밍")}{num("count", "개수")}{area("limit", "제한", "c")}{area("effect", "효과")}{btn("say", "채팅으로", "bb")}</div>'


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def template():
    # 굴린 주사위: computed::dN = 눈, computed::sN = 0 없음 · 1 보통 · 2 크리티컬 · 3 펌블
    dice = ''.join(when(f'rollTotal() computed::s{i} {s}', f'<span class="sheet-die{c}">{{{{computed::d{i}}}}}</span>') for i in range(1, CARD_DICE + 1) for s, c in ((1, ''), (2, ' sheet-cr'), (3, ' sheet-fm')))
    kv = lambda keys: ''.join(when(k, f'<span class="sheet-kv">{t}<b>{{{{{k}}}}}</b></span>') for k, t in keys)
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {
        'DICE': dice, 'INFO': kv([('kind', '종별'), ('timing', '타이밍'), ('count', '개수'), ('target', '대상'), ('range', '사정거리'), ('cost', '코스트'), ('limit', '제한')]),
        'CHECK': kv([('value', '판정치'), ('mod', '수정'), ('crit', '크리티컬치'), ('diff', '난이도')])})


# ── 그림: Roll20 은 CSS 에 data 주소를 못 쓰므로 다각형으로 오려 그린다
def poly(points, w, h):
    f = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    return f'clip-path:polygon({",".join(f"{f(x / w * 100)}% {f(y / h * 100)}%" for x, y in points)})'


def shapes():
    pencil = [(8.7, 2.9), (11.1, 5.3), (4.6, 11.8), (0.7, 13.3), (2.2, 9.4), (8.7, 2.9), (9.8, 1.8), (11, 0.6), (13.4, 3), (12.2, 4.2), (9.8, 1.8)]   # 몸통 + 폭 없는 다리 + 꼭지
    done = [(1, 7.4), (2.8, 5.6), (5.4, 8.2), (11.2, 2.4), (13, 4.2), (5.4, 11.8)]
    return f'.mtm .repcontrol button.repcontrol_edit::before{{{poly(pencil, 14, 14)}}}\n.mtm .repcontainer.editmode ~ .repcontrol button.repcontrol_edit::before{{{poly(done, 14, 14)}}}'


def bars():
    return '\n'.join(f'.mtm .br[value="{i}"] ~ .ln i{{width:{100 * i / BAR_STEPS:g}%}}' for i in range(1, BAR_STEPS + 1))


def fill(text, parts, form='<!--@{}-->'):
    for key, val in parts.items():
        mark = form.format(key)
        assert text.count(mark) == 1, (mark, text.count(mark))
        text = text.replace(mark, val)
    return text


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {
        'ABILITY': js(ABILITIES), 'CHECK': js({**{k: COMBAT[k][0] for k in ROLLED}, **ABILITIES}), 'TOTAL': js({k: v[2] for k, v in COMBAT.items()}), 'SLOTS': js(list(SLOTS)), 'TYPES': js(list(TYPES)),
        'OMENS': js({k: [t, v.split(',')] for k, (t, v) in OMENS.items()}), 'STEPS': str(BAR_STEPS), 'CARD': str(CARD_DICE)}, '/*@{}*/')
    html = fill((SRC / 'monotone.src.html').read_text(encoding='utf-8'), {
        'LOOKS': ''.join(f'<div><b>{t}</b>{area(k, t)}</div>' for k, t in (('eyes', '눈'), ('hair', '머리'), ('skin', '피부'), ('physique', '체격'))),
        'CLASSES': ''.join(f'<div>{inp(f"class{i}", f"클래스 {i}")}{num(f"class{i}_level", f"클래스 {i} 레벨")}<span>레벨</span></div>' for i in (1, 2, 3)),
        'DEVIATION': band('이탈능력', out('dev_count', 'ct0') + btn('adddeviation', '이탈능력 더하기', 'ps')) + f'<div class="tb">{head("dv", ["이름", "타이밍", "*코스트", "*제한", "효과", ""])}<fieldset class="repeating_deviation">{deviation()}</fieldset></div>',
        'ABILITIES': abilities(), 'VITALS': vital('hp', 'HP') + vital('mp', 'MP'), 'OMENS': ''.join(btn(f'omen{k}', f'징조표 ({t})', 'd2', f'<span>징조표 ({t})</span>', 'om') for k, (t, _) in OMENS.items()), 'STATUS': statuses(), 'COMBAT': combat(),
        'ROLES': band('배역') + f'<div class="tb">{head("ro", ["", "이름", "특성 / 효과", "*상실"])}{role("origin", "출신")}{role("experience", "경험")}</div>',
        'PARTNER': band('파트너', btn('addpartner', '파트너 더하기', 'ps')) + f'<div class="tb">{head("pa", ["이름", "*고정", "감정", "*상실"])}<fieldset class="repeating_partner">{partner()}</fieldset></div>',
        'SKILL': band('특기', btn('addskill', '특기 더하기', 'ps')) + f'<div class="tb">{head("sk", ["", "이름", "*LV", "*종별", "타이밍", "판정치", "*난이도", "*대상", "*사정거리", "*코스트", "*제한", ""])}<fieldset class="repeating_skill">{skill()}</fieldset></div>',
        'ITEM': band('아이템', btn('additem', '아이템 더하기', 'ps')) + f'<div class="tb">{head("it", ["이름", "종별", "타이밍", "*개수", "*제한", "효과", ""])}<fieldset class="repeating_item">{item()}</fieldset></div>',
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    css = fill((SRC / 'monotone.src.css').read_text(encoding='utf-8'), {'BARS': bars(), 'SHAPES': shapes()}, '/*@{}*/')
    return html, css


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.mtm')
    OUT.mkdir(exist_ok=True)
    (OUT / 'monotone.html').write_text(html, encoding='utf-8')
    (OUT / 'monotone.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'monotone.html', len(html), OUT / 'monotone.css', len(css))
