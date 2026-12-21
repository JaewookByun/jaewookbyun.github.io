/* ChronoFit 2.0 Web Landing -> GA4 Funnel & Play Store Attribution Bridge
 * Tracks official GA4 Key Events (`play_store_click`) plus full ChronoFit web funnel
 * (`chronofit_landing_view`, `chronofit_feature_view`, `chronofit_scroll_depth`,
 *  `chronofit_promo_video_click`, `chronofit_lang_switch`, `chronofit_contact_click`),
 * and forwards UTM + CSL listing parameters into Google Play Store Install Referrer.
 */
(function () {
    'use strict';

    if (window.__cfWebFunnelInstalled) return;
    window.__cfWebFunnelInstalled = true;

    const lang = (document.documentElement && document.documentElement.lang) || 'en';
    const pagePath = (window.location && window.location.pathname) || '';
    const searchParams = new URLSearchParams(window.location.search || '');

    function detectPlatform() {
        const ua = navigator.userAgent || navigator.vendor || '';
        const isIOS = (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if (isIOS) return 'ios';
        if (/android/i.test(ua)) return 'android';
        return 'desktop';
    }

    function getUtmPayload() {
        const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
        const utmObj = {};
        const parts = [];
        keys.forEach((k) => {
            const v = searchParams.get(k);
            if (v) {
                utmObj[k] = v;
                parts.push(`${k}=${encodeURIComponent(v)}`);
            }
        });
        const listing = (searchParams.get('listing') || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
        const cleanLang = String(lang).toLowerCase();
        const referrer = parts.length > 0
            ? parts.join('&')
            : `utm_source=chronolab_web&utm_medium=landing_page&utm_campaign=chronofit_2_0_${encodeURIComponent(cleanLang)}`;
        return { utmObj, referrer, listing, cleanLang };
    }

    function sendEvent(name, params) {
        if (typeof window.gtag !== 'function') return;
        const { utmObj, listing, cleanLang } = getUtmPayload();
        const rawMed = utmObj.utm_medium || '(none)';
        window.gtag('event', name, Object.assign({
            app_name: 'chronofit',
            app_version_target: '2.0',
            page_lang: cleanLang,
            page_path: pagePath,
            client_platform: detectPlatform(),
            utm_source: utmObj.utm_source || 'chronolab_web',
            utm_medium: rawMed === 'vvc' ? 'paid_video' : rawMed,
            utm_campaign: utmObj.utm_campaign || `chronofit_2_0_${cleanLang}`,
            csl_listing: listing || 'default'
        }, params || {}));
    }

    function buildPlayUrl(rawUrl, position) {
        if (typeof rawUrl !== 'string' || !rawUrl.includes('play.google.com/store/apps')) return rawUrl;
        const { referrer, listing } = getUtmPayload();
        let out = rawUrl;
        if (listing && !out.includes('listing=')) {
            out += (out.includes('?') ? '&' : '?') + `listing=${encodeURIComponent(listing)}`;
        }
        if (!out.includes('referrer=')) {
            const refWithPos = `${referrer}&utm_content=${encodeURIComponent(position || 'cta')}`;
            out += (out.includes('?') ? '&' : '?') + `referrer=${encodeURIComponent(refWithPos)}`;
        }
        return out;
    }

    // 1. Fire landing view immediately
    sendEvent('chronofit_landing_view', {
        doc_referrer: (document.referrer || '(direct)').slice(0, 120)
    });

    // 2. Rewrite all Play Store links on load & track official `play_store_click` Key Event
    function inferPosition(el) {
        if (!el) return 'other';
        const explicit = el.getAttribute('data-cf-cta');
        if (explicit) return explicit;
        if (el.closest('header, nav')) return 'navbar';
        if (el.closest('.hero-section')) return 'hero';
        if (el.closest('footer')) return 'footer';
        return 'body_cta';
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('a[href*="play.google.com/store/apps/details?id=com.chronolab.supsiki"]').forEach((a) => {
            const pos = inferPosition(a);
            a.setAttribute('data-cf-cta', pos);
            const updated = buildPlayUrl(a.getAttribute('href'), pos);
            if (updated) a.setAttribute('href', updated);
        });

        // 3. Track sticky feature step engagement (fires once per step)
        const seenSteps = new Set();
        const steps = document.querySelectorAll('.step-content[data-index]');
        if ('IntersectionObserver' in window && steps.length > 0) {
            const stepObserver = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    const idx = entry.target.getAttribute('data-index') || '';
                    if (!idx || seenSteps.has(idx)) return;
                    seenSteps.add(idx);
                    const titleEl = entry.target.querySelector('.step-title, h2, h3');
                    sendEvent('chronofit_feature_view', {
                        step_index: Number(idx) || idx,
                        step_title: (titleEl ? titleEl.textContent : '').trim().slice(0, 64)
                    });
                });
            }, { threshold: 0.35 });
            steps.forEach((s) => stepObserver.observe(s));
        }
    });

    // 4. Click delegation for Play Store, Promo Video, Language Switch, Contact
    let lastStoreClickAt = 0;
    document.addEventListener('click', (e) => {
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        const href = a.getAttribute('href') || '';

        if (href.includes('play.google.com/store/apps')) {
            const pos = inferPosition(a);
            const finalUrl = buildPlayUrl(href, pos);
            if (finalUrl !== href) a.setAttribute('href', finalUrl);
            const now = Date.now();
            if (now - lastStoreClickAt > 400) {
                lastStoreClickAt = now;
                sendEvent('play_store_click', {
                    store_platform: 'google_play',
                    button_position: `chronofit_${pos}`,
                    link_url: finalUrl,
                    transport_type: 'beacon'
                });
            }
            return;
        }

        if (href.includes('youtu.be/') || href.includes('youtube.com/')) {
            sendEvent('chronofit_promo_video_click', {
                button_position: inferPosition(a),
                link_url: href,
                transport_type: 'beacon'
            });
            return;
        }

        if (href.startsWith('mailto:')) {
            sendEvent('chronofit_contact_click', {
                contact_type: 'email',
                transport_type: 'beacon'
            });
            return;
        }

        if (a.classList.contains('dropdown-item') || href.includes('chronofit')) {
            sendEvent('chronofit_lang_switch', {
                target_href: href,
                transport_type: 'beacon'
            });
        }
    }, true);

    // 5. Scroll depth funnel milestones (25 / 50 / 75 / 90%)
    const firedDepths = new Set();
    let scrollTick = false;
    window.addEventListener('scroll', () => {
        if (scrollTick) return;
        scrollTick = true;
        window.requestAnimationFrame(() => {
            scrollTick = false;
            const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
            const pct = Math.round((window.scrollY / docH) * 100);
            [25, 50, 75, 90].forEach((m) => {
                if (pct >= m && !firedDepths.has(m)) {
                    firedDepths.add(m);
                    sendEvent('chronofit_scroll_depth', { percent_scrolled: m });
                }
            });
        });
    }, { passive: true });
})();
