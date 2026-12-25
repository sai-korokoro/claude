// v1.159.0 데이터 고르기 창(시트 머리줄 📖): 저장소의 실제 시트 HTML(블러드문 · 시노비가미 · 적과 흑 · 드라크루쥬) + 더블크로스 · 마기카로기아(공식 시트) 모의 시트에
// 거르고 · 담고 · 한 번에 넣기. 줄은 빈 줄부터, 없으면 +Add. 데이터는 모두 지어낸 것 (룰북 글을 넣지 말 것)
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const us = fs.readFileSync(process.env.US || path.join(__dirname, '..', 'roll20-layout2-allinone.user.js'), 'utf8');
const sheet = (n, f = n) => fs.readFileSync(path.join(__dirname, '..', '..', n, 'roll20', 'sheet', f + '.html'), 'utf8').replace(/<script[\s\S]*?<\/script>|<rolltemplate[\s\S]*?<\/rolltemplate>/g, '');
const inp = n => `<input type="text" name="attr_${n}">`, rep = (g, ns, ta) => `<fieldset class="repeating_${g}">${ns.map(inp).join('')}${ta ? `<textarea name="attr_${ta}"></textarea>` : ''}</fieldset>`;
const DX = `<div><input type="checkbox" name="attr_chk_syndrome_type">${['character_name', 'works', 'birth_txt', 'experience_txt', 'reunion', 'awaken', 'compulsion', 'base_reduction', 'spec02_02'].map(inp).join('')}
  ${[1, 2, 3].map(i => `<select name="attr_syndrome_0${i}"><option value="0">-</option><option value="1">별 무리</option><option value="2">파도</option></select>`).join('')}
  ${rep('effect', 'tit lv lv_max tim spe har tar dis reu lim'.split(' ').map(x => 'effect_repeeat_' + x), 'effect_repeeat_eff')}${rep('weapon', 'tit cate spe mark dam def dist cost exp'.split(' ').map(x => 'weapon_repeat_' + x), 'weapon_repeat_com')}${rep('skill04', ['spec04_repeat_txt', 'spec04_repeat'])}</div>`;
const MGR = b => `${['Name', 'Assigned_Skill', 'skillTarget', 'Cost', 'Charge'].map(x => inp(b + x)).join('')}<select name="attr_${b}Types"><option></option><option value="@{summon}">소환</option><option value="@{spell}">주문</option></select>${['Effect', 'Recite'].map(x => `<textarea name="attr_${b}${x}"></textarea>`).join('')}`;
const MG = `<div><div>${MGR('Magic_01_')}</div><fieldset class="repeating_acitems"><div>${MGR('Magic_')}</div></fieldset>${['01', '02'].map(n => `<div>${['name', 'fate', 'link'].map(x => inp(`relation_${x}_${n}`)).join('')}<span name="attr_relation_${n}"></span><textarea name="attr_relation_${n}"></textarea></div>`).join('')}</div>`;
const NCR = b => `${['name', 'dis', 'etc', 'effect'].map(x => inp(b + x)).join('')}<input type="number" name="attr_${b}cost" value="0"><select name="attr_${b}category">${['오토', '액션', '저지', '대미지', '래피드'].map(x => `<option>${x}</option>`).join('')}</select>`;
const NC = `<div>${['character_name', 'order', 'position', 'mainclass', 'subclass'].map(inp).join('')}<input type="number" name="attr_move_add" value="0"><textarea name="attr_memo"></textarea>
  ${['memory1', 'memory1_con', 'mind1_target', 'mind1_cate', 'mind1_con'].map(inp).join('')}<fieldset class="repeating_memory">${inp('memory')}${inp('memory_con')}</fieldset><fieldset class="repeating_mind">${['target', 'cate', 'con'].map(x => inp('mind_' + x)).join('')}</fieldset>
  ${[['skill', 2], ['parthead', 1], ['partarm', 1], ['partbody', 1], ['partleg', 1]].map(([g, n]) => Array.from({ length: n }, (_, i) => `<div>${NCR(g + (i + 1) + '_')}</div>`).join('') + `<fieldset class="repeating_${g}">${NCR(g + '_')}</fieldset>`).join('')}</div>`;
const nc = (name, group, type, cost, o) => ({ name, group, type, cost, range: '0~1', effect: name + ' 효과', src: '지어낸 책 4쪽', ...o });
const T = (group, dice, name, effect = '', rel = '') => ({ name: name || `${group} ${dice}`, group, effect, dice, rel, src: '지어낸 책 5쪽' }), C = (group, card, name) => ({ name, group, card, rel: '', src: '지어낸 책 6쪽' });
const act = (name, group, o) => ({ name, group, kind: '혈통', goal: '4', range: '0', target: '1체', effect: name + ' 효과', flavor: '가라사대.', src: '지어낸 책 7쪽', ...o });
const S = { 책: '지어낸 책', 쪽: 7 }, eff = (이름, 신드롬, o) => ({ 이름, ...S, 구분: '이펙트', 신드롬, '최대 레벨': '3', 타이밍: '메이저 액션', 기능: '〈RC〉', 대상: '단일', 사정거리: '시야', 침식치: '2', 제한: '-', 효과: 이름 + ' 효과', ...o });
const DATA = {
  이펙트: [eff('별빛 화살', '별무리'), eff('별 등불', '별무리', { 타이밍: '메이저 액션/리액션' }), eff('물마루', '파도'), eff('숨 고르기', '일반', { 타이밍: '항상' }), eff('이끼 걸음', '이끼'), eff('도깨비 별', '별무리', { 구분: '에너미 이펙트' }), eff('등대지기의 별', '별무리', { 구분: '등대지기 전용 이펙트' })],
  아이템: [{ 이름: '나무 검', ...S, 구분: '무기', 종별: '백병', 기능: '〈백병〉', 명중: '-1', 공격력: '3', 가드치: '2', 사정거리: '지근', '구입/상비화': '4/2', 해설: '나무' }, { 이름: '낚싯대', ...S, 구분: '무기', 종별: '백병', 기능: '〈백병〉', 공격력: '1', '구입/상비화': '6/3', 해설: '대' }],
  워크스: [{ 이름: '등대지기', ...S, 능력치: '【감각】', '기능 1': '〈지각〉 2' }],
  표: [{ 이름: '각성표', 칸: ['1D10', '항목', '해설', '침식치'], 줄: [{ '1D10': '1~5', 항목: '번쩍', 해설: '빛', 침식치: '11' }, { '1D10': '6~10', 항목: '우르릉', 해설: '소리', 침식치: '13' }] }, { 이름: '충동표', 칸: ['1D10', '항목', '해설', '침식치'], 줄: [{ '1D10': '1~10', 항목: '흔들림', 해설: '떨림', 침식치: '12' }] }]
};
const FILE = {
  bloodmoon: [{ name: '달리기', group: '공통', type: '보조', lv: '1', skill: '발', cost: '0', effect: '달린다.', flavor: '빠르다.' }, { name: '울음', group: '짐승', type: '지원', skill: '목', cost: '2', effect: '운다.' }, { name: '큰 울음', group: '짐승', type: '공격', effect: '크게 운다.', enemy: 1 }],
  bloodmoon_item: [{ name: '은 종', kind: '레어아이템', effect: '울린다.', desc: '맑다.' }],
  bloodmoon_follower: [{ name: '이웃', desc: '옆집.', special: '도와준다.' }],
  shinobigami: [...'가나다라마바사아자'].map(c => ({ name: c + '의 술', group: '강 유파', type: '공격', skill: '화술', range: '1', cost: '2', effect: c, flavor: '강.' })).concat([{ name: '종이배', group: '범용 인법', type: '서포트', skill: '자유', range: '없음', cost: '없음', effect: '접는다.' }, { name: '바위 자세', group: '산 유파', type: '장비', effect: '버틴다.' }]),
  shinobigami_clan: [{ name: '강 유파', logo: 'https://logo.example/a.png' }, { name: '여울목', group: '강 유파', logo: 'https://logo.example/b.png' }],
  magicalogia: [{ name: '종이 새', type: '소환', skill: '바람', target: '7', cost: '1', charge: '2', effect: '부른다.', recite: '날아라' }, { name: '잉크 비', type: '주문', skill: '비', cost: '2', effect: '적신다.' }],
  shinobigami_background: [{ name: '마당 있는 집', kind: '장점', merit: '2', effect: '마당이 있다.', src: '지어낸 책' }, { name: '늦잠', kind: '단점', merit: '1', effect: '늦는다.', src: '다른 책' }],
  shinobigami_ogimod: [{ name: '길게', group: '강점', type: '강점', target: '【첫째】\n【둘째】', effect: '길어진다.', src: '지어낸 책' }, { name: '짧게', group: '강점', type: '강점', target: '모든 오의', effect: '짧아진다.', src: '지어낸 책' }, { name: '느리게', group: '결점', type: '결점', target: '모든 오의', effect: '느려진다.', src: '지어낸 책' }],
  shinobigami_etc: [['달맞이의 법', '의식 인법', '운도 9 · 초기 염도 8'], ['낡은 부채', '요마무기', '유지 공적점 7'], ['우물의 신', '카무나가라', '', '물구나무'], ['물통', '일반 닌자도구', '타입 유리 · 구매 됨 · 강도 1 · 재료 없음'], ['바람개비', '특수 닌자도구', '타입 나무 · 구매 안 됨 · 강도 9 · 재료 물통 1개, 종이 2장'], ['거꾸로 도는 해', '이계율', '장면 모든 장면']]
    .map(([name, kind, spec, skill = '']) => ({ name, group: kind + ' (지어낸 책 3p)', kind, spec, skill, effect: name + ' 효과.\n둘째 줄.\n\n' + name + ' 이야기.', src: '지어낸 책' })),
  magicalogia_item: [{ name: '구리 나침반', kind: '마법 아이템', own: '없음', merit: '1', count: '2개', hold: '양도', effect: '북쪽을 안다.', flavor: '녹슬었다.', src: '지어낸 책 4쪽' }], magicalogia_cook: [{ name: '구름 수프', own: '요리사', merit: '2', count: '1개', hold: '불가', mat: '구름 1개', skill: '《비》', effect: '배부르다.', flavor: '하얗다.', src: '지어낸 책 5쪽' }],
  magicalogia_relic: [{ name: '유리 우산', keeper: '창고', own: '없음', merit: '3', count: '1개', hold: '대여', desire: '비 오는 날.', effect: '막아 준다.', flavor: '깨진다.', src: '지어낸 책 6쪽' }],
  nechronica_skill: [nc('인사', '포지션 · 물뿌리개', '래피드', '0'), nc('물 주기', '클래스 · 온실', '오토', '없음'), nc('활짝', '특화 · 온실', '효과 참조', '효과 참조'), nc('도끼질', '클래스 · 나무꾼', '액션', '3')],
  nechronica_part: [nc('모자걸이', '수하 전용', '오토', '없음', { kind: '수하 전용', malice: '9' }), nc('단추 눈', '머리', '오토', '없음', { kind: '기본', malice: '' }), nc('나무 팔', '팔', '액션', '2', { kind: '무장 1', malice: '7' }), nc('태엽', '임의', '저지', '효과 참조', { kind: '개조 1', malice: '' })],
  nechronica_fetter: [{ name: '궁금함', group: '미련 표', burst: '기웃', effect: '들여다본다.', dice: '1', src: '지어낸 책 5쪽' }, { name: '졸림', group: '미련 표', burst: '꾸벅', effect: '잔다.', dice: '2', src: '지어낸 책 5쪽' }, { name: '졸림 (적)', title: '졸림', group: '적에 대한 미련 표', burst: '하품', effect: '재운다.', dice: '1', src: '지어낸 책 5쪽' }],
  nechronica_memory: [{ name: '빗소리', group: '기억의 조각', effect: '들렸다.', dice: '01', src: '지어낸 책 6쪽' }, { name: '빈 상자', group: '기억의 조각', effect: '', dice: '00', src: '지어낸 책 6쪽' }],
  nechronica_enemy: [{ name: '허수아비', kind: '밀짚', malice: '5', act: '9', effect: '', src: '지어낸 책 7쪽', maneuvers: [['머리', '갸웃', '오토', '없음'], ['머리', '끄덕', '저지', '1'], ['팔', '펄럭', '액션', '효과 참조'], ['', '서 있기', '래피드', '0'], ['', '넘어지기', '오토', '없음'], ['', '일어나기', '대미지', '4']].map(([part, name, type, cost]) => ({ part, name, type, cost, range: '자신', effect: name + '.' })) }],
  nechronica_ref: [{ name: '새싹', group: '암시 표', dice: '1', effect: '돋았다.', src: '지어낸 책 8쪽' }, { name: '낙엽', group: '암시 표', dice: '2', effect: '졌다.', src: '지어낸 책 8쪽' }, { name: '눈금 없음', group: '비교표', dice: '', effect: '-', src: '지어낸 책 8쪽' }],
  redblack_magic: [{ name: '연필 권한', group: '남색 1장', boot: '？：1', black: '2', red: '-', acc: 1, sup: 0, flavor: '사각.', effect: '쓴다.' }, { name: '지우개 권한', group: '회색 1장', boot: '적：3', black: '', red: '4', acc: 0, sup: 1, effect: '지운다.' }, { name: '연필 현현 (갑)', title: '연필 현현', group: '현현', boot: '적：9', black: '', red: '', acc: 0, sup: 0, effect: '나온다.', enemy: 1 }],
  redblack_basic: [{ name: '서랍 열기', effect: '연다.', lv2: '두 칸', lv3: '세 칸' }], redblack_lineage: [{ name: '문방구', hp: '7', restore: '4', mana_b: '3', mana_r: '0', systems: '남색 1장 / 회색 1장', basic: '서랍 열기 흑：6' }],
  dracurouge_battle: [act('걸음마', '기본의 행위', { kind: '기본의 행위' }), act('솔방울', '소나무 · 가지'), act('송진', '소나무 · 뿌리', { goal: '3~' }), act('솔잎', '소나무 · 가지'), act('도토리', '참나무 · 가지'), act('나침반', '뱃길 · 닻', { kind: '길' }), act('이끼', '바위'), act('첫 이끼', '이단의 기본의 행위', { kind: '이단의 기본의 행위' }), act('고함 (산적)', '산적', { title: '고함', kind: '적 NPC', enemy: 1, flavor: '' })],
  dracurouge_daily: [act('차 한 잔', '기본의 행위', { kind: '기본의 행위' }), act('가지치기', '소나무 · 가지')],
  dracurouge_episode: [{ name: '연못을 건넜노라', fame: '모험', content: '물이 찼다.', effect: '젖지 않는다.', crest: '', src: '지어낸 책 9쪽' }, { name: '빈 이야기', fame: '모험', content: '', effect: '없다.', crest: '돌', src: '지어낸 책 9쪽' }],
  dracurouge_heresy: [{ name: '바위', mark: '금', power: '단단함', base: '돌 피부', src: '지어낸 책 3쪽' }, { name: '물결', mark: '줄', power: '헤엄', base: '없음', src: '지어낸 책 3쪽' }],
  dracurouge_ref: [T('이름표(남성)', '11', 0, '1 가람 · 2 나루'), T('이름표(남성)', '66', 0, '1 다온 · 2 라온'), T('이명표', '11', 0, '낮 번쩍이는 · 밤 잔잔한 물'), T('이명표', '66', 0, '낮 우렁찬 · 밤 하늘하늘한'), T('가문명표', '11', 0, '1 도랑 · 2 개울'), T('가문명표', '66', 0, '1 언덕 · 2 고개'),
    T('외견표', '2', 0, '눈동자 색채 콩색 · 머리카락 색채 팥색 · 문장 색채 쑥색'), T('외견표', '12', 0, '눈동자 색채 깨색 · 머리카락 색채 밤색 · 문장 색채 감색'), T('특징표', '11', '점이 있음'), T('특징표', '12', '키가 큼'), T('특징표', '66', '목이 김'), T('원풍경표', '11', '장터', '시끄러웠다.'), T('원풍경표', '66', '나루터', '조용했다.'),
    T('원죄표', '11', '거짓말', '했다.', '외견 연령 30'), T('원죄표', '66', '장터', '훔쳤다.', '외견 연령 40'), T('서훈표', '11', '종이 왕관', '썼다.', '서훈 연령 5+1D6×3'), T('서훈표', '66', '나무 칼', '받았다.', '서훈 연령 18'), T('서훈후표', '66', '여행', '떠났다.', '기사력 2D6×10'), T('수난표', '66', '비', '맞았다.'), T('근황표', '66', '낮잠', '잔다.', '활동 햇수 3'),
    T('타락의 조짐표', '2', 0, '꼬리'), T('타락의 조짐표', '12', 0, '작은 뿔'), T('추가 이상표(바위)', '2', '이끼 냄새', '난다.'), T('추가 이상표(바위)', '12', '메아리', '울린다.'), T('추가 이상표(물결)', '2', '비늘', '돋는다.'), T('타락표', '1', 0, '넣을 칸이 없는 표'), { name: '돌멩이', group: '문장', dice: '', rel: '모험', effect: '둥글다.', src: '' }],
  // 양키 · 다크 데이즈: 여러 칸 표(남성풍 · 여성풍 / 표 1 · 표 2) · 21줄짜리 D66 · 눈 없는 묶음
  yankee_skill: [['큰 소리', '클래스 전용 · 우체부', '보조', '없음', '분노 MAX'], ['발 구르기', '스타일 · 제자리', '공격', '자유', '보통'], ['손뼉', '스타일 · 줄넘기', '상주', '없음', '없음'], ['하품', '범용', '보조', '달리기', '텐션 업']].map(([name, group, type, skill, tension]) => ({ name, group, type, skill, tension, effect: name + ' 효과', src: '지어낸 책 1쪽' })),
  yankee_weapon: [{ name: '빗자루', hard: '2', power: '1D6+1', effect: '', src: '지어낸 책 1쪽' }], yankee_class: [{ name: '우체부', own_skill: '큰 소리', effect: '편지.', src: '지어낸 책 1쪽' }, { name: '제빵사', own_skill: '없는 스킬', effect: '빵.', src: '지어낸 책 1쪽' }], yankee_style: [{ name: '제자리', attack: '3', grit: '0', effect: '선다.', src: '지어낸 책 1쪽' }],
  yankee_god: [{ name: '낮달', effect: '가호 2점: 둘\n가호 4점: 넷\n가호 5점: 다섯', src: '지어낸 책 1쪽' }], yankee_facility: [{ name: '우물가', group: '이용 효과', effect: '마신다.', weapons: '빗자루 · 두레박', src: '지어낸 책 1쪽' }, { name: '빈터', group: '나와바리 효과', effect: '', weapons: '', src: '지어낸 책 1쪽' }],
  yankee_npc: [{ name: '참새', effect: '난다.', flavor: '작다.', src: '지어낸 책 1쪽' }],
  yankee_ref: [T('성 표', '11', 0, '한자 성 표 1 가산(加山) · 가타카나 성 표 가드'), T('성 표', '66', 0, '한자 성 표 1 나산(名山) · 가타카나 성 표 나드'), T('70년대 이름표', '12', 0, '남성풍 철이 · 여성풍 순이'), T('70년대 이름표', '66', 0, '남성풍 돌이 · 여성풍 분이'), T('이명표', '11', 0, '이명표 1 달리는(走) · 이명표 2 멈춘'), T('이명표', '66', 0, '이명표 1 구르는 · 이명표 2 앉은'), T('극악 이명표', '1', '못된'), T('무용담표', '11', '산을 넘었다.', '텐션 하나'), T('무용담표', '66', '강을 건넜다.', '맷집 하나'),
    T('패션 특징표 · 우체부', '1', '모자'), T('싸우는 이유표', '11', '심심해서'), T('유급 횟수표', '1', '0회'), T('유급 횟수표', '6', '3회'), T('변조표', '2', '저주', '무겁다.'), T('변조표', '5', '출혈', '아프다.'), T('소중한 꿈표', '11', '낮잠'), T('가이양키 이름표 1', '1', 0, '남성풍 바람 · 여성풍 구름'), T('가이양키 이름표 1', '2', 0, '남성풍 돌 · 여성풍 꽃'), T('가이양키 이름표 2', '1', '수레'), T('마을 이름표', '1', '모래 마을'), T('인구표', '1', '3명'), T('마을의 유행표', '1', '줄넘기'), T('주요 산업표', '1', '소금'), T('이명 결정표', '1', 0, '이명표 1'),
    { name: '재빠름', group: '병사 능력', dice: '', effect: 'HP 5 · 공격력 2 · 맷집 -1', src: '지어낸 책 5쪽' }],
  darkdays_ability: [{ name: '세차', effect: '닦는다.', src: '지어낸 책 2쪽' }], darkdays_item: [{ name: '보온병', price: '2', effect: '따뜻하다.', src: '지어낸 책 2쪽' }], darkdays_custom: [{ name: '방석', budget: '1', effect: '푹신하다.', src: '지어낸 책 2쪽' }, { name: '커튼', budget: '4', effect: '가린다.', src: '지어낸 책 2쪽' }],
  darkdays_car: [{ name: '손수레 (예산 2)', kind: '손수레', budget: '2', year: '새것', power: '3', handle: '0', comfort: '-2', seats: '1', trunk: '9', effect: '민다.', src: '지어낸 책 2쪽' }], darkdays_enemy: [{ name: '허수아비', life: '2', skills: '《바람》', items: '밀짚', bonus: '모자', src: '지어낸 책 2쪽' }, { name: '까마귀', life: '1', skills: '《하늘》', items: '', bonus: '', src: '지어낸 책 2쪽' }],
  darkdays_trouble: [['비가 샌다', '이동 트러블', '1'], ['길을 잃다', '이동 트러블', '2'], ['늦잠', '임무 트러블', '1']].map(([name, group, dice]) => ({ name, group, dice, appear: name + ' 출현', omen: '《' + name + '》', effect: name + ' 개요', src: '지어낸 책 2쪽' })),
  darkdays_ref: [T('미남 성씨표', '11', '하늘(天, 空)'), T('보통 성씨표', '11', '땅(地)'), T('미남 이름표', '11', 0, '남성풍 별이(BYEOL, 星) · 여성풍 달이(月)'), T('미남 이름표', '66', 0, '남성풍 해솔 · 여성풍 노을'), T('보통 이름표', '11', 0, '남성풍 콩이 · 여성풍 팥이'), T('보통 이름표', '66', 0, '남성풍 밤이 · 여성풍 잣이'), T('관계 속성표', '4', '흥미'), T('관계 속성표', '6', '동경'), T('주인 용모표', '1', '안개', '흐리다.'), T('주인 말투표', '1', '느릿', '천천히.'), T('주인 미학표', '1', '산책', '걷는다.\n트러블 저 길로 가자'), T('주인 악벽표', '1', '낮잠', '잔다.\n트러블 이불'), T('주인 성별표', '1', '불명'), T('주인 연령표', '1', '세 살'),
    T('주인 이명표 A', '11', '느린'), T('주인 이명표 B', '11', '산책가'), T('일본 주인 이름표', '11', 0, '남성풍 감 · 여성풍 배'), T('일본 주인 이름표', '66', 0, '남성풍 귤 · 여성풍 쑥'), T('일본 이외 주인 이름표', '11', 0, '남성풍 톰 · 여성풍 앤'), T('일본 이외 주인 이름표', '66', 0, '남성풍 잭 · 여성풍 질'), ...[...'ABCDE'].map((k, i) => T('차 이름표 ' + k, '11', '가나다라마'[i])), T('실패표', '1', 0, '넘어졌다.')],
  redblack_ref: [C('이름표', '흑-A', '가위／바위'), C('이름표', 'JOKER', '보／자'), C('칭호 샘플표', '흑-A', '동／서／남／북'), C('성별／나이 샘플표', '흑-짝수', '둘／열둘'), C('출신 샘플표', '적-7', '연필깎이'), C('위장 샘플표', '흑-A', '지우개'), C('원리표：심', 'A', '심지'), C('원리표：심', 'JOKER', '부러짐'), C('원리표：칼', 'A', '칼날'), C('묘사 샘플표', '흑-A', '넣을 칸이 없는 표')]
};
// 시트를 Roll20 창처럼: 반복 줄 틀(fieldset) 뒤에 줄 칸 · +Add 를 만들고, 누르면 조금 뒤에 줄이 하나 붙는다 (줄마다 라디오 묶음이 따로 — form)
const mock = ([ids, sheets]) => {
  document.body.innerHTML = '<div id="rightsidebar" style="position:fixed;right:0;top:0;width:300px;height:100%;background:#fff"><div id="textchat"><div class="content"></div></div><div id="textchat-input"><div><select id="speakingas"><option value="player|p1">나</option></select></div><textarea></textarea><button id="chatSendBtn">Send</button></div></div><div id="sidebarcontrol" style="position:fixed;right:300px;top:6px;width:28px;height:28px"></div>';
  const coll = a => ({ models: a, get: i => a.find(x => x.id === i) || null, on() {}, off() {}, forEach: f => a.forEach(f), filter: f => a.filter(f), map: f => a.map(f), length: a.length });
  window.Campaign = { get: () => '[]', save() {}, on() {}, handouts: coll([]), characters: coll(ids.map(id => ({ id, get: k => (k === 'name' ? id + ' 씨' : undefined) }))), rollabletables: coll([]), decks: coll([]), pages: coll([]) };
  window.Jukebox = { playlist: coll([]) }; window.currentPlayer = { id: 'p1', macros: coll([]) }; window.is_gm = true;
  window.sheetOpen = id => {
    document.querySelectorAll('.ui-dialog').forEach(d => d.remove());
    document.body.insertAdjacentHTML('beforeend', `<div class="ui-dialog" style="position:fixed;left:10px;top:10px;width:300px;height:700px"><div class="ui-dialog-titlebar"><span class="ui-dialog-title">${id}</span></div><div class="ui-dialog-content characterdialog" data-characterid="${id}"><iframe style="width:290px;height:600px"></iframe></div></div>`);
    const d = document.querySelector('.characterdialog iframe').contentDocument; d.open(); d.write(`<!doctype html><body><div class="charsheet">${sheets[id]}</div>`); d.close();
    d.querySelectorAll('fieldset[class*="repeating_"]').forEach(f => { const g = f.className.match(/repeating_\w+/)[0], box = d.createElement('div'), ctl = d.createElement('div'); f.style.display = 'none'; box.className = 'repcontainer'; box.dataset.groupname = g; ctl.className = 'repcontrol'; ctl.dataset.groupname = g; ctl.innerHTML = '<button class="btn repcontrol_add">+Add</button>'; f.after(box, ctl);
      ctl.firstChild.onclick = () => window.noAdd || setTimeout(() => { const r = d.createElement('div'); r.className = 'repitem'; r.innerHTML = `<form style="display:contents">${f.innerHTML}</form>`; box.append(r); }, 20); });
  };
};
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1366, height: 768 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(6000);
  await p.route(/logo\.example/, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
  await p.goto('http://127.0.0.1:8766/blank.html'); await p.evaluate(f => { localStorage.clear(); localStorage.setItem('r20_ruledata_file', JSON.stringify({ files: { 'a.json': f } })); }, FILE);
  const sheets = { bloodmoon: sheet('bloodmoon'), shinobigami: sheet('shinobigami'), magicalogia: MG, redblack: sheet('redblack'), dracrouge: sheet('dracrouge'), futari: sheet('futarisousa'), amadeus: sheet('amadeus'), doublecross: DX, nechro: NC, yankee: sheet('yankee'), darkdays: sheet('darkdaysdrive', 'darkdays'), etc: '<input type="text" name="attr_name">' };
  await p.evaluate(mock, [Object.keys(sheets), sheets]); await p.addScriptTag({ content: us }); await p.waitForTimeout(300);
  const ok = (label, got, want) => console.log((JSON.stringify(got) === JSON.stringify(want) ? '✓ ' : '✗ ') + label, JSON.stringify(got));
  const W = '#r20-dp ', txt = s => p.$$eval(W + s, es => es.map(e => e.textContent.trim())), names = () => txt('tbody td b'), frame = async () => (await p.$('.characterdialog iframe')).contentFrame();
  const open = async id => { await p.evaluate(id => window.sheetOpen(id), id); await p.waitForSelector('.r20dp-btn', { timeout: 1500 }).catch(() => {}); if (await p.$('.r20dp-btn')) { await p.click('.r20dp-btn'); await p.waitForTimeout(60); return true; } return false; };
  const tab = async t => { await p.click(`${W}[data-tab="${t}"]`); await p.waitForTimeout(30); }, chk = n => p.click(`${W}tbody:has(b:text-is("${n}")) input`);
  const put = async () => { await p.click(W + '[data-a="put"]'); await p.waitForFunction(() => /넣었어요|못했어요|없어요/.test(document.querySelector('#aio-toasts')?.lastElementChild?.textContent || ''), null, { timeout: 5000 }); const t = await p.$eval('#aio-toasts', e => e.lastElementChild.textContent.replace(/[✓✕⚠]/g, '').trim()); await p.evaluate(() => document.querySelectorAll('#aio-toasts > *').forEach(e => e.remove())); return t; };
  // 시트 줄 하나의 값 (고르기 단추는 고른 글자)
  const rows = async (g, ns) => (await frame()).$$eval(g, (rs, ns) => rs.map(r => ns.map(n => { const es = [...r.querySelectorAll(`[name="attr_${n}"]`)].filter(e => /INPUT|TEXTAREA|SELECT/.test(e.tagName) && e.type !== 'hidden'), c = es.find(e => e.type === 'radio' && e.checked); return es[0]?.type === 'radio' ? c?.closest('label')?.textContent || '' : es[0]?.tagName === 'SELECT' ? es[0].selectedOptions[0]?.textContent : es[0]?.value; }).join('/')), ns);
  const R = g => `.repcontainer[data-groupname="repeating_${g}"] > .repitem`;

  // ── 블러드문: 탭 셋 · 에너미 전용은 켜야 보임 · 개요는 desc 로 와도 · 팔로워
  ok('블러드문 📖', await open('bloodmoon'), true);
  { const box = async () => p.$eval('#r20-dp', e => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.width].map(Math.round); });
    const b0 = await box(); const d = await p.$eval('.ui-dialog', e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; }); ok('시트 · 채팅과 겹치지 않게', [b0[1] <= d[0] || b0[0] >= d[1], b0[0] >= 0 && b0[1] <= 1066], [true, true]);
    await p.evaluate(() => { document.querySelector('#r20-dp').style.width = '600px'; document.querySelector('#r20-dp .x').click(); }); await p.click('.r20dp-btn'); ok('바꾼 폭은 기억', (await box())[2], 600);
    // 위 끝 · 높이는 시트를 따라감 — 열 때도, 연 채로 시트가 세로 최대가 돼도
    const tall = () => p.evaluate(() => ['.ui-dialog', '#r20-dp'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.top, r.height].map(Math.round).join('/'); }));
    const t0 = await tall(); ok('시트와 같은 위 끝 · 높이', t0[0] === t0[1] || t0.join(' '), true); await p.evaluate(() => { document.querySelector('.r20tb-set').click(); document.querySelector('#r20tb-menu [data-a="max"]').click(); }); await p.waitForTimeout(150); ok('시트 세로 최대 → 이 창도', await tall(), ['0/768', '0/768']); await p.evaluate(() => { document.querySelector('.r20tb-set').click(); document.querySelector('#r20tb-menu [data-a="max"]').click(); }); await p.waitForTimeout(100);
    // 네 변 · 모서리 어디서나 크기 조절 · 맞은편은 제자리 · 최소 크기에서 멈춤 · 높이를 직접 바꾸면 시트를 안 따라감
    const bx = () => p.$eval('#r20-dp', e => { const r = e.getBoundingClientRect(); return ['left', 'top', 'right', 'bottom'].map(k => Math.round(r[k])); }), drag = async (x, y, dx, dy) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2); await p.mouse.move(x + dx, y + dy); await p.mouse.up(); };
    const D = async (fx, fy, dx, dy) => { const [l, t, R, B] = await bx(), q = fx !== 'm' && fy !== 'm' ? 6 : 2; await drag(fx === 'l' ? l + q : fx === 'r' ? R - q : (l + R) / 2, fy === 't' ? t + q : fy === 'b' ? B - q : (t + B) / 2, dx, dy); const n = await bx(); return [n[0] - l, n[1] - t, n[2] - R, n[3] - B]; };
    ok('왼쪽 · 오른쪽 · 아래 · 위 변', [await D('l', 'm', 40, 0), await D('r', 'm', -30, 0), await D('m', 'b', 0, -100), await D('m', 't', 0, 50)], [[42, 0, 0, 0], [0, 0, -32, 0], [0, 0, 0, -102], [0, 52, 0, 0]]);
    ok('왼쪽 위 · 오른쪽 위 · 왼쪽 아래 모서리', [await D('l', 't', -20, -20), await D('r', 't', 10, 10), await D('l', 'b', 10, 10)], [[-14, -14, 0, 0], [0, 16, 4, 0], [16, 0, 0, 4]]);
    { const [l, , R] = await bx(); await drag(l + 2, 300, 2000, 0); const n = await bx(); ok('최소 폭에서 멈춤 · 오른쪽 끝은 그대로', [n[2] - n[0], n[2] - R], [200, 0]); }
    { const h = (await tall())[1]; await p.evaluate(() => { document.querySelector('.ui-dialog').style.height = '640px'; }); await p.waitForTimeout(80); ok('직접 바꾼 높이는 그대로', (await tall())[1] === h, true); }
    await p.evaluate(() => document.querySelector('#r20-dp .x').click()); await p.click('.r20dp-btn'); await p.waitForTimeout(60); { const t = await tall(); ok('다시 열면 시트 높이로', t[0] === t[1] || t.join(' '), true); } ok('폭은 기억 · ✕ 는 그대로 눌림', [(await box())[2], await p.evaluate(() => { const r = document.querySelector('#r20-dp .x').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('.x'); })], [200, true]); await p.evaluate(() => { document.querySelector('#r20-dp').style.width = '600px'; document.querySelector('#r20-dp .x').click(); }); await p.click('.r20dp-btn'); await p.waitForTimeout(60); }
  ok('탭', await txt('[role=tab]'), ['어빌리티 3', '아이템 1', '팔로워 1']);
  ok('에너미 전용은 숨김', await names(), ['달리기', '울음']); await p.click(W + '[data-a="foe"]'); ok('칩을 켜면 보임', await names(), ['달리기', '울음', '큰 울음']);
  await p.selectOption(W + '[data-by="group"]', '짐승'); ok('고르기로 거르기', [await names(), await txt('.tb .qn')], [['울음', '큰 울음'], ['2개']]);
  await p.selectOption(W + '[data-by="group"]', ''); await p.fill(W + '.q', '달린'); ok('효과 글에서도 찾기', await names(), ['달리기']); await p.fill(W + '.q', '');
  ok('개요는 칩으로', [await txt('tbody:first-of-type .w'), (await p.click(W + '[data-a="lore"]'), await txt('tbody:first-of-type .w'))], [['빠르다.'], []]); await p.click(W + '[data-a="lore"]');
  ok('머리칸이 거르기 줄에 붙음 · 첫 칸은 좁게', await p.evaluate(() => { const q = s => document.querySelector('#r20-dp ' + s).getBoundingClientRect(); document.querySelector('#r20-dp .lg').scrollTop = 30; return [Math.round(q('th').top - q('.cfg').bottom), q('th').width < 60]; }), [0, true]);
  await chk('달리기'); await chk('울음'); await tab('아이템'); await chk('은 종'); await tab('팔로워'); await chk('이웃');
  ok('탭을 옮겨도 담은 것이 남음', [await txt('.bag .aio-chip'), await txt('.nt')], [['달리기 ✕', '울음 ✕', '은 종 ✕', '이웃 ✕'], ['어빌리티 2 · 아이템 1 · 팔로워 1']]);
  await p.click(W + '.bag .aio-chip >> nth=1'); ok('칩을 누르면 빠짐', await txt('.bag .aio-chip'), ['달리기 ✕', '은 종 ✕', '이웃 ✕']);
  ok('넣기 전에는 시트 그대로', (await rows(R('abilities'), ['name'])).length, 0);
  ok('넣기', await put(), '3개를 시트에 넣었어요');
  ok('어빌리티 줄', await rows(R('abilities'), ['name', 'group', 'type', 'lv', 'cost', 'skill', 'effect', 'flavor']), ['달리기/공통/보조/1/0/발/달린다./빠르다.']);
  ok('아이템 · 팔로워 줄', [await rows(R('items'), ['name', 'kind', 'effect', 'flavor']), await rows(R('followers'), ['kind', 'special'])], [['은 종/레어아이템/울린다./맑다.'], ['이웃/도와준다.']]);
  await tab('어빌리티'); ok('시트에 있는 것은 표시 · 못 담음', [await txt('tbody:has(b:text-is("달리기")) .aio-tag'), await p.$eval(W + 'tbody input', e => e.disabled)], [['시트에 있음'], true]);

  // ── 시노비가미: 내 유파만(하위 유파면 상위 유파까지 + 범용) · 고정 줄 8개를 먼저 쓰고 모자라면 +Add · 유파 + 로고
  await p.evaluate(() => { window.sheetOpen('shinobigami'); document.querySelector('.characterdialog iframe').contentDocument.querySelector('[name="attr_clan"]').value = '여울목'; });
  await p.waitForSelector('.r20dp-btn'); await p.click('.r20dp-btn'); await p.waitForTimeout(60);
  ok('내 유파만', [await txt('[data-a="mine"]'), (await names()).length, (await names()).includes('바위 자세')], [['내 유파만'], 10, false]);
  await p.click(W + '[data-a="mine"]'); ok('끄면 모두 (의식 인법 · 요마무기 · 카무나가라까지)', [(await names()).length, (await names()).slice(-3)], [14, ['달맞이의 법', '낡은 부채', '우물의 신']]);
  for (const c of '가나다라마바사아자') await chk(c + '의 술'); await tab('유파'); await chk('여울목'); await chk('강 유파');
  ok('한 칸짜리는 바꿔 담음', (await txt('.bag .aio-chip')).slice(-1).concat(await txt('.nt')), ['강 유파 ✕', '인법 9 · 유파 1']);
  ok('넣기 (10)', await put(), '10개를 시트에 넣었어요');
  ok('고정 줄 8 + 더한 줄 1', [await rows('.sg', ['Ninpo_01_Name', 'Ninpo_01_Types', 'Ninpo_01_Range', 'Ninpo_01_Cost', 'Ninpo_01_Assigned_Skill', 'Ninpo_01_Effect', 'Ninpo_01_Flavor']), await rows('.sg', ['Ninpo_08_Name']), await rows(R('acitems'), ['Ninpo_Name', 'Ninpo_Types'])], [['가의 술/공/1/2/화술/가/강.'], ['아의 술'], ['자의 술/공']]);
  ok('유파 · 문장', await rows('.sg', ['clan', 'crest_url']), ['강 유파/https://logo.example/a.png']);

  // ── 시노비가미 새 목록: 배경 다섯 줄 · 오의마다 강점/결점이 한 줄에 · 특수 닌자도구 · 의식 인법은 인법 줄에(사양은 효과 첫 줄 · 끝 문단은 개요) · 칸에 쳐도
  { await p.click(W + '.x'); await open('shinobigami'); ok('시노비가미 탭', await txt('[role=tab]'), ['인법 14', '배경 2', '오의1 개조 3', '오의2 개조 3', '닌자도구 1', '유파 2']);
    await tab('인법'); await chk('달맞이의 법'); await chk('우물의 신'); await tab('배경'); ok('배경 책으로 거르기', [(await p.selectOption(W + '[data-by="book"]', '다른 책'), await names()), (await p.selectOption(W + '[data-by="book"]', ''), await names())], [['늦잠'], ['마당 있는 집', '늦잠']]); await chk('마당 있는 집'); await chk('늦잠');
    await tab('오의1 개조'); await chk('길게'); await chk('느리게'); await tab('오의2 개조'); ok('다른 오의에는 따로 담음', [await p.$$eval(W + 'tbody input', es => es.map(e => e.checked)), await p.$$eval(W + '[data-by="target"] option', es => es.map(e => e.textContent))], [[false, false, false], ['추가 가능 오의 전체', '【첫째】', '【둘째】', '모든 오의']]); await chk('길게');
    await tab('닌자도구'); ok('닌자도구 사양 칸', await txt('tbody:first-of-type .r1 td'), ['', '바람개비', '나무', '안 됨', '9', '물통 1개, 종이 2장']); await chk('바람개비');
    ok('새 목록 넣기', await put(), '8개를 시트에 넣었어요');
    ok('배경 줄 (장단 칸이 없으면 효과 첫 줄에)', await rows('.sg', ['background_name_01', 'background_01', 'background_name_02', 'background_02', 'background_name_03']), ['마당 있는 집/장점 · 공적점 2\n마당이 있다./늦잠/단점 · 공적점 1\n늦는다./']);
    ok('강점 · 결점은 한 줄에', [await rows(R('ougia'), ['sname', 'seff', 'wname', 'weff']), await rows(R('ougib'), ['sname', 'wname'])], [['길게/길어진다./느리게/느려진다.'], ['길게/']]);
    ok('닌자도구 줄', await rows(R('gear'), ['name', 'effect']), ['바람개비/타입 나무 · 구매 안 됨 · 강도 9 · 재료 물통 1개, 종이 2장\n바람개비 효과.\n둘째 줄.\n\n바람개비 이야기.']);
    ok('의식 인법 · 카무나가라 줄', await rows('.sg', ['Ninpo_01_Name', 'Ninpo_01_Effect', 'Ninpo_01_Flavor', 'Ninpo_02_Name', 'Ninpo_02_Assigned_Skill', 'Ninpo_02_Effect']), ['달맞이의 법/운도 9 · 초기 염도 8\n달맞이의 법 효과.\n둘째 줄./달맞이의 법 이야기./우물의 신/물구나무/우물의 신 효과.\n둘째 줄.']);
    const f = await frame(), type = async (sel, t) => { const e = await f.$(sel); await e.focus(); await p.waitForTimeout(60); await e.evaluate((x, t) => { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); }, t); await p.waitForTimeout(40); const l = await p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(x => x.textContent)); if (l.length) await e.press('Enter'); await p.waitForTimeout(40); return l; }, n = x => `input[name="attr_${x}"]`;
    ok('칸에 쳐도: 배경 · 강점 · 결점 · 닌자도구 · 인법', [await type(n('background_name_03'), '늦'), await type(R('ougib') + ' ' + n('sname'), '짧'), await type(R('ougib') + ' ' + n('wname'), '짧'), await type(R('ougib') + ' ' + n('wname'), '느'), await type(R('gear') + ' ' + n('name'), '바람'), await type(n('Ninpo_02_Name'), '낡은')],
      [['늦잠단점 · 공적점 1 · 다른 책'], ['짧게강점 · 지어낸 책'], [], ['느리게결점 · 지어낸 책'], ['바람개비특수 닌자도구 (지어낸 책 3p) · 특수 닌자도구 · 타입 나무 · 구매 안 됨 · 강도 9 · 재료 물통 1개, 종이 2장 · 지어낸 책'], ['낡은 부채요마무기 · 유지 공적점 7 · 지어낸 책']]);
    ok('쳐서 넣은 값 · 전에 있던 특기는 비움', [await rows('.sg', ['background_03', 'Ninpo_02_Name', 'Ninpo_02_Assigned_Skill', 'Ninpo_02_Flavor']), await rows(R('ougib'), ['sname', 'seff', 'wname', 'weff'])], [['단점 · 공적점 1\n늦는다./낡은 부채//낡은 부채 이야기.'], ['짧게/짧아진다./느리게/느려진다.']]);
    ok('인물 줄에는 안 뜸', await type(n('relation_name_01'), '구리'), []); }

  // ── 마기카로기아 앵커: 아이템 · 마법 요리 · 유물 → 이름 + 효과 (유물은 욕구도 · 해설 · 운명 · 속성은 안 건드림)
  { await open('magicalogia'); ok('마기카로기아 탭', await txt('[role=tab]'), ['장서 2', '앵커 3']); await tab('앵커'); await p.selectOption(W + '[data-by="kind"]', '유물'); ok('종류로 거르기', await names(), ['유리 우산']); await p.selectOption(W + '[data-by="kind"]', '');
    const f = await frame(); await f.$eval('[name="attr_relation_fate_01"]', e => { e.value = '3'; }); await chk('구름 수프'); await chk('유리 우산'); ok('앵커 넣기', await put(), '2개를 시트에 넣었어요');
    ok('앵커 줄', await rows('.charsheet', ['relation_name_01', 'relation_fate_01', 'relation_link_01', 'relation_01', 'relation_name_02', 'relation_02']), ['구름 수프/3//배부르다./유리 우산/막아 준다.\n욕구 : 비 오는 날.']); await chk('구리 나침반'); ok('앵커 칸이 다 차면', await put(), '「구리 나침반」을 넣을 빈 칸이 없어요 — 1개는 담은 채로 뒀어요'); await p.click(W + '[data-a="none"]'); }

  // ── 마기카로기아(공식 시트): 고정 줄 다음에 +Add
  await p.click(W + '.x'); await open('magicalogia'); await tab('장서'); await chk('종이 새'); await chk('잉크 비'); ok('마기카로기아 넣기', await put(), '2개를 시트에 넣었어요');
  ok('장서 줄', [await rows('.charsheet', ['Magic_01_Name', 'Magic_01_Types', 'Magic_01_Assigned_Skill', 'Magic_01_Cost', 'Magic_01_skillTarget', 'Magic_01_Charge', 'Magic_01_Effect', 'Magic_01_Recite']), await rows(R('acitems'), ['Magic_Name', 'Magic_Types'])], [['종이 새/소환/바람/1/7/2/부른다./날아라'], ['잉크 비/주문']]);

  // ── 네크로니카(공식 시트): 스킬 · 부위마다 파츠 · 굴려서 고르는 미련 · 기억 · 이름 칸에서 적 불러오기
  { await p.click(W + '.x'); ok('네크로니카 📖', await open('nechro'), true); ok('네크로니카 탭 (여러 부위에 드는 파츠는 한 번만 셈)', await txt('[role=tab]'), ['스킬 4', '파츠 4', '미련 3', '기억 4']);
    await (await frame()).evaluate(() => { document.querySelector('[name="attr_position"]').value = '물뿌리개'; document.querySelector('[name="attr_subclass"]').value = '온실'; }); await p.click(W + '.x'); await p.click('.r20dp-btn'); await p.waitForTimeout(60);
    ok('내 포지션 · 클래스만', await names(), ['인사', '물 주기', '활짝']); for (const n of ['인사', '물 주기', '활짝']) await chk(n);
    await tab('파츠'); ok('부위 하나씩 (전체 없음) · 그 부위 → 임의 · 수하 전용은 칩으로', [await txt('.cfg [role=radio]'), await names(), (await p.click(W + '[data-sys="nechronica_partarm"]'), await names()), (await p.click(W + '[data-a="foe"]'), await names())], [['머리', '팔', '몸통', '다리'], ['단추 눈', '태엽'], ['나무 팔', '태엽'], ['나무 팔', '태엽', '모자걸이']]);
    await chk('나무 팔'); await chk('태엽'); await p.click(W + '[data-sys="nechronica_partleg"]'); ok('같은 임의 파츠도 부위마다 따로', await p.$$eval(W + 'tbody input', es => es.map(e => e.checked)), [false, false]); await chk('태엽');
    const rnd = v => p.evaluate(v => { Math.random = () => v; }, v), draw = async t => { await p.click(`${W}.toc button:has-text("${t}")`); await p.click(W + '[data-a="roll"]'); return [(await txt('[data-a="roll"]'))[0], (await txt('.rl'))[0]]; };
    await tab('미련'); await rnd(0.999); const a = [await draw('미련 표')]; await rnd(0); a.push(await draw('적에 대한')); await tab('기억'); a.push(await draw('암시')); await rnd(0.999); a.push(await draw('기억의 조각')); await rnd(0); a.push(await draw('기억의 조각'));
    ok('1부터인 표는 그 면 수로 · 00 은 100', a, [['🎲 1D2 굴리기', '→ 2 「졸림」'], ['🎲 1D1 굴리기', '→ 1 「졸림 (적)」'], ['🎲 1D2 굴리기', '→ 1 「새싹」'], ['🎲 1D100 굴리기', '→ 100 「빈 상자」'], ['🎲 1D100 굴리기', '→ 1 「빗소리」']]);
    ok('네크로니카 넣기', await put(), '11개를 시트에 넣었어요'); const NCV = ['name', 'category', 'cost', 'dis', 'effect', 'etc'], fx = b => rows('.charsheet', NCV.map(x => b + x));
    ok('스킬 줄 (없음은 비움 · 효과 참조는 비고 끝에)', [await fx('skill1_'), await fx('skill2_'), await rows(R('skill'), NCV.map(x => 'skill_' + x))], [['인사/래피드/0/0~1/인사 효과/물뿌리개'], ['물 주기/오토//0~1/물 주기 효과/온실'], ['활짝/오토//0~1/활짝 효과/온실 특화 · 타이밍 효과 참조 · 코스트 효과 참조']]);
    ok('파츠 줄', [await fx('partarm1_'), await rows(R('partarm'), NCV.map(x => 'partarm_' + x)), await rows('.charsheet', ['partleg1_name', 'parthead1_name'])], [['나무 팔/액션/2/0~1/나무 팔 효과/무장 1'], ['태엽/저지//0~1/태엽 효과/개조 1 · 코스트 효과 참조'], ['태엽/']]);
    ok('미련 · 기억 · 암시', [await rows('.charsheet', ['mind1_target', 'mind1_cate', 'mind1_con', 'memory1', 'memory1_con', 'order']), await rows(R('mind'), ['mind_cate', 'mind_con']), await rows(R('memory'), ['memory', 'memory_con'])], [['/졸림/꾸벅: 잔다./빈 상자//새싹'], ['졸림/하품: 재운다.'], ['빗소리/들렸다.']]);
    const f = await frame(), type = async (sel, t) => { const e = await f.$(sel); await e.focus(); await p.waitForTimeout(60); await e.evaluate((x, t) => { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); }, t); await p.waitForTimeout(40); const l = await p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(x => x.textContent)); if (l.length) await e.press('Enter'); await p.waitForTimeout(40); return l; }, n = x => `input[name="attr_${x}"]`;
    ok('칸에 쳐도: 파츠는 누른 부위의 것만', [await type(n('parthead1_name'), '단추'), await type(n('partbody1_name'), '단추'), await type(n('partbody1_name'), '모자'), await type(n('mind1_cate'), '궁금'), await type(n('order'), '낙')], [['단추 눈머리 · 오토 · 기본 · 지어낸 책 4쪽'], [], ['모자걸이수하 전용 · 오토 · 지어낸 책 4쪽'], ['궁금함미련 표 · 1 · 지어낸 책 5쪽'], ['낙엽암시 표 · 2 · 졌다. · 지어낸 책 8쪽']]);
    ok('쳐서 넣은 값', await rows('.charsheet', ['parthead1_etc', 'partbody1_etc', 'mind1_con', 'order']), ['기본/수하 전용/기웃: 들여다본다./낙엽']);
    await p.click(W + '.x'); await p.evaluate(() => window.sheetOpen('nechro')); await p.waitForSelector('.r20dp-btn'); { const g = await frame(), e = await g.$(n('character_name')); await e.focus(); await p.waitForTimeout(60); await e.evaluate(x => { x.value = '허수'; x.dispatchEvent(new Event('input', { bubbles: true })); }); await p.waitForTimeout(60);
      ok('이름 칸에서 적', await p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(x => x.textContent)), ['허수아비에너미 전용 · 밀짚 · 악의 5 · 지어낸 책 7쪽']); await e.press('Enter'); await p.click('#aio-ask .pri'); await p.waitForFunction(() => /불러왔어요|못해/.test(document.querySelector('#aio-toasts')?.lastElementChild?.textContent || ''), null, { timeout: 5000 });
      ok('적: 행동값 · 메모 · 부위마다 · 모자라면 줄을 더함', [await rows('.charsheet', ['character_name', 'move_add', 'memo', 'parthead1_name', 'partarm1_name', 'partarm1_cost', 'partarm1_etc', 'skill1_name', 'skill2_name']), await rows(R('parthead'), ['parthead_name', 'parthead_category', 'parthead_cost']), await rows(R('skill'), ['skill_name', 'skill_category', 'skill_cost'])],
        [['허수아비/3/[허수아비] 지어낸 책 7쪽 · 밀짚 · 악의 5/갸웃/펄럭//코스트 효과 참조/서 있기/넘어지기'], ['끄덕/저지/1'], ['일어나기/대미지/4']]); } }

  // ── 적과 흑: 고정 줄 · 내 마법 체계만 · 【】 를 붙여 적은 것도 '시트에 있음' · 계보는 한 칸
  ok('적과 흑 📖', await open('redblack'), true); ok('탭 (데이터가 있는 것만)', await txt('[role=tab]'), ['권한 마법 3', '선언 1', '계보 1', '표 14']);
  await tab('계보'); await chk('문방구'); await tab('선언'); ok('LV 줄도 보임', (await txt('.lg .t'))[0], '연다.\nLV2 : 두 칸\nLV3 : 세 칸'); ok('계보 넣기', await put(), '1개를 시트에 넣었어요');
  ok('계보 → HP · 체계 · 기본 선언', await rows('.rb', ['lineage', 'hp_init', 'ms1', 'ms2', 'bc1_name', 'bc1_boot']), ['문방구/7/남색 1장/회색 1장/서랍 열기/흑：6']);
  await (await frame()).$eval('[name="attr_ms2"]', e => { e.value = ''; }); await tab('권한 마법'); ok('내 마법 체계만', await names(), ['연필 권한']); await p.click(W + '[data-a="mine"]'); await p.click(W + '[data-a="foe"]'); await chk('연필 권한'); await chk('연필 현현 (갑)');
  ok('권한 마법 넣기', await put(), '2개를 시트에 넣었어요'); ok('권한 마법 줄', await rows('.rb', ['au1_name', 'au1_black', 'au1_red', 'au2_name', 'au2_boot']), ['【연필 권한】/2/-/【연필 현현】/적：9']);
  ok('시트에 있음', await txt('.aio-tag.ok'), ['시트에 있음', '시트에 있음']);
  { const rnd = v => p.evaluate(v => { Math.random = () => v; }, v), draw = async t => { await p.click(`${W}.toc button:has-text("${t}")`); await p.click(W + '[data-a="roll"]'); return (await txt('.rl'))[0]; };
    await tab('표'); ok('적과 흑 표 → 칸이 있는 것만 목차에', await txt('.toc button'), ['이름', '칭호 샘플표', '성별／나이 샘플표', '출신 샘플표', '위장 샘플표', '원리표：심', '원리표：칼']); ok('／ 로 여럿이면 따로', await names(), ['가위', '바위', '보', '자']);
    await rnd(0); const a = [await txt('[data-a="roll"]'), await draw('칭호'), await draw('이름'), await draw('원리표：심')]; await rnd(0.999); a.push(await draw('원리표：심')); await rnd(1.5 / 54); a.push(await draw('성별')); await rnd(0); a.push(await draw('원리표：칼'));
    ok('카드 뽑기 (무늬-끗 · 끗 · 조커 · 짝수)', a, [['🃏 카드 뽑기'], '→ 흑-A 「동」', '→ 흑-A 「가위」', '→ 흑-A 「심지」', '→ JOKER 「부러짐」', '→ 흑-2 「둘／열둘」', '→ 흑-A 「칼날」']);
    ok('원리는 한 칸이라 하나만', await txt('.bag .aio-chip'), ['동 ✕', '가위 ✕', '둘／열둘 ✕', '칼날 ✕']); await put(); ok('이름 · 칭호는 한 칸에 이어서', await rows('.rb', ['character_name', 'gender_age', 'principle']), ['가위 · 동/둘／열둘/칼날']); }

  // ── 드라크루쥬: 혈통 · 길 + 기본 · 숨은 줄은 시트의 + 로 · 이름이 겹치는 NPC 행위는 title · 이름 칸 자동완성
  { const f0 = async (o = {}) => { await p.evaluate(o => { const w = document.querySelector('#r20-dp'); if (!w.hidden) w.querySelector('.x').click(); window.sheetOpen('dracrouge'); const d = document.querySelector('.characterdialog iframe').contentDocument; ['a1', 'a2', 'ep'].forEach(n => d.querySelector(`[name="act_${n}add"]`).addEventListener('click', () => setTimeout(() => { const c = d.querySelector(`[name="attr_${n}_n"]`); c.value = +c.value + 1; }, 30))); Object.entries(o).forEach(([k, v]) => { d.querySelector(`[name="attr_${k}"]`).value = v; }); }, o); await p.waitForSelector('.r20dp-btn'); await p.click('.r20dp-btn'); await p.waitForTimeout(60); };
    const cnt = async () => (await frame()).evaluate(() => ['a1', 'a2', 'ep'].map(n => document.querySelector(`[name="attr_${n}_n"]`).value).join('/')), DR = (b, ...k) => rows('.dr', k.map(x => b + x));
    await f0(); ok('드라크루쥬 탭', await txt('[role=tab]'), ['행위 11', '일화 2', '표 28']); ok('혈통을 안 적었으면 모두', [await txt('[data-a="mine"]'), (await names()).length], [[], 10]);
    await f0({ bloodline: '소나무', road: '뱃길' }); ok('내 혈통 · 길 + 기본', await names(), ['걸음마', '솔방울', '송진', '솔잎', '나침반', '차 한 잔', '가지치기']);
    await p.click(W + '[data-a="foe"]'); await p.click(W + '[data-a="mine"]'); for (const n of ['걸음마', '솔방울', '송진', '고함 (산적)', '차 한 잔']) await chk(n); await tab('일화'); await chk('연못을 건넜노라'); await chk('빈 이야기');
    ok('드라크루쥬 넣기', await put(), '7개를 시트에 넣었어요'); ok('모자란 만큼만 줄이 보임', await cnt(), '4/3/2');
    ok('행위 줄 (개요는 안 넣음 · title)', [await DR('a1r1_', 'name', 'goal', 'range', 'target', 'effect'), await DR('a1r4_', 'name', 'effect'), await DR('a2r1_', 'name', 'goal')], [['걸음마/4/0/1체/걸음마 효과'], ['고함/고함 (산적) 효과'], ['차 한 잔/4']]);
    ok('일화 줄', [await DR('ep1_', 'name', 'content', 'effect'), await DR('ep2_', 'name', 'content')], [['연못을 건넜노라/물이 찼다./젖지 않는다.'], ['빈 이야기/']]);
    await tab('행위'); ok('title 로 넣은 것도 시트에 있음', await txt('tbody:has(b:text-is("고함 (산적)")) .aio-tag.ok'), ['시트에 있음']);
    for (const n of ['솔잎', '도토리', '나침반']) await chk(n); ok('여섯 줄이 다 차면', [await put(), await cnt()], ['「나침반」을 넣을 빈 줄이 없어요 — 1개는 담은 채로 뒀어요', '6/3/2']); await p.click(W + '[data-a="none"]');
    const f = await frame(), type = async (n, t) => { const e = await f.$(`[name="attr_${n}"]:not([type=hidden])`); await e.focus(); await p.waitForTimeout(60); await e.evaluate((x, t) => { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); }, t); await p.waitForTimeout(40); const l = await p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(e => e.textContent)); await e.press('Enter'); await p.waitForTimeout(60); return l; };
    ok('이름 칸 자동완성: 행위', [await type('a1r2_name', '걸음'), await DR('a1r2_', 'name', 'goal', 'effect')], [['걸음마기본의 행위 · 목표치 4 · 지어낸 책 7쪽'], ['걸음마/4/걸음마 효과']]);
    ok('이름 칸 자동완성: 일화 · 빈 값이면 비움', [await type('ep1_name', '빈 이'), await DR('ep1_', 'name', 'content', 'effect')], [['빈 이야기모험 · 지어낸 책 9쪽'], ['빈 이야기//없다.']]); ok('일상 칸에는 일상의 행위만', await type('a2r2_name', '걸음'), []);
    // 표: 기사 표만 · 굴려서 · 연령 · 햇수는 빈 칸에만 · 조짐은 이어 적기 · 특징은 두 칸
    { const rnd = v => p.evaluate(v => { Math.random = () => v; }, v), draw = async t => { await p.click(`${W}.toc button:has-text("${t}")`); await p.click(W + '[data-a="roll"]'); return (await txt('.rl'))[0]; };
      await f0({ years: '5' }); await tab('표'); ok('기사 표 목차', await txt('.toc button'), ['이름표(남성)', '이명표', '가문명표', '눈동자 색', '머리카락 색', '색채', '특징', '원풍경표', '서훈표', '서훈후표', '타락의 조짐표']);
      await rnd(0); const a = []; for (const t of ['이름표', '이명표', '가문명표', '눈동자', '머리카락', '색채', '특징', '원풍경', '서훈표', '조짐']) a.push(await draw(t)); await rnd(0.99); for (const t of ['특징', '서훈후', '조짐']) a.push(await draw(t));
      ok('굴리기 D66 · 2D6 · 여러 칸 표', a, ['→ 11 「가람」', '→ 11 「번쩍이는」', '→ 11 「도랑」', '→ 2 「콩색」', '→ 2 「팥색」', '→ 2 「쑥색」', '→ 11 「점이 있음」', '→ 11 「장터」', '→ 11 「종이 왕관」', '→ 2 「꼬리」', '→ 66 「목이 김」', '→ 66 「여행」', '→ 12 「작은 뿔」']);
      await p.click(`${W}.toc button:has-text("이명표")`); await p.selectOption(W + '[data-by="kind"]', '밤'); ok('갈래로 거르기', await names(), ['잔잔한 물', '하늘하늘한']); await rnd(0); await p.evaluate(() => document.querySelectorAll('#aio-toasts > *').forEach(e => e.remove())); await put();
      ok('표 → 칸', await rows('.dr', ['character_name', 'epithet', 'house', 'eye', 'hair', 'color', 'trait1', 'trait2', 'origin', 'dub', 'dub_age', 'after', 'years', 'sign']), ['가람/번쩍이는/도랑/콩색/팥색/쑥색/점이 있음/목이 김/장터/종이 왕관/8/여행/5/꼬리, 작은 뿔']);
      await p.click(`${W}.toc button:has-text("특징")`); await chk('키가 큼'); ok('특징 두 칸이 차면', await put(), '「키가 큼」을 넣을 빈 칸이 없어요 — 1개는 담은 채로 뒀어요'); await p.click(W + '[data-a="none"]');
      const f = await frame(), type = async (n, t) => { const e = await f.$(`[name="attr_${n}"]:not([type=hidden]):not(span)`); await e.focus(); await p.waitForTimeout(60); await e.evaluate((x, t) => { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); }, t); await p.waitForTimeout(40); return p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(e => e.textContent)); };
      ok('칸에 쳐도 (기사 표만)', [await type('origin', '장'), await type('trait2', '키'), await type('bloodline', '바'), await type('character_name', '가')], [['장터원풍경표 · 11 · 시끄러웠다. · 지어낸 책 5쪽'], ['키가 큼특징표 · 12 · 지어낸 책 5쪽'], [], []]); }
    { await f0({ sheet_type: 'h' }); await tab('표'); ok('이단 표 목차', await txt('.toc button'), ['이단의 혈통', '눈동자 색', '머리카락 색', '색채', '특징', '원죄표', '수난표', '근황표', '추가 이상표(바위)', '추가 이상표(물결)']);
      await chk('바위'); await p.click(`${W}.toc button:has-text("원죄")`); await chk('장터'); await p.click(`${W}.toc button:has-text("추가 이상표(바위)")`); await chk('메아리'); await put(); ok('이단의 혈통 + 기본 이상 + 추가 이상 · 외견 연령', await rows('.dr', ['bloodline', 'sign', 'origin', 'dub_age']), ['바위/돌 피부, 메아리/장터/40']);
      ok('혈통을 적으면 그 혈통의 추가 이상표만', (await txt('.toc button')).slice(-2), ['근황표', '추가 이상표(바위)']); }
    await f0({ sheet_type: 'h', bloodline: '바위' }); await tab('행위'); await p.click(W + '[data-a="mine"]'); await p.click(W + '[data-a="foe"]'); ok('이단 시트', await names(), ['이끼', '첫 이끼']); }

  // ── 양키&요그=소토스 · 다크 데이즈: 시트 종류마다 탭 · 줄 · 한 칸 · 여러 칸 표 · 이어 적기 · 21줄짜리 D66
  { const kind = async (id, v, set = {}) => { await p.evaluate(([id, v, set]) => { document.querySelector('#r20-dp .x')?.click(); window.sheetOpen(id); const d = document.querySelector('.characterdialog iframe').contentDocument; for (const [n, x] of Object.entries({ sheet_type: v, ...set })) { const e = [...d.querySelectorAll(`[name="attr_${n}"]`)].find(e => /INPUT|TEXTAREA|SELECT/.test(e.tagName) && e.type !== 'hidden'); e.value = x; } }, [id, v, set]); await p.waitForSelector('.r20dp-btn'); await p.click('.r20dp-btn'); await p.waitForTimeout(60); };
    const toc = t => p.click(`${W}.toc button:has-text("${t}")`), dice = async (...q) => { await p.evaluate(q => { Math.random = () => (q.length ? (q.shift() - .5) / 6 : 0); }, q); await p.click(W + '[data-a="roll"]'); return (await txt('.rl'))[0]; };
    const typ = async (n, t, enter) => { const e = await (await frame()).$(`input[name="attr_${n}"]:not([type=hidden]), textarea[name="attr_${n}"]`); await e.focus(); await p.waitForTimeout(60); await e.evaluate((x, t) => { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); }, t); await p.waitForTimeout(40); const l = await p.$$eval('#r20-ac-box.show .r20-ac-item', es => es.map(x => x.textContent)); if (enter && l.length) { await e.press('Enter'); await p.waitForTimeout(40); } return l; };
    await kind('yankee', 'pc', { battle_style: '제자리' }); ok('양키 탭 (캐릭터)', await txt('[role=tab]'), ['스킬 4', '무기 1', '클래스 3', '표 20']);
    ok('내 스타일 + 범용', await names(), ['발 구르기', '하품']); await p.click(W + '[data-a="mine"]'); await chk('큰 소리'); await chk('하품'); await tab('무기'); await chk('빗자루'); await tab('클래스'); await chk('우체부'); await chk('제자리');
    await tab('표'); ok('양키 표 목차 (캐릭터)', await txt('.toc button'), ['한자 성 표 1', '가타카나 성 표', '70년대 이름표', '유급 횟수표', '패션 특징표 · 우체부', '이명표 1', '이명표 2', '무용담표', '싸우는 이유표', '변조표']);
    await toc('한자 성'); const r1 = await dice(1, 1); await toc('70년대'); await p.selectOption(W + '[data-by="kind"]', '여성풍'); const r2 = await dice(2, 1); await p.selectOption(W + '[data-by="kind"]', ''); await toc('유급'); const r3 = await dice(6, 6, 6);
    ok('굴리기 (21줄 D66 은 작은 눈부터 · 갈래로 거른 채)', [r1, r2, r3], ['→ 11 「가산(加山)」', '→ 12 「순이」', '→ 6 「3회」']);
    await toc('이명표 1'); await chk('구르는'); await toc('무용담'); await chk('산을 넘었다.'); await toc('싸우는'); await chk('심심해서'); await toc('변조'); await chk('저주'); await chk('출혈'); await toc('패션'); await chk('모자');
    ok('양키 넣기 (캐릭터)', await put(), '14개를 시트에 넣었어요');
    ok('양키 칸 (캐릭터)', await rows('.yy', ['character_name', 'yankee_class', 'battle_style', 'attack', 'grit', 'repeat', 'alias', 'alias_mod', 'reason', 'fashion']), ['가산 순이/우체부/제자리/3/0/3/구르는/텐션 하나/심심해서/모자']);
    ok('스킬 줄 (전용 스킬은 한 번만) · 무기', await rows('.yy', ['sk1_name', 'sk1_type', 'sk1_skill', 'sk1_tension', 'sk1_effect', 'sk2_name', 'sk3_name', 'wp1_name', 'wp1_hard', 'wp1_power', 'wp1_effect']), ['큰 소리/보조/없음/분노 MAX/큰 소리 효과/하품//빗자루/2/1D6+1/']);
    ok('변조 체크', await (await frame()).$$eval('input[type=checkbox][name^="attr_cond"]', es => es.filter(e => e.checked).map(e => e.name)), ['attr_cond2', 'attr_cond5']);
    await toc('가타카나 성'); await chk('나드'); await put(); ok('이름은 다시 담으면 새로', await rows('.yy', ['character_name']), ['나드']);
    await kind('yankee', 'pc'); ok('칸에 쳐도: 클래스 → 전용 스킬 · 이름은 안 뜸', [(await typ('yankee_class', '우체', 1)).length, await rows('.yy', ['yankee_class', 'sk1_name', 'sk1_effect']), await typ('sk2_name', '하품'), await typ('fc1_kind', '우물'), await typ('character_name', '가')], [1, ['우체부/큰 소리/큰 소리 효과'], ['하품범용 · 보조 · 달리기 · 텐션 업 · 지어낸 책 1쪽'], ['우물가이용 효과 · 지어낸 책 1쪽'], []]);
    await kind('yankee', 'by'); ok('배드 양키 탭 · 표', [await txt('[role=tab]'), (await tab('표'), await txt('.toc button'))], [['스킬 4', '무기 1', '클래스 2', '병대 2', '표 14'], ['한자 성 표 1', '가타카나 성 표', '70년대 이름표', '유급 횟수표', '패션 특징표 · 우체부', '극악 이명표', '변조표']]);
    await toc('극악'); await chk('못된'); await tab('클래스'); await chk('낮달'); await tab('병대'); await chk('참새'); await chk('재빠름'); await put();
    ok('배드 양키 칸', await rows('.yy', ['alias', 'evil_god', 'gaho1', 'gaho2', 'gaho3', 'gaho4', 'gaho5', 'npc1_kind', 'npc1_hp', 'npc1_atk', 'npc1_grit']), ['못된/낮달//둘//넷/다섯/참새/5/2/-1']);
    await kind('yankee', 'sc', { fc1_w3: '옛 무기' }); ok('시나리오 탭 · 표', [await txt('[role=tab]'), (await tab('표'), await txt('.toc button'))], [['시설 2', '병대 2', '표 10'], ['마을 이름표', '인구표', '마을의 유행표', '주요 산업표', '가이양키 이름표 1', '가이양키 이름표 2', '소중한 꿈표']]);
    for (const [t, n] of [['마을 이름', '모래 마을'], ['인구', '3명'], ['유행', '줄넘기'], ['산업', '소금'], ['이름표 2', '수레'], ['이름표 1', '바람'], ['소중한', '낮잠']]) { await toc(t); await chk(n); } await tab('시설'); await chk('우물가'); await chk('빈터'); await put();
    ok('시나리오 칸', await rows('.yy', ['town_name', 'town_people', 'town_trend', 'town_industry', 'dream_name', 'dream_wish', 'fc1_kind', 'fc1_effect', 'fc1_w1', 'fc1_w2', 'fc1_w3', 'fc2_kind', 'fc2_effect']), ['모래 마을/3명/줄넘기/소금/바람 수레/낮잠/우물가/이용 효과: 마신다./빗자루/두레박//빈터/나와바리 효과']);
    await p.evaluate(() => { const e = [...document.querySelector('.characterdialog iframe').contentDocument.querySelectorAll('[name="attr_sheet_type"]')].find(e => e.tagName === 'SELECT'); e.value = 'pc'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(60); ok('연 채로 시트 종류를 바꾸면 탭도', await txt('[role=tab]'), ['스킬 4', '무기 1', '클래스 3', '표 20']);
    await tab('표'); await toc('가타카나 성'); await chk('가드'); await kind('yankee', 'sc', { character_name: '우물 마을' }); ok('담은 채 종류를 바꾸면 안 맞는 칸에 안 넣음', [await put(), await rows('.yy', ['character_name'])], ['「가드」을 넣을 빈 칸이 없어요 — 1개는 담은 채로 뒀어요', ['우물 마을']]);

    await kind('darkdays', 'pc'); ok('다크 데이즈 탭 (종자)', await txt('[role=tab]'), ['어빌리티 1', '아이템 1', '표 12']); await chk('세차'); await tab('아이템'); await chk('보온병'); await tab('표'); ok('종자 표', await txt('.toc button'), ['미남 성씨표', '보통 성씨표', '미남 이름표', '보통 이름표', '관계 속성표']);
    await toc('미남 이름'); await chk('별이(BYEOL, 星)'); await toc('미남 성씨'); await chk('하늘(天, 空)'); await toc('관계'); await chk('흥미'); await chk('동경'); await put();
    ok('종자 칸 (한자는 떼고 · 관계는 줄마다)', await rows('.dd', ['character_name', 'ab1_name', 'ab1_effect', 'it1_name', 'it1_effect', 'rel1_attr', 'rel2_attr']), ['하늘 별이/세차/닦는다./보온병/가격 랭크 2\n따뜻하다./흥미/동경']);
    await kind('darkdays', 'mc', { cu1_name: '깃발' }); ok('주인 · 차 탭 · 표', [await txt('[role=tab]'), (await tab('표'), await txt('.toc button'))], [['차 3', '표 21'], ['주인 용모표', '주인 말투표', '주인 미학표', '주인 악벽표', '주인 성별표', '주인 연령표', '주인 이명표 A', '주인 이명표 B', '일본 주인 이름표', '일본 이외 주인 이름표', '차 이름표 A', '차 이름표 B', '차 이름표 C', '차 이름표 D', '차 이름표 E']]);
    for (const [t, n] of [['용모', '안개'], ['말투', '느릿'], ['미학', '산책'], ['악벽', '낮잠'], ['성별', '불명'], ['연령', '세 살'], ['이명표 B', '산책가'], ['이명표 A', '느린'], ['일본 주인', '감'], ['차 이름표 C', '다'], ['차 이름표 A', '가']]) { await toc(t); await chk(n); }
    await tab('차'); await chk('손수레 (예산 2)'); await chk('방석'); await put();
    ok('주인 · 차 칸', await rows('.dd', ['character_name', 'look', 'tone', 'aes_name', 'aes_trouble', 'vice_name', 'vice_trouble', 'gender', 'age', 'car_name', 'car_type', 'car_year', 'car_power', 'car_handle', 'car_comfort', 'car_seats', 'car_trunk', 'cu1_name', 'cu2_name', 'cu2_effect']), ['느린 산책가 감/안개/느릿/산책/저 길로 가자/낮잠/이불/불명/세 살/가 다/손수레/새것/3/0/-2/1/9/깃발/방석/필요 예산 1\n푹신하다.']);
    await kind('darkdays', 'ms', { memo: '비 온 뒤' }); ok('임무 탭', await txt('[role=tab]'), ['트러블 3', '적 2']); ok('트러블 목차', await txt('.toc button'), ['이동 트러블', '임무 트러블']); await toc('이동'); ok('트러블 굴리기', await dice(6, 6, 1), '→ 1 「비가 샌다」'); await chk('길을 잃다'); await tab('적'); await chk('허수아비'); await chk('까마귀'); await put();
    ok('임무 칸 · 적은 메모에', await rows('.dd', ['tr1_name', 'tr1_effect', 'tr1_omen', 'tr2_name', 'memo']), ['비가 샌다/비가 샌다 출현/《비가 샌다》/길을 잃다/비 온 뒤\n[허수아비] 라이프 2 · 특기 《바람》 · 아이템 밀짚 · 승리 보너스 모자\n[까마귀] 라이프 1 · 특기 《하늘》']);
    ok('칸에 쳐도: 트러블 · 이름은 안 뜸', [(await typ('tr3_name', '늦잠', 1)).length, await rows('.dd', ['tr3_name', 'tr3_omen']), await typ('character_name', '하')], [1, ['늦잠/《늦잠》'], []]);
    await p.evaluate(() => { document.querySelectorAll('#aio-toasts > *').forEach(e => e.remove()); }); }

  // ── 더블크로스: 파일로 넣은 책 모양 JSON · 내 신드롬만 · 전용 빼기 · 레벨 · 수치 · 굴리기
  { const h = await p.$('input[type=file][accept*="application/json"]'); if (h) await h.setInputFiles({ name: 'dx.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(DATA)) }); else console.log('✗ 파일 칸 없음'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelectorAll('#aio-toasts > *').forEach(e => e.remove())); }
  await p.evaluate(() => { window.sheetOpen('doublecross'); document.querySelector('.characterdialog iframe').contentDocument.querySelector('[name="attr_syndrome_01"]').value = '1'; }); await p.waitForSelector('.r20dp-btn'); await p.click('.r20dp-btn'); await p.waitForTimeout(60);
  ok('넣을 자리가 있는 탭만', await txt('[role=tab]'), ['이펙트 7', '아이템 2', '라이프패스 4']);
  ok('내 신드롬 + 일반 (전용 · 에너미 빼고)', await names(), ['별빛 화살', '별 등불', '숨 고르기']);
  await p.click(W + '[data-a="own"]'); ok('전용도', (await names()).includes('등대지기의 별'), true); await p.click(W + '[data-a="own"]');
  await p.selectOption(W + '[data-by="type"]', '리액션'); ok('타이밍이 둘인 것도 잡음', await names(), ['별 등불']); await p.selectOption(W + '[data-by="type"]', '');
  await p.click(W + 'th[data-sort="name"]'); ok('이름순', await names(), ['별 등불', '별빛 화살', '숨 고르기']);
  ok('효과 · 책 쪽이 늘 보임', (await txt('.lg .t'))[1], '별빛 화살 효과 지어낸 책 7쪽');
  await p.click(W + 'tbody:has(b:text-is("별빛 화살")) .t'); ok('줄 아무 데나 눌러 담기', await txt('.bag .aio-chip'), ['별빛 화살 Lv 1 ✕']); for (let i = 0; i < 4; i++) await p.click(W + '[data-lv="1"]'); ok('레벨은 최대까지', await txt('.bag .aio-chip'), ['별빛 화살 Lv 3 ✕']); await p.click(W + '[data-lv="-1"]');
  await tab('아이템'); ok('수치 칸', (await txt('tbody:first-of-type .r1 td')), ['', '나무 검', '백병', '〈백병〉', '명중 -1 · 공격 3 · 가드 2 · 사정 지근', '2']); await chk('나무 검'); await chk('낚싯대'); ok('상비화 합', await txt('.nt'), ['이펙트 1 · 아이템 2 — 상비화 합 5']);
  await tab('라이프패스'); ok('목차', await txt('.toc button'), ['워크스', '각성', '충동']); await chk('등대지기');
  await p.evaluate(() => { Math.random = () => 0.7; }); await p.click(W + '.toc button >> nth=1'); await p.click(W + '[data-a="roll"]'); ok('굴려서 담기', [await txt('.rl'), (await txt('.toc button'))[1]], [['→ 8 「우르릉」'], '각성 — 우르릉']);
  await p.click(W + '.toc button >> nth=2'); await p.click(W + '[data-a="roll"]'); ok('기본 침식치', (await txt('.nt'))[0], '이펙트 1 · 아이템 2 · 라이프패스 3 — 상비화 합 5 — 기본 침식치 25');
  ok('더블크로스 넣기', await put(), '6개를 시트에 넣었어요');
  ok('이펙트 · 무기 · 라이프패스 · 기능', [await rows(R('effect'), ['effect_repeeat_tit', 'effect_repeeat_lv', 'effect_repeeat_lv_max']), (await rows(R('weapon'), ['weapon_repeat_tit', 'weapon_repeat_cost'])), await rows('.charsheet', ['works', 'awaken', 'compulsion', 'base_reduction', 'spec02_02'])], [['별빛 화살/2/3'], ['나무 검/2', '낚싯대/3'], ['등대지기/우르릉/흔들림/25/2']]);

  // ── 줄을 못 만들면 거기서 멈추고 나머지는 담은 채 · 다른 시트에 갔다 와도 남음 · 플레이어에게는 에너미 칩이 없음 · 다른 시트에는 📖 가 없음
  await tab('이펙트'); await p.evaluate(() => { window.noAdd = true; }); await chk('별 등불'); await chk('숨 고르기'); ok('줄을 못 만들 때', await put(), '「별 등불」을 넣을 줄을 만들지 못했어요 — 2개는 담은 채로 뒀어요'); await p.evaluate(() => { window.noAdd = false; });
  await open('bloodmoon'); ok('시트마다 따로 담음', await txt('.bag .aio-chip'), []); await open('doublecross'); ok('돌아와도 남음', await txt('.bag .aio-chip'), ['별 등불 Lv 1 ✕', '숨 고르기 Lv 1 ✕']);
  await p.click(W + '[data-a="none"]'); await p.evaluate(() => { window.is_gm = false; }); await tab('이펙트'); ok('플레이어: 에너미 전용 없음', [await txt('[data-a="foe"]'), (await names()).includes('도깨비 별')], [[], false]);
  await p.focus(W + 'tbody input'); await p.keyboard.press('Space'); ok('키보드: 스페이스 = 담기 · 초점은 그 줄에', [(await txt('.bag .aio-chip')).length, await p.evaluate(() => document.activeElement === document.querySelector('#r20-dp tbody input'))], [1, true]);
  // ── 진단 복사: 받은 목록 · 열린 시트 · 마지막에 친 칸 (친 글 · 적힌 내용은 안 들어감)
  { const f = await frame(); await p.evaluate(() => { window.is_gm = true; }); await f.$eval('.repcontrol[data-groupname="repeating_effect"] button', b => b.click()); await p.waitForTimeout(80); const e = await f.$(R('effect') + ' [name="attr_effect_repeeat_tit"]'); await e.focus(); await p.waitForTimeout(60); await e.evaluate(x => { x.value = '물마'; x.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { window.__rep = t; } } }); }); await p.waitForTimeout(60);
  await p.evaluate(() => { const r = document.querySelector('#r20be'); if (!r || !r.classList.contains('r20be-show') || !r.classList.contains('r20be-setmode')) (document.querySelector('#r20be.r20be-show') || document.querySelector('#r20-bebtn').click(), document.querySelector('#r20be .r20be-segS').click()); }); await p.waitForTimeout(200); await p.waitForTimeout(200);
    await p.evaluate(() => document.querySelector('#custom-settings-popup .cs-check [data-a="copy"]').click()); await p.waitForTimeout(80);
    const rep = (await p.evaluate(() => window.__rep || '')).split('\n'), line = k => rep.find(l => l.includes(k))?.trim() || '(없음)';
    ok('진단: 파일에서 받은 목록 · 열린 시트 · 마지막 칸', [/doublecross_effect 7/.test(line('파일 2개')), line('열린 시트'), line('마지막에 친 칸'), rep.join().includes('물마')], [true, '열린 시트: doublecross (📖 있음 · 이펙트, 아이템, 라이프패스)', '마지막에 친 칸: attr_effect_repeeat_tit → doublecross_effect · 1개 찾음', false]);
    await p.evaluate(() => document.querySelector('#r20be [aria-label="닫기"], #r20be .r20be-x')?.click()); await p.focus(W + '.q'); }
  await p.keyboard.press('Escape'); ok('Esc 로 닫힘', await p.$eval('#r20-dp', e => e.hidden), true);
  ok('다른 시트에는 단추 없음', [await open('etc'), await open('futari'), await open('amadeus')], [false, false, false]);
  console.log('errors:', errs); await b.close();
})();
