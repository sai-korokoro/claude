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
# 특기 리스트: (속성 키, 영역, 2~12 특기). 순서 = 룰북 특기 리스트 (별 → 어둠)
DOMAINS = [
    ('star', '별', ['황금', '대지', '숲', '길', '바다', '정적', '비', '폭풍', '태양', '천공', '이계']),
    ('beast', '짐승', ['살', '벌레', '꽃', '피', '비늘', '혼돈', '이빨', '외침', '분노', '날개', '에로스']),
    ('force', '힘', ['중력', '바람', '흐름', '물', '파문', '자유', '충격', '우레', '불', '빛', '원환']),
    ('song', '노래', ['이야기', '선율', '눈물', '이별', '미소', '마음', '승리', '사랑', '정열', '치유', '시간']),
    ('dream', '꿈', ['추억', '수수께끼', '거짓', '불안', '잠', '우연', '환각', '광기', '기도', '희망', '미래']),
    ('dark', '어둠', ['심연', '부패', '배신', '방황', '나태', '왜곡', '불행', '바보', '악의', '절망', '죽음'])]
# 영역 테마색 (채팅 카드 더블릿 색과 같음) · 다크 모드에서 눈이 보이게 밝힌 색 (노래 · 어둠은 따로 처리)
DOM_COL = ['#2e7d32', '#c62828', '#1565c0', '#ffffff', '#6a1b9a', '#141414']
DOM_LIT = {1: '#66bb6a', 2: '#ef5350', 3: '#64b5f6', 5: '#ba68c8'}


def gap(g):
    """갭 g = g 번째 영역 왼쪽 (0 = 별 왼쪽). 손으로 칠하지 않고, 머리줄에서 고른 자기 영역 양옆이 칠해진다
    (별 → 별 왼쪽 · 오른쪽, 어둠 → 어둠 왼쪽 · 별 왼쪽 — 룰북 1.09.01). 줄마다 같은 거울이라 위아래로 이어져 보인다."""
    return f'<span class="gap"><input type="hidden" class="gv" name="attr_gap_{g}" value="0"><span></span></span>'


def skills():
    """특기 리스트 66칸: 머리줄(모서리 · 갭 · 영역 …) + 11줄(번호 · 갭 · 칸 …).
    칸 = 습득 체크(이름에 동그라미) · 불운 체크(불운 수가 있을 때 고르기, 체크되면 「불」) · 이름(판정) · 목표치.
    _f = 워커가 쓰는 표시 깃발 (j = 원형이 가진 특기 · s = 예행자 소양의 특기 · m = 장서 수정이 붙은 목표치)."""
    # 머리줄 영역 이름 = 자기 영역 고르기 (룰북 1.09.01 「분야의 마크에 ○」 — 이름 앞 마름모 주사위를 영역 색으로 채움).
    # 단추(act_dom1~6)라 다시 누르면 해제 — 워커가 own_dom 을 바꾸고, 칠하기는 .mg 앞 거울 t-dom 으로
    out = ['<div class="no"></div>'
           + ''.join(gap(i) + f'<button type="action" class="fh k{i + 1}" name="act_dom{i + 1}" title="자기 영역으로 (다시 누르면 해제)"><span class="scr">상흔</span><span class="dd"></span><span class="dn">{name}</span></button>'
                     for i, (_, name, _) in enumerate(DOMAINS))]
    for r in range(2, 13):
        line = f'<div class="no">{r}</div>'
        for i, (key, _, names) in enumerate(DOMAINS):
            n, a = names[r - 2], f'sk_{key}{r}'
            line += gap(i) + (
                f'<div class="cl d{i + 1}"><input type="checkbox" class="own" name="attr_{a}_got" value="1" title="{n} 습득">'
                f'<input type="checkbox" class="mis" name="attr_{a}_mis" value="1" title="{n} 불운"><span class="mb">불</span><span class="bgk"></span>'
                f'<input type="hidden" class="sf" name="attr_{a}_f" value="">'
                f'<button type="action" class="n" name="act_r{key}{r}" title="{n} 판정"><span>{n}</span></button>'
                f'<span class="tn" name="attr_{a}_t"></span></div>')
        out.append(line)
    return '\n'.join(out)


MP_SLOTS = 20          # 마름모 칸 상한 (최대 ≤ 10 → 10칸, 그 위 → 20칸)


def diamonds(key, label):
    """마름모 20칸 한 묶음 (세로 10 · 넘치면 옆 줄). 숨은 거울 _slots(10 · 20) · _fill(칠할 칸 수, 0~20)은 워커가 맞춘다.
    찬 마름모를 누르면 그 칸부터 비우고, 빈 마름모를 누르면 그 칸까지 채운다 (단추 act_<key>d1~20)."""
    return (f'<span class="vdm"><input type="hidden" class="ms" name="attr_{key}_slots" value="10"><input type="hidden" class="mf" name="attr_{key}_fill" value="0">'
            + ''.join(f'<button type="action" class="dm" name="act_{key}d{k}" title="{label} {k}"></button>' for k in range(1, MP_SLOTS + 1)) + '</span>')


def mana():
    """마력 · 일시적 마력 세로 띠 (특기 리스트 높이, 두 띠 폭 · 마름모 높이 같음). 마력 결정 🎲 · 특약 표시 · 현재 / 최대 + 아래 PL 상자 | 일시적 마력 · 현재 + 아래 공적점 · 마화 상자.
    일시적 마력 띠는 숫자 칸이 짧은 만큼 아래 상자가 길다 (두 띠의 마름모 높이를 맞춤 — CSS .vt · .pm2)."""
    num = lambda name, title: f'<input type="text" class="num" name="attr_{name}" maxlength="2" inputmode="numeric" title="{title}">'
    return ('<div class="vrs">'
            '<div class="vc2"><div class="vr"><span class="vhead"><b class="vl big">마력</b><button type="action" class="dic" name="act_mpreset" title="마력 결정 — 근원력 + 1D6 (채팅에)"></button></span>'
            + diamonds('mp', '마력') +
            '<input type="hidden" class="tkf" name="attr_tyak_show" value="0"><span class="tk" title="특약 — 추가 대미지 2">특약</span>'
            f'<span class="vnum"><small>현재</small>{num("mp", "마력 현재치")}<span class="vlo"><small>최대</small>{num("mp_max", "마력 최대치")}</span></span></div>'
            '<div class="pmx"><label class="pmb"><small>PL</small><input type="text" class="pl" name="attr_player" title="플레이어"></label></div></div>'
            '<div class="vc2"><div class="vr vt"><span class="vhead"><b class="vl">일시적<br>마력</b></span>' + diamonds('tmp', '일시적 마력') +
            f'<span class="vnum"><small>현재</small>{num("mp_tmp", "일시적 마력")}</span></div>'
            '<div class="pmx pm2"><label class="pmb"><small>공적점</small><input type="text" class="num" name="attr_merit" maxlength="4" inputmode="numeric" title="공적점"></label>'
            '<label class="pmb"><small>마화</small><input type="text" class="num" name="attr_kaika" maxlength="3" inputmode="numeric" title="마화"></label></div></div>'
            '</div>')


def dm_css():
    """마름모: 칠할 칸 수만큼 칠하기 · 10칸일 때 11~20 숨김 (킬데스 · 사무라이 블레이드의 채움 규칙)."""
    out = [f'.mg .vdm .mf[value="{v}"] ~ button[type=action].dm:nth-of-type(-n+{v}){{background:var(--ink)}}' for v in range(1, MP_SLOTS + 1)]
    out.append('.mg .vdm .ms[value="10"] ~ button[type=action].dm:nth-of-type(n+11){display:none}')
    return '\n'.join(out)


# 주사위 눈 자리 (x%, y%) — 1~6
PIPS = {1: [(50, 50)], 2: [(29, 29), (71, 71)], 3: [(26, 26), (50, 50), (74, 74)],
        4: [(29, 29), (71, 29), (29, 71), (71, 71)], 5: [(27, 27), (73, 27), (50, 50), (27, 73), (73, 73)],
        6: [(29, 23), (29, 50), (29, 77), (71, 23), (71, 50), (71, 77)]}


def pips(n, c, r=11, ring=None):
    """주사위 눈 n 개 (배경 그림). ring = 흰 눈 둘레 색 (흰 바탕에서도 보이게)."""
    r = r * 1.45 if n == 1 else r
    stop = f'{c} 0 45%,{ring} 58% 82%,transparent 100%' if ring else f'{c} 0 70%,transparent 100%'
    return ','.join(f'radial-gradient(ellipse {r}% {r}% at {x}% {y}%,{stop})' for x, y in PIPS[n])


def own_css():
    """자기 영역: 머리줄 마름모(고르면 영역 색으로 채움) · 시트의 주사위 단추 눈 = 그 영역 색 · 그 영역 눈 수 (별 1 … 어둠 6)."""
    out = []
    for n in range(1, 7):
        col, eye = DOM_COL[n - 1], '#141414' if n == 4 else '#ffffff'
        out.append(f'.mg .fh.k{n} .dd{{background:{pips(n, "var(--paper)")}}}')
        out.append(f'.t-dom[value="{n}"] ~ .mg .fh.k{n} .dd{{background:{pips(n, eye)},{col};opacity:1}}')
        die = f'.t-dom[value="{n}"] ~ .mg .dice,.t-dom[value="{n}"] ~ .mg button[type=action].dic'
        p = pips(n, '#ffffff', 14, '#8a8a8a') if n == 4 else pips(n, 'var(--ink)' if n == 6 else col)
        out.append(f'{die}{{background:{p};border-color:var(--ink)}}')
        if n in DOM_LIT:
            out.append(','.join(f'.sheet-darkmode {x}' for x in die.split(',')) + f'{{background:{pips(n, DOM_LIT[n])}}}')
    return '\n'.join(out)


ANCHORS = 10           # 관계 줄 수 (목업처럼 고정)
TYPE3 = [('summon', '소환'), ('spell', '주문'), ('equip', '장비')]


def anchors():
    """관계 10줄: 운명의 힘 체크 · 앵커 이름 · 운명 · 속성 / 💬 · 설정 / (유물이면) 욕구.
    _k = 워커가 쓰는 줄 갈래 (scar 상흔 — 운명 · 속성 굵게 · relic 유물 — 욕구 줄 · item 아이템)."""
    out = []
    for i in range(1, ANCHORS + 1):
        a = f'anc{i}'
        out.append(
            f'<div class="ar"><input type="hidden" class="ak" name="attr_{a}_k" value="">'
            f'<div class="a1"><label class="cb"><input type="checkbox" name="attr_{a}_use" value="1" title="운명의 힘을 썼다"><span></span></label>'
            f'<input type="text" class="an" name="attr_{a}_name" title="앵커 이름">'
            f'<input type="text" class="fate" name="attr_{a}_fate" title="운명 (아이템은 소지 개수)">'
            f'<input type="text" class="att" name="attr_{a}_att" title="속성"></div>'
            f'<div class="a2"><button type="action" class="bub r" name="act_anc{i}" title="관계를 채팅에"></button>'
            f'<textarea class="tx" name="attr_{a}_set" title="설정 (아이템은 효과)"></textarea></div>'
            f'<div class="a3"><small>욕구</small><textarea class="tx" name="attr_{a}_want" title="욕구"></textarea></div></div>')
    return '\n'.join(out)


def type_pick():
    """타입: 일반 · 서적경 · 예행자는 「소환·주문·장비」 중 고른 것에 동그라미, 에너미는 좁은 칸이라 드롭다운 (같은 속성)."""
    radios = ('<input type="radio" class="none" name="attr_type" value="" checked>'
              + '<i>&middot;</i>'.join(f'<label class="tyk"><input type="radio" name="attr_type" value="{v}"><span>{n}</span></label>' for v, n in TYPE3))
    sel = ('<select class="tys" name="attr_type" title="타입"><option value="" selected>&mdash;</option>'
           + ''.join(f'<option value="{v}">{n}</option>' for v, n in TYPE3) + '</select>')
    return f'<span class="ty">{radios}{sel}</span>'


def spell_row(charge):
    """장서 · 에너미 마법 한 칸 (charge=True: 단장 · 충전 · 에이드) / 예행자 장서 (charge=False).
    왼쪽 홈: 판정 🎲(배지 — 괴완 · 환기 「3」, 압창 · 마술 언어 「+1」) 또는 장비 💬 · 봉 · 주구 영창 체크. 본문: 이름 줄 · 효과 · 주구(🖼 그림 주소) · 썸네일.
    줄 앞의 숨은 칸(타입 · 판정/말풍선 · 봉 · 주구 영창 · 그림 주소 열림 · 그림)은 형제 선택자용."""
    head = ('<input type="hidden" class="tyv" name="attr_type" value="">'
            '<input type="hidden" class="mdv" name="attr_mode" value="roll">'
            '<input type="checkbox" class="slc" name="attr_seal" value="1" title="봉인 — 【마력】 2점을 써야 사용">'
            '<input type="checkbox" class="jgc" name="attr_jgd" value="1" title="주구 영창 (쓰면 체크)">'
            '<input type="checkbox" class="uoc" name="attr_imgopen" value="1" title="그림 주소 열기 · 닫기">'
            '<input type="hidden" class="imv" name="attr_img" value="">')
    gut = ('<span class="g1"><button type="action" class="dic" name="act_roll" title="판정"></button>'
           '<input type="hidden" class="bv" name="attr_badge" value=""><span class="bdg" name="attr_badge"></span>'
           '<button type="action" class="bub r eq" name="act_say" title="효과를 채팅에"></button></span>')
    dan = ('<span class="dcell"><input type="hidden" class="dnv" name="attr_dan" value=""><input type="hidden" class="dov" name="attr_dan_off" value="0"><span class="dtag">'
           '<input type="text" class="num" name="attr_dan" maxlength="2" inputmode="numeric" title="단장 번호"><span class="dnm" name="attr_dan_name"></span></span></span>') if charge else ''
    chg = ('<span class="chg"><input type="hidden" class="cv" name="attr_charge" value="0"><input type="hidden" class="ncv" name="attr_nochg" value="0">'
           + ''.join(f'<button type="action" class="cc" name="act_c{k}" title="충전 {k}"></button>' for k in range(1, 8))
           + '<button type="action" class="aid" name="act_aid" title="에이드 — 충전 마소 1점을 【마력】으로"></button><span class="inf">&infin; 무한</span></span>') if charge else ''
    return (f'<div class="mi">{head}{gut}'
            f'<div class="m1">{dan}<textarea class="tx" name="attr_name" title="마법 이름"></textarea>{type_pick()}'
            '<input type="text" class="c" name="attr_skill" title="지정특기"><input type="text" class="c" name="attr_cost" title="코스트">'
            f'<input type="text" class="c" name="attr_target" title="목표">{chg}</div>'
            '<span class="slb">봉</span><span class="jgb"></span>'
            '<div class="bx be"><textarea class="tx" name="attr_eff" title="효과"></textarea></div>'
            '<div class="bx jgr"><textarea class="tx" name="attr_jg" title="주구"></textarea><span class="uim"></span></div>'
            '<input type="text" class="url" name="attr_img" title="그림 주소 (http…)">'
            '<img class="th" name="attr_img" alt=""></div>')


def trait_row():
    """소양 (예행자): 🎲 | 속성 · 설정 · 설정 강도 · 특기 · 조력 / □ 사용 불능 | 효과. 사용 불능이면 줄이 흐려지고 특기도 못 씀."""
    return ('<div class="mi sy"><input type="hidden" class="tov" name="attr_off" value="0"><span class="g1"><button type="action" class="dic" name="act_roll" title="특기로 판정"></button></span>'
            '<div class="m1"><input type="text" class="c" name="attr_att" title="속성"><textarea class="tx" name="attr_set" title="설정"></textarea>'
            '<input type="text" class="c" name="attr_str" title="설정 강도"><input type="text" class="c" name="attr_skill" title="특기"><input type="text" class="c" name="attr_help" title="조력"></div>'
            '<label class="cb tu" title="사용 불능 — 이 소양과 그 특기를 쓸 수 없음"><input type="checkbox" name="attr_off" value="1"><span></span></label>'
            '<div class="bx be"><textarea class="tx" name="attr_eff" title="효과"></textarea></div></div>')


def leader_row():
    """단장 (에너미): 번호(자동) · 이름 · 마력 · 봉인 / 빙의 대상."""
    return ('<div class="ar ld"><div class="lr1"><span class="no"></span><textarea class="tx" name="attr_name" title="단장 이름"></textarea>'
            '<input type="text" class="num" name="attr_mp" maxlength="3" inputmode="numeric" title="마력">'
            '<label class="cb sq"><input type="checkbox" name="attr_seal" value="1" title="봉인"><span></span></label></div>'
            '<div class="lr2"><small>빙의</small><textarea class="tx" name="attr_host" title="빙의 대상"></textarea></div></div>')


def banner(name, fold=False, cls=''):
    """장식 띠 제목. fold = 에너미에서 단장 · 마법 · 관계를 같이 접고 펴는 띠."""
    if not fold:
        return f'<div class="ban{(" " + cls) if cls else ""}"><b>{name}</b></div>'
    return (f'<label class="ban fd{(" " + cls) if cls else ""}"><input type="checkbox" name="attr_ui_fold" value="1" title="단장 · 마법 · 관계 접기 · 펴기">'
            f'<b>{name}<i class="ao">&#x25BE;</i><i class="ac">&#x25B8;</i></b></label>')


def hdr(cls, cols):
    return f'<div class="hdr {cls}">' + ''.join(f'<span{" class=" + chr(34) + "l" + chr(34) if c.startswith("<") else ""}>{c.lstrip("<")}</span>' for c in cols) + '</div>'


def row3():
    """3단: 단장(에너미) · 관계 | 장서(일반 · 서적경) · 마법(에너미) · 소양 + 장서(예행자)."""
    left = ('<div class="lc3">'
            f'<div class="dan en-only">{banner("단장", True)}{hdr("dh", ["", "<단장 이름 · 빙의 대상", "마력", "봉인"])}'
            f'<div class="fbody"><fieldset class="repeating_leaders">{leader_row()}</fieldset>'
            '<div class="sumr"><span><i class="fl">&#x269C;</i>금서의 마력</span><span><span name="attr_dan_sum_list"></span> <span class="tot" name="attr_dan_sum"></span></span></div></div></div>'
            f'<div class="anc">{banner("관계", True)}{hdr("ah", ["", "<앵커 이름 · 설정", "운명", "속성"])}<div class="fbody">{anchors()}</div></div></div>')
    opt = ('<span class="opt"><label class="wlc" title="장비 마법을 충전 없이 켬"><input type="checkbox" name="attr_opt_easy" value="1"><span class="bx"></span>간이 장비 규칙</label>'
           '<label class="wlc en-only" title="에너미 — 충전 없이 마법을 씀"><input type="checkbox" name="attr_opt_inf" value="1"><span class="bx"></span>무한의 마소</label></span>')
    right = ('<div class="rc3">'
             f'<div class="lib no-ap"><div class="bans">{banner("장서", cls="no-en")}{banner("마법", True, "en-only")}</div>'
             + hdr('lh no-en', ['', '<마법 이름', '타입', '지정특기', '코스트', '목표', '<충전'])
             + hdr('lh en-only', ['', '<단장', '<마법 이름', '타입', '지정특기', '코스트', '목표', '<충전'])
             + f'<div class="fbody"><fieldset class="repeating_spells">{spell_row(True)}</fieldset>{opt}</div></div>'
             f'<div class="ycol ap-only"><div class="sy">{banner("소양")}{hdr("sh", ["", "속성", "<설정", "설정 강도", "특기", "조력"])}'
             f'<fieldset class="repeating_traits">{trait_row()}</fieldset></div>'
             f'<div class="yl">{banner("장서")}{hdr("yh", ["", "<마법 이름", "타입", "지정특기", "코스트", "목표"])}'
             f'<fieldset class="repeating_yspells">{spell_row(False)}</fieldset></div></div></div>')
    return f'<div class="r3">{left}{right}</div>'


def chg_css():
    """충전 동그라미 7개: 충전 수만큼 칠하기 · 최종 근원력(src_cap) 밖은 흐리게 · 못 누름. 코스트 「없음」(nochg)이면 모두 흐리게 · 에이드 숨김."""
    out = [f'.mg .chg .cv[value="{v}"] ~ button[type=action].cc:nth-of-type(-n+{v}){{background:var(--ink)}}' for v in range(1, 8)]
    out += [f'.t-src[value="{v}"] ~ .mg .chg button[type=action].cc:nth-of-type(n+{v + 1}){{border-color:var(--faint);background:transparent;pointer-events:none;cursor:default}}' for v in range(0, 7)]
    out.append('.mg .chg .ncv[value="1"] ~ button[type=action].cc{border-color:var(--faint);background:transparent;pointer-events:none;cursor:default}')
    out.append('.mg .chg .ncv[value="1"] ~ button[type=action].aid{display:none}')
    return '\n'.join(out)


# 원형 이펙트: (속성 꼬리, 이름). 블록 = 내구력 ◆ · 부스트 = 🎲 nD6 · 캐스트 = 체크
EFFECTS = [('blk', '블록'), ('add', '추가 대미지'), ('bst', '부스트'), ('cast', '캐스트'), ('ward', '워드'), ('mana', '마나'), ('plus', '플러스'), ('minus', '마이너스'), ('sg', '스펠 가드')]
ARC_STATES = [('0', '미소환'), ('1', '소환중'), ('2', '파괴됨'), ('3', '소멸함')]
HP_MAX = 5                # 블록 내구력 ◆ 상한


def archetype_row():
    """원형 한 줄: 상태 · 상시 · 이름 · 특기(종령은 쉼표로 4개까지) · 레벨 · 이펙트 9종 · 저항 목표치 🎲 · 💬 / 메모.
    워커가 맞추는 칸: hp_n(◆ 수 = 블록, 5까지) · hp_rem(남은 내구력) · res_t(저항 목표치) · res_w(워드로 낮춤) · bst_on."""
    st = '<select class="jst" name="attr_st" title="상태">' + ''.join(f'<option value="{v}"{" selected" if v == "0" else ""}>{n}</option>' for v, n in ARC_STATES) + '</select>'
    num = lambda k, n: f'<input type="text" class="c ef" name="attr_{k}" maxlength="2" inputmode="numeric" title="{n}">'
    hp = ('<span class="jb">' + num('blk', '블록') + '<span class="hp"><input type="hidden" class="hn" name="attr_hp_n" value="0"><input type="hidden" class="hr" name="attr_hp_rem" value="0">'
          + ''.join(f'<button type="action" class="hd" name="act_hp{k}" title="내구력 {k} — 누르면 대미지 · 회복"></button>' for k in range(1, HP_MAX + 1)) + '</span></span>')
    boost = ('<span class="jbo">' + num('bst', '부스트') + '<input type="hidden" class="bo" name="attr_bst_on" value="0">'
             '<button type="action" class="dic" name="act_boost" title="부스트 — nD6"></button></span>')
    cast = '<span class="c"><label class="cb"><input type="checkbox" name="attr_cast" value="1" title="캐스트"><span></span></label></span>'
    effs = ''.join(hp if k == 'blk' else boost if k == 'bst' else cast if k == 'cast' else num(k, n) for k, n in EFFECTS)
    return ('<div class="jr"><input type="hidden" class="stv" name="attr_st" value="0">' + st
            + '<span class="c"><label class="cb"><input type="checkbox" name="attr_perm" value="1" title="상시 — 탈것 · 선도자처럼 드라마 장면에도 데리고 다님"><span></span></label></span>'
            '<textarea class="tx" name="attr_name" title="원형 이름"></textarea>'
            '<input type="text" name="attr_skill" title="특기 (종령은 쉼표로 여러 개)"><input type="text" name="attr_lv" maxlength="2" title="레벨">'
            + effs +
            '<span class="jrs"><input type="hidden" class="rv" name="attr_res_t" value=""><input type="hidden" class="rw" name="attr_res_w" value="0">'
            '<span class="rtv" name="attr_res_t"></span><button type="action" class="dic" name="act_resist" title="저항 — 주문의 지정특기에 대해 2D6"></button><span class="rn">&mdash;</span></span>'
            '<button type="action" class="bub" name="act_spec" title="원형 스펙을 채팅에"></button>'
            '<div class="jm"><textarea class="tx" name="attr_memo" title="메모 (탈것 · 선도자 등)"></textarea></div></div>')


def archetypes():
    """원형 관리 칸 (로고 아래 「원형 관리」로 펴고 접음): 이중선 · 오망성 원진 배경 · 사역 칸 · 주문의 지정특기 · 머리줄 · 반복 줄."""
    cols = ['상태', '상시', '<원형', '특기', '레벨', '블록', '추가', '부스트', '캐스트', '워드', '마나', '플러스', '마이너스', '스펠', '저항', '']
    return ('<section class="jk"><div class="jkrule"></div>'
            '<div class="jkh"><span class="jkslot"><input type="hidden" class="jon" name="attr_jk_on" value="0"><input type="hidden" class="jsrc" name="attr_src_cap" value="0">'
            + '<i></i>' * 7 + '</span><span class="jkc"><input type="hidden" class="jov" name="attr_jk_over" value="0">사역 <span class="n jn1" name="attr_jk_on"></span> / 근원력 <span class="n" name="attr_src_cap"></span></span>'
            '<label class="jkr">주문의 지정특기<input type="text" name="attr_jk_sp" title="저항할 주문의 지정특기"></label></div>'
            + hdr('jh', cols) +
            f'<fieldset class="repeating_archetypes">{archetype_row()}</fieldset></section>')


def arc_css():
    """원형: 사역 칸 7개(소환중 수만큼 칠함 · 근원력 밖은 흐리게, 넘치면 빨강) · 내구력 ◆(블록 수만큼 보이고 남은 만큼 칠함)."""
    out = [f'.mg .jkslot .jon[value="{v}"] ~ i:nth-of-type(-n+{v}){{background:var(--ink)}}' for v in range(1, 8)]
    out += [f'.mg .jkslot .jsrc[value="{v}"] ~ i:nth-of-type(n+{v + 1}){{border-color:var(--faint)}}' for v in range(0, 7)]
    out += [f'.mg .jkslot .jon[value="{a}"] ~ .jsrc[value="{v}"] ~ i:nth-of-type(n+{v + 1}):nth-of-type(-n+{a}){{background:var(--red);border-color:var(--red)}}' for v in range(0, 7) for a in range(v + 1, 8)]
    out += [f'.mg .hp .hn[value="{v}"] ~ button[type=action].hd:nth-of-type(n+{v + 1}){{display:none}}' for v in range(0, HP_MAX)]
    out += [f'.mg .hp .hr[value="{v}"] ~ button[type=action].hd:nth-of-type(-n+{v}){{background:var(--ink)}}' for v in range(1, HP_MAX + 1)]
    return '\n'.join(out)


def fold_banner(name, attr):
    """접고 펴는 장식 띠 (배경 · 시나리오 · NPC 관리 · 핸드아웃). 접힘 = 1, 거울은 .mg 앞 (t-<attr>)."""
    return (f'<label class="ban fs"><input type="checkbox" name="attr_{attr}" value="1" title="접기 · 펴기">'
            f'<b>{name}<i class="ao">&#x25BE;</i><i class="ac">&#x25B8;</i></b></label>')


def qfield(label, key, hint='', say='', tall=False):
    """배경 항목: ⚜이름 (힌트) / 글. 채팅 카드가 있는 항목(say = 단추 이름 — 진정한 모습 · 주권)만 🖼 그림 주소 열기 · 💬 채팅에 / (열면) 그림 주소.
    혼의 특기 · 진정한 모습의 글은 본 시트 카드(혼의 특기 판정 · 진정한 모습 💬) 아래에 붙는다."""
    if not say:
        return (f'<div class="q{" tl" if tall else ""}"><b><i class="fl">&#x269C;</i>{label}</b>{f"<small>{hint}</small>" if hint else ""}'
                f'<textarea class="tx{" tall" if tall else ""}" name="attr_bg_{key}" title="{label}"></textarea></div>')
    # 🖼 체크칸은 그림 주소 줄보다 앞의 형제(열면 주소 줄이 보이게) — 아이콘 자리에 투명하게 겹친다
    tools = (f'<input type="checkbox" class="qio" name="attr_ui_img_{key}" value="1" title="그림 주소 펴기 · 접기">'
             f'<input type="hidden" class="qiv" name="attr_img_{key}" value=""><span class="qt"><span class="qim"></span>'
             + (f'<button type="action" class="bub" name="act_{say}" title="채팅에 올리기 (글 · 그림)"></button>' if say else '') + '</span>')
    return (f'<div class="q{" tl" if tall else ""}{" sy" if say else ""}">{tools}<b><i class="fl">&#x269C;</i>{label}</b>{f"<small>{hint}</small>" if hint else ""}'
            f'<textarea class="tx{" tall" if tall else ""}" name="attr_bg_{key}" title="{label}"></textarea>'
            f'<input type="text" class="qurl" name="attr_img_{key}" title="{label} 그림 주소 (http…)"></div>')


def portrait():
    return '<div class="por"><img name="attr_character_avatar" alt=""></div>'


def plain(label, name, extra=''):
    return (f'<div class="f pl"><b><i class="fl">&#x269C;</i>{label}</b><textarea class="tx" name="attr_{name}" title="{label}"></textarea>{extra}</div>')


def background():
    """배경 (일반 · 서적경 · 예행자): 일러스트 | 이름 · 마법사로서 / 사회적 신분으로서 | 개인사."""
    right = ('<div class="bgR"><div class="pr2">' + plain('임시 이름', 'character_name') + plain('마법명', 'magic_name') + '</div>'
             + qfield('이름에 대해', 'name', '(유래 등)') + '<div class="qs">마법사로서</div>'
             + qfield('혼의 특기에 대해', 'soul', '(유래 등)') + qfield('진정한 모습에 대해', 'true', '(형상, 유래 등)', 'true')
             + qfield('주권에 대해', 'lord', '(형상, 묘사 등)', 'bglord') + '</div>')
    left2 = ('<div class="lcol2"><div class="qs">사회적 신분으로서</div>'
             + qfield('사회적 신분에 대해', 'social', '(직업이나 신분의 상세 설정)') + qfield('외견에 대해', 'look', '(외견 연령, 패션, 머리 모양 등)')
             + qfield('생활에 대해', 'life', '(일상 생활, 사는 장소 등)') + qfield('기타', 'etc', '') + '</div>')
    right2 = ('<div class="rcol"><div class="qs">개인사</div>' + plain('태어난 시대', 'bg_era')
              + plain('마법사가 된 나이', 'bg_age', '<label class="wlc born"><span>선천적</span><input type="checkbox" name="attr_bg_born" value="1"><span class="bx"></span></label>')
              + qfield('사건', 'event', '(마법사가 된 계기, 자신을 변화시킨 사건 등)', tall=True)
              + qfield('관계자/물건', 'rel', '(관계 깊은 인물, 〈금서〉, 아이템과 어떤 관계인가?)', tall=True) + '</div>')
    return (f'<section class="bsec no-en">{fold_banner("배경", "ui_bgf")}<div class="sbody bgf">'
            f'<div class="bgA">{portrait()}{right}</div><div class="bot">{left2}{right2}</div></div></section>')


NPC_PCS = 4


def npc_row():
    """NPC 한 줄: 🎲(사건표 — 이 NPC 를 목표로) · 이름 · 설정 · 빙의된 단장 · 상태 · PC 마다 감정(속성 · 운명)."""
    pcs = ''.join(f'<span class="pcv"><input type="text" class="pa" name="attr_p{k}a" title="PC {k} 에 대한 속성"><input type="text" class="pn" name="attr_p{k}v" maxlength="2" title="운명"></span>'
                  for k in range(1, NPC_PCS + 1))
    return ('<div class="nr"><span class="g1"><button type="action" class="dic" name="act_ev" title="사건표 — 이 NPC 를 목표로"></button></span>'
            '<textarea class="tx" name="attr_name" title="이름"></textarea><textarea class="tx" name="attr_set" title="설정"></textarea>'
            '<span class="dcell"><input type="hidden" class="dnv" name="attr_dan" value=""><input type="hidden" class="dov" name="attr_dan_off" value="0"><span class="dtag">'
            '<input type="text" class="num" name="attr_dan" maxlength="2" inputmode="numeric" title="빙의된 단장 번호"><span class="dnm" name="attr_dan_name"></span></span></span>'
            f'<input type="text" class="c" name="attr_st" title="상태 (일반 · 권속 …)">{pcs}</div>')


def ho_side(kind):
    """핸드아웃 한 면: f = 개요(흰 바탕) · k = 비밀(짙은 바탕, 열쇠). 이름은 두 면이 같은 칸."""
    lab = '비밀<i class="key"></i>' if kind == 'k' else '개요'
    return (f'<div class="hs {"bk" if kind == "k" else "fr"}"><div class="hfr">'
            f'<button type="action" class="bub" name="act_ho{kind}" title="채팅에 올리기"></button>'
            f'<input type="text" class="tt" name="attr_title" title="핸드아웃 이름"><b class="hl"><i>&#x223D;&#x223D;</i>{lab}<i>&#x223D;&#x223D;</i></b>'
            f'<textarea class="tx hb" name="attr_{"secret" if kind == "k" else "outline"}" title="{"비밀" if kind == "k" else "개요"}"></textarea></div></div>')


def scenario():
    """에너미: 시나리오 (일러스트 | 시나리오 · 리미트 · 메모 둘) · NPC 관리 · 핸드아웃."""
    scn = (f'<section class="ssec en-only">{fold_banner("시나리오", "ui_scn")}<div class="sbody scn"><div class="bgA">{portrait()}'
           '<div class="bgR"><div class="pr2">' + plain('시나리오', 'scn_name') + plain('리미트', 'scn_limit') + '</div>'
           '<div class="q tl"><b><i class="fl">&#x269C;</i>도입 · 줄거리 메모</b><textarea class="tx tall" name="attr_scn_intro" title="도입 · 줄거리 메모"></textarea></div>'
           '<div class="q tl"><b><i class="fl">&#x269C;</i>마스터 장면 · 이벤트 · 클라이맥스 메모</b><textarea class="tx tall" name="attr_scn_master" title="마스터 장면 · 이벤트 · 클라이맥스 메모"></textarea></div>'
           '</div></div></div></section>')
    head = ('<div class="hdr nh"><span></span><span>이름</span><span>설정</span><span>빙의된 단장</span><span>상태</span>'
            + ''.join(f'<span><input type="text" class="pcn" name="attr_npc_pc{k}" title="PC {k} 이름"></span>' for k in range(1, NPC_PCS + 1)) + '</div>')
    npc = (f'<section class="nsec en-only">{fold_banner("NPC 관리", "ui_npc")}<div class="sbody">{head}'
           f'<fieldset class="repeating_npcs">{npc_row()}</fieldset></div></section>')
    ho = (f'<section class="hsec en-only">{fold_banner("핸드아웃", "ui_ho")}<div class="sbody hob">'
          '<fieldset class="repeating_handouts"><input type="hidden" class="hk" name="attr_kind" value="b">'
          f'<div class="hop">{ho_side("k")}{ho_side("f")}</div></fieldset>'
          '<button type="action" class="hadd" name="act_hoaddf" title="앞면(개요)만 있는 핸드아웃 더하기">+앞면만</button>'
          '<button type="action" class="hadd" name="act_hoaddk" title="뒷면(비밀)만 있는 핸드아웃 더하기">+뒷면만</button></div></section>')
    return scn + npc + ho


def skill_foot():
    """특기 리스트 아래 띠: 혼의 특기(예행자는 일상 특기) · 세계 법칙 흉운 공간 · 펌블치 · 스페셜치."""
    num = lambda name, val, title: f'<input type="text" class="num" name="attr_{name}" value="{val}" maxlength="2" inputmode="numeric" title="{title}">'
    return ('<span class="lb2 no-ap">혼의 특기 &#x21AA;</span><input type="text" class="soulin no-ap" name="attr_soul" title="혼의 특기">'
            '<button type="action" class="dic no-ap" name="act_soul" title="혼의 특기로 판정 — 차감 마력만큼 【마력】을 뺌"></button>'
            f'<span class="sc no-ap">차감 마력{num("soul_cost", 1, "차감 마력")}</span>'
            '<span class="lb2 ap-only">일상 특기 &#x21AA;</span><input type="text" class="soulin ap-only" name="attr_daily_skill" title="일상 특기">'
            '<button type="action" class="dic ap-only" name="act_daily" title="일상 특기로 판정"></button>'
            f'<span class="sc ap-only">목표치{num("daily_target", 7, "일상 특기 목표치 (처음 7 · 공적점으로 낮춤)")}</span>'
            '<span class="fsr"><input type="hidden" class="jav" name="attr_join_avail" value="0">'
            '<label class="wlc jn" title="각성 · 천은 — 그 장면 동안 특기를 대신 쓸 때 별 · 어둠이 이어진 것으로"><input type="checkbox" name="attr_join_on" value="1"><span class="bx"></span>별·어둠 잇기</label>'
            f'<span>펌블치{num("fumble_at", 2, "펌블치")}</span><span>스페셜치{num("special_at", 12, "스페셜치")}</span></span>'
            # 카드 안 단추(펌블 표 · 1D6 · 랜덤 특기 판정)가 부르는 숨은 단추
            '<button type="action" class="hid" name="act_d1" title="1D6"></button><button type="action" class="hid" name="act_vroll" title="랜덤 특기로 판정"></button>')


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
    return f'<div class="pr4 w">{rank}{stat("공격력", "atk")}{stat("방어력", "def")}{stat("근원력", "src", False)}</div>'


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


# 세계 법칙: (속성 꼬리, 이름, 효과)
WLAWS = [('unstable', '불안정', '마력 결정 때 주사위 하나 더, 낮은 눈'), ('ill', '흉운 공간', '판정에 실패하면 펌블'),
         ('battle', '전투 활성', '【공격력】 · 【방어력】 +1'), ('sumblk', '소환 저해', '소환 마법 판정 −2'), ('splblk', '주문 저해', '주문 마법 판정 −2')]


def world():
    """상태 밑 세계 법칙 줄: 체크하면 워커가 마력 결정 · 판정 · 능력치 · 마법 판정에 반영."""
    boxes = ''.join(f'<label class="wlc" title="{tip}"><input type="checkbox" name="attr_wl_{k}" value="1"><span class="bx"></span>{n}</label>' for k, n, tip in WLAWS)
    return f'<div class="f w st wlr"><b><i class="fl">&#x269C;</i>세계 법칙</b><span class="conds">{boxes}</span></div>'


def fields():
    """2단 칸 덩어리: 왼쪽 236px(= 관계 폭) · 오른쪽은 장서 칸 시작점부터. 왼쪽 = 인계의 모습 · 오른쪽 = 마법사로서의 모습."""
    return '\n'.join([
        fld('임시 이름', 'character_name'), fld('마법명', 'magic_name'),
        fld('사회적 신분', 'social', 'no-ap'), true_form(),
        fld('일상', 'daily', 'ap-only'), fld('일상 특기', 'daily_skill', 'ap-only', '<small class="dt">목표치</small><input type="text" class="num dtv" name="attr_daily_target" value="7" maxlength="2" inputmode="numeric" title="일상 특기 목표치 (처음 7 · 공적점으로 낮춤)">'),
        pair(('성별', 'gender'), ('연령', 'age')),
        pair(('경력', 'career'), ('기관', 'org'), 'no-book'), pair(('학파', 'school'), ('신조', 'creed'), 'book-only'),
        duty('의무', 'duty', 2, 'pc-only'), duty('의무', 'duty', 1, 'book-only'), duty('불행', 'unhappy', 2, 'ap-only'), duty('메모', 'memo', 2, 'en-only', False),
        fld('특기 사항', 'notes', 'w book-only'),
        stats(), state(), world()])


def logo():
    types = ''.join(f'<option value="{v}"{" selected" if v == "pc" else ""}>{t}</option>' for v, t in TYPES)
    doms = '<option value="" selected>전체</option>' + ''.join(f'<option value="{i + 1}">{name}</option>' for i, (_, name, _) in enumerate(DOMAINS))
    tb = lambda k, n: f'<button type="action" class="tb" name="act_{k}" title="{n} 굴림"><i class="dice"></i>{n}</button>'
    # 랜덤 특기 앞에 영역 고르기 (전체 = 영역도 1D6)
    tables = ''.join(f'<span class="ndl rsl"><select name="attr_rnd_dom" title="랜덤 특기 영역">{doms}</select>{tb(k, n)}</span>' if k == 'rskill' else tb(k, n)
                     for k, n in TABLES)
    nd = ''.join(f'<option value="{n}"{" selected" if n == 2 else ""}>{n}</option>' for n in range(1, 11))
    return ('<span class="tr">마도서대전 TRPG</span><span class="nm">마기카로기아</span><span class="arc"></span>'
            f'<select name="attr_sheet_type" title="시트 종류">{types}</select>'
            f'<div class="rt">{tables}</div>'
            f'<div class="nd"><span class="ndl"><select name="attr_nd_n" title="굴릴 주사위 수">{nd}</select>'
            '<button type="action" class="tb" name="act_nd" title="nD6 굴림"><i class="dice"></i>D6</button>'
            '<button type="action" class="tb" name="act_d66" title="D66 — 주사위 2개, 낮은 눈이 십의 자리">D66</button></span>'
            '<label class="jkt" title="원형 관리 칸 펴기 · 접기"><input type="checkbox" name="attr_ui_jk" value="1"><span><i class="pent"></i>원형 관리</span></label></div>')


def rolltemplate():
    """채팅 카드: 합계 색 갈래(0 보통 · 1~6 더블릿 영역 · 7 황금률) · 더블릿 영역 이름 갈래를 펼친다."""
    t = optional('rolltemplate.html')
    tot = ''.join(f'{{{{#rollTotal() computed::col {c}}}}}<span class="sheet-tot{f" sheet-c{c}" if c else ""}"><small>=</small>{{{{computed::tot}}}}</span>{{{{/rollTotal() computed::col {c}}}}}'
                  for c in range(8))
    dbl = ''.join(f'{{{{#rollTotal() computed::dbl {i}}}}}<span class="sheet-t">더블릿 : {name}</span>{{{{/rollTotal() computed::dbl {i}}}}}'
                  for i, (_, name, _) in enumerate(DOMAINS, 1))
    # 마력 결정 눈 그림: 3×3 점, 1 은 빨간 큰 점, 채택한 눈은 검은 바탕
    pips = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}
    face = lambda n, pick: (f'<span class="sheet-df{" sheet-pick" if pick else ""}{" sheet-one" if n == 1 else ""}">'
                            + ''.join('<i class="sheet-on"></i>' if i in pips[n] else '<i></i>' for i in range(9)) + '</span>')
    faces = ''.join(f'{{{{#rollTotal() computed::f{j} {n + 10 * pk}}}}}{face(n, pk)}{{{{/rollTotal() computed::f{j} {n + 10 * pk}}}}}'
                    for j in (1, 2, 3) for pk in (0, 1) for n in range(1, 7))
    # 주사위 여러 개 쉼표로 (q1~q10)
    dl = '{{#q1}}<div class="sheet-rs"><span class="sheet-d6">{{q1}}</span>' + ''.join(
        f'{{{{#q{k}}}}}<span class="sheet-pl">,</span><span class="sheet-d6">{{{{q{k}}}}}</span>{{{{/q{k}}}}}' for k in range(2, 11)) + '</div>{{/q1}}'
    for key, val in {'TOT': tot, 'DBL': dbl, 'FACES': faces, 'DLIST': dl}.items():
        assert f'<!--@{key}-->' in t, key
        t = t.replace(f'<!--@{key}-->', val)
    return t


def worker():
    """워커에 굴림표 글(src/tables.json — 공식 한국어 규칙 요약본)을 넣는다: /*@TABLES*/ 자리."""
    import json
    t = json.loads((SRC / 'tables.json').read_text(encoding='utf-8'))
    tables = {k: {'title': v['title'], 'dice': v['dice'], 'rows': v['rows']} for k, v in t.items() if not k.startswith('_')}
    w = optional('worker.js')
    assert '/*@TABLES*/' in w
    return w.replace('/*@TABLES*/{}', json.dumps(tables, ensure_ascii=False, separators=(',', ':')))


def optional(name):
    p = SRC / name
    return p.read_text(encoding='utf-8').rstrip() if p.exists() else ''


def build():
    html = (SRC / 'magicalogia.src.html').read_text(encoding='utf-8')
    for key, val in {
        'FIELDS': fields(), 'LOGO': logo(), 'SKILLS': skills(), 'SKILL_FOOT': skill_foot(), 'MANA': mana(), 'ROW3': row3(), 'ARCH': archetypes(), 'BOTTOM': background() + scenario(),
        'ROLLTEMPLATE': rolltemplate(),
        'WORKER': f'<script type="text/worker">\n{worker()}\n</script>',
    }.items():
        mark = f'<!--@{key}-->'
        assert mark in html, mark
        html = html.replace(mark, val)
    css = (SRC / 'magicalogia.src.css').read_text(encoding='utf-8')
    assert '/*@DM*/' in css
    css = css.replace('/*@DM*/', dm_css())
    assert '/*@CHG*/' in css
    css = css.replace('/*@CHG*/', chg_css())
    assert '/*@ARC*/' in css
    css = css.replace('/*@ARC*/', arc_css())
    assert '/*@OWN*/' in css
    css = css.replace('/*@OWN*/', own_css())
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
