<?php
/*
 * sheet/ruledata.php — 룰 데이터 관리 (관리자만)
 * ============================================================
 * 어빌리티 · 인법 · 장서 · 아이템 같은 룰북 데이터를 미리 넣어 두는 곳.
 * 시트의 목록 칸(틀에서 data 가 있는 rows)이 '룰 데이터' 단추로 여기서 골라 넣는다.
 * 내용은 관리자만 본다 — 이 화면과 찾기(ajax.sheet.php rd_find)가 전부 관리자 전용이다.
 *
 * [넣는 길] 구글 시트 주소(공유 링크 그대로 — CSV 내보내기 주소로 바꿔 받는다) 또는 붙여넣기(CSV · 탭).
 *   1) 읽기   — 머리줄을 읽어 칸을 맞춰 보여 준다(이름표 · 별칭으로 짐작)
 *   2) 넣기   — 맞춘 대로 그 종류의 데이터를 통째로 갈아 끼운다. 주소 · 맞춘 칸은 기억해 둔다
 *   3) 다시 받기 — 기억해 둔 주소 · 칸으로 1)2)를 한 번에
 * [자료 시트의 버릇] 머리줄이 맨 위가 아니어도 찾는다(rdp_head_at) · roll20 서식은 걷는다(rdp_clean) ·
 *   구획 줄은 묶음 이름(_grp) · 효과 첫 줄의 "공격 | 간격 1 | 코스트 없음" 은 칸으로 나눈다(rdp_spec).
 *   시노비가미 인법 · 배경 탭이 그 꼴이다 — 틀의 rows.src 가 그 주소를 주소 칸에 미리 넣는다.
 *
 * [주소]  ?rule=bloodmoon&kind=ability
 * ============================================================ */
include_once('../../../../common.php');
include_once(dirname(__FILE__) . '/sheet.lib.php');

/* 관리자만 · POST 는 같은 호스트에서만 (bulk.lib.php 의 bulk_guard 와 같은 규칙) */
if (sht_viewer() !== 'adm') alert('관리자만 쓸 수 있습니다.');
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $org = !empty($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : (!empty($_SERVER['HTTP_REFERER']) ? $_SERVER['HTTP_REFERER'] : '');
    $oh = $org !== '' ? parse_url($org, PHP_URL_HOST) : '';
    if ($oh && isset($_SERVER['HTTP_HOST']) && strcasecmp($oh, preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'])) !== 0) alert('다른 사이트에서 온 요청입니다.');
}
sht_ensure();
$T = sht_tables();

function rdp_e($s) { return htmlspecialchars((string)$s, ENT_QUOTES); }
/* ROLL20 줄 — 읽기 전용 칸 + 복사(누르면 잠깐 ✓). 끝에 붙일 것($tail — 열쇠 바꾸기)은 그대로 */
function rdp_r20_row($id, $val, $label, $tail = '') {
    return '<div class="rdp-row"><input class="rdp-in rdp-r20in" id="' . $id . '" type="text" readonly value="' . rdp_e($val) . '" aria-label="' . rdp_e($label) . '" title="' . rdp_e($label) . '">'
         . '<button type="button" class="csh-btn csh-btn--dark csh-btn--icon rdp-r20b" data-copy="' . $id . '" title="복사" aria-label="복사">'
         . '<svg class="ic-cp" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 1h7v1h-7z M1 1h1v7h-1z M7 1h1v3h-1z M1 7h3v1h-3z M4 4h7v1h-7z M4 4h1v7h-1z M10 4h1v7h-1z M4 10h7v1h-7z"></path></svg>'
         . '<svg class="ic-ok" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 6h2v1h-2z M2 7h2v1h-2z M3 8h2v1h-2z M4 9h2v1h-2z M5 8h2v1h-2z M6 7h2v1h-2z M7 6h2v1h-2z M8 5h2v1h-2z M9 4h2v1h-2z M10 3h1v1h-1z"></path></svg>'
         . '</button>' . $tail . '</div>';
}
/* 열쇠 바꾸기 단추 — act 마다 */
function rdp_r20_rekey($act, $title, $ask) {
    return '<form method="post" action="?r20=1" style="display:contents" onsubmit="return window.confirm(' . rdp_e(json_encode($ask, JSON_UNESCAPED_UNICODE)) . ');">'
         . '<button type="submit" name="act" value="' . $act . '" class="csh-btn csh-btn--icon" title="' . rdp_e($title) . '" aria-label="' . rdp_e($title) . '">'
         . '<svg width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 3h3v1h-3z M1 4h1v3h-1z M5 4h1v3h-1z M2 7h3v1h-3z M6 5h5v1h-5z M8 6h1v2h-1z M10 6h1v2h-1z"></path></svg>'
         . '</button></form>';
}
/* 칸 목록 한 줄 — 손잡이 · 말 · 덧말 · 딸린 칸(틀 optCols) · 빼기. $o = array(말, 덧말, 딸린 칸{}), 비면 새 줄 틀.
   딸린 칸이 다른 칸의 말을 가리키면(of — 하위유파의 상위 유파 → 유파) 그 칸 목록을 고르기 목록(datalist)으로 */
function rdp_opt_cells($o, $cols) {
    $a = (isset($o[2]) && is_array($o[2])) ? $o[2] : array();
    $h = '<td><i class="rdp-grip" aria-hidden="true"></i></td>'
       . '<td><input class="rdp-oin" type="text" name="v[]" value="' . rdp_e(isset($o[0]) ? $o[0] : '') . '" aria-label="말"></td>'
       . '<td><input class="rdp-oin rdp-oin--s" type="text" name="s[]" value="' . rdp_e(isset($o[1]) ? $o[1] : '') . '" aria-label="덧말"></td>';
    foreach ($cols as $c) {
        $v  = isset($a[$c['k']]) ? (string)$a[$c['k']] : '';
        $nm = 'a[' . rdp_e($c['k']) . '][]';
        $h .= '<td>' . (!empty($c['multi'])
            ? '<textarea class="rdp-oin rdp-oin--m" name="' . $nm . '" rows="1" aria-label="' . rdp_e($c['label']) . '">' . rdp_e($v) . '</textarea>'
            : '<input class="rdp-oin rdp-oin--s" type="text" name="' . $nm . '" value="' . rdp_e($v) . '"'
              . (!empty($c['of']) ? ' list="rdpOf-' . rdp_e($c['of']) . '"' : '') . ' aria-label="' . rdp_e($c['label']) . '">') . '</td>';
    }
    return $h . '<td><button type="button" class="rdp-x" data-x aria-label="빼기">×</button></td>';
}

/* 공유 링크 → CSV 내보내기 주소. gid 가 없으면 첫 탭 */
function rdp_csv_url($url) {
    $url = trim($url);
    if (preg_match('~docs\.google\.com/spreadsheets/d/([a-zA-Z0-9_-]+)~', $url, $m)) {
        $gid = preg_match('~[#&?]gid=(\d+)~', $url, $g) ? $g[1] : '0';
        return 'https://docs.google.com/spreadsheets/d/' . $m[1] . '/export?format=csv&gid=' . $gid;
    }
    return $url;
}
function rdp_fetch($url) {
    if (!preg_match('~^https?://~i', $url)) return array(false, '주소가 http(s):// 로 시작해야 합니다.');
    $body = null;
    if (function_exists('curl_init')) {
        /* [넘겨주기는 손으로 따라간다] 이 서버는 open_basedir 가 걸려 있어 CURLOPT_FOLLOWLOCATION 을 못 켠다
           (켜려고 하면 경고가 뜨고 curl_setopt_array 가 뒤의 옵션을 전부 버린다).
           구글 시트 CSV 내보내기는 googleusercontent 주소로 한 번 넘겨준다 — Location 을 직접 읽어 다시 부른다. */
        for ($hop = 0; $hop < 6; $hop++) {
            $c = curl_init($url);
            curl_setopt($c, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($c, CURLOPT_HEADER, true);
            curl_setopt($c, CURLOPT_TIMEOUT, 20);
            curl_setopt($c, CURLOPT_SSL_VERIFYPEER, false);
            curl_setopt($c, CURLOPT_SSL_VERIFYHOST, 0);
            curl_setopt($c, CURLOPT_USERAGENT, 'Mozilla/5.0');
            $res   = curl_exec($c);
            $code  = (int)curl_getinfo($c, CURLINFO_HTTP_CODE);
            $hsize = (int)curl_getinfo($c, CURLINFO_HEADER_SIZE);
            $err   = curl_error($c);
            curl_close($c);
            if ($res === false) return array(false, '시트를 받지 못했습니다. (' . $err . ') 시트를 복사해 아래 칸에 붙여넣어 주세요.');
            $head = substr($res, 0, $hsize);
            if ($code >= 300 && $code < 400 && preg_match('/^Location:\s*(\S+)/mi', $head, $m)) {
                $next = trim($m[1]);
                if (strpos($next, '//') === 0) $next = 'https:' . $next;
                elseif (substr($next, 0, 1) === '/') { $p = parse_url($url); $next = $p['scheme'] . '://' . $p['host'] . $next; }
                $url = $next;
                continue;
            }
            if ($code >= 400) return array(false, '시트를 받지 못했습니다(' . $code . '). 공유가 "링크가 있는 모든 사용자" 인지 확인하세요.');
            $body = (string)substr($res, $hsize);
            break;
        }
        if ($body === null) return array(false, '넘겨주기가 너무 많습니다. 시트를 복사해 아래 칸에 붙여넣어 주세요.');
    } else {
        $body = @file_get_contents($url);
        if ($body === false) return array(false, '이 서버는 바깥 주소를 받을 수 없습니다. 시트를 복사해 아래 칸에 붙여넣어 주세요.');
    }
    /* 로그인 · 권한 페이지가 온 경우 — CSV 가 아니라 웹페이지다 */
    $lead = strtolower(substr(ltrim($body), 0, 15));
    if (strpos($lead, '<!doctype') === 0 || strpos($lead, '<html') === 0) {
        return array(false, 'CSV 대신 웹페이지가 왔습니다. 시트 공유를 "링크가 있는 모든 사용자" 로 바꿔 주세요.');
    }
    if (trim($body) === '') return array(false, '받은 내용이 비어 있습니다. 탭 주소(#gid=…)가 맞는지 확인해 주세요.');
    return array(true, $body);
}

/* CSV · TSV 한 벌 — 따옴표 안의 줄바꿈 · 쉼표를 지킨다 */
function rdp_parse($text) {
    $text = str_replace("\r\n", "\n", (string)$text);
    if (substr($text, 0, 3) === "\xEF\xBB\xBF") $text = substr($text, 3);
    $first = strtok($text, "\n");
    $sep = (strpos((string)$first, "\t") !== false) ? "\t" : ',';
    $rows = array(); $row = array(); $cell = ''; $q = false;
    $n = strlen($text);
    for ($i = 0; $i < $n; $i++) {
        $ch = $text[$i];
        if ($q) {
            if ($ch === '"') {
                if ($i + 1 < $n && $text[$i + 1] === '"') { $cell .= '"'; $i++; }
                else $q = false;
            } else $cell .= $ch;
            continue;
        }
        if ($ch === '"' && $cell === '') { $q = true; continue; }
        if ($ch === $sep) { $row[] = $cell; $cell = ''; continue; }
        if ($ch === "\n") { $row[] = $cell; $rows[] = $row; $row = array(); $cell = ''; continue; }
        $cell .= $ch;
    }
    if ($cell !== '' || $row) { $row[] = $cell; $rows[] = $row; }
    /* 빈 줄 · 머리 앞의 빈 칸 줄은 걷는다 */
    $out = array();
    foreach ($rows as $r) { if (trim(implode('', $r)) !== '') $out[] = $r; }
    return $out;
}

/* 넣을 칸 목록 — 목록 칸(rows)의 칸 + 효과 줄 + 룰북(거르기용) */
function rdp_targets($def) {
    $t = array();
    foreach ($def['cols'] as $c) {
        if (in_array(isset($c['type']) ? $c['type'] : '', array('check', 'count', 'pips', 'calc', 'ro'), true)) continue;
        $t[$c['k']] = array('label' => isset($c['label']) ? $c['label'] : $c['k'], 'aka' => isset($c['aka']) ? $c['aka'] : array(), 'main' => !empty($c['main']));
        if (!empty($c['sub'])) $t[$c['sub']] = array('label' => isset($c['subLabel']) ? $c['subLabel'] : '읽는 법', 'aka' => array('루비', '루비문자', '영문', '원어'), 'main' => false);
    }
    if (!empty($def['eff']))  $t[$def['eff']]  = array('label' => isset($def['effLabel']) ? $def['effLabel'] : '효과', 'aka' => array('효과', '설명', '내용'), 'main' => false);
    if (!empty($def['eff2'])) $t[$def['eff2']] = array('label' => isset($def['eff2Label']) ? $def['eff2Label'] : '주구', 'aka' => array(), 'main' => false);
    $t['_book'] = array('label' => '룰북', 'aka' => array('룰북', '사용 룰북', '출전', '수록', '등재'), 'main' => false);
    /* 에너미 전용 — 칸이 아니라 표시(flag). 붙여 넣은 표의 값은 rdp_flag 로 읽는다 */
    $t['enemy'] = array('label' => '에너미', 'aka' => array('에너미 전용', '에너미전용', 'enemy'), 'main' => false, 'flag' => true);
    return $t;
}
/* 표시 칸 값 — 1 · O · ○ · Y · 예 · TRUE · 에너미 는 켬, 빈 칸 · 그 밖은 끔 */
function rdp_flag($v) {
    $v = mb_strtolower(trim((string)$v), 'UTF-8');
    return in_array($v, array('1', 'o', '○', '◯', '●', 'v', '✓', '✔', 'y', 'yes', '예', 'true', '에너미', '에너미 전용'), true);
}
/* 여러 줄 칸 — 효과 · 둘째 줄(주구 · 설명 · 상위특수능력) · 틀이 multi 로 정한 칸 */
function rdp_is_multi($def, $k) {
    if ((!empty($def['eff']) && $def['eff'] === $k) || (!empty($def['eff2']) && $def['eff2'] === $k)) return true;
    foreach ($def['cols'] as $c) if ($c['k'] === $k && isset($c['type']) && $c['type'] === 'multi') return true;
    return false;
}
/* 고치기 칸 하나 — 여러 줄 칸은 글칸(한 줄 다 쓴다), 고르기 칸(틀 opts)은 고를 말이 달린 글자 칸 */
function rdp_edit_field($name, $label, $val, $multi, $opts) {
    $h = '<label class="rdp-ef' . ($multi ? ' rdp-ef--w' : '') . '"><span>' . rdp_e($label) . '</span>';
    if ($multi) return $h . '<textarea class="rdp-ein" name="' . rdp_e($name) . '" rows="3">' . rdp_e($val) . '</textarea></label>';
    $id = 'rdpL' . substr(md5($name), 0, 8);
    $h .= '<input class="rdp-ein" type="text" name="' . rdp_e($name) . '" value="' . rdp_e($val) . '" autocomplete="off"' . ($opts ? ' list="' . $id . '"' : '') . '>';
    if ($opts) {
        $h .= '<datalist id="' . $id . '">';
        foreach ($opts as $o) $h .= '<option value="' . rdp_e(is_array($o) ? $o[0] : $o) . '">';
        $h .= '</datalist>';
    }
    return $h . '</label>';
}
function rdp_nows($s) { return preg_replace('/\s+/u', '', (string)$s); }   /* 머리 글자 비교 — '지정특기' = '지정 특기' */
/* 머리줄에서 칸 짐작 — 이름표가 같거나, 별칭이 같거나, 이름표를 품은 머리 */
function rdp_guess($targets, $head) {
    $map = array();
    foreach ($targets as $k => $t) {
        $cands = array_merge(array($t['label']), $t['aka']);
        $hit = -1;
        foreach ($cands as $cn) { foreach ($head as $i => $h) { if (rdp_nows($h) !== '' && rdp_nows($h) === rdp_nows($cn)) { $hit = $i; break 2; } } }
        if ($hit < 0) foreach ($head as $i => $h) { if ($t['label'] !== '' && mb_strpos(trim($h), $t['label']) !== false) { $hit = $i; break; } }
        $map[$k] = $hit;
    }
    return $map;
}
/* 머리줄 찾기 — 앞 12줄 중 머리 글자가 칸 이름표 · 별칭과 **똑같이** 맞는 수가 가장 많은 줄.
   시트 위쪽의 안내 줄 · '데이터 템플릿' 줄을 건너뛴다(시노비가미 배경 탭은 넷째 줄이 머리다) */
function rdp_head_at($targets, $rows) {
    $best = 0; $bi = 0;
    for ($i = 0, $m = min(12, count($rows)); $i < $m; $i++) {
        $n = 0;
        foreach ($targets as $t) {
            $cands = array_map('rdp_nows', array_merge(array($t['label']), $t['aka']));
            foreach ($rows[$i] as $h) { $h = rdp_nows($h); if ($h !== '' && in_array($h, $cands, true)) { $n++; break; } }
        }
        if ($n > $best) { $best = $n; $bi = $i; }
    }
    return $bi;
}
/* roll20 서식 걷기 — [글](#"" style="…") 꼴 링크 · **굵게** · 줄 앞 ≫.
   시노비가미 데이터 시트는 칸마다 이 서식을 품는다. 서식이 있는 칸에서만 짝 없는 [ ] 도 걷는다
   (보통 칸의 [주문] 같은 글자는 그대로 둔다) */
function rdp_clean($s) {
    $s = str_replace("\r", '', (string)$s);
    if (strpos($s, '](#') === false && strpos($s, '**') === false) return trim($s);
    /* 한 줄에 띄어 붙은 서식 둘("[감추기 | 강점](#…) [개요](#…)")은 줄을 나눈다 — 앞쪽이 사양 줄이다(rdp_spec) */
    $s = preg_replace('/(\]\(#[^)]*\))[ \t]+\[/u', "\$1\n[", $s);
    $prev = null;
    while ($prev !== $s) { $prev = $s; $s = preg_replace('/\[([^\[\]]*)\]\(#[^)]*\)/u', '$1', $s); }
    $s = str_replace(array('**', '[', ']'), '', $s);
    $s = preg_replace('/[ \t\x{3000}]+/u', ' ', $s);
    $s = preg_replace('/^ *≫ *| *≫ *$/mu', '', $s);
    $s = preg_replace('/ *\n */u', "\n", $s);
    return trim($s);
}
/* 효과 첫 줄의 사양 — "공격 | 간격 1 | 코스트 없음" · "짐승의 마음 | 장점 | 필요 공적점 1".
   조각마다: 이름이면 넘기고, 칸 이름표(별칭)를 품으면 그 뒤가 값, 칸의 고르기 값과 같으면 그 칸.
   빈 칸만 채운다(시트에 따로 있는 열이 먼저). 조각을 다 알아들었을 때만 그 줄을 효과에서 뺀다
   (못 알아본 조각이 있으면 줄을 남겨 둔다 — 글이 사라지지 않게) */
function rdp_spec(&$v, $def, $targets, $main, $effk) {
    if ($effk === '' || !isset($v[$effk]) || $v[$effk] === '') return;
    $lines = explode("\n", $v[$effk]);
    if (strpos($lines[0], '|') === false) return;
    $opts = array();
    foreach ($def['cols'] as $c) if (!empty($c['opts'])) $opts[$c['k']] = $c['opts'];
    $used = true;
    foreach (array_map('trim', explode('|', $lines[0])) as $seg) {
        if ($seg === '' || ($main !== '' && $seg === $v[$main])) continue;
        $hit = false;
        foreach ($targets as $k => $t) {                           /* 이미 찬 칸도 알아듣기는 한다(값은 안 덮는다) */
            if ($k === $main || $k === $effk || $k === '_book' || !empty($t['flag'])) continue;
            $hit = false;
            foreach (array_merge(array($t['label']), $t['aka']) as $cn) {
                if ($cn === '' || ($p = mb_strpos($seg, $cn)) === false) continue;
                $x = trim(mb_substr($seg, $p + mb_strlen($cn)));
                if ($x !== '') { if ($v[$k] === '') $v[$k] = $x; $hit = true; break; }
            }
            if (!$hit && isset($opts[$k]) && in_array($seg, $opts[$k], true)) { if ($v[$k] === '') $v[$k] = $seg; $hit = true; }
            if ($hit) break;
        }
        if (!$hit) $used = false;
    }
    if ($used) { array_shift($lines); $v[$effk] = trim(implode("\n", $lines)); }
}
/* [개요 떼기] 틀의 eff2Dash(시노비가미 인법) — 효과에 줄표(——— · 두 개 이상)가 든 줄이 있으면 마지막 그 줄부터 끝까지를 둘째 칸(개요)으로.
   ('범용 인법 ——— …' · '유파 : 히라사카 기관 ——— …' 머리째로 — Roll20 올인원 자동완성이 나누던 규칙과 같다)
   둘째 칸을 따로 맞춰 값이 있으면 두지 않는다 · 첫 줄은 효과로 남긴다 (12-06) */
function rdp_dash(&$v, $def, $effk) {
    if ($effk === '' || empty($def['eff2']) || empty($def['eff2Dash'])) return;
    $k2 = $def['eff2'];
    if (!isset($v[$effk]) || $v[$effk] === '' || (isset($v[$k2]) && $v[$k2] !== '')) return;
    $lines = explode("\n", $v[$effk]);
    $at = -1;
    foreach ($lines as $i => $l) if ($i > 0 && preg_match('/[\x{2014}\x{2015}\x{2500}]{2,}/u', $l)) $at = $i;
    if ($at < 0) return;
    $v[$k2] = trim(implode("\n", array_slice($lines, $at)));
    $v[$effk] = trim(implode("\n", array_slice($lines, 0, $at)));
}
/* 맞춘 대로 넣는다(갈아 끼우기 · 더하기 — 아래) — 이름이 빈 줄은 건너뛴다. 이름 칸이 여러 줄이면 마지막 줄이 이름, 앞줄은 읽는 법.
   [머리줄이 또 나오면] 건너뛴다. [구획 줄] 이름 · 룰북이 비고 짧은 글 하나가 있는 줄(하스바 인군 · 공격 인법 …)은
   다음 줄들의 묶음 이름이 된다 — 룰 데이터 찾기에서 유파 이름으로 찾아진다(_grp).
   [【이름】 뒤] 원어 · 쪽수(接近戦攻撃 기본p78)는 읽는 법 자리로 */
function rdp_import($rule, $kind, $def, $rows, $map, $mode = 'swap', $dup = 'skip', $all_enemy = false) {
    global $T;
    $targets = rdp_targets($def);
    $main = ''; $sub = '';
    foreach ($def['cols'] as $c) if (!empty($c['main'])) { $main = $c['k']; $sub = !empty($c['sub']) ? $c['sub'] : ''; break; }
    $effk = !empty($def['eff']) ? $def['eff'] : '';
    $re = sql_real_escape_string($rule); $ke = sql_real_escape_string($kind);
    /* [갈아 끼우기 swap] 시트에서 온 줄만 지운다 — 홈페이지 줄(_man)과 그 시트 때 이름(_src) · 지운 줄(_xdel)의 이름은 시트에서 다시 안 넣는다.
       [더하기 add] 아무것도 안 지운다 — 넣는 줄은 홈페이지 줄(_man). 이름이 이미 있으면 $dup('skip' 건너뛰기 · 'over' 덮어쓰기).
       @return array(n 넣은 줄, keep 지킨 이름이라 건너뛴 시트 줄, skip 같은 이름이라 건너뛴 줄, up 덮어쓴 줄) */
    $res = array('n' => 0, 'keep' => 0, 'skip' => 0, 'up' => 0);
    $have = array(); $keep = array(); $drop = array(); $top = 0;
    $r = sql_query("SELECT rd_id, rd_name, rd_cols, rd_order FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '{$ke}'", false);
    while ($r && ($x = sql_fetch_array($r))) {
        $c = json_decode((string)$x['rd_cols'], true);
        if (!is_array($c)) $c = array();
        if ($mode === 'swap' && empty($c['_man'])) { $drop[] = (int)$x['rd_id']; continue; }
        $top = max($top, (int)$x['rd_order']);
        $have[$x['rd_name']] = array((int)$x['rd_id'], $c);
        if (!empty($c['_man'])) { $keep[$x['rd_name']] = 1; if (!empty($c['_src'])) $keep[(string)$c['_src']] = 1; }
    }
    if ($drop) sql_query("DELETE FROM `{$T['rd']}` WHERE rd_id IN (" . implode(',', $drop) . ")");
    $r = sql_query("SELECT rd_name FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '_xdel' AND rd_sub = '{$ke}'", false);
    while ($r && ($x = sql_fetch_array($r))) $keep[$x['rd_name']] = 1;
    $emap = isset($map['enemy']) && (int)$map['enemy'] >= 0;      /* 에너미 칸을 맞췄나 — 안 맞췄으면 덮어쓸 때 그 줄의 표시를 둔다 */
    $grp = ''; $gtop = ''; $gsub = '';
    $mi = ($main !== '' && isset($map[$main])) ? (int)$map[$main] : -1;
    $hname = ($mi >= 0 && isset($rows[0][$mi])) ? rdp_nows($rows[0][$mi]) : '';
    foreach ($rows as $ri => $r) {
        if ($ri === 0) continue;                                   /* 머리줄 */
        $v = array();
        foreach ($targets as $k => $t) {
            $i = isset($map[$k]) ? (int)$map[$k] : -1;
            $v[$k] = ($i >= 0 && isset($r[$i])) ? rdp_clean($r[$i]) : '';
        }
        $name = $main !== '' ? $v[$main] : '';
        $sv = $sub !== '' ? $v[$sub] : '';
        if (preg_match('/^【([^】]+)】\s*(.*)$/su', $name, $m)) {
            $name = trim(str_replace('※', '', $m[1]));
            if ($sv === '' && trim($m[2]) !== '') $sv = trim(preg_replace('/\s+/u', ' ', $m[2]));
        }
        if (strpos($name, "\n") !== false) {
            $lines = array_values(array_filter(array_map('trim', explode("\n", $name)), 'strlen'));
            $name = array_pop($lines);
            if ($sv === '' && $lines) $sv = implode(' · ', $lines);
        }
        /* 이름 칸에 구획 이름만 있는 줄(오의 개발 탭의 ',강점,,,')도 구획 줄이다 — 다른 칸이 전부 비었다 */
        $only = ($name !== '');
        foreach ($v as $k => $x) { if ($k !== $main && $x !== '') { $only = false; break; } }
        if ($only) $name = '';
        if ($name === '') {
            /* 구획 줄 — 글이 둘 이상(이름 + 설명)이면 큰 묶음(유파), 이름뿐이면 그 안의 작은 묶음(유파 인법 · 인법: 이가) */
            $cells = array();
            if ($v['_book'] === '') foreach ($r as $x) { $x = rdp_clean($x); if ($x !== '') $cells[] = $x; }
            if ($cells && mb_strlen($cells[0], 'UTF-8') <= 40 && strpos($cells[0], "\n") === false) {
                if (count($cells) > 1) { $gtop = $cells[0]; $gsub = ''; } else $gsub = $cells[0];
                $grp = implode(' · ', array_filter(array($gtop, $gsub), 'strlen'));
            }
            continue;
        }
        /* [안 채운 줄] 이름 자리에 머리 글자가 그대로 있는 줄 — 구획마다 되풀이되는 머리줄('인법명'),
           효과 첫 줄이 '이름 | 장점 | …' 인 빈 틀 줄(시노비가미 배경 탭의 유파 칸 168줄) */
        if ($hname !== '' && rdp_nows($name) === $hname) continue;
        if ($hname !== '' && $effk !== '' && $v[$effk] !== '') {
            $e0 = explode("\n", $v[$effk]);
            $e0 = explode('|', $e0[0]);
            if (count($e0) > 1 && rdp_nows($e0[0]) === $hname) continue;
        }
        if ($main !== '') $v[$main] = $name;
        rdp_spec($v, $def, $targets, $main, $effk);
        rdp_dash($v, $def, $effk);
        $cols = array();
        foreach ($v as $k => $x) { if ($k === $main || $k === $sub || $k === '_book' || $k === 'enemy' || $x === '') continue; $cols[$k] = $x; }
        if ($all_enemy || (isset($v['enemy']) && rdp_flag($v['enemy']))) $cols['enemy'] = 1;
        if ($grp !== '') $cols['_grp'] = $grp;
        $qsub  = sql_real_escape_string(mb_substr($sv, 0, 250, 'UTF-8'));
        $qbook = sql_real_escape_string(mb_substr($v['_book'], 0, 100, 'UTF-8'));
        if ($mode === 'swap') {
            if (isset($keep[$name])) { $res['keep']++; continue; }
            $order = (int)$ri;
        } else {
            $cols['_man'] = 1;
            if (isset($have[$name])) {
                if ($dup !== 'over') { $res['skip']++; continue; }
                $oc = $have[$name][1];
                if (!$emap && !$all_enemy && !empty($oc['enemy'])) $cols['enemy'] = 1;
                if (!empty($oc['_src'])) $cols['_src'] = (string)$oc['_src'];
                elseif (empty($oc['_man'])) $cols['_src'] = $name;
                sql_query("UPDATE `{$T['rd']}` SET rd_sub = '{$qsub}', rd_book = '{$qbook}',
                            rd_cols = '" . sql_real_escape_string(json_encode($cols, JSON_UNESCAPED_UNICODE)) . "' WHERE rd_id = " . (int)$have[$name][0]);
                $res['up']++;
                continue;
            }
            $order = $top + (int)$ri;
        }
        sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '{$re}', rd_kind = '{$ke}',
                    rd_name = '" . sql_real_escape_string(mb_substr($name, 0, 250, 'UTF-8')) . "',
                    rd_sub = '{$qsub}', rd_book = '{$qbook}',
                    rd_cols = '" . sql_real_escape_string(json_encode($cols, JSON_UNESCAPED_UNICODE)) . "',
                    rd_order = {$order}");
        if ($mode !== 'swap') $have[$name] = array((int)sql_insert_id(), $cols);
        $res['n']++;
    }
    return $res;
}

/* ── 어느 룰 · 어느 종류 ─────────────────────────────────────── */
$counts = array();
$r = sql_query("SELECT rd_rule, rd_kind, COUNT(*) AS c FROM `{$T['rd']}` GROUP BY rd_rule, rd_kind", false);
while ($r && ($x = sql_fetch_array($r))) {
    $counts[$x['rd_rule']][$x['rd_kind']] = (int)$x['c'];
}
$rules = array();
/* 'all' = 공통 — 룰 틀이 아니라 단어장만 있던 자리. 단어장이 남아 있을 때만 선다(칸 목록으로 옮기는 중) */
if (!empty($counts['all']['_word'])) $rules['all'] = array('name' => '공통', 'theme' => array('chip' => '#8a837d'));
foreach (sht_rules() as $r) { $t = sht_tpl($r); if ($t) $rules[$r] = $t; }
$rule = isset($_REQUEST['rule']) ? preg_replace('/[^a-z0-9]/', '', $_REQUEST['rule']) : '';
if (!isset($rules[$rule])) { foreach ($rules as $rk => $rt) { if ($rk !== 'all') { $rule = $rk; break; } } }
$tpl   = $rules[$rule];
/* 종류 — 틀의 목록 칸(어빌리티 · 장서 …) + 칸 목록(칸마다 고를 말 — sheet.lib.php 칸 목록).
   단어장(칸을 가리지 않고 뜨던 말)은 남은 말이 있을 때만 — 칸 목록 화면 아래에서 칸으로 옮기면 비고, 비면 종류째 없다 */
$kinds = ($rule === 'all') ? array() : sht_rd_kinds($tpl);
if ($rule !== 'all') $kinds['_opt'] = array('label' => '칸 목록');
if (!empty($counts[$rule]['_word'])) $kinds['_word'] = array('label' => '단어장');
$kind  = isset($_REQUEST['kind']) ? preg_replace('/[^a-z0-9_]/', '', $_REQUEST['kind']) : '';
if (!isset($kinds[$kind])) { $kk = array_keys($kinds); $kind = $kk[0]; }
$is_word = ($kind === '_word');
$is_opt  = ($kind === '_opt');
$def = ($kind !== '' && !$is_word && !$is_opt) ? $kinds[$kind] : null;
$opts = ($rule !== 'all') ? sht_opts($rule, $tpl) : array();
$OPT_MODES = array('only' => '목록만', 'free' => '목록 + 직접', 'multi' => '여러 개');

/* ROLL20 — 스크립트 ⚙ 자동완성의 '데이터 주소'(ruledata.js.php · sheet.lib.php 'roll20 자동완성')와
   스크립트의 '홈페이지로 보내기' 주소 · 열쇠(import.roll20.php — 열쇠는 따로). 룰 · 종류와 상관없는 화면 */
$is_r20 = !empty($_REQUEST['r20']);
if ($is_r20) {
    $def = null; $is_opt = false; $is_word = false;
    if (isset($_POST['act']) && $_POST['act'] === 'r20key')   { sht_r20_key(true, true); goto_url('./ruledata.php?r20=1&rekey=1'); }
    if (isset($_POST['act']) && $_POST['act'] === 'r20inkey') { sht_r20_key(true, true, '_r20in'); goto_url('./ruledata.php?r20=1&rekey=1'); }
    $r20key = sht_r20_key(true);
    $r20 = sht_r20_stat();
    /* Roll20 은 https 라 http 주소는 막힌다(스크립트도 보내기 주소는 https 만 받는다) — 이 화면을 http 로 열어도 https 로 */
    $r20base = preg_replace('~^http://~i', 'https://', G5_URL) . '/skin/board/character/sheet/';
    $r20url = $r20base . 'ruledata.js.php?k=' . $r20key;     /* 스크립트가 매번 새로 받는다(no-cache) — 판(v)은 주소에 안 붙인다 */
    $r20inkey = sht_r20_key(true, false, '_r20in');
    $r20inurl = $r20base . 'import.roll20.php';
}
$r20n = 0;
foreach (sht_r20_lists() as $r20s => $r20k) $r20n += isset($counts[$r20k[0]][$r20k[1]]) ? $counts[$r20k[0]][$r20k[1]] : 0;

/* NPC — NPC · 에너미 보관소(11-18). 할 일 · 내려받기 · 레일 수는 npc.admin.php, 화면은 main 안의 npc_admin_view() */
$is_npc = !$is_r20 && !empty($_REQUEST['npc']);
if ($is_npc) { $def = null; $is_opt = false; $is_word = false; }
include_once(dirname(__FILE__) . '/npc.admin.php');

/* 칸 목록 — 칸 하나를 통째로 갈아 끼운다(sht_opt_save). 단어장에서 옮긴 말 · 버린 말은 그 단어장에서 뺀다 */
$fkey = isset($_REQUEST['f']) ? preg_replace('/[^a-zA-Z0-9_.]/', '', $_REQUEST['f']) : '';
if ($is_opt && !isset($opts[$fkey])) { $fk = array_keys($opts); $fkey = $fk ? $fk[0] : ''; }
if ($is_opt && $fkey !== '' && isset($_POST['act']) && ($_POST['act'] === 'opts' || $_POST['act'] === 'opt_reset')) {
    $back = './ruledata.php?rule=' . $rule . '&kind=_opt&f=' . urlencode($fkey);
    if ($_POST['act'] === 'opt_reset') { sht_opt_reset($rule, $fkey); goto_url($back . '&reset=1'); }
    $vs = (isset($_POST['v']) && is_array($_POST['v'])) ? $_POST['v'] : array();
    $ss = (isset($_POST['s']) && is_array($_POST['s'])) ? $_POST['s'] : array();
    $list = array();
    /* 딸린 칸(틀 optCols — 법식 · 조건 · 상위 유파 · 경력 · 기관) — a[칸][] 가 말 줄과 같은 차례로 온다 */
    $as = (isset($_POST['a']) && is_array($_POST['a'])) ? $_POST['a'] : array();
    foreach ($vs as $i => $v) {
        $at = array();
        foreach ($opts[$fkey]['cols'] as $c) if (isset($as[$c['k']][$i])) $at[$c['k']] = stripslashes((string)$as[$c['k']][$i]);
        $list[] = array(stripslashes((string)$v), isset($ss[$i]) ? stripslashes((string)$ss[$i]) : '', $at);
    }
    $n = sht_opt_save($rule, $fkey, isset($_POST['mode']) ? (string)$_POST['mode'] : 'free', !empty($_POST['used']), $list);
    $wr = (isset($_POST['wr']) && is_array($_POST['wr'])) ? $_POST['wr'] : array();
    $ww = (isset($_POST['ww']) && is_array($_POST['ww'])) ? $_POST['ww'] : array();
    foreach ($wr as $i => $x) {
        $x = (string)$x;
        if (($x !== $rule && $x !== 'all') || !isset($ww[$i])) continue;
        sql_query("DELETE FROM `{$T['rd']}` WHERE rd_kind = '_word' AND rd_rule = '" . sql_real_escape_string($x) . "'
                    AND rd_name = '" . sql_real_escape_string(stripslashes((string)$ww[$i])) . "'");
    }
    goto_url($back . '&saved=' . $n);
}

/* 단어장 — 한 줄에 하나. 저장하면 이 룰의 단어장을 통째로 갈아 끼운다 */
if ($is_word && isset($_POST['act']) && $_POST['act'] === 'words') {
    $lines = preg_split('/\r?\n/', stripslashes(isset($_POST['words']) ? (string)$_POST['words'] : ''));
    $seen = array(); $n = 0;
    $re = sql_real_escape_string($rule);
    sql_query("DELETE FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '_word'");
    foreach ($lines as $i => $w) {
        $w = mb_substr(trim(preg_replace('/\s+/u', ' ', $w)), 0, 250, 'UTF-8');
        if ($w === '' || isset($seen[$w])) continue;
        $seen[$w] = 1;
        sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '{$re}', rd_kind = '_word', rd_name = '" . sql_real_escape_string($w) . "', rd_cols = '', rd_order = " . (int)$i);
        $n++;
    }
    goto_url('./ruledata.php?rule=' . $rule . '&kind=' . ($n ? '_word' : '_opt') . '&done=' . $n);
}

$src = $def ? sql_fetch("SELECT * FROM `{$T['rdsrc']}` WHERE rs_rule = '" . sql_real_escape_string($rule) . "' AND rs_kind = '" . sql_real_escape_string($kind) . "'", false) : null;
if (!$src || empty($src['rs_rule'])) $src = null;

/* ── 할 일 ───────────────────────────────────────────────────── */
/* 주소 칸 — 받아 둔 주소, 없으면 틀이 알려 준 자료 시트(rows.src — 시노비가미 인법 · 배경) */
$msg = ''; $step = ''; $parsed = null; $raw = ''; $url = $src ? $src['rs_url'] : (!empty($def['src']) ? $def['src'] : ''); $map = null;
$act = isset($_POST['act']) ? $_POST['act'] : '';

/* ── 줄 하나 — 고치기 · 새 줄 · 복제 · 지우기(11-18) ──────────────────────
   [홈페이지 줄] 여기서 고치거나 새로 넣은 줄은 rd_cols._man = 1 — 시트 다시 받기 · 넣기(갈아 끼우기)가 지운 뒤 다시 넣지 않는다(rdp_import).
     시트에서 온 줄을 처음 고치면 그때 이름을 _src 에 — 이름을 바꿔도 다시 받기가 옛 이름 줄을 되살리지 않게.
   [지운 줄] 시트에서 온 줄(고친 줄이면 _src)을 지우면 rd_kind '_xdel' 한 줄(rd_sub = 종류, rd_name = 이름) — 다시 받기가 건너뛴다.
     SOURCE 의 되살리기(↺)가 비운다.
   [에너미 전용] rd_cols.enemy = 1 — Roll20 자동완성이 같은 목록 안에서 표시한다(sheet.lib.php sht_r20_data).
   [목록 자리] 찾기(q) · 걸러 보기(fe: n 일반 · e 에너미) · 쪽(p)은 고치고 돌아올 때도 그대로($lst) */
$lq  = isset($_GET['q']) ? trim(stripslashes((string)$_GET['q'])) : '';
$lf  = (isset($_GET['fe']) && ($_GET['fe'] === 'n' || $_GET['fe'] === 'e')) ? $_GET['fe'] : '';
$lp  = isset($_GET['p']) ? max(1, (int)$_GET['p']) : 1;
$lst = ($lq !== '' ? '&q=' . urlencode($lq) : '') . ($lf !== '' ? '&fe=' . $lf : '') . ($lp > 1 ? '&p=' . $lp : '');
$eid  = isset($_GET['id']) ? max(0, (int)$_GET['id']) : 0;
$enew = !$eid && !empty($_GET['new']);
if ($def && in_array($act, array('row_save', 'row_copy', 'row_del', 'xdel_clear'), true)) {
    $back = './ruledata.php?rule=' . $rule . '&kind=' . $kind . $lst;
    $re = sql_real_escape_string($rule); $ke = sql_real_escape_string($kind);
    if ($act === 'xdel_clear') {
        sql_query("DELETE FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '_xdel' AND rd_sub = '{$ke}'");
        goto_url($back . '&xclr=1');
    }
    $old = $eid ? sql_fetch("SELECT * FROM `{$T['rd']}` WHERE rd_id = {$eid} AND rd_rule = '{$re}' AND rd_kind = '{$ke}'", false) : null;
    if (!$old || empty($old['rd_id'])) $old = null;
    $oc = $old ? json_decode((string)$old['rd_cols'], true) : null;
    if (!is_array($oc)) $oc = array();
    if ($act === 'row_del') {
        if (!$old) alert('줄을 찾지 못했습니다.');
        sql_query("DELETE FROM `{$T['rd']}` WHERE rd_id = {$eid}");
        $xn = empty($oc['_man']) ? (string)$old['rd_name'] : (!empty($oc['_src']) ? (string)$oc['_src'] : '');
        if ($xn !== '') {
            $xe = sql_real_escape_string($xn);
            sql_query("DELETE FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '_xdel' AND rd_sub = '{$ke}' AND rd_name = '{$xe}'");
            sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '{$re}', rd_kind = '_xdel', rd_sub = '{$ke}', rd_name = '{$xe}', rd_cols = ''");
        }
        goto_url($back . '&deleted=1#rdpRows');
    }
    /* 저장 · 복제 — 칸은 틀의 목록 칸(rdp_targets) 그대로. 여러 줄 칸(효과 · 둘째 줄 · multi)만 줄바꿈을 남긴다.
       POST 는 코어가 addslashes 를 씌워 둔다 — 벗기고 한 번만 escape */
    $in = (isset($_POST['c']) && is_array($_POST['c'])) ? $_POST['c'] : array();
    $main = ''; $sub = '';
    foreach ($def['cols'] as $c) if (!empty($c['main'])) { $main = $c['k']; $sub = !empty($c['sub']) ? $c['sub'] : ''; break; }
    $val = array();
    foreach (rdp_targets($def) as $k => $t) {
        if (!empty($t['flag'])) continue;
        $v = isset($in[$k]) ? str_replace("\r", '', stripslashes((string)$in[$k])) : '';
        $val[$k] = rdp_is_multi($def, $k) ? trim($v) : trim(preg_replace('/\s+/u', ' ', $v));
    }
    $name = ($main !== '' && isset($val[$main])) ? $val[$main] : '';
    if ($name === '') alert('이름을 적어 주세요.');
    $cols = array();
    foreach ($val as $k => $v) if ($k !== $main && $k !== $sub && $k !== '_book' && $v !== '') $cols[$k] = $v;
    if (!empty($_POST['enemy'])) $cols['enemy'] = 1;
    $grp = isset($_POST['grp']) ? trim(preg_replace('/\s+/u', ' ', stripslashes((string)$_POST['grp']))) : '';
    if ($grp !== '') $cols['_grp'] = $grp;
    $cols['_man'] = 1;
    $copy = ($act === 'row_copy' || !$old);
    if (!$copy) {
        if (!empty($oc['_src'])) $cols['_src'] = (string)$oc['_src'];
        elseif (empty($oc['_man'])) $cols['_src'] = (string)$old['rd_name'];
    } elseif ($old && $name === (string)$old['rd_name']) $name .= ' (복제)';
    $qn = sql_real_escape_string(mb_substr($name, 0, 250, 'UTF-8'));
    $set = "rd_name = '{$qn}',
            rd_sub = '" . sql_real_escape_string(mb_substr(($sub !== '' && isset($val[$sub])) ? $val[$sub] : '', 0, 250, 'UTF-8')) . "',
            rd_book = '" . sql_real_escape_string(mb_substr(isset($val['_book']) ? $val['_book'] : '', 0, 100, 'UTF-8')) . "',
            rd_cols = '" . sql_real_escape_string(json_encode($cols, JSON_UNESCAPED_UNICODE)) . "'";
    if ($copy) {
        $x = sql_fetch("SELECT MAX(rd_order) AS m FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '{$ke}'", false);
        sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '{$re}', rd_kind = '{$ke}', {$set}, rd_order = " . (($x ? (int)$x['m'] : 0) + 1));
        $eid = (int)sql_insert_id();
    } else sql_query("UPDATE `{$T['rd']}` SET {$set} WHERE rd_id = {$eid}");
    /* 같은 이름 — 막지 않고 알린다(시트에서 온 자료에 룰북마다 같은 이름이 이미 있다) */
    $x = sql_fetch("SELECT COUNT(*) AS c FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '{$ke}' AND rd_name = '{$qn}' AND rd_id <> {$eid}", false);
    goto_url($back . '&id=' . $eid . '&rsaved=1' . (($x && (int)$x['c']) ? '&dup=' . (int)$x['c'] : '') . '#rdpEd');
}

if ($def && $act !== '') {
    $url = isset($_POST['url']) ? trim(stripslashes($_POST['url'])) : $url;
    $raw = isset($_POST['raw']) ? stripslashes($_POST['raw']) : '';
    if ($act === 'refetch' && $src) { $url = $src['rs_url']; $raw = ''; }
    if ($raw === '' && $url !== '') {
        list($ok, $body) = rdp_fetch(rdp_csv_url($url));
        if (!$ok) $msg = $body; else $raw = $body;
    }
    if ($raw === '' && $msg === '') $msg = '시트 주소를 넣거나 표를 붙여넣어 주세요.';
    if ($raw !== '') {
        $parsed = rdp_parse($raw);
        $hi = rdp_head_at(rdp_targets($def), $parsed);              /* 머리줄 위의 안내 · 틀 줄은 버린다 */
        if ($hi > 0) $parsed = array_slice($parsed, $hi);
        if (count($parsed) < 2) { $msg = '읽을 줄이 없습니다.'; $parsed = null; }
    }
    if ($parsed) {
        $targets = rdp_targets($def);
        if ($act === 'import') {
            $map = array();
            foreach ($targets as $k => $t) $map[$k] = isset($_POST['map'][$k]) ? (int)$_POST['map'][$k] : -1;
        } elseif ($act === 'refetch' && $src) {
            $saved = json_decode((string)$src['rs_map'], true);
            $map = is_array($saved) ? rdp_map_by_head($saved, $parsed[0]) : rdp_guess($targets, $parsed[0]);
        }
        if ($act === 'import' || $act === 'refetch') {
            /* 넣는 방식 — 다시 받기는 늘 갈아 끼우기(시트가 원본), 넣기는 고른 대로. 더하기는 SOURCE(받은 주소 · 칸 맞춤)를 안 바꾼다 */
            $imode = ($act === 'import' && isset($_POST['imode']) && $_POST['imode'] === 'add') ? 'add' : 'swap';
            $res = rdp_import($rule, $kind, $def, $parsed, $map, $imode,
                              (isset($_POST['idup']) && $_POST['idup'] === 'over') ? 'over' : 'skip', $act === 'import' && !empty($_POST['ienemy']));
            if ($imode === 'swap') {
                /* 칸 맞춤은 머리 글자로 기억한다 — 시트 열 순서가 바뀌어도 다시 받기가 맞는다 */
                $byhead = array();
                foreach ($map as $k => $i) $byhead[$k] = ($i >= 0 && isset($parsed[0][$i])) ? trim($parsed[0][$i]) : '';
                sql_query("REPLACE INTO `{$T['rdsrc']}` SET rs_rule = '" . sql_real_escape_string($rule) . "', rs_kind = '" . sql_real_escape_string($kind) . "',
                            rs_url = '" . sql_real_escape_string($url) . "', rs_map = '" . sql_real_escape_string(json_encode($byhead, JSON_UNESCAPED_UNICODE)) . "',
                            rs_count = " . (int)$res['n'] . ", rs_datetime = '" . G5_TIME_YMDHIS . "'");
            }
            goto_url('./ruledata.php?rule=' . $rule . '&kind=' . $kind . '&done=' . $res['n'] . '&kept=' . $res['keep'] . '&skip=' . $res['skip'] . '&up=' . $res['up']);
        }
        $map = rdp_guess($targets, $parsed[0]);
        $step = 'map';
    }
}
function rdp_map_by_head($saved, $head) {
    $map = array();
    foreach ($saved as $k => $h) {
        $map[$k] = -1;
        if ($h === '') continue;
        foreach ($head as $i => $x) if (trim($x) === $h) { $map[$k] = $i; break; }
    }
    return $map;
}
if (isset($_GET['done'])) {
    $msg = (int)$_GET['done'] . '줄을 넣었습니다.';
    if (!empty($_GET['up']))   $msg .= ' · 덮어쓴 줄 ' . (int)$_GET['up'];
    if (!empty($_GET['skip'])) $msg .= ' · 이름이 같아 건너뛴 줄 ' . (int)$_GET['skip'];
    if (!empty($_GET['kept'])) $msg .= ' · 홈페이지에서 고치거나 지운 줄 ' . (int)$_GET['kept'] . '개는 그대로';
}
if (isset($_GET['rsaved']))  $msg = '저장했습니다.' . (!empty($_GET['dup']) ? ' 같은 이름의 줄이 ' . (int)$_GET['dup'] . '개 더 있습니다.' : '');
if (isset($_GET['deleted'])) $msg = '지웠습니다.';
if (isset($_GET['xclr']))    $msg = '지운 줄 기록을 비웠습니다 — 다음 다시 받기에서 시트의 그 줄들이 다시 들어옵니다.';
if (isset($_GET['saved'])) $msg = '저장했습니다 — 말 ' . (int)$_GET['saved'] . '개';
if (isset($_GET['reset'])) $msg = '틀로 돌렸습니다.';
if (isset($_GET['rekey'])) $msg = '열쇠를 바꿨습니다.';

/* 칸 목록 화면 — 고른 칸 · 이미 쓴 값(같은 룰 시트들) · 옮길 단어장 */
$fo = ($is_opt && $fkey !== '') ? $opts[$fkey] : null;
$fseen = array(); $fsheets = 0; $wtray = array();
if ($fo && $fo['mode'] !== 'rd') {
    $sq = sht_opt_seen($rule, array($fkey), $opts, 0);
    $fseen = isset($sq[$fkey]) ? $sq[$fkey] : array();
    $x = sql_fetch("SELECT COUNT(*) AS c FROM `{$T['sheet']}` WHERE sh_rule = '" . sql_real_escape_string($rule) . "'", false);
    $fsheets = $x ? (int)$x['c'] : 0;
    $r = sql_query("SELECT rd_rule, rd_name FROM `{$T['rd']}` WHERE rd_kind = '_word' AND rd_rule IN ('" . sql_real_escape_string($rule) . "', 'all')
                     ORDER BY (rd_rule = 'all'), rd_order, rd_id", false);
    while ($r && ($x = sql_fetch_array($r))) $wtray[] = $x;
}

/* 지금 들어 있는 줄 — 찾기(이름 · 읽는 법 · 칸 글자) · 에너미 걸러 보기 · 100줄씩. 고치는 줄($erow) · SOURCE 에 보일 수(홈페이지 줄 · 지운 줄) */
$rows = array(); $ltotal = 0; $lper = 100; $lpages = 1; $nman = 0; $nxdel = 0; $erow = null;
if ($def) {
    $re = sql_real_escape_string($rule); $ke = sql_real_escape_string($kind);
    $w = "rd_rule = '{$re}' AND rd_kind = '{$ke}'";
    if ($lq !== '') { $qe = sql_real_escape_string($lq); $w .= " AND (rd_name LIKE '%{$qe}%' OR rd_sub LIKE '%{$qe}%' OR rd_cols LIKE '%{$qe}%')"; }
    if ($lf === 'e') $w .= " AND rd_cols LIKE '%\"enemy\":1%'";
    elseif ($lf === 'n') $w .= " AND rd_cols NOT LIKE '%\"enemy\":1%'";
    $x = sql_fetch("SELECT COUNT(*) AS c FROM `{$T['rd']}` WHERE {$w}", false);
    $ltotal = $x ? (int)$x['c'] : 0;
    $lpages = max(1, (int)ceil($ltotal / $lper));
    if ($lp > $lpages) $lp = $lpages;
    $r = sql_query("SELECT * FROM `{$T['rd']}` WHERE {$w} ORDER BY rd_order, rd_id LIMIT " . (($lp - 1) * $lper) . ", {$lper}", false);
    while ($r && ($x = sql_fetch_array($r))) { $x['cols'] = json_decode((string)$x['rd_cols'], true); if (!is_array($x['cols'])) $x['cols'] = array(); $rows[] = $x; }
    $r = sql_query("SELECT rd_cols FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '{$ke}' AND rd_cols LIKE '%_man%'", false);
    while ($r && ($x = sql_fetch_array($r))) { $c = json_decode((string)$x['rd_cols'], true); if (is_array($c) && !empty($c['_man'])) $nman++; }
    $x = sql_fetch("SELECT COUNT(*) AS c FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind = '_xdel' AND rd_sub = '{$ke}'", false);
    $nxdel = $x ? (int)$x['c'] : 0;
    if ($eid) {
        $erow = sql_fetch("SELECT * FROM `{$T['rd']}` WHERE rd_id = {$eid} AND rd_rule = '{$re}' AND rd_kind = '{$ke}'", false);
        if (!$erow || empty($erow['rd_id'])) { $erow = null; $eid = 0; }
        else { $erow['cols'] = json_decode((string)$erow['rd_cols'], true); if (!is_array($erow['cols'])) $erow['cols'] = array(); }
    }
}
/* 목록 자리 주소(HTML 용) — $lbase 는 쪽 빼고, $lhere 는 지금 쪽까지 */
$lbase = '?rule=' . $rule . '&amp;kind=' . $kind . ($lq !== '' ? '&amp;q=' . rdp_e(urlencode($lq)) : '') . ($lf !== '' ? '&amp;fe=' . $lf : '');
$lhere = $lbase . ($lp > 1 ? '&amp;p=' . $lp : '');
$show = array();
if ($def) foreach ($def['cols'] as $c) if (empty($c['main']) && !in_array(isset($c['type']) ? $c['type'] : '', array('check', 'count', 'pips', 'calc', 'ro'), true)) $show[] = $c;
?><!doctype html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>룰 데이터 · <?php echo $is_r20 ? 'ROLL20' : ($is_npc ? 'NPC' : rdp_e($tpl['name'])) ?></title>
<link rel="stylesheet" href="<?php echo G5_URL ?>/css/mnt-tokens.css?v=<?php echo @filemtime(G5_PATH . '/css/mnt-tokens.css') ?>">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@500;700;800&display=swap">
<link rel="stylesheet" href="<?php echo G5_URL ?>/skin/board/character/sheet/sheet.css?v=<?php echo @filemtime(dirname(__FILE__) . '/sheet.css') ?>">
<style>
body { margin: 0; padding: 24px; background: var(--mnt-surface-alt); color: var(--mnt-text-strong); font-family: var(--mnt-font); font-size: 12px; }
.rdp { display: flex; gap: 22px; max-width: 1180px; margin: 0 auto; align-items: flex-start; }
.rdp-rail { width: 184px; flex: none; display: flex; flex-direction: column; gap: 6px; position: sticky; top: 24px; }
.rdp-rl { height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-lg); background: var(--mnt-surface); text-decoration: none; color: var(--mnt-text-strong); font-size: 11.5px; }
.rdp-rl em { margin-left: auto; font-style: normal; font-family: Montserrat, var(--mnt-font); font-size: 10px; color: var(--mnt-text-faint); }
.rdp-rl.on { background: var(--mnt-text-strong); border-color: var(--mnt-text-strong); color: var(--mnt-surface); }
.rdp-rl.zero { color: var(--mnt-text); }
.rdp-dot { width: 8px; height: 8px; border-radius: 2px; flex: none; }
.rdp-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px; padding: 20px 22px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-lg); background: var(--mnt-surface); }
.rdp-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.rdp-kind { height: 26px; display: inline-flex; align-items: center; gap: 6px; padding: 0 11px; border: 1px solid var(--mnt-line); border-radius: 13px; text-decoration: none; color: var(--mnt-text); font-size: 11px; }
.rdp-kind em { font-style: normal; font-family: Montserrat, var(--mnt-font); font-size: 10px; color: var(--mnt-text-faint); }
.rdp-kind.on { background: var(--mnt-text-strong); border-color: var(--mnt-text-strong); color: var(--mnt-surface); }
.rdp-in { flex: 1; min-width: 200px; height: 30px; padding: 0 10px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-sm); font-family: inherit; font-size: 11.5px; background: var(--mnt-surface-alt); }
.rdp-ta { width: 100%; box-sizing: border-box; min-height: 90px; padding: 8px 10px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-sm); font-family: monospace; font-size: 11px; background: var(--mnt-surface-alt); }
.rdp-msg { padding: 8px 12px; border-radius: var(--mnt-radius-sm); background: var(--mnt-surface-alt); font-size: 11.5px; }
.rdp-map { display: flex; flex-wrap: wrap; gap: 6px; }
.rdp-map label { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 4px 0 9px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-sm); font-size: 11px; }
.rdp-map select { height: 22px; border: 0; background: var(--mnt-surface-alt); font-family: inherit; font-size: 11px; }
.rdp-tbl { width: 100%; border-collapse: collapse; table-layout: fixed; }
.rdp-tbl th { font-weight: 400; font-size: 10px; color: var(--mnt-text); text-align: left; padding: 0 8px 6px; border-bottom: 1px solid var(--mnt-line); }
.rdp-tbl td { font-size: 11.5px; padding: 7px 8px; border-bottom: 1px solid var(--mnt-line); vertical-align: top; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rdp-tbl td small { display: block; font-size: 10px; color: var(--mnt-text); }
/* 칸 목록 — 왼쪽 칸 나무(틀의 구역 차례) · 오른쪽 고른 칸 */
.rdp-fl { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 22px; align-items: start; }
.rdp-tree { display: flex; flex-direction: column; gap: 12px; }
.rdp-tgrp { display: flex; flex-direction: column; gap: 1px; }
.rdp-ti { height: 28px; display: flex; align-items: center; gap: 8px; padding: 0 8px; border-radius: var(--mnt-radius-sm); text-decoration: none; font-size: 11.5px; color: var(--mnt-text-strong); }
.rdp-ti:hover { background: var(--mnt-surface-alt); }
.rdp-ti.zero { color: var(--mnt-text); }
.rdp-ti em { margin-left: auto; font-style: normal; font-family: Montserrat, var(--mnt-font); font-size: 10px; color: var(--mnt-text-faint); }
.rdp-tm { font-size: 9.5px; color: var(--mnt-text-faint); white-space: nowrap; }
.rdp-ti.on { background: var(--mnt-text-strong); color: var(--mnt-surface); }
.rdp-ti.on em, .rdp-ti.on .rdp-tm { color: var(--mnt-surface); opacity: .7; }
.rdp-fe { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.rdp-ft { display: flex; align-items: baseline; gap: 8px; }
.rdp-ft b { font-size: 16px; }
.rdp-ft code { font-size: 10.5px; color: var(--mnt-text-faint); }
.rdp-rdsrc { padding: 12px 14px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-sm); background: var(--mnt-surface-alt); font-size: 11.5px; }
.rdp-seg { display: inline-flex; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-pill); overflow: hidden; }
.rdp-seg label { position: relative; cursor: pointer; }
.rdp-seg label + label { border-left: 1px solid var(--mnt-line); }
.rdp-seg input { position: absolute; opacity: 0; pointer-events: none; }
.rdp-seg span { height: 26px; display: inline-flex; align-items: center; padding: 0 12px; font-size: 11px; color: var(--mnt-text); }
.rdp-seg input:checked + span { background: var(--mnt-text-strong); color: var(--mnt-surface); }
.rdp-seg input:focus-visible + span { outline: 2px solid var(--mnt-focus); outline-offset: -2px; }
.rdp-chk { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--mnt-text); cursor: pointer; }
.rdp-src { height: 16px; display: inline-flex; align-items: center; padding: 0 5px; border-radius: 3px; background: var(--mnt-surface-alt); font-weight: 400; letter-spacing: .04em; color: var(--mnt-text-faint); }
.rdp-otbl { width: 100%; border-collapse: collapse; table-layout: fixed; }
.rdp-otbl th { font-weight: 400; font-size: 10px; color: var(--mnt-text); text-align: left; padding: 0 6px 6px; border-bottom: 1px solid var(--mnt-line); }
.rdp-otbl td { padding: 3px 6px; border-bottom: 1px solid var(--mnt-line); vertical-align: middle; }
.rdp-otbl tr.is-drag { opacity: .4; }
/* 딸린 칸이 있는 칸(법식 · 조건 · 경력 · 기관) — 표가 넓어 좁은 화면에서는 옆으로 민다. 긴 칸은 글이 자라는 만큼 높이도 */
.rdp-otw { overflow-x: auto; }
.rdp-otbl.has-cols { min-width: 900px; }
.rdp-otbl.has-cols td { vertical-align: top; }
.rdp-oin--m { display: block; min-height: 26px; padding: 4px 8px; line-height: 1.5; resize: vertical; overflow-y: hidden; }
.rdp-grip { display: inline-block; width: 8px; height: 14px; vertical-align: middle; cursor: grab;
    background: radial-gradient(circle, var(--mnt-text-faint) 1px, transparent 1.5px) 0 0 / 4px 4px; }
.rdp-oin { width: 100%; box-sizing: border-box; height: 26px; padding: 0 8px; border: 1px solid transparent; border-radius: var(--mnt-radius-sm); background: none; font-family: inherit; font-size: 12px; color: var(--mnt-text-strong); }
.rdp-oin:hover { border-color: var(--mnt-line); }
.rdp-oin:focus { border-color: var(--mnt-line-strong); background: var(--mnt-surface-alt); outline: none; }
.rdp-oin--s { font-size: 11px; color: var(--mnt-text); }
.rdp-x { width: 24px; height: 24px; border: 0; border-radius: var(--mnt-radius-sm); background: none; font-size: 15px; color: var(--mnt-text-faint); cursor: pointer; }
.rdp-x:hover { background: var(--mnt-surface-alt); color: var(--mnt-text-strong); }
.rdp-tray { display: flex; flex-wrap: wrap; gap: 5px; }
.rdp-tc, .rdp-tc-in { height: 24px; display: inline-flex; align-items: center; gap: 4px; font-family: inherit; font-size: 11px; color: var(--mnt-text-strong); cursor: pointer; }
.rdp-tc { padding: 0 9px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-pill); background: var(--mnt-surface); }
.rdp-tc:hover { border-color: var(--mnt-text-strong); }
.rdp-tc em { font-style: normal; font-family: Montserrat, var(--mnt-font); font-size: 9.5px; color: var(--mnt-text-faint); }
.rdp-tc--w { padding: 0 2px 0 0; }
.rdp-tc-in { padding: 0 2px 0 9px; border: 0; background: none; }
.rdp-tc-x { width: 20px; height: 20px; border: 0; border-radius: 50%; background: none; font-size: 13px; color: var(--mnt-text-faint); cursor: pointer; }
.rdp-tc-x:hover { background: var(--mnt-surface-alt); color: var(--mnt-text-strong); }
/* ROLL20 — 데이터 주소 · 보내기 주소 · 보내기 열쇠 줄 · 복사(누르면 잠깐 ✓) · 열쇠 바꾸기 */
.rdp-r20in { font-family: monospace; font-size: 11px; }
.rdp-r20b svg { display: block; }
.rdp-r20b .ic-ok, .rdp-r20b.is-done .ic-cp { display: none; }
.rdp-r20b.is-done .ic-ok { display: block; }
.rdp-tbl a { color: inherit; text-decoration: none; }
.rdp-tbl a:hover { text-decoration: underline; }
/* 줄 고치기 · 찾기(11-18) — 고치기 칸은 짧은 칸이 줄지어 서고 여러 줄 칸(효과 …)은 한 줄 다 쓴다 */
.rdp-eg { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px 10px; }
.rdp-ef { display: flex; flex-direction: column; gap: 3px; min-width: 0; font-size: 10px; color: var(--mnt-text); }
.rdp-ef--w { grid-column: 1 / -1; }
.rdp-ein { width: 100%; box-sizing: border-box; height: 30px; padding: 0 9px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-sm); background: var(--mnt-surface-alt); font-family: inherit; font-size: 12px; color: var(--mnt-text-strong); }
textarea.rdp-ein { height: auto; min-height: 60px; padding: 7px 9px; line-height: 1.55; resize: vertical; overflow-y: hidden; }
.rdp-ein:focus { outline: none; border-color: var(--mnt-line-strong); background: var(--mnt-surface); }
.rdp-en { display: inline-flex; align-items: center; height: 15px; margin-left: 6px; padding: 0 5px; border-radius: 3px; background: var(--mnt-text-strong); color: var(--mnt-surface); font-size: 9px; vertical-align: 1px; }
.rdp-tbl--rows tbody tr { cursor: pointer; }
.rdp-tbl--rows tbody tr:hover td, .rdp-tbl--rows tbody tr.on td { background: var(--mnt-surface-alt); }
.rdp-pg { justify-content: center; }
.csh-btn.rdp-ib { min-width: 26px; justify-content: center; padding: 0 7px; font-size: 13px; }
.csh-btn.rdp-ib svg { display: block; }
/* NPC 보관소(11-18) — 초상 · 머리(초상 옆 이름 · 태그 · 메모) · 바이오 상자 · 속성 상자(넘치면 안에서 민다) · 반복 묶음 표(옆으로 민다) */
.npc-av { display: block; width: 32px; height: 32px; border-radius: var(--mnt-radius-sm); background: var(--mnt-surface-alt); object-fit: cover; }
.npc-av--l { width: 96px; height: 96px; flex: none; }
.npc-hd { display: flex; gap: 14px; align-items: flex-start; }
.npc-hd .rdp-eg { flex: 1; min-width: 0; }
.npc-html { max-height: 360px; overflow: auto; padding: 10px 12px; border: 1px solid var(--mnt-line); border-radius: var(--mnt-radius-sm); font-size: 12px; line-height: 1.6; word-break: break-word; }
.npc-html img { max-width: 100%; height: auto; }
.npc-box { max-height: 420px; overflow: auto; }
.npc-rep { overflow-x: auto; }
.npc-mx { color: var(--mnt-text-faint); }
/* 줄 표의 작은 칸(룰북 · 타입 · 코스트 …) — 레일 옆 본문이 좁아지면 찌그러지므로 숨긴다(고치기 판에는 다 있다) */
@media (max-width: 900px) { .rdp-c-x { display: none; } }
@media (max-width: 760px) {
    .rdp { flex-direction: column; }
    .rdp-rail { width: auto; position: static; flex-direction: row; flex-wrap: wrap; }
    .rdp-fl { grid-template-columns: 1fr; }
    .rdp-eg { grid-template-columns: 1fr; }
    .npc-hd { flex-direction: column; }
}
</style>
</head><body>
<div class="rdp">
    <aside class="rdp-rail" aria-label="룰">
        <div class="csh-h"><span class="csh-h-lab">RULE DATA</span><?php echo '<svg class="csh-lock" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-label="관리자 전용"><path fill="currentColor" d="M4 1h4v1h-4z M3 2h1v1h-1z M7 2h1v1h-1z M3 3h1v1h-1z M7 3h1v1h-1z M2 4h8v1h-8z M2 5h1v1h-1z M9 5h1v1h-1z M2 6h1v1h-1z M9 6h1v1h-1z M2 7h1v1h-1z M9 7h1v1h-1z M2 8h1v1h-1z M9 8h1v1h-1z M2 9h8v1h-8z M5 6h2v1h-2z"></path></svg>' ?><i></i></div>
        <?php foreach ($rules as $rk => $rt) {
            /* 칸 설정 줄 · 지운 줄 기록은 자료가 아니다 */
            $n = isset($counts[$rk]) ? array_sum($counts[$rk]) - (isset($counts[$rk]['_optcfg']) ? $counts[$rk]['_optcfg'] : 0) - (isset($counts[$rk]['_xdel']) ? $counts[$rk]['_xdel'] : 0) : 0;
        ?>
        <a class="rdp-rl<?php echo (!$is_r20 && !$is_npc && $rk === $rule) ? ' on' : ($n ? '' : ' zero') ?>" href="?rule=<?php echo $rk ?>">
            <span class="rdp-dot" style="background:<?php echo rdp_e(sht_chip_color($rt)) ?>"></span><?php echo rdp_e($rt['name']) ?><em><?php echo $n ?></em></a>
        <?php } ?>
        <a class="rdp-rl<?php echo $is_r20 ? ' on' : ($r20n ? '' : ' zero') ?>" href="?r20=1">ROLL20<em><?php echo $r20n ?></em></a>
        <a class="rdp-rl<?php echo $is_npc ? ' on' : ($npc_total ? '' : ' zero') ?>" href="?npc=1">NPC<em><?php echo (int)$npc_total ?></em></a>
        <a class="rdp-rl zero" href="<?php echo G5_BBS_URL ?>/board.php?bo_table=<?php echo SHT_BO ?>&amp;view=rows">CAST 보기</a>
        <?php /* 쓰기로 — 시트 쓰기 레일의 Rule data 로 왔으면 그 쓰기 화면(sessionStorage cshWriteBack — 이 화면 안에서 룰 · 종류를 옮겨 다녀도 남는다),
                 아니면 새 시트 쓰기 */ ?>
        <a class="rdp-rl zero" id="rdpWriteBack" href="<?php echo G5_BBS_URL ?>/write.php?bo_table=<?php echo SHT_BO ?>&amp;sheet=1">쓰기로</a>
        <script>
        (function () {
            var a = document.getElementById('rdpWriteBack'), u = '';
            try { u = sessionStorage.getItem('cshWriteBack') || ''; } catch (x) {}
            if (a && /^https?:\/\/[^\/]+\/.*write\.php\?/.test(u) && u.indexOf(location.origin + '/') === 0) a.href = u;
        })();
        </script>
    </aside>

    <main class="rdp-main">
        <?php if ($is_r20) { ?>
        <?php if ($msg !== '') { ?><div class="rdp-msg"><?php echo rdp_e($msg) ?></div><?php } ?>
        <div class="csh-sec" style="gap:8px">
            <div class="csh-h"><span class="csh-h-lab">ROLL20</span><i></i><small class="csh-h-info">v<?php echo (int)$r20['v'] ?></small></div>
            <?php
            echo rdp_r20_row('rdpR20', $r20url, '자동완성 데이터 주소',
                rdp_r20_rekey('r20key', '열쇠 바꾸기', '열쇠를 바꾸면 지금 데이터 주소는 더 안 됩니다. 바꿀까요?'));
            /* 홈페이지로 보내기 — 올인원 ⚙ 설정의 주소 · 열쇠 칸에 그대로 */
            echo rdp_r20_row('rdpR20In', $r20inurl, '홈페이지로 보내기 주소');
            echo rdp_r20_row('rdpR20InKey', $r20inkey, '홈페이지로 보내기 열쇠',
                rdp_r20_rekey('r20inkey', '보내기 열쇠 바꾸기', '보내기 열쇠를 바꾸면 올인원 설정의 열쇠도 다시 넣어야 합니다. 바꿀까요?'));
            ?>
            <table class="rdp-tbl">
                <thead><tr><th style="width:170px">룰</th><th>목록</th><th style="width:80px">줄</th></tr></thead>
                <tbody>
                <?php foreach (sht_r20_lists() as $r20s => $r20k) { list($rk, $kk) = $r20k; $rt = isset($rules[$rk]) ? $rules[$rk] : null; if (!$rt) continue; $rkd = sht_rd_kinds($rt); ?>
                    <tr><td><a href="?rule=<?php echo $rk ?>&amp;kind=<?php echo $kk ?>"><b><?php echo rdp_e($rt['name']) ?></b></a></td>
                        <td><?php echo rdp_e(isset($rkd[$kk]['label']) ? $rkd[$kk]['label'] : $kk) ?></td>
                        <td><?php echo (int)$r20['n'][$r20s] ?></td></tr>
                <?php } ?>
                </tbody>
            </table>
        </div>
        <script>
        (function () {
            [].forEach.call(document.querySelectorAll('.rdp-r20b[data-copy]'), function (b) {
                var i = document.getElementById(b.getAttribute('data-copy')), t = 0;
                if (!i) return;
                b.addEventListener('click', function () {
                    i.select();
                    var done = function () { b.classList.add('is-done'); clearTimeout(t); t = setTimeout(function () { b.classList.remove('is-done'); }, 1200); };
                    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(i.value).then(done, function () { try { document.execCommand('copy'); done(); } catch (x) {} });
                    else { try { document.execCommand('copy'); done(); } catch (x) {} }
                });
            });
        })();
        </script>
        <?php } elseif ($is_npc) { npc_admin_view(); } else { ?>
        <div class="rdp-row">
            <span class="csh-rchip" style="background:<?php echo rdp_e(sht_chip_color($tpl)) ?>;color:<?php echo rdp_e(sht_chip_ink($tpl)) ?>"><?php echo rdp_e($tpl['name']) ?></span>
            <?php foreach ($kinds as $kk => $kd) {
                /* 칸 목록은 말 수가 아니라 목록이 선 칸 수(틀 선택지 포함) */
                if ($kk === '_opt') { $kn = 0; foreach ($opts as $o) if ($o['list']) $kn++; }
                else $kn = isset($counts[$rule][$kk]) ? $counts[$rule][$kk] : 0;
            ?>
            <a class="rdp-kind<?php echo $kk === $kind ? ' on' : '' ?>" href="?rule=<?php echo $rule ?>&amp;kind=<?php echo $kk ?>"><?php echo rdp_e($kd['label']) ?><em><?php echo $kn ?></em></a>
            <?php } ?>
        </div>

        <?php if ($msg !== '') { ?><div class="rdp-msg"><?php echo rdp_e($msg) ?></div><?php } ?>
        <?php } ?>

        <?php if ($def && ($erow || $enew)) {
            /* 줄 하나 고치기 · 새 줄 — 칸은 틀의 목록 칸 그대로(rdp_targets). 짧은 칸 → 묶음 → 여러 줄 칸 차례 */
            $ec = $erow ? $erow['cols'] : array();
            $emain = ''; $esub = ''; $eopts = array();
            foreach ($def['cols'] as $c) {
                if (!empty($c['main']) && $emain === '') { $emain = $c['k']; $esub = !empty($c['sub']) ? $c['sub'] : ''; }
                if (!empty($c['opts'])) $eopts[$c['k']] = $c['opts'];
            }
            $efs = array(); $efm = array();
            foreach (rdp_targets($def) as $k => $t) {
                if (!empty($t['flag'])) continue;
                if ($k === $emain) $v = $erow ? $erow['rd_name'] : '';
                elseif ($k === $esub) $v = $erow ? $erow['rd_sub'] : '';
                elseif ($k === '_book') $v = $erow ? $erow['rd_book'] : '';
                else $v = isset($ec[$k]) ? (string)$ec[$k] : '';
                $mt = rdp_is_multi($def, $k);
                $h = rdp_edit_field('c[' . $k . ']', $t['label'], $v, $mt, isset($eopts[$k]) ? $eopts[$k] : array());
                if ($mt) $efm[] = $h; else $efs[] = $h;
            }
            $efs[] = rdp_edit_field('grp', '묶음', isset($ec['_grp']) ? (string)$ec['_grp'] : '', false, array());
        ?>
        <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=<?php echo $kind ?><?php echo rdp_e($lst) ?><?php echo $erow ? '&amp;id=' . (int)$erow['rd_id'] : '' ?>" class="csh-sec" style="gap:10px" id="rdpEd">
            <input type="hidden" name="act" value="row_save">
            <div class="csh-h"><span class="csh-h-lab"><?php echo $erow ? 'EDIT' : 'NEW' ?></span><i></i><?php if ($erow && !empty($ec['_man'])) { ?><small class="csh-h-info">홈페이지</small><?php } ?></div>
            <div class="rdp-eg"><?php echo implode('', $efs) . implode('', $efm) ?></div>
            <div class="rdp-row">
                <a class="csh-btn rdp-ib" href="<?php echo $lhere ?>#rdpRows" title="닫기" aria-label="닫기">×</a>
                <label class="rdp-chk"><input type="checkbox" name="enemy" value="1"<?php echo !empty($ec['enemy']) ? ' checked' : '' ?>>에너미 전용</label>
                <span class="csh-fill"></span>
                <?php if ($erow) { ?>
                <button type="button" class="csh-btn rdp-ib" id="rdpEdCopy" title="복제" aria-label="복제"><svg width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 1h7v1h-7z M1 1h1v7h-1z M7 1h1v3h-1z M1 7h3v1h-3z M4 4h7v1h-7z M4 4h1v7h-1z M10 4h1v7h-1z M4 10h7v1h-7z"></path></svg></button>
                <button type="button" class="csh-btn rdp-ib" id="rdpEdDel" data-name="<?php echo rdp_e($erow['rd_name']) ?>" title="지우기" aria-label="지우기"><svg width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M5 1h2v1h-2z M2 2h8v1h-8z M3 3h1v8h-1z M8 3h1v8h-1z M3 10h6v1h-6z M5 5h2v4h-2z"></path></svg></button>
                <?php } ?>
                <button type="submit" class="csh-btn csh-btn--dark">저장</button>
            </div>
        </form>
        <?php if ($erow) { /* 지우기는 폼 밖 — 한 번 묻고 따로 보낸다(Enter 가 첫 제출 단추를 누르는 일 없이) */ ?>
        <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=<?php echo $kind ?><?php echo rdp_e($lst) ?>&amp;id=<?php echo (int)$erow['rd_id'] ?>" id="rdpDelForm" hidden><input type="hidden" name="act" value="row_del"></form>
        <?php } ?>
        <?php } ?>

        <?php if ($def) { ?>
        <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=<?php echo $kind ?>" class="csh-sec" style="gap:8px">
            <div class="csh-h"><span class="csh-h-lab">SOURCE</span><i></i>
                <?php $si = array();
                if ($src) $si[] = rdp_e(substr($src['rs_datetime'], 0, 10)) . ' · ' . (int)$src['rs_count'] . '줄';
                if ($nman) $si[] = '홈페이지 ' . $nman;
                if ($nxdel) $si[] = '지운 줄 ' . $nxdel;
                if ($si) { ?><small class="csh-h-info"><?php echo implode(' · ', $si) ?></small><?php } ?>
                <?php if ($nxdel) { ?><button type="button" class="csh-btn csh-btn--sm rdp-ib" id="rdpXclr" data-n="<?php echo $nxdel ?>" title="지운 줄 되살리기" aria-label="지운 줄 되살리기">↺</button><?php } ?></div>
            <div class="rdp-row">
                <input class="rdp-in" type="text" name="url" value="<?php echo rdp_e($url) ?>" aria-label="구글 시트 주소" placeholder="https://docs.google.com/spreadsheets/d/…/edit#gid=…">
                <button type="submit" name="act" value="read" class="csh-btn">읽기</button>
                <?php if ($src && $src['rs_url'] !== '') { ?><button type="submit" name="act" value="refetch" class="csh-btn csh-btn--dark">다시 받기</button><?php } ?>
            </div>
            <textarea class="rdp-ta" name="raw" aria-label="붙여 넣을 표"><?php echo $step === 'map' ? rdp_e($raw) : '' ?></textarea>

            <?php if ($step === 'map') { $targets = rdp_targets($def); $head = $parsed[0]; ?>
            <div class="csh-h"><span class="csh-h-lab">COLUMNS</span><i></i><small class="csh-h-info"><?php echo count($parsed) - 1 ?>줄</small></div>
            <div class="rdp-map">
                <?php foreach ($targets as $k => $t) { ?>
                <label><?php echo rdp_e($t['label']) ?>
                    <select name="map[<?php echo rdp_e($k) ?>]">
                        <option value="-1">—</option>
                        <?php foreach ($head as $i => $h) { ?><option value="<?php echo $i ?>"<?php echo (isset($map[$k]) && $map[$k] === $i) ? ' selected' : '' ?>><?php echo rdp_e(mb_substr(trim($h), 0, 30, 'UTF-8')) ?></option><?php } ?>
                    </select></label>
                <?php } ?>
            </div>
            <?php /* 넣는 방식 — 갈아 끼우기: 시트에서 온 줄을 이 표로 바꾼다(홈페이지 줄 · 지운 줄은 그대로) · 더하기: 홈페이지 줄로 보탠다 */ ?>
            <div class="rdp-row">
                <span class="rdp-seg" role="radiogroup" aria-label="넣는 방식">
                    <label><input type="radio" name="imode" value="swap" checked><span>갈아 끼우기</span></label><label><input type="radio" name="imode" value="add"><span>더하기</span></label>
                </span>
                <span class="rdp-seg" role="radiogroup" aria-label="이름이 같으면">
                    <label><input type="radio" name="idup" value="skip" checked><span>같은 이름 건너뛰기</span></label><label><input type="radio" name="idup" value="over"><span>덮어쓰기</span></label>
                </span>
                <label class="rdp-chk"><input type="checkbox" name="ienemy" value="1">모두 에너미 전용</label>
                <span class="csh-fill"></span><button type="submit" name="act" value="import" class="csh-btn csh-btn--dark">넣기</button>
            </div>
            <?php } ?>
        </form>
        <?php if ($nxdel) { ?>
        <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=<?php echo $kind ?><?php echo rdp_e($lst) ?>" id="rdpXclrForm" hidden><input type="hidden" name="act" value="xdel_clear"></form>
        <?php } ?>

        <div class="csh-sec" style="gap:8px" id="rdpRows">
            <div class="csh-h"><span class="csh-h-lab">ROWS</span><i></i><small class="csh-h-info"><?php echo ($lq !== '' || $lf !== '') ? $ltotal . ' / ' : '' ?><?php echo isset($counts[$rule][$kind]) ? (int)$counts[$rule][$kind] : 0 ?></small></div>
            <?php /* 찾기 · 걸러 보기(고르면 바로) · 새 줄 */ ?>
            <form method="get" action="" class="rdp-row" id="rdpFind">
                <input type="hidden" name="rule" value="<?php echo rdp_e($rule) ?>"><input type="hidden" name="kind" value="<?php echo rdp_e($kind) ?>">
                <input class="rdp-in" type="search" name="q" value="<?php echo rdp_e($lq) ?>" aria-label="찾기" placeholder="이름 · 효과">
                <span class="rdp-seg" role="radiogroup" aria-label="걸러 보기">
                    <?php foreach (array('' => '전체', 'n' => '일반', 'e' => '에너미 전용') as $fv => $fl) { ?><label><input type="radio" name="fe" value="<?php echo $fv ?>"<?php echo $lf === $fv ? ' checked' : '' ?>><span><?php echo $fl ?></span></label><?php } ?>
                </span>
                <a class="csh-btn csh-btn--dark rdp-ib" href="<?php echo $lhere ?>&amp;new=1#rdpEd" title="새 줄" aria-label="새 줄">+</a>
            </form>
            <table class="rdp-tbl rdp-tbl--rows">
                <thead><tr><th style="width:170px">이름</th><th class="rdp-c-x" style="width:90px">룰북</th>
                    <?php foreach ($show as $c) { ?><th class="rdp-c-x"><?php echo rdp_e($c['label']) ?></th><?php } ?>
                    <?php if (!empty($def['eff'])) { ?><th style="width:30%"><?php echo rdp_e(isset($def['effLabel']) ? $def['effLabel'] : '효과') ?></th><?php } ?></tr></thead>
                <tbody>
                <?php foreach ($rows as $x) { $hx = $lhere . '&amp;id=' . (int)$x['rd_id'] . '#rdpEd'; ?>
                    <tr data-href="<?php echo $hx ?>"<?php echo $eid === (int)$x['rd_id'] ? ' class="on"' : '' ?>><td><a href="<?php echo $hx ?>"><b><?php echo rdp_e($x['rd_name']) ?></b></a><?php if (!empty($x['cols']['enemy'])) { ?><span class="rdp-en">에너미</span><?php } ?><?php $g = isset($x['cols']['_grp']) ? $x['cols']['_grp'] : ''; if ($x['rd_sub'] !== '' || $g !== '') { ?><small><?php echo rdp_e(implode(' · ', array_filter(array($g, $x['rd_sub']), 'strlen'))) ?></small><?php } ?></td>
                        <td class="rdp-c-x"><?php echo rdp_e($x['rd_book']) ?></td>
                        <?php foreach ($show as $c) { ?><td class="rdp-c-x"><?php echo rdp_e(isset($x['cols'][$c['k']]) ? $x['cols'][$c['k']] : '') ?></td><?php } ?>
                        <?php if (!empty($def['eff'])) { ?><td><?php echo rdp_e(isset($x['cols'][$def['eff']]) ? mb_substr($x['cols'][$def['eff']], 0, 80, 'UTF-8') : '') ?></td><?php } ?></tr>
                <?php } ?>
                </tbody>
            </table>
            <?php if ($lpages > 1) { ?>
            <div class="rdp-row rdp-pg">
                <?php if ($lp > 1) { ?><a class="csh-btn rdp-ib" href="<?php echo $lbase ?>&amp;p=<?php echo $lp - 1 ?>#rdpRows" title="앞 쪽" aria-label="앞 쪽">‹</a><?php } ?>
                <small class="csh-h-info"><?php echo $lp ?> / <?php echo $lpages ?></small>
                <?php if ($lp < $lpages) { ?><a class="csh-btn rdp-ib" href="<?php echo $lbase ?>&amp;p=<?php echo $lp + 1 ?>#rdpRows" title="다음 쪽" aria-label="다음 쪽">›</a><?php } ?>
            </div>
            <?php } ?>
        </div>
        <?php } ?>

        <?php if ($is_opt) { ?>
        <div class="rdp-fl">
            <nav class="rdp-tree" aria-label="칸">
                <?php $sec = null;
                foreach ($opts as $k => $o) {
                    if ($o['sec'] !== $sec) {
                        if ($sec !== null) echo '</div>';
                        $sec = $o['sec'];
                        echo '<div class="rdp-tgrp"><div class="csh-h"><span class="csh-h-lab">' . rdp_e($sec !== '' ? $sec : '칸') . '</span><i></i></div>';
                    }
                    $n = $o['mode'] === 'rd' ? (isset($counts[$rule][$o['rd']]) ? $counts[$rule][$o['rd']] : 0) : count($o['list']);
                    $m = $o['mode'] === 'rd' ? '자료' : (($o['list'] || $o['used']) && isset($OPT_MODES[$o['mode']]) ? $OPT_MODES[$o['mode']] : '');
                    echo '<a class="rdp-ti' . ($k === $fkey ? ' on' : '') . ($n ? '' : ' zero') . '" href="?rule=' . $rule . '&amp;kind=_opt&amp;f=' . rawurlencode($k) . '">'
                       . rdp_e($o['label']) . ($m !== '' ? '<span class="rdp-tm">' . $m . '</span>' : '') . '<em>' . ($n ? $n : '—') . '</em></a>';
                }
                if ($sec !== null) echo '</div>'; ?>
            </nav>

            <?php if ($fo) { ?>
            <div class="rdp-fe">
                <div class="rdp-ft"><b><?php echo rdp_e($fo['label']) ?></b><code><?php echo rdp_e($fkey) ?></code><small class="csh-h-info"><?php echo rdp_e($fo['sec']) ?></small></div>
                <?php if ($fo['mode'] === 'rd') { $rdk = isset($kinds[$fo['rd']]) ? $kinds[$fo['rd']] : null; ?>
                <div class="rdp-rdsrc rdp-row">
                    <span class="csh-h-lab">SOURCE</span>룰 데이터 <b><?php echo rdp_e($rdk && !empty($rdk['label']) ? $rdk['label'] : $fo['rd']) ?></b>
                    <small class="csh-h-info"><?php echo isset($counts[$rule][$fo['rd']]) ? $counts[$rule][$fo['rd']] : 0 ?>줄</small><span class="csh-fill"></span>
                    <a class="csh-btn" href="?rule=<?php echo $rule ?>&amp;kind=<?php echo rdp_e($fo['rd']) ?>">자료 보기</a>
                </div>
                <?php } else { $fmode = isset($OPT_MODES[$fo['mode']]) ? $fo['mode'] : (!empty($fo['multi']) ? 'multi' : 'free'); ?>
                <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=_opt&amp;f=<?php echo rawurlencode($fkey) ?>" class="rdp-fe" id="rdpOpt">
                    <div class="rdp-row">
                        <span class="rdp-seg" role="radiogroup" aria-label="고르는 방식">
                            <?php foreach ($OPT_MODES as $mk => $ml) { ?><label><input type="radio" name="mode" value="<?php echo $mk ?>"<?php echo $mk === $fmode ? ' checked' : '' ?>><span><?php echo $ml ?></span></label><?php } ?>
                        </span>
                        <label class="rdp-chk"><input type="checkbox" name="used" value="1"<?php echo $fo['used'] ? ' checked' : '' ?>>다른 시트에서 쓴 값도</label>
                    </div>
                    <div class="csh-h"><span class="csh-h-lab">OPTIONS</span><?php if ($fo['src'] === 'tpl') { ?><span class="rdp-src">틀</span><?php } ?><i></i><small class="csh-h-info"><?php echo count($fo['list']) ?></small></div>
                    <?php $fcols = $fo['cols']; ?>
                    <div class="rdp-otw">
                    <table class="rdp-otbl<?php echo $fcols ? ' has-cols' : '' ?>">
                        <?php /* 열 너비 — 딸린 칸이 있으면 몫으로 나눈다(말 3 · 덧말 2 · 짧은 칸 2 · 긴 칸 4) */
                        $fw = array(3, 2); foreach ($fcols as $c) $fw[] = !empty($c['multi']) ? 4 : 2;
                        $fws = array_sum($fw); $fpc = array();
                        foreach ($fw as $x) $fpc[] = round($x * 100 / $fws, 1) . '%'; ?>
                        <colgroup><col style="width:26px"><col style="width:<?php echo $fcols ? $fpc[0] : 'auto' ?>"><col style="width:<?php echo $fcols ? $fpc[1] : '36%' ?>">
                            <?php foreach ($fcols as $ci => $c) { ?><col style="width:<?php echo $fpc[$ci + 2] ?>"><?php } ?><col style="width:30px"></colgroup>
                        <thead><tr><th></th><th>말</th><th>덧말</th><?php foreach ($fcols as $c) { ?><th><?php echo rdp_e($c['label']) ?></th><?php } ?><th></th></tr></thead>
                        <tbody id="rdpOpts">
                        <?php foreach ($fo['list'] as $o) { ?><tr><?php echo rdp_opt_cells($o, $fcols) ?></tr><?php } ?>
                        </tbody>
                    </table>
                    </div>
                    <template id="rdpOptRow"><?php echo rdp_opt_cells(array(), $fcols) ?></template>
                    <?php foreach ($fcols as $c) { if (empty($c['of']) || empty($opts[$c['of']])) continue; ?>
                    <datalist id="rdpOf-<?php echo rdp_e($c['of']) ?>"><?php foreach ($opts[$c['of']]['list'] as $x) { ?><option value="<?php echo rdp_e($x[0]) ?>"><?php } ?></datalist>
                    <?php } ?>
                    <div class="rdp-row">
                        <button type="button" class="csh-btn" id="rdpAdd">+ 말</button><span class="csh-fill"></span>
                        <?php /* [지우기는 폼 밖] 폼 안의 첫 제출 단추는 입력칸에서 Enter 를 치면 눌린 것이 된다 —
                                 여기 있던 '틀로 돌리기' 가 첫 단추라 Enter 한 번에 저장한 목록이 통째로 지워졌다. 따로 묻고 따로 보낸다(#rdpResetForm) */ ?>
                        <?php if ($fo['src'] === 'db') { ?><button type="button" class="csh-btn" id="rdpReset"><?php echo $fo['tpl'] ? '틀로 돌리기' : '목록 없애기' ?></button><?php } ?>
                        <button type="submit" name="act" value="opts" class="csh-btn csh-btn--dark">저장</button>
                    </div>
                    <span id="rdpBag" hidden></span>

                    <div class="csh-h"><span class="csh-h-lab">이미 쓴 값</span><i></i><small class="csh-h-info">시트 <?php echo $fsheets ?>장</small></div>
                    <?php if ($fseen) { ?>
                    <div class="rdp-tray">
                        <?php foreach ($fseen as $s) { ?><button type="button" class="rdp-tc" data-add="<?php echo rdp_e($s[0]) ?>"><?php echo rdp_e($s[0]) ?><em><?php echo (int)$s[1] ?></em>+</button><?php } ?>
                    </div>
                    <?php } else { ?><small class="csh-h-info">목록 밖에서 쓴 말 없음</small><?php } ?>

                    <?php if ($wtray) { ?>
                    <div class="csh-h"><span class="csh-h-lab">단어장</span><i></i><small class="csh-h-info">칸이 안 정해진 말 <?php echo count($wtray) ?></small></div>
                    <div class="rdp-tray">
                        <?php foreach ($wtray as $w0) { ?><span class="rdp-tc rdp-tc--w" data-w="<?php echo rdp_e($w0['rd_name']) ?>" data-r="<?php echo rdp_e($w0['rd_rule']) ?>">
                            <button type="button" class="rdp-tc-in" data-move><?php echo rdp_e($w0['rd_name']) ?><?php if ($w0['rd_rule'] === 'all') { ?><em>공통</em><?php } ?>→</button><button type="button" class="rdp-tc-x" data-drop aria-label="버리기">×</button></span><?php } ?>
                    </div>
                    <?php } ?>
                </form>
                <?php if ($fo['src'] === 'db') { ?>
                <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=_opt&amp;f=<?php echo rawurlencode($fkey) ?>" id="rdpResetForm" hidden>
                    <input type="hidden" name="act" value="opt_reset">
                </form>
                <?php } ?>
                <?php } ?>
            </div>
            <?php } ?>
        </div>
        <?php } ?>

        <?php if ($is_word) {
            $words = array();
            $r = sql_query("SELECT rd_name FROM `{$T['rd']}` WHERE rd_rule = '" . sql_real_escape_string($rule) . "' AND rd_kind = '_word' ORDER BY rd_order, rd_id", false);
            while ($r && ($x = sql_fetch_array($r))) $words[] = $x['rd_name'];
        ?>
        <form method="post" action="?rule=<?php echo $rule ?>&amp;kind=_word" class="csh-sec" style="gap:8px">
            <div class="csh-h"><span class="csh-h-lab">WORDS</span><i></i><small class="csh-h-info"><?php echo count($words) ?></small></div>
            <textarea class="rdp-ta" name="words" rows="18" aria-label="단어장 — 한 줄에 하나" style="min-height:320px"><?php echo rdp_e(implode("\n", $words)) ?></textarea>
            <div class="rdp-row"><span class="csh-fill"></span><button type="submit" name="act" value="words" class="csh-btn csh-btn--dark">저장</button></div>
        </form>
        <?php } ?>
    </main>
</div>
<?php if ($def) { ?>
<script>
/* 룰 데이터 줄 — 줄을 누르면 고치기, 걸러 보기는 고르면 바로, 고치기의 복제 · 지우기(폼 밖에서 한 번 묻고), 지운 줄 되살리기 */
(function () {
    var tb = document.querySelector('.rdp-tbl--rows tbody');
    if (tb) tb.addEventListener('click', function (e) {
        if (e.target.closest('a')) return;
        var tr = e.target.closest('tr[data-href]');
        if (tr && !(window.getSelection && String(window.getSelection()) !== '')) location.href = tr.getAttribute('data-href');
    });
    var ff = document.getElementById('rdpFind');
    if (ff) ff.addEventListener('change', function (e) { if (e.target.name === 'fe') ff.submit(); });
    var ed = document.getElementById('rdpEd');
    if (ed) {
        var grow = function (t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; };
        Array.prototype.forEach.call(ed.querySelectorAll('textarea'), grow);
        ed.addEventListener('input', function (e) { if (e.target.tagName === 'TEXTAREA') grow(e.target); });
        var cp = document.getElementById('rdpEdCopy');
        if (cp) cp.addEventListener('click', function () { ed.querySelector('input[name="act"]').value = 'row_copy'; ed.submit(); });
        var dl = document.getElementById('rdpEdDel'), df = document.getElementById('rdpDelForm');
        if (dl && df) dl.addEventListener('click', function () { if (window.confirm('「' + dl.getAttribute('data-name') + '」 줄을 지울까요?')) df.submit(); });
        /* 새 줄이면 이름 칸에 바로 */
        if (!dl) { var first = ed.querySelector('.rdp-ein'); if (first) first.focus(); }
    }
    var xc = document.getElementById('rdpXclr'), xf = document.getElementById('rdpXclrForm');
    if (xc && xf) xc.addEventListener('click', function () {
        if (window.confirm('지운 줄 ' + xc.getAttribute('data-n') + '개의 기록을 비울까요? 다음 다시 받기에서 시트의 그 줄들이 다시 들어옵니다.')) xf.submit();
    });
})();
</script>
<?php } ?>
<?php if ($is_opt && $fo && $fo['mode'] !== 'rd') { ?>
<script>
/* 칸 목록 — 말 줄 더하기 · 빼기 · 끌어 옮기기(차례는 저장할 때의 줄 차례), 이미 쓴 값 · 단어장에서 줄로 올리기.
   단어장에서 옮긴 말 · 버린 말은 저장할 때 그 단어장에서 뺀다(#rdpBag 의 wr[] · ww[]) */
(function () {
    var tb = document.getElementById('rdpOpts'), tpl = document.getElementById('rdpOptRow'), form = document.getElementById('rdpOpt');
    if (!tb || !tpl || !form) return;
    function has(v) {
        var ins = tb.querySelectorAll('input[name="v[]"]');
        for (var i = 0; i < ins.length; i++) if (ins[i].value.trim() === v) return true;
        return false;
    }
    function add(v) {
        if (v && has(v)) return null;
        var tr = document.createElement('tr');
        tr.innerHTML = tpl.innerHTML;
        tr.querySelector('input[name="v[]"]').value = v || '';
        tb.appendChild(tr);
        return tr;
    }
    function bag(r, w) {
        var b = document.getElementById('rdpBag'), a = document.createElement('input'), c = document.createElement('input');
        a.type = c.type = 'hidden'; a.name = 'wr[]'; c.name = 'ww[]'; a.value = r; c.value = w;
        b.appendChild(a); b.appendChild(c);
    }
    document.getElementById('rdpAdd').addEventListener('click', function () { var tr = add(''); if (tr) tr.querySelector('input').focus(); });
    /* 긴 딸린 칸(textarea) — 글 높이만큼 */
    function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
    Array.prototype.forEach.call(tb.querySelectorAll('textarea'), grow);
    tb.addEventListener('input', function (e) { if (e.target.tagName === 'TEXTAREA') grow(e.target); });
    tb.addEventListener('click', function (e) {
        var x = e.target.closest('[data-x]');
        if (x) x.closest('tr').parentNode.removeChild(x.closest('tr'));
    });
    /* 끌기는 손잡이로만 — 줄 전체가 끌리면 입력칸 안의 글자를 고를 수 없다 */
    var drag = null;
    tb.addEventListener('mousedown', function (e) { var g = e.target.closest('.rdp-grip'); if (g) g.closest('tr').draggable = true; });
    tb.addEventListener('mouseup', function () { if (!drag) Array.prototype.forEach.call(tb.querySelectorAll('tr[draggable="true"]'), function (tr) { tr.draggable = false; }); });
    tb.addEventListener('dragstart', function (e) {
        drag = e.target.closest ? e.target.closest('tr') : null;
        if (!drag) return;
        drag.classList.add('is-drag');
        try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); } catch (x) {}
    });
    tb.addEventListener('dragover', function (e) {
        if (!drag) return;
        e.preventDefault();
        var tr = e.target.closest('tr');
        if (!tr || tr === drag || tr.parentNode !== tb) return;
        var r = tr.getBoundingClientRect();
        tb.insertBefore(drag, (e.clientY > r.top + r.height / 2) ? tr.nextSibling : tr);
    });
    tb.addEventListener('dragend', function () { if (drag) { drag.classList.remove('is-drag'); drag.draggable = false; } drag = null; });
    form.addEventListener('click', function (e) {
        var t = e.target.closest('[data-add]');
        if (t) { add(t.getAttribute('data-add')); t.parentNode.removeChild(t); return; }
        var w = e.target.closest('[data-move], [data-drop]');
        if (!w) return;
        var chip = w.closest('[data-w]');
        if (w.hasAttribute('data-move')) add(chip.getAttribute('data-w'));
        bag(chip.getAttribute('data-r'), chip.getAttribute('data-w'));
        chip.parentNode.removeChild(chip);
    });
    /* 빈 줄은 저장 전에 걷는다 — 서버도 건너뛰지만 덧말만 있는 줄이 남지 않게 */
    /* [Enter 는 보내지 않는다] 입력칸의 Enter 는 브라우저가 폼을 보낸다(첫 제출 단추를 누른 셈) — 데이터를 넣는 중에 저장 · 새로고침되지 않게 막고,
       표 안이면 아랫줄 같은 칸으로(마지막 줄이면 새 줄). 고르기 목록이 달린 칸(상위 유파 · 숙적 …)은 목록 고르기에 Enter 를 넘긴다.
       한글 조합 중 Enter(isComposing)는 건드리지 않는다 — 조합이 끝난 뒤 한 번 더 온다 */
    var blockNext = false;
    form.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || e.isComposing) return;
        var t = e.target;
        if (t.tagName !== 'INPUT') return;
        blockNext = true;
        setTimeout(function () { blockNext = false; }, 0);
        if (t.hasAttribute('list') || !t.closest('#rdpOpts')) return;
        e.preventDefault();
        var td = t.closest('td'), tr = td.parentNode, col = Array.prototype.indexOf.call(tr.children, td);
        var next = tr.nextElementSibling || add('');
        var nin = next && next.children[col] ? next.children[col].querySelector('input, textarea') : null;
        if (nin) nin.focus();
    });
    form.addEventListener('submit', function (e) {
        if (blockNext) { e.preventDefault(); blockNext = false; return; }
        Array.prototype.forEach.call(tb.querySelectorAll('tr'), function (tr) {
            var v = tr.querySelector('input[name="v[]"]');
            if (v && v.value.trim() === '') tr.parentNode.removeChild(tr);
        });
    });
    /* 틀로 돌리기 · 목록 없애기 — 폼 밖(#rdpResetForm)에서, 한 번 묻고 */
    var rb = document.getElementById('rdpReset'), rf = document.getElementById('rdpResetForm');
    if (rb && rf) rb.addEventListener('click', function () {
        if (window.confirm('이 칸에 저장한 말 목록을 지울까요? ' + (rb.textContent.indexOf('틀') >= 0 ? '틀에 있던 선택지로 돌아갑니다.' : '목록 없는 칸이 됩니다.'))) rf.submit();
    });
})();
</script>
<?php } ?>
</body></html>
