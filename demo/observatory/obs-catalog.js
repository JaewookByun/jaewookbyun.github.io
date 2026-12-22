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
      badge: 'MathCoco v2.3 · 설치·로그인 없는 경량 2K 웹 체험',
      brandTitle: '매쓰고치 3D 미니 천문대',
      headline: '실제 천문 계산으로 직접 돌려보는 3D 태양계',
      subtitle: '지구와 달을 360° 돌려보고, 명왕성과 12대 주요 위성의 실시간 공전을 브라우저에서 가볍게 체험해 보세요. 처음 30초는 2K 위성 그래픽으로, 이후 30초는 무광 클레이 스타일로 전환됩니다. 4K 초고화질과 물리 다중산란 대기는 모바일 정식 앱에서 지원합니다.',
      startBtn: '1분 우주 탐험 시작하기',
      startBtnBooting: '3D 천문대 여는 중...',
      statusWarming: '경량 3D 엔진과 2K 지구 텍스처를 미리 준비하는 중',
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
          title: '명왕성 · 12대 위성 · 3단계 광선',
          tags: ['명왕성 기울어진 공전', '12대 주요 위성', '햇빛·달빛 3단계']
        },
        {
          accent: '#34D399',
          title: '2K 위성 → 30초 후 무광 클레이 전환',
          tags: ['0~30초 경량 2K 위성', '30~60초 무광 클레이', '모바일 앱 4K 지원']
        },
        {
          accent: '#F59E0B',
          title: '자물쇠 = 모바일 정식 앱 전용 기능',
          tags: ['모바일 4K 초고화질', '물리 대기(0%~250%)', '비행기 모드(위성사진)', '명왕성·9천체·1인칭 착륙']
        }
      ],
      satelliteNoteTitle: '모바일 정식 앱 4K · 물리 대기 · 위성사진 안내',
      satelliteNoteBody: '웹 체험판은 다양한 PC·모바일 브라우저에서 부드럽게 실행되도록 2K 경량 텍스처와 단순 윤곽선으로 최적화되어 있습니다. 모바일 정식 앱(iOS·Android)에서는 4K 초고화질 지구·달·행성, 물리 다중산란 대기 및 밀도 탐구실(0%~250%), 실제 위성사진 기반 지구 비행 모드, 11천체 전체 방문, 최대 55배 근접 줌과 1인칭 착륙을 지원합니다.',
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
      badge: 'MathCoco v2.3 · Lightweight 2K Web Preview (No Install)',
      brandTitle: 'MathCoco 3D Mini Observatory',
      headline: 'Interactive 3D Solar System Powered by Real Astronomy',
      subtitle: 'Spin Earth and the Moon 360° and watch Pluto and 12 major moons orbit smoothly in your browser. The preview runs in lightweight 2K satellite mode for 30 seconds, then morphs into Matte Clay style. Native 4K textures and physical multi-scattering atmosphere are supported in the mobile app.',
      startBtn: 'Start 1-Min Space Tour',
      startBtnBooting: 'Opening 3D Observatory...',
      statusWarming: 'Pre-caching lightweight 3D engine and 2K Earth textures',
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
          title: 'Pluto · 12 Major Moons · Light FX',
          tags: ['Inclined Pluto Orbit', '12 Major Moons', '3-Stage Light FX']
        },
        {
          accent: '#34D399',
          title: '2K Satellite → Matte Clay at 30s',
          tags: ['0–30s Smooth 2K', '30–60s Matte Clay', '4K in Mobile App']
        },
        {
          accent: '#F59E0B',
          title: 'Padlock = Mobile App Exclusive',
          tags: ['Native 4K Textures', 'Physical Air (0%–250%)', 'Flight Mode (Satellite)', 'Visit Pluto & 1st-Person POV']
        }
      ],
      satelliteNoteTitle: 'Mobile App 4K, Physical Atmosphere & Satellite Imagery',
      satelliteNoteBody: 'This web preview uses lightweight 2K textures and a simple rim glow so it runs smoothly across desktop and mobile browsers. The mobile MathCoco app (iOS & Android) unlocks native 4K Earth, Moon, and planet textures, physical multi-scattering Atmosphere Lab (0%–250%), real satellite imagery Earth Flight Mode, all 11 bodies, up to 55x zoom, and 1st-person planetary landing.',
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
      badge: 'MathCoco v2.3 · インストール不要の軽量2K Web体験',
      brandTitle: 'マスココ 3D ミニてんもんだい',
      headline: '実際の天文計算で回してみる 3D太陽系',
      subtitle: '地球と月を360°回転し、冥王星と12大衛星の公転をブラウザで軽快に観察できます。最初の30秒は軽量2K衛星モード、後半30秒はクレイ表現へ切り替わります。4K高画質と物理多重散乱大気はモバイル正式アプリで対応しています。',
      startBtn: '1ぷん うちゅう たんけん スタート',
      startBtnBooting: '3D てんもんだいを ひらいています...',
      statusWarming: '軽量3Dエンジンと2K地球テクスチャを事前読み込み中',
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
          title: '冥王星・12大衛星・日光/月光',
          tags: ['冥王星の傾いた公転', '12大主要衛星', '日光・月光 3段階']
        },
        {
          accent: '#34D399',
          title: '2K衛星 → 30秒後にクレイ表現へ切替',
          tags: ['0〜30秒 軽量2K衛星', '30〜60秒 クレイ表現', 'モバイルアプリ4K対応']
        },
        {
          accent: '#F59E0B',
          title: 'カギ ＝ モバイル正式アプリ専用',
          tags: ['モバイル4K高画質', '物理大気(0%〜250%)', 'ひこうき(衛星写真)', '冥王星・1人称着陸']
        }
      ],
      satelliteNoteTitle: 'モバイル正式アプリの4K・物理大気・衛星写真について',
      satelliteNoteBody: 'Web体験版はさまざまなPC・スマホで軽快に動くよう、2K軽量テクスチャと簡易リム表現に最適化しています。モバイル正式アプリ（iOS・Android）では4K高画質テクスチャ、物理多重散乱大気と密度実験（0%〜250%）、実際の衛星写真を使った地球ひこうきモード、冥王星を含む全11天体、最大55倍ズームと1人称着陸に対応しています。',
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
      badge: 'MathCoco v2.3 · 免安裝輕量 2K 網頁預覽',
      brandTitle: 'MathCoco 3D 迷你天文台',
      headline: '依真實天文計算打造的 3D 太陽系',
      subtitle: '在瀏覽器中流暢 360° 轉動地球與月球，觀察冥王星與 12 大主要衛星的即時公轉。前 30 秒以輕量 2K 衛星模式呈現，後 30 秒自動切換為無光黏土風格。高清 4K 與物理多重散射大氣僅於手機正式 App 支援。',
      startBtn: '開始 1 分鐘宇宙探索',
      startBtnBooting: '正在開啟 3D 天文台...',
      statusWarming: '背景預先快取輕量 3D 引擎與 2K 地球紋理中',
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
          title: '冥王星・12 大衛星・光線特效',
          tags: ['冥王星傾斜公轉', '12 大主要衛星', '陽光・月光 3 階段']
        },
        {
          accent: '#34D399',
          title: '2K 衛星 → 30 秒後切換黏土風格',
          tags: ['前 30 秒輕量 2K', '後 30 秒無光黏土', '手機 App 支援 4K']
        },
        {
          accent: '#F59E0B',
          title: '鎖頭 ＝ 手機正式 App 專屬功能',
          tags: ['手機高清 4K', '物理大氣（0%–250%）', '飛行模式（衛星影像）', '冥王星與第一人稱登陸']
        }
      ],
      satelliteNoteTitle: '手機正式 App 4K・物理大氣與衛星影像說明',
      satelliteNoteBody: '網頁預覽版為了在各種電腦與手機瀏覽器皆能流暢運行，採用輕量 2K 紋理與簡易邊緣光。手機正式 App（iOS・Android）支援原生 4K 高清紋理、物理多重散射大氣與密度探索（0%–250%）、真實衛星影像地球飛行模式、造訪冥王星與太陽系全 11 天體、最高 55 倍縮放與第一人稱登陸。',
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
      badge: 'MathCoco v2.3 · 免安装轻量 2K 网页预览',
      brandTitle: 'MathCoco 3D 迷你天文台',
      headline: '依真实天文计算打造的 3D 太阳系',
      subtitle: '在浏览器中流畅 360° 转动地球与月球，观察冥王星与 12 大主要卫星的实时公转。前 30 秒以轻量 2K 卫星模式呈现，后 30 秒自动切换为哑光黏土风格。高清 4K 与物理多重散射大气仅在手机正式 App 中支持。',
      startBtn: '开始 1 分钟宇宙探索',
      startBtnBooting: '正在开启 3D 天文台...',
      statusWarming: '后台预缓存轻量 3D 引擎与 2K 地球纹理中',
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
          title: '冥王星・12 大卫星・光线特效',
          tags: ['冥王星倾斜公转', '12 大主要卫星', '阳光・月光 3 阶段']
        },
        {
          accent: '#34D399',
          title: '2K 卫星 → 30 秒后切换黏土风格',
          tags: ['前 30 秒轻量 2K', '后 30 秒哑光黏土', '手机 App 支持 4K']
        },
        {
          accent: '#F59E0B',
          title: '锁头 ＝ 手机正式 App 专属功能',
          tags: ['手机高清 4K', '物理大气（0%–250%）', '飞行模式（卫星影像）', '冥王星与第一人称登陆']
        }
      ],
      satelliteNoteTitle: '手机正式 App 4K・物理大气与卫星影像说明',
      satelliteNoteBody: '网页预览版为了在各类电脑与手机浏览器中流畅运行，采用轻量 2K 纹理与简易边缘光。手机正式 App（iOS・Android）支持原生 4K 高清纹理、物理多重散射大气与密度探索（0%–250%）、真实卫星影像地球飞行模式、访问冥王星与太阳系全 11 天体、最高 55 倍缩放与第一人称登陆。',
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
