/* MathCoco Play — HTML/Canvas SPA Hub, Live Global Ranking & Fullscreen Split-WASM Overlay */
(function (global) {
  'use strict';

  const CAT = global.MC_PLAY_CATALOG;
  const PRELOAD = global.__MC_PRELOAD;
  const ICON_BASE = './composeResources/wooagong.shared.generated.resources/drawable/';

  function trackGa(ev, modeSlug, langKey, detail) {
    try {
      if (typeof global.gtag === 'function') {
        global.gtag('event', ev, {
          demo_id: 'web_play_' + modeSlug,
          demo_lang: langKey,
          demo_detail: detail
        });
      }
    } catch (_) {}
  }

  function getOrCreateFunnelSessionId() {
    try {
      const key = 'mathcoco_funnel_sid_v1';
      let sid = global.sessionStorage.getItem(key);
      if (!sid) {
        sid = (global.crypto && global.crypto.randomUUID)
          ? global.crypto.randomUUID()
          : ('s-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10));
        global.sessionStorage.setItem(key, sid);
      }
      return sid;
    } catch (_) {
      return '';
    }
  }

  function reportFunnelEvent(eventType, mode, langKey, opts) {
    try {
      if (!mode) return;
      const extra = opts || {};
      const payload = JSON.stringify({
        eventType: eventType,
        unitId: mode.unitId || mode.slug,
        boardKey: extra.boardKey || mode.boardKey || 'L1',
        levelNum: Number(mode.levelNum || 1),
        elapsedSec: Math.max(0, Math.min(3600, Math.round(extra.elapsedSec || 0))),
        answeredCount: Math.max(0, Math.min(300, Math.round(extra.answeredCount || 0))),
        correctCount: Math.max(0, Math.min(300, Math.round(extra.correctCount || 0))),
        lang: langKey || 'ko',
        detail: String(extra.detail || '').slice(0, 40),
        sessionId: getOrCreateFunnelSessionId()
      });
      const url = 'https://mathcoco-flash-ranking.mathcoco-chronolab.workers.dev/v1/events';
      if (typeof global.fetch === 'function') {
        global.fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
          mode: 'cors'
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readStorage(k) {
    try { return global.localStorage.getItem(k); } catch (_) { return null; }
  }

  function writeStorage(k, v) {
    try { global.localStorage.setItem(k, v); } catch (_) {}
  }

  function loadOrCreateProfile(langKey) {
    let parsed = null;
    try {
      const raw = readStorage(CAT.PROFILE_STORAGE_KEY);
      if (raw) parsed = JSON.parse(raw);
    } catch (_) {}

    const bgmPref = readStorage(CAT.BGM_STORAGE_KEY) !== '0';
    const langMeta = CAT.LANG_META[langKey] || CAT.LANG_META.ko;
    const base = Object.assign(
      {
        profileId: 'web_guest',
        name: 'MathCoco',
        onlineRankingEnabled: true,
        isSfxEnabled: true,
        isHapticEnabled: true,
        unitRecords: {}
      },
      parsed || {},
      {
        language: langMeta.enumName,
        isBgmEnabled: bgmPref
      }
    );

    if (!CAT.isValidUuid(base.onlineRankingPlayerId)) {
      base.onlineRankingPlayerId = CAT.generateUuidV4();
    }
    if (!base.onlineRankingPlayerToken || base.onlineRankingPlayerToken.length < 24) {
      base.onlineRankingPlayerToken = CAT.generatePlayerToken();
    }
    if (!CAT.isValidAliasCode(base.onlineRankingNicknameCode)) {
      base.onlineRankingNicknameCode = CAT.generateAliasCode();
    }

    writeStorage(CAT.PROFILE_STORAGE_KEY, JSON.stringify(base));
    return base;
  }

  function saveProfile(profile) {
    writeStorage(CAT.PROFILE_STORAGE_KEY, JSON.stringify(profile));
  }

  function updateUrlParams(modeSlug) {
    try {
      const url = new URL(global.location.href);
      if (!modeSlug || modeSlug === 'mul-flashcard') {
        url.searchParams.delete('mode');
      } else {
        url.searchParams.set('mode', modeSlug);
      }
      global.history.replaceState({}, '', url.toString());
    } catch (_) {}
  }

  function getStoreUrl(platform, langKey) {
    if (platform === 'ios') {
      const cc = (CAT.LANG_META[langKey] && CAT.LANG_META[langKey].storefront) || 'us';
      return cc && cc !== 'cn'
        ? `https://apps.apple.com/${cc}/app/id6806621843`
        : CAT.APP_STORE_URL;
    }
    return CAT.GOOGLE_PLAY_URL;
  }

  class MathCocoPlayHub {
    constructor() {
      const params = new URLSearchParams(global.location.search || '');
      this.langKey = CAT.normalizeLangKey(params.get('lang') || global.__MC_DEFAULT_LANG || navigator.language || 'ko');
      this.activeSlug = CAT.normalizeModeSlug(params.get('mode') || global.__MC_DEMO_MODE || 'mul-flashcard');
      this.autoStartRequested = params.get('autostart') === '1';

      this.profile = loadOrCreateProfile(this.langKey);
      this.stage = 'HUB'; // 'HUB' | 'PLAYING' | 'OUTRO'
      this.lastModeByCategory = {
        'number-sense': 'number-counting',
        arithmetic: 'mul-flashcard',
        time: 'clock',
        geometry: 'shape-count'
      };
      this.lastModeByCategory[this.activeMode.category] = this.activeSlug;

      this.leaderboard = null;
      this.leaderboardLoading = true;
      this.leaderboardReqSeq = 0;

      this.lastResult = null;
      this.modalOpen = false;
      this.modalPeriod = 'WEEK';
      this.modalBoardKey = this.activeMode.boardKey;
      this.modalData = null;
      this.modalLoading = false;

      this.root = document.getElementById('hub-root');
      this.overlayEl = document.getElementById('quiz-stage-overlay');
      this.iframeHost = document.getElementById('quiz-iframe-host');
      this.overlaySpinner = document.getElementById('quiz-stage-loading');
      this.overlayStatusText = document.getElementById('quiz-stage-status');

      this.canvasEngine = new global.MC_HubCanvasEngine(
        document.getElementById('hub-bg-canvas'),
        null
      );

      this._installParentBridge();
      this._render();
      this._fetchTop5();

      // Background preload & SW registration right after first paint
      const kickPreload = () => {
        PRELOAD.registerServiceWorker();
        PRELOAD.warmCoreAssets(this.langKey);
        PRELOAD.warmModule(this.activeSlug, false);
        if (this.autoStartRequested) {
          this.autoStartRequested = false;
          this.startActiveQuiz('autostart');
        }
      };
      if (typeof global.requestIdleCallback === 'function') {
        global.requestIdleCallback(kickPreload, { timeout: 140 });
      } else {
        setTimeout(kickPreload, 80);
      }

      PRELOAD.onStatusChange((slug) => {
        if (slug === '*' || slug === this.activeSlug) {
          this._updateStartButtonReadiness();
        }
      });
    }

    get activeMode() {
      return CAT.MODE_BY_SLUG[this.activeSlug] || CAT.MODES[0];
    }

    get strings() {
      return CAT.UI_STRINGS[this.langKey] || CAT.UI_STRINGS.ko;
    }

    get modeCopy() {
      return this.strings.modes[this.activeSlug] || this.strings.modes['mul-flashcard'];
    }

    _installParentBridge() {
      global.__mcOnQuizReady = () => {
        if (this.overlaySpinner) this.overlaySpinner.classList.add('hidden');
      };

      global.__mcOnQuizExit = () => {
        const elapsedSec = this._quizStartedAtMs ? Math.round((Date.now() - this._quizStartedAtMs) / 1000) : 0;
        this._quizStartedAtMs = 0;
        trackGa('web_play_early_exit', this.activeMode.slug, this.langKey, elapsedSec + 's');
        reportFunnelEvent('EARLY_EXIT', this.activeMode, this.langKey, { elapsedSec: elapsedSec, detail: 'exit' });
        this._teardownQuizOverlay();
        this.profile = loadOrCreateProfile(this.langKey);
        this.stage = 'HUB';
        this._render();
        this._fetchTop5();
      };

      global.__mcOnQuizComplete = (payloadJson) => {
        this._quizStartedAtMs = 0;
        this._teardownQuizOverlay();
        this.profile = loadOrCreateProfile(this.langKey);
        try {
          this.lastResult = JSON.parse(payloadJson);
        } catch (_) {
          this.lastResult = null;
        }
        this.stage = 'OUTRO';
        this._render();
        this._fetchTop5();
      };

      global.addEventListener('pagehide', () => {
        if (this.stage === 'PLAYING' && this._quizStartedAtMs > 0) {
          const elapsedSec = Math.round((Date.now() - this._quizStartedAtMs) / 1000);
          this._quizStartedAtMs = 0;
          reportFunnelEvent('EARLY_EXIT', this.activeMode, this.langKey, { elapsedSec: elapsedSec, detail: 'pagehide' });
        }
      });

      global.__mcOnQuizError = (slug, msg) => {
        this._teardownQuizOverlay();
        this.stage = 'HUB';
        this._render();
        if (this.overlayStatusText) {
          this.overlayStatusText.textContent = String(msg || 'Error loading quiz');
        }
      };
    }

    _teardownQuizOverlay() {
      if (this.iframeHost) {
        this.iframeHost.innerHTML = '';
      }
      if (this.overlayEl) {
        this.overlayEl.classList.remove('active');
        this.overlayEl.setAttribute('aria-hidden', 'true');
      }
      if (this.overlaySpinner) {
        this.overlaySpinner.classList.remove('hidden');
      }
      document.body.classList.remove('quiz-active');
      this.canvasEngine.setPaused(false);
    }

    startActiveQuiz(source) {
      const mode = this.activeMode;
      this._quizStartedAtMs = Date.now();
      trackGa('web_play_start', mode.slug, this.langKey, source || 'hub');
      reportFunnelEvent('START', mode, this.langKey, { detail: source || 'hub' });
      // Ensure preloader is triggered even if Save-Data skipped auto-prefetch
      PRELOAD.warmModule(mode.slug, true);

      this.stage = 'PLAYING';
      document.body.classList.add('quiz-active');
      this.canvasEngine.setPaused(true);

      if (this.overlayStatusText) {
        this.overlayStatusText.textContent = this.strings.launching;
      }
      if (this.overlaySpinner) {
        this.overlaySpinner.classList.remove('hidden');
      }
      if (this.overlayEl) {
        this.overlayEl.classList.add('active');
        this.overlayEl.setAttribute('aria-hidden', 'false');
      }
      if (this.iframeHost) {
        this.iframeHost.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.id = 'quiz-runner-frame';
        iframe.title = this.modeCopy.title;
        iframe.setAttribute('allow', 'autoplay');
        const v = (PRELOAD.manifest && PRELOAD.manifest.buildHash) || '1';
        iframe.src = `./runner.html?m=${encodeURIComponent(mode.slug)}&lang=${encodeURIComponent(this.langKey)}&v=${encodeURIComponent(v)}`;
        this.iframeHost.appendChild(iframe);
      }
    }

    selectMode(nextSlug) {
      const clean = CAT.normalizeModeSlug(nextSlug);
      if (clean === this.activeSlug && this.stage === 'HUB') return;
      this.activeSlug = clean;
      this.lastModeByCategory[this.activeMode.category] = clean;
      this.lastResult = null;
      this.stage = 'HUB';
      this.modalBoardKey = this.activeMode.boardKey;
      updateUrlParams(clean);
      trackGa('web_play_mode_switch', clean, this.langKey, 'tab');
      reportFunnelEvent('MODE_SWITCH', this.activeMode, this.langKey, { detail: 'tab' });
      PRELOAD.warmModule(clean, false);
      this._render();
      this._fetchTop5();
    }

    selectCategory(catId) {
      if (this.activeMode.category === catId && this.stage === 'HUB') return;
      const target = this.lastModeByCategory[catId]
        || (CAT.MODES.find((m) => m.category === catId) || CAT.MODES[0]).slug;
      this.selectMode(target);
    }

    selectLanguage(nextLangKey) {
      const clean = CAT.normalizeLangKey(nextLangKey);
      if (clean === this.langKey) return;
      this.langKey = clean;
      const langMeta = CAT.LANG_META[clean] || CAT.LANG_META.ko;
      this.profile.language = langMeta.enumName;
      saveProfile(this.profile);
      trackGa('web_play_lang_switch', this.activeSlug, clean, this.stage.toLowerCase());
      PRELOAD.warmCoreAssets(clean);
      this._render();
    }

    toggleBgm() {
      const next = !this.profile.isBgmEnabled;
      this.profile.isBgmEnabled = next;
      writeStorage(CAT.BGM_STORAGE_KEY, next ? '1' : '0');
      saveProfile(this.profile);
      trackGa('web_play_bgm_toggle', this.activeSlug, this.langKey, next ? 'on' : 'off');
      this._render();
    }

    toggleRanking() {
      this.profile.onlineRankingEnabled = !this.profile.onlineRankingEnabled;
      saveProfile(this.profile);
      this._render();
    }

    rerollNickname() {
      const newCode = CAT.generateAliasCode();
      this.profile.onlineRankingNicknameCode = newCode;
      saveProfile(this.profile);
      this._render();
      const bodyStr = JSON.stringify({
        playerId: this.profile.onlineRankingPlayerId,
        playerToken: this.profile.onlineRankingPlayerToken,
        nicknameCode: newCode
      });
      const opts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr
      };
      Promise.allSettled([
        fetch(`${CAT.RANKING_API_BASE}/v1/ranking/nickname`, opts),
        fetch(`${CAT.RANKING_API_BASE}/v1/flash-anzan/nickname`, opts)
      ]).then(() => this._fetchTop5()).catch(() => {});
    }

    _buildLeaderboardUrl(mode, boardKey, period) {
      if (mode.scoreKind === 'FLASH_ANZAN_5') {
        const qs = new URLSearchParams({
          board: boardKey || mode.boardKey,
          period: period || 'WEEK',
          playerId: this.profile.onlineRankingPlayerId || ''
        });
        return `${CAT.RANKING_API_BASE}/v1/flash-anzan/leaderboard?${qs.toString()}`;
      }
      const qs = new URLSearchParams({
        unitId: mode.unitId,
        board: boardKey || mode.boardKey,
        period: period || 'WEEK',
        playerId: this.profile.onlineRankingPlayerId || ''
      });
      return `${CAT.RANKING_API_BASE}/v1/ranking/leaderboard?${qs.toString()}`;
    }

    _fetchTop5() {
      const seq = ++this.leaderboardReqSeq;
      const mode = this.activeMode;
      this.leaderboardLoading = true;
      this.leaderboard = null;
      this._renderLeaderboardOnly();

      fetch(this._buildLeaderboardUrl(mode, mode.boardKey, 'WEEK'))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (seq !== this.leaderboardReqSeq) return;
          this.leaderboardLoading = false;
          this.leaderboard = data && data.ok ? data : null;
          this._renderLeaderboardOnly();
        })
        .catch(() => {
          if (seq !== this.leaderboardReqSeq) return;
          this.leaderboardLoading = false;
          this.leaderboard = null;
          this._renderLeaderboardOnly();
        });
    }

    openFullRankingModal() {
      this.modalOpen = true;
      this.modalPeriod = 'WEEK';
      this.modalBoardKey = this.activeMode.boardKey;
      trackGa('web_play_open_ranking', this.activeSlug, this.langKey, this.stage.toLowerCase());
      this._fetchModalLeaderboard();
    }

    closeFullRankingModal() {
      this.modalOpen = false;
      const m = document.getElementById('ranking-modal-root');
      if (m) m.innerHTML = '';
    }

    _fetchModalLeaderboard() {
      this.modalLoading = true;
      this._renderModal();
      const mode = this.activeMode;
      fetch(this._buildLeaderboardUrl(mode, this.modalBoardKey, this.modalPeriod))
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          this.modalLoading = false;
          this.modalData = data && data.ok ? data : null;
          this._renderModal();
        })
        .catch(() => {
          this.modalLoading = false;
          this.modalData = null;
          this._renderModal();
        });
    }

    _formatEntryValue(entry, mode) {
      if (!entry) return '';
      if (mode.isSpeedRun) return CAT.formatElapsedCompact(entry.elapsedMs);
      if (mode.scoreKind === 'FLASH_ANZAN_5') {
        return CAT.formatIntegerScore(entry.scorePoints != null ? entry.scorePoints : entry.rankMetric, this.strings.scoreSuffix);
      }
      if (mode.scoreKind === 'SCORE_TASTE_20S') {
        return CAT.formatIntegerScore(entry.rankMetric != null ? entry.rankMetric : entry.rawScoreX10, this.strings.scoreSuffix);
      }
      return CAT.formatScoreX10(entry.rawScoreX10, this.strings.scoreSuffix);
    }

    _buildLeaderboardRowsHtml(data, isLoading, maxRows) {
      const s = this.strings;
      const mode = this.activeMode;
      if (isLoading) {
        return `<div class="lb-empty">${escapeHtml(s.loadingRanking)}</div>`;
      }
      const entries = (data && Array.isArray(data.entries)) ? data.entries.slice(0, maxRows) : [];
      if (!entries.length) {
        return `<div class="lb-empty">${escapeHtml(s.emptyRanking)}</div>`;
      }

      const myId = this.profile.onlineRankingPlayerId;
      let html = entries.map((e) => {
        const isMe = myId && e.playerId === myId;
        const cc = (e.country && e.country !== 'ZZ') ? e.country.toUpperCase() : 'GL';
        const rankClass = e.rank <= 3 ? ` rank-top-${e.rank}` : '';
        return `
          <div class="lb-row${isMe ? ' is-me' : ''}">
            <span class="lb-rank${rankClass}">#${e.rank}</span>
            <span class="lb-country">${escapeHtml(cc)}</span>
            <span class="lb-name">${escapeHtml(CAT.formatLocalizedAlias(e.nicknameCode, this.langKey))}${isMe ? ` <em class="lb-you">${escapeHtml(s.youBadge)}</em>` : ''}</span>
            <span class="lb-score">${escapeHtml(this._formatEntryValue(e, mode))}</span>
          </div>
        `;
      }).join('');

      const myEntry = data && data.myEntry;
      if (myEntry && myEntry.rank > maxRows) {
        const cc = (myEntry.country && myEntry.country !== 'ZZ') ? myEntry.country.toUpperCase() : 'GL';
        html += `
          <div class="lb-sep"></div>
          <div class="lb-row is-me">
            <span class="lb-rank">#${myEntry.rank}</span>
            <span class="lb-country">${escapeHtml(cc)}</span>
            <span class="lb-name">${escapeHtml(CAT.formatLocalizedAlias(myEntry.nicknameCode, this.langKey))} <em class="lb-you">${escapeHtml(s.youBadge)}</em></span>
            <span class="lb-score">${escapeHtml(this._formatEntryValue(myEntry, mode))}</span>
          </div>
        `;
      }
      return html;
    }

    _renderLeaderboardOnly() {
      const box = document.getElementById('hub-lb-body');
      const countEl = document.getElementById('hub-lb-count');
      if (box) {
        box.innerHTML = this._buildLeaderboardRowsHtml(this.leaderboard, this.leaderboardLoading, 5);
      }
      if (countEl) {
        const total = (this.leaderboard && this.leaderboard.totalPlayers) || 0;
        countEl.textContent = total > 0 ? this.strings.playersFmt.replace('{n}', String(total)) : '';
      }
    }

    _updateStartButtonReadiness() {
      const badge = document.getElementById('hub-cache-status');
      if (!badge) return;
      const st = PRELOAD.getModuleState(this.activeSlug);
      if (st === 'ready') {
        badge.textContent = this.strings.startReady;
        badge.className = 'cache-pill ready';
      } else if (st === 'loading') {
        badge.textContent = this.strings.startWarming;
        badge.className = 'cache-pill warming';
      } else {
        badge.textContent = '';
        badge.className = 'cache-pill';
      }
    }

    _renderTopBarHtml() {
      const s = this.strings;
      const meta = CAT.LANG_META[this.langKey] || CAT.LANG_META.ko;
      const langButtons = Object.entries(CAT.LANG_META).map(([k, m]) => `
        <button type="button" class="lang-chip${k === this.langKey ? ' active' : ''}" data-lang="${k}">${escapeHtml(m.chip)}</button>
      `).join('');

      return `
        <header class="hub-topbar">
          <div class="topbar-left">
            <a class="pill-btn" href="${escapeHtml(meta.homePage)}" id="hub-home-link">${escapeHtml(s.homeBtn)}</a>
            <button type="button" class="pill-btn${this.profile.isBgmEnabled ? ' active-soft' : ''}" id="hub-bgm-btn">${escapeHtml(this.profile.isBgmEnabled ? s.bgmOn : s.bgmOff)}</button>
          </div>
          <nav class="lang-bar" aria-label="Language">${langButtons}</nav>
        </header>
      `;
    }

    _renderSwitcherHtml() {
      const s = this.strings;
      const mode = this.activeMode;
      const catTabs = CAT.CATEGORIES.map((c) => `
        <button type="button" class="cat-tab${c.id === mode.category ? ' active' : ''}" data-cat="${c.id}" style="--cat-accent:${c.accent};--cat-dark:${c.accentDark};">
          ${escapeHtml(s.cat[c.id])}
        </button>
      `).join('');

      const quizChips = CAT.MODES.filter((m) => m.category === mode.category).map((m) => {
        const copy = s.modes[m.slug];
        return `
          <button type="button" class="mode-chip${m.slug === mode.slug ? ' active' : ''}" data-mode="${m.slug}" style="--m-accent:${m.accent};--m-dark:${m.accentDark};">
            <img src="${ICON_BASE}${m.icon}" alt="" width="20" height="20" loading="eager">
            <span>${escapeHtml(copy.tab)}</span>
          </button>
        `;
      }).join('');

      return `
        <section class="switcher-wrap" aria-label="Quiz selector">
          <div class="cat-row">${catTabs}</div>
          <div class="mode-row">${quizChips}</div>
        </section>
      `;
    }

    _renderHubHtml() {
      const s = this.strings;
      const mode = this.activeMode;
      const copy = this.modeCopy;
      const aliasText = CAT.formatLocalizedAlias(this.profile.onlineRankingNicknameCode, this.langKey);
      const myRec = (this.profile.unitRecords && this.profile.unitRecords[mode.unitId]) || null;
      let myBestHtml = '';
      if (myRec && myRec.bestScore > 0) {
        let valStr;
        if (mode.isSpeedRun) {
          valStr = CAT.formatElapsedCompact(Math.round(myRec.bestScore * 1000));
        } else if (mode.scoreKind === 'SCORE_TASTE_20S' || mode.scoreKind === 'FLASH_ANZAN_5') {
          valStr = CAT.formatIntegerScore(Math.round(myRec.bestScore), s.scoreSuffix);
        } else {
          valStr = CAT.formatScoreX10(Math.round(myRec.bestScore * 10), s.scoreSuffix);
        }
        myBestHtml = `<span class="meta-badge best">${escapeHtml(s.myBestFmt.replace('{v}', valStr))}</span>`;
      }

      const startBtnLabel = mode.scoreKind === 'SCORE_TASTE_20S'
        ? (s.startTaste20sCta || s.startCta)
        : mode.scoreKind === 'FLASH_ANZAN_5'
          ? (s.startFlashAnzanCta || s.startCta)
          : s.startCta;

      const iosUrl = getStoreUrl('ios', this.langKey);
      const gpUrl = getStoreUrl('android', this.langKey);

      return `
        ${this._renderTopBarHtml()}
        ${this._renderSwitcherHtml()}
        <main class="hub-card" style="--accent:${mode.accent};--accent-dark:${mode.accentDark};--tint:${mode.tint};--border:${mode.border};">
          <div class="hero-top-row">
            <span class="hero-badge">${escapeHtml(s.badge)}</span>
            <span class="cache-pill" id="hub-cache-status"></span>
          </div>

          <div class="hero-visual-row">
            <div class="hero-icon-nest">
              <img class="hero-icon-main" src="${ICON_BASE}${mode.icon}" alt="${escapeHtml(copy.title)}" width="64" height="64">
              <img class="hero-icon-fruit" src="${ICON_BASE}${mode.fruitIcon}" alt="" width="28" height="28">
            </div>
            <canvas id="quiz-preview-canvas" class="preview-canvas" width="220" height="104" aria-hidden="true"></canvas>
          </div>

          <h1 class="hero-title">${escapeHtml(copy.title)}</h1>
          <p class="hero-sub">${escapeHtml(copy.sub)}</p>

          <div class="info-chips">
            <span class="info-chip accent">${escapeHtml(copy.rule)}</span>
            <span class="info-chip mint">${escapeHtml(copy.input)}</span>
          </div>

          <div class="alias-bar">
            <span class="alias-name">${escapeHtml(aliasText)}</span>
            <div class="alias-actions">
              <button type="button" class="mini-btn" id="hub-reroll-btn">${escapeHtml(s.rerollBtn)}</button>
              <button type="button" class="mini-btn${this.profile.onlineRankingEnabled ? ' on' : ''}" id="hub-rank-toggle-btn">${escapeHtml(this.profile.onlineRankingEnabled ? s.rankingOn : s.rankingOff)}</button>
              ${myBestHtml}
            </div>
          </div>

          <button type="button" class="clay-cta" id="hub-start-btn">${escapeHtml(startBtnLabel)}</button>
        </main>

        <section class="lb-card">
          <div class="lb-head">
            <div class="lb-title-group">
              <h2 class="lb-title">${escapeHtml(s.weeklyTop5)}</h2>
              <span class="lb-count" id="hub-lb-count"></span>
            </div>
            <button type="button" class="mini-btn" id="hub-full-lb-btn">${escapeHtml(s.fullRankingBtn)}</button>
          </div>
          <div class="lb-body" id="hub-lb-body"></div>
        </section>

        <footer class="hub-footer">
          <p class="footer-note">${escapeHtml(s.noLoginNote)}</p>
          <div class="store-row-compact">
            <a class="store-pill ios" href="${escapeHtml(iosUrl)}" target="_blank" rel="noopener noreferrer">App Store</a>
            <a class="store-pill android" href="${escapeHtml(gpUrl)}" target="_blank" rel="noopener noreferrer">Google Play</a>
          </div>
        </footer>
      `;
    }

    _renderOutroHtml() {
      const s = this.strings;
      const mode = this.activeMode;
      const res = this.lastResult || {};
      const sub = res.submit || null;
      let metricText = '';
      if (mode.isSpeedRun) {
        metricText = res.elapsedMs ? CAT.formatElapsedCompact(res.elapsedMs) : '';
      } else if (mode.scoreKind === 'SCORE_TASTE_20S' || mode.scoreKind === 'FLASH_ANZAN_5') {
        const raw = res.rawScore != null ? res.rawScore : (res.score != null ? Math.round(res.score) : res.scoreX10);
        metricText = raw != null ? CAT.formatIntegerScore(raw, s.scoreSuffix) : '';
      } else {
        metricText = res.scoreX10 != null ? CAT.formatScoreX10(res.scoreX10, s.scoreSuffix) : '';
      }
      const rankNum = (this.leaderboard && this.leaderboard.myEntry && this.leaderboard.myEntry.rank) || (sub && sub.weeklyRank);
      const totalPlayers = (this.leaderboard && this.leaderboard.totalPlayers) || (sub && sub.weeklyTotalPlayers) || 0;
      const detailLine = !mode.isSpeedRun && res.correctCount != null
        ? s.correctWrongFmt.replace('{c}', res.correctCount).replace('{w}', res.wrongCount || 0).replace('{k}', res.maxCombo || 0)
        : '';

      const iosUrl = getStoreUrl('ios', this.langKey);
      const gpUrl = getStoreUrl('android', this.langKey);
      const featuresHtml = s.features.map((f) => `
        <div class="feat-card">
          <div class="feat-title">${escapeHtml(f.title)}</div>
          <div class="feat-desc">${escapeHtml(f.desc)}</div>
        </div>
      `).join('');

      return `
        ${this._renderTopBarHtml()}
        ${this._renderSwitcherHtml()}
        <section class="outro-result-card" style="--accent:${mode.accent};--accent-dark:${mode.accentDark};--tint:${mode.tint};--border:${mode.border};">
          <span class="hero-badge">${escapeHtml(s.outroCompleteLabel)}</span>
          ${metricText ? `<div class="outro-metric">${escapeHtml(metricText)}</div>` : ''}
          ${rankNum && totalPlayers ? `<div class="outro-rank">${escapeHtml(s.rankFmt.replace('{r}', rankNum).replace('{t}', totalPlayers))}</div>` : ''}
          ${detailLine ? `<div class="outro-detail">${escapeHtml(detailLine)}</div>` : ''}
          <div class="outro-actions">
            <button type="button" class="clay-cta compact" id="outro-replay-btn">${escapeHtml(s.outroReplay)}</button>
            <button type="button" class="clay-secondary" id="outro-hub-btn">${escapeHtml(s.outroBackHub)}</button>
          </div>
        </section>

        <section class="lb-card">
          <div class="lb-head">
            <div class="lb-title-group">
              <h2 class="lb-title">${escapeHtml(s.weeklyTop5)}</h2>
              <span class="lb-count" id="hub-lb-count"></span>
            </div>
            <button type="button" class="mini-btn" id="hub-full-lb-btn">${escapeHtml(s.fullRankingBtn)}</button>
          </div>
          <div class="lb-body" id="hub-lb-body"></div>
        </section>

        <section class="outro-app-card">
          <div class="outro-icons">
            <img src="${ICON_BASE}${mode.icon}" alt="" width="44" height="44">
            <img src="${ICON_BASE}${mode.boxIcon}" alt="" width="50" height="50">
            <img src="${ICON_BASE}icon_cray_fruit_basket.webp" alt="" width="44" height="44">
          </div>
          <h2 class="outro-app-title">${escapeHtml(s.outroTitle)}</h2>
          <p class="outro-app-sub">${escapeHtml(s.outroSub)}</p>
          <div class="store-row-big">
            <a class="store-big ios" href="${escapeHtml(iosUrl)}" target="_blank" rel="noopener noreferrer">App Store</a>
            <a class="store-big android" href="${escapeHtml(gpUrl)}" target="_blank" rel="noopener noreferrer">Google Play</a>
          </div>
          <div class="feat-grid">${featuresHtml}</div>
          <p class="footer-note">${escapeHtml(s.outroFooter)}</p>
        </section>
      `;
    }

    _renderModal() {
      const host = document.getElementById('ranking-modal-root');
      if (!host) return;
      if (!this.modalOpen) {
        host.innerHTML = '';
        return;
      }
      const s = this.strings;
      const mode = this.activeMode;
      let boardButtons = '';
      if (mode.scoreKind === 'FLASH_ANZAN_5') {
        const flashBoards = [
          { key: 'ALL', label: s.boardAll },
          { key: 'L1_P5_S0', label: 'Lv.1 · 5Q' },
          { key: 'L1_P10_S0', label: 'Lv.1 · 10Q' },
          { key: 'L13_P20_S1', label: 'Lv.13' }
        ];
        boardButtons = flashBoards.map((b) => `
          <button type="button" class="mini-btn${this.modalBoardKey === b.key ? ' on' : ''}" data-mboard="${b.key}">
            ${escapeHtml(b.label)}
          </button>
        `).join('');
      } else if (!mode.isSpeedRun && mode.scoreKind !== 'SCORE_TASTE_20S') {
        boardButtons = ['ALL', ...Array.from({ length: mode.maxLevels }, (_, i) => `L${i + 1}`)].map((b) => `
            <button type="button" class="mini-btn${this.modalBoardKey === b ? ' on' : ''}" data-mboard="${b}">
              ${escapeHtml(b === 'ALL' ? s.boardAll : `Lv.${b.slice(1)}`)}
            </button>
          `).join('');
      }

      host.innerHTML = `
        <div class="modal-backdrop" id="modal-backdrop">
          <div class="modal-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(s.modalTitle)}">
            <div class="modal-head">
              <div>
                <h2 class="modal-title">${escapeHtml(s.modalTitle)}</h2>
                <div class="modal-sub">${escapeHtml(this.modeCopy.title)}</div>
              </div>
              <button type="button" class="mini-btn" id="modal-close-btn">${escapeHtml(s.closeBtn)}</button>
            </div>
            <div class="modal-controls">
              <div class="period-tabs">
                <button type="button" class="mini-btn${this.modalPeriod === 'WEEK' ? ' on' : ''}" data-mperiod="WEEK">${escapeHtml(s.periodWeek)}</button>
                <button type="button" class="mini-btn${this.modalPeriod === 'ALL' ? ' on' : ''}" data-mperiod="ALL">${escapeHtml(s.periodAll)}</button>
              </div>
              ${boardButtons ? `<div class="board-tabs">${boardButtons}</div>` : ''}
            </div>
            <div class="modal-body">
              ${this._buildLeaderboardRowsHtml(this.modalData, this.modalLoading, 50)}
            </div>
          </div>
        </div>
      `;

      const closeBtn = document.getElementById('modal-close-btn');
      const backdrop = document.getElementById('modal-backdrop');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeFullRankingModal());
      if (backdrop) {
        backdrop.addEventListener('click', (e) => {
          if (e.target === backdrop) this.closeFullRankingModal();
        });
      }
      host.querySelectorAll('[data-mperiod]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.modalPeriod = btn.getAttribute('data-mperiod');
          this._fetchModalLeaderboard();
        });
      });
      host.querySelectorAll('[data-mboard]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.modalBoardKey = btn.getAttribute('data-mboard');
          this._fetchModalLeaderboard();
        });
      });
    }

    _render() {
      const langMeta = CAT.LANG_META[this.langKey] || CAT.LANG_META.ko;
      document.documentElement.lang = langMeta.bcp47;
      document.title = this.modeCopy.doc;
      this.canvasEngine.setMode(this.activeMode);

      if (this.root) {
        this.root.innerHTML = this.stage === 'OUTRO' ? this._renderOutroHtml() : this._renderHubHtml();
      }

      // Attach live quiz preview canvas when on Hub stage
      const pv = document.getElementById('quiz-preview-canvas');
      this.canvasEngine.previewCanvas = pv;
      this.canvasEngine.pvCtx = pv ? pv.getContext('2d') : null;
      this.canvasEngine._resize();

      this._renderLeaderboardOnly();
      this._updateStartButtonReadiness();
      this._bindEvents();
    }

    _bindEvents() {
      const root = this.root;
      if (!root) return;

      const homeLink = document.getElementById('hub-home-link');
      if (homeLink) {
        homeLink.addEventListener('click', () => {
          trackGa('web_play_home_click', this.activeSlug, this.langKey, this.stage.toLowerCase());
        });
      }

      root.querySelectorAll('a[href*="apps.apple.com"], a[href*="play.google.com"]').forEach((link) => {
        link.addEventListener('click', () => {
          const href = String(link.getAttribute('href') || '');
          const isIos = href.indexOf('apps.apple.com') >= 0;
          const storeKey = isIos ? 'APP_STORE' : 'GOOGLE_PLAY';
          trackGa('web_play_store_click', this.activeSlug, this.langKey, isIos ? 'app_store' : 'google_play');
          reportFunnelEvent('STORE_CLICK', this.activeMode, this.langKey, {
            boardKey: storeKey,
            detail: this.stage.toLowerCase()
          });
        });
      });

      const bgmBtn = document.getElementById('hub-bgm-btn');
      if (bgmBtn) bgmBtn.addEventListener('click', () => this.toggleBgm());

      root.querySelectorAll('[data-lang]').forEach((btn) => {
        btn.addEventListener('click', () => this.selectLanguage(btn.getAttribute('data-lang')));
      });

      root.querySelectorAll('[data-cat]').forEach((btn) => {
        btn.addEventListener('click', () => this.selectCategory(btn.getAttribute('data-cat')));
      });

      root.querySelectorAll('[data-mode]').forEach((btn) => {
        const slug = btn.getAttribute('data-mode');
        btn.addEventListener('click', () => this.selectMode(slug));
        // Hover / touchstart prefetching of individual ~2 MB module WASM
        btn.addEventListener('pointerenter', () => PRELOAD.warmModule(slug, false), { passive: true });
        btn.addEventListener('touchstart', () => PRELOAD.warmModule(slug, false), { passive: true });
      });

      const rerollBtn = document.getElementById('hub-reroll-btn');
      if (rerollBtn) rerollBtn.addEventListener('click', () => this.rerollNickname());

      const rankToggleBtn = document.getElementById('hub-rank-toggle-btn');
      if (rankToggleBtn) rankToggleBtn.addEventListener('click', () => this.toggleRanking());

      const startBtn = document.getElementById('hub-start-btn');
      if (startBtn) startBtn.addEventListener('click', () => this.startActiveQuiz('hub'));

      const fullLbBtn = document.getElementById('hub-full-lb-btn');
      if (fullLbBtn) fullLbBtn.addEventListener('click', () => this.openFullRankingModal());

      const replayBtn = document.getElementById('outro-replay-btn');
      if (replayBtn) replayBtn.addEventListener('click', () => this.startActiveQuiz('outro_replay'));

      const outroHubBtn = document.getElementById('outro-hub-btn');
      if (outroHubBtn) {
        outroHubBtn.addEventListener('click', () => {
          this.stage = 'HUB';
          this._render();
          this._fetchTop5();
        });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { global.__MC_HUB = new MathCocoPlayHub(); });
  } else {
    global.__MC_HUB = new MathCocoPlayHub();
  }
})(window);
