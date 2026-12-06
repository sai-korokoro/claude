"""사무라이 블레이드 Roll20 시트 빌드.

src/samuraiblade.src.html 의 <!--@...--> 자리를 특기 리스트 · 어빌리티 · 인연 · GS/BS · 장비품 · 아이템,
src/worker.js(sheet worker) · src/rolltemplate.html(채팅 카드)로 채워 sheet/samuraiblade.html 을,
src/samuraiblade.src.css 의 /*@GEN*/ 자리를 아이템 개수 칸 채우기 규칙으로 채워 sheet/samuraiblade.css 를 만든다.

    python3 build.py
"""
import pathlib

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'

# 특기 리스트 (공식 시트 순서): 열 글자 · 壱~陸 · 분야 · 2~12 특기
FIELDS = [
    ('A', '壱', '재능', ['질서', '괴물', '인덕', '천계', '방패', '꿈', '신기', '성신', '의료', '기도', '사랑']),
    ('B', '弐', '숙달', ['현세', '이형', '경비', '규칙', '맨손', '땅', '곤봉', '수행', '기계', '각인', '기쁨']),
    ('C', '参', '이지', ['창조', '요괴', '교섭', '계승', '총', '물', '활', '탐구', '학문', '주문', '슬픔']),
    ('D', '肆', '신체', ['파괴', '짐승', '운동', '혈통', '도검', '불꽃', '장병', '파사', '조종', '기공', '분노']),
    ('E', '伍', '감성', ['상야', '빙의', '지각', '운명', '편쇄', '바람', '닌구', '환상', '전뇌', '염력', '안락']),
    ('F', '陸', '심연', ['혼돈', '죽음', '은밀', '신비', '조아', '영혼', '주물', '윤회', '범죄', '마법', '미움']),
]
GS = ['고양', '축복', '가속', '철벽', '신격', '무쌍']
BS = ['맹독', '주박', '발묶임', '공포', '부상', '혼란']
EQUIP = ['무기', '보조무기', '방어구', '보조방어구', '장식품']
ITEMS = ['방진', '병기', '영측', '약품', '탈것', '호부']
EN_ROWS = 6
GAPS = ['a', 'b', 'c', 'd', 'e']   # 분야 사이 공백 (a = 재능|숙달 … e = 감성|심연). 1칸으로 세고, 칠하면 없는 것으로 (룰북 150쪽)
AN = ' class="an"'


def gap(g, head=False):
    return (f'<label class="gap{" gh" if head else ""}"><input type="checkbox" name="attr_gap_{g}" value="1" title="공백 {g.upper()} 칠하기">'
            '<span></span></label>')


def skills():
    out = ['<div class="no corner"></div>' + ''.join(f'<div class="fh"><i><b>{num}</b></i>{name}</div>' + (gap(GAPS[i], True) if i < 5 else '')
                                                     for i, (_, num, name, _) in enumerate(FIELDS)) + '<div class="no corner"></div>']
    for r in range(2, 13):
        line = f'<div class="no">{r}</div>'
        for i, (col, _, _, names) in enumerate(FIELDS):
            n = names[r - 2]
            line += (f'<div class="c"><input type="checkbox" class="own" name="attr_{col}{r}" value="1" title="{n} 습득">'
                     f'<button type="action" class="n" name="act_r{col.lower()}{r}" title="{n} 판정">{n}</button>'
                     f'<span class="tn" name="attr_{col}{r}_value"></span></div>') + (gap(GAPS[i]) if i < 5 else '')
        out.append(line + f'<div class="no">{r}</div>')
    return '\n'.join(out)


def abilities():
    out = []
    for lv in range(1, 8):
        cells = ''.join(f'<span{AN if k == "name" else ""}><input type="text" name="attr_ab{lv}_{k}" title="{t}"></span>'
                        for k, t in [('name', '어빌리티'), ('cond', '조건'), ('timing', '타이밍'), ('skill', '기능'), ('range', '간격'), ('target', '대상'), ('count', '회수')])
        out.append(f'<div class="ar"><span><button type="action" class="dic" name="act_ab{lv}" title="판정"></button></span><span class="lv">{lv}</span>{cells}'
                   f'<span class="ef"><div class="auto"><span class="mir" name="attr_ab{lv}_effect"></span><textarea name="attr_ab{lv}_effect" title="효과" rows="1"></textarea></div></span>'
                   f'<span class="cks">' + ''.join(f'<input type="checkbox" class="ck" name="attr_ab{lv}_u{k}" value="1" title="사용함">' for k in (1, 2, 3)) + '</span></div>')
    return '\n'.join(out)


def bonds():
    return '\n'.join(f'<div class="er"><span><input type="text" name="attr_en{i}_name" title="인연"></span><span><input type="text" class="ctr" name="attr_en{i}_emo" title="감정"></span>'
                     f'<span><input type="checkbox" class="ck" name="attr_en{i}_bond" value="1" title="유대"></span></div>' for i in range(1, EN_ROWS + 1))


def status(key, rows):
    return '\n'.join(f'<div class="sr2"><i>{i}</i><b>{n}</b><input type="checkbox" class="ck" name="attr_{key}{i}" value="1" title="{n}"></div>'
                     for i, n in enumerate(rows, 1))


def equip():
    # 공식 시트: 장비품 · 종별 · 간격 · 효과 (효과는 둘째 줄)
    return '\n'.join(f'<div class="qr"><b>{k}</b><input type="text" name="attr_eq{i}_name" title="{k}"><input type="text" class="s" name="attr_eq{i}_type" title="종별">'
                     f'<input type="text" class="s" name="attr_eq{i}_range" title="간격"><input type="text" class="ef" name="attr_eq{i}_effect" title="{k} 효과"></div>'
                     for i, k in enumerate(EQUIP, 1))


def items():
    return '\n'.join(f'<div class="it"><i>{i}</i><b>{n}</b><span class="tok"><input type="hidden" class="hv" name="attr_it{i}_n" value="0">'
                     + ''.join(f'<button type="action" class="cnt" name="act_it{i}c{k}" title="{k}"></button>' for k in (1, 2, 3))
                     + f'</span><button type="action" class="bub" name="act_it{i}" title="사용"></button></div>' for i, n in enumerate(ITEMS, 1))


def gen_css():
    return '\n'.join(f'.sbd .it .hv[value="{v}"] ~ button[type=action].cnt:nth-of-type(-n+{v}){{background-color:var(--ink)}}' for v in (1, 2, 3))


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'samuraiblade.src.html').read_text(encoding='utf-8')
    for key, val in {
        'SKILLS': skills(), 'ABILITIES': abilities(), 'BONDS': bonds(), 'GS': status('gs', GS), 'BS': status('bs', BS), 'EQUIP': equip(), 'ITEMS': items(),
        'ROLLTEMPLATE': optional('rolltemplate.html'),
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'samuraiblade.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    css = css.replace('/*@GEN*/', gen_css())
    return html, css


if __name__ == '__main__':
    html, css = build()
    OUT.mkdir(exist_ok=True)
    (OUT / 'samuraiblade.html').write_text(html, encoding='utf-8')
    (OUT / 'samuraiblade.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'samuraiblade.html', OUT / 'samuraiblade.css')
