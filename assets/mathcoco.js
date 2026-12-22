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

        const dotsWrap = document.getElementById('shorts-carousel-dots');
        const activeDot = shortsDotEls[currentShortsIdx];
        if (dotsWrap && activeDot && dotsWrap.scrollWidth > dotsWrap.clientWidth) {
            const targetLeft = activeDot.offsetLeft - (dotsWrap.clientWidth / 2) + (activeDot.offsetWidth / 2);
            dotsWrap.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }

        const currentItem = activeShortsList[currentShortsIdx];
        if (activeLabelEl) {
            activeLabelEl.textContent = `[${currentShortsIdx + 1}/${total}] ${currentItem.label}`;
        }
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
       6. Self-Contained ISO/IEC 18004 QR Code SVG Generator (ECC-M, V1..V10)
       ========================================================================= */
    const QR_GF_EXP = new Uint8Array(512);
    const QR_GF_LOG = new Uint8Array(256);
    (function initQrGalois() {
        let x = 1;
        for (let i = 0; i < 255; i++) {
            QR_GF_EXP[i] = x;
            QR_GF_LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) {
            QR_GF_EXP[i] = QR_GF_EXP[i - 255];
        }
    })();

    function qrGfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
    }

    function qrRsPoly(ecLen) {
        let poly = [1];
        for (let i = 0; i < ecLen; i++) {
            const next = new Array(poly.length + 1).fill(0);
            const root = QR_GF_EXP[i];
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= qrGfMul(poly[j], root);
            }
            poly = next;
        }
        return poly;
    }

    function qrRsRemainder(data, ecLen) {
        const gen = qrRsPoly(ecLen);
        const rem = new Array(ecLen).fill(0);
        for (let i = 0; i < data.length; i++) {
            const factor = data[i] ^ rem.shift();
            rem.push(0);
            if (factor !== 0) {
                for (let j = 0; j < ecLen; j++) {
                    rem[j] ^= qrGfMul(gen[j + 1], factor);
                }
            }
        }
        return rem;
    }

    // ECC Level M specs for Versions 1..10: [totalDataBytes, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignCoords]
    const QR_SPECS_M = [
        null,
        [16, 10, 1, 16, 0, 0, []],
        [28, 16, 1, 28, 0, 0, [6, 18]],
        [44, 26, 1, 44, 0, 0, [6, 22]],
        [64, 18, 2, 32, 0, 0, [6, 26]],
        [86, 24, 2, 43, 0, 0, [6, 30]],
        [108, 16, 4, 27, 0, 0, [6, 34]],
        [124, 18, 4, 31, 0, 0, [6, 22, 38]],
        [154, 22, 2, 38, 2, 39, [6, 24, 42]],
        [182, 22, 3, 36, 2, 37, [6, 26, 46]],
        [216, 26, 4, 43, 1, 44, [6, 28, 50]]
    ];

    function qrBchFormat(maskId) {
        // ECC M = 00 (2 bits), maskId = 0..7 (3 bits) -> 5 data bits
        const data = (0 << 3) | (maskId & 7);
        let rem = data << 10;
        const poly = 0x537;
        for (let i = 14; i >= 10; i--) {
            if ((rem >> i) & 1) rem ^= poly << (i - 10);
        }
        return ((data << 10) | rem) ^ 0x5412;
    }

    function qrBchVersion(ver) {
        let rem = ver << 12;
        const poly = 0x1f25;
        for (let i = 17; i >= 12; i--) {
            if ((rem >> i) & 1) rem ^= poly << (i - 12);
        }
        return (ver << 12) | rem;
    }

    function generateQrMatrix(text) {
        const bytes = typeof TextEncoder !== 'undefined'
            ? Array.from(new TextEncoder().encode(text))
            : Array.from(unescape(encodeURIComponent(text)), (c) => c.charCodeAt(0));

        let ver = 1;
        while (ver <= 10) {
            const cap = QR_SPECS_M[ver][0];
            const countBits = ver <= 9 ? 8 : 16;
            const neededBytes = Math.ceil((4 + countBits + bytes.length * 8) / 8);
            if (neededBytes <= cap) break;
            ver++;
        }
        if (ver > 10) return null;

        const [totalDataBytes, ecPerBlock, b1, d1, b2, d2, alignCoords] = QR_SPECS_M[ver];
        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
        };
        pushBits(0b0100, 4); // Byte mode
        pushBits(bytes.length, ver <= 9 ? 8 : 16);
        bytes.forEach((b) => pushBits(b, 8));

        const totalDataBits = totalDataBytes * 8;
        const termLen = Math.min(4, totalDataBits - bits.length);
        for (let i = 0; i < termLen; i++) bits.push(0);
        while (bits.length % 8 !== 0) bits.push(0);

        const dataBytes = [];
        for (let i = 0; i < bits.length; i += 8) {
            let v = 0;
            for (let k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
            dataBytes.push(v);
        }
        let padToggle = 0;
        while (dataBytes.length < totalDataBytes) {
            dataBytes.push(padToggle === 0 ? 0xEC : 0x11);
            padToggle ^= 1;
        }

        const blocks = [];
        const ecBlocks = [];
        let offset = 0;
        for (let i = 0; i < b1; i++) {
            const blk = dataBytes.slice(offset, offset + d1);
            offset += d1;
            blocks.push(blk);
            ecBlocks.push(qrRsRemainder(blk, ecPerBlock));
        }
        for (let i = 0; i < b2; i++) {
            const blk = dataBytes.slice(offset, offset + d2);
            offset += d2;
            blocks.push(blk);
            ecBlocks.push(qrRsRemainder(blk, ecPerBlock));
        }

        const interleaved = [];
        const maxDataLen = Math.max(d1, d2);
        for (let i = 0; i < maxDataLen; i++) {
            for (let b = 0; b < blocks.length; b++) {
                if (i < blocks[b].length) interleaved.push(blocks[b][i]);
            }
        }
        for (let i = 0; i < ecPerBlock; i++) {
            for (let b = 0; b < ecBlocks.length; b++) {
                interleaved.push(ecBlocks[b][i]);
            }
        }

        const size = ver * 4 + 17;
        const base = Array.from({ length: size }, () => new Int8Array(size));
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

        const setFunc = (r, c, dark) => {
            if (r < 0 || r >= size || c < 0 || c >= size) return;
            base[r][c] = dark ? 1 : 0;
            isFunc[r][c] = 1;
        };

        // Finder patterns + separators
        const placeFinder = (tr, tc) => {
            for (let dr = -1; dr <= 7; dr++) {
                for (let dc = -1; dc <= 7; dc++) {
                    const r = tr + dr;
                    const c = tc + dc;
                    if (r < 0 || r >= size || c < 0 || c >= size) continue;
                    const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                    const dark = inOuter && (
                        dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
                        (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
                    );
                    setFunc(r, c, dark);
                }
            }
        };
        placeFinder(0, 0);
        placeFinder(0, size - 7);
        placeFinder(size - 7, 0);

        // Timing patterns
        for (let i = 8; i < size - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }

        // Alignment patterns (skip only the 3 finder corners, NOT timing-pattern intersections!)
        const lastAlign = alignCoords.length - 1;
        for (let i = 0; i < alignCoords.length; i++) {
            for (let j = 0; j < alignCoords.length; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === lastAlign) || (i === lastAlign && j === 0)) continue;
                const cr = alignCoords[i];
                const cc = alignCoords[j];
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dist = Math.max(Math.abs(dr), Math.abs(dc));
                        setFunc(cr + dr, cc + dc, dist !== 1);
                    }
                }
            }
        }

        // Dark module & reserve format info areas
        setFunc(size - 8, 8, true);
        for (let i = 0; i < 9; i++) {
            if (i !== 6) {
                setFunc(8, i, false);
                setFunc(i, 8, false);
            }
        }
        for (let i = 0; i < 8; i++) {
            setFunc(8, size - 1 - i, false);
            if (i < 7) setFunc(size - 1 - i, 8, false);
        }

        // Version info for V7..V10
        if (ver >= 7) {
            const vBits = qrBchVersion(ver);
            for (let i = 0; i < 18; i++) {
                const dark = ((vBits >> i) & 1) === 1;
                const r = Math.floor(i / 3);
                const c = size - 11 + (i % 3);
                setFunc(r, c, dark);
                setFunc(c, r, dark);
            }
        }

        // Place codewords in zigzag columns
        let bitIdx = 0;
        const totalBits = interleaved.length * 8;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            const upward = ((right + 1) & 2) === 0;
            for (let step = 0; step < size; step++) {
                const r = upward ? (size - 1 - step) : step;
                for (let dx = 0; dx < 2; dx++) {
                    const c = right - dx;
                    if (isFunc[r][c]) continue;
                    let dark = 0;
                    if (bitIdx < totalBits) {
                        dark = (interleaved[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
                        bitIdx++;
                    }
                    base[r][c] = dark;
                }
            }
        }

        const maskFns = [
            (r, c) => (r + c) % 2 === 0,
            (r, c) => r % 2 === 0,
            (r, c) => c % 3 === 0,
            (r, c) => (r + c) % 3 === 0,
            (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
            (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
            (r, c) => ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0,
            (r, c) => ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0
        ];

        const applyFormat = (mat, maskId) => {
            const fmt = qrBchFormat(maskId);
            for (let i = 0; i <= 5; i++) mat[8][i] = (fmt >> (14 - i)) & 1;
            mat[8][7] = (fmt >> 8) & 1;
            mat[8][8] = (fmt >> 7) & 1;
            mat[7][8] = (fmt >> 6) & 1;
            for (let i = 9; i < 15; i++) mat[14 - i][8] = (fmt >> (14 - i)) & 1;

            for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = (fmt >> i) & 1;
            for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = (fmt >> (14 - i)) & 1;
            mat[size - 8][8] = 1;
        };

        const scoreMatrix = (mat) => {
            let penalty = 0;
            let darkCount = 0;
            for (let r = 0; r < size; r++) {
                let runColor = -1, runLen = 0;
                for (let c = 0; c < size; c++) {
                    const v = mat[r][c];
                    darkCount += v;
                    if (v === runColor) {
                        runLen++;
                        if (runLen === 5) penalty += 3;
                        else if (runLen > 5) penalty += 1;
                    } else {
                        runColor = v;
                        runLen = 1;
                    }
                    if (r < size - 1 && c < size - 1 &&
                        v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) {
                        penalty += 3;
                    }
                }
            }
            for (let c = 0; c < size; c++) {
                let runColor = -1, runLen = 0;
                for (let r = 0; r < size; r++) {
                    const v = mat[r][c];
                    if (v === runColor) {
                        runLen++;
                        if (runLen === 5) penalty += 3;
                        else if (runLen > 5) penalty += 1;
                    } else {
                        runColor = v;
                        runLen = 1;
                    }
                }
            }
            const pctDiff = Math.abs((darkCount * 100) / (size * size) - 50);
            penalty += Math.floor(pctDiff / 5) * 10;
            return penalty;
        };

        let bestMat = null;
        let bestScore = Infinity;
        for (let m = 0; m < 8; m++) {
            const mat = base.map((row) => new Int8Array(row));
            const fn = maskFns[m];
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (!isFunc[r][c] && fn(r, c)) mat[r][c] ^= 1;
                }
            }
            applyFormat(mat, m);
            const sc = scoreMatrix(mat);
            if (sc < bestScore) {
                bestScore = sc;
                bestMat = mat;
            }
        }
        return bestMat;
    }

    function buildQrSvg(url) {
        const mat = generateQrMatrix(url);
        if (!mat) return '';
        const size = mat.length;
        const quiet = 4;
        const full = size + quiet * 2;
        const parts = [];
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (mat[r][c]) {
                    parts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
                }
            }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges" role="img" aria-label="QR Code"><rect width="${full}" height="${full}" fill="#FFFFFF"/><path d="${parts.join('')}" fill="#1E1B4B"/></svg>`;
    }

    /* =========================================================================
       7. Smart OS CTA, PC QR Install Modal & Bulletproof GA4 Store Tracking
       ========================================================================= */
    function detectClientPlatform() {
        const ua = navigator.userAgent || navigator.vendor || '';
        const isIOS = (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if (isIOS) return 'ios';
        if (/android/i.test(ua)) return 'android';
        return 'desktop';
    }

    function getUiLocaleKey(pageLang) {
        const l = String(pageLang || '').toLowerCase();
        if (l.startsWith('ko')) return 'ko';
        if (l.startsWith('ja')) return 'ja';
        if (l.includes('tw') || l.includes('hk') || l.includes('hant')) return 'zh-tw';
        if (l.startsWith('zh')) return 'zh-cn';
        return 'en';
    }

    const QR_I18N = {
        'ko': {
            btnSub: 'PC에서 보고 계신가요?',
            btnMain: '폰으로 QR 스캔 설치',
            btnCompact: '📱 폰으로 QR 설치',
            androidBadge: 'Android 추천',
            iosBadge: 'iPhone·iPad 추천',
            modalBadge: '📱 스마트폰 · 태블릿 간편 설치',
            modalTitle: '카메라로 QR을 비추면 바로 스토어로 연결됩니다',
            modalSub: 'iPhone·iPad는 App Store로, Android는 Google Play로 자동 연결됩니다. 7일 무료 체험!',
            tabSmart: '✨ 자동 연결 (추천)',
            tabIos: ' App Store',
            tabAnd: '▶ Google Play',
            capSmart: '기본 카메라 앱으로 스캔하면 기기에 맞는 스토어가 열립니다',
            capIos: 'iPhone · iPad (App Store) 전용 QR 코드',
            capAnd: 'Android (Google Play) 전용 QR 코드',
            directIos: 'App Store 웹 열기',
            directAnd: 'Google Play 웹 열기'
        },
        'ja': {
            btnSub: 'PCでご覧ですか？',
            btnMain: 'スマホでQRインストール',
            btnCompact: '📱 スマホでQR導入',
            androidBadge: 'Android おすすめ',
            iosBadge: 'iPhone・iPad おすすめ',
            modalBadge: '📱 スマホ・タブレット かんたん導入',
            modalTitle: 'カメラで読み取ると自動でストアが開きます',
            modalSub: 'iPhone・iPadはApp Store、AndroidはGoogle Playへ自動案内。7日間無料トライアル！',
            tabSmart: '✨ 自動判定 (おすすめ)',
            tabIos: ' App Store',
            tabAnd: '▶ Google Play',
            capSmart: '標準カメラで読み取るとお使いの端末のストアが開きます',
            capIos: 'iPhone・iPad (App Store) 専用QRコード',
            capAnd: 'Android (Google Play) 専用QRコード',
            directIos: 'App Storeを開く',
            directAnd: 'Google Playを開く'
        },
        'zh-tw': {
            btnSub: '正在使用電腦瀏覽？',
            btnMain: '手機掃描 QR 安裝',
            btnCompact: '📱 手機掃碼安裝',
            androidBadge: 'Android 推薦',
            iosBadge: 'iPhone・iPad 推薦',
            modalBadge: '📱 手機・平板快速安裝',
            modalTitle: '用手機相機掃描，立即開啟商店下載',
            modalSub: 'iPhone／iPad 自動前往 App Store，Android 自動前往 Google Play，享 7 天免費試用！',
            tabSmart: '✨ 智慧導向 (推薦)',
            tabIos: ' App Store',
            tabAnd: '▶ Google Play',
            capSmart: '開啟相機掃描即可依您的裝置自動前往對應商店',
            capIos: 'iPhone・iPad (App Store) 專用 QR Code',
            capAnd: 'Android (Google Play) 專用 QR Code',
            directIos: '開啟 App Store 網頁',
            directAnd: '開啟 Google Play 網頁'
        },
        'zh-cn': {
            btnSub: '正在使用电脑浏览？',
            btnMain: '手机扫码安装',
            btnCompact: '📱 手机扫码安装',
            androidBadge: 'Android 推荐',
            iosBadge: 'iPhone・iPad 推荐',
            modalBadge: '📱 手机・平板快速安装',
            modalTitle: '用手机相机扫码，立即前往应用商店',
            modalSub: 'iPhone／iPad 自动跳转 App Store，Android 自动跳转 Google Play，享 7 天免费试用！',
            tabSmart: '✨ 智能跳转 (推荐)',
            tabIos: ' App Store',
            tabAnd: '▶ Google Play',
            capSmart: '打开手机相机扫码即可按设备自动前往对应商店',
            capIos: 'iPhone・iPad (App Store) 专用二维码',
            capAnd: 'Android (Google Play) 专用二维码',
            directIos: '打开 App Store 网页',
            directAnd: '打开 Google Play 网页'
        },
        'en': {
            btnSub: 'Browsing on Desktop?',
            btnMain: 'Scan QR on Phone',
            btnCompact: '📱 Scan QR on Phone',
            androidBadge: 'Best for Android',
            iosBadge: 'Best for iOS',
            modalBadge: '📱 Instant Mobile & Tablet Install',
            modalTitle: 'Scan with your phone camera to install',
            modalSub: 'Auto-routes iPhone & iPad to App Store and Android to Google Play. Includes a 7-day free trial!',
            tabSmart: '✨ Auto-Detect',
            tabIos: ' App Store',
            tabAnd: '▶ Google Play',
            capSmart: 'Point your phone camera here to open the right store automatically',
            capIos: 'Direct App Store QR for iPhone & iPad',
            capAnd: 'Direct Google Play QR for Android',
            directIos: 'Open App Store Web',
            directAnd: 'Open Google Play Web'
        }
    };

    function initStoreClickTracking() {
        const params = new URLSearchParams(window.location.search || '');
        const pageLang = (document.documentElement && document.documentElement.lang) || 'en';
        const localeKey = getUiLocaleKey(pageLang);
        const ui = QR_I18N[localeKey] || QR_I18N.en;
        const clientPlatform = detectClientPlatform();

        if (document.body) {
            document.body.classList.add(`mc-os-${clientPlatform}`);
        }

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

        const rawMedium = utmObj.utm_medium || '(none)';
        const normMedium = rawMedium === 'vvc' ? 'paid_video' : rawMedium;
        const referrerPayload = refParts.length > 0
            ? refParts.join('&')
            : `utm_source=website&utm_medium=landing&utm_campaign=mathcoco_${encodeURIComponent(localeKey)}`;

        let lastClickKey = '';
        let lastClickTs = 0;

        function bindStoreLink(linkEl, buttonPosition) {
            if (!linkEl || linkEl.dataset.mcTracked === '1') return;
            linkEl.dataset.mcTracked = '1';

            const rawHref = linkEl.getAttribute('href') || '';
            const isAppStore = rawHref.includes('apps.apple.com');
            const isPlayStore = rawHref.includes('play.google.com/store/apps');
            if (!isAppStore && !isPlayStore) return;

            if (isPlayStore && !rawHref.includes('referrer=')) {
                const sep = rawHref.includes('?') ? '&' : '?';
                linkEl.setAttribute('href', `${rawHref}${sep}referrer=${encodeURIComponent(referrerPayload)}`);
            }

            linkEl.addEventListener('click', () => {
                const now = Date.now();
                const key = `${isAppStore ? 'ios' : 'and'}:${buttonPosition}`;
                if (key === lastClickKey && now - lastClickTs < 400) return;
                lastClickKey = key;
                lastClickTs = now;

                if (typeof window.gtag !== 'function') return;
                const eventName = isAppStore ? 'app_store_click' : 'play_store_click';
                window.gtag('event', eventName, {
                    store_platform: isAppStore ? 'app_store' : 'google_play',
                    button_position: buttonPosition,
                    page_lang: pageLang,
                    client_platform: clientPlatform,
                    utm_source: utmObj.utm_source || '(direct)',
                    utm_medium: normMedium,
                    utm_medium_raw: rawMedium,
                    utm_campaign: utmObj.utm_campaign || '(none)',
                    link_url: linkEl.href,
                    transport_type: 'beacon'
                });
            });
        }

        // 1. OS-aware button ordering inside every store CTA container
        const storeLinks = Array.from(document.querySelectorAll('a[href*="apps.apple.com"], a[href*="play.google.com/store/apps"]'));
        const ctaGroups = new Set();
        let appStoreIdx = 0;
        let playStoreIdx = 0;
        let primaryAppStoreHref = 'https://apps.apple.com/app/id6806621843';
        let primaryPlayStoreHref = 'https://play.google.com/store/apps/details?id=com.chronolab.wooagong';

        storeLinks.forEach((linkEl) => {
            const rawHref = linkEl.getAttribute('href') || '';
            const isAppStore = rawHref.includes('apps.apple.com');
            const isPlayStore = rawHref.includes('play.google.com/store/apps');
            if (!isAppStore && !isPlayStore) return;

            const idx = isAppStore ? ++appStoreIdx : ++playStoreIdx;
            const isHero = linkEl.classList.contains('btn-appstore') || linkEl.classList.contains('btn-googleplay');
            const buttonPosition = isHero ? 'hero' : `section_${idx}`;
            bindStoreLink(linkEl, buttonPosition);

            if (isAppStore && appStoreIdx === 1) primaryAppStoreHref = linkEl.href;
            if (isPlayStore && playStoreIdx === 1) primaryPlayStoreHref = linkEl.href;
            if (linkEl.parentElement) ctaGroups.add(linkEl.parentElement);
        });

        ctaGroups.forEach((groupEl) => {
            const iosBtn = groupEl.querySelector('a[href*="apps.apple.com"]');
            const andBtn = groupEl.querySelector('a[href*="play.google.com/store/apps"]');
            if (!iosBtn || !andBtn) return;

            const isHeroGroup = iosBtn.classList.contains('btn-appstore');
            if (clientPlatform === 'android') {
                // Move Google Play first on Android so users never mis-tap App Store
                groupEl.insertBefore(andBtn, iosBtn);
                if (isHeroGroup) {
                    const titleDiv = andBtn.querySelector('div > div:last-child');
                    if (titleDiv && !titleDiv.querySelector('.mc-os-rec-badge')) {
                        const badge = document.createElement('span');
                        badge.className = 'mc-os-rec-badge';
                        badge.textContent = ui.androidBadge;
                        titleDiv.appendChild(badge);
                    }
                }
            } else if (clientPlatform === 'ios' && isHeroGroup) {
                const titleDiv = iosBtn.querySelector('div > div:last-child');
                if (titleDiv && !titleDiv.querySelector('.mc-os-rec-badge')) {
                    const badge = document.createElement('span');
                    badge.className = 'mc-os-rec-badge';
                    badge.textContent = ui.iosBadge;
                    titleDiv.appendChild(badge);
                }
            }
        });

        // 2. Desktop PC QR Install Modal (bridges 49%+ desktop visitors to phone install)
        if (clientPlatform === 'desktop' && ctaGroups.size > 0) {
            const qrUtmParts = refParts.length > 0
                ? refParts.slice()
                : [`utm_source=website`, `utm_medium=pc_qr`, `utm_campaign=mathcoco_${encodeURIComponent(localeKey)}`];
            const smartQrUrl = `https://www.chronolaboratory.com/go.html?lang=${encodeURIComponent(localeKey)}&${qrUtmParts.join('&')}`;
            const qrUrls = {
                smart: smartQrUrl,
                ios: primaryAppStoreHref,
                android: primaryPlayStoreHref
            };
            const qrCaptions = {
                smart: ui.capSmart,
                ios: ui.capIos,
                android: ui.capAnd
            };

            let modalBackdrop = null;
            let activeQrMode = 'smart';

            function ensureQrModal() {
                if (modalBackdrop) return modalBackdrop;
                modalBackdrop = document.createElement('div');
                modalBackdrop.className = 'mc-qr-backdrop';
                modalBackdrop.setAttribute('role', 'dialog');
                modalBackdrop.setAttribute('aria-modal', 'true');
                modalBackdrop.setAttribute('aria-label', ui.modalTitle);
                modalBackdrop.innerHTML = `
                    <div class="mc-qr-dialog">
                        <button type="button" class="mc-qr-close" aria-label="Close">&times;</button>
                        <div class="mc-qr-badge">${ui.modalBadge}</div>
                        <h3 class="mc-qr-title">${ui.modalTitle}</h3>
                        <p class="mc-qr-subtitle">${ui.modalSub}</p>
                        <div class="mc-qr-tabs" role="tablist">
                            <button type="button" class="mc-qr-tab is-active" data-qr-mode="smart" role="tab" aria-selected="true">${ui.tabSmart}</button>
                            <button type="button" class="mc-qr-tab" data-qr-mode="ios" role="tab" aria-selected="false">${ui.tabIos}</button>
                            <button type="button" class="mc-qr-tab" data-qr-mode="android" role="tab" aria-selected="false">${ui.tabAnd}</button>
                        </div>
                        <div class="mc-qr-frame" id="mc-qr-svg-box"></div>
                        <div class="mc-qr-caption" id="mc-qr-caption-text">${ui.capSmart}</div>
                        <div class="mc-qr-direct-links">
                            <a href="${escapeAttr(primaryAppStoreHref)}" target="_blank" rel="noopener noreferrer" class="mc-qr-direct-ios">
                                <i class="bi bi-apple"></i> ${ui.directIos}
                            </a>
                            <a href="${escapeAttr(primaryPlayStoreHref)}" target="_blank" rel="noopener noreferrer" class="mc-qr-direct-and">
                                <i class="bi bi-google-play" style="color:#00B894;"></i> ${ui.directAnd}
                            </a>
                        </div>
                    </div>
                `;
                document.body.appendChild(modalBackdrop);

                const closeBtn = modalBackdrop.querySelector('.mc-qr-close');
                const svgBox = modalBackdrop.querySelector('#mc-qr-svg-box');
                const capText = modalBackdrop.querySelector('#mc-qr-caption-text');
                const tabBtns = modalBackdrop.querySelectorAll('.mc-qr-tab');

                function renderMode(mode) {
                    activeQrMode = mode;
                    svgBox.innerHTML = buildQrSvg(qrUrls[mode] || smartQrUrl);
                    capText.textContent = qrCaptions[mode] || ui.capSmart;
                    tabBtns.forEach((b) => {
                        const on = b.dataset.qrMode === mode;
                        b.classList.toggle('is-active', on);
                        b.setAttribute('aria-selected', on ? 'true' : 'false');
                    });
                }
                renderMode('smart');

                tabBtns.forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const mode = btn.dataset.qrMode || 'smart';
                        if (mode !== activeQrMode) {
                            renderMode(mode);
                            if (typeof window.gtag === 'function') {
                                window.gtag('event', 'pc_qr_tab_switch', {
                                    qr_mode: mode,
                                    page_lang: pageLang,
                                    transport_type: 'beacon'
                                });
                            }
                        }
                    });
                });

                const closeModal = () => {
                    modalBackdrop.classList.remove('is-open');
                };
                closeBtn.addEventListener('click', closeModal);
                modalBackdrop.addEventListener('click', (e) => {
                    if (e.target === modalBackdrop) closeModal();
                });
                document.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape' && modalBackdrop.classList.contains('is-open')) closeModal();
                });

                modalBackdrop.querySelectorAll('a[href*="apps.apple.com"], a[href*="play.google.com/store/apps"]').forEach((a) => {
                    bindStoreLink(a, 'pc_qr_modal');
                });
                return modalBackdrop;
            }

            function openQrModal(triggerPos) {
                const modal = ensureQrModal();
                modal.classList.add('is-open');
                if (typeof window.gtag === 'function') {
                    window.gtag('event', 'pc_qr_modal_open', {
                        trigger_position: triggerPos,
                        page_lang: pageLang,
                        client_platform: clientPlatform,
                        utm_source: utmObj.utm_source || '(direct)',
                        utm_medium: normMedium,
                        utm_campaign: utmObj.utm_campaign || '(none)',
                        transport_type: 'beacon'
                    });
                }
            }

            let groupIdx = 0;
            ctaGroups.forEach((groupEl) => {
                const iosBtn = groupEl.querySelector('a[href*="apps.apple.com"]');
                const andBtn = groupEl.querySelector('a[href*="play.google.com/store/apps"]');
                if (!iosBtn || !andBtn) return;
                groupIdx++;
                const isHeroGroup = iosBtn.classList.contains('btn-appstore');
                const qrBtn = document.createElement('button');
                qrBtn.type = 'button';
                if (isHeroGroup) {
                    qrBtn.className = 'btn btn-clay btn-qr-trigger';
                    qrBtn.innerHTML = `
                        <i class="bi bi-qr-code-scan fs-4"></i>
                        <div class="text-start" style="line-height: 1.15;">
                            <div style="font-size: 0.68rem; opacity: 0.88;">${ui.btnSub}</div>
                            <div style="font-size: 1.0rem; font-weight: 800;">${ui.btnMain}</div>
                        </div>
                    `;
                } else {
                    qrBtn.className = 'btn-qr-trigger-sm';
                    qrBtn.textContent = ui.btnCompact;
                }
                qrBtn.addEventListener('click', () => openQrModal(isHeroGroup ? 'hero' : `section_${groupIdx}`));
                groupEl.appendChild(qrBtn);
            });
        }
    }

    function initWebPlayPrefetch() {
        try {
            if (navigator.connection && navigator.connection.saveData) return;
            const triggers = Array.from(
                document.querySelectorAll('.btn-web-taste-launch, a[href*="demo/play/"], a[href*="demo/observatory/"]')
            );
            if (triggers.length === 0) return;
            let prefetched = false;
            const warm = () => {
                if (prefetched) return;
                prefetched = true;
                fetch('demo/play/manifest.json', { cache: 'no-cache' })
                    .then((r) => (r.ok ? r.json() : null))
                    .then((m) => {
                        if (!m || !m.skiko || !m.skiko.url) return;
                        const skikoUrl = new URL(m.skiko.url, new URL('demo/play/', window.location.href)).href;
                        const link = document.createElement('link');
                        link.rel = 'prefetch';
                        link.as = 'fetch';
                        link.crossOrigin = 'anonymous';
                        link.href = skikoUrl;
                        document.head.appendChild(link);
                    })
                    .catch(() => {});
            };
            triggers.forEach((el) => {
                el.addEventListener('pointerenter', warm, { once: true, passive: true });
                el.addEventListener('touchstart', warm, { once: true, passive: true });
            });
            if ('IntersectionObserver' in window) {
                const io = new IntersectionObserver((entries) => {
                    if (entries.some((e) => e.isIntersecting)) {
                        io.disconnect();
                        warm();
                    }
                }, { rootMargin: '240px 0px' });
                triggers.forEach((el) => io.observe(el));
            }
        } catch (_) {}
    }

    // Initialize
    initShortsShowroom();
    resizeSkyCanvas();
    setupClockHiDPI();
    renderClock();
    initPdfLibrary();
    initStoreClickTracking();
    initWebPlayPrefetch();
})();
