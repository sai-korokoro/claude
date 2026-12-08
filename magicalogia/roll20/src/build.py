"""마기카로기아 Roll20 시트 빌드.

src/magicalogia.src.html 의 <!--@...--> 자리를 칸 덩어리 · 로고 · 상태 줄 · 워커 · 채팅 카드로 채워 sheet/magicalogia.html 을,
src/magicalogia.src.css 를 그대로(+ 글만큼 늘어나는 칸 규칙) sheet/magicalogia.css 로 만든다. 칸 이름 — FIELDS.md · PLAN.md 3장.

    python3 build.py
"""
import pathlib
import re
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

# 시트 종류: (값, 로고 드롭다운 글)
TYPES = [('pc', 'CHARACTER SHEET'), ('book', '서적경 CHARACTER SHEET'), ('apprentice', '예행자 CHARACTER SHEET'), ('enemy', 'ENEMY SHEET')]
# 상태이상: (속성 꼬리, 이름, 숫자칸인지). 봉인 · 불운은 개수 (공식 요약본 상태이상 표)
CONDS = [('seal', '봉인', 1), ('drain', '타짐', 0), ('weak', '허약', 0), ('sick', '병마', 0), ('cut', '차단', 0), ('misfortune', '불운', 1),
         ('dead', '사망', 0), ('vanish', '소멸', 0)]
# 로고 아래 굴림 단추: (단추 이름, 글)
TABLES = [('rskill', '랜덤 특기'), ('tscene', '장면 표'), ('tfumble', '펌블 표'), ('tcond', '상태이상 표'), ('tevent', '사건표'), ('tfate', '운명 변전 표')]
TRUE_SLOTS = 3          # 진정한 모습 해방 체크칸 (1 + 공각 수, 워커가 true_slots 로 몇 칸 보일지 정함)


def fld(label, name, cls='', extra=''):
    """밑줄 칸 하나: ⚜이름 + 글만큼 늘어나는 칸."""
    return (f'<div class="f{(" " + cls) if cls else ""}"><b><i class="fl">&#x269C;</i>{label}</b>'
            f'<textarea class="tx" name="attr_{name}" title="{label}"></textarea>{extra}</div>')


def pair(a, b, cls=''):
    return f'<div class="pr2{(" " + cls) if cls else ""}">{fld(*a)}{fld(*b)}</div>'


def duty(label, name, rows, cls, bullets=True):
    """의무 · 불행 · 메모: 줄 수 고정(1 · 2), 글은 얼마든지 (스크롤 막대 없이 넘겨 봄). 「·」 는 칸 밖에 줄마다."""
    dots = ('<span class="dots">' + '<i>&middot;</i>' * rows + '</span>') if bullets else ''
    return (f'<div class="f w duty{" dl2" if rows > 1 else ""} {cls}"><b><i class="fl">&#x269C;</i>{label}</b>{dots}'
            f'<textarea class="tx fix" name="attr_{name}" rows="{rows}" title="{label}"></textarea></div>')


def true_form():
    """진정한 모습 ____ □□ 효과 ______ 💬 — 해방 체크칸은 true_slots 만큼 보인다."""
    boxes = ''.join(f'<label class="cb"><input type="checkbox" name="attr_true_{k}" value="1" title="{"해방" if k == 1 else f"{k}번째 해방"}"><span></span></label>'
                    for k in range(1, TRUE_SLOTS + 1))
    return (f'<div class="f no-ap"><b><i class="fl">&#x269C;</i>진정한 모습</b><textarea class="tx" name="attr_true_form" title="진정한 모습"></textarea>'
            f'<span class="tfs">{boxes}</span><small>효과</small><textarea class="tx tef" name="attr_true_eff" title="진정한 모습 효과"></textarea>'
            '<button type="action" class="bub" name="act_true" title="진정한 모습을 채팅에"></button></div>')


def stat(label, key, roll=True):
    """공격력 · 방어력 · 근원력: 순수 값 + 자동 보정 = 최종치 · 🎲 = 최종치만큼 D6 (근원력은 굴림 없음)."""
    return (f'<div class="f"><b><i class="fl">&#x269C;</i>{label}</b><input type="text" class="num" name="attr_{key}" maxlength="1" inputmode="numeric" title="{label} (순수)">'
            f'<input type="hidden" class="bz" name="attr_{key}_bonus" value="+0"><span class="bn" name="attr_{key}_bonus" title="자동 보정 (장비 · 상태이상 · 전투 활성)"></span>'
            f'<span class="eq"><i>=</i><span name="attr_{key}_final"></span></span>'
            + (f'<button type="action" class="dic" name="act_r{key}" title="{label} 최종치만큼 D6"></button>' if roll else '') + '</div>')


def stats():
    rank = ('<div class="f rk no-ap"><b><i class="fl">&#x269C;</i>제</b><input type="text" class="num" name="attr_rank" maxlength="2" inputmode="numeric" title="계제"><b>계제</b></div>'
            '<div class="f rk ap-only"><b><i class="fl">&#x269C;</i>타락치</b><input type="text" class="num" name="attr_fall" maxlength="2" inputmode="numeric" title="타락치"></div>')
    battle = ('<label class="wlc" title="세계 법칙 — 【공격력】 · 【방어력】 +1"><input type="checkbox" name="attr_wl_battle" value="1"><span class="bx"></span>전투 활성</label>')
    return f'<div class="pr4 w">{rank}{stat("공격력", "atk")}{stat("방어력", "def")}{stat("근원력", "src", False)}<span class="wlf">{battle}</span></div>'


def state():
    out = []
    for key, name, count in CONDS:
        if count:
            out.append(f'<span class="cond c-{key}">{name}<input type="text" class="num" name="attr_{key}_n" maxlength="2" inputmode="numeric" title="{name} 수"></span>')
        else:
            out.append(f'<label class="cond"><input type="checkbox" name="attr_cond_{key}" value="1"><span>{name}</span></label>')
    pick = '<option value="all" selected>전체</option>' + ''.join(f'<option value="{k}">{n}</option>' for k, n, _ in CONDS)
    return (f'<div class="f w st"><b><i class="fl">&#x269C;</i>상태</b><span class="conds">{"".join(out)}'
            f'<span class="rec"><select name="attr_rec_pick" title="회복할 상태이상">{pick}</select>'
            '<button type="action" class="rcv" name="act_recover" title="고른 상태이상 회복">회복</button></span></span></div>')


def fields():
    """2단 칸 덩어리: 왼쪽 236px(= 관계 폭) · 오른쪽은 장서 칸 시작점부터. 왼쪽 = 인계의 모습 · 오른쪽 = 마법사로서의 모습."""
    return '\n'.join([
        fld('임시 이름', 'character_name'), fld('마법명', 'magic_name'),
        fld('사회적 신분', 'social', 'no-ap'), true_form(),
        fld('일상', 'daily', 'ap-only'), fld('일상 특기', 'daily_skill', 'ap-only', '<small class="dt">목표치</small><span class="dtv" name="attr_daily_t"></span>'),
        pair(('성별', 'gender'), ('연령', 'age')),
        pair(('경력', 'career'), ('기관', 'org'), 'no-book'), pair(('학파', 'school'), ('신조', 'creed'), 'book-only'),
        duty('의무', 'duty', 2, 'pc-only'), duty('의무', 'duty', 1, 'book-only'), duty('불행', 'unhappy', 2, 'ap-only'), duty('메모', 'memo', 2, 'en-only', False),
        fld('특기 사항', 'notes', 'w book-only'),
        stats(), state()])


def logo():
    types = ''.join(f'<option value="{v}"{" selected" if v == "pc" else ""}>{t}</option>' for v, t in TYPES)
    tables = ''.join(f'<button type="action" class="tb" name="act_{k}" title="{n} 굴림"><i class="dice"></i>{n}</button>' for k, n in TABLES)
    nd = ''.join(f'<option value="{n}"{" selected" if n == 2 else ""}>{n}</option>' for n in range(1, 11))
    return ('<span class="tr">마도서대전 TRPG</span><span class="nm">마기카로기아</span><span class="arc"></span>'
            f'<select name="attr_sheet_type" title="시트 종류">{types}</select>'
            f'<div class="rt">{tables}</div>'
            f'<div class="nd"><span class="ndl"><select name="attr_nd_n" title="굴릴 주사위 수">{nd}</select>'
            '<button type="action" class="tb" name="act_nd" title="nD6 굴림"><i class="dice"></i>D6</button>'
            '<button type="action" class="tb" name="act_d66" title="D66 — 주사위 2개, 낮은 눈이 십의 자리">D66</button></span>'
            '<label class="jkt" title="원형 관리 칸 펴기 · 접기"><input type="checkbox" name="attr_ui_jk" value="1"><span><i class="pent"></i>원형 관리</span></label></div>')


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'magicalogia.src.html').read_text(encoding='utf-8')
    for key, val in {
        'FIELDS': fields(), 'LOGO': logo(),
        'ROLLTEMPLATE': optional('rolltemplate.html'),
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'magicalogia.src.css').read_text(encoding='utf-8')
    return html, css


def autogrow_wrap(html):
    """줄 수가 고정인 칸(class fix — 의무 · 불행 · 메모)은 늘어나지 않게 감싸기에서 뺀다."""
    keep = []

    def hold(m):
        keep.append(m.group(0))
        return f'<!--@FIX{len(keep) - 1}-->'
    html = re.sub(r'<textarea\b[^>]*class="[^"]*\bfix\b[^"]*"[^>]*>.*?</textarea>', hold, html, flags=re.S)
    html = autogrow.wrap(html)
    for i, t in enumerate(keep):
        html = html.replace(f'<!--@FIX{i}-->', t)
    return html


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow_wrap(html), autogrow.css(css, '.mg')
    OUT.mkdir(exist_ok=True)
    (OUT / 'magicalogia.html').write_text(html, encoding='utf-8')
    (OUT / 'magicalogia.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'magicalogia.html', OUT / 'magicalogia.css')
