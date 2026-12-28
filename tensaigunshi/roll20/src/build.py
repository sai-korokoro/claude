"""천재군사가 되자 Roll20 시트 빌드.

src/tensaigunshi.src.html 의 <!--@...--> 자리를 칸 · 줄 · 채팅 카드 · 워커로 채워 sheet/tensaigunshi.html 을, src/tensaigunshi.src.css 로 sheet/tensaigunshi.css 를 만든다.
기능 · 변조 · 라운드 진행의 목록은 여기에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

    python3 build.py
"""
import json
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

SKILLS = {'tech': ('기술', ['무예', '마술', '기승', '기계', '은밀']), 'human': ('인간', ['천리안', '체력', '통솔', '생활', '문화']),
          'strat': ('전략', ['보급', '지형', '날씨', '돌파', '방위']), 'wit': ('지략', ['말재간', '약학', '역사', '상업', '악행'])}
STATUS = ['가중', '독', '폭주', '격앙', '폭염', '추위']
TIMING = ['보조', '공격', '상시']
PHASES = ['라운드 개시', 'PC 행동', '준영걸·종군 행동', '적군 행동', '진군 판정', '라운드 종료']
TYPES = [('gunshi', '천재군사 시트'), ('hero', '전략급 영걸 시트'), ('nation', '소속 국가 시트'), ('battle', '결전 시트')]
SIDES = [('ally', '아군'), ('enemy', '적군')]
AREAS = [('1', '에리어 1'), ('2', '에리어 2'), ('3', '에리어 3'), ('4', '에리어 4'), ('hq', '사령부'), ('out', '격파')]
POINTS = [('spopen', '+6', '게임 개시'), ('spspecial', '+1', '스페셜'), ('spdamage', '-2', '대미지'), ('spforce', '-3', '강제 성공'), ('spsave', '-1D6', '격파 무효')]
CARD_DICE = 20      # 채팅 카드에 그리는 6면체 수 = 한 번에 굴리는 최대. 일기당천의 스페셜 +1D6 은 그 다음 자리


# ── 칸
def q(s):
    return f' class="{s}"' if s else ''


def inp(name, title, cls='', kind='text'):
    return f'<input type="{kind}"{q(cls)} name="attr_{name}" title="{title}">'


def num(name, title, cls=''):
    return inp(name, title, cls, 'number')


def area(name, title, cls=''):
    return f'<textarea{q(cls)} name="attr_{name}" title="{title}"></textarea>'


def mirror(name, cls, value=''):
    """값을 형제 선택자로 따라가려고 두는 숨은 칸"""
    return f'<input type="hidden" class="{cls}" name="attr_{name}" value="{value}">'


def tick(name, title, body=''):
    return f'<label class="ck kk" title="{title}"><input type="checkbox" name="attr_{name}" value="1"><i></i>{body}</label>'


def btn(act, title, body, cls=''):
    return f'<button type="action"{q(cls)} name="act_{act}" title="{title}">{body}</button>'


def icon(act, title, shape):
    """아이콘 단추: d6 · d10 주사위 = 굴림, bb 말풍선 = 채팅으로"""
    return btn(act, title, f'<i class="{shape}"></i>', 'ic')


def dice(shape, text):
    return f'<i class="{shape}"></i><span>{text}</span>'


def radios(name, options, title, first=''):
    """하나만 고르는 단추 묶음. 빈 라디오를 checked 로 두어 새 캐릭터에 값이 미리 들어가지 않게 한다. first = 처음부터 골라 둘 값"""
    blank = '' if first else f'<input type="radio" class="zz" name="attr_{name}" value="" checked>'
    return blank + ''.join(f'<label class="op kk" title="{title}: {t}"><input type="radio" name="attr_{name}" value="{v}"{" checked" if v == first else ""}><span>{t}</span></label>' for v, t in options)


def select(name, title, options):
    return f'<div class="se"><select name="attr_{name}" title="{title}"><option value="" selected></option>' + ''.join(f'<option value="{v}">{t}</option>' for v, t in options) + '</select></div>'


# ── 부품
def tag(t):
    return f'<span class="tgg">{t}</span>'


def lab(t):
    return f'<span class="lb">{t}</span>'


def box(body, cls=''):
    return f'<div class="bx{" " + cls if cls else ""}">{body}</div>'


def upright(t, cls=''):
    """세로 제목: 글자마다 한 줄, 빈칸은 틈"""
    return f'<div class="vt{" " + cls if cls else ""}">' + ''.join('<i class="gap"></i>' if c == ' ' else f'<i>{c}</i>' for c in t) + '</div>'


def value(name, title, note):
    """큰 숫자 칸. 이름표가 오른쪽 아래에 물린다"""
    return f'<div class="bx vb">{num(name, title)}<b>{note}</b></div>'


def repeat(section, title, row, head=''):
    """반복 줄 묶음: fieldset · 아래에 줄 더하기와 마지막 줄 빼기"""
    return (f'{head}<div class="rows"><fieldset class="repeating_{section}">{row}</fieldset></div>'
            f'<div class="mo">{btn("add" + section, title + " 더하기", title + " 더하기")}{btn("cut" + section, title + "의 마지막 줄 빼기", "마지막 줄 빼기")}</div>')


# ── 인물 (천재군사 · 전략급 영걸이 같은 칸을 쓴다)
def types():
    return radios('sheet_type', TYPES, '시트 종류', 'gunshi')


def who():
    return (f'<div class="pn who"><div class="por"><i></i><img name="attr_character_avatar" alt=""></div><div class="st"><div class="w1">{lab("이름")}{box(inp("character_name", "이름"))}'
            f'<span class="lb hero-only">영걸 클래스</span><div class="bx hero-only">{inp("hero_class", "영걸 클래스")}</div>'
            f'<span class="lb gunshi-only">군사 레벨</span><span class="lb hero-only">영걸 레벨</span>{box(num("level", "레벨"))}</div>'
            f'<div class="w2">{lab("경력")}{box(area("career", "경력"))}<span class="lb"><span>특징적인<br>장비</span></span>{box(area("gear", "특징적인 장비"))}</div></div></div>')


def points():
    steps = ''.join(btn(a, f'전략 포인트 {n} ({t})', f'<b>{n}</b><span>{t}</span>') for a, n, t in POINTS)
    cost = f'<div class="cs">{btn("spcost", "적은 코스트만큼 빼기", "")}<b>-{num("next_cost", "뺄 코스트")}</b><span>코스트</span></div>'
    return f'<div class="pn sp gunshi-only"><div class="ht"><span>전략<br>포인트</span></div>{value("strategy", "전략 포인트", "현재")}<div class="pb">{steps}{cost}</div>{value("base_hp", "거점 HP", "거점 HP")}</div>'


def ability():
    hp = f'<div class="bx hp2"><div class="vb">{num("hp", "현재 HP")}<b>HP</b></div><div class="vb">{num("hp_start", "세션 개시 때의 HP")}<b>개시</b></div></div>'
    status = ''.join(tick(f'status{i}', f'변조 {s}', f'<span>{i} {s}</span>') for i, s in enumerate(STATUS, 1))
    return (f'<div class="rw hero-only"><div class="pn ab">{upright("능력치", "mid")}{value("attack", "공격력", "공격력")}{value("defense", "방어력", "방어력")}{hp}<div class="kp">격파{tick("defeated", "격파")}</div></div>'
            f'<div class="pn v bw">{upright("변조", "mid")}<div class="bx bd">{status}{icon("status", "변조를 1D6으로 정하기", "d6")}</div></div></div>')


def skills():
    cell = lambda key, i, n: f'<div class="s">{mirror(f"skill_{key}{i}", "hv", "0")}{tick(f"skill_{key}{i}", n + " 습득")}{btn(f"{key}{i}", n + " 판정", n)}</div>'
    rows = ''.join(f'<div class="bx fd"><b><i>{t[0]}</i>{t[1]}</b>{"".join(cell(key, i, n) for i, n in enumerate(names, 1))}</div>' for key, (t, names) in SKILLS.items())
    return (f'<div class="pn sk">{upright("기능")}<div class="fs">{rows}</div><div class="an">{btn("rollsix", "6면체 두 개로 판정", dice("d6", "판정"))}{btn("rollten", "유리: 10면체 두 개로 판정", dice("d10", "유리"))}</div></div>')


def bonds():
    one = lambda i: f'<div class="bx"><div class="ln">{tag("이름")}{inp(f"bond{i}_name", "인간관계 이름", "nm")}</div><div class="ln">{tag("관계")}{inp(f"bond{i}_bond", "관계")}{tick(f"bond{i}_check", "관계 체크")}</div></div>'
    return f'<div class="pn v">{upright("인간관계")}<div class="g2">{"".join(one(i) for i in range(1, 5))}</div></div>'


def aid_line(name):
    """준영걸 · 인재의 첫 줄: 원호에 쓴 표시, 이름, 소지 기능, 원호 판정"""
    return f'{tick("used", "원호에 씀")}{inp("name", name + " 이름", "nm")}<div class="rs">{tag("소지 기능")}{inp("skill", "소지 기능")}{icon("aid", "원호를 받아 유리로 판정", "d10")}</div>'


def allies():
    row = (f'<div class="bx"><div class="ln">{aid_line("준영걸")}</div><div class="ln">{tag("스킬")}{inp("ability", "영걸 스킬")}<div class="rs">{tag("공격력")}{num("attack", "공격력")}{tag("방어력")}{num("defense", "방어력")}{tag("HP")}{num("hp", "HP")}'
           f'{icon("hit", "공격력만큼 대미지 굴리기", "d6")}</div></div></div>')
    return f'<div class="pn v gr gunshi-only">{upright("준영걸")}<div class="st al">{repeat("ally", "준영걸", row)}</div></div>'


def talents():
    return f'<div class="pn v hero-only">{upright("인재")}<div class="st">{repeat("talent", "인재", box(aid_line("인재"), "ln"))}</div></div>'


def trust():
    return (f'<div class="pn v gr hero-only">{upright("신뢰")}<div class="tr">{box(area("trust", "군사를 믿는 이유"))}<div class="tb">{box(tick("trust_open", "신뢰를 공개함", "<span>공개</span>"))}'
            f'{btn("boost", "신뢰 부스트: 방어력 +1D10", dice("d10", "방어 +1D10"))}</div></div></div>')


def arts():
    """스킬: 첫 줄은 시트에 인쇄된 스킬, 아래는 반복 줄"""
    times = lambda on: '<div class="tm">' + ''.join(f'<span{q("on" if t == on else "")}>{t}</span>' for t in TIMING) + '</div>'
    fixed = lambda name, on, roll, line, cls: f'<div class="bx sl {cls}"><div class="r1">{tag("이름")}<span class="nm">{name}</span>{times(on)}{tag("코스트")}<span class="co">0</span>{roll}</div><div class="fx">{line}</div></div>'
    turn = fixed('역전계략', '보조', icon('reverse', '역전계략 굴리기', 'd6'), f'<b>전략 포인트 +</b><span>공개된 이레귤러</span>{num("irregulars", "공개된 이레귤러 수")}<b>D6</b>{tick("reverse_used", "세션 1회 씀", "<span>세션 1회</span>")}', 'gunshi-only')
    solo = fixed('일기당천', '공격', icon('solo', '일기당천 굴리기', 'd6'), f'<b>판정</b>{select("solo_skill", "판정에 쓸 기능", [(n, n) for _, names in SKILLS.values() for n in names])}<b>대미지</b><span>공격력 D6, 스페셜이면 +1D6</span>', 'hero-only')
    row = (f'<div class="bx sl"><div class="r1">{tag("이름")}{inp("name", "스킬 이름", "nm")}<div class="tm">{radios("timing", [(t, t) for t in TIMING], "타이밍")}</div>{tag("코스트")}{num("cost", "코스트", "co")}{icon("say", "스킬을 채팅으로", "bb")}</div>'
           f'<div class="r2"><b>효과</b>{area("effect", "효과")}</div></div>')
    return f'<div class="pn v gr">{upright("군사 스킬", "gunshi-only")}{upright("영걸 스킬", "hero-only")}<div class="st">{repeat("skill", "스킬", row, turn + solo)}</div></div>'


# ── 소속 국가 · 결전
def nation():
    return (f'<div class="pn na">{lab("국가 이름")}{box(inp("character_name", "국가 이름"))}{lab("국가의 위치")}{box(inp("place", "국가의 위치"))}</div>'
            f'<div class="pn v">{upright("국가의 특징")}<div class="g2">{"".join(box(area(f"feature{i}", f"국가의 특징 {i}")) for i in range(1, 5))}</div></div>'
            f'<div class="pn v">{upright("세션 메모")}{box(area("memo", "세션 메모"), "memo")}</div>')


def battle():
    kinds = f'<div class="sg">{radios("war", [("defense", "방위전"), ("invasion", "침공전")], "전투 종류")}</div>'
    head = f'<div class="pn kt">{kinds}{box(inp("character_name", "전투 이름"))}{lab("라운드")}{box(num("round", "라운드"))}{lab("거점 HP")}{box(num("base_hp", "거점 HP"))}</div>'
    flow = f'<div class="fl">{radios("phase", [(str(i), t) for i, t in enumerate(PHASES, 1)], "라운드 진행")}</div>'
    side = lambda k, t, i: f'{mirror(f"area{i}_{k}", "cnt", "0")}<div class="nms"><b>{t} <span name="attr_area{i}_{k}"></span></b><span name="attr_area{i}_{k}_names"></span></div>'
    units = lambda i: box(side('ally', '아군', i) + side('enemy', '적군', i), 'sd')
    one = lambda i: f'<div class="pn"><div class="ah">에리어 {i}</div>{box(inp(f"area{i}_name", f"에리어 {i} 이름"), "an1")}{units(i)}{mirror(f"area{i}_state", "win")}<div class="jd"><span name="attr_area{i}_result"></span></div></div>'
    hq = f'<div class="pn hq"><div class="ah">사령부</div>{units("hq")}{btn("march", "진군 판정을 채팅으로", "진군 판정")}{btn("next", "라운드 +1, 행동 끝 지우기", "다음 라운드")}</div>'
    row = (f'{mirror("side", "esd")}<div class="un"><div>{tick("done", "행동 끝")}</div>{select("side", "편", SIDES)}{inp("name", "이름")}{select("area", "에리어", AREAS)}{num("attack", "공격력")}{num("defense", "방어력")}{num("hp", "HP")}'
           f'{icon("hit", "공격력만큼 대미지 굴리기", "d6")}</div>')
    heads = '<div class="un hd">' + ''.join(f'<span>{t}</span>' for t in ['행동 끝', '편', '이름', '에리어', '공격력', '방어력', 'HP', '공격']) + '</div>'
    return f'{head}{flow}<div class="ar">{"".join(one(i) for i in range(1, 5))}{hq}</div><div class="pn v">{upright("부대 배치")}<div class="st un1">{repeat("unit", "부대", row, heads)}</div></div>'


# ── 채팅 카드 조각
def when(cond, body):
    return f'{{{{#{cond}}}}}{body}{{{{/{cond}}}}}'


def fill(text, parts, form='<!--@{}-->'):
    for key, val in parts.items():
        mark = form.format(key)
        assert text.count(mark) >= 1, (mark, text.count(mark))
        text = text.replace(mark, val)
    return text


def template():
    is_ = lambda slot, n, body: when(f'rollTotal() computed::{slot} {n}', body)
    # 판정 주사위 둘: 1 보통 · 2 3 이하 · 3 스페셜 · 4 펌블
    two = ''.join(is_(f's{i}', n, f'<span class="sheet-die{c}">{{{{computed::j{i}}}}}</span>') for i in (1, 2) for n, c in ((1, ''), (2, ' sheet-no'), (3, ' sheet-sp'), (4, ' sheet-fm')))
    many = ''.join(is_(f'f{i}', 1, f'<span class="sheet-die">{{{{computed::d{i}}}}}</span>') for i in range(1, CARD_DICE + 2))
    one = is_('f1', 1, '<span class="sheet-die">{{computed::d1}}</span>')
    note = when('note', '<span class="sheet-nt">{{note}}</span>')
    kv = ''.join(when(k, f'<span class="sheet-kv">{t}<b>{{{{{k}}}}}</b></span>') for k, t in (('timing', '타이밍'), ('cost', '코스트'), ('skill', '기능'), ('attack', '공격력'), ('irregulars', '공개된 이레귤러')))
    total = lambda key, cls: when(key, f'<div class="sheet-rs{cls}"><em>{{{{{key}}}}}</em>{when("expr", "<span>{{expr}}" + is_("ex", 1, " + 1D6") + "</span>")}<strong>{{{{computed::sum}}}}</strong></div>')
    march = ''.join(f'<span>에리어 {i}</span><span>{{{{c{i}}}}}</span>' + when(f'l{i}', f'<b class="sheet-ac">{{{{l{i}}}}}</b>') + when(f'r{i}', f'<b>{{{{r{i}}}}}</b>') for i in range(1, 5))
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {
        'KV': kv, 'JUDGE': when('six', f'<div class="sheet-dr">{two}{note}</div>') + when('ten', f'<div class="sheet-dr sheet-rd">{two}{note}</div>') + is_('ok', 1, '<div class="sheet-rs sheet-ac"><em>성공</em></div>') + is_('ok', 2, '<div class="sheet-rs"><em>실패</em></div>'),
        'POOL': when('pool', f'<div class="sheet-dr">{many}</div>') + when('poolten', f'<div class="sheet-dr sheet-rd">{one}</div>') + total('total', '') + total('gain', ' sheet-ac') + when('named', '<div class="sheet-rs"><em>{{computed::nm}}</em></div>'),
        'FLOW': when('up', '<div class="sheet-fl"><span>{{computed::fr}} → {{computed::to}}</span><b class="sheet-ac">{{computed::df}}</b></div>') + when('down', '<div class="sheet-fl"><span>{{computed::fr}} → {{computed::to}}</span><b>{{computed::df}}</b></div>'),
        'MARCH': when('march', f'<div class="sheet-mt">{march}</div>'),
        'LINES': is_('sp', 1, '<div class="sheet-xl sheet-ac"><b>스페셜</b><span>전략 포인트 +1</span></div>') + is_('fm', 1, '<div class="sheet-xl"><b>펌블</b><span>이레귤러 1장 뽑기</span></div>')
        + when('hploss', '<div class="sheet-xl sheet-ac"><b>거점 HP</b><span>{{hploss}}</span></div>') + when('hpsame', '<div class="sheet-xl"><b>거점 HP</b><span>{{hpsame}}</span></div>')})


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {'SKILLS': js({k: v[1] for k, v in SKILLS.items()}), 'STATUS': js(STATUS), 'CARD': str(CARD_DICE)}, '/*@{}*/')
    html = fill((SRC / 'tensaigunshi.src.html').read_text(encoding='utf-8'), {
        'TYPES': types(), 'WHO': who(), 'POINTS': points(), 'ABILITY': ability(), 'SKILLS': skills(), 'BONDS': bonds(), 'ALLIES': allies(), 'TALENTS': talents(), 'TRUST': trust(), 'ARTS': arts(),
        'NATION': nation(), 'BATTLE': battle(), 'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    return html, (SRC / 'tensaigunshi.src.css').read_text(encoding='utf-8')


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.tg')
    OUT.mkdir(exist_ok=True)
    (OUT / 'tensaigunshi.html').write_text(html, encoding='utf-8')
    (OUT / 'tensaigunshi.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'tensaigunshi.html', len(html), OUT / 'tensaigunshi.css', len(css))
