/* MathCoco 3D Mini Observatory (v2.3) — Instant HTML/Canvas Landing & Fullscreen WASM Runner Controller */
(function (global) {
  'use strict';

  const cat = global.__MC_OBS_CATALOG;
  const preload = global.__MC_OBS_PRELOAD;
  const canvasCtrl = global.__MC_OBS_CANVAS;
  if (!cat) return;

  const params = new URLSearchParams(global.location.search || '');
  let currentLang = cat.normalizeLang(params.get('lang') || global.__MC_DEFAULT_LANG || (navigator.language || 'en'));
  let runnerOpen = false;
  let launchStartMs = 0;

  function el(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderLanding() {
    const meta = cat.getLangMeta(currentLang);
    const c = cat.getCopy(currentLang);

    document.documentElement.lang = meta.htmlLang;
    document.title = c.pageTitle;

    const homeLink = el('obs-home-link');
    const demosLink = el('obs-demos-link');
    if (homeLink) {
      homeLink.textContent = c.homeLink;
      homeLink.href = meta.home;
    }
    if (demosLink) {
      demosLink.textContent = c.otherDemosLink;
      demosLink.href = meta.playHub;
    }

    const langStrip = el('obs-lang-strip');
    if (langStrip) {
      langStrip.innerHTML = cat.LANGS.map((item) => {
        const active = item.key === currentLang ? ' active' : '';
        return `<button type="button" class="obs-lang-btn${active}" data-lang="${item.key}">${escapeHtml(item.short)}</button>`;
      }).join('');
      langStrip.querySelectorAll('.obs-lang-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-lang');
          if (!next || next === currentLang) return;
          currentLang = next;
          renderLanding();
          if (preload) preload.warmAll(currentLang, false);
        });
      });
    }

    const setText = (id, text) => {
      const node = el(id);
      if (node) node.textContent = text;
    };

    setText('obs-badge', c.badge);
    setText('obs-brand-title', c.brandTitle);
    setText('obs-headline', c.headline);
    setText('obs-subtitle', c.subtitle);
    setText('obs-start-label', c.startBtn);
    setText('obs-note-title', c.satelliteNoteTitle);
    setText('obs-note-body', c.satelliteNoteBody);
    setText('obs-ios-btn', c.appStoreBtn);
    setText('obs-android-btn', c.googlePlayBtn);
    setText('obs-trial-note', c.trialNote);
    setText('obs-veil-title', c.runnerLoadingTitle);
    setText('obs-veil-sub', c.runnerLoadingSub);
    setText('obs-veil-back', c.runnerBackBtn);

    const tilesEl = el('obs-tiles');
    if (tilesEl) {
      tilesEl.innerHTML = c.tiles.map((t) => {
        const tagsHtml = t.tags.map((tg) => `<span class="obs-tag">${escapeHtml(tg)}</span>`).join('');
        return (
          `<div class="obs-tile" style="border-color:${t.accent}44;">` +
            `<div class="obs-tile-head">` +
              `<span class="obs-tile-dot" style="background:${t.accent};"></span>` +
              `<h2 class="obs-tile-title">${escapeHtml(t.title)}</h2>` +
            `</div>` +
            `<div class="obs-tags">${tagsHtml}</div>` +
          `</div>`
        );
      }).join('');
    }

    updateCacheUi();
  }

  let latestCacheSnap = { ready: false, saveData: Boolean(preload && preload.saveData), percent: 8 };

  function updateCacheUi() {
    const c = cat.getCopy(currentLang);
    const pill = el('obs-cache-pill');
    const text = el('obs-cache-text');
    const bar = el('obs-progress-bar');
    if (!pill || !text) return;

    if (latestCacheSnap.ready) {
      pill.classList.add('ready');
      text.textContent = c.statusReady;
      if (bar) bar.style.width = '100%';
    } else if (latestCacheSnap.saveData) {
      pill.classList.remove('ready');
      text.textContent = c.statusSaveData;
      if (bar) bar.style.width = '15%';
    } else {
      pill.classList.remove('ready');
      const pct = Math.max(8, latestCacheSnap.percent || 8);
      text.textContent = `${c.statusWarming} (${pct}%)`;
      if (bar) bar.style.width = `${pct}%`;
    }
  }

  function buildRunnerUrl() {
    const q = new URLSearchParams();
    q.set('lang', currentLang);
    q.set('skipIntro', '1');
    const demoSec = params.get('demoSec');
    if (demoSec) q.set('demoSec', demoSec);
    // Forward UTM params so iframe fallback bridge stays consistent
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => {
      const v = params.get(k);
      if (v) q.set(k, v);
    });
    return `runner.html?${q.toString()}`;
  }

  function launchObservatory() {
    if (runnerOpen) return;
    runnerOpen = true;
    launchStartMs = performance.now();

    if (preload) preload.warmAll(currentLang, true);
    if (canvasCtrl) canvasCtrl.setPaused(true);

    const overlay = el('obs-runner-overlay');
    const frame = el('obs-runner-frame');
    const veil = el('obs-runner-veil');
    const retryBtn = el('obs-veil-retry');
    const spin = el('obs-veil-spinner');
    const c = cat.getCopy(currentLang);

    if (el('obs-veil-title')) el('obs-veil-title').textContent = c.runnerLoadingTitle;
    if (el('obs-veil-sub')) el('obs-veil-sub').textContent = c.runnerLoadingSub;
    if (retryBtn) retryBtn.style.display = 'none';
    if (spin) spin.style.display = 'block';
    if (veil) veil.classList.remove('hidden');

    document.body.classList.add('runner-open');
    if (overlay) overlay.classList.add('open');

    if (typeof global.gtag === 'function') {
      try {
        global.gtag('event', 'obs_landing_start_click', {
          demo_lang: currentLang,
          cache_ready: Boolean(latestCacheSnap.ready)
        });
      } catch (_) {}
    }

    try {
      global.history.pushState({ obsRunner: true }, '', global.location.href);
    } catch (_) {}

    if (frame) {
      frame.src = buildRunnerUrl();
    }
  }

  function closeObservatory(fromPopState) {
    if (!runnerOpen) return;
    runnerOpen = false;

    const overlay = el('obs-runner-overlay');
    const frame = el('obs-runner-frame');
    if (frame) frame.src = 'about:blank';
    if (overlay) overlay.classList.remove('open');
    document.body.classList.remove('runner-open');
    if (canvasCtrl) canvasCtrl.setPaused(false);

    if (!fromPopState) {
      try {
        if (global.history.state && global.history.state.obsRunner) {
          global.history.back();
        }
      } catch (_) {}
    }
  }

  global.__mcOnObsReady = function () {
    const dt = launchStartMs > 0 ? Math.round(performance.now() - launchStartMs) : 0;
    global.__MC_OBS_LAST_LAUNCH_MS = dt;
    const veil = el('obs-runner-veil');
    if (veil) veil.classList.add('hidden');
  };

  global.__mcOnObsError = function (reason) {
    const c = cat.getCopy(currentLang);
    const title = el('obs-veil-title');
    const sub = el('obs-veil-sub');
    const retryBtn = el('obs-veil-retry');
    const spin = el('obs-veil-spinner');
    const veil = el('obs-runner-veil');
    if (title) title.textContent = c.runnerErrorTitle;
    if (sub) sub.textContent = reason ? `${c.runnerErrorSub} (${reason})` : c.runnerErrorSub;
    if (retryBtn) {
      retryBtn.textContent = c.runnerRetryBtn;
      retryBtn.style.display = 'inline-flex';
    }
    if (spin) spin.style.display = 'none';
    if (veil) veil.classList.remove('hidden');
  };

  function boot() {
    if (canvasCtrl) canvasCtrl.start(el('obs-bg-canvas'));
    renderLanding();

    const startBtn = el('obs-start-btn');
    if (startBtn) startBtn.addEventListener('click', launchObservatory);

    const backBtn = el('obs-veil-back');
    if (backBtn) backBtn.addEventListener('click', () => closeObservatory(false));

    const retryBtn = el('obs-veil-retry');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        const frame = el('obs-runner-frame');
        const spin = el('obs-veil-spinner');
        const c = cat.getCopy(currentLang);
        if (el('obs-veil-title')) el('obs-veil-title').textContent = c.runnerLoadingTitle;
        if (el('obs-veil-sub')) el('obs-veil-sub').textContent = c.runnerLoadingSub;
        retryBtn.style.display = 'none';
        if (spin) spin.style.display = 'block';
        launchStartMs = performance.now();
        if (frame) frame.src = buildRunnerUrl();
      });
    }

    global.addEventListener('popstate', () => {
      if (runnerOpen) closeObservatory(true);
    });

    if (preload) {
      preload.registerServiceWorker();
      preload.onStatusChange((snap) => {
        latestCacheSnap = snap;
        updateCacheUi();
      });
      preload.warmAll(currentLang, false);
    }

    const autoStart = (params.get('autostart') || '').trim().toLowerCase();
    if (autoStart === '1' || autoStart === 'true') {
      launchObservatory();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
