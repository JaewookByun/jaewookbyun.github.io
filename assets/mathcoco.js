/* MathCoco Shared Interactive Engine
 * Reads per-language configuration from window.MATHCOCO_CONFIG:
 * {
 *   pdfFolder: 'pdf-ko' | 'pdf',
 *   subjectLabels: { add, sub, mul, div, clock },
 *   stageLabel: (stage) => ...,
 *   emptyStageText: '...',
 *   displayTitle: (subjLabel, stage, num, fileName) => ...,
 *   pdfErrorHtml: (url, folder, fileName) => ...,
 *   shortsList: [ { label, title, url, publishAt? } ],
 *   switchVideoAria: (label) => ...,
 *   longformVideoId: 'wf1RxHSHKQE' | null,
 *   clock: {
 *     am, pm, mode24, btnTo24, btnTo12,
 *     formatTime: (padH, padM) => ...,
 *     dialFont: 'Pretendard' | 'Inter' | ...
 *   }
 * }
 */
(function () {
    'use strict';

    const CFG = window.MATHCOCO_CONFIG || {};

    if (typeof AOS !== 'undefined') {
        AOS.init({ duration: 800, once: true });
    }

    /* =========================================================================
       0. PDF Worksheet Bank Engine (pdfs/{lang}/manifest.json — 10 Quizzes)
       ========================================================================= */
    if (typeof pdfjsLib !== 'undefined') {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }

    const PDF_FOLDER = CFG.pdfFolder || 'pdfs/en';
    const PDF_MANIFEST_URL = CFG.pdfManifestUrl || `${PDF_FOLDER}/manifest.json`;

    let pdfCatalogByQuiz = {};
    let currentQuizId = 'add';
    let currentFilteredList = [];
    let currentItemIndex = 0;
    let currentPdfUrl = '';
    let pdfRenderToken = 0;
    const activeRenderTasks = {};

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

    function escapeHtmlOption(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function buildCatalogFromManifest(manifest) {
        pdfCatalogByQuiz = {};
        let totalPdfs = 0;

        (manifest.quizzes || []).forEach(q => {
            const flatItems = [];
            const levels = (q.levels || []).map(lv => {
                const lvOptionLabel = formatLevelOptionLabel(lv.level, lv.label);
                const items = (lv.items || []).map(it => {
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
            if (badgeEl) badgeEl.textContent = flatItems.length;
        });

        const totalEl = document.getElementById('pdf-total-count');
        if (totalEl && totalPdfs > 0) {
            totalEl.textContent = totalPdfs;
        }
    }

    async function initPdfLibrary() {
        if (!document.getElementById('pdf-subject-tabs')) return;

        try {
            const res = await fetch(PDF_MANIFEST_URL, { cache: 'no-cache' });
            if (res.ok) {
                const manifest = await res.json();
                buildCatalogFromManifest(manifest);
            }
        } catch (err) {
            console.warn('PDF manifest load warning:', err);
        }

        const firstQuiz = pdfCatalogByQuiz.add ? 'add' : Object.keys(pdfCatalogByQuiz)[0] || 'add';
        selectPdfSubject(firstQuiz, document.querySelector(`.pdf-subject-btn[data-subj="${firstQuiz}"]`));
    }

    function selectPdfSubject(subjectKey, btnEl) {
        currentQuizId = subjectKey;
        if (btnEl) {
            document.querySelectorAll('#pdf-subject-tabs .pdf-subject-btn').forEach(b => b.classList.remove('active'));
            btnEl.classList.add('active');
        }

        const quiz = pdfCatalogByQuiz[subjectKey];
        currentFilteredList = quiz ? quiz.flatItems : [];
        const stageSelect = document.getElementById('pdf-stage-select');
        const numSelect = document.getElementById('pdf-num-select');
        if (!stageSelect || !numSelect) return;

        if (!quiz || quiz.levels.length === 0) {
            stageSelect.innerHTML = `<option value="">${escapeHtmlOption(CFG.emptyStageText || 'No stages available')}</option>`;
            numSelect.innerHTML = '<option value="">-</option>';
            updateNavButtons();
            return;
        }

        stageSelect.innerHTML = quiz.levels
            .map(lv => `<option value="${lv.level}">${escapeHtmlOption(lv.label)}</option>`)
            .join('');

        populatePdfNumbersForStage(quiz.levels[0].level);
    }

    function populatePdfNumbersForStage(stageNum, targetOpt = null) {
        const numSelect = document.getElementById('pdf-num-select');
        const quiz = pdfCatalogByQuiz[currentQuizId];
        if (!numSelect || !quiz) return;

        const lvObj = quiz.levels.find(l => l.level === stageNum) || quiz.levels[0];
        if (!lvObj) return;

        const stageItems = lvObj.items;
        numSelect.innerHTML = stageItems
            .map(item => `<option value="${escapeHtmlOption(item.opt)}">${escapeHtmlOption(item.optLabel)}</option>`)
            .join('');

        const chosenItem = targetOpt
            ? (stageItems.find(x => x.opt === targetOpt) || stageItems[0])
            : stageItems[0];

        if (chosenItem) {
            numSelect.value = chosenItem.opt;
            currentItemIndex = currentFilteredList.indexOf(chosenItem);
            loadPdfItem(chosenItem);
        }
    }

    function onPdfStageChange() {
        const stageVal = parseInt(document.getElementById('pdf-stage-select').value, 10);
        if (!isNaN(stageVal)) {
            populatePdfNumbersForStage(stageVal);
        }
    }

    function onPdfNumberChange() {
        const stageVal = parseInt(document.getElementById('pdf-stage-select').value, 10);
        const optVal = document.getElementById('pdf-num-select').value;
        const foundIdx = currentFilteredList.findIndex(x => x.stage === stageVal && x.opt === optVal);
        if (foundIdx !== -1) {
            currentItemIndex = foundIdx;
            loadPdfItem(currentFilteredList[foundIdx]);
        }
    }

    function stepPdfItem(delta) {
        if (currentFilteredList.length === 0) return;
        const nextIdx = currentItemIndex + delta;
        if (nextIdx < 0 || nextIdx >= currentFilteredList.length) return;

        const nextItem = currentFilteredList[nextIdx];
        document.getElementById('pdf-stage-select').value = nextItem.stage;
        populatePdfNumbersForStage(nextItem.stage, nextItem.opt);
    }

    function pickRandomPdfItem() {
        if (currentFilteredList.length <= 1) return;
        let randIdx = currentItemIndex;
        while (randIdx === currentItemIndex) {
            randIdx = Math.floor(Math.random() * currentFilteredList.length);
        }
        const randItem = currentFilteredList[randIdx];
        document.getElementById('pdf-stage-select').value = randItem.stage;
        populatePdfNumbersForStage(randItem.stage, randItem.opt);
    }

    function updateNavButtons() {
        const prevBtn = document.getElementById('pdf-prev-btn');
        const nextBtn = document.getElementById('pdf-next-btn');
        const randBtn = document.getElementById('pdf-random-btn');

        if (prevBtn) prevBtn.disabled = (currentItemIndex <= 0);
        if (nextBtn) nextBtn.disabled = (currentItemIndex >= currentFilteredList.length - 1);
        if (randBtn) randBtn.disabled = (currentFilteredList.length <= 1);
    }

    async function renderPdfPageToCanvas(pdfDoc, pageNum, canvasId, token) {
        if (token !== pdfRenderToken) return;
        if (activeRenderTasks[canvasId]) {
            try { activeRenderTasks[canvasId].cancel(); } catch (_) {}
        }

        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const page = await pdfDoc.getPage(pageNum);
        if (token !== pdfRenderToken) return;

        const viewport = page.getViewport({ scale: 1.8 });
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
        if (statusMsg) statusMsg.classList.add('d-none');

        if (typeof pdfjsLib === 'undefined') return;

        try {
            const pdfDoc = await pdfjsLib.getDocument({
                url: item.url,
                cMapUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
                cMapPacked: true,
                standardFontDataUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/standard_fonts/'
            }).promise;
            if (myToken !== pdfRenderToken) return;

            await renderPdfPageToCanvas(pdfDoc, 1, 'pdfCanvasPage1', myToken);

            if (pdfDoc.numPages >= 2) {
                if (colPage2) colPage2.classList.remove('d-none');
                await renderPdfPageToCanvas(pdfDoc, 2, 'pdfCanvasPage2', myToken);
            } else if (colPage2) {
                colPage2.classList.add('d-none');
            }
        } catch (err) {
            if (err && err.name === 'RenderingCancelledException') return;
            if (myToken !== pdfRenderToken) return;
            console.warn('PDF load warning:', err);
            if (statusMsg) {
                statusMsg.innerHTML = typeof CFG.pdfErrorHtml === 'function'
                    ? CFG.pdfErrorHtml(item.url, PDF_FOLDER, item.fileName)
                    : `📂 Could not load <code>${item.url}</code>.`;
                statusMsg.classList.remove('d-none');
            }
        }
    }

    function openCurrentPdfInNewTab() {
        if (currentPdfUrl) {
            window.open(currentPdfUrl, '_blank', 'noopener,noreferrer');
        }
    }

    /* =========================================================================
       1. Click-to-Play 3D YouTube Shorts Carousel
       ========================================================================= */
    const SHORTS_LIST = Array.isArray(CFG.shortsList) ? CFG.shortsList : [];
    let activeShortsList = [];
    let currentShortsIdx = 0;
    let shortsTouchStartX = 0;
    let shortsCardEls = [];
    let shortsDotEls = [];

    function getVisibleShortsList() {
        const nowMs = Date.now();
        return SHORTS_LIST.filter(item => {
            if (!item || !item.url) return false;
            if (!item.publishAt) return true;
            const publishMs = Date.parse(item.publishAt);
            return isNaN(publishMs) || nowMs >= publishMs;
        });
    }

    function extractYouTubeId(input) {
        if (!input) return '';
        const trimmed = input.trim();
        if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
        const match = trimmed.match(/(?:shorts\/|youtu\.be\/|v=|embed\/)([a-zA-Z0-9_-]{11})/);
        return match ? match[1] : '';
    }

    function escapeAttr(str) {
        return String(str || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function buildActiveIframeHtml(item, videoId) {
        const titleAttr = escapeAttr(item.title || item.label);
        return `
            <iframe
                src="https://www.youtube.com/embed/${videoId}?rel=0&playsinline=1"
                title="${titleAttr}"
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerpolicy="strict-origin-when-cross-origin"
                allowfullscreen>
            </iframe>
        `;
    }

    function buildSidePosterHtml(item, videoId) {
        const labelAttr = escapeAttr(item.label);
        return `
            <div class="shorts-side-poster">
                <img src="https://i.ytimg.com/vi/${videoId}/oar2.jpg"
                     alt="${labelAttr}"
                     loading="lazy"
                     onerror="this.onerror=null; this.src='https://i.ytimg.com/vi/${videoId}/hqdefault.jpg';">
                <div class="shorts-side-overlay">
                    <span class="shorts-side-badge">${item.label}</span>
                </div>
            </div>
        `;
    }

    function updateShortsCarousel() {
        const activeLabelEl = document.getElementById('shorts-active-label');
        const ytExternalEl = document.getElementById('shorts-yt-external');
        const total = activeShortsList.length;
        if (total === 0) return;

        const prevIdx = (currentShortsIdx - 1 + total) % total;
        const nextIdx = (currentShortsIdx + 1) % total;

        shortsCardEls.forEach((cardEl, idx) => {
            const item = activeShortsList[idx];
            const videoId = extractYouTubeId(item.url);
            const innerEl = cardEl.querySelector('.shorts-card-inner');

            cardEl.classList.remove('is-active', 'is-prev', 'is-next', 'is-hidden');

            if (idx === currentShortsIdx) {
                cardEl.classList.add('is-active');
                cardEl.removeAttribute('role');
                cardEl.removeAttribute('tabindex');
                cardEl.removeAttribute('aria-label');

                if (cardEl.dataset.mode !== 'iframe') {
                    innerEl.innerHTML = buildActiveIframeHtml(item, videoId);
                    cardEl.dataset.mode = 'iframe';
                }
            } else {
                if (total === 2) {
                    cardEl.classList.add('is-next');
                } else if (idx === prevIdx) {
                    cardEl.classList.add('is-prev');
                } else if (idx === nextIdx) {
                    cardEl.classList.add('is-next');
                } else {
                    cardEl.classList.add('is-hidden');
                }

                cardEl.setAttribute('role', 'button');
                cardEl.setAttribute('tabindex', '0');
                const ariaText = typeof CFG.switchVideoAria === 'function'
                    ? CFG.switchVideoAria(item.label)
                    : `Switch to ${item.label}`;
                cardEl.setAttribute('aria-label', ariaText);

                if (cardEl.dataset.mode !== 'poster') {
                    innerEl.innerHTML = buildSidePosterHtml(item, videoId);
                    cardEl.dataset.mode = 'poster';
                }
            }
        });

        shortsDotEls.forEach((dotEl, idx) => {
            const isActive = (idx === currentShortsIdx);
            dotEl.classList.toggle('active', isActive);
            dotEl.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });

        const currentItem = activeShortsList[currentShortsIdx];
        if (activeLabelEl) activeLabelEl.textContent = currentItem.label;
        if (ytExternalEl) ytExternalEl.href = currentItem.url;
    }

    function selectShortsItem(index) {
        const total = activeShortsList.length;
        if (total === 0) return;
        currentShortsIdx = ((index % total) + total) % total;
        updateShortsCarousel();
    }

    function stepShortsCarousel(delta) {
        selectShortsItem(currentShortsIdx + delta);
    }

    function initShortsShowroom() {
        const stage = document.getElementById('shorts-carousel-stage');
        const dotsWrap = document.getElementById('shorts-carousel-dots');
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

            cardEl.addEventListener('click', () => {
                if (idx !== currentShortsIdx) {
                    selectShortsItem(idx);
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

        if (dotsWrap) {
            dotsWrap.innerHTML = '';
            shortsDotEls = activeShortsList.map((item, idx) => {
                const dotBtn = document.createElement('button');
                dotBtn.type = 'button';
                dotBtn.className = 'shorts-dot-btn';
                dotBtn.setAttribute('role', 'tab');
                dotBtn.setAttribute('aria-label', item.label);
                dotBtn.addEventListener('click', () => selectShortsItem(idx));
                dotsWrap.appendChild(dotBtn);
                return dotBtn;
            });
        }

        stage.addEventListener('touchstart', (e) => {
            shortsTouchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        stage.addEventListener('touchend', (e) => {
            const deltaX = e.changedTouches[0].screenX - shortsTouchStartX;
            if (Math.abs(deltaX) > 45) {
                stepShortsCarousel(deltaX < 0 ? 1 : -1);
            }
        }, { passive: true });

        updateShortsCarousel();
    }

    /* =========================================================================
       1-2. Longform Onboarding Video Chapter Jumper (Optional)
       ========================================================================= */
    function seekLongformVideo(seconds, btn) {
        const videoId = CFG.longformVideoId;
        if (!videoId) return;

        const allBtns = document.querySelectorAll('.chapter-jump-btn');
        allBtns.forEach(b => b.classList.remove('active'));
        if (btn) {
            btn.classList.add('active');
        } else {
            allBtns.forEach(b => {
                const onclick = b.getAttribute('onclick') || '';
                if (onclick.includes(`(${seconds},`)) {
                    b.classList.add('active');
                }
            });
        }

        const iframe = document.getElementById('main-longform-iframe');
        if (iframe) {
            iframe.src = `https://www.youtube.com/embed/${videoId}?start=${seconds}&autoplay=1&rel=0&playsinline=1`;
        }

        const section = document.getElementById('onboarding-video-section');
        if (section) {
            section.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    /* =========================================================================
       2. Simulator Tab Switcher (Clock vs Vertical Math)
       ========================================================================= */
    function switchSimTab(type, btn) {
        document.querySelectorAll('.sim-nav-btn').forEach(b => b.classList.remove('active'));
        if (btn) btn.classList.add('active');

        const clockBox = document.getElementById('sim-box-clock');
        const mathBox = document.getElementById('sim-box-math');
        if (!clockBox || !mathBox) return;

        if (type === 'clock') {
            mathBox.classList.add('d-none');
            clockBox.classList.remove('d-none');
            resizeSkyCanvas();
            setupClockHiDPI();
            renderClock();
        } else {
            clockBox.classList.add('d-none');
            mathBox.classList.remove('d-none');
            initMathFullCanvas(true);
        }
    }

    /* =========================================================================
       3. Celestial Sky Canvas (Sun, Moon, Stars - HiDPI)
       ========================================================================= */
    const skyCanvas = document.getElementById('skyCelestialCanvas');
    const skyCtx = skyCanvas ? skyCanvas.getContext('2d') : null;
    let skyWidthCss = 0;
    let skyHeightCss = 0;

    const stars = [
        { x: 0.12, y: 0.22, r: 2.2 },
        { x: 0.25, y: 0.45, r: 2.8 },
        { x: 0.38, y: 0.18, r: 1.8 },
        { x: 0.62, y: 0.32, r: 3.2 },
        { x: 0.75, y: 0.16, r: 2.0 },
        { x: 0.88, y: 0.38, r: 2.6 },
        { x: 0.50, y: 0.52, r: 1.8 }
    ];

    function resizeSkyCanvas() {
        if (!skyCanvas || !skyCtx) return;
        const container = skyCanvas.parentElement;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        skyWidthCss = container.clientWidth;
        skyHeightCss = container.clientHeight;
        if (!skyWidthCss || !skyHeightCss) return;

        skyCanvas.width = Math.round(skyWidthCss * dpr);
        skyCanvas.height = Math.round(skyHeightCss * dpr);
        skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function renderCelestialSky() {
        if (!skyCtx) return;
        const w = skyWidthCss;
        const h = skyHeightCss;
        if (!w || !h) return;

        skyCtx.clearRect(0, 0, w, h);
        const hourFloat = currentHour + currentMinute / 60;

        let nightFactor = 0;
        if (hourFloat >= 20 || hourFloat <= 5) nightFactor = 1;
        else if (hourFloat > 5 && hourFloat < 6.5) nightFactor = (6.5 - hourFloat) / 1.5;
        else if (hourFloat > 18.5 && hourFloat < 20) nightFactor = (hourFloat - 18.5) / 1.5;

        if (nightFactor > 0) {
            stars.forEach(s => {
                skyCtx.beginPath();
                skyCtx.arc(w * s.x, h * s.y, s.r, 0, Math.PI * 2);
                skyCtx.fillStyle = `rgba(255, 255, 255, ${0.85 * nightFactor})`;
                skyCtx.fill();
            });
        }

        if (hourFloat >= 5.5 && hourFloat <= 18.5) {
            const sunProgress = (hourFloat - 5.5) / 13;
            const sunX = w * (0.05 + sunProgress * 0.90);
            const sunY = h * (0.75 - 0.55 * Math.sin(sunProgress * Math.PI));

            skyCtx.beginPath();
            skyCtx.arc(sunX, sunY, 26, 0, Math.PI * 2);
            skyCtx.fillStyle = 'rgba(255, 209, 102, 0.22)';
            skyCtx.fill();

            skyCtx.beginPath();
            skyCtx.arc(sunX, sunY, 16, 0, Math.PI * 2);
            skyCtx.fillStyle = '#FFAA00';
            skyCtx.fill();

            skyCtx.beginPath();
            skyCtx.arc(sunX, sunY, 12, 0, Math.PI * 2);
            skyCtx.fillStyle = '#FFF0A8';
            skyCtx.fill();
        }

        const isMoonTime = hourFloat >= 17.5 || hourFloat <= 6.5;
        if (isMoonTime) {
            const moonHour = hourFloat >= 17.5 ? hourFloat - 17.5 : hourFloat + 6.5;
            const moonProgress = moonHour / 13;
            const moonX = w * (0.08 + moonProgress * 0.84);
            const moonY = h * (0.72 - 0.50 * Math.sin(moonProgress * Math.PI));

            skyCtx.save();
            skyCtx.beginPath();
            skyCtx.arc(moonX, moonY, 15, 0, Math.PI * 2);
            skyCtx.fillStyle = '#FFF3B0';
            skyCtx.fill();

            skyCtx.globalCompositeOperation = 'destination-out';
            skyCtx.beginPath();
            skyCtx.arc(moonX + 7, moonY - 3, 13, 0, Math.PI * 2);
            skyCtx.fill();
            skyCtx.restore();
        }
    }

    /* =========================================================================
       4. Hands-On Interactive 24h Clock Simulator (HiDPI)
       ========================================================================= */
    const clockCanvas = document.getElementById('interactiveClockCanvas');
    const clockCtx = clockCanvas ? clockCanvas.getContext('2d') : null;
    const digitalTimeEl = document.getElementById('clock-digital-time');
    const ampmBadgeEl = document.getElementById('clock-ampm-badge');
    const clockModeBtnEl = document.getElementById('clock-mode-btn');
    const skyBg = document.getElementById('sky-gradient-bg');

    const CLOCK_CFG = Object.assign({
        am: 'AM',
        pm: 'PM',
        mode24: '24H',
        btnTo24: '24H View',
        btnTo12: '12H View',
        formatTime: (padH, padM) => `${padH}:${padM}`,
        dialFont: 'Inter, sans-serif'
    }, CFG.clock || {});

    let clockSizeCss = 310;
    let currentHour = 15;
    let currentMinute = 0;
    let is24HourMode = false;
    let isDraggingHand = false;

    function setupClockHiDPI() {
        if (!clockCanvas || !clockCtx) return;
        const rect = clockCanvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        clockSizeCss = rect.width > 0 ? rect.width : 310;
        clockCanvas.width = Math.round(clockSizeCss * dpr);
        clockCanvas.height = Math.round(clockSizeCss * dpr);
        clockCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function toggleClock24Mode() {
        is24HourMode = !is24HourMode;
        if (clockModeBtnEl) {
            clockModeBtnEl.textContent = is24HourMode ? CLOCK_CFG.btnTo12 : CLOCK_CFG.btnTo24;
        }
        renderClock();
    }

    function renderClock() {
        if (!clockCtx) return;
        const w = clockSizeCss;
        const h = clockSizeCss;
        const cx = w / 2;
        const cy = h / 2;
        const r = w / 2 - 14;

        clockCtx.clearRect(0, 0, w, h);

        const dialGrad = clockCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
        dialGrad.addColorStop(0, '#FFFFFF');
        dialGrad.addColorStop(0.85, '#F8FAFC');
        dialGrad.addColorStop(1, '#EFF6FF');

        clockCtx.beginPath();
        clockCtx.arc(cx, cy, r, 0, Math.PI * 2);
        clockCtx.fillStyle = dialGrad;
        clockCtx.fill();

        clockCtx.beginPath();
        clockCtx.arc(cx, cy, r - 4, 0, Math.PI * 2);
        clockCtx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        clockCtx.lineWidth = 3;
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
        clockCtx.strokeStyle = 'rgba(255, 118, 117, 0.35)';
        clockCtx.lineWidth = 2.5;
        clockCtx.stroke();

        const tickTrackRadius = r * 0.88;
        for (let i = 0; i < 60; i++) {
            const angle = (i * 6 - 90) * (Math.PI / 180);
            const isFiveMin = (i % 5 === 0);
            const tickLen = isFiveMin ? r * 0.08 : r * 0.04;

            const isCurMin = (i === currentMinute);
            const isCurHour = (i === (currentHour % 12) * 5);

            clockCtx.beginPath();
            const outerX = cx + tickTrackRadius * Math.cos(angle);
            const outerY = cy + tickTrackRadius * Math.sin(angle);
            const innerX = cx + (tickTrackRadius - tickLen) * Math.cos(angle);
            const innerY = cy + (tickTrackRadius - tickLen) * Math.sin(angle);

            clockCtx.moveTo(innerX, innerY);
            clockCtx.lineTo(outerX, outerY);
            clockCtx.lineWidth = isFiveMin ? 2.5 : 1.2;
            clockCtx.lineCap = 'round';

            if (isCurMin) clockCtx.strokeStyle = '#00B894';
            else if (isCurHour) clockCtx.strokeStyle = '#5843E4';
            else clockCtx.strokeStyle = isFiveMin ? '#334155' : '#CBD5E1';
            clockCtx.stroke();

            if (isFiveMin) {
                const baseHourVal = (i === 0) ? 12 : i / 5;
                const isSelectedHour = (baseHourVal === ((currentHour % 12 === 0) ? 12 : currentHour % 12));
                let displayRingNum = baseHourVal;
                if (is24HourMode && currentHour >= 12) {
                    displayRingNum = (baseHourVal === 12) ? 12 : baseHourVal + 12;
                } else if (is24HourMode && currentHour < 12 && baseHourVal === 12) {
                    displayRingNum = 0;
                }

                const numRadius = r * 0.65;
                const numX = cx + numRadius * Math.cos(angle);
                const numY = cy + numRadius * Math.sin(angle);

                clockCtx.font = isSelectedHour ? `900 19px ${CLOCK_CFG.dialFont}` : `800 16px ${CLOCK_CFG.dialFont}`;
                clockCtx.textAlign = 'center';
                clockCtx.textBaseline = 'middle';
                clockCtx.fillStyle = isSelectedHour ? '#5843E4' : '#1E293B';
                clockCtx.fillText(displayRingNum.toString(), numX, numY);
            }
        }

        const hourDeg = (currentHour % 12 + currentMinute / 60) * 30;
        const minDeg = currentMinute * 6;
        const hourRad = (hourDeg - 90) * (Math.PI / 180);
        const minRad = (minDeg - 90) * (Math.PI / 180);

        const hourLen = r * 0.46;
        const hourTail = hourLen * 0.22;
        const minLen = r * 0.74;
        const minTail = minLen * 0.18;

        const hourProjX = cx + tickTrackRadius * Math.cos(hourRad);
        const hourProjY = cy + tickTrackRadius * Math.sin(hourRad);
        clockCtx.save();
        clockCtx.setLineDash([3, 3]);
        clockCtx.beginPath();
        clockCtx.moveTo(cx + hourLen * Math.cos(hourRad), cy + hourLen * Math.sin(hourRad));
        clockCtx.lineTo(hourProjX, hourProjY);
        clockCtx.strokeStyle = 'rgba(88, 67, 228, 0.55)';
        clockCtx.lineWidth = 1.5;
        clockCtx.stroke();
        clockCtx.restore();

        clockCtx.beginPath();
        clockCtx.arc(hourProjX, hourProjY, 3, 0, Math.PI * 2);
        clockCtx.fillStyle = '#5843E4';
        clockCtx.fill();

        const minProjX = cx + tickTrackRadius * Math.cos(minRad);
        const minProjY = cy + tickTrackRadius * Math.sin(minRad);
        clockCtx.save();
        clockCtx.setLineDash([3, 3]);
        clockCtx.beginPath();
        clockCtx.moveTo(cx + minLen * Math.cos(minRad), cy + minLen * Math.sin(minRad));
        clockCtx.lineTo(minProjX, minProjY);
        clockCtx.strokeStyle = 'rgba(0, 184, 148, 0.65)';
        clockCtx.lineWidth = 1.5;
        clockCtx.stroke();
        clockCtx.restore();

        clockCtx.beginPath();
        clockCtx.arc(minProjX, minProjY, 3, 0, Math.PI * 2);
        clockCtx.fillStyle = '#00B894';
        clockCtx.fill();

        clockCtx.beginPath();
        clockCtx.moveTo(cx - hourTail * Math.cos(hourRad) + 2, cy - hourTail * Math.sin(hourRad) + 3);
        clockCtx.lineTo(cx + hourLen * Math.cos(hourRad) + 2, cy + hourLen * Math.sin(hourRad) + 3);
        clockCtx.strokeStyle = 'rgba(0,0,0,0.12)';
        clockCtx.lineWidth = 7;
        clockCtx.lineCap = 'round';
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.moveTo(cx, cy);
        clockCtx.lineTo(cx - hourTail * Math.cos(hourRad), cy - hourTail * Math.sin(hourRad));
        clockCtx.strokeStyle = '#3B28B0';
        clockCtx.lineWidth = 6;
        clockCtx.lineCap = 'round';
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.moveTo(cx, cy);
        clockCtx.lineTo(cx + hourLen * Math.cos(hourRad), cy + hourLen * Math.sin(hourRad));
        clockCtx.strokeStyle = '#5843E4';
        clockCtx.lineWidth = 7;
        clockCtx.lineCap = 'round';
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.moveTo(cx - minTail * Math.cos(minRad) + 2, cy - minTail * Math.sin(minRad) + 3);
        clockCtx.lineTo(cx + minLen * Math.cos(minRad) + 2, cy + minLen * Math.sin(minRad) + 3);
        clockCtx.strokeStyle = 'rgba(0,0,0,0.1)';
        clockCtx.lineWidth = 5;
        clockCtx.lineCap = 'round';
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.moveTo(cx, cy);
        clockCtx.lineTo(cx - minTail * Math.cos(minRad), cy - minTail * Math.sin(minRad));
        clockCtx.strokeStyle = '#008C70';
        clockCtx.lineWidth = 3.5;
        clockCtx.lineCap = 'round';
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.moveTo(cx, cy);
        clockCtx.lineTo(cx + minLen * Math.cos(minRad), cy + minLen * Math.sin(minRad));
        clockCtx.strokeStyle = '#00B894';
        clockCtx.lineWidth = 4.8;
        clockCtx.lineCap = 'round';
        clockCtx.stroke();

        clockCtx.beginPath();
        clockCtx.arc(cx, cy, 7.5, 0, Math.PI * 2);
        clockCtx.fillStyle = '#E2E8F0';
        clockCtx.fill();

        const capGrad = clockCtx.createRadialGradient(cx, cy, 1, cx, cy, 6);
        capGrad.addColorStop(0, '#FECA57');
        capGrad.addColorStop(1, '#F39C12');
        clockCtx.beginPath();
        clockCtx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        clockCtx.fillStyle = capGrad;
        clockCtx.fill();

        clockCtx.beginPath();
        clockCtx.arc(cx - 1.5, cy - 1.5, 1.8, 0, Math.PI * 2);
        clockCtx.fillStyle = '#FFFFFF';
        clockCtx.fill();

        const domeGrad = clockCtx.createLinearGradient(0, cy - r * 0.78, 0, cy - r * 0.22);
        domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.40)');
        domeGrad.addColorStop(1, 'rgba(255, 255, 255, 0.03)');

        clockCtx.save();
        clockCtx.beginPath();
        clockCtx.moveTo(cx - r * 0.72, cy - r * 0.28);
        clockCtx.bezierCurveTo(cx - r * 0.45, cy - r * 0.78, cx + r * 0.45, cy - r * 0.78, cx + r * 0.72, cy - r * 0.28);
        clockCtx.bezierCurveTo(cx + r * 0.40, cy - r * 0.62, cx - r * 0.40, cy - r * 0.62, cx - r * 0.72, cy - r * 0.28);
        clockCtx.closePath();
        clockCtx.fillStyle = domeGrad;
        clockCtx.fill();
        clockCtx.restore();

        updateSkyAndDigital(currentHour, currentMinute);
    }

    function updateSkyAndDigital(h, m) {
        const isPm = h >= 12;
        const displayH12 = (h % 12 === 0) ? 12 : (h % 12);
        const padH = is24HourMode ? String(h).padStart(2, '0') : String(displayH12).padStart(2, '0');
        const padM = String(m).padStart(2, '0');

        if (ampmBadgeEl) {
            ampmBadgeEl.textContent = is24HourMode ? CLOCK_CFG.mode24 : (isPm ? CLOCK_CFG.pm : CLOCK_CFG.am);
            ampmBadgeEl.className = `badge rounded-pill ${is24HourMode ? 'bg-dark' : (isPm ? 'bg-danger' : 'bg-primary')}`;
        }
        if (digitalTimeEl) {
            digitalTimeEl.textContent = CLOCK_CFG.formatTime(padH, padM);
        }

        if (skyBg) {
            if (h >= 6 && h < 17) {
                skyBg.style.background = 'linear-gradient(180deg, #70B6FF 0%, #FFF9F2 100%)';
            } else if (h >= 17 && h < 20) {
                skyBg.style.background = 'linear-gradient(180deg, #E76F51 0%, #F4A261 100%)';
            } else {
                skyBg.style.background = 'linear-gradient(180deg, #1E1B4B 0%, #312E81 100%)';
            }
        }

        renderCelestialSky();
    }

    function handleClockDrag(e, isInitialTap = false) {
        if (!clockCanvas) return;
        const rect = clockCanvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const dx = clientX - (rect.left + rect.width / 2);
        const dy = clientY - (rect.top + rect.height / 2);

        let deg = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
        if (deg < 0) deg += 360;

        const oldMinute = currentMinute;
        const newMinute = Math.round(deg / 6) % 60;

        if (!isInitialTap) {
            const deltaMin = newMinute - oldMinute;
            if (deltaMin < -30) {
                currentHour = (currentHour + 1) % 24;
            } else if (deltaMin > 30) {
                currentHour = (currentHour - 1 + 24) % 24;
            }
        }

        currentMinute = newMinute;
        renderClock();
    }

    if (clockCanvas) {
        clockCanvas.addEventListener('mousedown', (e) => { isDraggingHand = true; handleClockDrag(e, true); });
        window.addEventListener('mousemove', (e) => { if (isDraggingHand) handleClockDrag(e, false); });
        window.addEventListener('mouseup', () => { isDraggingHand = false; });

        clockCanvas.addEventListener('touchstart', (e) => { isDraggingHand = true; handleClockDrag(e, true); e.preventDefault(); }, { passive: false });
        window.addEventListener('touchmove', (e) => { if (isDraggingHand) { handleClockDrag(e, false); e.preventDefault(); } }, { passive: false });
        window.addEventListener('touchend', () => { isDraggingHand = false; });
    }

    function showClockOverlay() {
        const el = document.getElementById('clockResultOverlay');
        if (el) el.style.display = 'flex';
    }
    function closeClockOverlay() {
        const el = document.getElementById('clockResultOverlay');
        if (el) el.style.display = 'none';
    }

    /* =========================================================================
       5. Vertical Math Handwriting Canvas (HiDPI)
       ========================================================================= */
    const mathFullCanvas = document.getElementById('mathFullCanvas');
    const mathFullCtx = mathFullCanvas ? mathFullCanvas.getContext('2d') : null;
    const canvasGuide = document.getElementById('canvas-guide');
    const mathResultOverlay = document.getElementById('mathResultOverlay');
    const overlayAnsText = document.getElementById('overlay-ans-text');

    let isDrawing = false;
    let quizA = 38;
    let quizB = 25;
    let lastMathBoardWidth = 0;

    function applyMathBrushStyle() {
        if (!mathFullCtx) return;
        mathFullCtx.strokeStyle = '#2B3A4A';
        mathFullCtx.lineWidth = 4.5;
        mathFullCtx.lineCap = 'round';
        mathFullCtx.lineJoin = 'round';
    }

    function initMathFullCanvas(forceReset = false) {
        if (!mathFullCanvas || !mathFullCtx) return;
        const board = document.getElementById('mathQuizBoard');
        if (!board) return;
        const w = board.clientWidth;
        const h = board.clientHeight;
        if (!w || !h) return;

        if (!forceReset && Math.abs(w - lastMathBoardWidth) < 4 && mathFullCanvas.width > 0) {
            return;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        mathFullCanvas.width = Math.round(w * dpr);
        mathFullCanvas.height = Math.round(h * dpr);
        mathFullCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        applyMathBrushStyle();
        lastMathBoardWidth = w;
    }

    function generateNewMathQuiz() {
        const unitsA = Math.floor(Math.random() * 5) + 5;
        const unitsB = Math.floor(Math.random() * 4) + (10 - unitsA);
        const tensA = Math.floor(Math.random() * 4) + 1;
        const tensB = Math.floor(Math.random() * 4) + 1;

        quizA = tensA * 10 + unitsA;
        quizB = tensB * 10 + unitsB;

        document.getElementById('quiz-tens1').textContent = tensA;
        document.getElementById('quiz-units1').textContent = unitsA;
        document.getElementById('quiz-tens2').textContent = tensB;
        document.getElementById('quiz-units2').textContent = unitsB;

        clearMathCanvas();
        closeResultOverlay();
    }

    function clearMathCanvas() {
        if (!mathFullCtx) return;
        const board = document.getElementById('mathQuizBoard');
        mathFullCtx.clearRect(0, 0, (board && board.clientWidth) || 600, (board && board.clientHeight) || 600);
        if (canvasGuide) canvasGuide.style.display = 'block';
    }

    function getFullCanvasPos(e) {
        const r = mathFullCanvas.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: cx - r.left, y: cy - r.top };
    }

    if (mathFullCanvas && mathFullCtx) {
        mathFullCanvas.addEventListener('mousedown', (e) => {
            isDrawing = true;
            if (canvasGuide) canvasGuide.style.display = 'none';
            const pos = getFullCanvasPos(e);
            mathFullCtx.beginPath();
            mathFullCtx.moveTo(pos.x, pos.y);
        });

        mathFullCanvas.addEventListener('mousemove', (e) => {
            if (!isDrawing) return;
            const pos = getFullCanvasPos(e);
            mathFullCtx.lineTo(pos.x, pos.y);
            mathFullCtx.stroke();
        });

        window.addEventListener('mouseup', () => { isDrawing = false; });

        mathFullCanvas.addEventListener('touchstart', (e) => {
            isDrawing = true;
            if (canvasGuide) canvasGuide.style.display = 'none';
            const pos = getFullCanvasPos(e);
            mathFullCtx.beginPath();
            mathFullCtx.moveTo(pos.x, pos.y);
            e.preventDefault();
        }, { passive: false });

        mathFullCanvas.addEventListener('touchmove', (e) => {
            if (!isDrawing) return;
            const pos = getFullCanvasPos(e);
            mathFullCtx.lineTo(pos.x, pos.y);
            mathFullCtx.stroke();
            e.preventDefault();
        }, { passive: false });

        window.addEventListener('touchend', () => { isDrawing = false; });
    }

    function submitMathCheck() {
        if (overlayAnsText) overlayAnsText.textContent = String(quizA + quizB);
        if (mathResultOverlay) mathResultOverlay.style.display = 'flex';
    }

    function closeResultOverlay() {
        if (mathResultOverlay) mathResultOverlay.style.display = 'none';
    }

    window.addEventListener('resize', () => {
        resizeSkyCanvas();
        const clockBox = document.getElementById('sim-box-clock');
        const mathBox = document.getElementById('sim-box-math');
        if (clockBox && !clockBox.classList.contains('d-none')) {
            setupClockHiDPI();
            renderClock();
        }
        if (mathBox && !mathBox.classList.contains('d-none')) {
            initMathFullCanvas(false);
        }
    });

    // Expose inline HTML onclick handlers globally
    window.selectPdfSubject = selectPdfSubject;
    window.onPdfStageChange = onPdfStageChange;
    window.onPdfNumberChange = onPdfNumberChange;
    window.stepPdfItem = stepPdfItem;
    window.pickRandomPdfItem = pickRandomPdfItem;
    window.openCurrentPdfInNewTab = openCurrentPdfInNewTab;
    window.stepShortsCarousel = stepShortsCarousel;
    window.seekLongformVideo = seekLongformVideo;
    window.switchSimTab = switchSimTab;
    window.toggleClock24Mode = toggleClock24Mode;
    window.showClockOverlay = showClockOverlay;
    window.closeClockOverlay = closeClockOverlay;
    window.generateNewMathQuiz = generateNewMathQuiz;
    window.clearMathCanvas = clearMathCanvas;
    window.submitMathCheck = submitMathCheck;
    window.closeResultOverlay = closeResultOverlay;

    /* =========================================================================
       6. GA4 Store Click Tracking & Play Store UTM Referrer Forwarding
       ========================================================================= */
    function initStoreClickTracking() {
        const params = new URLSearchParams(window.location.search || '');
        const pageLang = (document.documentElement && document.documentElement.lang) || 'unknown';
        const utmKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];

        const utmObj = {};
        const refParts = [];
        utmKeys.forEach((key) => {
            const val = params.get(key);
            if (val) {
                utmObj[key] = val;
                refParts.push(`${key}=${encodeURIComponent(val)}`);
            }
        });

        const referrerPayload = refParts.length > 0
            ? refParts.join('&')
            : `utm_source=website&utm_medium=landing&utm_campaign=mathcoco_${encodeURIComponent(pageLang.toLowerCase())}`;

        const storeLinks = document.querySelectorAll('a[href*="apps.apple.com"], a[href*="play.google.com/store/apps"]');
        let appStoreIdx = 0;
        let playStoreIdx = 0;

        storeLinks.forEach((linkEl) => {
            const rawHref = linkEl.getAttribute('href') || '';
            const isAppStore = rawHref.includes('apps.apple.com');
            const isPlayStore = rawHref.includes('play.google.com/store/apps');
            if (!isAppStore && !isPlayStore) return;

            if (isPlayStore && !rawHref.includes('referrer=')) {
                const sep = rawHref.includes('?') ? '&' : '?';
                linkEl.setAttribute('href', `${rawHref}${sep}referrer=${encodeURIComponent(referrerPayload)}`);
            }

            const idx = isAppStore ? ++appStoreIdx : ++playStoreIdx;
            const isHero = linkEl.classList.contains('btn-appstore') || linkEl.classList.contains('btn-googleplay');
            const buttonPosition = isHero ? 'hero' : `section_${idx}`;

            linkEl.addEventListener('click', () => {
                if (typeof window.gtag !== 'function') return;
                const eventName = isAppStore ? 'app_store_click' : 'play_store_click';
                window.gtag('event', eventName, {
                    store_platform: isAppStore ? 'app_store' : 'google_play',
                    button_position: buttonPosition,
                    page_lang: pageLang,
                    utm_source: utmObj.utm_source || '(direct)',
                    utm_medium: utmObj.utm_medium || '(none)',
                    utm_campaign: utmObj.utm_campaign || '(none)',
                    link_url: linkEl.href,
                    transport_type: 'beacon'
                });
            });
        });
    }

    // Initialize
    initShortsShowroom();
    resizeSkyCanvas();
    setupClockHiDPI();
    renderClock();
    initPdfLibrary();
    initStoreClickTracking();
})();
