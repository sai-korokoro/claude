"""가든 오더 Roll20 시트 빌드.

src/gardenorder.src.html 의 <!--@...--> 자리를 칸 · 줄 · 채팅 카드 · 워커로 채워 sheet/gardenorder.html 을,
src/gardenorder.src.css 의 /*@...*/ 자리를 누르는 네모의 규칙으로 채워 sheet/gardenorder.css 를 만든다.
능력치 · 기능 · 속성 · 부상표 등 목록은 여기와 wounds.json 에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

    python3 build.py
"""
import json
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

CARD_DICE = 12      # 채팅 카드에 그리는 주사위 수 = 대미지로 한 번에 굴리는 최대
ABILITIES = {'body': '신체', 'sense': '감각', 'intellect': '지력', 'will': '의지', 'charm': '매력'}
# 기능: 열쇠 → (이름, 기본 성공률). 글자는 능력치 × 3
SKILLS = {
    'trait': ('특성 능력', 30), 'unarmed': ('비무장 공격', 50), 'melee': ('근접 무기', 30), 'gun': ('총기', 30), 'missile': ('원거리 무기', 30), 'dodge': ('회피', 30), 'menace': ('위압', 'will'),
    'drive': ('운전', 40), 'athletics': ('운동', 'body'), 'firstaid': ('응급 처치', 40), 'stealth': ('은밀', 30), 'lock': ('열쇠공', 10), 'observe': ('관찰', 'sense'), 'repair': ('기계 수리', 20),
    'negotiate': ('교섭', 'charm'), 'computer': ('컴퓨터', 50), 'search': ('수색', 30), 'investigate': ('조사', 'intellect'), 'chase': ('추적/도주', 30), 'resist': ('저항력', 40), 'operate': ('특수 기계 조작', 10),
}
TYPES = {'cut': '절단', 'shot': '총탄', 'shock': '충격', 'burn': '작열', 'cold': '냉각', 'volt': '전격'}
# 부상 게이지: 열쇠 → (이름, 레코드 시트의 네모 수, 최대를 구하는 능력치, 나누는 수). 사망은 1
GAUGES = {'fatigue': ('피로', 20, 'will', 2), 'light': ('경상', 20, 'body', 2), 'heavy': ('중상', 10, 'body', 3), 'fatal': ('치명상', 10, 'body', 4), 'death': ('사망', 1, '', 1)}
STATES = {'daze': '방심', 'stun': '스턴', 'palsy': '마비', 'weak': '쇠약'}
BOOSTS = ['대미지 증가', '주사위 교환', '대미지 무효', '함께 퇴장', '오버 부스트 무효']
LOOKS = {'color': '스펙 컬러', 'color_place': '위치', 'age': '나이', 'sex': '성별', 'height': '키', 'hair': '머리색', 'eyes': '눈색', 'skin': '피부색'}
PATHS = {'career': '경력', 'origin': '출신', 'experience': '경험', 'circumstance': '경우'}
SHOTS = 12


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


def bubble():
    return f'<div>{btn("say", "채팅으로", "bb")}</div>'


def pips(name, act, count, title, top=''):
    """누른 칸까지 채우는 네모. 숨은 .pv 는 지금 값, .pm 은 최대의 거울"""
    return (f'<div class="pp"><input type="hidden" class="pv" name="attr_{name}" value="">' + (f'<input type="hidden" class="pm" name="attr_{top}" value="">' if top else '')
            + ''.join(f'<button type="action" name="act_{act}{i}" title="{title} {i}"></button>' for i in range(1, count + 1)) + '</div>')


def mirrored(name, button):
    """값을 적은 줄에만 보이는 단추. 숨은 .pw 는 그 값의 거울"""
    return f'<div><input type="hidden" class="pw" name="attr_{name}" value="">{button}</div>'


# ── 캐릭터 화면
def who():
    return label('콜사인') + inp('callsign', '콜사인', 'big') + label('이름') + inp('character_name', '이름') + label('랭크') + num('rank', '랭크') + label('특성 능력') + inp('esp', '특성 능력')


def abilities():
    return head(['', '값', '성공률']) + ''.join(f'<div>{roll("r" + k, t)}</div>{num(k, t, "v")}{out(k + "_rate", "v pc")}' for k, t in ABILITIES.items())


def gauges():
    return head(['', '', '현재', '최대', '수정']) + ''.join(label(t) + pips(k, k, n, t, k + '_max') + num(k, f'{t} 현재', 'v') + out(k + '_max', 'v') + num(k + '_mod', f'{t} 최대 수정') for k, (t, n, _, _) in GAUGES.items())


def skills():
    keys = list(SKILLS)
    row = lambda k: f'<div>{roll("s" + k, SKILLS[k][0])}</div>{out("skill_" + k + "_base", "g")}{num("skill_" + k, SKILLS[k][0] + " 할당")}{out("skill_" + k + "_rate", "v pc")}{out("skill_" + k + "_crit", "g")}'
    return ''.join(f'<div class="t skl">{head(["<기능명", "기본", "할당", "성공률", "C값"])}{"".join(map(row, keys[i:i + 7]))}</div>' for i in (0, 7, 14))


def states():
    note = lambda k, t: f'<div>{tick(k, t, True)}{inp(k + "_note", t)}</div>'
    return (f'<div class="bf a">{label("버프")}{note("guard", "대미지 경감")}{note("haste", "헤이스트")}{label("디버프")}{note("dot", "DOT")}{note("slow", "슬로우")}' + ''.join(f'<div>{tick(k, t, True)}</div>' for k, t in STATES.items())
            + f'</div><div class="bf b">{label("오버 부스트")}' + ''.join(f'<div>{tick(f"boost{i}", t, True)}</div>' for i, t in enumerate(BOOSTS, 1)) + '</div>')


def repeat(section, title, heads, row, foot=''):
    """반복 줄 묶음: 띠(+ 단추) · 머리 · fieldset · 아래 줄"""
    return f'<div class="box sc">{band(title, btn("add" + section, title + " 더하기", "ps"))}{heads}<div class="rows"><fieldset class="repeating_{section}">{row}</fieldset></div>{foot}</div>'


def line(cls, names):
    return f'<div class="r {cls} hr">{head(names)}</div>'


# ── 장비 화면
def defence(prefix=''):
    return ''.join(num(prefix + k, f'{t} 방어력') for k, t in TYPES.items())


def totals():
    return label('방어력 합계') + ''.join(f'<div><div class="hh">{t}</div>{out("total_" + k, "v")}</div>' for k, t in TYPES.items()) + f'<div><div class="hh">행동</div>{out("total_act", "v")}</div>'


def weapons(section, title, first, foot=''):
    heads = line('w1', ['', '<명칭', '종별', '속성', '공격력', '대상', '사거리', '행동', '제압', '<비고']) + line('w2', ['', '<사용 기능', *TYPES.values(), '', '사격 수'])
    row = (f'<div class="we"><div class="r w1"><div>{first}</div>{inp("name", "명칭", "nn")}{inp("kind", "종별", "c")}{select("type", "속성", TYPES.values())}'
           f'<div class="at">{inp("power", "공격력", "c")}{mirrored("power", btn("dmg", "대미지", "d6"))}</div>{inp("target", "대상", "c")}{inp("range", "사거리", "c")}{num("act", "행동")}{num("suppress", "제압")}{inp("note", "비고")}</div>'
           f'<div class="r w2">{bubble()}{select("skill", "사용 기능", [t for t, _ in SKILLS.values()])}{defence()}{mirrored("skill", btn("atk", "공격 판정", "d6"))}'
           f'<div class="sh">{num("shots_max", "사격 수 최대")}{pips("shots", "shot", SHOTS, "사격 수", "shots_max")}</div></div></div>')
    return repeat(section, title, heads, row, foot)


def armor():
    """방어구는 한 벌뿐이라 반복 줄이 아니다"""
    return (line('ar', ['', '<방어구', *TYPES.values(), '행동', '<비고'])
            + f'<div class="r ar"><div>{btn("sayarmor", "채팅으로", "bb")}</div>{inp("armor_name", "방어구", "nn")}{defence("armor_")}{num("armor_act", "방어구 행동")}{inp("armor_note", "방어구 비고")}</div>')


def plating():
    return repeat('plating', '임플란트 장갑', line('ar', ['', '<명칭', *TYPES.values(), '행동', '<비고']), f'<div class="r ar">{bubble()}{inp("name", "명칭", "nn")}{defence()}{num("act", "행동")}{inp("note", "비고")}</div>')


def vehicle():
    return repeat('vehicle', '비클', line('ve', ['<명칭', '종별', 'HP', '공격력', *TYPES.values(), '회피', '이동', '동승', '<비고']),
                  f'<div class="r ve">{inp("name", "명칭", "nn")}{inp("kind", "종별", "c")}{num("hp", "HP")}{inp("power", "공격력", "c")}{defence()}{num("dodge", "회피 수정")}{num("move", "이동치")}{num("seats", "동승자 수")}{inp("note", "비고")}</div>')


def items(section, title):
    return repeat(section, title, line('it', ['<명칭', '개수', '<비고']), f'<div class="r it">{inp("name", "명칭")}{num("count", "개수")}{inp("note", "비고")}</div>')


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def template():
    dice = ''.join(when(f'rollTotal() computed::s{i} 1', f'<span class="sheet-die">{{{{computed::d{i}}}}}</span>') for i in range(1, CARD_DICE + 1))
    kv = [('rate', '성공률'), ('crit', 'C값'), ('mod', '수정'), ('rep', '연속'), ('kind', '종별'), ('type', '속성'), ('power', '공격력'), ('target', '대상'), ('range', '사거리'), ('act', '행동'), ('suppress', '제압'), ('skill', '사용 기능')]
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {'DICE': dice, 'KV': ''.join(when(k, f'<span class="sheet-kv">{t}<b>{{{{{k}}}}}</b></span>') for k, t in kv)})


def fill(text, parts, form='<!--@{}-->'):
    for key, val in parts.items():
        mark = form.format(key)
        assert text.count(mark) >= 1, (mark, text.count(mark))
        text = text.replace(mark, val)
    return text


def pip_rules():
    """네모 채우기(값까지)와 흐리게 하기(최대 다음부터)"""
    top = max(n for _, n, _, _ in GAUGES.values())
    on = ',\n'.join(f'.gor .pv[value="{i}"] ~ button[type=action]:nth-of-type(-n+{i})' for i in range(1, top + 1))
    off = ',\n'.join(f'.gor .pm[value="{i}"] ~ button[type=action]:nth-of-type(n+{i + 1})' for i in range(top))
    return f'{on}{{background:var(--ink)}}\n{off}{{border-color:var(--line)}}'


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    wounds = json.loads((SRC / 'wounds.json').read_text(encoding='utf-8'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {
        'ABILITY': js(ABILITIES), 'SKILL': js(SKILLS), 'TYPE': js(TYPES), 'GAUGE': js({k: g[1:] for k, g in GAUGES.items()}), 'WOUND': js(wounds), 'CARD': str(CARD_DICE), 'SHOTS': str(SHOTS)}, '/*@{}*/')
    html = fill((SRC / 'gardenorder.src.html').read_text(encoding='utf-8'), {
        'WHO': who(), 'ABILITIES': abilities(), 'GAUGES': gauges(), 'SKILLS': skills(), 'STATES': states(),
        'NEXT': head(['성공률 수정', 'C값 수정', '연속 공격']) + num('mod_rate', '성공률 수정', 'v') + num('mod_crit', 'C값 수정', 'v') + num('repeat', '연속 공격 횟수', 'v'), 'ENCODER': tick('soul_encoder', '소울 인코더', True),
        'WOUND': head(['속성', '대미지', '']) + select('wound_type', '속성', TYPES.values()) + num('wound_damage', '받은 대미지', 'v') + f'<div>{btn("wound", "부상표", "d6")}</div>',
        'MOVE': label('행동치') + f'<div class="at">{out("action", "v")}{btn("initiative", "선제치", "d6")}</div><div class="sb">수정</div>' + num('action_mod', '행동치 수정') + label('이동치') + num('move', '이동치', 'v'),
        'TALENT': repeat('talent', '특기', line('sp', ['<특기명', '<효과', '']), f'<div class="r sp">{area("name", "특기명", "nn")}{area("effect", "효과")}{bubble()}</div>'),
        'CONNECTION': repeat('connection', '커넥션', line('cn', ['<대상', '<관계']), f'<div class="r cn">{inp("name", "대상")}{inp("relation", "관계")}</div>'),
        'IMPLANT': repeat('implant', '임플란트', line('im', ['<명칭', '<부위', '그레이드', '<비고']), f'<div class="r im">{inp("name", "명칭")}{inp("part", "부위")}{num("grade", "그레이드", "v")}{inp("note", "비고")}</div>',
                          f'<div class="sum">{label("합계")}<div></div>{out("grade_total", "v")}<div></div></div>'),
        'PLAYER': field('player_name', '플레이어') + field('org', '소속') + field('', '누적 경험점', num('exp_total', '누적 경험점')) + field('', '사용 경험점', num('exp_used', '사용 경험점')), 'REPLACER': tick('body_replacer', '바디 리플레이서', True),
        'LOOKS': ''.join(f'<div><div class="hh">{t}</div>{inp(k, t)}</div>' for k, t in LOOKS.items()), 'PATHS': ''.join(f'<div><div class="hh">{t}</div>{inp("path_" + k, t)}{area("path_" + k + "_note", t + " 비고")}</div>' for k, t in PATHS.items()),
        'TOTALS': totals(), 'WEAPON': weapons('weapon', '장비품', tick('equipped', '장비 중: 방어력과 행동을 합계에 넣기'), armor()), 'IWEAPON': weapons('iweapon', '임플란트 무기', ''), 'PLATING': plating(), 'VEHICLE': vehicle(),
        'ITEMS': items('carry', '휴대품') + items('own', '소지품'), 'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    return html, fill((SRC / 'gardenorder.src.css').read_text(encoding='utf-8'), {'PIPS': pip_rules()}, '/*@{}*/')


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.gor')
    OUT.mkdir(exist_ok=True)
    (OUT / 'gardenorder.html').write_text(html, encoding='utf-8')
    (OUT / 'gardenorder.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'gardenorder.html', len(html), OUT / 'gardenorder.css', len(css))
