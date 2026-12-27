"""엔젤기어 Roll20 시트 빌드.

src/angelgear.src.html 의 <!--@...--> 자리를 칸 · 줄 · 채팅 카드 · 워커로 채워 sheet/angelgear.html 을,
src/angelgear.src.css 의 /*@...*/ 자리를 레벨 동그라미 · 아가페 눈금의 규칙으로 채워 sheet/angelgear.css 를 만든다.
능력치 · 기능 · 비클 칸 · 아가페 눈금 · 감정표는 여기에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

    python3 build.py
"""
import json
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

CARD_DICE = 20      # 채팅 카드에 낱개로 그리는 주사위 수. 넘으면 눈마다 몇 개인지로 묶는다
MAX_DICE = 100      # 한 번에 굴리는 최대
RIDE = {'body': '육체', 'sense': '감각', 'reason': '이지', 'spirit': '성령'}      # 비클에 타면 값이 바뀌는 능력치
ABILITIES = {**RIDE, 'rank': '계급'}
SKILLS = {
    'athletics': ('운동', 'body'), 'evade': ('회피', 'body'), 'grapple': ('격투', 'body'), 'melee': ('백병', 'body'), 'shoot': ('사격', 'sense'), 'mechanic': ('정비', 'sense'), 'detect': ('탐지', 'sense'), 'artillery': ('포술', 'sense'),
    'data': ('정보 처리', 'reason'), 'guide': ('유도', 'reason'), 'informant': ('소식통', 'reason'), 'procure': ('조달', 'reason'), 'will': ('의지력', 'spirit'), 'ether': ('에테르', 'spirit'), 'art': ('기예', 'spirit'), 'talk': ('화술', 'spirit'),
    'tactics': ('군략', 'rank'), 'petition': ('진정', 'rank'),
}
FREE = {'free1': '추가 기능 1', 'free2': '추가 기능 2'}      # 계급의 빈 기능: 이름을 적어 쓴다
VEHICLE = {**RIDE, 'armor': '장갑', 'upkeep': '정비성', 'hdp': 'HDP', 'carry': '휴행', 'move': '전투이동', 'dash': '전력이동'}
# 아가페가 이 값에 닿을 때마다 다자인 보너스 +1 (레코드 시트의 눈금). 마지막 위는 천사화
SCALE = [551, 558, 565, 572, 579, 586, 592, 598, 603, 608, 612, 616, 620, 624, 628, 632, 636, 639, 642, 645, 648, 651, 654, 657, 660, 663, 665]
ANGEL, DASEIN_MAX = 666, [551, 561, 575]
EMOTIONS = '호기심 동경 존경 동료의식 모성애 감탄 순애 우정 동정 부성애 행복감 신뢰 경쟁심 친근감 진심 호의 유망함 숭배 질색 시샘 모멸 악연 공포 열등감 편애 쓸쓸함 연민 투쟁심 싫증 거짓말쟁이 응석 짜증 흑심 증오 의혹 지배'.split()
LOOKS = {'hair': '머리색', 'eyes': '눈색', 'skin': '피부색', 'height': '키', 'weight': '몸무게', 'feature': '외견적 특징'}
LEVEL, AUGMENTS, GEARS = 5, 3, 5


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


def bubble(act='say'):
    return f'<div>{btn(act, "채팅으로", "bb")}</div>'


def levels(name, act, title):
    """레벨 1~5 동그라미. 숨은 .pv 는 레벨의 거울"""
    return f'<div class="rd"><input type="hidden" class="pv" name="attr_{name}" value="">' + ''.join(f'<button type="action" name="act_{act}{i}" title="{title} {i}"></button>' for i in range(1, LEVEL + 1)) + '</div>'


def mirrored(name, button, cls=''):
    """값을 적은 줄에만 보이는 단추. 숨은 .pw 는 그 값의 거울"""
    return f'<div{q(cls)}><input type="hidden" class="pw" name="attr_{name}" value="">{button}</div>'


# ── 캐릭터 화면
def who():
    return label('이름') + inp('character_name', '이름', 'big') + label('클래스') + inp('class1', '클래스 1') + inp('class2', '클래스 2') + label('내비게이터') + inp('navigator', '내비게이터')


def combat():
    cell = lambda t, body: f'<div><div class="hh">{t}</div>{body}</div>'
    n = lambda k, t: cell(t, num(k, t, 'v'))
    o = lambda k, t, c='': cell(t, out(k, 'v' + c))
    return (n('hp', 'HP') + o('hp_max', 'HP 최대') + n('armor', '장갑') + o('sum_armor', '장갑 최대') + cell('사망 게이지', f'<div>{tick("dead", "사망 게이지")}</div>') + o('action', '행동치') + o('move', '전투이동', ' m') + o('dash', '전력이동', ' m')
            + n('logos', '로고스') + n('agape', '아가페') + n('agape_peak', '최고 아가페') + o('dasein_bonus', '다자인 보너스', ' bo') + o('dasein_max', '다자인 최대'))


def scale():
    steps = len(SCALE) + 1
    return f'<div class="g">{"<i></i>" * (steps + 1)}</div><div class="n">' + ''.join(f'<span>{(f"+{i}" if i else "0") if i % 5 == 0 else ""}</span>' for i in range(steps)) + '<span>천사화</span></div>'


def ability(key, title):
    ride = key in RIDE
    skills = ''.join(f'<div>{roll("r" + k, t)}{levels("skill_" + k, "lv" + k, t + " 레벨")}</div>' for k, (t, by) in SKILLS.items() if by == key)
    if not ride:
        skills += ''.join(f'<div><div class="nw">{mirrored(k + "_name", btn("r" + k, t + " 판정", "d6"))}{inp(k + "_name", t + " 이름")}</div>{levels("skill_" + k, "lv" + k, t + " 레벨")}</div>' for k, t in FREE.items())
    return (f'<div class="box">{band(title)}<div class="t tw{"" if ride else " one"}">{head(["기본", "탑승"] if ride else ["기본"])}{num(key, title, "v")}{out("sum_" + key, "v") if ride else ""}</div><div class="sk4">{skills}</div></div>')


def repeat(section, title, heads, row, foot=''):
    """반복 줄 묶음: 띠(+ 단추) · 머리 · fieldset · 아래 줄"""
    return f'<div class="box">{band(title, btn("add" + section, title + " 더하기", "ps"))}{heads}<div class="rows"><fieldset class="repeating_{section}">{row}</fieldset></div>{foot}</div>'


def line(cls, names):
    return f'<div class="r {cls} hr">{head(names)}</div>'


def dasein():
    return repeat('dasein', '다자인', line('da', ['<캐릭터', '', '<감정', '', '레벨', '승화']),
                  f'<div class="r da">{inp("name", "다자인 상대")}<div class="ui">의</div>{inp("emotion", "감정")}<div>{btn("emotion", "감정표", "d6")}</div>{levels("level", "lv", "레벨")}<div>{tick("sublimated", "승화")}</div></div>')


def augments():
    return line('og', ['<이름', '<타이밍', '<효과', '참조', '']) + ''.join(
        f'<div class="r og{" ln" if i > 1 else ""}">{area(f"augment{i}_name", "오그먼트", "nn")}{inp(f"augment{i}_timing", "타이밍")}{area(f"augment{i}_effect", "효과")}{inp(f"augment{i}_ref", "참조", "c")}{bubble(f"sayaugment{i}")}</div>' for i in range(1, AUGMENTS + 1))


def skill_select():
    return select('skill', '사용 기능', [t for t, _ in SKILLS.values()] + list(FREE.values()))


def weapons():
    return repeat('weapon', '무장', line('am', ['', '<이름 / 효과', '종별', '사용 기능', '장비 부위', '명중', '합계', '공격력', '대(對)천사', '사거리', '참조']),
                  f'<div class="x1"><div class="r am">{mirrored("skill", btn("atk", "명중 판정", "d6"))}{inp("name", "무장", "nn")}{inp("kind", "종별", "c")}{skill_select()}{inp("slot", "장비 부위", "c")}{num("hit", "명중 수정")}{out("hit_total", "v")}{inp("power", "공격력", "c")}{inp("versus", "대(對)천사", "c")}{inp("range", "사거리", "c")}{inp("ref", "참조", "c")}</div>'
                  f'<div class="r fx">{bubble()}{area("effect", "효과")}</div></div>')


# ── 특기 · 비클 화면
def talents():
    return repeat('talent', '특기', line('tk', ['', '<이름 / 효과', '타이밍', '기능', '수정치', '난이도', '대상', '사거리', '아가페', '참조']),
                  f'<div class="x1"><div class="r tk">{mirrored("skill", btn("roll", "특기 판정", "d6"))}{inp("name", "특기", "nn")}{inp("timing", "타이밍", "c")}{skill_select()}{num("mod", "수정치")}{inp("difficulty", "난이도", "c")}{inp("target", "대상", "c")}{inp("range", "사거리", "c")}{inp("agape", "아가페", "c")}{inp("ref", "참조", "c")}</div>'
                  f'<div class="r fx">{bubble()}{area("effect", "효과")}</div></div>')


def vehicles():
    no, end, side = '<div class="no"></div>', '<div class="en"></div>', lambda t: f'<div class="sb sm">{t}</div>'
    foot = (f'<div class="r vh">{side("비클 소계")}{"".join(out("sub_" + k, "o") for k in VEHICLE)}{end}</div>'
            f'<div class="r vh">{side("기본값")}{"".join(out(k, "o") for k in RIDE)}{num("base_armor", "기본 장갑")}{no * 5}{end}</div>'
            f'<div class="r vh">{side("내비게이터 수정")}{"".join(num("navi_" + k, "내비게이터 " + t) for k, t in RIDE.items())}{no * 6}{end}</div>'
            f'<div class="r vh">{side("기타")}{"".join(num("etc_" + k, "기타 " + t) for k, t in VEHICLE.items())}{end}</div>'
            f'<div class="r vh al">{label("합계")}{"".join(out("sum_" + k, "v") for k in VEHICLE)}<div class="en"><div class="sb">행동치 (탑승)</div>{out("action_ride", "v")}</div></div>')
    return repeat('vehicle', '비클', line('vh', ['<이름', '종별', *VEHICLE.values(), '<효과', '참조']),
                  f'<div class="r vh">{inp("name", "비클", "nn")}{inp("kind", "종별", "c")}{"".join(num(k, t) for k, t in VEHICLE.items())}{area("effect", "효과")}{inp("ref", "참조", "c")}</div>', foot)


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def template():
    mark = {1: ' sheet-k', 2: ' sheet-x', 3: ''}     # 1 성공한 눈 · 2 아닌 눈 · 3 그냥 눈
    die = lambda flag, face, tail='': ''.join(when(f'rollTotal() computed::{flag} {n}', f'<span class="sheet-die{c}">{face}</span>{tail}') for n, c in mark.items())
    single = ''.join(die(f's{i}', f'{{{{computed::d{i}}}}}') for i in range(1, CARD_DICE + 1))
    group = ''.join(die(f'g{i}', i, f'<span class="sheet-ct">×{{{{computed::c{i}}}}}</span>') for i in range(1, 7))
    kv = [('pool', '판정치'), ('level', '레벨'), ('ride', '탑승'), ('timing', '타이밍'), ('kind', '종별'), ('skill', '기능'), ('mod', '수정치'), ('difficulty', '난이도'), ('slot', '부위'), ('hit', '명중'), ('power', '공격력'), ('versus', '대(對)천사'), ('target', '대상'), ('range', '사거리'), ('agape', '아가페')]
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {'DICE': single + group, 'KV': ''.join(when(k, f'<span class="sheet-kv">{t}<b>{{{{{k}}}}}</b></span>') for k, t in kv)})


def fill(text, parts, form='<!--@{}-->'):
    for key, val in parts.items():
        mark = form.format(key)
        assert text.count(mark) >= 1, (mark, text.count(mark))
        text = text.replace(mark, val)
    return text


def scale_rules():
    """아가페 눈금: 채운 칸까지. 마지막 천사화 칸만 붉게"""
    last = len(SCALE) + 1
    rule = ',\n'.join(f'.ang .bv[value="{i}"] ~ .sc .g i:nth-child(-n+{i + 1})' for i in range(last + 1))
    return f'{rule}{{background:var(--ac)}}\n.ang .bv[value="{last}"] ~ .sc .g i:last-child{{background:var(--red)}}'


def level_rules():
    return '.ang .rd button[type=action]:first-of-type,\n' + ',\n'.join(f'.ang .pv[value="{i}"] ~ button[type=action]:nth-of-type(-n+{i})' for i in range(2, LEVEL + 1)) + '{background:var(--ink)}'


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {
        'ABILITY': js(ABILITIES), 'RIDE': js(list(RIDE)), 'SKILL': js(SKILLS), 'FREE': js(FREE), 'VEHICLE': js(list(VEHICLE)), 'SCALE': js(SCALE), 'ANGEL': str(ANGEL), 'DASEIN': js(DASEIN_MAX), 'EMOTION': js(EMOTIONS),
        'CARD': str(CARD_DICE), 'MAX': str(MAX_DICE), 'LEVEL': str(LEVEL), 'AUGMENTS': str(AUGMENTS)}, '/*@{}*/')
    html = fill((SRC / 'angelgear.src.html').read_text(encoding='utf-8'), {
        'WHO': who(), 'COMBAT': combat(), 'SCALE': scale(), 'ABILITIES': ''.join(ability(k, t) for k, t in ABILITIES.items()),
        'NEXT': label('다음 판정') + ''.join(f'<div class="md"><div class="sb">{t}</div>{num(k, t, "v")}</div>' for k, t in (('mod_pool', '판정치 수정'), ('mod_success', '성공 수 수정'), ('mod_diff', '난이도'))) + f'<div>{tick("riding", "탑승 중", True)}</div>',
        'DASEIN': dasein(), 'AUGMENTS': augments(), 'PATHS': f'<div class="sb">출신</div>{inp("path_origin", "출신")}<div class="sb">처지</div>{inp("path_situation", "처지")}', 'WEAPONS': weapons(),
        'PLAYER': field('player_name', '플레이어') + field('age', '나이') + field('sex', '성별') + field('', '초기 아가페', num('agape_start', '초기 아가페')) + field('', '소비 경험점', num('exp_used', '소비 경험점')),
        'LOOKS': label('외견') + ''.join(f'<div><div class="hh">{t}</div>{inp(k, t)}</div>' for k, t in LOOKS.items()),
        'TALENTS': talents(), 'VEHICLES': vehicles(), 'POINTS': f'<span>상비화 포인트</span>{num("gear_points", "상비화 포인트", "cp")}',
        'GEAR': ''.join(f'<div class="r ge{" ln" if i > 1 else ""}">{inp(f"gear{i}", f"기타 장비 {i}")}</div>' for i in range(1, GEARS + 1)),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    return html, fill((SRC / 'angelgear.src.css').read_text(encoding='utf-8'), {'SCALE': scale_rules(), 'LEVELS': level_rules()}, '/*@{}*/')


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.ang')
    OUT.mkdir(exist_ok=True)
    (OUT / 'angelgear.html').write_text(html, encoding='utf-8')
    (OUT / 'angelgear.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'angelgear.html', len(html), OUT / 'angelgear.css', len(css))
