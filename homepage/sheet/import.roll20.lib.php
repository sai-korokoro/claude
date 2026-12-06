<?php
/*
 * sheet/import.roll20.lib.php — Roll20 캐릭터 → 홈페이지 시트 값 (룰별 짝표) · 받는 곳은 import.roll20.php
 * ============================================================
 * 올인원 스크립트가 보낸 캐릭터 한 명:
 *   { id, name, avatar, bio, gmnotes, hint, attrs: [[이름, 지금 값, 최대 값], …], order: { 반복구획: [줄 id, …] } }
 * → array('rule' => 틀 키, 'd' => 시트 값(sht 의 data.d 모양) | null)
 *   d 가 null 이면 짝표가 아직 없는 룰 — 원본 보관만 한다(import.roll20.php).
 * 값 모양은 sheet.lib.php 의 sht_norm_value · sht_norm_col 과 같게 만든다.
 *   머리 칸 = 글 · 능력치 = array(k => 수) · 게이지 = array('c' => 지금, 'm' => 최대) · 체크 = 이름 목록
 *   특기 = array('got' => array('열-행'), 'gap' => array('갭 번호'), 'fear' => array(), 'dead' => array()) · 목록 = 줄 배열(_id)
 * [룰 더하기] r20i_mapped_rules 에 키를 넣고 r20i_map 에서 r20i_map_<룰> 로 보낸다. 칸 키는 tpl/<룰>.json 을 보고 맞춘다.
 * [짝표 있는 룰] 블러드문 · 시노비가미 · 인세인 · 마기카로기아(11-18 — 아래 '사이코로 픽션 공통').
 * PHP 5.4 호환 — ?? · 클로저 · [] 배열 안 씀
 * ============================================================ */
if (!defined('_GNUBOARD_')) exit;

/* 속성 목록 → 이름 => array(지금, 최대) (같은 이름이면 뒤의 것) */
function r20i_attrs($char) {
    $A = array();
    if (empty($char['attrs']) || !is_array($char['attrs'])) return $A;
    foreach ($char['attrs'] as $a) {
        if (!is_array($a) || !isset($a[0])) continue;
        $A[(string)$a[0]] = array(isset($a[1]) ? (string)$a[1] : '', isset($a[2]) ? (string)$a[2] : '');
    }
    return $A;
}
function r20i_v($A, $n) { return isset($A[$n]) ? trim($A[$n][0]) : ''; }
function r20i_max($A, $n) { return isset($A[$n]) ? trim($A[$n][1]) : ''; }
/* 수면 수로, 아니면 글 그대로 (빈 값은 '') */
function r20i_num($v) { $v = trim((string)$v); return preg_match('/^-?\d+$/', $v) ? (int)$v : $v; }
function r20i_on($A, $n) { $v = r20i_v($A, $n); return $v !== '' && $v !== '0' && strtolower($v) !== 'off' && strtolower($v) !== 'false'; }

/* 반복 구획의 줄들 — repeating_<구획>_<줄 id>_<칸> → array(array(칸 => 값), …)
   차례는 Roll20 의 _reporder(스크립트가 order 로 보냄) → 그 밖의 줄은 속성 목록에 처음 나온 차례 */
function r20i_rows($A, $sec, $char) {
    $pre = 'repeating_' . strtolower($sec) . '_';
    $rows = array(); $seen = array();
    foreach ($A as $n => $v) {
        $ln = strtolower($n);
        if (strpos($ln, $pre) !== 0) continue;
        $rest = substr($n, strlen($pre));
        /* 줄 id 는 '-' 로 시작하는 20자 안팎 — 첫 '_' 앞까지 */
        $p = strpos($rest, '_');
        if ($p === false) continue;
        $id = strtolower(substr($rest, 0, $p)); $field = substr($rest, $p + 1);
        if (!isset($rows[$id])) { $rows[$id] = array(); $seen[] = $id; }
        $rows[$id][$field] = $v[0];
    }
    $order = array();
    if (!empty($char['order'][$sec]) && is_array($char['order'][$sec])) foreach ($char['order'][$sec] as $id) $order[] = strtolower((string)$id);
    $out = array();
    foreach ($order as $id) if (isset($rows[$id])) { $out[] = $rows[$id]; unset($rows[$id]); }
    foreach ($seen as $id) if (isset($rows[$id])) $out[] = $rows[$id];
    return $out;
}
function r20i_rv($r, $k) { return isset($r[$k]) ? trim((string)$r[$k]) : ''; }
/* 줄이 비었나 (이름 · 효과 다 비면 뺀다) */
function r20i_blank($r, $keys) { foreach ($keys as $k) if (r20i_rv($r, $k) !== '') return false; return true; }

/* ── 룰 알아보기 ──
   1) 시트 칸 이름 (Roll20 은 바꾼 칸만 저장하므로 늘 있지는 않다)
   2) hint = Roll20 방의 시트 이름(예: 'Blood Moon (Korean)') → 틀의 이름 · 별칭 · 리뷰 룰북 약칭(sht_rule_aliases —
      스케줄 · 쓰기 화면의 룰 찾기와 같은 이름들)과 맞춰 본다 (괄호 · 띄어쓰기 · 기호 무시) */
function r20i_norm($s) { $s = preg_replace('/\([^)]*\)|\[[^\]]*\]/u', '', mb_strtolower((string)$s, 'UTF-8')); return preg_replace('/[^\p{L}\p{N}]+/u', '', $s); }
function r20i_detect($A, $hint) {
    foreach ($A as $n => $v) if (preg_match('/^(sk_(soc|head|arm|body|leg|env)\d+|dmg_(brain|heart|armm|legm)|cond_(panic|omen|bleed))$/', $n)) return 'bloodmoon';
    /* 사이코로 픽션 셋 — 그 시트에만 있는 칸(마기카로기아 먼저: '경력' 칸 이름이 시노비가미 '유파' 와 같은 clan 이다) */
    $K = array_change_key_case($A, CASE_LOWER);
    foreach ($K as $n => $v) {
        if (preg_match('/^(magic_[a-f]_field|innerface|bas|soul|temp_mp|magic_\d+_name|repeating_acitems_.+_magic_name)$/', $n)) return 'magicalogia';
    }
    foreach ($K as $n => $v) {
        if (preg_match('/^(ninpo_[a-f]_field|enmiy|conviction|ougi[12]|relation_ougi_\d+|repeating_relation_.+_relation_ougi)$/', $n)) return 'shinobigami';
        if ($n === 'clan' && strpos((string)$v[0], '@{clan') === 0) return 'shinobigami';
    }
    foreach ($K as $n => $v) {
        if (preg_match('/^(heart|san|san_max|isick|mad_count|ins_item\d|[a-f]\d+_fear)$/', $n)) return 'insane';
    }
    $h = r20i_norm($hint);
    if ($h === '') return '';
    /* 시트 이름 — 똑같은 이름 먼저, 없으면 앞머리가 이름인 것('inSANe auto cal' → 인세인 · 'Blood Moon (Korean)' → 블러드문) */
    $pre = '';
    foreach (sht_rules() as $r) {
        $t = sht_tpl($r);
        if (!$t) continue;
        $names = array($r, $t['name']);
        if (!empty($t['aliases']) && is_array($t['aliases'])) $names = array_merge($names, $t['aliases']);
        $names = array_merge($names, array_keys(sht_rule_aliases($t)));
        foreach ($names as $x) {
            $nx = r20i_norm($x);
            if ($nx === $h) return $r;
            if ($pre === '' && strlen($nx) >= 5 && strpos($h, $nx) === 0) $pre = $r;
        }
    }
    if ($pre !== '') return $pre;
    return preg_replace('/[^a-z0-9]/', '', strtolower((string)$hint));
}

/* 짝표가 있는 룰 */
function r20i_mapped_rules() { return array('bloodmoon', 'shinobigami', 'insane', 'magicalogia'); }

/* 룰에 맞는 변환 — 짝표가 없으면 d = null */
function r20i_map($char, $hint) {
    $A = r20i_attrs($char);
    $rule = r20i_detect($A, $hint);
    $d = null;
    if ($rule === 'bloodmoon') $d = r20i_map_bloodmoon($A, $char);
    elseif ($rule === 'shinobigami') $d = r20i_map_shinobigami($A, $char);
    elseif ($rule === 'insane') $d = r20i_map_insane($A, $char);
    elseif ($rule === 'magicalogia') $d = r20i_map_magicalogia($A, $char);
    return array('rule' => $rule, 'd' => $d);
}

/* 초상: Roll20 캐릭터 그림 (thumb · med → max 로 큰 그림) */
function r20i_img($char) {
    $u = isset($char['avatar']) ? trim((string)$char['avatar']) : '';
    if (!preg_match('#^https?://#i', $u)) return '';
    return preg_replace('#/(thumb|med|original)\.(png|jpe?g|gif|webp)#i', '/max.$2', $u);
}

/* ══ 블러드문 (Roll20 Blood Moon (Korean) 시트 → tpl/bloodmoon.json) ══ */
function r20i_map_bloodmoon($A, $char) {
    $d = array();
    /* 머리 칸 */
    /* 시트 종류(12-06 — 틀이 헌터 · 몬스터 칸을 when 으로 가른다) · 체형·혈통 · 약점 부위 · 헌터 수(몬스터) */
    $d['stype'] = r20i_v($A, 'sheet_type') === 'monster' ? '몬스터' : '헌터';
    $head = array('pl' => 'player', 'sex' => 'sex', 'age' => 'age', 'lv' => 'level', 'exp' => 'exp', 'intro' => 'intro_type', 'race' => 'race', 'org' => 'org',
                  'body' => 'body_type', 'weak' => 'weak_part', 'hunters' => 'hunters');
    foreach ($head as $k => $n) { $v = r20i_v($A, $n); if ($v !== '') $d[$k] = ($k === 'lv' || $k === 'exp' || $k === 'hunters') ? r20i_num($v) : $v; }
    $w = array_filter(array(r20i_v($A, 'weapon1'), r20i_v($A, 'weapon2')), 'strlen');
    if ($w) $d['weapon'] = implode(' / ', $w);
    $img = r20i_img($char);
    if ($img !== '') $d['img'] = $img;
    /* 특성치 */
    $tr = array();
    foreach (array('atk' => 'attack', 'hit' => 'strike', 'def' => 'defense', 'act' => 'action') as $k => $n) { $v = r20i_v($A, $n); if ($v !== '') $tr[$k] = r20i_num($v); }
    if ($tr) $d['traits'] = $tr;
    /* 게이지 — 최대가 시트에 없으면 틀의 최대(값이 더 크면 값) */
    $dur = r20i_v($A, 'durability');
    if ($dur !== '' && preg_match('/^\d+$/', $dur)) $d['dur'] = array('c' => (int)$dur, 'm' => (int)$dur);
    $g = array('calm' => array('reserve', 6), 'blood' => array('blood', 6), 'tension' => array('tension', 30), 'mad' => array('madness', 10));
    foreach ($g as $k => $x) {
        $v = r20i_v($A, $x[0]);
        if ($v === '' || !preg_match('/^\d+$/', $v)) continue;
        $d[$k] = array('c' => (int)$v, 'm' => max($x[1], (int)$v));
    }
    $pa = 0;
    foreach (array('passion1', 'passion2', 'passion3') as $n) if (r20i_on($A, $n)) $pa++;
    $d['passion'] = array('c' => $pa, 'm' => 3);
    /* 변조 · 부위 대미지 */
    $cond = array(); $cm = array('cond_panic' => '공황', 'cond_omen' => '불길', 'cond_bleed' => '유혈', 'cond_bind' => '포박', 'cond_wound' => '중상', 'cond_hinder' => '방해');
    foreach ($cm as $n => $l) if (r20i_on($A, $n)) $cond[] = $l;
    $d['cond'] = $cond;
    $parts = array(); $pm = array('dmg_brain' => '뇌', 'dmg_armm' => '주팔', 'dmg_legm' => '주다리', 'dmg_digest' => '소화기', 'dmg_sense' => '감각기', 'dmg_mouth' => '입',
        'dmg_breath' => '호흡기', 'dmg_lego' => '반대다리', 'dmg_armo' => '반대팔', 'dmg_heart' => '심장', 'dmg_conf' => '자신감', 'dmg_status' => '지위', 'dmg_daily' => '일상', 'dmg_contact' => '인맥', 'dmg_retreat' => '퇴로');
    foreach ($pm as $n => $l) if (r20i_on($A, $n)) $parts[] = $l;
    $d['parts'] = $parts;
    /* 특기: sk_<분야><2~12> → '열-행' (열 = 사회 · 머리 · 팔 · 동체 · 다리 · 환경 차례, 행 = 2 부터 0 — sheet.js 의 c + '-' + r) · 갭 A~E → 0~4 (틀 gapLabels 차례) */
    $got = array();
    foreach (array('soc', 'head', 'arm', 'body', 'leg', 'env') as $c => $cat)
        for ($r = 2; $r <= 12; $r++) if (r20i_on($A, 'sk_' . $cat . $r)) $got[] = $c . '-' . ($r - 2);
    $gap = array();
    foreach (array('a', 'b', 'c', 'd', 'e') as $i => $x) if (r20i_on($A, 'gap_' . $x)) $gap[] = (string)$i;
    $d['sk'] = array('got' => $got, 'fear' => array(), 'gap' => $gap, 'dead' => array());
    /* 어빌리티 — 개요(flavor)는 개요 칸(desc — 틀의 eff2) · Lv 는 Lv 칸 (12-06) */
    $ab = array();
    foreach (r20i_rows($A, 'abilities', $char) as $r) {
        if (r20i_blank($r, array('name', 'effect', 'flavor'))) continue;
        $ab[] = array('_id' => sht_uid(), 'name' => r20i_rv($r, 'name'), 'group' => r20i_rv($r, 'group'), 'type' => r20i_rv($r, 'type'),
            'lv' => r20i_num(r20i_rv($r, 'lv')), 'cost' => r20i_rv($r, 'cost'), 'skill' => r20i_rv($r, 'skill'), 'eff' => r20i_rv($r, 'effect'), 'desc' => r20i_rv($r, 'flavor'));
    }
    $d['abil'] = $ab;
    /* 아이템 — 개요(flavor, Roll20 시트 12-06 판)는 개요 칸(desc) */
    $it = array();
    foreach (r20i_rows($A, 'items', $char) as $r) {
        if (r20i_blank($r, array('name', 'effect', 'flavor'))) continue;
        $row = array('_id' => sht_uid(), 'name' => r20i_rv($r, 'name'), 'kind' => r20i_rv($r, 'kind'), 'eff' => r20i_rv($r, 'effect'), 'desc' => r20i_rv($r, 'flavor'));
        if (r20i_rv($r, 'count') !== '') $row['n'] = r20i_num(r20i_rv($r, 'count'));
        $it[] = $row;
    }
    $d['items'] = $it;
    /* 행복&배덕 · 지배력(몬스터) — 구분 칸 · 설명 칸(desc)이 생겼다 (12-06) */
    $hp = array();
    foreach (r20i_rows($A, 'happiness', $char) as $r) {
        if (r20i_blank($r, array('name'))) continue;
        $hp[] = array('_id' => sht_uid(), 'kind' => r20i_rv($r, 'kind') === '배덕' ? '배덕' : '행복', 'name' => r20i_rv($r, 'name'), 'link' => r20i_rv($r, 'link'),
            'power' => r20i_num(r20i_rv($r, 'power')), 'desc' => r20i_rv($r, 'flavor'));
    }
    $d['happy'] = $hp;
    $dm = array();
    foreach (r20i_rows($A, 'dominance', $char) as $r) {
        if (r20i_blank($r, array('name'))) continue;
        $dm[] = array('_id' => sht_uid(), 'name' => r20i_rv($r, 'name'), 'link' => r20i_rv($r, 'link'), 'power' => r20i_num(r20i_rv($r, 'power')), 'desc' => r20i_rv($r, 'flavor'));
    }
    $d['dom'] = $dm;
    /* 관계 */
    $rel = array();
    foreach (r20i_rows($A, 'relations', $char) as $r) {
        if (r20i_blank($r, array('name'))) continue;
        $rel[] = array('_id' => sht_uid(), 'name' => r20i_rv($r, 'name'), 'attr' => r20i_rv($r, 'attr'), 'depth' => r20i_num(r20i_rv($r, 'depth')), 'desc' => r20i_rv($r, 'flavor'));
    }
    $d['rel'] = $rel;
    /* 팔로워(몬스터) — 특수능력 · 어빌리티 1~3(한 줄에 하나: 이름 · 그룹 · 타입 · 코스트 · 지정특기 — 효과) (12-06) */
    $fw = array();
    foreach (r20i_rows($A, 'followers', $char) as $r) {
        if (r20i_blank($r, array('name', 'kind'))) continue;
        $ls = array();
        for ($i = 1; $i <= 3; $i++) {
            $p = 'ab' . $i . '_';
            if (r20i_rv($r, $p . 'name') === '') continue;
            $meta = implode(' · ', array_filter(array(r20i_rv($r, $p . 'name'), r20i_rv($r, $p . 'group'), r20i_rv($r, $p . 'type'), r20i_rv($r, $p . 'cost'), r20i_rv($r, $p . 'skill')), 'strlen'));
            $ls[] = $meta . (r20i_rv($r, $p . 'effect') !== '' ? ' — ' . r20i_rv($r, $p . 'effect') : '');
        }
        $fw[] = array('_id' => sht_uid(), 'name' => r20i_rv($r, 'name'), 'kind' => r20i_rv($r, 'kind'), 'lv' => r20i_num(r20i_rv($r, 'lv')), 'tn' => r20i_num(r20i_rv($r, 'tn')),
            'hp' => r20i_num(r20i_rv($r, 'hp')), 'item' => r20i_rv($r, 'item'), 'dead' => r20i_on(array('x' => array(r20i_rv($r, 'dead'), '')), 'x') ? 1 : 0,
            'special' => r20i_rv($r, 'special'), 'abils' => implode("\n", $ls));
    }
    $d['fol'] = $fw;
    /* 스토리 · 비밀 · 메모 (체형·혈통 · 약점 부위는 칸이 생겨 메모에 안 붙인다 — 12-06) */
    foreach (array('story' => 'story', 'secret' => 'secret', 'memo' => 'memo') as $k => $n) if (r20i_v($A, $n) !== '') $d[$k] = r20i_v($A, $n);
    return $d;
}

/* ══ 사이코로 픽션 공통 — 시노비가미 · 인세인 · 마기카로기아 (11-18) ════════════════════
 * [시트] Roll20 공개 시트(github Roll20/roll20-character-sheets) 「Shinobi_Gami_Chinese_Traditional」 · 「inSANe auto cal」 · 「Magica_Logia」.
 *   올인원 자동완성이 쓰는 칸 이름(Ninpo_ · Magic_ · Clan · skillTarget · Recite)과 같은 시트다. 칸 이름은 그 HTML 에서 읽었다(지어낸 것 없음).
 * [대소문자] Roll20 은 칸 이름의 대소문자를 가리지 않는다 — 여기서는 소문자로 맞춰 찾는다(r20i_lc · r20i_rows_lc).
 * [기본값] Roll20 은 바꾼 칸만 저장한다 — 고정 줄에 기본값이 박힌 칸(인세인 기본공격 · 전장이동, 마기카로기아 긴급 소환)은 없으면 시트에 보이는 기본값으로.
 * [@{열쇠}] 고르는 칸(유파 · 타입 · 지정특기 · 분야)은 '@{열쇠}' 로 저장된다 — 특기는 특기표 자리(아래 R20I_SK_*)로 홈페이지 틀의 특기 이름,
 *   분야는 틀의 heads, 그 밖은 Roll20 한국어 번역(ko.json)에서 옮긴 말(r20i_word).
 * [특기표] 습득 = <열><줄> 체크(A2 ~ F12, 열 A ~ F = 틀 heads 차례 · 줄 2 ~ 12 = 0 ~ 10). 갭 = Z · A ~ E 체크 —
 *   Z 는 첫 분야 왼쪽(틀 갭 5), A ~ E 는 분야 2 ~ 6 의 왼쪽(틀 갭 0 ~ 4 — sheet.js 갭 번호 g = 분야 g 와 g+1 사이).
 *   못 쓰게 된 분야(시노비가미 소실 · 마기카로기아 봉인) = <Ninpo|Magic>_<열>_Field 값에 '(lost)'. 인세인 공포심 = <열><줄>_fear 숨은 칸('-2').
 * [틀에 칸이 없는 값] PL · 캐릭터 배경 · 변조 · 공적점(인세인) 같은 것은 메모 맨 앞에(블러드문과 같게). 원본은 data/sheet_r20/ 에 그대로 남는다. */
function r20i_lc($A) { $L = array(); foreach ($A as $n => $v) $L[strtolower($n)] = $v; return $L; }
function r20i_g($L, $n) { $n = strtolower($n); return isset($L[$n]) ? trim(str_replace("\r", '', (string)$L[$n][0])) : ''; }
function r20i_gm($L, $n) { $n = strtolower($n); return isset($L[$n]) ? trim((string)$L[$n][1]) : ''; }
function r20i_onl($L, $n) { $v = strtolower(r20i_g($L, $n)); return $v !== '' && $v !== '0' && $v !== 'off' && $v !== 'false'; }
/* '@{열쇠}' → 열쇠, 아니면 '' */
function r20i_ref($v) { return preg_match('/^@\{([^}]+)\}$/', trim((string)$v), $m) ? $m[1] : ''; }
/* 손으로 적는 표시 칸(시노비가미 인물란의 거처 · 비밀 · 오의) — ○ · O · v · 1 · 예 … 는 켬, × · X · - · 빈 칸은 끔 */
function r20i_mark($v) {
    $v = mb_strtolower(trim((string)$v), 'UTF-8');
    if ($v === '') return false;
    if (in_array($v, array('×', 'x', '-', '−', '0', 'no', 'n', 'false', '아니오', '없음', '無'), true)) return false;
    return true;
}
/* 반복 줄 — 칸 이름을 소문자로 */
function r20i_rows_lc($A, $sec, $char) {
    $out = array();
    foreach (r20i_rows($A, $sec, $char) as $r) { $x = array(); foreach ($r as $k => $v) $x[strtolower($k)] = trim(str_replace("\r", '', (string)$v)); $out[] = $x; }
    return $out;
}
/* 고정 줄 01 … $n — $map = array(키 => 'Ninpo_%s_Name' 꼴). 저장된 칸이 하나라도 있거나 기본값이 있는 줄만.
   $defs = array(줄 번호 => array(키 => 기본값)) */
function r20i_fixed($L, $n, $map, $defs = array()) {
    $out = array();
    for ($i = 1; $i <= $n; $i++) {
        $no = sprintf('%02d', $i); $row = array(); $any = false;
        foreach ($map as $k => $fmt) {
            $nm = strtolower(sprintf($fmt, $no));
            if (isset($L[$nm])) { $row[$k] = trim(str_replace("\r", '', (string)$L[$nm][0])); if ($row[$k] !== '') $any = true; }
            else $row[$k] = isset($defs[$i][$k]) ? $defs[$i][$k] : '';
        }
        if ($any || isset($defs[$i])) $out[] = $row;
    }
    return $out;
}
/* 반복 줄을 고정 줄과 같은 키로 — $map = array(키 => 소문자 칸 이름) */
function r20i_rep($A, $sec, $char, $map) {
    $out = array();
    foreach (r20i_rows_lc($A, $sec, $char) as $r) {
        $row = array();
        foreach ($map as $k => $f) $row[$k] = isset($r[$f]) ? $r[$f] : '';
        $out[] = $row;
    }
    return $out;
}
/* 특기표 — 위 [특기표]. $fear(인세인) · $field(분야 머리 칸 앞머리 'ninpo' · 'magic') */
function r20i_grid($L, $fear = false, $field = '') {
    $got = array(); $fr = array(); $gap = array(); $dead = array();
    foreach (array('a', 'b', 'c', 'd', 'e', 'f') as $c => $x) {
        for ($r = 2; $r <= 12; $r++) {
            if (r20i_onl($L, $x . $r)) $got[] = $c . '-' . ($r - 2);
            if ($fear && r20i_onl($L, $x . $r . '_fear')) $fr[] = $c . '-' . ($r - 2);
        }
        if ($field !== '' && stripos(r20i_g($L, $field . '_' . $x . '_field'), '(lost)') !== false) $dead[] = (string)$c;
    }
    foreach (array('a' => 0, 'b' => 1, 'c' => 2, 'd' => 3, 'e' => 4, 'z' => 5) as $x => $g) if (r20i_onl($L, $x)) $gap[] = (string)$g;
    return array('got' => $got, 'fear' => $fr, 'gap' => $gap, 'dead' => $dead);
}
/* 특기표 자리 — Roll20 특기 열쇠(열 A ~ F × 줄 2 ~ 12) · 분야 열쇠(A ~ F) */
function r20i_sk_keys($rule) {
    if ($rule === 'shinobigami') return array(
        array('Engineering', 'Pyromancy', 'Hydromancy', 'Acupuncture', 'Weapon_Concealment', 'Clothing', 'Rope_Use', 'Climbing', 'Torture', 'Demolition', 'Digging'),
        array('Riding', 'Ballistics', 'Shuriken', 'Sleight_of_Hand', 'Contortionism', 'Walking', 'Running', 'Jumping', 'Brawling', 'Sword', 'Weightlifting'),
        array('Survival', 'Infiltration', 'Escape', 'Interception', 'Ventriloquism', 'Invisibility', 'Disguise', 'Olfaction', 'Multiplicity', 'Concealment', 'ESP'),
        array('First_Aid', 'Poison', 'Sleep', 'Investigation', 'Bluff', 'Inception', 'Performance', 'Seduction', 'Manipulation', 'Rumourmongering', 'Finance'),
        array('Cooking', 'Creature_Mastery', 'Nature', 'Guerrilla', 'Willpower', 'Strategy', 'Memory', 'Analysis', 'Encryption', 'Writing', 'Contacts'),
        array('Transformation', 'Summoning', 'Necromancy', 'Abjuration', 'Binding', 'Word_Magic', 'Illusion', 'Visual_Control', 'Clairvoyance', 'Possession', 'Curse'));
    if ($rule === 'insane') return array(
        array('incineration', 'torture', 'binding', 'threat', 'destroy', 'beaten', 'cut_off', 'puncture', 'shoot', 'war', 'bury'),
        array('love', 'joy', 'melancholy', 'shame', 'smile', 'patience', 'shocked', 'anger', 'hate', 'sad', 'affection'),
        array('pain', 'senses', 'touching', 'smell', 'taste', 'phonetic_sound', 'scene', 'pursuit', 'art', 'sixth_sense', 'shadow'),
        array('analysis', 'electron', 'arrange', 'drug', 'efficiency', 'medium', 'photography', 'drive', 'mechanical', 'trap', 'weapon'),
        array('physics', 'mathematics', 'chemical', 'biological', 'medicine', 'self_discipline', 'humanity', 'history', 'folkways', 'archeology', 'astronomical'),
        array('time', 'chaos', 'deep_sea', 'death', 'soul', 'magic', 'dark', 'the_end', 'dream', 'underground', 'universe'));
    if ($rule === 'magicalogia') return array(
        array('gold', 'field', 'woods', 'road', 'sea', 'silent', 'rain', 'storm', 'sun', 'sky', 'world'),
        array('meat', 'bug', 'flower', 'blood', 'scale', 'chaos', 'tooth', 'roar', 'fury', 'wing', 'eros'),
        array('gravity', 'wind', 'flow', 'water', 'wave', 'freedom', 'impact', 'electric', 'flame', 'light', 'cycle'),
        array('word', 'melody', 'tear', 'farewell', 'smile', 'cherish', 'victory', 'love', 'passion', 'healing', 'time'),
        array('memory', 'riddle', 'lie', 'anxiety', 'sleep', 'chance', 'illusion', 'madness', 'pray', 'hope', 'future'),
        array('abyss', 'decay', 'betrayal', 'delusion', 'indolence', 'distortion', 'misfortune', 'fool', 'malice', 'despair', 'death'));
    return array();
}
function r20i_field_keys($rule) {
    if ($rule === 'shinobigami') return array('violence', 'Body', 'Stealth', 'Scheme', 'Strategy_Field', 'Sorcery');
    if ($rule === 'insane')      return array('violence', 'emotion', 'perception', 'technology', 'knowledge', 'strangeness');
    if ($rule === 'magicalogia') return array('star', 'brute', 'power', 'song', 'dream', 'darkness');
    return array();
}
/* 그 밖의 '@{열쇠}' — Roll20 한국어 번역(ko.json)에서 옮긴 말. 홈페이지 틀 표기가 따로 있으면 그쪽(타입 · 랜덤) */
function r20i_word($rule, $k) {
    static $W = null;
    if ($W === null) $W = array(
        'shinobigami' => array('tool' => '공격', 'support' => '서포트', 'equip' => '장비'),
        'insane'      => array('attack' => '공격', 'support' => '서포트', 'equip' => '장비', 'baseattack' => '기본공격', 'battlefield_movement' => '전장이동',
                               'random_specialty' => '랜덤', 'all' => '랜덤'),
        'magicalogia' => array('summon' => '소환', 'spell' => '주문', 'equip' => '장비', 'emer-summon' => '긴급 소환',
                               'fluid-0' => '가변(전체)', 'fluid-1' => '가변(별)', 'fluid-2' => '가변(짐승)', 'fluid-3' => '가변(힘)', 'fluid-4' => '가변(노래)', 'fluid-5' => '가변(꿈)', 'fluid-6' => '가변(어둠)',
                               'emer-summon-effect' => '무작위로 특기 하나를 선택한다. 그것이 지정특기가 된다. 지정특기 판정에 성공하면 「(특기명)의 정령」을 한 개체 소환할 수 있다.',
                               'emer-summon-recite' => '향기로운 바람이여, 회답하는 이를 옮겨오라!'));
    $lk = strtolower($k);
    return isset($W[$rule][$lk]) ? $W[$rule][$lk] : '';
}
/* 값 하나 — '@{열쇠}' 면 특기 → 분야 → 낱말 차례로 옮기고, 글자로 적힌 값은 그대로 */
function r20i_val($rule, $v) {
    $k = r20i_ref($v);
    if ($k === '') return trim((string)$v);
    $lk = strtolower($k);
    $t = sht_tpl($rule); $sk = null;
    if ($t && !empty($t['sections'])) foreach ($t['sections'] as $s) if (isset($s['kind']) && $s['kind'] === 'skills') { $sk = $s; break; }
    foreach (r20i_sk_keys($rule) as $ci => $col) foreach ($col as $ri => $kk) {
        if (strtolower($kk) === $lk && $sk && isset($sk['cols'][$ci][$ri])) return $sk['cols'][$ci][$ri];
    }
    foreach (r20i_field_keys($rule) as $ci => $fk) if (strtolower($fk) === $lk && $sk && isset($sk['heads'][$ci])) return $sk['heads'][$ci];
    $w = r20i_word($rule, $k);
    return $w !== '' ? $w : $k;
}
/* 감정 한 칸(「+우정」 · 「분노-」 · 「공감」) → array(감정, 부호 '+' · '−' · '') — 부호가 없으면 시노비가미 감정 짝으로 */
function r20i_emo($s) {
    $s = trim((string)$s); $dir = '';
    if (preg_match('/[+＋]/u', $s)) $dir = '+';
    elseif (preg_match('/[-－−]/u', $s)) $dir = '−';
    $e = trim(preg_replace('/[+＋\-－−()（）\[\]\s]+/u', ' ', $s));
    if ($dir === '') {
        if (in_array($e, array('공감', '우정', '애정', '충성', '동경', '광신'), true)) $dir = '+';
        elseif (in_array($e, array('불신', '분노', '질투', '모멸', '열등감', '살의'), true)) $dir = '−';
    }
    return array($e, $dir);
}
/* 이름 없는 줄은 뺀다 · _id 붙이기 */
function r20i_named($rows, $key = 'name') {
    $out = array();
    foreach ($rows as $r) { if (!isset($r[$key]) || trim($r[$key]) === '') continue; $out[] = array('_id' => sht_uid()) + $r; }
    return $out;
}

/* ══ 시노비가미 (Shinobi_Gami_Chinese_Traditional → tpl/shinobigami.json) ══
   유파 · 하위유파 = clan 의 '@{clan…}'(Roll20 한국어 번역의 이름). [시트 버그] 쿠라마 신류 줄의 값이 '@{clanHasubaSubKugi}' 라
   하스바-오쿠기슈와 같다 — 고른 적이 없으면 저장되지 않으므로, 저장된 값은 하스바-오쿠기슈로 읽는다.
   계급은 시트가 한자로 저장한다 → Roll20 한국어 번역. 닌자도구 = gear_01 ~ 06 글자에서 병량환 · 신통환 · 둔갑부를 센다(그 밖은 메모).
   오의 = Ougi1 · Ougi2 글칸 — 첫 줄이 이름, 나머지가 설명. 인물란 감정은 한 칸(「+우정」) → 감정 · 부호 */
function r20i_map_shinobigami($A, $char) {
    $L = r20i_lc($A); $d = array(); $memo = array();
    $CLAN = array(
        'clankurama' => array('쿠라마 신류', ''), 'clanhasuba' => array('하스바 인군', ''), 'clanoni' => array('오니의 혈통', ''),
        'clanhirasaka' => array('히라사카 기관', ''), 'clanotogi' => array('사립 오토기 학원', ''), 'clanhakagure' => array('하구레모노', ''),
        'clanhasubasubtsuba' => array('하스바 인군', '츠바노미구미'), 'clanhasubasubtsuchi' => array('하스바 인군', '오오즈치군'),
        'clanhasubasubsashi' => array('하스바 인군', '사시가네한'), 'clanhasubasubkugi' => array('하스바 인군', '오쿠기슈'),
        'clankuramasubkarasu' => array('쿠라마 신류', '마와리가라스'), 'clankuramasubbayonet' => array('쿠라마 신류', '바요넷'),
        'clankuramasubmaou' => array('쿠라마 신류', '마왕류'), 'clankuramasubrenge' => array('쿠라마 신류', '연화왕권'),
        'clanhakaguresubyoru' => array('하구레모노', '요루가오'), 'clanhakaguresubno9' => array('하구레모노', 'No.9'),
        'clanhakaguresubsekai' => array('하구레모노', '세계 닌자 연합'), 'clanhakaguresubkagee' => array('하구레모노', '카게에자'),
        'clanhakaguresubshiranui' => array('하구레모노', '시라누이'), 'clanhakaguresubtogame' => array('하구레모노', '토가메류'),
        'clanhakaguresubbremen' => array('하구레모노', '브레멘'), 'clanhakaguresubdeadmen' => array('하구레모노', '데드맨'),
        'clanhirasakasubtokoyo' => array('히라사카 기관', '토코요'), 'clanhirasakasubshikome' => array('히라사카 기관', '시코메슈'),
        'clanhirasakasubkouan' => array('히라사카 기관', '공안 은밀국'), 'clanhirasakasubjakou' => array('히라사카 기관', '쟈코카이 종합병원'),
        'clanotogisubkyoushi' => array('사립 오토기 학원', '특명 임시 교직원 파견위원회'), 'clanotogisubseitokai' => array('사립 오토기 학원', '오토기 학원 학생회'),
        'clanotogisubtarao' => array('사립 오토기 학원', '사립 타라오 여학원'), 'clanotogisubkyuukou' => array('사립 오토기 학원', '구교사 관리 위원회'),
        'clanonisubtsuchigumo' => array('오니의 혈통', '츠치구모'), 'clanonisubxieshe' => array('오니의 혈통', '셰샤'),
        'clanonisubmagatsubi' => array('오니의 혈통', '마가츠비'), 'clanonisubchangeling' => array('오니의 혈통', '나가미미'));
    $RANK = array('草' => '쿠사(草)', '下忍' => '하급닌자', '下忍頭' => '하급닌자 지휘관', '中忍' => '중급닌자', '中忍頭' => '중급닌자 지휘관',
                  '上忍' => '상급닌자', '上忍頭' => '상급닌자 지휘관', '頭領' => '두령');
    $cv = r20i_g($L, 'clan'); $ck = strtolower(r20i_ref($cv));
    if ($ck !== '' && isset($CLAN[$ck])) { $d['school'] = $CLAN[$ck][0]; if ($CLAN[$ck][1] !== '') $d['subschool'] = $CLAN[$ck][1]; }
    elseif ($cv !== '' && $ck === '') $d['school'] = $cv;
    $rk = r20i_g($L, 'rank');
    if ($rk !== '') $d['rank'] = isset($RANK[$rk]) ? $RANK[$rk] : $rk;
    foreach (array('age' => 'age', 'sex' => 'gender', 'cover' => 'surface', 'belief' => 'conviction', 'enemy' => 'enmiy') as $k => $n) { $v = r20i_g($L, $n); if ($v !== '') $d[$k] = $v; }
    if (r20i_g($L, 'score') !== '') $d['merit'] = r20i_num(r20i_g($L, 'score'));
    if (r20i_g($L, 'aim') !== '') $d['law'] = r20i_g($L, 'aim');
    if (r20i_g($L, 'condition') !== '') $d['cond'] = r20i_g($L, 'condition');
    $img = r20i_img($char);
    if ($img !== '') $d['img'] = $img;
    /* 한국어 시트 칸(12-06): 시트 종류(닌자 · 일반인 — 틀이 when 으로 진실 칸을 가른다) · PL · 문장 그림 · 진실의 수 */
    $d['stype'] = r20i_g($L, 'sheet_type') === 'normal' ? '일반인' : '닌자';
    /* 한국어 시트인가 — 그 시트에만 있는 칸 이름이 하나라도 저장돼 있으면(Roll20 은 바꾼 칸만 저장한다) */
    $kosheet = false;
    foreach ($L as $n => $v) if (preg_match('/^(relation_ougi_on_|relation_sign_|ougi[12]_(name|skill|img)$|crest_url$|truth_|cond_|ninpo_\d+_(flavor|img)$|bf_|hp_max$|sheet_type$)/', $n)) { $kosheet = true; break; }
    foreach (array('pl' => 'player', 'crest' => 'crest_url', 'tcount' => 'truth_count') as $k => $n) { $v = r20i_g($L, $n); if ($v !== '') $d[$k] = $v; }
    $d['sk'] = r20i_grid($L, false, 'ninpo');
    /* 인법 — 고정 6줄 + 반복(acitems). Clan(그 인법의 유파)은 틀에 칸이 없어 뺀다(원본에 남음) · 개요(한국어 시트 Flavor)는 개요 칸(desc, 12-06) */
    $np = array_merge(
        r20i_fixed($L, 8, array('name' => 'Ninpo_%s_Name', 'type' => 'Ninpo_%s_Types', 'skill' => 'Ninpo_%s_Assigned_Skill', 'range' => 'Ninpo_%s_Range', 'cost' => 'Ninpo_%s_Cost', 'eff' => 'Ninpo_%s_Effect', 'desc' => 'Ninpo_%s_Flavor', 'img' => 'Ninpo_%s_Img')),
        r20i_rep($A, 'acitems', $char, array('name' => 'ninpo_name', 'type' => 'ninpo_types', 'skill' => 'ninpo_assigned_skill', 'range' => 'ninpo_range', 'cost' => 'ninpo_cost', 'eff' => 'ninpo_effect', 'desc' => 'ninpo_flavor', 'img' => 'ninpo_img')));
    foreach ($np as $i => $r) { $np[$i]['name'] = r20i_val('shinobigami', $r['name']); $np[$i]['type'] = r20i_val('shinobigami', $r['type']); $np[$i]['skill'] = r20i_val('shinobigami', $r['skill']); }
    $d['ninpo'] = r20i_named($np);
    /* 배경 — 고정 5줄 + 반복. 長處 → 장점 · 短處 → 단점 */
    $bg = array_merge(
        r20i_fixed($L, 5, array('name' => 'background_name_%s', 'kind' => 'background_types_%s', 'merit' => 'background_cost_%s', 'eff' => 'background_%s')),
        r20i_rep($A, 'background', $char, array('name' => 'background_name', 'kind' => 'background_types', 'merit' => 'background_cost', 'eff' => 'background')));
    foreach ($bg as $i => $r) { $bg[$i]['kind'] = ($r['kind'] === '長處' ? '장점' : ($r['kind'] === '短處' ? '단점' : $r['kind'])); }
    $d['bg'] = r20i_named($bg);
    /* 오의 — 한국어 시트: 오의명 · 지정 특기 · 효과 · 그림 + 강점 · 결점(repeating_ougia → 오의 1, ougib → 오의 2, 12-06)
              중국어 시트: 글칸 둘(첫 줄이 이름) */
    $og = array();
    foreach (array(1 => 'ougia', 2 => 'ougib') as $i => $sec) {
        $n = 'Ougi' . $i;
        $mods = array();
        foreach (r20i_rows_lc($A, $sec, $char) as $r) {
            foreach (array('s' => '강점', 'w' => '결점') as $x => $lab) {
                $nm = isset($r[$x . 'name']) ? $r[$x . 'name'] : ''; $ef = isset($r[$x . 'eff']) ? $r[$x . 'eff'] : '';
                if ($nm !== '' || $ef !== '') $mods[] = $lab . ' ' . ($nm !== '' ? '「' . $nm . '」' : '') . ($ef !== '' ? ': ' . $ef : '');
            }
        }
        $ko = isset($L[strtolower($n . '_name')]) || isset($L[strtolower($n . '_skill')]) || isset($L[strtolower($n . '_img')]) || $mods;
        $v = r20i_g($L, $n);
        if ($ko) {
            if (r20i_g($L, $n . '_name') === '' && $v === '' && !$mods) continue;
            $og[] = array('_id' => sht_uid(), 'name' => mb_substr(r20i_g($L, $n . '_name'), 0, 80, 'UTF-8'), 'skill' => r20i_val('shinobigami', r20i_g($L, $n . '_skill')),
                          'eff' => $v, 'img' => r20i_g($L, $n . '_img'), 'mods' => implode("\n", $mods));
            continue;
        }
        if ($v === '') continue;
        $ls = explode("\n", $v);
        $og[] = array('_id' => sht_uid(), 'name' => mb_substr(trim(array_shift($ls)), 0, 80, 'UTF-8'), 'eff' => trim(implode("\n", $ls)));
    }
    $d['ogi'] = $og;
    /* 닌자도구 — 한국어 시트는 gear_01 ~ 03 이 개수(병량환 · 신통환 · 둔갑부) + 특수 닌자도구 줄(repeating_gear), 중국어 시트는 gear_01 ~ 06 글자 */
    $tools = array('병량환' => 0, '신통환' => 0, '둔갑부' => 0); $etc = array();
    $gko = true;
    for ($i = 1; $i <= 6; $i++) { $v = r20i_g($L, sprintf('gear_%02d', $i)); if ($v !== '' && ($i > 3 || !preg_match('/^\d+$/', $v))) $gko = false; }
    if ($gko) {
        foreach (array('병량환', '신통환', '둔갑부') as $i => $nm) $tools[$nm] = (int)r20i_g($L, sprintf('gear_%02d', $i + 1));
        $gear = array();
        foreach (r20i_rows_lc($A, 'gear', $char) as $r) {
            if (!isset($r['name']) || $r['name'] === '') continue;
            $gear[] = array('_id' => sht_uid(), 'name' => $r['name'], 'n' => isset($r['count']) ? (int)$r['count'] : 0, 'eff' => isset($r['effect']) ? $r['effect'] : '');
        }
        $d['gear'] = $gear;
    }
    for ($i = 1; !$gko && $i <= 6; $i++) {
        $v = r20i_g($L, sprintf('gear_%02d', $i));
        if ($v === '') continue;
        if (preg_match('/병량|兵糧/u', $v)) $tools['병량환']++;
        elseif (preg_match('/신통|神通/u', $v)) $tools['신통환']++;
        elseif (preg_match('/둔갑|遁甲/u', $v)) $tools['둔갑부']++;
        else $etc[] = $v;
    }
    $d['tools'] = $tools;
    /* 인물란 — 고정 줄(중국어 6 · 한국어 9) + 반복. 한국어 시트는 감정 부호(relation_sign) · 오의 체크(relation_ougi_on)와
       오의 지정특기(relation_ougi — 중국어 시트에서는 오의 표시 글자)가 따로다 (12-06) */
    $rel = array_merge(
        r20i_fixed($L, 9, array('name' => 'relation_name_%s', 'where' => 'relation_live_%s', 'sec' => 'relation_secret_%s', 'sense' => 'relation_sense_%s', 'ogi' => 'relation_ougi_%s',
                                'ogion' => 'relation_ougi_on_%s', 'sign' => 'relation_sign_%s', 'desc' => 'relation_%s')),
        r20i_rep($A, 'relation', $char, array('name' => 'relation_name', 'where' => 'relation_live', 'sec' => 'relation_secret', 'sense' => 'relation_sense', 'ogi' => 'relation_ougi',
                                              'ogion' => 'relation_ougi_on', 'sign' => 'relation_sign', 'desc' => 'relation')));
    $emo = array();
    foreach ($rel as $r) {
        if (trim($r['name']) === '') continue;
        list($e, $dir) = r20i_emo($r['sense']);
        $sg = trim($r['sign']);
        if ($sg === '+' || $sg === '＋') $dir = '+'; elseif ($sg === '-' || $sg === '−' || $sg === '－') $dir = '−';
        $emo[] = array('_id' => sht_uid(), 'name' => $r['name'], 'where' => r20i_mark($r['where']) ? 1 : 0, 'sec' => r20i_mark($r['sec']) ? 1 : 0,
                       'ogi' => ($kosheet ? r20i_mark($r['ogion']) : r20i_mark($r['ogi'])) ? 1 : 0, 'ogisk' => $kosheet ? r20i_val('shinobigami', $r['ogi']) : '',
                       'emo' => $e, 'dir' => $dir, 'desc' => $r['desc']);
    }
    $d['emo'] = $emo;
    /* 상태이상 — 한국어 시트: 체크 6 · 누적 6 (12-06). 중국어 시트의 status_01 ~ 06 글자는 아래 메모 */
    $ST = array('koshou' => '고장', 'juushou' => '중상', 'yukue' => '행방불명', 'saimin' => '최면', 'zanryu' => '잔류물', 'yabou' => '야망');
    $SN = array('mahi' => '마비', 'boukyaku' => '망각', 'noroi' => '저주', 'hidaruma' => '불덩어리', 'moudoku' => '맹독', 'kiga' => '기아');
    $st = array(); $stn = array();
    foreach ($ST as $x => $l) if (r20i_onl($L, 'cond_' . $x)) $st[] = $l;
    foreach ($SN as $x => $l) { $n = (int)r20i_g($L, 'cond_' . $x); if ($n > 0) $stn[$l] = $n; }
    $d['st'] = $st; $d['stn'] = $stn;
    /* 진실(일반인) 1 ~ 3 — 이름 · 설정 · 효과 */
    $tr = array();
    for ($i = 1; $i <= 3; $i++) {
        $nm = r20i_g($L, 'truth_name_' . $i);
        if ($nm === '' && r20i_g($L, 'truth_eff_' . $i) === '') continue;
        $tr[] = array('_id' => sht_uid(), 'name' => $nm, 'set' => r20i_g($L, 'truth_set_' . $i), 'eff' => r20i_g($L, 'truth_eff_' . $i));
    }
    $d['truth'] = $tr;
    if (r20i_g($L, 'mission') !== '') $d['mission'] = r20i_g($L, 'mission');
    if (r20i_g($L, 'secret') !== '') $d['secret'] = r20i_g($L, 'secret');
    /* 메모 — 틀에 칸이 없는 것 (PL 은 칸이 생겼다 — 12-06) */
    $cs = array();
    for ($i = 1; $i <= 6; $i++) { $v = r20i_g($L, sprintf('status_%02d', $i)); if ($v !== '') $cs[] = $v; }
    if ($cs) $memo[] = '변조: ' . implode(', ', $cs);
    if ($etc) $memo[] = '닌자도구: ' . implode(', ', $etc);
    if (r20i_g($L, 'backstory') !== '') $memo[] = (count($memo) ? "\n" : '') . r20i_g($L, 'backstory');
    if ($memo) $d['memo'] = implode("\n", $memo);
    return $d;
}

/* ══ 인세인 (inSANe auto cal → tpl/insane.json) ══
   호기심 = heart(1 ~ 6 → 틀 heads). 생명력 · 정신력 = hp · san(최대 없으면 6). 광기 = mad_count.
   어빌리티 = 고정 4줄(1 · 2 줄은 기본공격 · 전장이동이 기본값) + 반복. 지정특기의 「전체」(@{random_specialty})는 틀 표기 '랜덤'.
   아이템 = ins_item1 ~ 3(진통제 · 무기 · 부적), 4 ~ 6(그물망 발사기 · B급 기억소거 · 기폭장치)은 틀에 칸이 없어 메모.
   감정 = background_name / sense / 글칸(고정 6줄 + 반복) */
function r20i_map_insane($A, $char) {
    $L = r20i_lc($A); $d = array(); $memo = array();
    if (r20i_g($L, 'job') !== '') $d['job'] = r20i_g($L, 'job');
    $hv = (int)r20i_g($L, 'heart'); $heads = array('폭력', '정서', '지각', '기술', '지식', '괴이');
    if ($hv >= 1 && $hv <= 6) $d['curio'] = $heads[$hv - 1];
    if (r20i_g($L, 'mad_count') !== '') $d['mad'] = r20i_num(r20i_g($L, 'mad_count'));
    $img = r20i_img($char);
    if ($img !== '') $d['img'] = $img;
    foreach (array('hp' => array('hp', 'hp_max'), 'sp' => array('san', 'san_max')) as $k => $x) {
        $c = r20i_g($L, $x[0]);
        if ($c === '' || !preg_match('/^-?\d+$/', $c)) continue;
        $m = r20i_g($L, $x[1]); if ($m === '') $m = r20i_gm($L, $x[0]);
        $d[$k] = array('c' => (int)$c, 'm' => preg_match('/^\d+$/', $m) ? (int)$m : 6);
    }
    $d['sk'] = r20i_grid($L, true, '');
    $ab = array_merge(
        r20i_fixed($L, 4, array('name' => 'Ninpo_%s_Name', 'type' => 'Ninpo_%s_Types', 'skill' => 'Ninpo_%s_Assigned_Skill', 'eff' => 'Ninpo_%s_Effect'),
                   array(1 => array('name' => '@{baseAttack}', 'type' => '@{attack}'), 2 => array('name' => '@{battlefield_movement}', 'type' => '@{support}'))),
        r20i_rep($A, 'acitems', $char, array('name' => 'ninpo_name', 'type' => 'ninpo_types', 'skill' => 'ninpo_assigned_skill', 'eff' => 'ninpo_effect')));
    foreach ($ab as $i => $r) { foreach (array('name', 'type', 'skill') as $k) $ab[$i][$k] = r20i_val('insane', $r[$k]); }
    $d['abil'] = r20i_named($ab);
    $d['items'] = array('진통제' => (int)r20i_g($L, 'ins_item1'), '무기' => (int)r20i_g($L, 'ins_item2'), '부적' => (int)r20i_g($L, 'ins_item3'));
    $etc = array();
    foreach (array('ins_item4' => '그물망 발사기', 'ins_item5' => 'B급 기억소거', 'ins_item6' => '기폭장치') as $n => $l) { $v = (int)r20i_g($L, $n); if ($v > 0) $etc[] = $l . ' ' . $v; }
    $rel = array_merge(
        r20i_fixed($L, 6, array('name' => 'background_name_%s', 'sense' => 'background_sense_%s', 'desc' => 'background_%s')),
        r20i_rep($A, 'background', $char, array('name' => 'background_name', 'sense' => 'background_sense', 'desc' => 'background')));
    $emo = array();
    foreach ($rel as $r) {
        if (trim($r['name']) === '') continue;
        list($e, $dir) = r20i_emo($r['sense']);
        $emo[] = array('_id' => sht_uid(), 'name' => $r['name'], 'emo' => $e, 'dir' => $dir, 'desc' => $r['desc']);
    }
    $d['emo'] = $emo;
    if (r20i_g($L, 'player') !== '') $memo[] = 'PL: ' . r20i_g($L, 'player');
    $who = array();
    if (r20i_g($L, 'age') !== '') $who[] = '나이 ' . r20i_g($L, 'age');
    if (r20i_g($L, 'gender') !== '') $who[] = '성별 ' . r20i_g($L, 'gender');
    if (r20i_g($L, 'score') !== '') $who[] = '공적점 ' . r20i_g($L, 'score');
    if ($who) $memo[] = implode(' · ', $who);
    if ($etc) $memo[] = '아이템: ' . implode(', ', $etc);
    if (r20i_g($L, 'memo') !== '') $memo[] = (count($memo) ? "\n" : '') . r20i_g($L, 'memo');
    if ($memo) $d['memo'] = implode("\n", $memo);
    return $d;
}

/* ══ 마기카로기아 (Magica_Logia → tpl/magicalogia.json) ══
   마법명 = character_name 칸(없으면 캐릭터 이름) · 계제 = lev(수만 적었으면 '제N계제') · 경력 = clan · 기관 = rank · 사회적 신분 = cover ·
   진정한 모습 = innerface(+ 효과 effect) · 공적점 = point · 마화 = money · 혼의 특기 = Soul · 공격력 · 방어력 · 근원력 = atk · def · bas · 마력 = mp · temp_mp.
   장서 = 고정 10줄(1 줄은 긴급 소환이 기본값) + 반복. 앵커 = relation_name / fate / link / 글칸(고정 10줄). backstory 칸은 시트에서 '메모'다 */
function r20i_map_magicalogia($A, $char) {
    $L = r20i_lc($A); $d = array(); $memo = array();
    $mn = r20i_g($L, 'character_name');
    if ($mn === '' && isset($char['name'])) $mn = trim((string)$char['name']);
    if ($mn !== '') $d['mname'] = $mn;
    $lev = r20i_g($L, 'lev');
    if ($lev !== '') $d['rank'] = preg_match('/^\d+$/', $lev) ? '제' . $lev . '계제' : $lev;
    foreach (array('tname' => 'temp_name', 'sex' => 'gender', 'age' => 'age', 'career' => 'clan', 'org' => 'rank', 'status' => 'cover',
                   'trueform' => 'innerface', 'trueeff' => 'effect', 'soul' => 'Soul') as $k => $n) { $v = r20i_g($L, $n); if ($v !== '') $d[$k] = $v; }
    if (r20i_g($L, 'point') !== '') $d['merit'] = r20i_num(r20i_g($L, 'point'));
    if (r20i_g($L, 'money') !== '') $d['mahwa'] = r20i_num(r20i_g($L, 'money'));
    $pw = array();
    foreach (array('atk' => 'atk', 'def' => 'def', 'src' => 'bas') as $k => $n) { $v = r20i_g($L, $n); if ($v !== '') $pw[$k] = r20i_num($v); }
    if ($pw) $d['power'] = $pw;
    foreach (array('mp' => 'mp', 'tmp' => 'temp_mp') as $k => $n) { $v = r20i_g($L, $n); if ($v !== '' && preg_match('/^-?\d+$/', $v)) $d[$k] = array('c' => (int)$v); }
    $img = r20i_img($char);
    if ($img !== '') $d['img'] = $img;
    $d['sk'] = r20i_grid($L, false, 'magic');
    $sp = array_merge(
        r20i_fixed($L, 10, array('name' => 'Magic_%s_Name', 'type' => 'Magic_%s_Types', 'skill' => 'Magic_%s_Assigned_Skill', 'aim' => 'Magic_%s_skillTarget',
                                 'cost' => 'Magic_%s_Cost', 'charge' => 'Magic_%s_Charge', 'eff' => 'Magic_%s_Effect', 'chant' => 'Magic_%s_Recite'),
                   array(1 => array('name' => '@{emer-summon}', 'type' => '@{summon}', 'skill' => '@{fluid-0}', 'eff' => '@{emer-summon-effect}', 'chant' => '@{emer-summon-recite}'))),
        r20i_rep($A, 'acitems', $char, array('name' => 'magic_name', 'type' => 'magic_types', 'skill' => 'magic_assigned_skill', 'aim' => 'magic_skilltarget',
                                             'cost' => 'magic_cost', 'charge' => 'magic_charge', 'eff' => 'magic_effect', 'chant' => 'magic_recite')));
    foreach ($sp as $i => $r) {
        /* 1 줄 이름 칸은 비어 있으면 시트가 '긴급 소환' 을 자리표시로 보인다 */
        if ($i === 0 && $r['name'] === '') $r['name'] = '@{emer-summon}';
        foreach (array('name', 'type', 'skill', 'eff', 'chant') as $k) $r[$k] = r20i_val('magicalogia', $r[$k]);
        $r['charge'] = preg_match('/^\d+$/', $r['charge']) ? min(5, (int)$r['charge']) : 0;
        $sp[$i] = $r;
    }
    $d['spells'] = r20i_named($sp);
    $an = r20i_fixed($L, 10, array('name' => 'relation_name_%s', 'fate' => 'relation_fate_%s', 'attr' => 'relation_link_%s', 'desc' => 'relation_%s'));
    $d['anchors'] = r20i_named($an);
    if (r20i_g($L, 'player') !== '') $memo[] = 'PL: ' . r20i_g($L, 'player');
    $ul = r20i_g($L, 'unluck_skill');
    if ($ul !== '' && r20i_ref($ul) !== 'skill') $memo[] = '불운: ' . r20i_val('magicalogia', $ul);
    if (r20i_g($L, 'backstory') !== '') $memo[] = (count($memo) ? "\n" : '') . r20i_g($L, 'backstory');
    if ($memo) $d['memo'] = implode("\n", $memo);
    return $d;
}
