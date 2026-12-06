<?php
/*
 * sheet/import.roll20.php — Roll20(「롤20 레이아웃2 올인원」의 🏠 홈페이지로 보내기)에서 온 캐릭터를 캐릭터 게시판 SHEET 글로
 * ============================================================
 * POST (본문 = JSON 글, Content-Type 은 text/plain 이어도 된다 — 사전 요청 없이 보내려고)
 *   { op: 'ping', key }                         → { ok, board, rules: [짝표 있는 룰], tpls: [틀 있는 룰], npc: 보관한 NPC 수 }
 *   { op: 'import', key, char: { id, name, avatar, bio, gmnotes, hint, attrs, order } }
 *     → { ok, mode: 'new' | 'ver' | 'raw', wr_id, url, label, rule, msg }
 *   ── NPC · 에너미 보관소(11-18 — npc.lib.php, 캐릭터 게시판 글을 안 만든다. 시트 통째로) ──
 *   { op: 'npc_save', key, char, tags? }        → { ok, id, mode: 'new' | 'update', rule, name }   (같은 룰 · 이름이면 덮어쓴다 · tags 안 주면 있던 태그 그대로)
 *   { op: 'npc_list', key, rule?, hint?, q? }   → { ok, rule, items: [{ id, rule, rule_name, name, avatar, tags, n, updated_at }] }
 *                                                  (rule 이나 hint(Roll20 시트 이름)로 그 룰만 · q = 이름 · 태그 일부 · 이름 차례 200개까지)
 *   { op: 'npc_get', key, id } · { op: 'npc_get', key, name, rule?, hint? }
 *     → { ok, item: { id, rule, rule_name, name, tags, memo, avatar, updated_at, char } }   — char 는 보낸 그대로
 *                                                  (이름으로 찾을 때 rule 이 없으면 hint 의 룰을 먼저)
 *   실패는 모두 { ok: false, error, msg }
 *
 * [열쇠]   룰 데이터 화면(ruledata.php) 레일 ROLL20 의 '보내기 열쇠'(sht_r20_key '_r20in') — 주소 · 열쇠를 거기서 복사한다.
 *          자동완성 데이터 주소의 열쇠(읽기만)와 따로다 — 이 열쇠는 시트 글을 만든다. 틀리면 1초 쉬고 돌려보낸다.
 * [어디로] 같은 Roll20 캐릭터(sh_meta.r20.id)의 시트 → 없으면 이름(글 제목) · 룰이 같은 SHEET 글.
 *          있으면 그 시트의 '새 판' — 지금 판은 앞선 판으로 남는다(ajax.sheet.php op=ver_new 와 같게).
 *          없으면 새 SHEET 글 — 쓰기 화면으로 만든 시트와 같은 꼴(본문 자리값 'SHEET' · 공개 글 · 칸마다 vis 로 가린다),
 *          글쓴이는 최고관리자(cf_admin). 같은 이름 캐릭터 글이 있으면 그 무리로 잇는다(sht_pc_anchor).
 * [값]     짝표(import.roll20.lib.php)에 있는 칸만 덮어쓴다 — 짝표에 없는 칸 · 판 밖의 것(세션 기록 · 테마색 · LOST …)은 그대로.
 *          목록 칸(어빌리티 · 아이템 …)은 Roll20 것으로 통째로 · 그림은 시트에 그림이 없을 때만.
 * [원본]   보낸 캐릭터 전체(속성 · 반복 줄 · 바이오 · GM 메모)를 data/sheet_r20/ 에 JSON 으로 남긴다(웹에서 못 열게).
 *          짝표가 아직 없는 룰은 글을 만들지 않고 원본만 남긴다(mode = raw).
 * [응답]   Roll20(app.roll20.net)에서 온 요청만 읽을 수 있다(CORS).
 * PHP 5.4 호환 — ?? · 클로저 · [] 배열 안 씀
 * ============================================================ */
include_once('../../../../common.php');
include_once(G5_PATH . '/skin/board/_shared/bulk.lib.php');      /* bulk_insert · bulk_after — 글 넣기 한 벌 */
include_once(dirname(__FILE__) . '/sheet.lib.php');
include_once(dirname(__FILE__) . '/import.roll20.lib.php');

/* Roll20 에서만 응답을 읽게 */
$r20i_origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
if ($r20i_origin === 'https://app.roll20.net') {
    header('Access-Control-Allow-Origin: https://app.roll20.net');
    header('Vary: Origin');
    header('Access-Control-Allow-Methods: POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 600');
}
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') exit;
header('Content-Type: application/json; charset=utf-8');

function r20i_out($a) { echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
function r20i_fail($msg) { r20i_out(array('ok' => false, 'error' => $msg, 'msg' => $msg)); }
/* 같은 시간이 걸리는 비교 (PHP 5.4 에는 hash_equals 가 없다) */
function r20i_same($a, $b) {
    $a = (string)$a; $b = (string)$b;
    if ($a === '' || strlen($a) !== strlen($b)) return false;
    $x = 0;
    for ($i = 0; $i < strlen($a); $i++) $x |= ord($a[$i]) ^ ord($b[$i]);
    return $x === 0;
}

if (!isset($_SERVER['REQUEST_METHOD']) || $_SERVER['REQUEST_METHOD'] !== 'POST') r20i_fail('POST 로만 받습니다.');
sht_ensure();
$r20i_key = sht_r20_key(false, false, '_r20in');
if ($r20i_key === '') r20i_fail('홈페이지에 보내기 열쇠가 아직 없습니다 — 룰 데이터 화면의 ROLL20 을 한 번 열어 주세요.');

/* 본문은 php://input 이라 코어의 addslashes 를 안 맞는다 */
$r20i_raw = file_get_contents('php://input');
if ($r20i_raw === false || strlen($r20i_raw) > 6 * 1024 * 1024) r20i_fail('보낸 내용이 너무 큽니다.');
$r20i_in = json_decode($r20i_raw, true);
if (!is_array($r20i_in)) r20i_fail('보낸 내용을 읽지 못했습니다.');
if (!r20i_same(isset($r20i_in['key']) ? $r20i_in['key'] : '', $r20i_key)) { sleep(1); r20i_fail('열쇠가 맞지 않습니다.'); }

$r20i_op = isset($r20i_in['op']) ? (string)$r20i_in['op'] : '';
$r20i_T  = sht_tables();
$r20i_wt = $g5['write_prefix'] . SHT_BO;

/* ── 연결 확인 ── */
if ($r20i_op === 'ping') {
    include_once(dirname(__FILE__) . '/npc.lib.php');
    $tpls = array();
    foreach (sht_rules() as $r) if (sht_tpl($r)) $tpls[] = $r;
    r20i_out(array('ok' => true, 'board' => SHT_BO, 'rules' => r20i_mapped_rules(), 'tpls' => $tpls, 'npc' => array_sum(npc_rule_counts())));
}

/* ── NPC · 에너미 보관소 — npc.lib.php. 열쇠는 위에서 이미 봤다(NPC 는 GM 비밀이라 읽기도 열쇠) ── */
if (strpos($r20i_op, 'npc_') === 0) {
    include_once(dirname(__FILE__) . '/npc.lib.php');
    /* 룰 — rule 을 주면 그것, 아니면 hint(Roll20 시트 이름)로 알아본 룰 */
    $r20i_nr = isset($r20i_in['rule']) ? substr(preg_replace('/[^a-z0-9]/', '', strtolower((string)$r20i_in['rule'])), 0, 20) : '';
    $r20i_nh = (isset($r20i_in['hint']) && trim((string)$r20i_in['hint']) !== '') ? npc_rule_of(array('hint' => (string)$r20i_in['hint'])) : '';
    if ($r20i_nh === 'unknown') $r20i_nh = '';
    if ($r20i_op === 'npc_save') {
        $o = json_decode($r20i_raw);                                   /* 객체로 — 빈 {} 를 지킨다(npc.lib.php [통째로]) */
        if (!is_object($o) || !isset($o->char) || !is_object($o->char)) r20i_fail('캐릭터가 없습니다.');
        $res = npc_save($o->char, isset($r20i_in['tags']) ? $r20i_in['tags'] : null);
        if (empty($res['ok'])) r20i_fail($res['msg']);
        r20i_out(array('ok' => true, 'id' => $res['id'], 'mode' => $res['mode'], 'rule' => $res['rule'], 'name' => $res['name']));
    }
    if ($r20i_op === 'npc_list') {
        $rule = $r20i_nr !== '' ? $r20i_nr : $r20i_nh;
        $items = array();
        foreach (npc_list($rule, isset($r20i_in['q']) ? npc_txt($r20i_in['q'], 60) : '', 200) as $x) {
            $items[] = array('id' => (int)$x['np_id'], 'rule' => $x['np_rule'], 'rule_name' => npc_rule_name($x['np_rule']), 'name' => $x['np_name'],
                             'avatar' => $x['np_avatar'], 'tags' => $x['np_tags'], 'n' => (int)$x['np_n'], 'updated_at' => $x['np_updated']);
        }
        r20i_out(array('ok' => true, 'rule' => $rule, 'items' => $items));
    }
    if ($r20i_op === 'npc_get') {
        $x = !empty($r20i_in['id']) ? npc_get((int)$r20i_in['id'])
           : npc_find(isset($r20i_in['name']) ? (string)$r20i_in['name'] : '', $r20i_nr, $r20i_nh);
        if (!$x) r20i_fail('보관소에 없는 NPC 입니다.');
        echo '{"ok":true,"item":' . npc_json_with_char(npc_item_meta($x), $x['np_data']) . '}';
        exit;
    }
    r20i_fail('모르는 요청입니다.');
}
if ($r20i_op !== 'import') r20i_fail('모르는 요청입니다.');

$r20i_c = isset($r20i_in['char']) && is_array($r20i_in['char']) ? $r20i_in['char'] : null;
if (!$r20i_c) r20i_fail('캐릭터가 없습니다.');
$r20i_name = trim(preg_replace('/\s+/u', ' ', isset($r20i_c['name']) ? (string)$r20i_c['name'] : ''));
if ($r20i_name === '') r20i_fail('캐릭터 이름이 없습니다.');
$r20i_name = mb_substr($r20i_name, 0, 120, 'UTF-8');
$r20i_cid  = preg_replace('/[^A-Za-z0-9_-]/', '', isset($r20i_c['id']) ? (string)$r20i_c['id'] : '');

/* 원본 보관 — data/sheet_r20/<글번호 또는 raw>_<시각>_<Roll20 id>.json (웹에서 못 열게) */
function r20i_backup($tag, $c, $cid) {
    $dir = G5_DATA_PATH . '/sheet_r20';
    if (!is_dir($dir)) { @mkdir($dir, G5_DIR_PERMISSION); @chmod($dir, G5_DIR_PERMISSION); }
    if (!is_file($dir . '/.htaccess')) {
        @file_put_contents($dir . '/.htaccess', "<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nOrder allow,deny\nDeny from all\n</IfModule>\n");
    }
    if (!is_file($dir . '/index.php')) @file_put_contents($dir . '/index.php', '');
    $f = $tag . '_' . date('Ymd_His', G5_SERVER_TIME) . ($cid !== '' ? '_' . $cid : '') . '.json';
    $ok = @file_put_contents($dir . '/' . $f, json_encode($c, JSON_UNESCAPED_UNICODE));
    return $ok ? $f : '';
}
/* 보낸 뒤 열 곳 — 쓰기 화면 저장(write_update.sheet.php)과 같다: 프로필에 이어진 시트는 목록(그 PC 의 ARC), 아니면 CAST 보기 */
function r20i_url($wr, $pc) {
    return G5_HTTP_BBS_URL . '/board.php?bo_table=' . SHT_BO . (((int)$pc > 0 && !sht_get((int)$pc)) ? '' : '&view=rows') . '&open_id=' . (int)$wr;
}
/* 짝표 값을 시트 값에 덮는다 — 짝표에 없는 칸은 홈페이지 값 그대로. 그림(여러 줄 — 첫 줄이 초상)은 비었을 때만 */
function r20i_merge($data, $d) {
    foreach ($d as $k => $v) {
        if ($k === 'img' && ($v === '' || (isset($data['d']['img']) && trim((string)$data['d']['img']) !== ''))) continue;
        $data['d'][$k] = $v;
    }
    return $data;
}
function r20i_meta($meta, $cid, $f) {
    $meta['r20'] = array('id' => $cid, 'at' => G5_TIME_YMDHIS, 'file' => $f);    /* id 가 맨 앞 — 아래 찾기가 그 꼴로 찾는다 */
    return $meta;
}

$r20i_m = r20i_map($r20i_c, isset($r20i_c['hint']) ? $r20i_c['hint'] : '');
$r20i_rule = $r20i_m['rule'];
if ($r20i_m['d'] === null || !sht_tpl($r20i_rule)) {
    $f = r20i_backup('raw', $r20i_c, $r20i_cid);
    r20i_out(array('ok' => true, 'mode' => 'raw', 'rule' => $r20i_rule, 'file' => $f,
        'msg' => ($r20i_rule !== '' ? $r20i_rule . ' 은(는) ' : '') . '아직 짝표가 없어 원본만 보관했어요' . ($f === '' ? ' (보관 실패 — data 폴더 쓰기 권한 확인)' : '')));
}

$r20i_label = 'Roll20 ' . date('Y-m-d H:i', G5_SERVER_TIME);       /* 같은 날 여러 번 보내도 판 이름이 갈리게 */
$r20i_qn = sql_real_escape_string($r20i_name);
$r20i_qr = sql_real_escape_string($r20i_rule);
$r20i_from = "FROM `{$r20i_wt}` w JOIN `{$r20i_T['sheet']}` s ON s.sh_id = w.wr_id
              WHERE w.wr_is_comment = 0 AND w.wr_1 = '" . SHT_TYPE . "' AND s.sh_rule = '{$r20i_qr}'";

/* 받을 시트 — ① 같은 Roll20 캐릭터(이름을 바꿔도 따라간다) ② 이름 · 룰이 같은 시트 */
$r20i_wr = 0;
if ($r20i_cid !== '') {
    $r20i_like = sql_real_escape_string('%"r20":{"id":"' . str_replace('_', '\\_', $r20i_cid) . '"%');
    $x = sql_fetch("SELECT w.wr_id {$r20i_from} AND s.sh_meta LIKE '{$r20i_like}' ORDER BY w.wr_id DESC LIMIT 1", false);
    if ($x && !empty($x['wr_id'])) $r20i_wr = (int)$x['wr_id'];
}
if (!$r20i_wr) {
    $x = sql_fetch("SELECT w.wr_id {$r20i_from} AND w.wr_subject = '{$r20i_qn}' ORDER BY w.wr_id DESC LIMIT 1", false);
    if ($x && !empty($x['wr_id'])) $r20i_wr = (int)$x['wr_id'];
}

if ($r20i_wr) {
    /* ── 새 판: 지금 판을 앞선 판으로 남기고(ajax.sheet.php op=ver_new 와 같게) 지금 판을 Roll20 값으로 ── */
    $sh = sht_get($r20i_wr);
    if (!$sh) r20i_fail('시트를 읽지 못했습니다.');
    $meta = $sh['meta'];
    sql_query("INSERT INTO `{$r20i_T['ver']}` SET sh_id = {$r20i_wr}, sv_label = '" . sql_real_escape_string($meta['label']) . "',
                sv_data = '" . sql_real_escape_string(json_encode($sh['data'], JSON_UNESCAPED_UNICODE)) . "',
                sv_datetime = '" . G5_TIME_YMDHIS . "'");
    $new_id = (int)sql_insert_id();
    foreach ($meta['sessv'] as $sid => $v) if ((int)$v === 0) $meta['sessv'][$sid] = $new_id;
    $meta['label'] = $r20i_label;
    /* 판 차례 — 남긴 판은 지금 판 바로 뒤(대표 판은 그대로) */
    $vers = sht_versions($r20i_wr);
    $vo = array_values(array_diff(sht_vorder($meta, $vers), array($new_id)));
    $at = array_search(0, $vo, true);
    array_splice($vo, $at === false ? 0 : $at + 1, 0, array($new_id));
    $meta['vorder'] = $vo;
    $f = r20i_backup($r20i_wr, $r20i_c, $r20i_cid);
    sht_meta_save($r20i_wr, r20i_meta($meta, $r20i_cid, $f));
    sht_put($r20i_wr, r20i_merge($sh['data'], $r20i_m['d']));
    r20i_out(array('ok' => true, 'mode' => 'ver', 'rule' => $r20i_rule, 'wr_id' => $r20i_wr, 'label' => $r20i_label, 'vers' => count($vers) + 1,
        'url' => r20i_url($r20i_wr, $sh['sh_pc'])));
}

/* ── 새 시트 글 — 쓰기 화면으로 만든 시트와 같은 꼴(본문 자리값 'SHEET'). 글쓴이 = 최고관리자 ── */
$r20i_mb = get_member(isset($config['cf_admin']) ? (string)$config['cf_admin'] : '');
if (empty($r20i_mb['mb_id'])) r20i_fail('최고관리자 아이디(cf_admin)를 찾지 못했습니다.');
$r20i_keep = $member;
$member = $r20i_mb;                                             /* bulk_insert 는 글쓴이를 로그인한 사람($member)으로 적는다 */
$r20i_why = '';
$r20i_wr = (int)bulk_insert($r20i_wt, array('wr_subject' => addslashes($r20i_name), 'wr_content' => SHT_TYPE, 'wr_1' => SHT_TYPE), $r20i_why);   /* bulk_insert 는 addslashes 된 값을 받는다 */
$member = $r20i_keep;
if ($r20i_wr <= 0) r20i_fail('글을 만들지 못했습니다' . ($r20i_why !== '' ? ' (' . $r20i_why . ')' : '') . '.');
bulk_after(SHT_BO, 1);
sql_query("INSERT INTO `{$g5['board_new_table']}` (bo_table, wr_id, wr_parent, bn_datetime, mb_id)
            VALUES ('" . SHT_BO . "', {$r20i_wr}, {$r20i_wr}, '" . G5_TIME_YMDHIS . "', '" . sql_real_escape_string($r20i_mb['mb_id']) . "')", false);

/* 같은 이름 캐릭터 글(시트 · 관계도가 아닌 글 — 원본 먼저)이 있으면 그 무리로 */
$r20i_pf = sql_fetch("SELECT wr_id FROM `{$r20i_wt}` WHERE wr_is_comment = 0 AND wr_1 <> '" . SHT_TYPE . "' AND wr_subject = '{$r20i_qn}'
                       AND wr_subject NOT LIKE '%[RELATION]%' AND wr_id <> {$r20i_wr} ORDER BY (wr_reply = '') DESC, wr_id ASC LIMIT 1", false);
$r20i_pc = max(0, sht_pc_anchor($r20i_wr, ($r20i_pf && !empty($r20i_pf['wr_id'])) ? (int)$r20i_pf['wr_id'] : 0));
if (!sht_create($r20i_wr, $r20i_rule, $r20i_pc, $r20i_label, '')) r20i_fail('시트를 만들지 못했습니다 (틀: ' . $r20i_rule . ').');
$sh = sht_get($r20i_wr);
$f = r20i_backup($r20i_wr, $r20i_c, $r20i_cid);
sht_meta_save($r20i_wr, r20i_meta($sh['meta'], $r20i_cid, $f));
sht_put($r20i_wr, r20i_merge($sh['data'], $r20i_m['d']));
r20i_out(array('ok' => true, 'mode' => 'new', 'rule' => $r20i_rule, 'wr_id' => $r20i_wr, 'label' => $r20i_label, 'pc' => $r20i_pc,
    'url' => r20i_url($r20i_wr, $r20i_pc)));
