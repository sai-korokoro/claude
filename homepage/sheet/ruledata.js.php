<?php
/*
 * sheet/ruledata.js.php — roll20 자동완성 데이터 (Tampermonkey 「롤20 레이아웃2 올인원」 ⚙ 자동완성의 '데이터 주소')
 * ============================================================
 * window.NIRE_RULEDATA = { insane:[…], shinobigami:[…], magicalogia:[…], bloodmoon:[…], bloodmoon_item:[…], bloodmoon_follower:[…] } 를 JS 로 낸다
 *   (레코드에 enemy:1 이 있으면 에너미 전용 — ruledata.php 에서 표시)
 *   — 꼴 · 칸 짝은 sheet.lib.php 'roll20 자동완성'. 스크립트는 fetch 로 받아 'window.NIRE_RULEDATA' 뒤 = 다음을 JSON 으로 읽는다.
 * 룰 데이터는 관리자 전용이라 열쇠(?k=)가 맞을 때만 낸다. 주소는 ruledata.php 레일의 ROLL20 에서 복사한다.
 * [틀린 열쇠] 200 + 경고 한 줄 — 스크립트는 응답에 '열쇠' 가 있으면 '열쇠가 맞지 않음' 으로 보인다(예전 @require 는 오류를 받으면 스크립트가 통째로 멈췄다).
 *
 * [주소]  ruledata.js.php?k=열쇠   (예전 줄의 &v=판 은 붙어 있어도 상관없다)
 * ============================================================ */
include_once('../../../../common.php');
include_once(dirname(__FILE__) . '/sheet.lib.php');

header('Content-Type: application/javascript; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: private, no-cache');
header('Access-Control-Allow-Origin: https://app.roll20.net');

sht_ensure();
$key = sht_r20_key(false);
$k   = isset($_GET['k']) ? preg_replace('/[^a-z0-9]/', '', (string)$_GET['k']) : '';
if ($key === '' || $k !== $key) {
    echo 'console.warn("[룰 데이터] 주소의 열쇠가 맞지 않습니다 — 홈페이지 룰 데이터 화면(ROLL20)의 데이터 주소를 다시 복사해 주세요.");' . "\n";
    exit;
}

$data = sht_r20_data();
$n = array();
foreach ($data as $rule => $list) $n[] = $rule . ' ' . count($list);
echo '/* 룰 데이터 ' . G5_TIME_YMD . ' · ' . implode(' · ', $n) . " */\n";
echo 'window.NIRE_RULEDATA = ' . sht_json($data) . ";\n";
