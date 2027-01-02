/* ==========================================================================
   MathCoco Web v3 Interactive Engine (Official Skills Edition)
   - 100% compatible with window.MATHCOCO_CONFIG across all 19 language pages
   - Zero eager YouTube iframes (click-to-play poster facades for Shorts & Longform)
   - Lazy pdf.js loading on viewport approach or user interaction
   - Native HTML Popover API language switcher with Anchor Positioning fallback
   - Modern Web Guidance scroll-driven parallax & reveal fallbacks
   ========================================================================== */
(function () {
  'use strict';

  const CFG = window.MATHCOCO_CONFIG || {};
  const PDFJS_VERSION = '3.11.174';
  const PDFJS_CDN_BASE = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}`;

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractYouTubeId(input) {
    if (!input) return '';
    const trimmed = String(input).trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:shorts\/|youtu\.be\/|v=|embed\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : '';
  }

  function stripLeadingEmoji(text) {
    return String(text || '')
      .replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\u20E3\u2600-\u27BF\s]+/u, '')
      .trim();
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  /* ------------------------------------------------------------------------
     0. Header Scroll Separation & Scroll-Driven Fallbacks (modern-web-guidance)
     ------------------------------------------------------------------------ */
  function initStickyHeaderState() {
    const nav = document.querySelector('.mc-nav');
    const sentinel = document.getElementById('mc-scroll-sentinel');
    if (!nav || !sentinel || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        const atTop = entries[0] && entries[0].isIntersecting;
        nav.classList.toggle('is-scrolled', !atTop);
      },
      { threshold: 0 }
    );
    io.observe(sentinel);
  }

  function initScrollMotionFallbacks() {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsScrollDriven =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

    if (prefersReduced || supportsScrollDriven) return;

    // 1) Reveal fallback via IntersectionObserver
    const revealNodes = document.querySelectorAll('[data-reveal]');
    if (revealNodes.length) {
      document.documentElement.classList.add('js-reveal-fallback');
      if (!('IntersectionObserver' in window)) {
        revealNodes.forEach((el) => el.classList.add('is-revealed'));
      } else {
        const io = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add('is-revealed');
                io.unobserve(entry.target);
              }
            });
          },
          { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
        );
        revealNodes.forEach((el) => io.observe(el));
      }
    }

    // 2) Two-plane parallax fallback (modern-web-guidance parallax-scroll-effects)
    const section = document.getElementById('web-taste-section');
    const bgLayer = section && section.querySelector('.mc-cosmos-bg-layer');
    const midLayer = section && section.querySelector('.mc-cosmos-mid-layer');
    if (!section || !bgLayer || !midLayer || !('IntersectionObserver' in window)) return;

    let rafPending = false;
    function updateParallax() {
      rafPending = false;
      const rect = section.getBoundingClientRect();
      const total = rect.height + window.innerHeight;
      const progress = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / total));
      const centered = (progress - 0.5) * 2;
      bgLayer.style.transform = `translate3d(0, ${(centered * 4.5).toFixed(2)}%, 0) scale(1.04)`;
      midLayer.style.transform = `translate3d(0, ${(centered * 9.5).toFixed(2)}%, 0)`;
    }

    function onScroll() {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateParallax);
      }
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          window.addEventListener('scroll', onScroll, { passive: true });
          updateParallax();
        } else {
          window.removeEventListener('scroll', onScroll);
        }
      },
      { threshold: 0 }
    );
    obs.observe(section);
  }

  /* ------------------------------------------------------------------------
     1. Accessible Navigation: Native Popover Language Menu + Mobile Drawer
     ------------------------------------------------------------------------ */
  function initNavigation() {
    const langBtn = document.getElementById('mc-lang-trigger');
    const langMenu = document.getElementById('mc-lang-menu');
    const navToggle = document.getElementById('mc-nav-toggle');
    const mobileDrawer = document.getElementById('mc-mobile-drawer');

    if (langBtn && langMenu) {
      const supportsPopover = Object.hasOwn(HTMLElement.prototype, 'popover');
      const supportsAnchor =
        typeof CSS !== 'undefined' &&
        typeof CSS.supports === 'function' &&
        CSS.supports('position-area', 'block-end');

      function positionPopoverFallback() {
        const triggerRect = langBtn.getBoundingClientRect();
        const menuRect = langMenu.getBoundingClientRect();
        const menuW = menuRect.width || 240;
        const menuH = menuRect.height || 320;
        let top = triggerRect.bottom + 8;
        if (top + menuH > window.innerHeight - 12 && triggerRect.top - menuH - 8 > 12) {
          top = triggerRect.top - menuH - 8;
        }
        const left = Math.max(12, Math.min(window.innerWidth - menuW - 12, triggerRect.right - menuW));
        langMenu.style.top = `${Math.round(top)}px`;
        langMenu.style.left = `${Math.round(left)}px`;
      }

      if (supportsPopover) {
        langMenu.addEventListener('toggle', (event) => {
          const isOpen = event.newState === 'open';
          langBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
          if (isOpen && !supportsAnchor) {
            positionPopoverFallback();
          }
        });
      } else {
        // Manual fallback for legacy browsers without native Popover API
        langMenu.hidden = true;
        langBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const willOpen = langMenu.hidden;
          langMenu.hidden = !willOpen;
          langBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
          if (willOpen) positionPopoverFallback();
        });
        document.addEventListener('click', (e) => {
          if (!langMenu.hidden && !langMenu.contains(e.target) && !langBtn.contains(e.target)) {
            langMenu.hidden = true;
            langBtn.setAttribute('aria-expanded', 'false');
          }
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !langMenu.hidden) {
            langMenu.hidden = true;
            langBtn.setAttribute('aria-expanded', 'false');
            langBtn.focus();
          }
        });
      }
    }

    if (navToggle && mobileDrawer) {
      navToggle.addEventListener('click', () => {
        const willOpen = !mobileDrawer.classList.contains('is-open');
        mobileDrawer.classList.toggle('is-open', willOpen);
        navToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });

      mobileDrawer.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener('click', () => {
          mobileDrawer.classList.remove('is-open');
          navToggle.setAttribute('aria-expanded', 'false');
        });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
          mobileDrawer.classList.remove('is-open');
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.focus();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Wide 5-Card 3D YouTube Shorts Stage (Zero Eager Iframe, LCP Priority)
     ------------------------------------------------------------------------ */
  const SHORTS_LIST = Array.isArray(CFG.shortsList) ? CFG.shortsList : [];
  let activeShortsList = [];
  let currentShortsIdx = 0;
  let shortsTouchStartX = 0;
  let shortsCardEls = [];

  function getVisibleShortsList() {
    const nowMs = Date.now();
    return SHORTS_LIST.filter((item) => {
      if (!item || !item.url) return false;
      if (!item.publishAt) return true;
      const publishMs = Date.parse(item.publishAt);
      return isNaN(publishMs) || nowMs >= publishMs;
    }).map((item) => ({
      ...item,
      cleanLabel: stripLeadingEmoji(item.label) || item.label
    }));
  }

  function buildPlaySvg(size) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.02-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>`;
  }

  function buildActiveFacadeHtml(item, videoId, isInitialLcp) {
    const safeTitle = escapeHtml(item.title || item.cleanLabel);
    const safeLabel = escapeHtml(item.cleanLabel);
    const playAria = escapeHtml(
      typeof CFG.playVideoAria === 'function'
        ? CFG.playVideoAria(item.cleanLabel)
        : `Play ${item.cleanLabel}`
    );
    const priorityAttr = isInitialLcp ? 'fetchpriority="high"' : 'loading="lazy"';
    return `
      <button type="button" class="mc-shorts-facade" data-play-short="${escapeHtml(videoId)}" aria-label="${playAria}">
        <img src="https://i.ytimg.com/vi/${videoId}/oar2.jpg"
             alt="${safeTitle}"
             width="256"
             height="454"
             ${priorityAttr}
             decoding="async"
             onerror="this.onerror=null; this.src='https://i.ytimg.com/vi/${videoId}/hqdefault.jpg';">
        <span class="mc-shorts-play-circle">${buildPlaySvg(26)}</span>
        <span class="mc-shorts-facade-caption">${safeLabel}</span>
      </button>
    `;
  }

  function buildActiveIframeHtml(item, videoId) {
    const titleAttr = escapeHtml(item.title || item.cleanLabel);
    return `
      <iframe
        src="https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1"
        title="${titleAttr}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerpolicy="strict-origin-when-cross-origin"
        allowfullscreen>
      </iframe>
    `;
  }

  function buildSidePosterHtml(item, videoId) {
    const safeLabel = escapeHtml(item.cleanLabel);
    return `
      <div class="shorts-side-poster">
        <img src="https://i.ytimg.com/vi/${videoId}/oar2.jpg"
             alt="${safeLabel}"
             width="256"
             height="454"
             fetchpriority="low"
             loading="lazy"
             decoding="async"
             onerror="this.onerror=null; this.src='https://i.ytimg.com/vi/${videoId}/hqdefault.jpg';">
        <div class="shorts-side-overlay">
          <span class="shorts-side-badge">${safeLabel}</span>
        </div>
      </div>
    `;
  }

  function updateShortsCarousel(isInitialBoot) {
    const activeLabelEl = document.getElementById('shorts-active-label');
    const counterEl = document.getElementById('shorts-counter');
    const ytExternalEl = document.getElementById('shorts-yt-external');
    const total = activeShortsList.length;
    if (total === 0) return;

    const prevIdx = (currentShortsIdx - 1 + total) % total;
    const nextIdx = (currentShortsIdx + 1) % total;
    const farPrevIdx = (currentShortsIdx - 2 + total) % total;
    const farNextIdx = (currentShortsIdx + 2) % total;

    shortsCardEls.forEach((cardEl, idx) => {
      const item = activeShortsList[idx];
      const videoId = extractYouTubeId(item.url);
      const innerEl = cardEl.querySelector('.shorts-card-inner');

      cardEl.classList.remove('is-active', 'is-prev', 'is-next', 'is-far-prev', 'is-far-next', 'is-hidden');

      if (idx === currentShortsIdx) {
        cardEl.classList.add('is-active');
        cardEl.removeAttribute('role');
        cardEl.removeAttribute('tabindex');
        cardEl.removeAttribute('aria-label');

        if (cardEl.dataset.mode !== 'facade' && cardEl.dataset.mode !== 'iframe') {
          innerEl.innerHTML = buildActiveFacadeHtml(item, videoId, Boolean(isInitialBoot && idx === 0));
          cardEl.dataset.mode = 'facade';
        }
      } else {
        if (total === 2) {
          cardEl.classList.add('is-next');
        } else if (idx === prevIdx) {
          cardEl.classList.add('is-prev');
        } else if (idx === nextIdx) {
          cardEl.classList.add('is-next');
        } else if (total >= 5 && idx === farPrevIdx) {
          cardEl.classList.add('is-far-prev');
        } else if (total >= 5 && idx === farNextIdx) {
          cardEl.classList.add('is-far-next');
        } else {
          cardEl.classList.add('is-hidden');
        }

        const isVisibleFlank = !cardEl.classList.contains('is-hidden');
        if (isVisibleFlank) {
          cardEl.setAttribute('role', 'button');
          cardEl.setAttribute('tabindex', '0');
          const ariaText =
            typeof CFG.switchVideoAria === 'function'
              ? CFG.switchVideoAria(item.cleanLabel)
              : `Switch to ${item.cleanLabel}`;
          cardEl.setAttribute('aria-label', ariaText);
          if (cardEl.dataset.mode !== 'poster') {
            innerEl.innerHTML = buildSidePosterHtml(item, videoId);
            cardEl.dataset.mode = 'poster';
          }
        } else {
          cardEl.removeAttribute('role');
          cardEl.removeAttribute('tabindex');
          cardEl.removeAttribute('aria-label');
          if (cardEl.dataset.mode === 'iframe') {
            innerEl.innerHTML = '';
            cardEl.dataset.mode = '';
          }
        }
      }
    });

    const currentItem = activeShortsList[currentShortsIdx];
    if (counterEl) {
      counterEl.textContent = `${pad2(currentShortsIdx + 1)} / ${pad2(total)}`;
    }
    if (activeLabelEl) {
      activeLabelEl.textContent = currentItem.cleanLabel;
    }
    if (ytExternalEl) {
      ytExternalEl.href = currentItem.url;
    }
  }

  function selectShortsItem(index) {
    const total = activeShortsList.length;
    if (total === 0) return;
    currentShortsIdx = ((index % total) + total) % total;
    updateShortsCarousel(false);
  }

  function stepShortsCarousel(delta) {
    selectShortsItem(currentShortsIdx + delta);
  }

  function initShortsShowroom() {
    const stage = document.getElementById('shorts-carousel-stage');
    activeShortsList = getVisibleShortsList();
    if (!stage || activeShortsList.length === 0) return;

    stage.innerHTML = '';
    shortsCardEls = activeShortsList.map((item, idx) => {
      const cardEl = document.createElement('div');
      cardEl.className = 'shorts-card is-hidden';
      cardEl.dataset.idx = String(idx);
      cardEl.dataset.mode = '';

      const innerEl = document.createElement('div');
      innerEl.className = 'shorts-card-inner';
      cardEl.appendChild(innerEl);

      cardEl.addEventListener('click', (e) => {
        if (idx !== currentShortsIdx) {
          selectShortsItem(idx);
          return;
        }
        const playBtn = e.target.closest('[data-play-short]');
        if (playBtn) {
          const videoId = extractYouTubeId(item.url);
          innerEl.innerHTML = buildActiveIframeHtml(item, videoId);
          cardEl.dataset.mode = 'iframe';
        }
      });

      cardEl.addEventListener('keydown', (e) => {
        if (idx !== currentShortsIdx && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          selectShortsItem(idx);
        }
      });

      stage.appendChild(cardEl);
      return cardEl;
    });

    stage.addEventListener(
      'touchstart',
      (e) => {
        shortsTouchStartX = e.changedTouches[0].screenX;
      },
      { passive: true }
    );

    stage.addEventListener(
      'touchend',
      (e) => {
        const deltaX = e.changedTouches[0].screenX - shortsTouchStartX;
        if (Math.abs(deltaX) > 45) {
          stepShortsCarousel(deltaX < 0 ? 1 : -1);
        }
      },
      { passive: true }
    );

    updateShortsCarousel(true);
  }

  /* ------------------------------------------------------------------------
     3. Longform Onboarding Video Facade + Chapter Jumper
     ------------------------------------------------------------------------ */
  function seekLongformVideo(seconds, btn) {
    const videoId = CFG.longformVideoId;
    const frame = document.getElementById('longform-video-frame');
    if (!videoId || !frame) return;

    const embedUrl = `https://www.youtube.com/embed/${videoId}?start=${seconds}&autoplay=1&rel=0&playsinline=1`;
    let iframe = document.getElementById('main-longform-iframe');

    if (!iframe) {
      frame.innerHTML = `
        <iframe
          id="main-longform-iframe"
          src="${embedUrl}"
          title="${escapeHtml(CFG.longformTitle || '매쓰고치 온보딩 및 시계 원리 학습 풀버전')}"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerpolicy="strict-origin-when-cross-origin"
          allowfullscreen>
        </iframe>
      `;
    } else {
      iframe.src = embedUrl;
    }

    document.querySelectorAll('.chapter-jump-btn').forEach((el) => {
      el.classList.remove('active');
      el.setAttribute('aria-pressed', 'false');
    });
    if (btn) {
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
    }
  }

  function initLongformFacade() {
    const facadeBtn = document.getElementById('longform-facade-btn');
    if (!facadeBtn) return;
    facadeBtn.addEventListener('click', () => {
      const firstChapter = document.querySelector('.chapter-jump-btn');
      seekLongformVideo(0, firstChapter);
    });
  }

  /* ------------------------------------------------------------------------
     4. Lazy PDF.js Worksheet Bank Engine (14 Quizzes · 105 Stages · 257 PDFs)
     ------------------------------------------------------------------------ */
  const PDF_FOLDER = CFG.pdfFolder || 'pdfs/ko';
  const PDF_MANIFEST_URL = CFG.pdfManifestUrl || `${PDF_FOLDER}/manifest.json`;

  let pdfjsReadyPromise = null;
  let pdfInitialized = false;
  let pdfInitPromise = null;
  let pdfCatalogByQuiz = {};
  let currentQuizId = 'add';
  let currentFilteredList = [];
  let currentItemIndex = 0;
  let currentPdfUrl = '';
  let pdfRenderToken = 0;
  const activeRenderTasks = {};

  function ensurePdfJsLoaded() {
    if (typeof window.pdfjsLib !== 'undefined') {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN_BASE}/pdf.worker.min.js`;
      return Promise.resolve(window.pdfjsLib);
    }
    if (pdfjsReadyPromise) return pdfjsReadyPromise;

    pdfjsReadyPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${PDFJS_CDN_BASE}/pdf.min.js`;
      script.async = true;
      script.onload = () => {
        if (typeof window.pdfjsLib !== 'undefined') {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS_CDN_BASE}/pdf.worker.min.js`;
          resolve(window.pdfjsLib);
        } else {
          reject(new Error('pdfjsLib did not initialize'));
        }
      };
      script.onerror = () => reject(new Error('Failed to load pdf.min.js'));
      document.head.appendChild(script);
    });

    return pdfjsReadyPromise;
  }

  function formatLevelOptionLabel(levelNum, rawLabel) {
    let clean = (rawLabel || '').trim();
    const dashIdx = clean.indexOf(' - ');
    if (dashIdx !== -1 && clean.slice(dashIdx + 3).match(/^Lv\.\s*\d+/i)) {
      clean = clean.slice(dashIdx + 3).trim();
    }
    const alreadyPrefixed = /^(\d+단계|Level\s*\d+|Lv\.\s*\d+|レベル\s*\d+|第\s*\d+\s*[關关]|단계\s*\d+)/i.test(clean);
    if (alreadyPrefixed) return clean;
    const prefix = typeof CFG.stageLabel === 'function' ? CFG.stageLabel(levelNum) : `Lv.${levelNum}`;
    return clean ? `${prefix} · ${clean}` : prefix;
  }

  function buildCatalogFromManifest(manifest) {
    pdfCatalogByQuiz = {};
    let totalPdfs = 0;

    (manifest.quizzes || []).forEach((q) => {
      const flatItems = [];
      const levels = (q.levels || []).map((lv) => {
        const lvOptionLabel = formatLevelOptionLabel(lv.level, lv.label);
        const items = (lv.items || []).map((it) => {
          const relFile = it.file;
          const baseName = relFile.split('/').pop();
          const fullUrl = `${PDF_FOLDER}/${relFile}`;
          const displayTitle = `${q.label} · Lv.${lv.level} · ${it.label}`;
          const obj = {
            quizId: q.id,
            quizLabel: q.label,
            stage: lv.level,
            levelLabel: lvOptionLabel,
            opt: it.opt,
            optLabel: it.label,
            fileName: baseName,
            url: fullUrl,
            displayTitle
          };
          flatItems.push(obj);
          return obj;
        });
        return { level: lv.level, label: lvOptionLabel, items };
      });

      pdfCatalogByQuiz[q.id] = {
        id: q.id,
        category: q.category,
        label: q.label,
        levels,
        flatItems
      };
      totalPdfs += flatItems.length;

      const badgeEl = document.getElementById(`count-${q.id}`);
      if (badgeEl) badgeEl.textContent = String(flatItems.length);
    });

    const totalEl = document.getElementById('pdf-total-count');
    if (totalEl && totalPdfs > 0) {
      totalEl.textContent = String(totalPdfs);
    }
  }

  function setCanvasLoading(isLoading) {
    document.querySelectorAll('.mc-canvas-trigger').forEach((el) => {
      el.classList.toggle('is-loading', isLoading);
    });
  }

  function updateNavButtons() {
    const prevBtn = document.getElementById('pdf-prev-btn');
    const nextBtn = document.getElementById('pdf-next-btn');
    const randBtn = document.getElementById('pdf-random-btn');

    if (prevBtn) prevBtn.disabled = currentItemIndex <= 0;
    if (nextBtn) nextBtn.disabled = currentItemIndex >= currentFilteredList.length - 1;
    if (randBtn) randBtn.disabled = currentFilteredList.length <= 1;
  }

  async function renderPdfPageToCanvas(pdfDoc, pageNum, canvasId, token) {
    if (token !== pdfRenderToken) return;
    if (activeRenderTasks[canvasId]) {
      try {
        activeRenderTasks[canvasId].cancel();
      } catch (_) {}
    }

    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const page = await pdfDoc.getPage(pageNum);
    if (token !== pdfRenderToken) return;

    const viewport = page.getViewport({ scale: 1.75 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const renderTask = page.render({ canvasContext: ctx, viewport });
    activeRenderTasks[canvasId] = renderTask;
    await renderTask.promise;
  }

  async function loadPdfItem(item) {
    updateNavButtons();
    const myToken = ++pdfRenderToken;

    currentPdfUrl = item.url;
    const titleEl = document.getElementById('current-pdf-title');
    const openBtn = document.getElementById('pdf-open-btn');
    const dlBtn = document.getElementById('pdf-download-btn');
    if (titleEl) titleEl.textContent = item.displayTitle;
    if (openBtn) openBtn.href = item.url;
    if (dlBtn) {
      dlBtn.href = item.url;
      dlBtn.setAttribute('download', item.fileName);
    }

    const statusMsg = document.getElementById('pdf-status-msg');
    const colPage2 = document.getElementById('pdf-col-page2');
    if (statusMsg) statusMsg.hidden = true;
    setCanvasLoading(true);

    try {
      const pdfjsLib = await ensurePdfJsLoaded();
      if (myToken !== pdfRenderToken) return;

      const pdfDoc = await pdfjsLib.getDocument({
        url: item.url,
        cMapUrl: `${PDFJS_CDN_BASE}/cmaps/`,
        cMapPacked: true,
        standardFontDataUrl: `${PDFJS_CDN_BASE}/standard_fonts/`
      }).promise;
      if (myToken !== pdfRenderToken) return;

      await renderPdfPageToCanvas(pdfDoc, 1, 'pdfCanvasPage1', myToken);

      if (pdfDoc.numPages >= 2) {
        if (colPage2) colPage2.hidden = false;
        await renderPdfPageToCanvas(pdfDoc, 2, 'pdfCanvasPage2', myToken);
      } else if (colPage2) {
        colPage2.hidden = true;
      }

      if (myToken === pdfRenderToken) {
        setCanvasLoading(false);
      }
    } catch (err) {
      if (err && err.name === 'RenderingCancelledException') return;
      if (myToken !== pdfRenderToken) return;
      setCanvasLoading(false);
      console.warn('PDF load warning:', err);
      if (statusMsg) {
        statusMsg.innerHTML =
          typeof CFG.pdfErrorHtml === 'function'
            ? CFG.pdfErrorHtml(item.url, PDF_FOLDER, item.fileName)
            : `Could not load <code>${escapeHtml(item.url)}</code>.`;
        statusMsg.hidden = false;
      }
    }
  }

  function populatePdfNumbersForStage(stageNum, targetOpt) {
    const numSelect = document.getElementById('pdf-num-select');
    const quiz = pdfCatalogByQuiz[currentQuizId];
    if (!numSelect || !quiz) return;

    const lvObj = quiz.levels.find((l) => l.level === stageNum) || quiz.levels[0];
    if (!lvObj) return;

    const stageItems = lvObj.items;
    numSelect.innerHTML = stageItems
      .map((item) => `<option value="${escapeHtml(item.opt)}">${escapeHtml(item.optLabel)}</option>`)
      .join('');

    const chosenItem = targetOpt
      ? stageItems.find((x) => x.opt === targetOpt) || stageItems[0]
      : stageItems[0];

    if (chosenItem) {
      numSelect.value = chosenItem.opt;
      currentItemIndex = currentFilteredList.indexOf(chosenItem);
      loadPdfItem(chosenItem);
    }
  }

  function selectPdfSubject(subjectKey, btnEl) {
    if (!pdfInitialized) {
      bootstrapPdfLibrary(subjectKey, btnEl);
      return;
    }

    currentQuizId = subjectKey;
    document.querySelectorAll('#pdf-subject-tabs .pdf-subject-btn').forEach((b) => {
      const isCurrent = b === btnEl || (!btnEl && b.dataset.subj === subjectKey);
      b.classList.toggle('active', isCurrent);
      b.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });

    const quiz = pdfCatalogByQuiz[subjectKey];
    currentFilteredList = quiz ? quiz.flatItems : [];
    const stageSelect = document.getElementById('pdf-stage-select');
    const numSelect = document.getElementById('pdf-num-select');
    if (!stageSelect || !numSelect) return;

    if (!quiz || quiz.levels.length === 0) {
      stageSelect.innerHTML = `<option value="">${escapeHtml(CFG.emptyStageText || '등록된 단계 없음')}</option>`;
      numSelect.innerHTML = '<option value="">-</option>';
      updateNavButtons();
      return;
    }

    stageSelect.innerHTML = quiz.levels
      .map((lv) => `<option value="${lv.level}">${escapeHtml(lv.label)}</option>`)
      .join('');

    populatePdfNumbersForStage(quiz.levels[0].level, null);
  }

  function onPdfStageChange() {
    const stageSelect = document.getElementById('pdf-stage-select');
    if (!stageSelect) return;
    const stageVal = parseInt(stageSelect.value, 10);
    if (!isNaN(stageVal)) {
      populatePdfNumbersForStage(stageVal, null);
    }
  }

  function onPdfNumberChange() {
    const stageSelect = document.getElementById('pdf-stage-select');
    const numSelect = document.getElementById('pdf-num-select');
    if (!stageSelect || !numSelect) return;
    const stageVal = parseInt(stageSelect.value, 10);
    const optVal = numSelect.value;
    const foundIdx = currentFilteredList.findIndex((x) => x.stage === stageVal && x.opt === optVal);
    if (foundIdx !== -1) {
      currentItemIndex = foundIdx;
      loadPdfItem(currentFilteredList[foundIdx]);
    }
  }

  function stepPdfItem(delta) {
    if (!pdfInitialized) {
      bootstrapPdfLibrary();
      return;
    }
    if (currentFilteredList.length === 0) return;
    const nextIdx = currentItemIndex + delta;
    if (nextIdx < 0 || nextIdx >= currentFilteredList.length) return;

    const nextItem = currentFilteredList[nextIdx];
    const stageSelect = document.getElementById('pdf-stage-select');
    if (stageSelect) stageSelect.value = String(nextItem.stage);
    populatePdfNumbersForStage(nextItem.stage, nextItem.opt);
  }

  function pickRandomPdfItem() {
    if (!pdfInitialized) {
      bootstrapPdfLibrary();
      return;
    }
    if (currentFilteredList.length <= 1) return;
    let randIdx = currentItemIndex;
    while (randIdx === currentItemIndex) {
      randIdx = Math.floor(Math.random() * currentFilteredList.length);
    }
    const randItem = currentFilteredList[randIdx];
    const stageSelect = document.getElementById('pdf-stage-select');
    if (stageSelect) stageSelect.value = String(randItem.stage);
    populatePdfNumbersForStage(randItem.stage, randItem.opt);
  }

  function openCurrentPdfInNewTab() {
    if (currentPdfUrl) {
      window.open(currentPdfUrl, '_blank', 'noopener,noreferrer');
    }
  }

  function bootstrapPdfLibrary(preferredQuizId, preferredBtn) {
    if (pdfInitPromise) {
      if (preferredQuizId) {
        pdfInitPromise.then(() => selectPdfSubject(preferredQuizId, preferredBtn));
      }
      return pdfInitPromise;
    }

    setCanvasLoading(true);
    pdfInitPromise = (async () => {
      try {
        const res = await fetch(PDF_MANIFEST_URL, { cache: 'no-cache' });
        if (res.ok) {
          const manifest = await res.json();
          buildCatalogFromManifest(manifest);
        }
      } catch (err) {
        console.warn('PDF manifest load warning:', err);
      }

      pdfInitialized = true;
      const firstQuiz =
        preferredQuizId && pdfCatalogByQuiz[preferredQuizId]
          ? preferredQuizId
          : pdfCatalogByQuiz.add
            ? 'add'
            : Object.keys(pdfCatalogByQuiz)[0] || 'add';
      const targetBtn =
        preferredBtn || document.querySelector(`.pdf-subject-btn[data-subj="${firstQuiz}"]`);
      selectPdfSubject(firstQuiz, targetBtn);
    })();

    return pdfInitPromise;
  }

  function initLazyPdfBank() {
    const section = document.getElementById('pdf-bank-section');
    if (!section) return;

    if (!('IntersectionObserver' in window)) {
      bootstrapPdfLibrary();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          bootstrapPdfLibrary();
        }
      },
      { rootMargin: '500px 0px' }
    );
    observer.observe(section);
  }

  window.stepShortsCarousel = stepShortsCarousel;
  window.selectPdfSubject = selectPdfSubject;
  window.onPdfStageChange = onPdfStageChange;
  window.onPdfNumberChange = onPdfNumberChange;
  window.stepPdfItem = stepPdfItem;
  window.pickRandomPdfItem = pickRandomPdfItem;
  window.openCurrentPdfInNewTab = openCurrentPdfInNewTab;
  window.seekLongformVideo = seekLongformVideo;

  document.addEventListener('DOMContentLoaded', () => {
    initStickyHeaderState();
    initScrollMotionFallbacks();
    initNavigation();
    initShortsShowroom();
    initLongformFacade();
    initLazyPdfBank();
  });
})();
