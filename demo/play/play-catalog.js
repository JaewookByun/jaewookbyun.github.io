/* MathCoco Play — 20-Quiz Split-WASM Catalog, 5-Language Copy & Alias Engine */
(function (global) {
  'use strict';

  const RANKING_API_BASE = 'https://mathcoco-flash-ranking.mathcoco-chronolab.workers.dev';
  const APP_STORE_URL = 'https://apps.apple.com/app/id6806621843';
  const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.chronolab.wooagong';
  const PROFILE_STORAGE_KEY = 'mathcoco_web_play_profile_v1';
  const BGM_STORAGE_KEY = 'mathcoco_web_play_bgm_pref_v1';

  const CATEGORIES = [
    { id: 'number-sense', accent: '#EC4899', accentDark: '#BE185D' },
    { id: 'arithmetic', accent: '#E11D48', accentDark: '#BE123C' },
    { id: 'time', accent: '#4F46E5', accentDark: '#3730A3' },
    { id: 'geometry', accent: '#0D9488', accentDark: '#0F766E' }
  ];

  const MODES = [
    {
      slug: 'number-counting',
      category: 'number-sense',
      unitId: 'STUDY_NUMBER_COUNTING_QUIZ',
      levelNum: 1,
      maxLevels: 6,
      isSpeedRun: false,
      scoreKind: 'SPEED_QUIZ',
      boardKey: 'L1',
      accent: '#EC4899',
      accentDark: '#BE185D',
      tint: '#FDF2F8',
      border: '#FBCFE8',
      icon: 'icon_cray_number_counting.webp',
      fruitIcon: 'icon_cray_peach.webp',
      boxIcon: 'icon_cray_peach.webp'
    },
    {
      slug: 'pair-pop',
      category: 'number-sense',
      unitId: 'STUDY_PAIR_POP',
      levelNum: 1,
      maxLevels: 1,
      isSpeedRun: false,
      scoreKind: 'SCORE_TASTE_20S',
      boardKey: 'ALL',
      accent: '#E11D48',
      accentDark: '#BE123C',
      tint: '#FFF1F2',
      border: '#FECDD3',
      icon: 'icon_cray_pair_pop.webp',
      fruitIcon: 'icon_cray_peach.webp',
      boxIcon: 'icon_cray_peach.webp'
    },
    {
      slug: 'order-counting',
      category: 'number-sense',
      unitId: 'STUDY_ORDER_COUNTING',
      levelNum: 1,
      maxLevels: 1,
      isSpeedRun: false,
      scoreKind: 'SCORE_TASTE_20S',
      boardKey: 'ALL',
      accent: '#0284C7',
      accentDark: '#0369A1',
      tint: '#F0F9FF',
      border: '#BAE6FD',
      icon: 'icon_cray_number_sense.webp',
      fruitIcon: 'icon_cray_peach.webp',
      boxIcon: 'icon_cray_peach.webp'
    },
    {
      slug: 'number-bonds',
      category: 'arithmetic',
      unitId: 'STUDY_NUMBER_BONDS_QUIZ',
      levelNum: 1,
      maxLevels: 5,
      isSpeedRun: false,
      scoreKind: 'SPEED_QUIZ',
      boardKey: 'L1',
      accent: '#4F46E5',
      accentDark: '#3730A3',
      tint: '#EEF2FF',
      border: '#C7D2FE',
      icon: 'icon_cray_number_bonds.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'mul-flashcard',
      category: 'arithmetic',
      unitId: 'STUDY_MULTIPLICATION',
      levelNum: 1,
      maxLevels: 1,
      isSpeedRun: true,
      scoreKind: 'SPEED_RUN_81',
      boardKey: 'SPEEDRUN_81',
      accent: '#E11D48',
      accentDark: '#BE123C',
      tint: '#FFF1F2',
      border: '#FECDD3',
      icon: 'icon_cray_multiplication_flash_card.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'flash-anzan',
      category: 'arithmetic',
      unitId: 'STUDY_FLASH_ANZAN',
      levelNum: 1,
      maxLevels: 13,
      isSpeedRun: false,
      scoreKind: 'FLASH_ANZAN_5',
      boardKey: 'L1_P5_S0',
      accent: '#D97706',
      accentDark: '#B45309',
      tint: '#FFFBEB',
      border: '#FDE68A',
      icon: 'icon_cray_flash_anzan.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'addition',
      category: 'arithmetic',
      unitId: 'STUDY_ADDITION_QUIZ',
      levelNum: 1,
      maxLevels: 9,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#059669',
      accentDark: '#047857',
      tint: '#ECFDF5',
      border: '#A7F3D0',
      icon: 'icon_cray_plus_speed_quiz.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'subtraction',
      category: 'arithmetic',
      unitId: 'STUDY_SUBTRACTION_QUIZ',
      levelNum: 1,
      maxLevels: 10,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#E11D48',
      accentDark: '#BE123C',
      tint: '#FFF1F2',
      border: '#FECACA',
      icon: 'icon_cray_subtraction_quiz.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'multiplication',
      category: 'arithmetic',
      unitId: 'STUDY_MULTIPLICATION_QUIZ',
      levelNum: 1,
      maxLevels: 9,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#EA580C',
      accentDark: '#C2410C',
      tint: '#FFF7ED',
      border: '#FED7AA',
      icon: 'icon_cray_multiplication_quiz.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'division',
      category: 'arithmetic',
      unitId: 'STUDY_DIVISION_QUIZ',
      levelNum: 1,
      maxLevels: 7,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#2563EB',
      accentDark: '#1D4ED8',
      tint: '#EFF6FF',
      border: '#BFDBFE',
      icon: 'icon_cray_division_quiz.webp',
      fruitIcon: 'icon_cray_watermelon.webp',
      boxIcon: 'icon_cray_watermelon_box.webp'
    },
    {
      slug: 'clock',
      category: 'time',
      unitId: 'STUDY_CLOCK_QUIZ',
      levelNum: 1,
      maxLevels: 7,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#6C5CE7',
      accentDark: '#4F46E5',
      tint: '#EEF2FF',
      border: '#C7D2FE',
      icon: 'icon_cray_clock_speed_quiz.webp',
      fruitIcon: 'icon_cray_mango.webp',
      boxIcon: 'icon_cray_mango.webp'
    },
    {
      slug: 'time-operation',
      category: 'time',
      unitId: 'STUDY_TIME_OPERATION_QUIZ',
      levelNum: 1,
      maxLevels: 7,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#4F46E5',
      accentDark: '#3730A3',
      tint: '#EEF2FF',
      border: '#C7D2FE',
      icon: 'icon_cray_digital_clock.webp',
      fruitIcon: 'icon_cray_mango.webp',
      boxIcon: 'icon_cray_mango.webp'
    },
    {
      slug: 'time-duration',
      category: 'time',
      unitId: 'STUDY_TIME_DURATION_QUIZ',
      levelNum: 1,
      maxLevels: 11,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#7C3AED',
      accentDark: '#6D28D9',
      tint: '#F5F3FF',
      border: '#DDD6FE',
      icon: 'icon_cray_clock.webp',
      fruitIcon: 'icon_cray_mango.webp',
      boxIcon: 'icon_cray_mango.webp'
    },
    {
      slug: 'calendar-find',
      category: 'time',
      unitId: 'STUDY_CALENDAR_DATE_FIND_QUIZ',
      levelNum: 1,
      maxLevels: 4,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#7C3AED',
      accentDark: '#5B21B6',
      tint: '#F5F3FF',
      border: '#DDD6FE',
      icon: 'icon_cray_calendar.webp',
      fruitIcon: 'icon_cray_mango.webp',
      boxIcon: 'icon_cray_mango.webp'
    },
    {
      slug: 'calendar-calc',
      category: 'time',
      unitId: 'STUDY_CALENDAR_DATE_CALC_QUIZ',
      levelNum: 1,
      maxLevels: 5,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#EA580C',
      accentDark: '#C2410C',
      tint: '#FFF7ED',
      border: '#FED7AA',
      icon: 'icon_cray_calendar.webp',
      fruitIcon: 'icon_cray_mango.webp',
      boxIcon: 'icon_cray_mango.webp'
    },
    {
      slug: 'calendar-period',
      category: 'time',
      unitId: 'STUDY_CALENDAR_PERIOD_QUIZ',
      levelNum: 1,
      maxLevels: 6,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#0D9488',
      accentDark: '#0F766E',
      tint: '#F0FDFA',
      border: '#99F6E4',
      icon: 'icon_cray_calendar.webp',
      fruitIcon: 'icon_cray_mango.webp',
      boxIcon: 'icon_cray_mango.webp'
    },
    {
      slug: 'shape-count',
      category: 'geometry',
      unitId: 'STUDY_SHAPE_COUNTING_QUIZ',
      levelNum: 1,
      maxLevels: 6,
      isSpeedRun: false,
      scoreKind: 'SPEED_QUIZ',
      boardKey: 'L1',
      accent: '#0D9488',
      accentDark: '#0F766E',
      tint: '#F0FDFA',
      border: '#99F6E4',
      icon: 'icon_cray_geometry.webp',
      fruitIcon: 'icon_cray_grape.webp',
      boxIcon: 'icon_cray_grape.webp'
    },
    {
      slug: 'free-shape-count',
      category: 'geometry',
      unitId: 'STUDY_FREE_SHAPE_COUNTING_QUIZ',
      levelNum: 1,
      maxLevels: 6,
      isSpeedRun: false,
      scoreKind: 'SPEED_QUIZ',
      boardKey: 'L1',
      accent: '#4F46E5',
      accentDark: '#3730A3',
      tint: '#EEF2FF',
      border: '#C7D2FE',
      icon: 'icon_cray_geometry.webp',
      fruitIcon: 'icon_cray_grape.webp',
      boxIcon: 'icon_cray_grape.webp'
    },
    {
      slug: 'stacking-cubes',
      category: 'geometry',
      unitId: 'STUDY_STACKING_CUBES_QUIZ',
      levelNum: 2,
      maxLevels: 5,
      isSpeedRun: false,
      boardKey: 'L2',
      accent: '#7C3AED',
      accentDark: '#5B21B6',
      tint: '#F5F3FF',
      border: '#DDD6FE',
      icon: 'icon_cray_stacking_cubes.webp',
      fruitIcon: 'icon_cray_grape.webp',
      boxIcon: 'icon_cray_grape.webp'
    },
    {
      slug: 'triview',
      category: 'geometry',
      unitId: 'STUDY_STACKING_CUBES_TRIVIEW_QUIZ',
      levelNum: 1,
      maxLevels: 6,
      isSpeedRun: false,
      boardKey: 'L1',
      accent: '#4F46E5',
      accentDark: '#3730A3',
      tint: '#EEF2FF',
      border: '#C7D2FE',
      icon: 'icon_cray_triview_cubes.webp',
      fruitIcon: 'icon_cray_grape.webp',
      boxIcon: 'icon_cray_grape.webp'
    }
  ];

  const MODE_ALIASES = {
    'count': 'number-counting',
    'counting': 'number-counting',
    'number-counting-lv1': 'number-counting',
    'pairpop': 'pair-pop',
    'pair-pop-20s': 'pair-pop',
    'make10': 'pair-pop',
    'order': 'order-counting',
    'order-counting-20s': 'order-counting',
    'number-breaker': 'order-counting',
    'bonds': 'number-bonds',
    'number-bonds-lv1': 'number-bonds',
    'flash': 'flash-anzan',
    'anzan': 'flash-anzan',
    'abacus': 'flash-anzan',
    'flash-anzan-lv1': 'flash-anzan',
    'free-shape': 'free-shape-count',
    'free-shape-counting': 'free-shape-count',
    'free-shape-count-lv1': 'free-shape-count',
    'add': 'addition',
    'addition-lv1': 'addition',
    'sub': 'subtraction',
    'subtraction-lv1': 'subtraction',
    'mul': 'multiplication',
    'multiplication-lv1': 'multiplication',
    'div': 'division',
    'division-lv1': 'division',
    'clock-quiz': 'clock',
    'clock-lv1': 'clock',
    'time-op': 'time-operation',
    'time-operation-lv1': 'time-operation',
    'time-dur': 'time-duration',
    'time-duration-lv1': 'time-duration',
    'cal-find': 'calendar-find',
    'calendar-date-find': 'calendar-find',
    'calendar-find-lv1': 'calendar-find',
    'cal-calc': 'calendar-calc',
    'calendar-date-calc': 'calendar-calc',
    'calendar-calc-lv1': 'calendar-calc',
    'cal-period': 'calendar-period',
    'calendar-period-lv1': 'calendar-period',
    'shape-count': 'shape-count',
    'shapecount': 'shape-count',
    'shape-counting': 'shape-count',
    'geometry-shape': 'shape-count',
    'cubes': 'stacking-cubes',
    'cubes-lv2': 'stacking-cubes',
    'stacking-cubes': 'stacking-cubes',
    'stacking-cubes-lv2': 'stacking-cubes',
    'tri-view': 'triview',
    'triview': 'triview',
    'triview-cubes': 'triview',
    'triview-lv1': 'triview'
  };

  const MODE_BY_SLUG = Object.fromEntries(MODES.map((m) => [m.slug, m]));

  const LANG_META = {
    ko: { enumName: 'KOREAN', bcp47: 'ko-KR', chip: '한국어', homePage: '../../index-kr.html', storefront: 'kr' },
    en: { enumName: 'ENGLISH', bcp47: 'en-US', chip: 'EN', homePage: '../../index.html', storefront: 'us' },
    ja: { enumName: 'JAPANESE', bcp47: 'ja-JP', chip: '日本語', homePage: '../../index-jp.html', storefront: 'jp' },
    'zh-tw': { enumName: 'TRADITIONAL_CHINESE', bcp47: 'zh-TW', chip: '繁體', homePage: '../../index-tw.html', storefront: 'tw' },
    'zh-cn': { enumName: 'SIMPLIFIED_CHINESE', bcp47: 'zh-CN', chip: '简体', homePage: '../../index-cn.html', storefront: 'cn' }
  };

  const NICKNAME_TABLES = {
    ko: {
      adj: ['반짝이는', '용감한', '재빠른', '똑똑한', '신나는', '씩씩한', '명랑한', '지혜로운', '번개같은', '황금빛', '별빛', '무지개', '우주', '초록빛', '행복한', '멋진'],
      noun: ['수박코코', '주판용', '별빛토끼', '로켓판다', '부엉이', '여우', '다람쥐', '포도거북', '망고용', '산호고래', '구름고양이', '은하펭귄', '해님강아지', '우주햄스터', '마법수달', '개구리'],
      joiner: ' '
    },
    en: {
      adj: ['Sparkling', 'Brave', 'Swift', 'Clever', 'Joyful', 'Bold', 'Sunny', 'Wise', 'Lightning', 'Golden', 'Starry', 'Rainbow', 'Cosmic', 'Emerald', 'Happy', 'Mighty'],
      noun: ['MelonCoco', 'AbacusDragon', 'StarBunny', 'RocketPanda', 'Owl', 'Fox', 'Squirrel', 'GrapeTurtle', 'MangoDragon', 'CoralWhale', 'CloudCat', 'GalaxyPenguin', 'SunPuppy', 'SpaceHamster', 'MagicOtter', 'Frog'],
      joiner: ' '
    },
    ja: {
      adj: ['きらきら', 'ゆうかんな', 'すばやい', 'かしこい', 'わくわく', 'げんきな', 'あかるい', 'ちえぶかい', 'いなずま', 'おうごんの', 'ほしぞら', 'にじいろ', 'うちゅう', 'みどりの', 'ハッピー', 'すてきな'],
      noun: ['スイカココ', 'そろばん竜', 'ほしウサギ', 'ロケットパンダ', 'フクロウ', 'キツネ', 'リス', 'ぶどうカメ', 'マンゴー竜', 'サンゴクジラ', 'くもネコ', 'ぎんがペンギン', 'おひさまイヌ', 'うちゅうハム', 'まほうカワウソ', 'カエル'],
      joiner: ''
    },
    'zh-tw': {
      adj: ['閃亮', '勇敢', '飛快', '聰明', '開心', '元氣', '開朗', '智慧', '閃電', '金色', '星光', '彩虹', '宇宙', '翡翠', '快樂', '超棒'],
      noun: ['西瓜可可', '算盤龍', '星光兔', '火箭熊貓', '貓頭鷹', '小狐狸', '小松鼠', '葡萄龜', '芒果龍', '珊瑚鯨', '雲朵貓', '銀河企鵝', '太陽小狗', '太空倉鼠', '魔法水獺', '小青蛙'],
      joiner: ''
    },
    'zh-cn': {
      adj: ['闪亮', '勇敢', '飞快', '聪明', '开心', '元气', '开朗', '智慧', '闪电', '金色', '星光', '彩虹', '宇宙', '翡翠', '快乐', '超棒'],
      noun: ['西瓜可可', '算盘龙', '星光兔', '火箭熊猫', '猫头鹰', '小狐狸', '小松鼠', '葡萄龟', '芒果龙', '珊瑚鲸', '云朵猫', '银河企鹅', '太阳小狗', '太空仓鼠', '魔法水獭', '小青蛙'],
      joiner: ''
    }
  };

  const UI_STRINGS = {
    ko: {
      brand: '매쓰고치 플레이',
      badge: '무료 웹 체험 · 실시간 랭킹',
      homeBtn: '홈',
      bgmOn: 'BGM 켜짐',
      bgmOff: 'BGM 꺼짐',
      cat: { 'number-sense': '수 탐험 (3)', arithmetic: '연산 (7)', time: '시간·달력 (6)', geometry: '도형·3D (4)' },
      startCta: '퀴즈 시작하기',
      startTaste20sCta: '20초 맛보기 시작',
      startFlashAnzanCta: '주산암산 5문제 시작',
      startReady: '준비 완료 · 즉시 시작',
      startWarming: '엔진 캐싱 중',
      launching: '퀴즈 화면을 여는 중...',
      fullRankingBtn: '전체 랭킹',
      weeklyTop5: '이번 주 TOP 5',
      playersFmt: '{n}명 참여',
      loadingRanking: '랭킹을 불러오는 중입니다...',
      emptyRanking: '이번 주 첫 기록을 남겨보세요.',
      rerollBtn: '닉네임 변경',
      rankingOn: '랭킹 등록 ON',
      rankingOff: '랭킹 등록 OFF',
      myBestFmt: '내 최고 {v}',
      scoreSuffix: '점',
      noLoginNote: '로그인과 개인정보 입력 없이 동작하는 익명 랭킹입니다.',
      modalTitle: '실시간 글로벌 랭킹',
      periodWeek: '이번 주',
      periodAll: '전체 기간',
      boardAll: '종합',
      closeBtn: '닫기',
      youBadge: '나',
      outroTitle: '매쓰고치 앱에서 24개 전 단원을 7일간 무료로 체험해 보세요',
      outroSub: '주산 플래시암산 13단계 · 3D 도형 6종 · 20종 퀴즈 · 종이 문제지 PDF · 4K 천문대',
      outroReplay: '다시 도전',
      outroBackHub: '다른 퀴즈 고르기',
      outroCompleteLabel: '도전 완료',
      outroStoreHint: '설치 없이 웹에서 먼저 풀고, 앱에서 92개 전 레벨을 이어가세요.',
      outroFooter: '7일 무료 체험 · 광고 없는 어린이 수학 앱',
      correctWrongFmt: '정답 {c} · 오답 {w} · 최대 콤보 {k}',
      rankFmt: '이번 주 {r}위 / {t}명',
      features: [
        { title: '주산 플래시암산 13단계', desc: '1~5자리 암산과 대회급 Lv.13 실전 훈련' },
        { title: '3D 도형 탐험 6종', desc: '칠교, 쌓기나무, 삼면도, 도형 세기, 프랙탈' },
        { title: '20종 퀴즈와 종이 PDF', desc: '105단계 체계적 레벨과 인쇄용 빨간펜 풀이집' },
        { title: '부모 목소리 응원 · BLE 공유', desc: '녹음 보이스 응원과 오프라인 미션 공유' },
        { title: '4K 태양계 천문대 · 펫 성장', desc: '학습 보상으로 행성을 탐험하고 펫을 성장' }
      ],
      modes: {
        'number-counting': { doc: '매쓰고치 수 세기 1분 퀴즈 Lv.1 · MathCoco Play', tab: '수 세기', title: '수 세기 1분 퀴즈 · Lv.1', sub: '구체물과 교구로 0~9 개수를 세고 초대형 손글씨 칸에 숫자를 직접 써서 맞힙니다.', rule: '60초 퀴즈 · Lv.1', input: '초대형 손글씨 · 키보드' },
        'pair-pop': { doc: '매쓰고치 짝꿍 터뜨리기 20초 맛보기 · MathCoco Play', tab: '짝꿍 터뜨리기', title: '짝꿍 터뜨리기 · 20초 맛보기', sub: '더해서 10이 되는 숫자 짝꿍을 빠르게 터뜨리며 20초 동안 보드를 돌파합니다.', rule: '20초 맛보기', input: '타일 터치' },
        'order-counting': { doc: '매쓰고치 차례대로 세기 20초 맛보기 · MathCoco Play', tab: '차례대로 세기', title: '차례대로 세기 · 20초 맛보기', sub: '작은 수부터 큰 수까지 순서대로 타일을 깨뜨리며 20초 동안 수 감각을 겨룹니다.', rule: '20초 맛보기', input: '타일 터치' },
        'number-bonds': { doc: '매쓰고치 가르기모으기 1분 퀴즈 Lv.1 · MathCoco Play', tab: '가르기모으기', title: '가르기모으기 1분 퀴즈 · Lv.1', sub: '물방울을 올가미로 모아 합을 만드는 직관적 체험으로 수의 합성을 익힙니다.', rule: '60초 퀴즈 · Lv.1', input: '올가미 드래그' },
        'flash-anzan': { doc: '매쓰고치 주산암산 Lv.1 (5문제) · MathCoco Play', tab: '주산암산', title: '주산암산 플래시 · Lv.1 (5문제)', sub: '화면에서 반짝이는 한 자리 수 3개를 머릿속 주판으로 더하고 손글씨로 답합니다.', rule: 'Lv.1 · 5문제', input: '손글씨 · 키보드' },
        'free-shape-count': { doc: '매쓰고치 자유 도형 세기 Lv.1 · MathCoco Play', tab: '자유도형세기', title: '자유 도형 세기 1분 퀴즈 · Lv.1', sub: '비대칭 분할 도형 위에 직접 선을 그어 표시하며 겹친 조각과 숨은 도형을 셉니다.', rule: '60초 퀴즈 · Lv.1', input: '자유 메모 · 키패드 · 손글씨' },
        'mul-flashcard': { doc: '매쓰고치 구구단 81 플래시카드 · MathCoco Play', tab: '구구단 81', title: '구구단 81 플래시카드', sub: '1×1부터 9×9까지 81장을 완주하고 전 세계 기록과 비교해 보세요.', rule: '81카드 스피드런', input: '키보드 · 터치' },
        'addition': { doc: '매쓰고치 덧셈 1분 퀴즈 Lv.1 · MathCoco Play', tab: '덧셈', title: '덧셈 1분 퀴즈 · Lv.1', sub: '한 자리 덧셈을 빠르게 풀며 손글씨와 키패드로 기록을 세워 보세요.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'subtraction': { doc: '매쓰고치 뺄셈 1분 퀴즈 Lv.1 · MathCoco Play', tab: '뺄셈', title: '뺄셈 1분 퀴즈 · Lv.1', sub: '한 자리 뺄셈을 1분 동안 연속으로 풀고 주간 랭킹에 도전합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'multiplication': { doc: '매쓰고치 곱셈 1분 퀴즈 Lv.1 · MathCoco Play', tab: '곱셈', title: '곱셈 1분 퀴즈 · Lv.1', sub: '기초 구구단 콤보를 이어가며 60초 최고 점수에 도전합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'division': { doc: '매쓰고치 나눗셈 1분 퀴즈 Lv.1 · MathCoco Play', tab: '나눗셈', title: '나눗셈 1분 퀴즈 · Lv.1', sub: '구구단 역산으로 나눗셈을 빠르게 풀어 실시간 순위에 올립니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'clock': { doc: '매쓰고치 시계 읽기 Lv.1 · MathCoco Play', tab: '시계 읽기', title: '시계 읽기 1분 퀴즈 · Lv.1', sub: '아날로그 시계 정각을 한눈에 읽고 손글씨나 키패드로 답합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'time-operation': { doc: '매쓰고치 시간 연산 Lv.1 · MathCoco Play', tab: '시간 연산', title: '시간 연산 1분 퀴즈 · Lv.1', sub: '기준 시각에서 몇 시간 전·후의 시각을 머릿속으로 계산합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'time-duration': { doc: '매쓰고치 흐른 시간 Lv.1 · MathCoco Play', tab: '흐른 시간', title: '흐른 시간 1분 퀴즈 · Lv.1', sub: '두 시각 사이에 몇 시간이 흘렀는지 정확하게 계산합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'calendar-find': { doc: '매쓰고치 달력 찾기 Lv.1 · MathCoco Play', tab: '달력 찾기', title: '달력 찾기 1분 퀴즈 · Lv.1', sub: '달력에서 며칠 전·후 날짜를 직접 터치해 요일과 날짜 감각을 익힙니다.', rule: '60초 퀴즈 · Lv.1', input: '달력 터치' },
        'calendar-calc': { doc: '매쓰고치 날짜 계산 Lv.1 · MathCoco Play', tab: '날짜 계산', title: '날짜 계산 1분 퀴즈 · Lv.1', sub: '기준일에서 며칠 뒤·전 날짜를 암산해 손글씨나 키패드로 답합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'calendar-period': { doc: '매쓰고치 기간 계산 Lv.1 · MathCoco Play', tab: '기간 계산', title: '기간 계산 1분 퀴즈 · Lv.1', sub: '두 날짜 사이의 기간 일수를 60초 안에 빠르고 정확하게 구합니다.', rule: '60초 퀴즈 · Lv.1', input: '손글씨 · 키패드' },
        'shape-count': { doc: '매쓰고치 도형 세기 Lv.1 · MathCoco Play', tab: '도형 세기', title: '도형 세기 1분 퀴즈 · Lv.1', sub: '도형 위에 직접 선을 그어 표시하며 숨은 삼각형과 사각형을 셉니다.', rule: '60초 퀴즈 · Lv.1', input: '자유 메모 · 키패드 · 손글씨' },
        'stacking-cubes': { doc: '매쓰고치 쌓기나무 Lv.2 · MathCoco Play', tab: '쌓기나무 Lv.2', title: '쌓기나무 1분 퀴즈 · Lv.2', sub: '보이지 않는 1층 블록까지 입체로 추론해 전체 쌓기나무 개수를 맞힙니다.', rule: '60초 퀴즈 · Lv.2', input: '키패드 · 키보드 · 손글씨' },
        'triview': { doc: '매쓰고치 삼면도 3D 쌓기 Lv.1 · MathCoco Play', tab: '삼면도', title: '삼면도 3D 쌓기 · Lv.1', sub: '위·앞·옆 모양을 보고 3D 격자 위에 블록을 직접 쌓아 맞힙니다.', rule: '60초 퀴즈 · Lv.1', input: '3D 직접 쌓기' }
      }
    },
    en: {
      brand: 'MathCoco Play',
      badge: 'FREE WEB PLAY · LIVE RANKING',
      homeBtn: 'Home',
      bgmOn: 'BGM On',
      bgmOff: 'BGM Off',
      cat: { 'number-sense': 'Numbers (3)', arithmetic: 'Arithmetic (7)', time: 'Time & Cal (6)', geometry: 'Geometry (4)' },
      startCta: 'Start Quiz',
      startTaste20sCta: 'Start 20s Preview',
      startFlashAnzanCta: 'Start 5-Problem Flash',
      startReady: 'Cached · Instant Start',
      startWarming: 'Caching engine',
      launching: 'Opening quiz...',
      fullRankingBtn: 'Full Board',
      weeklyTop5: 'Weekly TOP 5',
      playersFmt: '{n} players',
      loadingRanking: 'Loading live rankings...',
      emptyRanking: 'Be the first to set a score this week.',
      rerollBtn: 'Reroll Alias',
      rankingOn: 'Ranking ON',
      rankingOff: 'Ranking OFF',
      myBestFmt: 'Best {v}',
      scoreSuffix: 'pt',
      noLoginNote: 'Zero login, zero personal data. Kids-safe anonymous leaderboard.',
      modalTitle: 'Live Global Leaderboard',
      periodWeek: 'This Week',
      periodAll: 'All Time',
      boardAll: 'Overall',
      closeBtn: 'Close',
      youBadge: 'YOU',
      outroTitle: 'Try All 24 MathCoco Units Free for 7 Days',
      outroSub: '13-Level Flash Anzan · 6 3D Geometry Labs · 20 Quizzes · Vector PDFs · 4K Observatory',
      outroReplay: 'Play Again',
      outroBackHub: 'Choose Another Quiz',
      outroCompleteLabel: 'Run Complete',
      outroStoreHint: 'Continue all 92+ levels offline in the MathCoco app.',
      outroFooter: '7-day free trial · Ad-free kids math app',
      correctWrongFmt: '{c} correct · {w} wrong · max combo {k}',
      rankFmt: 'Weekly Rank #{r} / {t}',
      features: [
        { title: '13-Level Flash Anzan', desc: '1 to 5-digit mental math with Lv.13 exam mode' },
        { title: '6 3D Geometry Labs', desc: 'Tangram, Stacking Cubes, Tri-View, Shape Counting, Fractals' },
        { title: '20 Quizzes & Vector PDFs', desc: '105 structured levels with printable red-pen keys' },
        { title: 'Parent Voice & BLE Share', desc: 'Recorded parent cheers and offline mission sharing' },
        { title: '4K Observatory & Pets', desc: 'Explore the solar system and evolve math pets' }
      ],
      modes: {
        'number-counting': { doc: 'MathCoco Number Counting Lv.1 · Live Ranking', tab: 'Counting', title: 'Number Counting · Lv.1', sub: 'Count visual 0-9 objects and write the numeral directly on the large handwriting pad.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keyboard' },
        'pair-pop': { doc: 'MathCoco Make-10 Pair Pop 20s Preview · Live Ranking', tab: 'Pair Pop', title: 'Make-10 Pair Pop · 20s Preview', sub: 'Tap pairs that add up to 10 across colorful waves in a brisk 20-second arcade preview.', rule: '20s Preview', input: 'Tile Tap' },
        'order-counting': { doc: 'MathCoco Order Counting 20s Preview · Live Ranking', tab: 'Order Count', title: 'Order Counting · 20s Preview', sub: 'Break numbered tiles from smallest to largest in a crisp 20-second rhythm preview.', rule: '20s Preview', input: 'Tile Tap' },
        'number-bonds': { doc: 'MathCoco Number Bonds Lv.1 · Live Ranking', tab: 'Num Bonds', title: 'Number Bonds · Lv.1', sub: 'Lasso and merge droplets to build sums visually and sharpen early addition intuition.', rule: '60s Quiz · Lv.1', input: 'Lasso Drag' },
        'flash-anzan': { doc: 'MathCoco Flash Anzan Lv.1 (5 Problems) · Live Ranking', tab: 'Flash Anzan', title: 'Flash Anzan · Lv.1 (5 Problems)', sub: 'Add 3 flashing 1-digit numbers mentally on an imagined abacus and write your answers.', rule: 'Lv.1 · 5 Problems', input: 'Handwriting · Keyboard' },
        'free-shape-count': { doc: 'MathCoco Free Shape Counting Lv.1 · Live Ranking', tab: 'Free Shapes', title: 'Free Shape Counting · Lv.1', sub: 'Sketch directly on asymmetric split figures to find every hidden triangle and quadrilateral.', rule: '60s Quiz · Lv.1', input: 'Sketch · Keypad · Ink' },
        'mul-flashcard': { doc: 'MathCoco 81-Card Multiplication · Live Ranking', tab: '81 Cards', title: '81-Card Multiplication', sub: 'Clear 1×1 through 9×9 as fast as you can and rank globally.', rule: '81-Card SpeedRun', input: 'Keyboard · Touch' },
        'addition': { doc: 'MathCoco Addition Lv.1 · Live Ranking', tab: 'Addition', title: 'Addition Quiz · Lv.1', sub: 'Solve single-digit addition at speed with handwriting or keypad.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'subtraction': { doc: 'MathCoco Subtraction Lv.1 · Live Ranking', tab: 'Subtraction', title: 'Subtraction Quiz · Lv.1', sub: 'Build clean subtraction combos in 60 seconds and climb the board.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'multiplication': { doc: 'MathCoco Multiplication Lv.1 · Live Ranking', tab: 'Multiply', title: 'Multiplication Quiz · Lv.1', sub: 'Chain times-table answers in 60s via handwriting or keypad.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'division': { doc: 'MathCoco Division Lv.1 · Live Ranking', tab: 'Division', title: 'Division Quiz · Lv.1', sub: 'Practice fast inverse times-table division in 60 seconds.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'clock': { doc: 'MathCoco Clock Reading Lv.1 · Live Ranking', tab: 'Clock', title: 'Clock Reading · Lv.1', sub: 'Read analog o-clock faces at a glance with handwriting or keypad.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'time-operation': { doc: 'MathCoco Time Operations Lv.1 · Live Ranking', tab: 'Time Math', title: 'Time Operations · Lv.1', sub: 'Add and subtract hours mentally to sharpen clock sense.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'time-duration': { doc: 'MathCoco Elapsed Time Lv.1 · Live Ranking', tab: 'Duration', title: 'Elapsed Time · Lv.1', sub: 'Find how many hours passed between two clocks in 60 seconds.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'calendar-find': { doc: 'MathCoco Calendar Find Lv.1 · Live Ranking', tab: 'Find Date', title: 'Calendar Find · Lv.1', sub: 'Tap the target date directly on the monthly calendar grid.', rule: '60s Quiz · Lv.1', input: 'Calendar Tap' },
        'calendar-calc': { doc: 'MathCoco Date Calc Lv.1 · Live Ranking', tab: 'Date Calc', title: 'Date Calculation · Lv.1', sub: 'Calculate dates before and after a reference day in 60 seconds.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'calendar-period': { doc: 'MathCoco Calendar Period Lv.1 · Live Ranking', tab: 'Period', title: 'Calendar Period · Lv.1', sub: 'Count exact days between two calendar dates accurately.', rule: '60s Quiz · Lv.1', input: 'Handwriting · Keypad' },
        'shape-count': { doc: 'MathCoco Shape Counting Lv.1 · Live Ranking', tab: 'Shapes', title: 'Shape Counting · Lv.1', sub: 'Sketch directly on the figure to mark and count hidden shapes.', rule: '60s Quiz · Lv.1', input: 'Sketch · Keypad · Ink' },
        'stacking-cubes': { doc: 'MathCoco Stacking Cubes Lv.2 · Live Ranking', tab: 'Cubes Lv.2', title: 'Stacking Cubes · Lv.2', sub: 'Count visible and hidden 3D blocks underneath in 60 seconds.', rule: '60s Quiz · Lv.2', input: 'Keypad · Keyboard · Ink' },
        'triview': { doc: 'MathCoco Tri-View 3D Build Lv.1 · Live Ranking', tab: 'Tri-View', title: 'Tri-View 3D Build · Lv.1', sub: 'Read Top, Front, and Side views and stack 3D cubes on the grid.', rule: '60s Quiz · Lv.1', input: '3D Block Build' }
      }
    },
    ja: {
      brand: 'マスココ プレイ',
      badge: '無料体験 · 世界ランキング',
      homeBtn: 'ホーム',
      bgmOn: 'BGM ON',
      bgmOff: 'BGM OFF',
      cat: { 'number-sense': 'かず探検 (3)', arithmetic: '計算 (7)', time: '時計・暦 (6)', geometry: '図形・3D (4)' },
      startCta: 'クイズを始める',
      startTaste20sCta: '20秒おためし開始',
      startFlashAnzanCta: '暗算5問をスタート',
      startReady: '準備完了 · すぐ開始',
      startWarming: 'キャッシュ中',
      launching: 'クイズ画面を開いています...',
      fullRankingBtn: '全ランキング',
      weeklyTop5: '今週の TOP 5',
      playersFmt: '{n}人参加',
      loadingRanking: 'ランキングを読み込み中...',
      emptyRanking: '今週最初の記録をつくってみましょう。',
      rerollBtn: '名前を変更',
      rankingOn: 'ランキング ON',
      rankingOff: 'ランキング OFF',
      myBestFmt: 'ベスト {v}',
      scoreSuffix: '点',
      noLoginNote: 'ログイン・個人情報不要の安全な匿名ランキングです。',
      modalTitle: '世界リアルタイムランキング',
      periodWeek: '今週',
      periodAll: '全期間',
      boardAll: '総合',
      closeBtn: '閉じる',
      youBadge: '自分',
      outroTitle: 'マスココアプリで全24単元を7日間無料体験',
      outroSub: 'フラッシュ暗算13段階 · 3D図形6種 · 20種クイズ · 印刷PDF · 4K天文台',
      outroReplay: 'もう一回',
      outroBackHub: '別のクイズを選ぶ',
      outroCompleteLabel: 'チャレンジ完了',
      outroStoreHint: 'アプリでは全92レベルをオフラインで続けられます。',
      outroFooter: '7日間無料トライアル · 広告なしの安心算数アプリ',
      correctWrongFmt: '正解 {c} · ミス {w} · 最大コンボ {k}',
      rankFmt: '今週 {r}位 / {t}人',
      features: [
        { title: 'フラッシュ暗算 13段階', desc: '1〜5桁暗算と大会レベル Lv.13 対策' },
        { title: '3D図形ラボ 6種', desc: 'タングラム・積み木・三面図・図形数え・フラクタル' },
        { title: '20種クイズ＆印刷PDF', desc: '105段階の体系レベルと赤ペン解答プリント' },
        { title: '親の声応援・BLE共有', desc: '録音ボイス応援とオフライン課題シェア' },
        { title: '4K天文台・ペット育成', desc: 'ごほうびで太陽系を探検しペットを育成' }
      ],
      modes: {
        'number-counting': { doc: 'マスココ かずかぞえ Lv.1 · 世界ランキング', tab: 'かずかぞえ', title: 'かずかぞえ 1分クイズ · Lv.1', sub: '具体物を見て0〜9の数をかぞえ、大きな手書き枠に数字を書いて答えます。', rule: '60秒クイズ · Lv.1', input: '手書き・キーボード' },
        'pair-pop': { doc: 'マスココ 10のペア消し 20秒おためし · 世界ランキング', tab: '10のペア', title: '10のペア消し · 20秒おためし', sub: 'たして10になるペアを次々タップして20秒間でコンボをつなげます。', rule: '20秒おためし', input: 'タイルタップ' },
        'order-counting': { doc: 'マスココ じゅんばん数え 20秒おためし · 世界ランキング', tab: 'じゅんばん', title: 'じゅんばん数え · 20秒おためし', sub: '小さい数から順番にタイルを割っていく20秒間のリズム数感ゲームです。', rule: '20秒おためし', input: 'タイルタップ' },
        'number-bonds': { doc: 'マスココ いくつといくつ Lv.1 · 世界ランキング', tab: 'いくつといくつ', title: 'いくつといくつ 1分クイズ · Lv.1', sub: 'しずくをなぞって合わせて数の合成を直感的に身につける1分クイズです。', rule: '60秒クイズ · Lv.1', input: 'なぞり操作' },
        'flash-anzan': { doc: 'マスココ フラッシュ暗算 Lv.1 (5問) · 世界ランキング', tab: 'フラッシュ暗算', title: 'フラッシュ暗算 · Lv.1（5問）', sub: '画面に光る1けたの数字3つを頭の中のそろばんでたして手書きで答えます。', rule: 'Lv.1 · 5問', input: '手書き・キーボード' },
        'free-shape-count': { doc: 'マスココ 自由図形数え Lv.1 · 世界ランキング', tab: '自由図形', title: '自由図形数え 1分クイズ · Lv.1', sub: '非対称に分割された図形にメモを書きながら隠れた三角形や四角形を数えます。', rule: '60秒クイズ · Lv.1', input: '自由メモ・キーパッド・手書き' },
        'mul-flashcard': { doc: 'マスココ 九九81フラッシュカード · 世界ランキング', tab: '九九81枚', title: '九九 81フラッシュカード', sub: '1×1〜9×9の全81問をスピード攻略して世界タイムを競います。', rule: '81枚スピードラン', input: 'キーボード・タッチ' },
        'addition': { doc: 'マスココ たし算 1分クイズ Lv.1 · 世界ランキング', tab: 'たし算', title: 'たし算 1分クイズ · Lv.1', sub: '1けたのたし算を手書きやキーパッドでテンポよく解きます。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'subtraction': { doc: 'マスココ ひき算 1分クイズ Lv.1 · 世界ランキング', tab: 'ひき算', title: 'ひき算 1分クイズ · Lv.1', sub: '1けたのひき算を1分間連続で解き、週間ランキングに挑戦します。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'multiplication': { doc: 'マスココ かけ算 1分クイズ Lv.1 · 世界ランキング', tab: 'かけ算', title: 'かけ算 1分クイズ · Lv.1', sub: '基礎九九を60秒間で連続解答してベストスコアを狙います。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'division': { doc: 'マスココ わり算 1分クイズ Lv.1 · 世界ランキング', tab: 'わり算', title: 'わり算 1分クイズ · Lv.1', sub: '九九の逆算でわり算を素早く解いてランキングに登録します。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'clock': { doc: 'マスココ 時計読み Lv.1 · 世界ランキング', tab: '時計読み', title: '時計読み 1分クイズ · Lv.1', sub: 'アナログ時計のちょうど何時を素早く読み取り解答します。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'time-operation': { doc: 'マスココ 時刻計算 Lv.1 · 世界ランキング', tab: '時刻計算', title: '時刻計算 1分クイズ · Lv.1', sub: '何時間前・後の時刻を頭の中で素早く計算します。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'time-duration': { doc: 'マスココ 経過時間 Lv.1 · 世界ランキング', tab: '経過時間', title: '経過時間 1分クイズ · Lv.1', sub: '2つの時刻のあいだに何時間たっているかを計算します。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'calendar-find': { doc: 'マスココ カレンダー探し Lv.1 · 世界ランキング', tab: 'カレンダー', title: 'カレンダー探し · Lv.1', sub: 'カレンダー上の目的の日付をタッチして曜日と日付の感覚を育てます。', rule: '60秒クイズ · Lv.1', input: 'カレンダータッチ' },
        'calendar-calc': { doc: 'マスココ 日付計算 Lv.1 · 世界ランキング', tab: '日付計算', title: '日付計算 1分クイズ · Lv.1', sub: '基準日から何日後・何日前の日付を素早く計算します。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'calendar-period': { doc: 'マスココ 期間計算 Lv.1 · 世界ランキング', tab: '期間計算', title: '期間計算 1分クイズ · Lv.1', sub: '2つの日付のあいだの日数を60秒間で正確に求めます。', rule: '60秒クイズ · Lv.1', input: '手書き・キーパッド' },
        'shape-count': { doc: 'マスココ 図形数え Lv.1 · 世界ランキング', tab: '図形数え', title: '図形数え 1分クイズ · Lv.1', sub: '図形に直接メモを書き込みながら重なった三角形や四角形を数えます。', rule: '60秒クイズ · Lv.1', input: '自由メモ・キーパッド・手書き' },
        'stacking-cubes': { doc: 'マスココ 積み木数え Lv.2 · 世界ランキング', tab: '積み木 Lv.2', title: '積み木数え 1分クイズ · Lv.2', sub: '見えない1段目のブロックまで立体的に推理して合計数を当てます。', rule: '60秒クイズ · Lv.2', input: 'キーパッド・キーボード・手書き' },
        'triview': { doc: 'マスココ 三面図 3D組み立て Lv.1 · 世界ランキング', tab: '三面図', title: '三面図 3D組み立て · Lv.1', sub: '上・前・横の図を見て3Dグリッド上にブロックを直接積み上げます。', rule: '60秒クイズ · Lv.1', input: '3Dブロック積み' }
      }
    },
    'zh-tw': {
      brand: 'MathCoco Play',
      badge: '免費體驗 · 全球即時排行',
      homeBtn: '首頁',
      bgmOn: '音樂開',
      bgmOff: '音樂關',
      cat: { 'number-sense': '數感探索 (3)', arithmetic: '運算 (7)', time: '時間月曆 (6)', geometry: '幾何 3D (4)' },
      startCta: '開始測驗',
      startTaste20sCta: '開始 20 秒試玩',
      startFlashAnzanCta: '開始 5 題閃電心算',
      startReady: '已快取 · 立即開始',
      startWarming: '背景快取中',
      launching: '正在開啟測驗...',
      fullRankingBtn: '完整排行',
      weeklyTop5: '本週 TOP 5',
      playersFmt: '{n}人參與',
      loadingRanking: '正在載入排行榜...',
      emptyRanking: '成為本週第一位留下紀錄的玩家。',
      rerollBtn: '更換暱稱',
      rankingOn: '排行登錄 ON',
      rankingOff: '排行登錄 OFF',
      myBestFmt: '最佳 {v}',
      scoreSuffix: '分',
      noLoginNote: '免登入、不蒐集個人資料的兒童安全匿名排行榜。',
      modalTitle: '全球即時排行榜',
      periodWeek: '本週',
      periodAll: '全時期',
      boardAll: '綜合',
      closeBtn: '關閉',
      youBadge: '我',
      outroTitle: '下載 MathCoco App 免費試用 7 天全部 24 單元',
      outroSub: '13級珠心算閃卡 · 6大3D幾何 · 20款測驗 · 向量PDF試卷 · 4K天文台',
      outroReplay: '再挑戰一次',
      outroBackHub: '選擇其他測驗',
      outroCompleteLabel: '挑戰完成',
      outroStoreHint: '在 App 中離線暢玩全部 92 個以上關卡。',
      outroFooter: '7天免費試用 · 零廣告兒童數學 App',
      correctWrongFmt: '答對 {c} · 答錯 {w} · 最高連擊 {k}',
      rankFmt: '本週第 {r} 名 / 共 {t} 人',
      features: [
        { title: '13 級珠心算閃卡', desc: '1~5 位數閃卡心算與大賽級 Lv.13 訓練' },
        { title: '3D 幾何 6 大單元', desc: '七巧板、積木、三視圖、圖形計數與碎形' },
        { title: '20 款測驗與向量 PDF', desc: '105 關分級訓練與紅筆詳解列印試卷' },
        { title: '爸媽語音與藍牙分享', desc: '錄音加油鼓勵與離線任務傳輸' },
        { title: '4K 天文台與寵物成長', desc: '用學習獎勵探索太陽系並培育寵物' }
      ],
      modes: {
        'number-counting': { doc: 'MathCoco 數數 1分鐘挑戰 Lv.1 · 全球即時排行', tab: '數數', title: '數數 1分鐘挑戰 · Lv.1', sub: '透過教具與具體物數出 0~9 數量，並在超大書寫框直接手寫作答。', rule: '60秒競速 · Lv.1', input: '手寫・鍵盤' },
        'pair-pop': { doc: 'MathCoco 湊10好朋友 20秒試玩 · 全球即時排行', tab: '湊10消消樂', title: '湊10好朋友 · 20秒試玩', sub: '在 20 秒內快速點選相加為 10 的數字配對，感受爽快連擊節奏。', rule: '20秒試玩', input: '方塊點選' },
        'order-counting': { doc: 'MathCoco 照順序數 20秒試玩 · 全球即時排行', tab: '照順序數', title: '照順序數 · 20秒試玩', sub: '由小到大依序點破數字方塊，在 20 秒內鍛鍊數序感與反應力。', rule: '20秒試玩', input: '方塊點選' },
        'number-bonds': { doc: 'MathCoco 分與合 1分鐘挑戰 Lv.1 · 全球即時排行', tab: '分與合', title: '分與合 1分鐘挑戰 · Lv.1', sub: '用套索把水滴合起來湊出總數，直覺建立數的合成概念。', rule: '60秒競速 · Lv.1', input: '套索拖曳' },
        'flash-anzan': { doc: 'MathCoco 閃電珠心算 Lv.1 (5題) · 全球即時排行', tab: '閃電珠心算', title: '閃電珠心算 · Lv.1（5題）', sub: '記住閃現的 3 個個位數並用心算珠盤相加，完成 5 題即刻參加排行。', rule: 'Lv.1 · 5題', input: '手寫・鍵盤' },
        'free-shape-count': { doc: 'MathCoco 自由數圖形 Lv.1 · 全球即時排行', tab: '自由數圖形', title: '自由數圖形 1分鐘挑戰 · Lv.1', sub: '在非對稱分割圖形上畫記號，找出所有重疊與隱藏的多邊形。', rule: '60秒競速 · Lv.1', input: '自由畫記・按鍵・手寫' },
        'mul-flashcard': { doc: 'MathCoco 九九81張閃卡 · 全球即時排行', tab: '九九81張', title: '九九 81張閃卡競速', sub: '一口氣完成 1×1 到 9×9 全部 81 題並與全球玩家比拚速度。', rule: '81張極速挑戰', input: '鍵盤・觸控' },
        'addition': { doc: 'MathCoco 加法 1分鐘挑戰 Lv.1 · 全球即時排行', tab: '加法', title: '加法 1分鐘挑戰 · Lv.1', sub: '使用手寫或按鍵快速心算一位數加法，挑戰全球排行。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'subtraction': { doc: 'MathCoco 減法 1分鐘挑戰 Lv.1 · 全球即時排行', tab: '減法', title: '減法 1分鐘挑戰 · Lv.1', sub: '60 秒連續完成一位數減法，刷新本週最佳紀錄。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'multiplication': { doc: 'MathCoco 乘法 1分鐘挑戰 Lv.1 · 全球即時排行', tab: '乘法', title: '乘法 1分鐘挑戰 · Lv.1', sub: '在 60 秒內連續答對基礎九九乘法，累積高分連擊。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'division': { doc: 'MathCoco 除法 1分鐘挑戰 Lv.1 · 全球即時排行', tab: '除法', title: '除法 1分鐘挑戰 · Lv.1', sub: '運用乘法口訣快速反推除法答案，挑戰即時排行榜。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'clock': { doc: 'MathCoco 認時鐘 Lv.1 · 全球即時排行', tab: '認時鐘', title: '認時鐘 1分鐘挑戰 · Lv.1', sub: '一眼讀出指針時鐘整點時間，以手寫或按鍵作答。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'time-operation': { doc: 'MathCoco 時間加減 Lv.1 · 全球即時排行', tab: '時間加減', title: '時間加減 1分鐘挑戰 · Lv.1', sub: '心算幾小時前後的時刻，鍛鍊時間感與計算速度。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'time-duration': { doc: 'MathCoco 經過時間 Lv.1 · 全球即時排行', tab: '經過時間', title: '經過時間 1分鐘挑戰 · Lv.1', sub: '算出兩個時刻之間經過了幾小時，連續答對衝高分。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'calendar-find': { doc: 'MathCoco 找日期 Lv.1 · 全球即時排行', tab: '找日期', title: '月曆找日期 · Lv.1', sub: '在月曆上直接點擊正確日期，熟悉星期與日期排列。', rule: '60秒競速 · Lv.1', input: '月曆點擊' },
        'calendar-calc': { doc: 'MathCoco 日期計算 Lv.1 · 全球即時排行', tab: '日期計算', title: '日期計算 1分鐘挑戰 · Lv.1', sub: '快速推算基準日前後幾天的日期，手寫或按鍵作答。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'calendar-period': { doc: 'MathCoco 天數計算 Lv.1 · 全球即時排行', tab: '天數計算', title: '天數計算 1分鐘挑戰 · Lv.1', sub: '準確算出兩個日期之間相差幾天，挑戰 60 秒限時賽。', rule: '60秒競速 · Lv.1', input: '手寫・按鍵' },
        'shape-count': { doc: 'MathCoco 數圖形 Lv.1 · 全球即時排行', tab: '數圖形', title: '數圖形 1分鐘挑戰 · Lv.1', sub: '直接在圖形上畫記號計數，找出隱藏的三角形與四邊形。', rule: '60秒競速 · Lv.1', input: '自由畫記・按鍵・手寫' },
        'stacking-cubes': { doc: 'MathCoco 數積木 Lv.2 · 全球即時排行', tab: '積木 Lv.2', title: '數積木 1分鐘挑戰 · Lv.2', sub: '連底層隱藏方塊一起立體推算，數出正確積木總數。', rule: '60秒競速 · Lv.2', input: '按鍵・鍵盤・手寫' },
        'triview': { doc: 'MathCoco 三視圖 3D 拼搭 Lv.1 · 全球即時排行', tab: '三視圖', title: '三視圖 3D 拼搭 · Lv.1', sub: '看懂上、前、側面圖並在 3D 格線上親手堆疊出正確積木。', rule: '60秒競速 · Lv.1', input: '3D 親手堆疊' }
      }
    },
    'zh-cn': {
      brand: 'MathCoco Play',
      badge: '免费体验 · 全球实时排行',
      homeBtn: '首页',
      bgmOn: '音乐开',
      bgmOff: '音乐关',
      cat: { 'number-sense': '数感探索 (3)', arithmetic: '运算 (7)', time: '时间日历 (6)', geometry: '几何 3D (4)' },
      startCta: '开始测验',
      startTaste20sCta: '开始 20 秒试玩',
      startFlashAnzanCta: '开始 5 题闪电心算',
      startReady: '已缓存 · 立即开始',
      startWarming: '后台缓存中',
      launching: '正在打开测验...',
      fullRankingBtn: '完整排行',
      weeklyTop5: '本周 TOP 5',
      playersFmt: '{n}人参与',
      loadingRanking: '正在加载排行榜...',
      emptyRanking: '成为本周第一位留下记录的玩家。',
      rerollBtn: '更换昵称',
      rankingOn: '排行登录 ON',
      rankingOff: '排行登录 OFF',
      myBestFmt: '最佳 {v}',
      scoreSuffix: '分',
      noLoginNote: '免登录、不收集个人信息的儿童安全匿名排行榜。',
      modalTitle: '全球实时排行榜',
      periodWeek: '本周',
      periodAll: '全时期',
      boardAll: '综合',
      closeBtn: '关闭',
      youBadge: '我',
      outroTitle: '下载 MathCoco App 免费试用 7 天全部 24 单元',
      outroSub: '13级珠心算闪卡 · 6大3D几何 · 20款测验 · 矢量PDF试卷 · 4K天文台',
      outroReplay: '再挑战一次',
      outroBackHub: '选择其他测验',
      outroCompleteLabel: '挑战完成',
      outroStoreHint: '在 App 中离线畅玩全部 92 个以上关卡。',
      outroFooter: '7天免费试用 · 无广告儿童数学 App',
      correctWrongFmt: '答对 {c} · 答错 {w} · 最高连击 {k}',
      rankFmt: '本周第 {r} 名 / 共 {t} 人',
      features: [
        { title: '13 级珠心算闪卡', desc: '1~5 位数闪卡心算与大赛级 Lv.13 训练' },
        { title: '3D 几何 6 大单元', desc: '七巧板、积木、三视图、图形计数与分形' },
        { title: '20 款测验与矢量 PDF', desc: '105 关分级训练与红笔详解打印试卷' },
        { title: '爸妈语音与蓝牙分享', desc: '录音加油鼓励与离线任务传输' },
        { title: '4K 天文台与宠物成长', desc: '用学习奖励探索太阳系并培育宠物' }
      ],
      modes: {
        'number-counting': { doc: 'MathCoco 数数 1分钟挑战 Lv.1 · 全球实时排行', tab: '数数', title: '数数 1分钟挑战 · Lv.1', sub: '通过教具与具体物数出 0~9 数量，并在超大书写框直接手写作答。', rule: '60秒竞速 · Lv.1', input: '手写・键盘' },
        'pair-pop': { doc: 'MathCoco 凑10好朋友 20秒试玩 · 全球实时排行', tab: '凑10消消乐', title: '凑10好朋友 · 20秒试玩', sub: '在 20 秒内快速点选相加为 10 的数字配对，体验畅快连击节奏。', rule: '20秒试玩', input: '方块点选' },
        'order-counting': { doc: 'MathCoco 按顺序数 20秒试玩 · 全球实时排行', tab: '按顺序数', title: '按顺序数 · 20秒试玩', sub: '由小到大依次点破数字方块，在 20 秒内锻炼数序感与反应力。', rule: '20秒试玩', input: '方块点选' },
        'number-bonds': { doc: 'MathCoco 分与合 1分钟挑战 Lv.1 · 全球实时排行', tab: '分与合', title: '分与合 1分钟挑战 · Lv.1', sub: '用套索把水滴合起来凑出总数，直观建立数的合成概念。', rule: '60秒竞速 · Lv.1', input: '套索拖拽' },
        'flash-anzan': { doc: 'MathCoco 闪电珠心算 Lv.1 (5题) · 全球实时排行', tab: '闪电珠心算', title: '闪电珠心算 · Lv.1（5题）', sub: '记住闪现的 3 个个位数并用心算珠盘相加，完成 5 题即可参与排行。', rule: 'Lv.1 · 5题', input: '手写・键盘' },
        'free-shape-count': { doc: 'MathCoco 自由数图形 Lv.1 · 全球实时排行', tab: '自由数图形', title: '自由数图形 1分钟挑战 · Lv.1', sub: '在非对称分割图形上画记号，找出所有重叠与隐藏的多边形。', rule: '60秒竞速 · Lv.1', input: '自由画记・按键・手写' },
        'mul-flashcard': { doc: 'MathCoco 九九81张闪卡 · 全球实时排行', tab: '九九81张', title: '九九 81张闪卡竞速', sub: '一口气完成 1×1 到 9×9 全部 81 题并与全球玩家比拼速度。', rule: '81张极速挑战', input: '键盘・触控' },
        'addition': { doc: 'MathCoco 加法 1分钟挑战 Lv.1 · 全球实时排行', tab: '加法', title: '加法 1分钟挑战 · Lv.1', sub: '使用手写或按键快速口算一位数加法，挑战全球排行。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'subtraction': { doc: 'MathCoco 减法 1分钟挑战 Lv.1 · 全球实时排行', tab: '减法', title: '减法 1分钟挑战 · Lv.1', sub: '60 秒连续完成一位数减法，刷新本周最佳记录。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'multiplication': { doc: 'MathCoco 乘法 1分钟挑战 Lv.1 · 全球实时排行', tab: '乘法', title: '乘法 1分钟挑战 · Lv.1', sub: '在 60 秒内连续答对基础九九乘法，累积高分连击。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'division': { doc: 'MathCoco 除法 1分钟挑战 Lv.1 · 全球实时排行', tab: '除法', title: '除法 1分钟挑战 · Lv.1', sub: '运用乘法口诀快速反推除法答案，挑战实时排行榜。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'clock': { doc: 'MathCoco 认时钟 Lv.1 · 全球实时排行', tab: '认时钟', title: '认时钟 1分钟挑战 · Lv.1', sub: '一眼读出指针时钟整点时间，以手写或按键作答。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'time-operation': { doc: 'MathCoco 时间加减 Lv.1 · 全球实时排行', tab: '时间加减', title: '时间加减 1分钟挑战 · Lv.1', sub: '心算几小时前后的时刻，锻炼时间感与计算速度。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'time-duration': { doc: 'MathCoco 经过时间 Lv.1 · 全球实时排行', tab: '经过时间', title: '经过时间 1分钟挑战 · Lv.1', sub: '算出两个时刻之间经过了几小时，连续答对冲高分。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'calendar-find': { doc: 'MathCoco 找日期 Lv.1 · 全球实时排行', tab: '找日期', title: '日历找日期 · Lv.1', sub: '在日历上直接点击正确日期，熟悉星期与日期排列。', rule: '60秒竞速 · Lv.1', input: '日历点击' },
        'calendar-calc': { doc: 'MathCoco 日期计算 Lv.1 · 全球实时排行', tab: '日期计算', title: '日期计算 1分钟挑战 · Lv.1', sub: '快速推算基准日前后几天的日期，手写或按键作答。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'calendar-period': { doc: 'MathCoco 天数计算 Lv.1 · 全球实时排行', tab: '天数计算', title: '天数计算 1分钟挑战 · Lv.1', sub: '准确算出两个日期之间相差几天，挑战 60 秒限时赛。', rule: '60秒竞速 · Lv.1', input: '手写・按键' },
        'shape-count': { doc: 'MathCoco 数图形 Lv.1 · 全球实时排行', tab: '数图形', title: '数图形 1分钟挑战 · Lv.1', sub: '直接在图形上画记号计数，找出隐藏的三角形与四边形。', rule: '60秒竞速 · Lv.1', input: '自由画记・按键・手写' },
        'stacking-cubes': { doc: 'MathCoco 数积木 Lv.2 · 全球实时排行', tab: '积木 Lv.2', title: '数积木 1分钟挑战 · Lv.2', sub: '连底层隐藏方块一起立体推算，数出正确积木总数。', rule: '60秒竞速 · Lv.2', input: '按键・键盘・手写' },
        'triview': { doc: 'MathCoco 三视图 3D 拼搭 Lv.1 · 全球实时排行', tab: '三视图', title: '三视图 3D 拼搭 · Lv.1', sub: '看懂上、前、侧面图并在 3D 格线上亲手堆叠出正确积木。', rule: '60秒竞速 · Lv.1', input: '3D 亲手堆叠' }
      }
    }
  };

  function normalizeLangKey(raw) {
    const t = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
    if (t === 'kr' || t.startsWith('ko')) return 'ko';
    if (t === 'jp' || t.startsWith('ja')) return 'ja';
    if (t === 'tw' || t === 'hk' || t.startsWith('zh-tw') || t.startsWith('zh-hk') || t.startsWith('zh-mo') || t.includes('hant')) return 'zh-tw';
    if (t === 'cn' || t.startsWith('zh')) return 'zh-cn';
    if (t.startsWith('en')) return 'en';
    return 'ko';
  }

  function normalizeModeSlug(raw) {
    const clean = String(raw || '').trim().toLowerCase().replace(/_/g, '-');
    if (MODE_BY_SLUG[clean]) return clean;
    if (MODE_ALIASES[clean]) return MODE_ALIASES[clean];
    return 'mul-flashcard';
  }

  function isValidAliasCode(code) {
    return /^A(0[0-9]|1[0-5])_N(0[0-9]|1[0-5])_([0-9]{4})$/.test(String(code || ''));
  }

  function isValidUuid(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
  }

  function generateUuidV4() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID().toLowerCase();
    }
    const bytes = new Uint8Array(16);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const h = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  function generatePlayerToken() {
    const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-';
    const bytes = new Uint8Array(40);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 40; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    let out = '';
    for (let i = 0; i < 40; i++) out += alpha[bytes[i] % alpha.length];
    return out;
  }

  function generateAliasCode() {
    const a = String(Math.floor(Math.random() * 16)).padStart(2, '0');
    const n = String(Math.floor(Math.random() * 16)).padStart(2, '0');
    const tag = String(1000 + Math.floor(Math.random() * 9000));
    return `A${a}_N${n}_${tag}`;
  }

  function formatLocalizedAlias(code, langKey) {
    const m = /^A(0[0-9]|1[0-5])_N(0[0-9]|1[0-5])_([0-9]{4})$/.exec(String(code || ''));
    if (!m) return 'Coco #0000';
    const tbl = NICKNAME_TABLES[langKey] || NICKNAME_TABLES.en;
    const a = parseInt(m[1], 10);
    const n = parseInt(m[2], 10);
    return `${tbl.adj[a]}${tbl.joiner}${tbl.noun[n]} #${m[3]}`;
  }

  function formatElapsedCompact(ms) {
    const safe = Math.max(0, Number(ms) || 0);
    const totalTenths = Math.floor(safe / 100);
    const tenths = totalTenths % 10;
    const totalSec = Math.floor(totalTenths / 10);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    if (mins > 0) return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
    return `${secs}.${tenths}s`;
  }

  function formatScoreX10(scoreX10, suffix) {
    const safe = Math.max(0, Math.round(Number(scoreX10) || 0));
    return `${Math.floor(safe / 10)}.${safe % 10}${suffix || ''}`;
  }

  function formatIntegerScore(score, suffix) {
    const safe = Math.max(0, Math.round(Number(score) || 0));
    return `${safe.toLocaleString('en-US')}${suffix || ''}`;
  }

  global.MC_PLAY_CATALOG = {
    RANKING_API_BASE,
    APP_STORE_URL,
    GOOGLE_PLAY_URL,
    PROFILE_STORAGE_KEY,
    BGM_STORAGE_KEY,
    CATEGORIES,
    MODES,
    MODE_BY_SLUG,
    LANG_META,
    UI_STRINGS,
    normalizeLangKey,
    normalizeModeSlug,
    isValidAliasCode,
    isValidUuid,
    generateUuidV4,
    generatePlayerToken,
    generateAliasCode,
    formatLocalizedAlias,
    formatElapsedCompact,
    formatScoreX10,
    formatIntegerScore
  };
})(window);
