"""양키&요그=소토스 Roll20 시트 빌드 (킬데스 비즈니스 시트를 바탕으로 만듦).

src/yankee.src.html 의 <!--@...--> 자리를 특기 리스트 · 텐션 · 양키 스킬 · 친구 · 병대 NPC · 시설 …,
src/worker.js(sheet worker) · src/rolltemplate.html(채팅 카드)로 채워 sheet/yankee.html 을,
src/yankee.src.css 의 /*@GEN*/ 자리를 주사위 눈 · 사신의 가호 켜짐 규칙으로 채워 sheet/yankee.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 특기 리스트 (공식 시트 순서): 열 글자 · 분야 · 2~12 특기. worker.js 의 SK 와 같아야 한다 (test.js 가 견줌)
FIELDS = [
    ('A', '약점', ['어른', '공부', '패배', '곤충', '부모', '이성', '고독', '고소', '어둠', '호러', '아이']),
    ('B', '동아리', ['유도', '프로레슬링', '태권도', '가라테', '복싱', '귀가', '검도', '야구', '응원단', '과학', '문과']),
    ('C', '중학 시절', ['악동', '통일', '아르바이트', '학원·교습', '싸움', '땡땡이', '모범생', '놀러 다니기', '흉내 내기', '동아리', '아무것도 안 함']),
    ('D', '취미', ['음흉', '차·바이크', '집안일', '요리', '운동', '수행', '패션', '어울리기', '잠자기', '게임', '독서']),
    ('E', '스타일', ['적당적당', '바보', '오라오라', '열혈', '경파', '자연체', '연파', '자기애', '시커먼 속내', '쿨', '인텔리']),
    ('F', '취향', ['빈둥거리기', '식사', '역전', '가족', '지배', '칭찬받기', '연애', '우정', '승리', '돈', '정적']),
]
GAPS = ['a', 'b', 'c', 'd', 'e']   # 분야 오른쪽 공백 (a = 약점|동아리 … e = 스타일|취향). E 는 공식 시트에 처음부터 칠해져 있다
SKILL_ROWS = 8
FRIEND_ROWS = 6
NPC_ROWS = 6
WEAPON_ROWS = 3
# 텐션 1~7: 이름 · 짧은 수치 (공식 시트의 텐션 칸)
TENSION = [('전의 상실', 'HP 0'), ('공포', '공격력 · 맷집 0'), ('텐션 다운', '공격력 0'), ('보통', '시작'), ('텐션 업', '공격력 +1'), ('진짜 빡침', '공격력 +2'), ('분노 MAX', '공격력 +2D6')]
CONDS = ['독', '저주', '화상', '골절', '출혈', '눈 가리기']
ITEMS = [('band', '반창고', 'HP +5'), ('up', '텐션 업 아이템', '텐션 +1'), ('potion', '포션', '변조 회복'), ('charm', '부적', '다시 굴림')]
# 주사위 눈 자리 (%): 분야 이름 옆 1D6 분야 표시 · 시설 번호
PIPS = {1: [(50, 50)], 2: [(28, 28), (72, 72)], 3: [(25, 25), (50, 50), (75, 75)], 4: [(28, 28), (72, 28), (28, 72), (72, 72)],
        5: [(25, 25), (75, 25), (50, 50), (25, 75), (75, 75)], 6: [(28, 22), (72, 22), (28, 50), (72, 50), (28, 78), (72, 78)]}


def pip(n):
    return f'<span class="pip p{n}">{"<i></i>" * n}</span>'


def gap(g, head=False):
    ck = ' checked' if g == 'e' else ''
    return (f'<label class="gap{" gh" if head else ""}"><input type="checkbox" name="attr_gap_{g}" value="1"{ck} title="공백 {g.upper()} 칠하기">'
            f'<span></span>{f"<b>{g.upper()}</b>" if head else ""}</label>')


def skills():
    out = [''.join(f'<div class="fh">{name}{pip(i + 1)}</div>' + (gap(GAPS[i], True) if i < 5 else '')
                   for i, (_, name, _) in enumerate(FIELDS)) + '<div class="no corner"></div>']
    for r in range(2, 13):
        line = ''
        for i, (col, _, names) in enumerate(FIELDS):
            n = names[r - 2]
            line += (f'<div class="c"><input type="checkbox" class="own" name="attr_{col}{r}" value="1" title="{n} 습득">'
                     f'<button type="action" class="n" name="act_r{col.lower()}{r}" title="{n} 판정">{n}</button>'
                     f'<span class="tn" name="attr_{col}{r}_value"></span></div>')
            if i < 5:
                line += gap(GAPS[i])
        out.append(line + f'<div class="no">{r}</div>')
    return '\n'.join(out)


def tension():
    return '\n'.join(
        f'<label class="tc t{k}"><input type="radio" name="attr_tension" value="{k}"{" checked" if k == 4 else ""}>'
        f'<span><em>{k}</em><b>{nm}</b><i>{eff}</i></span></label>' for k, (nm, eff) in enumerate(TENSION, 1))


def conds():
    return ''.join(f'<label class="cnd"><input type="checkbox" name="attr_cond{i}" value="1"><span>{n}</span></label>' for i, n in enumerate(CONDS, 1))


def skill_rows():
    first = {1: ('때리기', '공격', '없음', '대미지 5점'), 2: ('무기 공격', '공격', '텐션 업', '대미지 [무기 위력]점 · 달성치 −[다루기 힘듦]')}
    out = []
    for k in range(1, SKILL_ROWS + 1):
        nm, ty, te, ef = first.get(k, ('', '', '', ''))
        val = lambda s: f' value="{s}"' if s else ''  # noqa: E731
        opts = ''.join(f'<option value="{o}"{" selected" if o == ty else ""}>{o}</option>' for o in ('', '공격', '보조', '상주'))
        out.append(f'<div class="ar"><span><button type="action" class="dic" name="act_sk{k}" title="판정"></button></span>'
                   f'<span class="nm"><input type="text" name="attr_sk{k}_name" title="양키 스킬 이름"{val(nm)}></span>'
                   f'<span><select name="attr_sk{k}_type" title="타입">{opts}</select></span>'
                   f'<span><input type="text" name="attr_sk{k}_skill" title="지정 특기"></span>'
                   f'<span class="ten"><input type="text" class="o-pc" name="attr_sk{k}_tension" title="사용 가능 텐션"{val(te)}><em class="o-by">무시</em></span>'
                   f'<span><textarea name="attr_sk{k}_effect" title="효과">{ef}</textarea></span>'
                   f'<span><button type="action" class="bub" name="act_so{k}" title="채팅에 출력"></button></span></div>')
    return '\n'.join(out)


def friends(n, who):
    return '\n'.join(
        f'<div class="rr"><span><input type="text" name="attr_da{i}_name" title="{who}"></span><span><input type="text" name="attr_da{i}_rel" title="관계"></span>'
        f'<span class="ctr"><input type="checkbox" class="ck" name="attr_da{i}_resp" value="1" title="리스펙트"></span>'
        f'<span class="ctr"><input type="number" name="attr_da{i}_val" title="우정도"></span>'
        f'<span class="ctr"><button type="action" class="tb" name="act_ff{i}" title="우정 수정">우정</button><button type="action" class="tb" name="act_tp{i}" title="투 플라톤 추가 대미지">투플</button></span></div>'
        for i in range(1, n + 1))


def npcs():
    return '\n'.join(
        f'<div class="rr"><span><input type="text" name="attr_npc{i}_name" title="병대 NPC 이름"></span><span><input type="text" name="attr_npc{i}_kind" title="종별"></span>'
        f'<span class="ctr"><input type="number" name="attr_npc{i}_atk" title="공격력"></span><span class="ctr"><input type="number" name="attr_npc{i}_grit" title="맷집"></span>'
        f'<span class="ctr"><input type="number" name="attr_npc{i}_hp" title="HP"></span>'
        f'<span class="ctr"><input type="checkbox" class="ck" name="attr_npc{i}_out" value="1" title="격파"></span>'
        f'<span class="ctr"><button type="action" class="tb" name="act_npa{i}" title="때리기 (5 이상 성공)">때리기</button><button type="action" class="tb" name="act_npb{i}" title="무기 공격 (7 이상 성공)">무기</button></span></div>'
        for i in range(1, NPC_ROWS + 1))


def items():
    return '\n'.join(f'<div class="it"><span class="chip">{n}</span><input type="number" name="attr_it_{k}" title="{n} 개수"><i>{e}</i>'
                     f'<button type="action" class="tb" name="act_it{k}" title="{n} 하나 사용">사용</button></div>' for k, n, e in ITEMS)


def weapons():
    return '\n'.join(
        f'<div class="wr"><span><button type="action" class="dic" name="act_wp{i}" title="무기 공격"></button></span><span class="nm"><input type="text" name="attr_wp{i}_name" title="무기 이름"></span>'
        f'<span><input type="text" name="attr_wp{i}_hard" title="다루기 힘듦"></span><span><input type="text" name="attr_wp{i}_power" title="무기 위력"></span>'
        f'<span><input type="text" name="attr_wp{i}_effect" title="효과"></span></div>' for i in range(1, WEAPON_ROWS + 1))


def gaho():
    printed = {1: '공격력 · 맷집 +2', 3: '공격 목표를 2체로'}
    out = []
    for k in range(1, 6):
        cap = f'{k}점 이상'
        body = f'<em>{printed[k]}</em>' if k in printed else f'<textarea name="attr_gaho{k}" title="사신의 가호 {cap}"></textarea>'
        out.append(f'<div class="gr g{k}"><span class="chip">{cap}</span>{body}</div>')
    return '\n'.join(out)


def facility(n):
    cells = ''.join(f'<div class="fw"><input type="checkbox" class="ck" name="attr_fc{n}_w{j}_used" value="1" title="사용함"><input type="text" name="attr_fc{n}_w{j}" title="무기"></div>' for j in range(1, 7))
    return (f'<div class="fc f{n}"><div class="fk">{pip(n)}<span class="chip">시설 {n}</span><input type="text" class="nm" name="attr_fc{n}_kind" title="종별"></div>'
            f'<div class="fws">{cells}</div>'
            f'<div class="fe"><textarea name="attr_fc{n}_effect" title="효과"></textarea><span class="chip">나와바리</span>'
            f'<select name="attr_fc{n}_turf" title="나와바리"><option value="" selected></option><option value="○">○</option><option value="×">×</option></select></div></div>')


def hospital():
    return ''.join(f'<div class="fr"><span class="chip">치료 중</span><input type="text" name="attr_hosp{i}" title="병원"></div>' for i in range(1, 7))


def gen_css():
    out = []
    for root, size in (('.yy .pip', 13), ('.yy .fk .pip', 15)):   # 눈(3px)은 온 픽셀에 — 양쪽 여백이 같게
        for face, pts in PIPS.items():
            for j, (x, y) in enumerate(pts, 1):
                a, b = (n if n <= 50 else 100 - n for n in (x, y))
                a, b = (round(size * n / 100 - 1.5) for n in (a, b))
                a, b = (v if n <= 50 else size - 3 - v for v, n in ((a, x), (b, y)))
                out.append(f'{root}.p{face} i:nth-child({j}){{left:{a}px;top:{b}px}}')
    # 사신의 가호: 점수 이하의 줄을 켠다 (숨은 칸 value 를 Roll20 이 고쳐 줌. 5점보다 크면 워커가 5 로 넣는다)
    for v in range(1, 6):
        sel = ','.join(f'.yy .gaho .hv[value="{v}"] ~ .gr.g{k} .chip' for k in range(1, v + 1))
        out.append(f'{sel}{{background:var(--accent)}}')
    return '\n'.join(out)


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'yankee.src.html').read_text(encoding='utf-8')
    for key, val in {
        'SKILLS': skills(), 'TENSION': tension(), 'CONDS': conds(), 'YSKILLS': skill_rows(),
        'FRIENDS': friends(FRIEND_ROWS, '친구 이름'), 'DREAMERS': friends(5, 'PC'), 'NPCS': npcs(), 'ITEMS': items(), 'WEAPONS': weapons(), 'GAHO': gaho(),
        'FACILITIES': '\n'.join(facility(n) for n in (1, 4, 2, 5, 3, 6)), 'HOSPITAL': hospital(),
        'ROLLTEMPLATE': optional('rolltemplate.html'),
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'yankee.src.css').read_text(encoding='utf-8')
    assert '/*@GEN*/' in css
    return html, css.replace('/*@GEN*/', gen_css())


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.yy')
    OUT.mkdir(exist_ok=True)
    (OUT / 'yankee.html').write_text(html, encoding='utf-8')
    (OUT / 'yankee.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'yankee.html', OUT / 'yankee.css')
