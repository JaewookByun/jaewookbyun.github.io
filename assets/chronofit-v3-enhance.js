/* ==========================================================================
   ChronoFit 2.0 Web v3 Shared Enhancement Module (19 Languages)
   - Scroll-separated header, accessible language dropdown & mobile drawer
   - Accessible roving-tabindex keyboard navigation for all 4 tablists
   - Scrollability affordance fallback (IntersectionObserver)
   - Click-to-play YouTube 1080p film facade (zero initial iframe load)
   - Off-screen video lazy-loading & auto-pause + reduced-motion support
   ========================================================================== */
(function () {
    'use strict';

    var prefersReducedMotion = false;
    try {
        prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {}

    window.__cfReducedMotion = prefersReducedMotion;
    window.__cfVisibleSections = {
        multiview: true,
        nutrition: false,
        'barcode-safety': false,
        'creator-overlay': false
    };

    /* 1. Sticky Header Scroll Separation */
    var topbar = document.querySelector('header.topbar');
    if (topbar) {
        var syncScrollHeader = function () {
            topbar.classList.toggle('is-scrolled', window.scrollY > 12);
        };
        syncScrollHeader();
        window.addEventListener('scroll', syncScrollHeader, { passive: true });
    }

    /* 2. Accessible Mobile Drawer with Icon Swap */
    var menuBtn = document.getElementById('mobile-menu-btn');
    var drawer = document.getElementById('mobile-drawer');
    if (menuBtn && drawer) {
        var openLbl = menuBtn.getAttribute('data-label-open') || menuBtn.getAttribute('aria-label') || 'Open menu';
        var closeLbl = menuBtn.getAttribute('data-label-close') || 'Close menu';
        var syncDrawerBtn = function (isOpen) {
            menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            menuBtn.setAttribute('aria-label', isOpen ? closeLbl : openLbl);
            menuBtn.innerHTML = isOpen
                ? '<i class="bi bi-x-lg" aria-hidden="true" style="font-size:1.15rem;"></i>'
                : '<i class="bi bi-list" aria-hidden="true" style="font-size:1.35rem;"></i>';
        };
        var closeDrawer = function () {
            drawer.hidden = true;
            syncDrawerBtn(false);
        };
        menuBtn.addEventListener('click', function () {
            var nextOpen = drawer.hidden;
            drawer.hidden = !nextOpen;
            syncDrawerBtn(nextOpen);
        });
        drawer.querySelectorAll('a').forEach(function (a) {
            a.addEventListener('click', closeDrawer);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !drawer.hidden) {
                closeDrawer();
                menuBtn.focus();
            }
        });
    }

    /* 3. Accessible Language Dropdown */
    var langDrop = document.getElementById('lang-dropdown');
    var langBtn = document.getElementById('lang-dropdown-btn');
    var langMenu = document.getElementById('lang-menu');
    if (langDrop && langBtn && langMenu) {
        var closeLangMenu = function (returnFocus) {
            if (!langMenu.hidden) {
                langMenu.hidden = true;
                langBtn.setAttribute('aria-expanded', 'false');
                if (returnFocus) langBtn.focus();
            }
        };
        langBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            var nextOpen = langMenu.hidden;
            langMenu.hidden = !nextOpen;
            langBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        });
        document.addEventListener('click', function (e) {
            if (!langDrop.contains(e.target)) closeLangMenu(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') closeLangMenu(true);
        });
    }

    /* 4. Universal Accessible Tablists (ArrowLeft/Right/Home/End + Horizontal Scroll) */
    function scrollTabIntoListView(scroller, tab) {
        if (!scroller || !tab) return;
        var sRect = scroller.getBoundingClientRect();
        var tRect = tab.getBoundingClientRect();
        var pad = 48;
        if (tRect.left < sRect.left + pad) {
            scroller.scrollTo({
                left: Math.max(0, scroller.scrollLeft + (tRect.left - sRect.left) - pad),
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        } else if (tRect.right > sRect.right - pad) {
            scroller.scrollTo({
                left: scroller.scrollLeft + (tRect.right - sRect.right) + pad,
                behavior: prefersReducedMotion ? 'auto' : 'smooth'
            });
        }
    }
    window.__cfScrollTab = scrollTabIntoListView;

    document.querySelectorAll('[role="tablist"]').forEach(function (tablist) {
        var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
        if (!tabs.length) return;
        tabs.forEach(function (tab, idx) {
            tab.addEventListener('keydown', function (e) {
                var nextIdx = -1;
                if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
                else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
                else if (e.key === 'Home') nextIdx = 0;
                else if (e.key === 'End') nextIdx = tabs.length - 1;
                if (nextIdx >= 0) {
                    e.preventDefault();
                    tabs[nextIdx].click();
                    tabs[nextIdx].focus();
                    scrollTabIntoListView(tablist, tabs[nextIdx]);
                }
            });
            tab.addEventListener('click', function () {
                scrollTabIntoListView(tablist, tab);
            });
        });
    });

    /* 5. Scroll-Edge Fade Mask Fallback (IntersectionObserver) */
    if (typeof CSS === 'undefined' || !CSS.supports || !CSS.supports('animation-timeline', 'scroll()')) {
        if ('IntersectionObserver' in window) {
            document.querySelectorAll('.cf-tab-scroller').forEach(function (scroller) {
                var first = scroller.firstElementChild;
                var last = scroller.lastElementChild;
                if (!first || !last) return;
                var obs = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        var cls = entry.target === first ? 'more-start' : 'more-end';
                        scroller.classList.toggle(cls, entry.intersectionRatio < 1);
                    });
                }, { root: scroller, threshold: 1, rootMargin: '1px' });
                obs.observe(first);
                obs.observe(last);
            });
        }
    }

    /* 6. Click-to-Play YouTube 1080p Film Facade */
    var ytFacade = document.getElementById('promo-film-facade');
    if (ytFacade) {
        ytFacade.addEventListener('click', function () {
            var videoId = ytFacade.getAttribute('data-yt-id');
            var title = ytFacade.getAttribute('data-yt-title') || 'ChronoFit 2.0 Official Film';
            var ratio = ytFacade.parentElement;
            if (!videoId || !ratio) return;
            var iframe = document.createElement('iframe');
            iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) + '?autoplay=1&rel=0&modestbranding=1';
            iframe.title = title;
            iframe.referrerPolicy = 'strict-origin-when-cross-origin';
            iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
            iframe.allowFullscreen = true;
            ratio.innerHTML = '';
            ratio.appendChild(iframe);
            if (typeof window.gtag === 'function') {
                window.gtag('event', 'chronofit_promo_video_click', {
                    button_position: 'promo_film_facade',
                    link_url: 'https://youtu.be/' + videoId
                });
            }
        });
    }

    /* 7. Off-Screen Video Lazy Load & Auto-Pause */
    var videoMap = {
        multiview: 'flow-guide-video',
        nutrition: 'circadian-video',
        'barcode-safety': 'safety-video',
        'creator-overlay': 'ov-video'
    };

    window.__cfPlayIfVisible = function (sectionId, vid) {
        if (!vid || prefersReducedMotion) return;
        if (!window.__cfVisibleSections[sectionId]) return;
        if (vid.getAttribute('data-src') && vid.getAttribute('src') !== vid.getAttribute('data-src')) {
            vid.setAttribute('src', vid.getAttribute('data-src'));
            vid.load();
        }
        var p = vid.play();
        if (p && p.catch) p.catch(function () {});
    };

    if ('IntersectionObserver' in window) {
        var visObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                var id = entry.target.id;
                if (!id) return;
                window.__cfVisibleSections[id] = entry.isIntersecting;
                var vid = document.getElementById(videoMap[id]);
                if (!vid) return;
                if (entry.isIntersecting) {
                    if (id !== 'multiview' || !window.__cfHeroPaused) {
                        window.__cfPlayIfVisible(id, vid);
                    }
                } else {
                    try { vid.pause(); } catch (e) {}
                }
            });
        }, { rootMargin: '140px 0px' });

        Object.keys(videoMap).forEach(function (id) {
            var el = document.getElementById(id);
            if (el) visObs.observe(el);
        });
    }
})();
