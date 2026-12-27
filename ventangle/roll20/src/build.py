"""벤탱글 Roll20 시트 빌드.

src/ventangle.src.html 의 <!--@...--> 자리를 칸 · 줄 · 채팅 카드 · 워커로 채워 sheet/ventangle.html 을, src/ventangle.src.css 로 sheet/ventangle.css 를 만든다.
카르마 판정 · 신상 칸의 목록은 여기에만 있고 worker.js 의 /*@...*/ 자리에도 넣는다.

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
WEAPONS = [1, 2, 3, 4]      # 3 · 4 는 접혀 있다
KARMA = {'info': '정보', 'talk': '교섭', 'sense': '감지', 'stealth': '은밀', 'move': '운동', 'luck': '행운'}
CREDIT = ['info', 'talk', 'sense']      # 판정치 - 7 크레딧을 얻는 판정
POWER_KINDS = ['기프트', '스펠', '리추얼']
PROFILE = [('real_name', '본명'), ('age', '나이'), ('sex', '성별'), ('created', '작성일'), ('origin', '오리진'), ('origin_story', '사정'), ('spirit', '요정 / 신'), ('spirit_nature', '성질'),
           ('adept1', '아뎁트'), ('adept1_story', '경력'), ('adept2', '아뎁트'), ('adept2_story', '경력'), ('power_line1', '파워 계통'), ('power_line2', '계통 2'), ('home', '주거'), ('outfit', '의상'), ('body', '보디 어레인지')]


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


def repeat(section, title, heads, row, foot=''):
    """반복 줄 묶음: 띠(+ 단추) · 머리 · fieldset · 아래 줄"""
    return f'<div class="box">{band(title, btn("add" + section, title + " 더하기", "ps"))}{heads}<div class="rows"><fieldset class="repeating_{section}">{row}</fieldset></div>{foot}</div>'


def line(cls, names):
    return f'<div class="r {cls} hr">{head(names)}</div>'


def cell(title, body, cls=''):
    return f'<div{q(cls)}><div class="hh">{title}</div>{body}</div>'


def value(name, title):
    return cell(title, num(name, title, 'v'))


# ── 신상 · 판정
def who():
    return label('헌터 네임') + inp('character_name', '헌터 네임', 'big') + label('플레이어') + inp('player_name', '플레이어') + label('속성') + inp('kind', '속성') + label('Lv') + num('level', '레벨', 'v')


def profile():
    return ''.join(f'<div class="lb{" sm" if len(t) > 5 else ""}">{t}</div>{inp(k, t, "w7" if k == "body" else "")}' for k, t in PROFILE)


def points():
    row = lambda key, title, last: label(title) + num(key, f'{title} 현재', 'v now') + num(f'{key}_base', f'{title} 기본', 'v') + last
    return head(['', '현재', '기본', '최대']) + row('karma', '카르마', '<div class="v">10</div>') + row('pride', '프라이드', out('pride_max', 'v'))


def karma():
    keys = list(KARMA)
    return head(['', '수정', '', '수정']) + ''.join(f'<div>{roll("karma" + k, KARMA[k])}</div>{num("karma_" + k, KARMA[k] + " 수정")}' for pair in zip(keys[:3], keys[3:]) for k in pair)


# ── 무기: 한 자루가 상자 하나, 커스터마이즈는 반복 줄
def weapon(n):
    w = f'weapon{n}_'
    more = '<button type="action" class="tx" name="act_more" title="무기 3 · 4 펼치기 · 접기"><span class="pn">+ 무기</span><span class="mn">− 무기</span></button>' if n == 2 else ''
    band_ = band(f'무기 {n}', more + btn(f'attack{n}', f'무기 {n} 레벨 판정', 'd6', 'rb', '<span>레벨 판정</span>') + btn(f'say{n}', '채팅으로', 'bb', 'ic sp') + btn(f'addcustom{n}', '커스터마이즈 더하기', 'ps'))
    names = line('w1', ['<무기명', '사거리', '대미지', '유지비', '쪽']).replace('<div class="hh">대미지', '<div class="hh two">대미지')
    row = f'<div class="r cu">{inp("name", "커스터마이즈")}{area("effect", "효과")}{num("price", "가격")}{num("upkeep", "유지비")}{inp("ref", "쪽", "c")}</div>'
    return (f'<div class="box">{band_}{names}<div class="r w1">{inp(w + "name", "무기명", "nn")}{inp(w + "range", "사거리", "c")}{inp(w + "damage_type", "대미지 속성", "c")}{num(w + "damage", "대미지", "v")}{num(w + "upkeep", "유지비")}{inp(w + "ref", "쪽", "c")}</div>'
            f'<div class="r w2"><div class="sb">비고</div>{area(w + "note", "비고")}<div class="sb">판정 수정</div>{num(w + "mod", "판정 수정")}<div class="sb">스페셜치 수정</div>{num(w + "special", "스페셜치 수정")}</div>'
            f'{line("cu", ["<커스터마이즈", "<효과", "가격", "유지비", "쪽"])}<div class="rows"><fieldset class="repeating_custom{n}">{row}</fieldset></div></div>')


# ── 파워 · 웨어 · 인맥 · 아이템: 이름 줄 아래에 효과
def listing(section, title, cls, heads, cells):
    return repeat(section, title, line(cls, heads), f'<div class="r {cls} two">{cells}{bubble()}{area("effect", "효과")}</div>')


def powers():
    return listing('power', '파워', 'pw', ['<파워명 · 효과', '타입', '쪽', ''], inp('name', '파워명', 'nn') + select('kind', '타입', POWER_KINDS) + inp('ref', '쪽', 'c'))


def wear():
    return listing('wear', '웨어', 'we', ['<웨어명 · 효과', '가격', '유지비', '쪽', ''], inp('name', '웨어명', 'nn') + num('price', '가격') + num('upkeep', '유지비') + inp('ref', '쪽', 'c'))


def contacts():
    return listing('contact', '인맥', 'ct', ['<NPC 이름 · 효과', '<타입', '<관계', ''], inp('name', 'NPC 이름', 'nn') + inp('kind', '타입') + inp('relation', '관계'))


def items():
    return listing('item', '아이템', 'it', ['<아이템명 · 효과', '소지 수', '쪽', ''], inp('name', '아이템명', 'nn') + num('count', '소지 수') + inp('ref', '쪽', 'c'))


def money():
    made = lambda k, t, c='', v='v': cell(t, out(k, v), c)
    return (value('money', '소지금') + value('debt', '빚') + made('interest', '이자') + made('keep_level', 'Lv × 10') + '<i>+</i>' + made('keep_weapon', '무기의 유지비') + '<i>+</i>'
            + made('keep_gear', '웨어 · 커스터마이즈', 'wd') + '<i>=</i>' + made('keep_total', '유지비', '', 'v sum'))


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
    die = lambda i: ''.join(when(f'rollTotal() computed::s{i} {n}', f'<span class="sheet-die sheet-{c}">{{{{computed::d{i}}}}}</span>') for n, c in ((1, 'k'), (2, 'x')))      # 1 고른 눈 · 2 아닌 눈
    kv = [('target', '목표치'), ('level', 'Lv'), ('mod', '수정'), ('adv', '어드밴티지'), ('foe', '상대'), ('kind', '타입'), ('relation', '관계'), ('range', '사거리'), ('damage', '대미지'), ('count', '소지 수')]
    result = ''.join(when(f'rollTotal() computed::st {n}', f'<div class="sheet-rs{c}"><em>{{{{computed::nm}}}}</em><strong>{{{{computed::ach}}}}</strong></div>') for n, c in ((1, ' sheet-ok'), (2, ' sheet-no'), (3, '')))
    return fill((SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(), {'DICE': ''.join(die(i) for i in range(1, CARD_DICE + 1)), 'KV': ''.join(when(k, f'<span class="sheet-kv">{t}<b>{{{{{k}}}}}</b></span>') for k, t in kv), 'RESULT': when('dice', result)})


def build():
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    worker = fill((SRC / 'worker.js').read_text(encoding='utf-8').rstrip(), {'KARMAS': js(KARMA), 'CREDIT': js(CREDIT), 'WEAPONS': js(WEAPONS), 'CARD': str(CARD_DICE)}, '/*@{}*/')
    html = fill((SRC / 'ventangle.src.html').read_text(encoding='utf-8'), {
        'WHO': who(), 'PROFILE': profile(), 'POINTS': points(), 'RESOURCES': value('barrier', '배리어') + value('advantage', '어드밴티지') + value('reload', '리로드'), 'KARMA': karma(),
        'NEXT': cell('어드밴티지', num('next_advantage', '어드밴티지 쓸 점수', 'v')) + cell('수정', num('next_mod', '판정 수정', 'v')) + value('next_target', '상대 판정치'),
        'SWITCHES': f'<div>{tick("next_ambush", "기습 +2", True)}</div><div>{tick("next_foe_fumble", "상대 펌블", True)}</div><div>{btn("reroll", "리로드: 앞 판정을 다시 굴리기", "d6", "rb", "<span>리로드</span>")}</div>',
        'LIMITS': cell('BS 강도', num('bs', 'BS 강도 합계', 'v')) + cell('펌블치', out('fumble', 'v')) + cell('스페셜 수정', num('special_mod', '스페셜치 수정', 'v')) + cell('스페셜치', out('special', 'v')),
        'WEAPONS': weapon(1) + weapon(2), 'MORE': weapon(3) + weapon(4), 'POWERS': powers(), 'WEAR': wear(), 'CONTACTS': contacts(), 'ITEMS': items(), 'MONEY': money(),
        'ROLLTEMPLATE': template(), 'WORKER': f'<script type="text/worker">\n{worker}\n</script>'})
    return html, (SRC / 'ventangle.src.css').read_text(encoding='utf-8')


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.vtg')
    OUT.mkdir(exist_ok=True)
    (OUT / 'ventangle.html').write_text(html, encoding='utf-8')
    (OUT / 'ventangle.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'ventangle.html', len(html), OUT / 'ventangle.css', len(css))
