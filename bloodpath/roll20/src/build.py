"""블러드패스 Roll20 시트 빌드.

src/bloodpath.src.html 의 <!--@...--> 자리를 카드 패드 · 낸 카드 칸 · 혈위 · 특기 · 효과 메모 · 강도 · 조사 진행도 · 생명 카드 · 에너미 특기,
src/worker.js(sheet worker) · src/rolltemplate.html(채팅 카드, 낸 카드 칩 자리는 여기서 만든다)로 채워 sheet/bloodpath.html 을 만든다.
CSS 는 src/bloodpath.src.css 끝에 값(진행도 · 생명력 · 에너미 특기 줄 수)에 따라 칸을 칠하거나 숨기는 규칙을 붙여 sheet/bloodpath.css 로.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
SLOTS = 10          # 낸 카드 칸 수
BL_N, SK_N, MEMO_N = 3, 6, 4
PROG_N = 15         # 조사 진행도 1~15
LIFE_N = 20         # 생명 카드 최대 표시 수
EK_N = 12           # 에너미 특기 최대 줄 수 (기본 6)


def pad():
    return ('<span class="pad">' + ''.join(f'<button type="action" name="act_k{k.lower()}" title="{k}">{k}</button>' for k in RANKS)
            + '<button type="action" class="jk" name="act_kjk" title="조커">조커</button></span>')


def hand():
    return ''.join(f'<span class="slot"><input type="hidden" class="pv" name="attr_pc{i}" value="">'
                   f'<button type="action" class="pc" name="act_pcx{i}" title="빼기"><span class="k" name="attr_pc{i}_k"></span><span class="s" name="attr_pc{i}_s"></span></button></span>'
                   for i in range(1, SLOTS + 1))


def bl_rows():
    """혈위 3줄: 1행 번호 · 명칭 · 타이밍 · 대상 · 말풍선, 2행 해설. 강도가 모자라면 흐리게 (r2 · r3 은 강도 3 에서 풀림)"""
    return ''.join(f'<div class="tr r{i}"><span class="no">{i}</span><span class="nm"><input type="text" name="attr_bl{i}_name" title="혈위 {i} 명칭"></span>'
                   f'<span><input type="text" name="attr_bl{i}_timing" title="타이밍"></span><span><input type="text" name="attr_bl{i}_target" title="대상"></span>'
                   f'<span class="ef"><textarea name="attr_bl{i}_text" title="해설"></textarea></span>'
                   f'<span class="bb"><button type="action" class="bub" name="act_bl{i}" title="채팅에 올림 (낸 카드와 함께)"></button></span></div>'
                   for i in range(1, BL_N + 1))


def sk_rows():
    return ''.join(f'<div class="tr"><span class="nm"><input type="text" name="attr_sk{i}_name" title="특기 {i} 명칭"></span>'
                   f'<span><input type="text" name="attr_sk{i}_timing" title="타이밍"></span><span><input type="text" name="attr_sk{i}_target" title="대상"></span>'
                   f'<span><input type="text" name="attr_sk{i}_cost" title="대가"></span><span><input type="text" name="attr_sk{i}_cond" title="조건"></span>'
                   f'<span class="ef"><textarea name="attr_sk{i}_text" title="해설"></textarea></span>'
                   f'<span class="bb"><button type="action" class="bub" name="act_sk{i}" title="채팅에 올림 (낸 카드와 함께)"></button></span></div>'
                   for i in range(1, SK_N + 1))


def memo_rows():
    return ''.join(f'<div class="tr"><span class="ef"><input type="text" name="attr_memo{i}_kind" title="효과의 종별"></span>'
                   f'<span><input type="text" name="attr_memo{i}_mod" title="수정치"></span>'
                   f'<span class="dur"><label class="dk"><input type="checkbox" class="ck" name="attr_memo{i}_always" value="1">상시</label>/'
                   f'<label class="dk"><input type="checkbox" class="ck" name="attr_memo{i}_end" value="1">종료까지</label></span></div>'
                   for i in range(1, MEMO_N + 1))


def bp_rows():
    """블러드패스 강도 (레코드 시트): 1 = 시나리오 테마 설정 (늘 켜짐), 2 · 3 = 턴 테마 달성 체크"""
    rows = [('시나리오 테마의 설정', '손패 3장', '시나리오 테마'), ('턴 테마 1의 달성', '손패 4장 · 혈위 1', '턴 테마 1'), ('턴 테마 2의 달성', '손패 5장 · 혈위 2 · 3', '턴 테마 2')]
    out = []
    for i, (cond, fx, what) in enumerate(rows, 1):
        box = '<span class="o">○</span>' if i == 1 else f'<input type="checkbox" class="ck" name="attr_bp{i}" value="1" title="강도 {i}">'
        out.append(f'<div class="tr b{i}"><span class="no">{i}</span><span>{box}</span><span>{cond}</span>'
                   f'<span class="ef"><input type="text" name="attr_bp{i}_text" title="{what} 내용"></span><span class="fx">{fx}</span></div>')
    return ''.join(out)


def prog():
    return ''.join(f'<button type="action" name="act_pg{i}" title="조사 진행도 {i}"><span>{i}</span></button>' for i in range(1, PROG_N + 1))


def life():
    return ''.join(f'<button type="action" name="act_lf{i}" title="생명 카드 {i}: 누르면 남은 생명 카드를 여기까지"></button>' for i in range(1, LIFE_N + 1))


def ek_rows():
    return ''.join(f'<div class="tr"><span class="nm"><input type="text" name="attr_ek{i}_name" title="에너미 특기 {i} 명칭"></span>'
                   f'<span><input type="text" name="attr_ek{i}_timing" title="타이밍"></span><span><input type="text" name="attr_ek{i}_target" title="대상"></span>'
                   f'<span><input type="text" name="attr_ek{i}_gain" title="획득"></span><span><input type="text" name="attr_ek{i}_cond" title="조건"></span>'
                   f'<span class="ef"><i class="lx">해설</i><textarea name="attr_ek{i}_text" title="해설"></textarea></span>'
                   f'<span class="ov"><i class="lx">개요</i><textarea name="attr_ek{i}_ov" title="개요"></textarea></span>'
                   f'<span class="bb"><button type="action" class="bub" name="act_ek{i}" title="채팅에 올림 (낸 카드와 함께)"></button></span></div>'
                   for i in range(1, EK_N + 1))


def card_chips():
    # 낸 카드 칩: 자리 i 마다 흑(bk · bs) · 적(rk · rs) · 조커(jk) 중 하나만 온다
    return ''.join(f'{{{{#bk{i}}}}}<span class="sheet-pc"><b>{{{{bk{i}}}}}</b><i>{{{{bs{i}}}}}</i></span>{{{{/bk{i}}}}}'
                   f'{{{{#rk{i}}}}}<span class="sheet-pc sheet-rd"><b>{{{{rk{i}}}}}</b><i>{{{{rs{i}}}}}</i></span>{{{{/rk{i}}}}}'
                   f'{{{{#jk{i}}}}}<span class="sheet-pc sheet-jk"><b>JK</b><i>&#x2605;</i></span>{{{{/jk{i}}}}}' for i in range(1, SLOTS + 1))


def value_css():
    """값에 따라 칠하기 · 숨기기 (워커가 숨은 값을 맞춘다)"""
    out = ['/* generated by build.py: investigation progress, life cards, enemy skill rows */']
    for n in range(1, PROG_N + 1):
        out.append(f'.bp .pg[value="{n}"] ~ .main .prog button[type=action]:nth-child(-n+{n}) span{{background:var(--accent);color:#ffffff}}')
    for n in range(0, LIFE_N):
        out.append(f'.bp .lmv[value="{n}"] ~ .main .life button[type=action]:nth-child(n+{n + 1}){{display:none}}')
        out.append(f'.bp .lfv[value="{n}"] ~ .main .life button[type=action]:nth-child(n+{n + 1}){{background:var(--paper);border-style:dashed;border-color:var(--mute)}}')
    for n in range(1, EK_N):
        out.append(f'.bp .ekn[value="{n}"] ~ .main .ek .rows > .tr:nth-child(n+{n + 1}){{display:none}}')
    out.append('.bp .ekn[value="1"] ~ .main .pmb button[name="act_ekdel"],.bp .ekn[value="12"] ~ .main .pmb button[name="act_ekadd"]{opacity:.35;pointer-events:none}')
    return '\n'.join(out) + '\n'


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'bloodpath.src.html').read_text(encoding='utf-8')
    tpl = optional('rolltemplate.html').replace('<!--@CHIPS-->', card_chips())
    for key, val in {
        'PAD': pad(), 'HAND': hand(), 'BL': bl_rows(), 'SK': sk_rows(), 'MEMO': memo_rows(), 'BP': bp_rows(), 'PROG': prog(),
        'LIFE': life(), 'EK': ek_rows(), 'ROLLTEMPLATE': tpl,
        'WORKER': f'<script type="text/worker">\n{optional("worker.js")}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    return html, (SRC / 'bloodpath.src.css').read_text(encoding='utf-8').rstrip() + '\n' + value_css()


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.bp')
    OUT.mkdir(exist_ok=True)
    (OUT / 'bloodpath.html').write_text(html, encoding='utf-8')
    (OUT / 'bloodpath.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'bloodpath.html', OUT / 'bloodpath.css')
