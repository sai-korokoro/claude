<?php
/* import.roll20.lib.php 짝표 시험 — php homepage/test/import.test.php
   Roll20 칸 → 홈페이지 시트 값. 블러드문(헌터 · 몬스터) · 시노비가미(한국어 시트 · 중국어 번체 시트) (12-06) */
define('_GNUBOARD_', 1);
$ROOT = dirname(__DIR__, 2);
function sht_uid() { return 'id'; }
function sht_rules() { return array('bloodmoon', 'shinobigami'); }
function sht_rule_aliases($t) { return array(); }
function sht_tpl($r) { global $ROOT; $f = $ROOT . '/' . $r . '/tpl/' . $r . '.json'; return is_file($f) ? json_decode(file_get_contents($f), true) : null; }
require $ROOT . '/homepage/sheet/import.roll20.lib.php';
$pass = 0; $fail = 0;
function eq($name, $got, $want) { global $pass, $fail; $ok = json_encode($got, JSON_UNESCAPED_UNICODE) === json_encode($want, JSON_UNESCAPED_UNICODE);
    if ($ok) $pass++; else { $fail++; echo "FAIL $name\n  got  " . json_encode($got, JSON_UNESCAPED_UNICODE) . "\n  want " . json_encode($want, JSON_UNESCAPED_UNICODE) . "\n"; } }
function attrs($kv) { $out = array(); foreach ($kv as $k => $v) $out[] = array($k, (string)$v, ''); return array('attrs' => $out); }
function pick($rows, $keys) { $o = array(); foreach ($rows as $r) { $x = array(); foreach ($keys as $k) $x[] = isset($r[$k]) ? $r[$k] : null; $o[] = $x; } return $o; }

/* ── 블러드문 헌터 ── */
$m = r20i_map(attrs(array('sk_soc2' => 1, 'player' => '니레', 'level' => '3', 'body_type' => '', 'story' => '이야기', 'secret' => '비밀', 'memo' => '메모',
    'repeating_abilities_-a1_name' => '흡혈', 'repeating_abilities_-a1_lv' => '2', 'repeating_abilities_-a1_effect' => '1D6', 'repeating_abilities_-a1_flavor' => '피를 마신다',
    'repeating_items_-i1_name' => '학생수첩', 'repeating_items_-i1_effect' => '스페셜', 'repeating_items_-i1_flavor' => '교칙',
    'repeating_happiness_-h1_kind' => '배덕', 'repeating_happiness_-h1_name' => '피의 맛', 'repeating_happiness_-h1_link' => '자신감', 'repeating_happiness_-h1_power' => '1', 'repeating_happiness_-h1_flavor' => '설명')), '');
$d = $m['d'];
eq('bm: rule', $m['rule'], 'bloodmoon');
eq('bm: hunter sheet · PL · LV', array($d['stype'], $d['pl'], $d['lv']), array('헌터', '니레', 3));
eq('bm: ability Lv column, flavor in 개요', pick($d['abil'], array('name', 'lv', 'eff', 'desc')), array(array('흡혈', 2, '1D6', '피를 마신다')));
eq('bm: item 개요', pick($d['items'], array('eff', 'desc')), array(array('스페셜', '교칙')));
eq('bm: 행복&배덕 kind and 설명 (no [배덕] prefix)', pick($d['happy'], array('kind', 'name', 'link', 'power', 'desc')), array(array('배덕', '피의 맛', '자신감', 1, '설명')));
eq('bm: story · secret · memo kept apart', array($d['story'], $d['secret'], $d['memo']), array('이야기', '비밀', '메모'));
/* ── 블러드문 몬스터 ── */
$d = r20i_map(attrs(array('sk_soc2' => 1, 'sheet_type' => 'monster', 'body_type' => '흡혈귀', 'weak_part' => '심장', 'hunters' => '4',
    'repeating_dominance_-d1_name' => '공포', 'repeating_dominance_-d1_link' => '인맥', 'repeating_dominance_-d1_power' => '2', 'repeating_dominance_-d1_flavor' => '두려움',
    'repeating_followers_-f1_name' => '구울', 'repeating_followers_-f1_kind' => '첩보원', 'repeating_followers_-f1_lv' => '3', 'repeating_followers_-f1_tn' => '7', 'repeating_followers_-f1_hp' => '5',
    'repeating_followers_-f1_dead' => '1', 'repeating_followers_-f1_special' => '수렵 -2', 'repeating_followers_-f1_ab1_name' => '물기', 'repeating_followers_-f1_ab1_type' => '공격',
    'repeating_followers_-f1_ab1_skill' => '물기', 'repeating_followers_-f1_ab1_effect' => '대미지 1')), '')['d'];
eq('bm: monster sheet · body · weak · hunters', array($d['stype'], $d['body'], $d['weak'], $d['hunters'], isset($d['memo'])), array('몬스터', '흡혈귀', '심장', 4, false));
eq('bm: dominance', pick($d['dom'], array('name', 'link', 'power', 'desc')), array(array('공포', '인맥', 2, '두려움')));
eq('bm: follower', pick($d['fol'], array('name', 'kind', 'lv', 'tn', 'hp', 'dead', 'special', 'abils')), array(array('구울', '첩보원', 3, 7, 5, 1, '수렵 -2', '물기 · 공격 · 물기 — 대미지 1')));

/* ── 시노비가미 한국어 시트 ── */
$m = r20i_map(attrs(array('clan' => '하스바 인군', 'player' => '니레', 'crest_url' => 'https://x/h.png', 'sheet_type' => 'normal', 'truth_count' => '2',
    'Ninpo_01_Name' => '은형', 'Ninpo_01_Effect' => '플롯', 'Ninpo_01_Flavor' => '범용 인법 ——— 숨기', 'Ninpo_01_Img' => 'https://x/n.png',
    'Ougi1_name' => '불사의 몸', 'Ougi1_skill' => '의지', 'Ougi1' => '되살아난다', 'Ougi1_img' => 'https://x/o.png',
    'repeating_ougia_-o1_sname' => '연속', 'repeating_ougia_-o1_seff' => '두 번', 'repeating_ougia_-o1_wname' => '대가', 'repeating_ougia_-o1_weff' => '생명력 1',
    'gear_01' => '2', 'gear_03' => '1', 'repeating_gear_-g1_name' => '연막탄', 'repeating_gear_-g1_count' => '1', 'repeating_gear_-g1_effect' => '숨는다',
    'relation_name_01' => '카스미', 'relation_sense_01' => '우정', 'relation_sign_01' => '-', 'relation_live_01' => '1', 'relation_secret_01' => '0',
    'relation_ougi_on_01' => '1', 'relation_ougi_01' => '의지',
    'cond_mahi' => '2', 'cond_koshou' => '1', 'cond_yabou' => '1', 'truth_name_1' => '이인', 'truth_set_1' => '설정', 'truth_eff_1' => '효과')), '');
$d = $m['d'];
eq('sg: rule (Korean sheet by field names)', $m['rule'], 'shinobigami');
eq('sg: head — school · sheet type · PL · crest · truth count', array($d['school'], $d['stype'], $d['pl'], $d['crest'], $d['tcount']), array('하스바 인군', '일반인', '니레', 'https://x/h.png', '2'));
eq('sg: ninpo 개요 · 그림', pick($d['ninpo'], array('name', 'eff', 'desc', 'img')), array(array('은형', '플롯', '범용 인법 ——— 숨기', 'https://x/n.png')));
eq('sg: ougi name · skill · effect · image · strengths/weaknesses', pick($d['ogi'], array('name', 'skill', 'eff', 'img', 'mods')),
    array(array('불사의 몸', '의지', '되살아난다', 'https://x/o.png', "강점 「연속」: 두 번\n결점 「대가」: 생명력 1")));
eq('sg: tools are counts · special gear', array($d['tools'], pick($d['gear'], array('name', 'n', 'eff'))), array(array('병량환' => 2, '신통환' => 0, '둔갑부' => 1), array(array('연막탄', 1, '숨는다'))));
eq('sg: person — sign wins, live/secret checks, ougi check + skill', pick($d['emo'], array('name', 'where', 'sec', 'ogi', 'ogisk', 'emo', 'dir')), array(array('카스미', 1, 0, 1, '의지', '우정', '−')));
eq('sg: conditions', array($d['st'], $d['stn']), array(array('고장', '야망'), array('마비' => 2)));
eq('sg: truths', pick($d['truth'], array('name', 'set', 'eff')), array(array('이인', '설정', '효과')));
eq('sg: PL not in memo any more', isset($d['memo']), false);

/* ── 시노비가미 중국어 번체 시트 (예전 짝표 그대로) ── */
$d = r20i_map(attrs(array('clan' => '@{clanHasuba}', 'Ninpo_A_Field' => '@{violence}', 'player' => '니레', 'Ougi1' => "불사신\n되살아난다", 'gear_01' => '병량환', 'gear_02' => '부적',
    'relation_name_01' => '카스미', 'relation_sense_01' => '+우정', 'relation_ougi_01' => '○', 'status_01' => '마비')), '')['d'];
eq('zh: school from @{clan}', $d['school'], '하스바 인군');
eq('zh: ougi first line is the name', pick($d['ogi'], array('name', 'eff')), array(array('불사신', '되살아난다')));
eq('zh: gear text counted, others to memo', array($d['tools']['병량환'], strpos($d['memo'], '닌자도구: 부적') !== false), array(1, true));
eq('zh: person ougi mark, sign from the sense text', pick($d['emo'], array('ogi', 'ogisk', 'emo', 'dir')), array(array(1, '', '우정', '+')));
eq('zh: status text to memo', strpos($d['memo'], '변조: 마비') !== false, true);
echo "$pass passed, $fail failed\n";
exit($fail ? 1 : 0);
