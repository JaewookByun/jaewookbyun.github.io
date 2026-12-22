/* MathCoco 3D Mini Observatory (v2.3) — 5-Language Landing Copy Catalog
 * Plain, grounded human tone, zero decorative emojis, official Korean brand: 매쓰고치.
 */
(function (global) {
  'use strict';

  const STORE_URLS = {
    appStore: 'https://apps.apple.com/app/id6806621843',
    googlePlay: 'https://play.google.com/store/apps/details?id=com.chronolab.wooagong'
  };

  const LANGS = [
    { key: 'ko', htmlLang: 'ko', short: '한국어', label: '한국어', page: 'kr.html', home: '../../index-kr.html', playHub: '../play/kr.html' },
    { key: 'en', htmlLang: 'en', short: 'EN', label: 'English', page: 'index.html', home: '../../index.html', playHub: '../play/' },
    { key: 'ja', htmlLang: 'ja', short: '日本語', label: '日本語', page: 'jp.html', home: '../../index-jp.html', playHub: '../play/jp.html' },
    { key: 'zh-tw', htmlLang: 'zh-Hant', short: '繁體', label: '繁體中文', page: 'tw.html', home: '../../index-tw.html', playHub: '../play/tw.html' },
    { key: 'zh-cn', htmlLang: 'zh-Hans', short: '简体', label: '简体中文', page: 'cn.html', home: '../../index-cn.html', playHub: '../play/cn.html' }
  ];

  const COPY = {
    ko: {
      pageTitle: '매쓰고치 3D 미니 천문대 — 1분 우주 웹 체험 | ChronoLab',
      homeLink: '매쓰고치 홈',
      otherDemosLink: '수학 퀴즈 체험',
      badge: 'MathCoco v2.3 · 설치·로그인 없는 1분 웹 체험',
      brandTitle: '매쓰고치 3D 미니 천문대',
      headline: '실제 천문 계산과 물리 대기로 보는 3D 태양계',
      subtitle: '지구와 달을 360° 돌려보고, 100% 실제 지구 대기 산란과 명왕성·12대 주요 위성의 공전을 브라우저에서 바로 관찰해 보세요. 처음 30초는 4K 초고화질로, 이후 30초는 2K 위성 화질로 자동 전환되어 차이를 직접 비교할 수 있습니다.',
      startBtn: '1분 우주 탐험 시작하기',
      startBtnBooting: '3D 천문대 여는 중...',
      statusWarming: '3D 엔진과 4K 지구 텍스처를 미리 준비하는 중',
      statusReady: '준비 완료 · 누르면 바로 시작됩니다',
      statusSaveData: '데이터 절약 모드 · 시작 시 엔진을 불러옵니다',
      tiles: [
        {
          accent: '#38BDF8',
          title: '지구·달 360° 탐험과 Coco 찾기',
          tags: ['자유 회전·20배 줌', 'Coco 위치 추적', '지구·달 이동']
        },
        {
          accent: '#A78BFA',
          title: 'v2.3 물리 대기 · 명왕성 · 12대 위성',
          tags: ['실제 지구 대기 100%', '명왕성 기울어진 공전', '햇빛·달빛 3단계']
        },
        {
          accent: '#34D399',
          title: '30초 자동 화질 비교 (4K → 2K)',
          tags: ['0~30초 고화질 4K', '30~60초 위성 화질 2K', '실시간 달 위상']
        },
        {
          accent: '#F59E0B',
          title: '자물쇠 = 정식 앱 전용 기능',
          tags: ['비행기 모드(실제 위성사진)', '대기 밀도 0%~250%', '명왕성·9천체 방문', '1인칭 착륙·일식/월식']
        }
      ],
      satelliteNoteTitle: '정식 앱 실제 위성사진 및 표현 안내',
      satelliteNoteBody: '정식 앱에서는 실제 위성사진 기반 지구 비행 모드, 대기 밀도 조절(0%~250%), 11천체 전체 방문, 최대 55배 근접 줌과 1인칭 착륙을 지원합니다. 한 화면에서 직관적으로 관찰할 수 있도록 천체 크기·궤도 거리·재생 속도는 의도적으로 과장·압축되었으며, 천체 위치·달 위상·자전축 기울기·낮과 밤·대기 산란은 실제 천문·물리 계산을 따릅니다.',
      appStoreBtn: 'App Store',
      googlePlayBtn: 'Google Play',
      trialNote: 'iOS · Android 정식 앱 7일 무료체험 · 광고 없음',
      runnerLoadingTitle: '3D 미니 천문대 초기화 중',
      runnerLoadingSub: '잠시 후 1분 우주 탐험이 바로 시작됩니다.',
      runnerBackBtn: '안내 화면으로',
      runnerErrorTitle: '3D 천문대를 불러오지 못했습니다',
      runnerErrorSub: '네트워크 상태를 확인한 뒤 다시 시도해 주세요.',
      runnerRetryBtn: '다시 시도'
    },
    en: {
      pageTitle: 'MathCoco 3D Mini Observatory — 1-Minute Interactive Space Preview | ChronoLab',
      homeLink: 'MathCoco Home',
      otherDemosLink: 'Math Quiz Demos',
      badge: 'MathCoco v2.3 · 1-Minute Web Preview (No Install)',
      brandTitle: 'MathCoco 3D Mini Observatory',
      headline: 'Interactive 3D Solar System with Physical Atmosphere',
      subtitle: 'Spin Earth and the Moon 360°, inspect true 100% physical Earth atmospheric scattering, and watch Pluto and 12 major moons orbit in real time. The preview runs in Ultra 4K for the first 30 seconds, then switches to 2K Satellite quality for direct comparison.',
      startBtn: 'Start 1-Min Space Tour',
      startBtnBooting: 'Opening 3D Observatory...',
      statusWarming: 'Pre-caching 3D engine and 4K Earth textures in background',
      statusReady: 'Ready for instant launch',
      statusSaveData: 'Data Saver active · engine loads on start',
      tiles: [
        {
          accent: '#38BDF8',
          title: '360° Earth & Moon + Find Coco',
          tags: ['Drag & 20x Zoom', 'Locate Coco', 'Travel to Moon']
        },
        {
          accent: '#A78BFA',
          title: 'v2.3 Physical Air · Pluto · 12 Moons',
          tags: ['True 100% Earth Air', 'Inclined Pluto Orbit', '3-Stage Light FX']
        },
        {
          accent: '#34D399',
          title: '30s Auto Quality Switch (4K → 2K)',
          tags: ['0–30s Ultra 4K', '30–60s Satellite 2K', 'Live Moon Phases']
        },
        {
          accent: '#F59E0B',
          title: 'Padlock = Full App Exclusive',
          tags: ['Flight Mode (Real Satellite)', 'Air Density 0%–250%', 'Visit Pluto & 9 Bodies', '1st-Person POV & Eclipses']
        }
      ],
      satelliteNoteTitle: 'Real Satellite Imagery & Scale Note',
      satelliteNoteBody: 'The full MathCoco app supports real satellite imagery in Earth Flight Mode, interactive Atmosphere Lab (0%–250%), travel to Pluto and all 11 bodies, up to 55x zoom, and 1st-person planetary landing. Planet sizes, orbital distances, and playback speeds are scaled for clear viewing, while positions, Moon phases, axial tilts, day/night, and atmospheric scattering use real astronomical physics.',
      appStoreBtn: 'App Store',
      googlePlayBtn: 'Google Play',
      trialNote: '7-day free trial on iOS & Android · Ad-free',
      runnerLoadingTitle: 'Initializing 3D Mini Observatory',
      runnerLoadingSub: 'Your 1-minute space tour starts in a moment.',
      runnerBackBtn: 'Back to Overview',
      runnerErrorTitle: 'Could not load the 3D Observatory',
      runnerErrorSub: 'Please check your connection and try again.',
      runnerRetryBtn: 'Retry'
    },
    ja: {
      pageTitle: 'マスココ 3D ミニてんもんだい — 1ぷんかん うちゅう Web体験 | ChronoLab',
      homeLink: 'マスココ ホーム',
      otherDemosLink: 'さんすうクイズ体験',
      badge: 'MathCoco v2.3 · インストール不要の1分間Web体験',
      brandTitle: 'マスココ 3D ミニてんもんだい',
      headline: '物理大気と天文計算でみる 3D太陽系',
      subtitle: '地球と月を360°回転し、実際の地球の大気散乱（100%）や冥王星・12大衛星の公転をブラウザでそのまま観察できます。最初の30秒は高画質4K、残り30秒は2K衛星画質へ自動で切り替わり、画質の違いを比較できます。',
      startBtn: '1ぷん うちゅう たんけん スタート',
      startBtnBooting: '3D てんもんだいを ひらいています...',
      statusWarming: '3Dエンジンと4K地球テクスチャを事前読み込み中',
      statusReady: 'じゅんび かんりょう・すぐ スタートできます',
      statusSaveData: 'データ節約モード・開始時に読み込みます',
      tiles: [
        {
          accent: '#38BDF8',
          title: '地球・月 360° と ココをさがす',
          tags: ['ドラッグ・20倍ズーム', 'ココの位置追跡', '月へ移動']
        },
        {
          accent: '#A78BFA',
          title: 'v2.3 物理大気・冥王星・12大衛星',
          tags: ['実際の地球大気 100%', '冥王星の傾いた公転', '日光・月光 3段階']
        },
        {
          accent: '#34D399',
          title: '30秒で 4K → 2K 衛星画質を自動比較',
          tags: ['0〜30秒 高画質 4K', '30〜60秒 衛星画質 2K', 'リアルタイム月相']
        },
        {
          accent: '#F59E0B',
          title: 'カギ ＝ 正式アプリ専用機能',
          tags: ['ひこうきモード(実際の衛星写真)', '大気密度 0%〜250%', '冥王星・9天体へ移動', '1人称着陸・日食/月食']
        }
      ],
      satelliteNoteTitle: '正式アプリの衛星写真対応と表現について',
      satelliteNoteBody: '正式アプリでは実際の衛星写真を使った地球ひこうきモード、大気密度実験（0%〜250%）、冥王星を含む全11天体への移動、最大55倍ズームと1人称着陸に対応しています。見やすさのため天体の大きさ・軌道距離・再生速度は意図的に誇張・圧縮していますが、天体位置・月の満ち欠け・自転軸の傾き・昼夜・大気散乱は実際の天文物理計算に基づいています。',
      appStoreBtn: 'App Store',
      googlePlayBtn: 'Google Play',
      trialNote: 'iOS・Android 7日間無料体験・広告なし',
      runnerLoadingTitle: '3D ミニてんもんだい じゅんびちゅう',
      runnerLoadingSub: 'まもなく1ぷんかんの宇宙探検が始まります。',
      runnerBackBtn: 'あんないにもどる',
      runnerErrorTitle: '3Dてんもんだいを読み込めませんでした',
      runnerErrorSub: '通信環境を確認してもう一度お試しください。',
      runnerRetryBtn: 'もういちど試す'
    },
    'zh-tw': {
      pageTitle: 'MathCoco 3D 迷你天文台 — 1 分鐘宇宙網頁體驗 | ChronoLab',
      homeLink: 'MathCoco 首頁',
      otherDemosLink: '數學測驗體驗',
      badge: 'MathCoco v2.3 · 免安裝 1 分鐘網頁預覽',
      brandTitle: 'MathCoco 3D 迷你天文台',
      headline: '真實天文計算與物理大氣呈現的 3D 太陽系',
      subtitle: '在瀏覽器中 360° 轉動地球與月球，觀察真實 100% 地球大氣散射，以及冥王星與 12 大主要衛星的即時公轉。前 30 秒以高清 4K 顯示，後 30 秒自動切換為 2K 衛星畫質方便對比。',
      startBtn: '開始 1 分鐘宇宙探索',
      startBtnBooting: '正在開啟 3D 天文台...',
      statusWarming: '背景預先快取 3D 引擎與 4K 地球紋理中',
      statusReady: '已準備完成 · 點擊即可立即開始',
      statusSaveData: '省流量模式 · 開始時載入引擎',
      tiles: [
        {
          accent: '#38BDF8',
          title: '地球・月球 360° 與尋找 Coco',
          tags: ['自由旋轉・20 倍縮放', '追蹤 Coco 位置', '前往月球']
        },
        {
          accent: '#A78BFA',
          title: 'v2.3 物理大氣・冥王星・12 大衛星',
          tags: ['真實地球大氣 100%', '冥王星傾斜公轉', '陽光・月光 3 階段']
        },
        {
          accent: '#34D399',
          title: '30 秒自動畫質對比（4K → 2K）',
          tags: ['前 30 秒高清 4K', '後 30 秒 2K 衛星畫質', '即時月相變化']
        },
        {
          accent: '#F59E0B',
          title: '鎖頭 ＝ 正式 App 專屬功能',
          tags: ['飛行模式（真實衛星影像）', '大氣密度 0%–250%', '造訪冥王星與全天體', '第一人稱登陸・日食月食']
        }
      ],
      satelliteNoteTitle: '正式 App 真實衛星影像與比例說明',
      satelliteNoteBody: '正式 App 支援真實衛星影像地球飛行模式、大氣密度實驗（0%–250%）、造訪冥王星與太陽系全 11 天體、最高 55 倍近距離縮放與第一人稱行星登陸。為方便在單一畫面觀察，天體大小、軌道距離與播放速度經刻意比例調整；天體位置、月相、自轉軸傾角、晝夜與大氣散射皆依真實天文物理計算。',
      appStoreBtn: 'App Store',
      googlePlayBtn: 'Google Play',
      trialNote: 'iOS・Android 7 天免費試用・無廣告',
      runnerLoadingTitle: '正在初始化 3D 迷你天文台',
      runnerLoadingSub: '1 分鐘宇宙探索即將開始。',
      runnerBackBtn: '返回介紹頁',
      runnerErrorTitle: '無法載入 3D 迷你天文台',
      runnerErrorSub: '請確認網路連線後再試一次。',
      runnerRetryBtn: '重試'
    },
    'zh-cn': {
      pageTitle: 'MathCoco 3D 迷你天文台 — 1 分钟宇宙网页体验 | ChronoLab',
      homeLink: 'MathCoco 首页',
      otherDemosLink: '数学测验体验',
      badge: 'MathCoco v2.3 · 免安装 1 分钟网页预览',
      brandTitle: 'MathCoco 3D 迷你天文台',
      headline: '真实天文计算与物理大气呈现的 3D 太阳系',
      subtitle: '在浏览器中 360° 转动地球与月球，观察真实 100% 地球大气散射，以及冥王星与 12 大主要卫星的实时公转。前 30 秒以高清 4K 显示，后 30 秒自动切换为 2K 卫星画质方便对比。',
      startBtn: '开始 1 分钟宇宙探索',
      startBtnBooting: '正在开启 3D 天文台...',
      statusWarming: '后台预缓存 3D 引擎与 4K 地球纹理中',
      statusReady: '已准备完成 · 点击即可立即开始',
      statusSaveData: '省流量模式 · 开始时加载引擎',
      tiles: [
        {
          accent: '#38BDF8',
          title: '地球・月球 360° 与寻找 Coco',
          tags: ['自由旋转・20 倍缩放', '追踪 Coco 位置', '前往月球']
        },
        {
          accent: '#A78BFA',
          title: 'v2.3 物理大气・冥王星・12 大卫星',
          tags: ['真实地球大气 100%', '冥王星倾斜公转', '阳光・月光 3 阶段']
        },
        {
          accent: '#34D399',
          title: '30 秒自动画质对比（4K → 2K）',
          tags: ['前 30 秒高清 4K', '后 30 秒 2K 卫星画质', '实时月相变化']
        },
        {
          accent: '#F59E0B',
          title: '锁头 ＝ 正式 App 专属功能',
          tags: ['飞行模式（真实卫星影像）', '大气密度 0%–250%', '访问冥王星与全天体', '第一人称登陆・日食月食']
        }
      ],
      satelliteNoteTitle: '正式 App 真实卫星影像与比例说明',
      satelliteNoteBody: '正式 App 支持真实卫星影像地球飞行模式、大气密度实验（0%–250%）、访问冥王星与太阳系全 11 天体、最高 55 倍近距离缩放与第一人称行星登陆。为方便在单一画面观察，天体大小、轨道距离与播放速度经刻意比例调整；天体位置、月相、自转轴倾角、昼夜与大气散射均依真实天文物理计算。',
      appStoreBtn: 'App Store',
      googlePlayBtn: 'Google Play',
      trialNote: 'iOS・Android 7 天免费试用・无广告',
      runnerLoadingTitle: '正在初始化 3D 迷你天文台',
      runnerLoadingSub: '1 分钟宇宙探索即将开始。',
      runnerBackBtn: '返回介绍页',
      runnerErrorTitle: '无法加载 3D 迷你天文台',
      runnerErrorSub: '请检查网络连接后重试。',
      runnerRetryBtn: '重试'
    }
  };

  function normalizeLang(raw) {
    const tag = String(raw || '').trim().toLowerCase().replace('_', '-');
    if (tag === 'kr' || tag === 'ko' || tag.startsWith('ko-')) return 'ko';
    if (tag === 'jp' || tag === 'ja' || tag.startsWith('ja-')) return 'ja';
    if (tag === 'tw' || tag === 'hk' || tag === 'zh-tw' || tag === 'zh-hk' || tag === 'zh-mo' || tag.includes('hant')) return 'zh-tw';
    if (tag === 'cn' || tag === 'zh-cn' || tag === 'zh-sg' || tag === 'zh' || tag.includes('hans')) return 'zh-cn';
    if (tag.startsWith('en')) return 'en';
    return 'en';
  }

  global.__MC_OBS_CATALOG = {
    STORE_URLS,
    LANGS,
    COPY,
    normalizeLang,
    getLangMeta(key) {
      const k = normalizeLang(key);
      return LANGS.find((l) => l.key === k) || LANGS[1];
    },
    getCopy(key) {
      const k = normalizeLang(key);
      return COPY[k] || COPY.en;
    }
  };
})(window);
