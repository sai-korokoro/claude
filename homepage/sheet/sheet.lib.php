<?php
/*
 * sheet/sheet.lib.php — TRPG 캐릭터 시트 (캐릭터 게시판 안 SHEET 글)
 * ============================================================
 * [자리] 시트는 캐릭터 게시판의 글이다 — wr_1 = 'SHEET', 제목 = 캐릭터 이름.
 *   시트 칸의 값은 글 테이블이 아니라 전용 테이블(avo_char_sheet)에 JSON 한 벌로 둔다.
 *   캐릭터 목록(bbs/list.php)이 select * 라 글 테이블에 두면 목록이 시트를 통째로 끌어온다.
 *
 * [틀] 룰마다 tpl/<룰>.json 한 장. PHP 는 저장할 때 칸 종류를 확인하고
 *   손님에게 보낼 값을 거르는 데만 쓰고, 그리는 것은 sheet.js 가 같은 JSON 으로 한다.
 *
 * [보이기] 칸의 vis — pub(공개) · cur(가림막: 눌러서 편다) · log(로그인한 사람만).
 *   목록 칸의 둘째 줄(효과 · 주구)은 늘 log 다. 손님에게는 값 자체를 보내지 않는다.
 *
 * [테이블]
 *   avo_char_sheet      sh_id(=wr_id) · sh_rule · sh_pc(프로필 wr_id, 0 = 일회용) · sh_data(지금 판) · sh_meta(지금 판 이름 · 세션→판 짝) · sh_updated
 *   avo_char_sheet_ver  sv_id · sh_id · sv_label · sv_data · sv_datetime          (앞선 판 — 성장 단계마다, 고칠 수 있다)
 *   avo_sheet_rd        rd_id · rd_rule · rd_kind · rd_name · rd_sub · rd_book · rd_cols · rd_order   (룰 데이터, 관리자만)
 *   avo_sheet_rdsrc     rs_rule · rs_kind · rs_url · rs_map · rs_count · rs_datetime                  (룰 데이터 출처)
 *
 * PHP 5.4 호환 — ?? · 클로저 · [] 배열 안 씀
 * ============================================================ */
if (!defined('_GNUBOARD_')) exit;

if (!defined('SHT_BO')) define('SHT_BO', 'character');
if (!defined('SHT_TYPE')) define('SHT_TYPE', 'SHEET');

if (!function_exists('sht_tables')) {
function sht_tables() {
    return array(
        'sheet' => G5_TABLE_PREFIX . 'char_sheet',
        'ver'   => G5_TABLE_PREFIX . 'char_sheet_ver',
        'rd'    => G5_TABLE_PREFIX . 'sheet_rd',
        'rdsrc' => G5_TABLE_PREFIX . 'sheet_rdsrc',
    );
}

/* 네 테이블이 없으면 만든다 — 요청당 한 번 */
function sht_ensure() {
    static $done = false;
    if ($done) return;
    $done = true;
    $T = sht_tables();
    $r = sql_query("SHOW TABLES LIKE '" . addslashes($T['sheet']) . "'", false);
    if (!$r || !sql_num_rows($r)) {
        sql_query("CREATE TABLE IF NOT EXISTS `{$T['sheet']}` (
            `sh_id`      int(11)     NOT NULL DEFAULT '0',
            `sh_rule`    varchar(20) NOT NULL DEFAULT '',
            `sh_pc`      int(11)     NOT NULL DEFAULT '0',
            `sh_data`    mediumtext,
            `sh_meta`    text,
            `sh_updated` datetime    NOT NULL DEFAULT '0000-00-00 00:00:00',
            PRIMARY KEY (`sh_id`), KEY `sh_pc` (`sh_pc`)
          ) ENGINE=MyISAM DEFAULT CHARSET=utf8", false);
    } else {
        /* 판 이름 · 세션→판 짝(2026-09-27 추가) — 먼저 만든 테이블에는 칸이 없다 */
        $c = sql_query("SHOW COLUMNS FROM `{$T['sheet']}` LIKE 'sh_meta'", false);
        if (!$c || !sql_num_rows($c)) sql_query("ALTER TABLE `{$T['sheet']}` ADD `sh_meta` text AFTER `sh_data`", false);
    }
    $r = sql_query("SHOW TABLES LIKE '" . addslashes($T['ver']) . "'", false);
    if (!$r || !sql_num_rows($r)) {
        sql_query("CREATE TABLE IF NOT EXISTS `{$T['ver']}` (
            `sv_id`       int(11)      NOT NULL AUTO_INCREMENT,
            `sh_id`       int(11)      NOT NULL DEFAULT '0',
            `sv_label`    varchar(255) NOT NULL DEFAULT '',
            `sv_data`     mediumtext,
            `sv_datetime` datetime     NOT NULL DEFAULT '0000-00-00 00:00:00',
            PRIMARY KEY (`sv_id`), KEY `sh_id` (`sh_id`)
          ) ENGINE=MyISAM DEFAULT CHARSET=utf8", false);
    }
    $r = sql_query("SHOW TABLES LIKE '" . addslashes($T['rd']) . "'", false);
    if (!$r || !sql_num_rows($r)) {
        sql_query("CREATE TABLE IF NOT EXISTS `{$T['rd']}` (
            `rd_id`    int(11)      NOT NULL AUTO_INCREMENT,
            `rd_rule`  varchar(20)  NOT NULL DEFAULT '',
            `rd_kind`  varchar(30)  NOT NULL DEFAULT '',
            `rd_name`  varchar(255) NOT NULL DEFAULT '',
            `rd_sub`   varchar(255) NOT NULL DEFAULT '',
            `rd_book`  varchar(100) NOT NULL DEFAULT '',
            `rd_cols`  text,
            `rd_order` int(11)      NOT NULL DEFAULT '0',
            PRIMARY KEY (`rd_id`), KEY `rk` (`rd_rule`, `rd_kind`)
          ) ENGINE=MyISAM DEFAULT CHARSET=utf8", false);
    }
    $r = sql_query("SHOW TABLES LIKE '" . addslashes($T['rdsrc']) . "'", false);
    if (!$r || !sql_num_rows($r)) {
        sql_query("CREATE TABLE IF NOT EXISTS `{$T['rdsrc']}` (
            `rs_rule`     varchar(20) NOT NULL DEFAULT '',
            `rs_kind`     varchar(30) NOT NULL DEFAULT '',
            `rs_url`      text,
            `rs_map`      text,
            `rs_count`    int(11)     NOT NULL DEFAULT '0',
            `rs_datetime` datetime    NOT NULL DEFAULT '0000-00-00 00:00:00',
            PRIMARY KEY (`rs_rule`, `rs_kind`)
          ) ENGINE=MyISAM DEFAULT CHARSET=utf8", false);
    }
}

/* JSON 을 한 가지 꼴로 — 한글은 그대로, 페이지에 박을 때 </script> 가 새지 않게 */
function sht_json($v) {
    return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT);
}
}

/* ── 틀 ────────────────────────────────────────────────────────── */
if (!function_exists('sht_rules')) {
/* 룰 차례 — 선반 · 새 시트 고르기가 이 순서를 쓴다 */
function sht_rules() {
    return array('insane', 'shinobigami', 'magicalogia', 'bloodmoon', 'futari', 'coc7', 'dnd5', 'dx3', 'agon',
                 'unsung', 'dracurouge', 'kizuna', 'animaanimus');
}
/* 역할 — 머리 칸 'role'(고르는 칸)의 선택지. 둘이서수사 탐정/조수 · 키즈나불릿 오너/하운드 · 언성듀엣 바인더/시프터.
   역할마다 다른 칸 · 구역은 틀의 when {k: role} 로 가린다. 새 시트를 만들 때 고른다(write.sheet.php) */
function sht_tpl_roles($tpl) {
    if (!is_array($tpl) || empty($tpl['sections'])) return array();
    foreach ($tpl['sections'] as $s) {
        if (!isset($s['kind']) || $s['kind'] !== 'head' || empty($s['fields'])) continue;
        foreach ($s['fields'] as $f) {
            if (isset($f['k']) && $f['k'] === 'role' && !empty($f['opts'])) return array_values(array_map('strval', $f['opts']));
        }
    }
    return array();
}

function sht_tpl($rule) {
    static $cache = array();
    $rule = preg_replace('/[^a-z0-9]/', '', (string)$rule);
    if ($rule === '') return null;
    if (array_key_exists($rule, $cache)) return $cache[$rule];
    $f = dirname(__FILE__) . '/tpl/' . $rule . '.json';
    $t = is_file($f) ? json_decode(file_get_contents($f), true) : null;
    $cache[$rule] = is_array($t) ? $t : null;
    return $cache[$rule];
}

/* 룰 이름표 목록 — array(키 => 이름) */
function sht_rule_names() {
    $out = array();
    foreach (sht_rules() as $r) { $t = sht_tpl($r); if ($t) $out[$r] = $t['name']; }
    return $out;
}

/* 틀의 칸을 키로 펴 둔다 — 저장할 때 "이 키가 무슨 칸인가" 를 묻는 곳.
   head · fields · gauges 는 안쪽 칸이 저마다 키를 갖고, group 의 자식은 "그룹키.자식키" 로 들어간다. */
function sht_tpl_index($tpl) {
    $idx = array();
    if (!is_array($tpl) || empty($tpl['sections'])) return $idx;
    sht_index_sections($tpl['sections'], '', $idx);
    return $idx;
}
function sht_index_sections($secs, $pre, &$idx) {
    foreach ($secs as $s) {
        $kind = isset($s['kind']) ? $s['kind'] : '';
        if ($kind === 'head' || $kind === 'fields' || $kind === 'gauges') {
            if (!empty($s['sub'])) $idx[$pre . $s['sub']] = array('kind' => 'field', 'type' => 'text', 'vis' => 'pub');
            /* 그림 — 주소를 한 줄에 하나. 첫 줄이 초상(목록 · ARC · 검색 얼굴도 첫 줄 — sht_first_img), 나머지는 옆으로 넘긴다.
               비면 이어진 PC 프로필의 초상을 쓴다 */
            if (!empty($s['img'])) $idx[$pre . 'img'] = array('kind' => 'field', 'type' => 'multi', 'vis' => 'pub', 'label' => '그림 주소');
            /* 모달 뒤 그림 — 판마다. 비면 이어진 PC 프로필의 배경(sht_pc_info 의 bgimg).
               [키는 _mbg] 'bg' 는 틀이 이미 쓴다(시노비가미 배경 목록 · D&D 배경 칸) — 겹치면 뒤에 펴진 그 칸이 이겨
               저장이 "바로 고칠 수 없습니다" 로 막히고, 배경 목록이 모달 뒤 그림 자리로 읽혔다. 밑줄 키는 틀이 안 쓴다 */
            if (!empty($s['img'])) $idx[$pre . '_mbg'] = array('kind' => 'field', 'type' => 'text', 'vis' => 'pub', 'label' => '모달 배경 주소');
            /* 머리 안의 능력치(마기카로기아 공격력 · 방어력 · 근원력 따위) — 칸과 같은 줄에 선다 */
            if (!empty($s['stats'])) { $st = $s['stats']; $st['kind'] = 'stats'; $st['vis'] = 'pub'; $idx[$pre . $st['k']] = $st; }
            foreach (array('fields', 'gauges', 'tail') as $part) {    /* tail — 게이지 뒤에 서는 칸(더블크로스 행동치 따위) */
                if (empty($s[$part])) continue;
                foreach ($s[$part] as $f) {
                    if (empty($f['k'])) continue;                /* 끌어온 칸(공포심 · 생명력)은 값이 없다 */
                    if (!empty($f['paren']['k'])) $idx[$pre . $f['paren']['k']] = array('kind' => 'field', 'type' => 'text', 'vis' => 'pub', 'label' => isset($f['paren']['label']) ? $f['paren']['label'] : '');   /* 괄호 칸 — 진정한 모습 (효과) */
                    $f['kind'] = ($part === 'gauges') ? 'gauge' : 'field';
                    if (!isset($f['type'])) $f['type'] = 'text';
                    if (!isset($f['vis'])) $f['vis'] = isset($s['vis']) ? $s['vis'] : 'pub';
                    $idx[$pre . $f['k']] = $f;
                }
            }
            continue;
        }
        if ($kind === 'stack') {                            /* 세로로 쌓기만 하는 상자 — 키가 없다 */
            if (!empty($s['sections'])) sht_index_sections($s['sections'], $pre, $idx);
            continue;
        }
        if ($kind === 'group') {
            $g = $s; $g['vis'] = isset($s['vis']) ? $s['vis'] : 'pub';
            $idx[$pre . $s['k']] = $g;
            if (!empty($s['sections'])) sht_index_sections($s['sections'], $pre . $s['k'] . '.', $idx);
            continue;
        }
        if (empty($s['k'])) continue;
        if (!isset($s['vis'])) $s['vis'] = 'pub';
        $idx[$pre . $s['k']] = $s;
    }
}

/* 새 시트의 첫 값 — 목록 칸의 기본 줄 · 게이지 최대치 */
function sht_default_data($tpl) {
    $d = array();
    $idx = sht_tpl_index($tpl);
    foreach ($idx as $k => $f) {
        if (strpos($k, '.') !== false) continue;          /* 그룹 자식은 인스턴스를 만들 때 */
        $kind = $f['kind'];
        if ($kind === 'gauge') {
            /* 계산 게이지(calc m · c — 더블크로스 HP 최대 · 침식률)는 그 값을 비워 둔다 — 빈 값이 곧 계산 값(sheet.js gaugeVal).
               지금 값은 cur 이 없으면 최대치를 따라가므로 최대치가 계산이면 같이 비운다 */
            $cl = (isset($f['calc']) && is_array($f['calc'])) ? $f['calc'] : array();
            $m = isset($f['max']) ? (int)$f['max'] : 0;
            $c = isset($f['cur']) ? (int)$f['cur'] : $m;
            $g = array();
            if (empty($cl['c']) && (isset($f['cur']) || empty($cl['m']))) $g['c'] = $c;
            if (empty($cl['m'])) $g['m'] = $m;
            $d[$k] = $g;
        } elseif ($kind === 'rows' && !empty($f['defaults'])) {
            $rows = array();
            foreach ($f['defaults'] as $r) { $r['_id'] = sht_uid(); $rows[] = $r; }
            $d[$k] = $rows;
        } elseif ($kind === 'group') {                     /* 여러 장 묶음 — 첫 장 하나는 펴 둔다 */
            $d[$k] = array(array('_id' => sht_uid()));
        } elseif ($kind === 'field' && isset($f['def'])) {
            $d[$k] = (string)$f['def'];
        } elseif ($kind === 'stats' && !empty($f['items'])) {
            $st = array();
            foreach ($f['items'] as $it) if (isset($it['def'])) $st[$it['k']] = $it['def'];
            if ($st) $d[$k] = $st;
        }
    }
    return array('v' => 1, 'd' => $d, 'vis' => array());
}

function sht_uid() { return substr(md5(uniqid('', true) . mt_rand()), 0, 8); }
}

/* ── 한 장 읽고 쓰기 ─────────────────────────────────────────────────
   [판] 시트는 성장 단계마다 판을 갖는다. 지금 판 = sh_data, 앞선 판 = 판 테이블의 줄(sv_data).
   앞선 판도 고칠 수 있다 — 칸 저장 · 줄 일은 판 번호(vid, 0 = 지금 판)를 받아 그 판의 JSON 을 고친다.
   [판 밖의 것] 지금 판의 이름 · 세션→판 짝은 시트 한 장에 하나라 sh_meta(JSON) 에 둔다. */
if (!function_exists('sht_get')) {
function sht_norm_data($data) {
    if (!is_array($data)) $data = array('v' => 1, 'd' => array(), 'vis' => array());
    if (!isset($data['d']) || !is_array($data['d'])) $data['d'] = array();
    if (!isset($data['vis']) || !is_array($data['vis'])) $data['vis'] = array();
    return $data;
}
function sht_get($wr_id) {
    sht_ensure();
    $T = sht_tables();
    $row = sql_fetch("SELECT * FROM `{$T['sheet']}` WHERE sh_id = " . (int)$wr_id, false);
    if (!$row || empty($row['sh_id'])) return null;
    $row['data'] = sht_norm_data(json_decode((string)$row['sh_data'], true));
    $meta = json_decode(isset($row['sh_meta']) ? (string)$row['sh_meta'] : '', true);
    if (!is_array($meta)) $meta = array();
    if (!isset($meta['label'])) $meta['label'] = '';
    if (!isset($meta['sessv']) || !is_array($meta['sessv'])) $meta['sessv'] = array();
    if (!isset($meta['snote']) || !is_array($meta['snote'])) $meta['snote'] = array();
    if (!isset($meta['vorder']) || !is_array($meta['vorder'])) $meta['vorder'] = array();
    if (!isset($meta['tc']) || !is_string($meta['tc'])) $meta['tc'] = '';   /* 테마색 — 시트 한 장(sht_tc_norm) */
    $meta['lost'] = !empty($meta['lost']) ? 1 : 0;                          /* 로스트 — 시트 한 장 */
    $meta['side'] = !empty($meta['side']) ? 1 : 0;                          /* SIDE(단역) — 시트 한 장 */
    /* 옛 시트 — '시나리오'(d.camp)가 지금 판 이름 자리였다 */
    if ($meta['label'] === '' && !empty($row['data']['d']['camp'])) $meta['label'] = (string)$row['data']['d']['camp'];
    $row['meta'] = $meta;
    return $row;
}

/* 판 한 벌의 값 — array(시트 줄, 값) · 없으면 array(null, null) */
function sht_doc($wr_id, $vid) {
    $sh = sht_get($wr_id);
    if (!$sh) return array(null, null);
    $vid = (int)$vid;
    if ($vid <= 0) return array($sh, $sh['data']);
    $T = sht_tables();
    $v = sql_fetch("SELECT sv_data FROM `{$T['ver']}` WHERE sv_id = {$vid} AND sh_id = " . (int)$wr_id, false);
    if (!$v || !isset($v['sv_data'])) return array($sh, null);
    return array($sh, sht_norm_data(json_decode((string)$v['sv_data'], true)));
}
function sht_doc_put($wr_id, $vid, $data) {
    $T = sht_tables();
    $j = sql_real_escape_string(json_encode($data, JSON_UNESCAPED_UNICODE));
    if ((int)$vid > 0) {
        sql_query("UPDATE `{$T['ver']}` SET sv_data = '{$j}' WHERE sv_id = " . (int)$vid . " AND sh_id = " . (int)$wr_id);
    }
    else sql_query("UPDATE `{$T['sheet']}` SET sh_data = '{$j}' WHERE sh_id = " . (int)$wr_id);
    sql_query("UPDATE `{$T['sheet']}` SET sh_updated = '" . G5_TIME_YMDHIS . "' WHERE sh_id = " . (int)$wr_id);
}
function sht_put($wr_id, $data) { sht_doc_put($wr_id, 0, $data); }
/* 화면에 보낼 값 — 빈 칸 모음은 JSON 에서 [] 가 되는데 화면은 {} 로 받아야 키를 붙일 수 있다 */
function sht_page_data($data) {
    if (empty($data['d']))   $data['d']   = new stdClass();
    if (empty($data['vis'])) $data['vis'] = new stdClass();
    return $data;
}
function sht_meta_put($wr_id, $meta) {
    $T = sht_tables();
    sql_query("UPDATE `{$T['sheet']}` SET sh_meta = '" . sql_real_escape_string(json_encode($meta, JSON_UNESCAPED_UNICODE)) . "' WHERE sh_id = " . (int)$wr_id);
}

/* 새 시트 한 장 — 글쓰기 저장 훅(write_update.sheet.php)이 부른다. $label = 첫 판 이름(세션 · 버전 정보) */
function sht_create($wr_id, $rule, $pc, $label = '', $role = '') {
    sht_ensure();
    $T = sht_tables();
    $tpl = sht_tpl($rule);
    if (!$tpl) return false;
    $data = sht_default_data($tpl);
    if ($role !== '' && in_array($role, sht_tpl_roles($tpl), true)) $data['d']['role'] = $role;
    $meta = array('label' => (string)$label, 'sessv' => new stdClass(), 'snote' => new stdClass());
    sql_query("INSERT INTO `{$T['sheet']}` SET sh_id = " . (int)$wr_id . ",
                sh_rule = '" . sql_real_escape_string($rule) . "', sh_pc = " . (int)$pc . ",
                sh_data = '" . sql_real_escape_string(json_encode($data, JSON_UNESCAPED_UNICODE)) . "',
                sh_meta = '" . sql_real_escape_string(json_encode($meta, JSON_UNESCAPED_UNICODE)) . "',
                sh_updated = '" . G5_TIME_YMDHIS . "'", false);
    return true;
}
}

/* ── 보는 사람 ─────────────────────────────────────────────────────
   adm = 고칠 수 있다 · mem = 로그인 칸까지 본다 · guest */
if (!function_exists('sht_viewer')) {
function sht_viewer() {
    global $is_admin, $member;
    $adm = $is_admin;
    if ($adm !== 'super' && $adm !== 'group' && !empty($member['mb_id'])) $adm = is_admin($member['mb_id']);
    if ($adm === 'super' || $adm === 'group') return 'adm';
    return !empty($member['mb_id']) ? 'mem' : 'guest';
}

/* 칸 하나의 보이기 — 고른 값이 틀의 기본을 이긴다 */
function sht_vis_of($key, $f, $data) {
    if (!empty($f['visSel']) && isset($data['vis'][$key]) && in_array($data['vis'][$key], array('pub', 'cur', 'log'), true)) {
        return $data['vis'][$key];
    }
    return isset($f['vis']) ? $f['vis'] : 'pub';
}

/* 손님에게 보낼 값 — 로그인 칸은 값째 뺀다(_hid 에 키만 남긴다), 목록의 둘째 줄도 뺀다 */
function sht_filter($tpl, $data, $viewer) {
    if ($viewer !== 'guest') return $data;
    $idx = sht_tpl_index($tpl);
    $hid = array();
    foreach ($idx as $k => $f) {
        $vis = sht_vis_of($k, $f, $data);
        $dot = strpos($k, '.');
        if ($dot === false) {
            if ($vis === 'log') { unset($data['d'][$k]); $hid[] = $k; continue; }
            if ($f['kind'] === 'rows' && !empty($data['d'][$k]) && is_array($data['d'][$k])) {
                $data['d'][$k] = sht_strip_lines($f, $data['d'][$k]);
            }
        } else {
            /* 그룹 자식 — 인스턴스마다 걷는다 */
            $gk = substr($k, 0, $dot); $ck = substr($k, $dot + 1);
            if (empty($data['d'][$gk]) || !is_array($data['d'][$gk])) continue;
            foreach ($data['d'][$gk] as $i => $inst) {
                if (!is_array($inst)) continue;
                if ($vis === 'log') unset($data['d'][$gk][$i][$ck]);
                elseif ($f['kind'] === 'rows' && !empty($inst[$ck]) && is_array($inst[$ck])) {
                    $data['d'][$gk][$i][$ck] = sht_strip_lines($f, $inst[$ck]);
                }
            }
            if ($vis === 'log') $hid[] = $k;
        }
    }
    $data['_hid'] = $hid;
    return $data;
}
function sht_strip_lines($f, $rows) {
    $cols = array();
    /* effPub — 둘째 줄이 룰 데이터 효과가 아니라 적은 사람의 글(앵커 · 관계 설명)이면 손님에게도 간다 */
    if (!empty($f['eff']) && empty($f['effPub'])) $cols[] = $f['eff'];
    if (!empty($f['eff2'])) $cols[] = $f['eff2'];
    if (!empty($f['cols'])) foreach ($f['cols'] as $c) if (!empty($c['log'])) $cols[] = $c['k'];
    foreach ($rows as $i => $r) foreach ($cols as $c) unset($rows[$i][$c]);
    return $rows;
}
}

/* ── 칸 하나 저장 ──────────────────────────────────────────────────
   ajax.field_save.php 의 'sheet:<경로>' 가 여기로 온다.
     k            칸 값(칸 종류에 맞게 다듬는다 — 복합 칸은 JSON 한 벌)
     k.c / k.m    게이지의 지금 값 · 최대치
     k#id.col     목록 한 줄의 한 칸 · 그룹 인스턴스의 자식 칸
     vis.k        보이기(pub · cur · log) — visSel 칸만
     _label       판 이름
     _tc · _lost · _side   테마색 · 로스트(1/0) · SIDE(1/0) — 판이 아니라 시트 한 장(sh_meta)
   $vid = 고칠 판(0 = 지금 판). 돌려주는 값: array(ok, value) — value 는 다듬은 값(화면이 그대로 넣는다) */
if (!function_exists('sht_set_path')) {
function sht_set_path($wr_id, $path, $raw, $vid = 0) {
    list($sh, $data) = sht_doc($wr_id, $vid);
    if (!$sh) return array(false, '시트를 찾을 수 없습니다.');
    if ($data === null) return array(false, '판을 찾을 수 없습니다.');
    $tpl = sht_tpl($sh['sh_rule']);
    if (!$tpl) return array(false, '룰 틀이 없습니다.');
    $idx = sht_tpl_index($tpl);

    /* 테마색 — 판이 아니라 시트 한 장(sh_meta.tc). 꼴은 프로필 wr_9 와 같다 "이름|#HEX, …" — 첫 색이 시트의 강조색 */
    if ($path === '_tc') {
        $v = sht_tc_norm($raw);
        $meta = $sh['meta']; $meta['tc'] = $v;
        sht_meta_save($wr_id, $meta);
        return array(true, $v);
    }
    /* 켜고 끄는 표시 — 시트 한 장. 로스트 = 여는 사람에게 먼저 묻는다(sheet.js gate) · SIDE = 아크뷰에서 단역 한 줄 카드(sht_solo_groups) */
    if ($path === '_lost' || $path === '_side') {
        $v = ((string)$raw === '1') ? 1 : 0;
        $meta = $sh['meta']; $meta[substr($path, 1)] = $v;
        sht_meta_save($wr_id, $meta);
        return array(true, $v);
    }

    if ($path === '_label') {
        $v = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$raw)), 0, 100, 'UTF-8');
        if ((int)$vid > 0) {
            $T = sht_tables();
            sql_query("UPDATE `{$T['ver']}` SET sv_label = '" . sql_real_escape_string($v) . "' WHERE sv_id = " . (int)$vid . " AND sh_id = " . (int)$wr_id);
        } else {
            $meta = $sh['meta']; $meta['label'] = $v;
            sht_meta_save($wr_id, $meta);
        }
        return array(true, $v);
    }

    if (strpos($path, 'vis.') === 0) {
        $k = substr($path, 4);
        if (!isset($idx[$k]) || empty($idx[$k]['visSel'])) return array(false, '보이기를 고를 수 없는 칸입니다.');
        if (!in_array($raw, array('pub', 'cur', 'log'), true)) return array(false, '고를 수 없는 값입니다.');
        $data['vis'][$k] = $raw;
        sht_doc_put($wr_id, $vid, $data);
        return array(true, $raw);
    }

    /* 목록 줄 · 그룹 인스턴스 — k#id.col */
    if (preg_match('/^([a-z0-9_]+)#([a-z0-9]+)\.([a-z0-9_]+)$/i', $path, $m)) {
        $k = $m[1]; $id = $m[2]; $col = $m[3];
        if (!isset($idx[$k])) return array(false, '틀에 없는 칸입니다.');
        $f = $idx[$k];
        if ($f['kind'] === 'rows') {
            $cdef = sht_col_def($f, $col);
            if (!$cdef) return array(false, '틀에 없는 칸입니다.');
            $v = sht_norm_col($cdef, $raw);
        } elseif ($f['kind'] === 'group') {
            if (!isset($idx[$k . '.' . $col])) return array(false, '틀에 없는 칸입니다.');
            $v = sht_norm_value($idx[$k . '.' . $col], $raw);
            if (is_array($v) && isset($v['_err'])) return array(false, $v['_err']);
        } else return array(false, '줄이 있는 칸이 아닙니다.');
        if (empty($data['d'][$k]) || !is_array($data['d'][$k])) return array(false, '줄을 찾을 수 없습니다.');
        $hit = false;
        foreach ($data['d'][$k] as $i => $r) {
            if (isset($r['_id']) && $r['_id'] === $id) { $data['d'][$k][$i][$col] = $v; $hit = true; break; }
        }
        if (!$hit) return array(false, '줄을 찾을 수 없습니다.');
        sht_doc_put($wr_id, $vid, $data);
        return array(true, $v);
    }

    /* 게이지 — k.c · k.m. 비우면 그 값을 뺀다 — 틀 기본(지금 값은 최대치, 최대치는 max)이나 계산 값(calc)으로 돌아간다 */
    if (preg_match('/^([a-z0-9_]+)\.(c|m)$/', $path, $m) && isset($idx[$m[1]]) && $idx[$m[1]]['kind'] === 'gauge') {
        $k = $m[1];
        $g = (isset($data['d'][$k]) && is_array($data['d'][$k])) ? $data['d'][$k] : array();
        $t = trim((string)$raw);
        if ($t === '') unset($g[$m[2]]); else $g[$m[2]] = (int)$t;
        $data['d'][$k] = $g;
        sht_doc_put($wr_id, $vid, $data);
        return array(true, $g);
    }

    /* 능력치 · 카운터의 한 항목 — k.<항목>. 항목은 틀에 적힌 것만 */
    if (preg_match('/^([a-z0-9_]+)\.(.+)$/u', $path, $m) && isset($idx[$m[1]])
        && ($idx[$m[1]]['kind'] === 'stats' || $idx[$m[1]]['kind'] === 'counters')) {
        $k = $m[1]; $sub = $m[2]; $f = $idx[$k]; $ok = false;
        if (!empty($f['items'])) foreach ($f['items'] as $it) {
            $key = is_array($it) ? ($f['kind'] === 'stats' ? $it['k'] : $it['n']) : (string)$it;
            if ($key === $sub) { $ok = true; break; }
        }
        if (!$ok) return array(false, '틀에 없는 항목입니다.');
        $t = trim((string)$raw);
        $v = preg_match('/^-?\d+$/', $t) ? (int)$t : $t;
        if (!isset($data['d'][$k]) || !is_array($data['d'][$k])) $data['d'][$k] = array();
        if ($v === '') unset($data['d'][$k][$sub]); else $data['d'][$k][$sub] = $v;
        sht_doc_put($wr_id, $vid, $data);
        return array(true, $v);
    }

    if (!preg_match('/^[a-z0-9_]+$/', $path) || !isset($idx[$path])) return array(false, '틀에 없는 칸입니다.');
    $v = sht_norm_value($idx[$path], $raw);
    if (is_array($v) && isset($v['_err'])) return array(false, $v['_err']);
    if ($v === '' || $v === null) unset($data['d'][$path]); else $data['d'][$path] = $v;
    sht_doc_put($wr_id, $vid, $data);
    return array(true, $v);
}

function sht_col_def($f, $col) {
    if ($col === (isset($f['eff']) ? $f['eff'] : '') || $col === (isset($f['eff2']) ? $f['eff2'] : '')) {
        return array('k' => $col, 'type' => 'multi');
    }
    if (!empty($f['cols'])) foreach ($f['cols'] as $c) {
        if ($c['k'] === $col) return $c;
        if (!empty($c['sub']) && $c['sub'] === $col) return array('k' => $col, 'type' => 'text');
    }
    return null;
}

/* 한 칸 값 다듬기 — 칸 종류마다 */
function sht_norm_col($c, $raw) {
    $type = isset($c['type']) ? $c['type'] : 'text';
    $raw = (string)$raw;
    if ($type === 'multi') return trim(str_replace("\r\n", "\n", $raw));
    if ($type === 'num' || $type === 'count' || $type === 'pips') {
        $t = trim($raw);
        return ($t === '' || !preg_match('/^-?\d+$/', $t)) ? $t : (int)$t;
    }
    if ($type === 'check') return ($raw === '1' || $raw === 'true') ? 1 : 0;
    return trim(preg_replace('/\s*[\r\n]+\s*/u', ' ', $raw));
}

function sht_norm_value($f, $raw) {
    $kind = $f['kind'];
    $raw = (string)$raw;
    if ($kind === 'field') {
        $type = isset($f['type']) ? $f['type'] : 'text';
        if ($type === 'multi') return trim(str_replace("\r\n", "\n", $raw));
        if ($type === 'num') { $t = trim($raw); return preg_match('/^-?\d+$/', $t) ? (int)$t : $t; }
        return trim(preg_replace('/\s*[\r\n]+\s*/u', ' ', $raw));
    }
    if ($kind === 'text') return trim(str_replace("\r\n", "\n", $raw));
    /* 복합 칸 — JSON 한 벌로 받는다 */
    $j = json_decode($raw, true);
    if ($kind === 'skills') {
        if (!is_array($j)) return array('_err' => '값이 올바르지 않습니다.');
        $out = array();
        foreach (array('got', 'fear', 'gap', 'dead') as $p) {   /* dead = 못 쓰게 된 분야(상흔 · 소실) */
            $out[$p] = array();
            if (!empty($j[$p]) && is_array($j[$p])) foreach ($j[$p] as $x) {
                $x = (string)$x;
                if (preg_match('/^\d{1,2}(-\d{1,2})?$/', $x) && !in_array($x, $out[$p], true)) $out[$p][] = $x;
            }
        }
        return $out;
    }
    if ($kind === 'checks') {
        if (!is_array($j)) return array('_err' => '값이 올바르지 않습니다.');
        $out = array();
        foreach ($j as $x) { $x = trim((string)$x); if ($x !== '' && !in_array($x, $out, true)) $out[] = $x; }
        return $out;
    }
    if ($kind === 'counters' || $kind === 'stats') {
        if (!is_array($j)) return array('_err' => '값이 올바르지 않습니다.');
        $out = array();
        foreach ($j as $a => $b) {
            $a = trim((string)$a);
            if ($a === '') continue;
            $t = trim((string)$b);
            $out[$a] = preg_match('/^-?\d+$/', $t) ? (int)$t : $t;
        }
        return $out;
    }
    return array('_err' => '이 칸은 바로 고칠 수 없습니다.');
}
}

/* ── 룰 이름 — 세션 wr_1 과 맞출 이름들 ─────────────────────────────
   틀의 aliases 에, 리뷰 게시판 룰북 글 중 그 이름을 하나라도 가진 글의 약칭을 보탠다
   (스케줄 · 리뷰가 쓰는 별칭 인덱스 rb_index 한 벌 — review/rulebook.lib.php). */
if (!function_exists('sht_rule_aliases')) {
function sht_rule_aliases($tpl) {
    static $cache = array();
    $key = isset($tpl['rule']) ? $tpl['rule'] : '';
    if (isset($cache[$key])) return $cache[$key];
    $set = array();
    if (!empty($tpl['aliases'])) foreach ($tpl['aliases'] as $a) $set[mb_strtolower(trim($a), 'UTF-8')] = 1;
    $f = G5_PATH . '/skin/board/review/rulebook.lib.php';
    if (is_file($f)) {
        include_once($f);
        if (function_exists('rb_index') && defined('RB_BOOK_TABLE')) {
            $ix = rb_index(RB_BOOK_TABLE);
            foreach ($ix['books'] as $b) {
                $hit = false;
                foreach ($b['_aliases'] as $a) if (isset($set[mb_strtolower(trim($a), 'UTF-8')])) { $hit = true; break; }
                if ($hit) foreach ($b['_aliases'] as $a) $set[mb_strtolower(trim($a), 'UTF-8')] = 1;
            }
        }
    }
    $cache[$key] = $set;
    return $set;
}
}

/* ── 룰북 표지 — 리뷰 게시판 룰북 글의 표지(rb_rule_covers — 스케줄 히어로와 한 벌).
   틀 이름 · 별칭 중 처음 맞는 약칭의 표지. 룰북 글이 없거나 표지가 없으면 '' (캐릭터 목록의 SHEET 배지) */
if (!function_exists('sht_rule_cover')) {
function sht_rule_cover($tpl) {
    static $low = null, $cache = array();
    $key = isset($tpl['rule']) ? $tpl['rule'] : '';
    if (isset($cache[$key])) return $cache[$key];
    if ($low === null) {
        $low = array();
        $f = G5_PATH . '/skin/board/review/rulebook.lib.php';
        if (is_file($f)) {
            include_once($f);
            if (function_exists('rb_rule_covers')) foreach (rb_rule_covers() as $a => $u) $low[mb_strtolower(trim($a), 'UTF-8')] = $u;
        }
    }
    $names = array_merge(array(isset($tpl['name']) ? $tpl['name'] : ''), !empty($tpl['aliases']) ? $tpl['aliases'] : array());
    $cache[$key] = '';
    foreach ($names as $n) {
        $n = mb_strtolower(trim((string)$n), 'UTF-8');
        if ($n !== '' && isset($low[$n])) { $cache[$key] = $low[$n]; break; }
    }
    return $cache[$key];
}
}

/* ── 참가 세션 — 스케줄의 세션 일정 중 이 시트 · 그 PC 가 참가자이고 같은 룰인 것 ──
   참가자 매칭은 character_sessions.lib.php 한 벌. 날짜 순(오래된 것이 위).
   v = 그 세션에서 쓴 판(0 = 지금 판). 정해 둔 짝(meta.sessv)이 없으면 날짜로 짐작한다 —
   판은 성장할 때 남기므로, 세션 날짜 뒤에 처음 남긴 판이 그 세션의 판이다. */
if (!function_exists('sht_sessions')) {
function sht_sessions($wr_id, $pc, $tpl, $vers = array(), $meta = array()) {
    include_once(dirname(dirname(__FILE__)) . '/character_sessions.lib.php');
    $aliases = sht_rule_aliases($tpl);
    $seen = array(); $out = array();
    $ids = array((int)$wr_id);
    if ((int)$pc > 0) $ids[] = (int)$pc;
    foreach ($ids as $id) {
        foreach (get_character_sessions($id, 200) as $s) {
            if (isset($seen[$s['wr_id']])) continue;
            $rule = mb_strtolower(trim((string)$s['rule']), 'UTF-8');
            if ($aliases && !isset($aliases[$rule])) continue;
            $seen[$s['wr_id']] = 1;
            /* own — 세션의 캐릭터 칸에 이 시트가 직접 걸렸다(시트에서 잇고 뺄 수 있다). 아니면 이어진 PC 로 잡힌 세션 */
            $out[] = array('id' => (int)$s['wr_id'], 't' => $s['wr_subject'], 'd' => substr((string)$s['date_start'], 0, 10), 'own' => ($id === (int)$wr_id) ? 1 : 0);
        }
    }
    usort($out, 'sht_cmp_sess');
    $sessv = (isset($meta['sessv']) && is_array($meta['sessv'])) ? $meta['sessv'] : array();
    $vids = array();
    foreach ($vers as $v) $vids[(int)$v['id']] = 1;
    foreach ($out as $i => $s) {
        if (isset($sessv[$s['id']]) && ((int)$sessv[$s['id']] === 0 || isset($vids[(int)$sessv[$s['id']]]))) {
            $out[$i]['v'] = (int)$sessv[$s['id']]; $out[$i]['set'] = 1; continue;
        }
        $guess = 0;
        foreach ($vers as $v) if ($s['d'] !== '' && $v['dt'] >= $s['d']) { $guess = (int)$v['id']; break; }
        $out[$i]['v'] = $guess;
    }
    return $out;
}
function sht_cmp_sess($a, $b) { return strcmp($a['d'], $b['d']); }
}

/* ── 세션 기록 — 참가 세션마다 댓글처럼 다는 줄. 판이 아니라 시트 한 장에 붙는다(sh_meta.snote) ──
   칸은 틀의 sessions.note.cols(없으면 메모 한 칸). 경로: note.<세션번호>#<줄id>.<칸> */
if (!function_exists('sht_note_cols')) {
function sht_note_cols($tpl) {
    $out = array();
    if (!empty($tpl['sections'])) sht_find_note_cols($tpl['sections'], $out);
    return $out ? $out : array(array('k' => 'memo', 'label' => '메모', 'main' => true));
}
function sht_find_note_cols($secs, &$out) {
    foreach ($secs as $s) {
        if (isset($s['kind']) && $s['kind'] === 'sessions' && !empty($s['note']['cols'])) { $out = $s['note']['cols']; return; }
        if (!empty($s['sections'])) sht_find_note_cols($s['sections'], $out);
    }
}
function sht_note_set($wr_id, $path, $raw) {
    if (!preg_match('/^note\.(\d+)#([a-z0-9]+)\.([a-z0-9_]+)$/i', $path, $m)) return array(false, '잘못된 기록 칸입니다.');
    $sh = sht_get($wr_id);
    if (!$sh) return array(false, '시트를 찾을 수 없습니다.');
    $col = null;
    foreach (sht_note_cols(sht_tpl($sh['sh_rule'])) as $c) if ($c['k'] === $m[3]) $col = $c;
    if (!$col) return array(false, '틀에 없는 칸입니다.');
    $meta = $sh['meta'];
    if (empty($meta['snote'][$m[1]]) || !is_array($meta['snote'][$m[1]])) return array(false, '기록을 찾을 수 없습니다.');
    $v = sht_norm_col($col, $raw);
    $hit = false;
    foreach ($meta['snote'][$m[1]] as $i => $r) if (isset($r['_id']) && $r['_id'] === $m[2]) { $meta['snote'][$m[1]][$i][$m[3]] = $v; $hit = true; }
    if (!$hit) return array(false, '기록을 찾을 수 없습니다.');
    sht_meta_save($wr_id, $meta);
    return array(true, $v);
}
/* sh_meta 저장 — 빈 모음이 [] 로 굳지 않게 */
function sht_meta_save($wr_id, $meta) {
    if (empty($meta['sessv'])) $meta['sessv'] = new stdClass();
    if (empty($meta['snote'])) $meta['snote'] = new stdClass();
    sht_meta_put($wr_id, $meta);
}
}

/* ── 판 — 앞선 판들(오래된 것부터). 지금 판은 시트 자신이라 여기 없다 ── */
if (!function_exists('sht_versions')) {
function sht_versions($wr_id) {
    sht_ensure();
    $T = sht_tables();
    $out = array();
    $r = sql_query("SELECT sv_id, sv_label, sv_datetime FROM `{$T['ver']}` WHERE sh_id = " . (int)$wr_id . " ORDER BY sv_id ASC", false);
    while ($r && ($v = sql_fetch_array($r))) {
        $out[] = array('id' => (int)$v['sv_id'], 'label' => $v['sv_label'], 'dt' => substr($v['sv_datetime'], 0, 10));
    }
    return $out;
}
/* 판 차례 — 판 탭의 순서(meta.vorder, 판 번호 · 0 = 지금 판). **맨 앞이 대표 판** —
   시트를 열면 먼저 보이고, 목록 · 프로필 · ARC 에 그 판 이름이 선다.
   정한 적이 없으면 지금 판 → 최근에 남긴 판 차례(대표 = 지금 판, 예전과 같다).
   없어진 번호는 빼고, 차례에 없는 판은 뒤에 붙인다 */
function sht_vorder($meta, $vers) {
    $all = array(0);
    for ($i = count($vers) - 1; $i >= 0; $i--) $all[] = (int)$vers[$i]['id'];
    $out = array();
    if (!empty($meta['vorder']) && is_array($meta['vorder'])) {
        foreach ($meta['vorder'] as $x) { $x = (int)$x; if (in_array($x, $all, true) && !in_array($x, $out, true)) $out[] = $x; }
    }
    foreach ($all as $x) if (!in_array($x, $out, true)) $out[] = $x;
    return $out;
}
}

/* ── 룰 데이터 종류 → 그 데이터를 받는 목록 칸(틀의 rows 중 data 가 같은 것) ── */
if (!function_exists('sht_rd_target')) {
function sht_rd_target($tpl, $kind) {
    foreach (sht_tpl_index($tpl) as $k => $f) {
        if ($f['kind'] === 'rows' && isset($f['data']) && $f['data'] === $kind) return $f;
    }
    foreach (sht_rd_extra($tpl) as $f) if ($f['data'] === $kind) return $f;
    return null;
}
/* 룰마다 받는 룰 데이터 종류 — array(kind => 목록 칸 이름표) */
function sht_rd_kinds($tpl) {
    $out = array();
    foreach (sht_tpl_index($tpl) as $k => $f) {
        if ($f['kind'] === 'rows' && !empty($f['data']) && !isset($out[$f['data']])) $out[$f['data']] = $f;
    }
    foreach (sht_rd_extra($tpl) as $f) if (!isset($out[$f['data']])) $out[$f['data']] = $f;
    return $out;
}
/* 목록 칸이 아닌 룰 데이터(틀의 rdata) — 줄째 넣지 않고, 칸의 자동완성(cols.words)으로 한 낱말씩 쓴다.
   예: 시노비가미 '오의 개조'(강점 · 결점) → 오의의 '개조 장/단' 칸. 꼴은 목록 칸과 같다(cols · eff · src) */
function sht_rd_extra($tpl) {
    $out = array();
    if (!empty($tpl['rdata']) && is_array($tpl['rdata'])) {
        foreach ($tpl['rdata'] as $f) {
            if (empty($f['data']) || empty($f['cols'])) continue;
            $f['kind'] = 'rdata';
            $out[] = $f;
        }
    }
    return $out;
}
}

/* ══ roll20 자동완성 — Tampermonkey 「롤20 레이아웃2 올인원」이 받는 데이터 ═══════════════
 * [자리] ruledata.js.php 가 window.NIRE_RULEDATA = { insane:[…], shinobigami:[…], magicalogia:[…], bloodmoon:[…], bloodmoon_item:[…], bloodmoon_follower:[…] } 를 낸다.
 *   스크립트는 ⚙ 자동완성의 '데이터 주소'에서 fetch 로 받는다(1.77 — Roll20 CSP 가 외부 <script> 를 막아 @require 가 아니다.
 *   그래서 Access-Control-Allow-Origin 이 있어야 하고, 매번 no-cache 로 받아 주소를 다시 붙일 일이 없다).
 *   룰 데이터는 관리자 전용이라 주소에 열쇠(k)가 있어야 낸다 — 열쇠는 avo_sheet_rd 한 줄(rd_rule '_sys', rd_kind '_r20key').
 *   ruledata.php 레일의 ROLL20 이 데이터 주소를 보여 주고 열쇠를 바꾼다. rd_rule '_sys' 는 룰 목록에 서지 않는다.
 * [칸 짝] 룰마다 목록 칸 하나(인세인 어빌리티 · 시노비가미 인법 · 마기카로기아 장서 · 블러드문 어빌리티) → 스크립트 레코드 키.
 *   목록을 더 내는 룰은 sht_r20_more(블러드문 아이템 → bloodmoon_item · 팔로워 종별 → bloodmoon_follower — 틀의 rdata 'follower').
 *   aim(목표) → target · chant(주구) → recite · eff → effect · 묶음(_grp '유파 · 작은 묶음')의 첫 마디 → group.
 *   블러드문은 그룹 · 분류 칸이 따로 있고, 둘째 줄(어빌리티 개요 · 아이템 설명)은 flavor 로 싣는다.
 *   팔로워 종별은 desc(개요) · special(특수능력) · upper(상위특수능력) 그대로 — 스크립트가 LV 6 이상일 때만 상위를 붙인다.
 *   시노비가미 인법 개요(desc)도 flavor 로(12-06). 유파 로고는 칸 목록에서 shinobigami_clan 으로 따로 낸다(sht_r20_data 끝).
 *   에너미 전용(rd_cols.enemy = 1 — ruledata.php 에서 표시)은 enemy: 1 — 같은 목록 안에서 스크립트가 고르는 목록에 표시한다.
 *   루비 · 룰북 · 홈페이지 관리 표시(_man · _src)는 스크립트가 받는 칸이 없어 안 싣는다.
 * [v] 데이터 판 = 내는 목록 전부의 MAX(rd_id) — 다시 받으면(지우고 새로 넣으니) 바뀐다. 레일에 보이기만 한다(주소에는 안 붙인다).
 * [보내기] 거꾸로 — 스크립트의 🏠 홈페이지로 보내기가 캐릭터를 import.roll20.php 로 보내 SHEET 글로 받는다(짝표 import.roll20.lib.php).
 *   열쇠는 따로(rd_kind '_r20in') — 데이터 주소(열쇠째)는 읽기만 하지만 보내기 열쇠는 시트 글을 만든다. 하나가 새도 다른 쪽은 그대로.
 *   주소 · 열쇠도 ROLL20 레일에서 복사 · 바꾼다. */
if (!function_exists('sht_r20_key')) {
function sht_r20_kinds() {
    return array('insane' => 'ability', 'shinobigami' => 'ninpo', 'magicalogia' => 'spell', 'bloodmoon' => 'ability');
}
/* 한 룰에서 목록을 더 내는 것 — 나가는 이름 => array(룰, 종류) */
function sht_r20_more() {
    return array('bloodmoon_item' => array('bloodmoon', 'item'), 'bloodmoon_follower' => array('bloodmoon', 'follower'));
}
/* 내는 목록 전부 — 나가는 이름 => array(룰, 종류) */
function sht_r20_lists() {
    $out = array();
    foreach (sht_r20_kinds() as $rule => $kind) $out[$rule] = array($rule, $kind);
    return $out + sht_r20_more();
}
/* 열쇠 — 없으면 '' ($make 면 만든다), $renew 면 새로. $kind '_r20key' = 데이터 주소(읽기) · '_r20in' = 보내기(시트 글을 만든다) */
function sht_r20_key($make = false, $renew = false, $kind = '_r20key') {
    $kind = ($kind === '_r20in') ? '_r20in' : '_r20key';
    $T = sht_tables();
    $x = sql_fetch("SELECT rd_name FROM `{$T['rd']}` WHERE rd_rule = '_sys' AND rd_kind = '{$kind}' LIMIT 1", false);
    $key = ($x && !empty($x['rd_name'])) ? (string)$x['rd_name'] : '';
    if (($key === '' && $make) || $renew) {
        $key = substr(md5(uniqid(mt_rand(), true) . G5_TIME_YMDHIS . mt_rand() . $kind), 0, 20);
        sql_query("DELETE FROM `{$T['rd']}` WHERE rd_rule = '_sys' AND rd_kind = '{$kind}'");
        sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '_sys', rd_kind = '{$kind}', rd_name = '" . sql_real_escape_string($key) . "', rd_cols = ''");
    }
    return $key;
}
/* 판 · 룰마다 줄 수 — ruledata.php ROLL20 화면 */
function sht_r20_stat() {
    $T = sht_tables();
    $out = array('v' => 0, 'n' => array());
    foreach (sht_r20_lists() as $name => $rk) {
        list($rule, $kind) = $rk;
        $x = sql_fetch("SELECT COUNT(*) AS c, MAX(rd_id) AS m FROM `{$T['rd']}` WHERE rd_rule = '" . sql_real_escape_string($rule) . "' AND rd_kind = '" . sql_real_escape_string($kind) . "'", false);
        $out['n'][$name] = $x ? (int)$x['c'] : 0;
        if ($x && (int)$x['m'] > $out['v']) $out['v'] = (int)$x['m'];
    }
    return $out;
}
function sht_r20_data() {
    $T = sht_tables();
    $KEYS = array('type' => 'type', 'skill' => 'skill', 'range' => 'range', 'aim' => 'target', 'cost' => 'cost',
                  'charge' => 'charge', 'eff' => 'effect', 'chant' => 'recite');
    /* 목록마다 더 싣는 칸 — 나가는 이름으로(같은 룰이라도 목록마다 desc 의 뜻이 다르다) */
    $MORE = array('bloodmoon'          => array('group' => 'group', 'kind' => 'kind', 'desc' => 'flavor'),
                  'bloodmoon_item'     => array('group' => 'group', 'kind' => 'kind', 'desc' => 'flavor'),
                  'shinobigami'        => array('desc' => 'flavor'),                  /* 인법 개요(틀 eff2 · 12-06) */
                  'bloodmoon_follower' => array('desc' => 'desc', 'special' => 'special', 'upper' => 'upper'));
    $out = array();
    foreach (sht_r20_lists() as $name => $rk) {
        list($rule, $kind) = $rk;
        $keys = isset($MORE[$name]) ? $KEYS + $MORE[$name] : $KEYS;
        $list = array();
        $r = sql_query("SELECT rd_name, rd_cols FROM `{$T['rd']}` WHERE rd_rule = '" . sql_real_escape_string($rule) . "'
                         AND rd_kind = '" . sql_real_escape_string($kind) . "' ORDER BY rd_order, rd_id", false);
        while ($r && ($x = sql_fetch_array($r))) {
            if ((string)$x['rd_name'] === '') continue;
            $c = json_decode((string)$x['rd_cols'], true);
            if (!is_array($c)) $c = array();
            $rec = array('name' => (string)$x['rd_name']);
            if (!empty($c['_grp'])) { $g = explode(' · ', (string)$c['_grp']); $rec['group'] = trim($g[0]); }
            foreach ($keys as $from => $to) if (isset($c[$from]) && (string)$c[$from] !== '') $rec[$to] = (string)$c[$from];
            if (!empty($c['enemy'])) $rec['enemy'] = 1;
            $list[] = $rec;
        }
        $out[$name] = $list;
    }
    /* 시노비가미 유파 로고(12-06) — 칸 목록 유파 · 하위유파의 말 중 로고 주소(딸린 칸 logo)가 있는 것.
       name = 말(시트 유파 칸에 들어갈 글) · group = 하위유파의 상위 유파(parent) · aka = 다른 이름(쉼표로) — 스크립트가 유파 칸 · 문장 주소 칸에서 고르게 한다 */
    $cl = array();
    $r = sql_query("SELECT rd_name, rd_cols FROM `{$T['rd']}` WHERE rd_rule = 'shinobigami' AND rd_kind = '_opt' AND rd_sub IN ('school', 'subschool')
                     ORDER BY rd_sub = 'subschool', rd_order, rd_id", false);
    while ($r && ($x = sql_fetch_array($r))) {
        $c = json_decode((string)$x['rd_cols'], true);
        if (!is_array($c) || empty($c['logo']) || (string)$x['rd_name'] === '') continue;
        $rec = array('name' => (string)$x['rd_name'], 'logo' => trim((string)$c['logo']));
        if (!empty($c['parent'])) $rec['group'] = (string)$c['parent'];
        if (!empty($c['aka'])) $rec['aka'] = (string)$c['aka'];
        $cl[] = $rec;
    }
    $out['shinobigami_clan'] = $cl;
    return $out;
}
}

/* ══ 칸 목록 — 칸마다 고를 말 ════════════════════════════════════
 * [자리] 룰 데이터 표(avo_sheet_rd) 한 벌 — 새 표 없음.
 *   rd_kind '_opt'     rd_sub = 칸 열쇠, rd_name = 말, rd_cols = {"s": 덧말, 딸린 칸…}, rd_order = 차례
 *   rd_kind '_optcfg'  rd_sub = 칸 열쇠, rd_name = 고르는 방식(only · free · multi), rd_cols = {"used": 1}
 *   _optcfg 줄이 있으면 '저장한 칸' — 말을 다 지워도 틀 선택지로 돌아가지 않는다(틀로 돌리기는 둘 다 지우기).
 * [칸 열쇠] 틀 열쇠 그대로 — 그룹 안 칸은 '그룹.칸', 목록 칸의 칸은 '목록.칸'(판 · 줄 번호 없음). sheet.js optKey 와 같은 규칙.
 * [틀 선택지] select 칸의 opts 는 저장한 적 없을 때의 기본(src 'tpl') — free 면 '목록 + 직접', 아니면 '목록만'.
 *   한 줄을 [말, 덧말, {딸린 칸}] 로 적으면 딸린 칸 값까지 기본으로 선다(더블크로스 신드롬 능력치 · 각성/충동 침식치).
 * [룰 데이터 칸] 틀이 words 로 자료를 정한 칸(시노비가미 개조 장/단 → 오의 개조)은 그 자료에서 찾는다(src 'rd').
 * [여러 개] 값은 ' · ' 로 잇는다.
 * [단어장] 칸 구분 없는 단어장(_word)은 시트에서 더 안 뜬다 — 칸 목록 화면에서 칸으로 옮겨 비운다(ruledata.php).
 * [딸린 칸] 틀 칸의 optCols — 말마다 더 적는 칸(관리자가 칸 목록 화면에서 직접 적는다).
 *   filter {딸린 칸: 시트 칸} — 시트에서 고를 때 그 시트 칸의 값과 맞는 말만(빈 딸린 칸은 어디에나 맞는다).
 *     시노비가미 하위유파(상위 유파 ← 유파) · 마기카로기아 신조(경력 · 기관). 한 조건에 말이 여럿이면 여러 줄로 적는다.
 *   fill {시트 칸: 딸린 칸} — 그 말을 고르면 시트의 다른 칸을 채운다(sht_autofill). 시노비가미 유파 → 유파 법식,
 *     하위유파 → 유파 · 하위유파 법식 · 조건.
 * ============================================================ */
if (!function_exists('sht_opt_fields')) {
/* 칸 목록을 달 수 있는 칸 — 글자를 치는 칸은 전부(특기표만 뺀다). 틀 차례대로 열쇠 → array(label, sec, tpl, free, words …).
   한 줄 칸(글자 · 고르기 · 숫자 · 지정 특기) · 여러 줄 칸(법식 · 조건 …) · 괄호 칸 · 읽는 법 · 능력치(공격력 …) · 게이지(지금 · 최대) ·
   글 칸(백스토리 · 메모 …) · 목록 칸의 칸과 둘째 줄(효과 · 설명). 여러 줄 칸 · 글 칸은 한 줄이 한 말(sheet.js OptPick).
   [안 받는 칸] 누르는 칸 — 체크 · 칸 채우기(pips) · 셈(counters) · +/− · 주사위 · 계산 칸, 그리고 특기표 · 참가 세션 */
function sht_opt_fields($tpl) {
    $out = array();
    if (is_array($tpl) && !empty($tpl['sections'])) sht_opt_walk($tpl['sections'], '', '', $out);
    /* [딸린 칸은 따로 안 세운다] 다른 칸의 말을 고르면 채워지는 칸(그 칸의 fill 대상 — 시노비가미 법식 · 숙적 · 조건,
       마기카로기아 경력 조건 · 기관 조건)은 그 칸(유파 · 하위유파 · 경력 · 기관) 목록의 딸린 칸으로 적는다(sht_autofill 이 채운다).
       제 목록 · 딸린 칸 · 거르기가 하나도 없는 순수한 대상만 뺀다 — 하위유파가 채우는 '유파'는 제 목록이 있어 남는다 */
    $dep = array();
    foreach ($out as $k => $o) {
        if (empty($o['fill'])) continue;
        $p = strrpos($k, '.');
        $pre = ($p === false) ? '' : substr($k, 0, $p + 1);
        foreach ($o['fill'] as $to => $ak) $dep[$pre . $to] = 1;
    }
    foreach (array_keys($dep) as $k) {
        if (!isset($out[$k])) continue;
        $o = $out[$k];
        if (empty($o['tpl']) && empty($o['cols']) && empty($o['filter']) && empty($o['fill']) && $o['words'] === '') unset($out[$k]);
    }
    return $out;
}
function sht_opt_walk($secs, $pre, $glab, &$out) {
    foreach ($secs as $s) {
        $kind = isset($s['kind']) ? $s['kind'] : '';
        $lab  = isset($s['label']) ? (string)$s['label'] : '';
        if ($kind === 'stack') { if (!empty($s['sections'])) sht_opt_walk($s['sections'], $pre, $glab, $out); continue; }
        if ($kind === 'group') { if (!empty($s['sections']) && !empty($s['k'])) sht_opt_walk($s['sections'], $pre . $s['k'] . '.', $lab, $out); continue; }
        $sec = implode(' · ', array_filter(array($glab, $lab !== '' ? $lab : ($kind === 'head' ? '인적 사항' : '')), 'strlen'));
        if ($kind === 'head' || $kind === 'fields') {
            if ($kind === 'head' && !empty($s['sub'])) {               /* 이름 옆 읽는 법(루비) */
                $out[$pre . $s['sub']] = sht_opt_one(array('label' => !empty($s['subLabel']) ? $s['subLabel'] : '읽는 법'), $sec);
            }
            foreach (array('fields', 'tail') as $part) {
                if (empty($s[$part])) continue;
                foreach ($s[$part] as $f) {
                    /* optsOf — 다른 칸의 목록을 같이 쓰는 칸(더블크로스 신드롬 둘째 · 옵셔널 → 첫째). 제 목록을 따로 세우지 않는다(sheet.js fieldCells) */
                    if (!empty($f['k']) && empty($f['from']) && empty($f['optsOf']) && sht_opt_able($f)) $out[$pre . $f['k']] = sht_opt_one($f, $sec);
                    if (!empty($f['paren']['k'])) $out[$pre . $f['paren']['k']] = sht_opt_one($f['paren'], $sec);   /* 괄호 칸 — 진정한 모습 (효과) */
                }
            }
            if (!empty($s['stats']['k']) && !empty($s['stats']['items'])) sht_opt_items($s['stats'], $pre, $sec, $out);
            if (!empty($s['gauges'])) sht_opt_gauges($s['gauges'], $pre, $sec, $out);
        } elseif ($kind === 'stats' && !empty($s['k']) && !empty($s['items'])) {
            sht_opt_items($s, $pre, $sec, $out);
        } elseif ($kind === 'gauges' && !empty($s['gauges'])) {
            sht_opt_gauges($s['gauges'], $pre, $sec, $out);
        } elseif ($kind === 'text' && !empty($s['k'])) {
            $out[$pre . $s['k']] = sht_opt_one(array('label' => $lab, 'type' => 'multi'), $sec);
        } elseif ($kind === 'rows' && !empty($s['k']) && !empty($s['cols'])) {
            $rk = $pre . $s['k'] . '.';
            foreach ($s['cols'] as $c) {
                if (!empty($c['k']) && sht_opt_able($c)) $out[$rk . $c['k']] = sht_opt_one($c, $sec);
                if (!empty($c['sub'])) $out[$rk . $c['sub']] = sht_opt_one(array('label' => !empty($c['subLabel']) ? $c['subLabel'] : '읽는 법'), $sec);
            }
            if (!empty($s['eff']))  $out[$rk . $s['eff']]  = sht_opt_one(array('label' => !empty($s['effLabel']) ? $s['effLabel'] : '효과', 'type' => 'multi'), $sec);
            if (!empty($s['eff2'])) $out[$rk . $s['eff2']] = sht_opt_one(array('label' => !empty($s['eff2Label']) ? $s['eff2Label'] : '주구', 'type' => 'multi'), $sec);
        }
    }
}
/* 능력치 칸 하나하나(공격력 · 방어력 · 근원력 …) — 열쇠는 '능력치 칸.항목' */
function sht_opt_items($st, $pre, $sec, &$out) {
    foreach ($st['items'] as $it) if (!empty($it['k'])) $out[$pre . $st['k'] . '.' . $it['k']] = sht_opt_one(array('label' => isset($it['label']) ? $it['label'] : $it['k']), $sec);
}
/* 게이지 — 지금 값(.c)과 최대치(.m). 최대치를 안 보이는 게이지(nomax)는 지금 값만 */
function sht_opt_gauges($list, $pre, $sec, &$out) {
    foreach ($list as $g) {
        if (empty($g['k'])) continue;
        $gl = isset($g['label']) ? $g['label'] : $g['k'];
        $out[$pre . $g['k'] . '.c'] = sht_opt_one(array('label' => $gl), $sec);
        if (empty($g['nomax'])) $out[$pre . $g['k'] . '.m'] = sht_opt_one(array('label' => $gl . ' 최대'), $sec);
    }
}
function sht_opt_able($f) {
    $t = isset($f['type']) ? $f['type'] : 'text';
    return in_array($t, array('text', 'select', 'num', 'multi', 'skill'), true);
}
function sht_opt_one($f, $sec) {
    $tl = array();
    /* 틀 선택지 한 줄 — "말" 또는 [말, 덧말, {딸린 칸}](더블크로스 신드롬 → 능력치 · 각성/충동 → 침식치. 계산 칸이 읽는다 — sht_calc_look) */
    if (isset($f['type']) && $f['type'] === 'select' && !empty($f['opts'])) {
        foreach ($f['opts'] as $o) $tl[] = is_array($o)
            ? array((string)$o[0], isset($o[1]) ? (string)$o[1] : '', (isset($o[2]) && is_array($o[2])) ? array_map('strval', $o[2]) : array())
            : array((string)$o, '', array());
    }
    return array('label' => isset($f['label']) ? (string)$f['label'] : '', 'sec' => $sec, 'tpl' => $tl,
                 'free' => !empty($f['free']), 'words' => !empty($f['words']) ? (string)$f['words'] : '',
                 'multi' => (isset($f['optMode']) && $f['optMode'] === 'multi'),     /* 틀이 '여러 개'로 정한 칸(마기카로기아 신조) */
                 'lines' => (isset($f['type']) && $f['type'] === 'multi'),           /* 여러 줄 칸 · 글 칸 — 한 줄이 한 말 */
                 'cols' => !empty($f['optCols']) ? $f['optCols'] : array(),
                 'filter' => !empty($f['filter']) ? $f['filter'] : array(), 'fill' => !empty($f['fill']) ? $f['fill'] : array());
}
/* 룰 하나의 칸 목록 — 틀 차례대로 열쇠 → array(label, sec, mode, used, src, list, rd, tpl, cols, filter, fill).
   mode: '' 목록 없음 · only · free · multi · rd / src: '' · tpl · db · rd / list: array(array(말, 덧말, 딸린 칸{}), …) */
function sht_opts($rule, $tpl) {
    $T = sht_tables();
    $db = array(); $cfg = array();
    $r = sql_query("SELECT rd_kind, rd_name, rd_sub, rd_cols FROM `{$T['rd']}`
                     WHERE rd_rule = '" . sql_real_escape_string($rule) . "' AND rd_kind IN ('_opt', '_optcfg') ORDER BY rd_order, rd_id", false);
    while ($r && ($x = sql_fetch_array($r))) {
        $c = json_decode((string)$x['rd_cols'], true);
        if ($x['rd_kind'] === '_optcfg') $cfg[$x['rd_sub']] = array('mode' => $x['rd_name'], 'used' => (is_array($c) && !empty($c['used'])) ? 1 : 0);
        else {
            $a = is_array($c) ? $c : array();
            $s = isset($a['s']) ? (string)$a['s'] : '';
            unset($a['s']);
            $db[$x['rd_sub']][] = array($x['rd_name'], $s, $a);
        }
    }
    $kinds = sht_rd_kinds($tpl);
    $out = array();
    foreach (sht_opt_fields($tpl) as $k => $f) {
        $o = array('label' => $f['label'], 'sec' => $f['sec'], 'mode' => '', 'used' => 0, 'src' => '', 'list' => array(), 'rd' => '', 'tpl' => $f['tpl'],
                   'cols' => $f['cols'], 'filter' => $f['filter'], 'fill' => $f['fill'], 'multi' => $f['multi'], 'lines' => $f['lines']);
        if ($f['words'] !== '' && isset($kinds[$f['words']])) {
            $o['mode'] = 'rd'; $o['src'] = 'rd'; $o['rd'] = $f['words'];
        } elseif (isset($cfg[$k])) {
            $o['mode'] = in_array($cfg[$k]['mode'], array('only', 'free', 'multi'), true) ? $cfg[$k]['mode'] : 'free';
            $o['used'] = $cfg[$k]['used']; $o['src'] = 'db';
            $o['list'] = isset($db[$k]) ? $db[$k] : array();
        } elseif ($f['tpl']) {
            $o['mode'] = $f['free'] ? 'free' : 'only'; $o['src'] = 'tpl'; $o['list'] = $f['tpl'];
        }
        /* 틀이 '여러 개'로 정한 칸은 '목록 + 직접'으로 저장돼 있어도 여러 개로 연다 — 여러 개도 목록 밖 말을 직접 받는다.
           '목록만'으로 고른 것은 그대로 둔다 */
        if ($f['multi'] && $o['mode'] === 'free') $o['mode'] = 'multi';
        $out[$k] = $o;
    }
    return $out;
}
/* 칸 값 — 열쇠를 따라 내려가며(목록 · 그룹은 줄마다) 글자 값을 모은다. 여러 개 칸은 '·' 로 나눈다 */
function sht_opt_vals($node, $parts, $multi) {
    if (!$parts) {
        if (!is_scalar($node)) return array();
        $v = trim((string)$node);
        if ($v === '') return array();
        if ($multi === 'lines') return array_values(array_filter(array_map('trim', preg_split('/\r?\n/', $v)), 'strlen'));   /* 여러 줄 칸 */
        return $multi ? array_values(array_filter(array_map('trim', explode('·', $v)), 'strlen')) : array($v);
    }
    if (!is_array($node) || !$node) return array();
    $out = array();
    if (array_keys($node) === range(0, count($node) - 1)) {           /* 목록 줄 · 그룹 장 — 줄마다 */
        foreach ($node as $row) foreach (sht_opt_vals($row, $parts, $multi) as $v) $out[] = $v;
        return $out;
    }
    $p = array_shift($parts);
    return isset($node[$p]) ? sht_opt_vals($node[$p], $parts, $multi) : array();
}
/* 다른 시트에서 쓴 값 — 같은 룰 시트들(지금 판, $self 빼고)이 그 칸에 적은 말 중 목록에 없는 것.
   열쇠 → array(array(말, 시트 수), …) — 많이 쓴 차례, 30개까지 */
function sht_opt_seen($rule, $keys, $opts, $self = 0) {
    $out = array();
    if (!$keys) return $out;
    $T = sht_tables();
    $in = array();
    foreach ($keys as $k) { $in[$k] = array(); foreach ($opts[$k]['list'] as $o) $in[$k][$o[0]] = 1; }
    $cnt = array();
    $r = sql_query("SELECT sh_data FROM `{$T['sheet']}` WHERE sh_rule = '" . sql_real_escape_string($rule) . "' AND sh_id <> " . (int)$self, false);
    while ($r && ($x = sql_fetch_array($r))) {
        $d = json_decode((string)$x['sh_data'], true);
        if (!is_array($d) || empty($d['d']) || !is_array($d['d'])) continue;
        foreach ($keys as $k) {
            foreach (array_unique(sht_opt_vals($d['d'], explode('.', $k), !empty($opts[$k]['lines']) ? 'lines' : $opts[$k]['mode'] === 'multi')) as $v) {
                if (isset($in[$k][$v])) continue;
                $cnt[$k][$v] = (isset($cnt[$k][$v]) ? $cnt[$k][$v] : 0) + 1;
            }
        }
    }
    foreach ($cnt as $k => $vs) {
        arsort($vs);
        $out[$k] = array();
        foreach (array_slice($vs, 0, 30, true) as $v => $n) $out[$k][] = array((string)$v, $n);
    }
    return $out;
}
/* 시트 값에 맞는 말 — 칸의 filter {딸린 칸: 시트 칸}. 시트 칸이 비었거나 딸린 칸이 비었으면 그 조건은 안 본다 */
function sht_opt_match($o, $d) {
    if (empty($o['filter'])) return $o['list'];
    $out = array();
    foreach ($o['list'] as $x) {
        $ok = true;
        foreach ($o['filter'] as $ak => $fk) {
            $want = (isset($d[$fk]) && is_string($d[$fk])) ? trim($d[$fk]) : '';
            $have = isset($x[2][$ak]) ? trim((string)$x[2][$ak]) : '';
            if ($want !== '' && $have !== '' && $want !== $have) { $ok = false; break; }
        }
        if ($ok) $out[] = $x;
    }
    return $out;
}
/* 시트 화면에 싣는 칸 목록(고칠 사람 몫) — 목록이 있거나 다른 시트 값이 있는 칸만.
   열쇠 → {m: 방식, l: [[말, 덧말, 딸린 칸{}], …], seen: [[말, 시트 수], …], f: filter}. 룰 데이터 칸은 틀의 words 로 따로 찾는다 */
function sht_opts_client($rule, $tpl, $self) {
    $opts = sht_opts($rule, $tpl);
    $used = array();
    foreach ($opts as $k => $o) if ($o['used'] && $o['mode'] !== 'rd') $used[] = $k;
    $seen = sht_opt_seen($rule, $used, $opts, $self);
    $out = array();
    foreach ($opts as $k => $o) {
        if ($o['mode'] === '' || $o['mode'] === 'rd') continue;
        $sv = isset($seen[$k]) ? $seen[$k] : array();
        if (!$o['list'] && !$sv) continue;
        $one = array('m' => $o['mode'], 'l' => $o['list']);
        if ($sv) $one['seen'] = $sv;
        if ($o['filter']) $one['f'] = $o['filter'];
        $out[$k] = $one;
    }
    return $out;
}
/* 칸 하나 저장 — 방식 · 다른 시트 값 켜기 · 말 목록을 통째로 갈아 끼운다. $list = array(array(말, 덧말, 딸린 칸{}), …) */
function sht_opt_save($rule, $key, $mode, $used, $list) {
    $T = sht_tables();
    $re = sql_real_escape_string($rule); $ke = sql_real_escape_string($key);
    sql_query("DELETE FROM `{$T['rd']}` WHERE rd_rule = '{$re}' AND rd_kind IN ('_opt', '_optcfg') AND rd_sub = '{$ke}'");
    if (!in_array($mode, array('only', 'free', 'multi'), true)) $mode = 'free';
    sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '{$re}', rd_kind = '_optcfg', rd_sub = '{$ke}', rd_name = '{$mode}',
                rd_cols = '" . ($used ? '{"used":1}' : '{}') . "', rd_order = 0");
    $seen = array(); $n = 0;
    foreach ($list as $i => $o) {
        $v = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$o[0])), 0, 250, 'UTF-8');
        if ($v === '' || isset($seen[$v])) continue;
        $seen[$v] = 1;
        $cols = array();
        $s = trim((string)$o[1]);
        if ($s !== '') $cols['s'] = $s;
        if (!empty($o[2]) && is_array($o[2])) foreach ($o[2] as $ak => $av) {
            $av = trim(str_replace("\r\n", "\n", (string)$av));
            if ($av !== '' && $ak !== 's' && preg_match('/^[a-z0-9_]+$/', $ak)) $cols[$ak] = $av;
        }
        sql_query("INSERT INTO `{$T['rd']}` SET rd_rule = '{$re}', rd_kind = '_opt', rd_sub = '{$ke}', rd_name = '" . sql_real_escape_string($v) . "',
                    rd_cols = '" . sql_real_escape_string(json_encode($cols ? $cols : new stdClass(), JSON_UNESCAPED_UNICODE)) . "', rd_order = " . (int)$i);
        $n++;
    }
    return $n;
}
/* 틀로 돌리기 — 저장한 것을 지우면 틀 선택지(없으면 목록 없음)로 돌아간다 */
function sht_opt_reset($rule, $key) {
    $T = sht_tables();
    sql_query("DELETE FROM `{$T['rd']}` WHERE rd_rule = '" . sql_real_escape_string($rule) . "' AND rd_kind IN ('_opt', '_optcfg')
                AND rd_sub = '" . sql_real_escape_string($key) . "'");
}
}

/* ══ 계산 칸 — 틀의 calc(더블크로스 능력치 · HP · 행동치 · 기본 침식률 …) ═══════════════════
 * 식은 sheet.js calcNum 이 푼다(보는 사람 누구나). 칸이 비었을 때만 계산 값이 서고, 적으면 적은 값이 이긴다 — 비우면 다시 계산.
 * 식이 읽는 칸 목록의 딸린 칸({신드롬:body} · {각성:ero})은 여기서 싣는다(cfg.look) — 칸 목록 자체는 고치는 사람에게만 간다(sht_opts_client).
 * @return array(칸 열쇠 => array(말 => {딸린 칸: 값})) — optsOf 칸은 빌려 온 칸의 열쇠로
 * ============================================================ */
if (!function_exists('sht_calc_look')) {
function sht_calc_look($rule, $tpl) {
    $idx = sht_tpl_index($tpl);
    $src = array();
    foreach (sht_calc_exprs($tpl) as $e) {
        if (!preg_match_all('/\{([a-z0-9_]+):[a-z0-9_]+/', $e, $m)) continue;
        foreach ($m[1] as $k) $src[!empty($idx[$k]['optsOf']) ? $idx[$k]['optsOf'] : $k] = 1;
    }
    if (!$src) return array();
    $opts = sht_opts($rule, $tpl);
    $out = array();
    foreach (array_keys($src) as $k) {
        if (empty($opts[$k]['list'])) continue;
        foreach ($opts[$k]['list'] as $x) if (!empty($x[2])) $out[$k][$x[0]] = $x[2];
    }
    return $out;
}
/* 틀 안의 식 전부 — calc 가 글자면 그 식, 모음이면(게이지 {m, c}) 그 안의 식들 */
function sht_calc_exprs($node) {
    $out = array();
    if (!is_array($node)) return $out;
    foreach ($node as $k => $v) {
        if ($k === 'calc' && is_string($v)) $out[] = $v;
        elseif ($k === 'calc' && is_array($v)) { foreach ($v as $x) if (is_string($x)) $out[] = $x; }
        elseif (is_array($v)) $out = array_merge($out, sht_calc_exprs($v));
    }
    return $out;
}
}

/* ── 이어진 PC 프로필 — 초상을 누르면 가는 곳 · 시트에 그림이 없을 때의 초상 ── */
if (!function_exists('sht_pc_info')) {
function sht_pc_info($pc) {
    global $g5;
    $pc = (int)$pc;
    if ($pc <= 0) return null;
    include_once(dirname(dirname(__FILE__)) . '/kb_meta.lib.php');
    $row = sql_fetch("SELECT wr_id, wr_subject, wr_1, wr_9, wr_meta, wr_link1 FROM `{$g5['write_prefix']}" . SHT_BO . "` WHERE wr_id = {$pc} AND wr_is_comment = 0", false);
    if (!$row || empty($row['wr_id'])) return null;
    /* bg = 그리드뷰 카드와 같은 1:1 초상(초점 · 확대 포함) · bgimg/bgpos = 그 PC 모달의 뒤 그림(시트 배경이 빌 때) */
    /* img = 초상 원본(시트에 그림이 없을 때 라이트박스로 연다) */
    /* tc = 테마색(시트에 적은 것이 없을 때) — 프로필은 wr_9, 무리의 머리 시트면 그 시트의 테마색 */
    $tc = '';
    if ((string)$row['wr_1'] === SHT_TYPE) { $ps = sht_get($pc); if ($ps) $tc = $ps['meta']['tc']; }
    else $tc = sht_tc_norm($row['wr_9']);
    /* sheet = 이어진 것이 프로필이 아니라 무리의 머리 시트(프로필 없는 캐릭터) — 그때만 시트가 제 관련 캐릭터를 갖는다 */
    return array('id' => $pc, 'name' => $row['wr_subject'], 'sheet' => ((string)$row['wr_1'] === SHT_TYPE) ? 1 : 0, 'bg' => kb_portrait_style(SHT_BO, $row),
                 'img' => kb_img_src(SHT_BO, $row, 'portrait'),
                 'bgimg' => kb_bg_src(SHT_BO, $row), 'bgpos' => kb_bg_pos($row), 'bgcolor' => kb_bg_color($row), 'bgfit' => kb_bg_fit($row), 'tc' => $tc,
                 'href' => G5_BBS_URL . '/board.php?bo_table=' . SHT_BO . '&wr_id=' . $pc);
}
/* 테마색 다듬기 — "이름|#HEX" 를 쉼표로(줄바꿈도 받는다). 색이 아닌 조각은 버린다. #ABC 는 #AABBCC 로, 여섯 개까지 */
function sht_tc_norm($raw) {
    $out = array();
    foreach (explode(',', str_replace(array("\r\n", "\n", "\r"), ',', (string)$raw)) as $one) {
        $one = trim($one);
        if ($one === '') continue;
        $nm = ''; $hex = $one;
        if (strpos($one, '|') !== false) { $p = explode('|', $one, 2); $nm = trim($p[0]); $hex = trim($p[1]); }
        if (preg_match('/^#?([0-9a-f])([0-9a-f])([0-9a-f])$/i', $hex, $m)) $hex = '#' . $m[1] . $m[1] . $m[2] . $m[2] . $m[3] . $m[3];
        elseif (preg_match('/^#?([0-9a-f]{6})$/i', $hex, $m)) $hex = '#' . $m[1];
        else continue;
        $out[] = ($nm !== '' ? str_replace(array('|', ','), ' ', $nm) . '|' : '') . strtoupper($hex);
    }
    return implode(', ', array_slice($out, 0, 6));
}
}

/* 그림 칸(img)의 첫 주소 — 한 줄에 하나씩 적는다. 목록 카드 · 검색 얼굴처럼 한 장만 쓰는 자리 */
if (!function_exists('sht_first_img')) {
function sht_first_img($v) {
    if (!is_string($v)) return '';
    $parts = preg_split('/\s+/', trim($v));
    return isset($parts[0]) ? $parts[0] : '';
}
}

/* 시트 값 어디든 [묶음말] — 글자 칸 · 목록 줄의 칸까지 내려가 모은다(kb_bracket_words). 그림 · 배경 주소 · 판 이름은 뺀다.
   보기는 대괄호를 벗겨 보이고(sheet.js escB), 같은 말을 쓴 내 캐릭터 · 다른 시트를 툴팁으로 모은다(kb_meta.lib.php 모아보기) */
if (!function_exists('sht_bracket_words')) {
function sht_bracket_words($d) {
    include_once(dirname(dirname(__FILE__)) . '/kb_meta.lib.php');
    $out = array();
    if (!is_array($d)) return $out;
    foreach ($d as $k => $v) {
        if ($k === 'img' || $k === '_mbg' || $k === '_label') continue;
        if (is_array($v)) { foreach (sht_bracket_words($v) as $w) $out[] = $w; }
        elseif (is_string($v) && strpos($v, '[') !== false) { foreach (kb_bracket_words($v) as $w) $out[] = $w; }
    }
    return array_values(array_unique($out));
}
}


/* 모아보기 열쇠 — [묶음말](sht_bracket_words) + 소속 칸(틀의 mates — 유파 · 하위유파 · 경력 · 기관 · 소속 …)의 값 그대로.
   대괄호 없이 적어도 같은 소속끼리 모인다. 여러 개로 적은 값(' · ' · ',')은 조각마다. 대괄호를 쓴 조각은 묶음말 쪽이 잡는다.
   sheet.js matesVal 과 같은 쪼개기 */
if (!function_exists('sht_group_words')) {
function sht_group_words($tpl, $d) {
    $out = sht_bracket_words($d);
    if (is_array($tpl) && is_array($d)) {
        foreach (sht_tpl_index($tpl) as $k => $f) {
            if (empty($f['mates']) || strpos($k, '.') !== false || !isset($d[$k]) || !is_string($d[$k])) continue;
            foreach (preg_split('/\s*[·,]\s*/u', trim($d[$k])) as $w) {
                $w = trim($w);
                if ($w !== '' && strpos($w, '[') === false) $out[] = $w;
            }
        }
    }
    return array_values(array_unique($out));
}
}

/* ── 같은 캐릭터의 시트끼리 ──────────────────────────────────────
   [무리] 시트의 sh_pc 는 PC 프로필이거나, 프로필 없는 캐릭터면 먼저 선 시트(무리의 머리)다.
     시트를 시트에 이으면 그 시트의 머리로 모은다(머리가 프로필이면 그 프로필) — 사슬이 되지 않게.
     이 시트에 이어져 있던 시트들도 새 머리로 옮긴다.
   [다른 시트] 무리 안의 다른 시트는 판 탭 줄 뒤에 선다(sheet.js vbar) — 따로 구역을 만들지 않는다 */
if (!function_exists('sht_pc_anchor')) {
/* 고른 글 → 이어 둘 머리. 0 = 풀기, -1 = 제 무리로 돌아온다(이미 이 시트에 이어진 시트를 골랐다) */
function sht_pc_anchor($self, $target) {
    $self = (int)$self; $target = (int)$target;
    if ($target <= 0 || $target === $self) return 0;
    global $g5;
    $T = sht_tables();
    /* 시트 글만 무리의 머리로 따라간다 — 캐릭터 글로 되돌린 글은 시트 값이 남아 있어도 프로필이다 */
    $t = sql_fetch("SELECT s.sh_pc FROM `{$T['sheet']}` s JOIN `{$g5['write_prefix']}" . SHT_BO . "` w ON w.wr_id = s.sh_id
                     WHERE s.sh_id = {$target} AND w.wr_1 = '" . SHT_TYPE . "'", false);
    $a = (is_array($t) && isset($t['sh_pc'])) ? ((int)$t['sh_pc'] > 0 ? (int)$t['sh_pc'] : $target) : $target;
    return ($a === $self) ? -1 : $a;
}
function sht_set_pc($self, $target) {
    $a = sht_pc_anchor($self, $target);
    if ($a < 0) return -1;
    $T = sht_tables();
    sql_query("UPDATE `{$T['sheet']}` SET sh_pc = {$a} WHERE sh_id = " . (int)$self);
    if ($a > 0) sql_query("UPDATE `{$T['sheet']}` SET sh_pc = {$a} WHERE sh_pc = " . (int)$self);
    return $a;
}
/* 무리 안의 다른 시트 — array(id, name, rule(룰 이름), label(지금 판 이름), chip) */
function sht_siblings($self, $pc) {
    global $g5;
    $self = (int)$self; $anchor = ((int)$pc > 0) ? (int)$pc : $self;
    $T = sht_tables();
    $wt = $g5['write_prefix'] . SHT_BO;
    $out = array();
    $r = sql_query("SELECT s.sh_id, s.sh_rule, s.sh_meta, w.wr_subject FROM `{$T['sheet']}` s JOIN `{$wt}` w ON w.wr_id = s.sh_id
                     WHERE w.wr_is_comment = 0 AND w.wr_1 = '" . SHT_TYPE . "' AND (s.sh_pc = {$anchor} OR s.sh_id = {$anchor}) AND s.sh_id <> {$self}
                     ORDER BY s.sh_id ASC", false);   /* 만든 차례 — 맨 앞이 목록의 대표 시트(list.arc.skin.php).
                                                         wr_1 — 캐릭터 글로 되돌린 글은 시트 값이 남아 있어도 무리에서 뺀다 */
    while ($r && ($x = sql_fetch_array($r))) {
        $t = sht_tpl($x['sh_rule']);
        if (!$t) continue;
        $m = json_decode((string)$x['sh_meta'], true);
        $out[] = array('id' => (int)$x['sh_id'], 'name' => $x['wr_subject'], 'rule' => $t['name'],
                       'label' => (is_array($m) && !empty($m['label'])) ? (string)$m['label'] : '', 'chip' => sht_chip_color($t));
    }
    return $out;
}
}

/* ── 자동 채움 — 칸 목록의 딸린 칸(sht_opts cols · fill · filter) ─────────
   ① fill — 저장한 칸의 값과 같은 말을 그 칸 목록에서 찾아, 딸린 칸 값을 시트의 다른 칸으로 옮긴다.
      딸린 칸이 비었으면 글자 칸(법식 · 조건)은 비우고, 고르는 칸(유파)은 그대로 둔다 — 앞서 고른 말의 법식이 남지 않게.
      옮긴 칸이 또 fill 을 가지면 한 번 더 따라간다(하위유파 → 유파 → 유파 법식).
   ② 한 개면 고르기 — 저장한 칸을 filter 로 보는 칸(마기카로기아 신조 ← 경력 · 기관)이 비었고 맞는 말이 하나뿐이면 그 말을 넣는다.
   저장 뒤에 부른다(ajax.field_save.php — 응답 also). 목록에 없는 말(직접 적은 말)이면 아무것도 안 한다.
   @return array(칸 경로 => 넣은 값) */
if (!function_exists('sht_autofill')) {
function sht_autofill($wr_id, $vid, $path, $opts = null, $depth = 0) {
    list($sh, $data) = sht_doc($wr_id, $vid);
    if (!$sh || $data === null) return array();
    if ($opts === null) $opts = sht_opts($sh['sh_rule'], sht_tpl($sh['sh_rule']));
    $d = $data['d'];
    $out = array();
    if (!empty($opts[$path]['fill'])) {
        $val = (isset($d[$path]) && is_string($d[$path])) ? trim($d[$path]) : '';
        $hit = null;
        foreach ($opts[$path]['list'] as $x) if ($x[0] === $val) { $hit = $x; break; }
        if ($hit) foreach ($opts[$path]['fill'] as $to => $ak) {
            $nv = isset($hit[2][$ak]) ? trim((string)$hit[2][$ak]) : '';
            $cur = (isset($d[$to]) && is_scalar($d[$to])) ? trim((string)$d[$to]) : '';
            if ($nv === '' && !empty($opts[$to]['list'])) continue;
            if ($nv === $cur) continue;
            list($ok, $v) = sht_set_path($wr_id, $to, $nv, $vid);
            if (!$ok) continue;
            $out[$to] = $v;
            if ($depth < 1) foreach (sht_autofill($wr_id, $vid, $to, $opts, $depth + 1) as $k2 => $v2) $out[$k2] = $v2;
        }
    }
    if ($depth === 0) foreach ($opts as $k => $o) {
        if (empty($o['filter']) || strpos($k, '.') !== false || !in_array($path, array_values($o['filter']), true)) continue;
        if (isset($d[$k]) && is_scalar($d[$k]) && trim((string)$d[$k]) !== '') continue;
        list(, $d2) = sht_doc($wr_id, $vid);
        $m = sht_opt_match($o, $d2['d']);
        if (count($m) !== 1) continue;
        list($ok, $v) = sht_set_path($wr_id, $k, $m[0][0], $vid);
        if ($ok) $out[$k] = $v;
    }
    return $out;
}
}

/* ── 시트 목록 — 프로필 CHARACTER SHEET · 캐릭터 목록의 ARC(이어진 시트) · CAST 보기 STANDALONE(안 이어진 시트)
   $pc > 0 이면 그 프로필에 이어진 것만, 0 이면 전부. CAST 카드 순서(wr_ing) → 최근에 고친 것.
   first = 이 시트로 참가한 첫 세션 날짜 — 목록 화면은 $with_sess = false 로 세션을 안 센다(시트마다 스케줄을 읽는다) */
if (!function_exists('sht_list')) {
function sht_list($pc = 0, $with_sess = true) {
    global $g5;
    sht_ensure();
    $T = sht_tables();
    $wt = $g5['write_prefix'] . SHT_BO;
    $w = ($pc > 0) ? " AND s.sh_pc = " . (int)$pc : '';
    $out = array();
    $r = sql_query("SELECT w.wr_id, w.wr_subject, w.wr_ing, s.sh_rule, s.sh_pc, s.sh_data, s.sh_meta, s.sh_updated
                      FROM `{$wt}` w JOIN `{$T['sheet']}` s ON s.sh_id = w.wr_id
                     WHERE w.wr_1 = '" . SHT_TYPE . "' AND w.wr_is_comment = 0{$w}
                     ORDER BY w.wr_ing ASC, s.sh_updated DESC", false);
    while ($r && ($x = sql_fetch_array($r))) {
        $tpl = sht_tpl($x['sh_rule']);
        if (!$tpl) continue;
        $data = sht_norm_data(json_decode((string)$x['sh_data'], true));
        $meta = json_decode((string)$x['sh_meta'], true);
        $label = (is_array($meta) && !empty($meta['label'])) ? (string)$meta['label'] : (!empty($data['d']['camp']) ? (string)$data['d']['camp'] : '');
        /* 대표 판(판 차례의 맨 앞 — sht_vorder)이 앞선 판이면 이름 · 초상은 그 판의 것 */
        if (is_array($meta) && !empty($meta['vorder']) && (int)$meta['vorder'][0] > 0) {
            $rv = sql_fetch("SELECT sv_label, sv_data FROM `{$T['ver']}` WHERE sv_id = " . (int)$meta['vorder'][0] . " AND sh_id = " . (int)$x['wr_id'], false);
            if ($rv && isset($rv['sv_data'])) { $label = (string)$rv['sv_label']; $data = sht_norm_data(json_decode((string)$rv['sv_data'], true)); }
        }
        $sess = $with_sess ? sht_sessions((int)$x['wr_id'], (int)$x['sh_pc'], $tpl) : array();
        $out[] = array(
            'id'     => (int)$x['wr_id'],
            'name'   => $x['wr_subject'],
            'rule'   => $x['sh_rule'],
            'tpl'    => $tpl,
            'pc'     => (int)$x['sh_pc'],
            'label'  => $label,
            'img'    => isset($data['d']['img']) ? sht_first_img($data['d']['img']) : '',
            'first'  => $sess ? $sess[0]['d'] : '',
            'upd'    => substr($x['sh_updated'], 0, 10),
            'ing'    => (int)$x['wr_ing'],   // CAST 카드 순서 — CAST 보기 STANDALONE 에서 CAST 와 한 줄로 선다
            'side'   => (is_array($meta) && !empty($meta['side'])) ? 1 : 0,   // SIDE(단역) — 아크뷰에서 한 줄 카드로(sht_solo_groups)
        );
    }
    return $out;
}

/* ── 프로필 없는 캐릭터 — 어느 프로필에도 안 이어진 시트를 무리(머리 시트 = sh_pc, 없으면 자기)로 묶는다.
   $sh_all = sht_list(0, false). 무리 키 => row(대표 — 가장 먼저 만든 시트, 글 번호 최소) · i(sht_list 차례) · cast.
   대표 row 에 rules(무리의 룰, 만든 차례)를 달고, 초상이 비면 무리의 다른 시트 초상을 쓴다.
   cast = 관련 캐릭터 — 무리 시트들의 wr_meta.cast_links(프로필 '관련 인물'과 같은 칸) 합집합. 무리 안 어느 시트에서 걸어도 된다.
   side = SIDE(단역) — 무리 시트 하나라도 sh_meta.side 면 1. 아크뷰는 CAST 카드가 아니라 SIDE 한 줄 카드로 세운다.
   아크뷰는 그 MAIN 아래 카드로(없으면 STANDALONE), 캐릭터 목록은 그 캐릭터 ARC 의 관련 인물로 세운다 */
function sht_solo_groups($sh_all) {
    global $g5;
    $ids = array();
    foreach ($sh_all as $r) $ids[$r['id']] = 1;
    $cast = array();
    $q = sql_query("SELECT wr_id, wr_meta FROM `{$g5['write_prefix']}" . SHT_BO . "`
                     WHERE wr_1 = '" . SHT_TYPE . "' AND wr_is_comment = 0 AND wr_meta LIKE '%cast_links%'", false);
    while ($q && ($x = sql_fetch_array($q))) {
        $m = json_decode((string)$x['wr_meta'], true);
        if (is_array($m) && !empty($m['cast_links'])) $cast[(int)$x['wr_id']] = array_map('intval', explode(',', $m['cast_links']));
    }
    $out = array();
    foreach ($sh_all as $i => $r) {
        if (!($r['pc'] <= 0 || isset($ids[$r['pc']]))) continue;
        $gk = $r['pc'] > 0 ? $r['pc'] : $r['id'];
        if (!isset($out[$gk])) $out[$gk] = array('row' => $r, 'i' => $i, 'rules' => array(), 'img' => '', 'cast' => array(), 'side' => 0);
        elseif ($r['id'] < $out[$gk]['row']['id']) { $out[$gk]['row'] = $r; $out[$gk]['i'] = $i; }
        if (!empty($r['side'])) $out[$gk]['side'] = 1;       /* 무리의 시트 하나라도 SIDE 면 그 캐릭터가 단역 */
        $out[$gk]['rules'][$r['id']] = $r['tpl']['name'];
        if ($out[$gk]['img'] === '' && $r['img'] !== '') $out[$gk]['img'] = $r['img'];
        if (isset($cast[$r['id']])) foreach ($cast[$r['id']] as $t) if ($t > 0 && !isset($ids[$t])) $out[$gk]['cast'][$t] = 1;
    }
    foreach ($out as $gk => $g) {
        ksort($g['rules']);
        if ($g['row']['img'] === '') $out[$gk]['row']['img'] = $g['img'];
        $out[$gk]['row']['rules'] = array_values(array_unique($g['rules']));
        $out[$gk]['cast'] = array_keys($g['cast']);
        unset($out[$gk]['rules'], $out[$gk]['img']);
    }
    return $out;
}

/* 룰 색 — 틀의 theme.chip, 없으면 머리띠 색 (룰 데이터 화면의 점 · 쓰기 화면) */
function sht_chip_color($tpl) {
    $th = isset($tpl['theme']) ? $tpl['theme'] : array();
    return !empty($th['chip']) ? $th['chip'] : (!empty($th['band']) ? $th['band'] : '#2f2f2f');
}
function sht_chip_ink($tpl) {
    $th = isset($tpl['theme']) ? $tpl['theme'] : array();
    return !empty($th['chipInk']) ? $th['chipInk'] : (!empty($th['chip']) ? '#ffffff' : (!empty($th['ink']) ? $th['ink'] : '#ffffff'));
}

/* 시트 제목 — 쓰기 화면의 '세션 및 버전 정보'(지금 판 이름). 비었으면 캐릭터 이름 */
function sht_title_text($s) {
    return $s['label'] !== '' ? $s['label'] : $s['name'];
}

/* 프로필 보기의 CHARACTER SHEET 구역 — 줄 모양은 참여 세션(.kb-session-row)과 한 벌:
   날짜(이 시트로 처음 참가한 세션) · 시트 제목 · 룰 이름. 이어진 시트가 없으면 손님에게는 안 그린다.
   $members — 페어 글의 구성원(wr_id => 이름). 구성원 프로필에 이어진 시트를 같은 구역에 이어 세운다(제목 앞에 구성원 이름) —
   페어 글에 시트를 따로 잇지 않아도 구성원들의 시트가 저절로 걸린다 */
function sht_profile_html($pc, $adm, $members = array()) {
    $list = sht_list($pc);
    $seen = array();
    foreach ($list as $k => $s) { $seen[(int)$s['id']] = true; $list[$k]['_who'] = ''; }
    foreach ($members as $mid => $mname) {
        if ((int)$mid === (int)$pc) continue;
        foreach (sht_list((int)$mid) as $s) {
            if (isset($seen[(int)$s['id']])) continue;
            $seen[(int)$s['id']] = true;
            $s['_who'] = (string)$mname;
            $list[] = $s;
        }
    }
    if (!$list && !$adm) return '';
    $h = '<div class="kb-sessions-area csh-psheets"><h3 class="mnt-sec-title">CHARACTER SHEET</h3><div class="kb-sessions-list">';
    foreach ($list as $s) {
        $href = G5_BBS_URL . '/board.php?bo_table=' . SHT_BO . '&amp;wr_id=' . $s['id'];
        $ttl  = sht_title_text($s);
        if ($s['_who'] !== '' && $ttl !== $s['_who']) $ttl = $s['_who'] . ' · ' . $ttl;
        $h .= '<a class="kb-session-row" href="' . $href . '" onclick="if(window.openDetail&amp;&amp;document.getElementById(\'detailModal\')){openDetail(' . $s['id'] . ',-1);return false;}">'
            . '<span class="kb-session-date">' . htmlspecialchars($s['first'] !== '' ? $s['first'] : '—', ENT_QUOTES) . '</span>'
            . '<span class="kb-session-title">' . htmlspecialchars($ttl, ENT_QUOTES) . '</span>'
            . '<span class="kb-session-rule">' . htmlspecialchars($s['tpl']['name'], ENT_QUOTES) . '</span></a>';
    }
    if ($adm) {
        $h .= '<a class="kb-session-row csh-padd" href="' . G5_BBS_URL . '/write.php?bo_table=' . SHT_BO . '&amp;sheet=1&amp;pc=' . (int)$pc . '">'
            . '<span class="kb-session-date"></span><span class="kb-session-title">+ 시트</span></a>';
    }
    return $h . '</div></div>';
}
}
