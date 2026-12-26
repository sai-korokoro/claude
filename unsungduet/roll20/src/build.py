"""언성듀엣 Roll20 시트 빌드 (다크 데이즈 드라이브 시트의 틀을 바탕으로 만듦).

src/unsungduet.src.html 의 <!--@...--> 자리를 두 사람 줄 · 프래그먼트 · 마름모, src/worker.js(sheet worker) · src/rolltemplate.html(채팅 카드)로
채워 sheet/unsungduet.html 을, src/unsungduet.src.css 에 autogrow 규칙을 더해 sheet/unsungduet.css 를 만든다.

    python3 build.py
"""
import pathlib
import sys

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent / 'sheet'
sys.path.insert(0, str(SRC.parents[2] / 'roll20kit'))
import autogrow  # noqa: E402  글이 늘어나면 칸도 늘어나는 textarea

ROLES = [('b', '바인더', 'd6'), ('s', '시프터', 'd10')]   # 값은 CSS 선택자에 쓰므로 영문 (홈페이지 role 의 바인더 · 시프터)
CORNERS = '<i></i>' * 4   # 테두리 네 모서리의 마름모
FRAGS, EFF, EXTRA = 6, 6, 12   # 프래그먼트 6줄 · 프래그먼트 효과 6 + 이계화 12 (공식 시트)


def seq(n):
    return range(1, n + 1)


def duo(cls, cell, tail=''):
    """두 사람 줄: 왼쪽 .p1 · 오른쪽 .p2. cell(p) 는 (더할 class, 내용)"""
    out = ''.join(f'\n    <div class="p p{p}{" " + c if c else ""}">{body}</div>' for p in (1, 2) for c, body in [cell(p)])
    return f'<div class="duo{" " + cls if cls else ""}">{out}{tail}\n  </div>'


def text(name, label, cls=''):
    return f'<label class="fd{" " + cls if cls else ""}"><span class="t">{label}</span><input type="text" name="attr_{name}" title="{label}"></label>'


def area(name, label):
    return f'<label class="box"><span class="cap t">{label}</span><span class="pane orn">{CORNERS}<textarea name="attr_{name}" title="{label}"></textarea></span></label>'


def art(p):
    if p == 1:
        pic, url = '<img name="attr_character_avatar" alt="">', ''
    else:   # Roll20 의 캐릭터 그림은 하나뿐이라 두 번째 사람은 그림 주소로 (드라크루주 문장 칸과 같은 방식)
        pic = '<img name="attr_p2_img" alt="">'
        url = ('<input type="checkbox" class="tgl" name="attr_p2_img_open" value="1" title="그림 주소"><span class="ic"></span>'
               '<span class="url"><input type="text" name="attr_p2_img" title="그림 주소"></span>')
    return f'<div class="art orn">{CORNERS}<span class="pic">{pic}</span>{url}</div>'


def who(p):
    roles = ''.join(f'<label class="rl"><input type="radio" class="ck" name="attr_p{p}_role" value="{v}" title="{n}"{" checked" if i == p - 1 else ""}><i></i><b>{n}</b></label>'
                    for i, (v, n, _) in enumerate(ROLES))
    col = (f'<div class="col"><div class="role t">{roles}</div>{text(f"p{p}_name", "이름", "nm t")}'
           f'<div class="two">{text(f"p{p}_age", "나이")}{text(f"p{p}_sex", "성별")}</div>{text(f"p{p}_belong", "소속")}</div>')
    return 'who', col + art(p) if p == 1 else art(p) + col


def judge(p):
    face = ''.join(f'<span class="{v}-only"><i class="{d}"></i><b>{n} 판정</b></span>' for v, n, d in ROLES)
    return '', f'<button type="action" class="go t" name="act_judge{p}" title="판정">{face}</button>'


def frag(i):
    def cell(p):
        k = f'p{p}_frag{i}'
        return 'abc'[(i + p) % 3], (   # 유리 조각 세 모양을 돌려 쓴다
            f'<input type="checkbox" class="ck" name="attr_{k}_lost" value="1" title="망각"><i class="dm"></i>'
            f'<button type="action" class="say" name="act_say{p}{i}" title="채팅에 출력"><span class="bub"></span></button>'
            f'<div class="glass"><label class="sh f"><textarea name="attr_{k}_name" title="프래그먼트 {i}"></textarea></label>'
            f'<label class="sh v"><textarea name="attr_{k}_var" title="베리언트 {i}"></textarea></label></div>')
    return duo('fr', cell)


def knots(first, n, label):
    return ''.join(f'<span class="kn"><input type="checkbox" class="ck" name="attr_feff{i}" value="1" title="{label} {i}"><i class="dm"></i></span>' for i in range(first, first + n))


def effects(p):
    return '', (f'<div class="ek t">프래그먼트 효과<span>판정 +2</span></div><div class="knots k6">{knots(1, EFF, "프래그먼트 효과")}</div>' if p == 1 else
                f'<div class="ek t">이계화<span>7개째부터</span></div><div class="knots k12">{knots(EFF + 1, EXTRA, "이계화")}</div>')


def rows():
    depth = '\n    <label class="depth t"><span>이계심도</span><input type="number" name="attr_depth" title="이계심도"></label>'
    return '\n  '.join([
        '<!-- 인물 -->', duo('', who),
        '<!-- 설정 메모 -->', duo('memo', lambda p: ('', area(f'p{p}_memo', '설정 메모'))),
        '<!-- 판정 · 이계심도 -->', duo('judge', judge, depth),
        '<!-- 프래그먼트 여섯 줄 -->', duo('fh t', lambda p: ('', '<span>망각</span><span>프래그먼트</span><span>베리언트</span>')),
        *[frag(i) for i in seq(FRAGS)],
        '<!-- 프래그먼트 효과 1~6 · 이계화 7~18 -->', duo('eff', effects)])


def build():
    html = (SRC / 'unsungduet.src.html').read_text(encoding='utf-8')
    for key, val in {
        'ROWS': rows(), 'BOXES': '\n    '.join(area(k, n) for k, n in [('lostfrag', '「망각」한 프래그먼트'), ('story', '스토리 프래그먼트'), ('memory', '소중한 추억')]),
        'ROLLTEMPLATE': (SRC / 'rolltemplate.html').read_text(encoding='utf-8').rstrip(),
        'WORKER': f'<script type="text/worker">\n{(SRC / "worker.js").read_text(encoding="utf-8").rstrip()}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    return html, (SRC / 'unsungduet.src.css').read_text(encoding='utf-8')


if __name__ == '__main__':
    html, css = build()
    html, css = autogrow.wrap(html), autogrow.css(css, '.ud')
    OUT.mkdir(exist_ok=True)
    (OUT / 'unsungduet.html').write_text(html, encoding='utf-8')
    (OUT / 'unsungduet.css').write_text(css, encoding='utf-8')
    print('wrote', OUT / 'unsungduet.html', OUT / 'unsungduet.css')
