/* MathCoco Web Demo -> GA4 Key Event Store Click Bridge
 * Non-invasively tracks App Store / Google Play launches from WASM demos
 * as official GA4 Key Events (app_store_click / play_store_click) and
 * forwards UTM parameters to Play Store referrer without changing demo UX.
 */
(function () {
    'use strict';

    if (window.__mcDemoStoreBridgeInstalled) return;
    window.__mcDemoStoreBridgeInstalled = true;

    const path = (window.location && window.location.pathname) || '';
    const modeParam = (new URLSearchParams(window.location.search || '').get('mode') || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const demoName = path.includes('observatory')
        ? 'observatory'
        : path.includes('/play')
            ? (modeParam ? `play_${modeParam}` : 'play_hub')
            : path.includes('addition')
                ? 'addition_lv1'
                : 'web_demo';

    function detectPlatform() {
        const ua = navigator.userAgent || navigator.vendor || '';
        const isIOS = (/iPad|iPhone|iPod/.test(ua) && !window.MSStream) ||
            (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if (isIOS) return 'ios';
        if (/android/i.test(ua)) return 'android';
        return 'desktop';
    }

    function getStorefrontCode(lang) {
        const l = String(lang || '').toLowerCase();
        if (l.startsWith('ko')) return 'kr';
        if (l.startsWith('ja')) return 'jp';
        if (l.includes('tw') || l.includes('hk') || l.includes('hant')) return 'tw';
        if (l.startsWith('zh')) return '';
        return 'us';
    }

    function getUtmPayload() {
        const params = new URLSearchParams(window.location.search || '');
        const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
        const utmObj = {};
        const parts = [];
        keys.forEach((k) => {
            const v = params.get(k);
            if (v) {
                utmObj[k] = v;
                parts.push(`${k}=${encodeURIComponent(v)}`);
            }
        });
        const lang = (document.documentElement && document.documentElement.lang) || window.__MC_DEFAULT_LANG || 'en';
        const referrer = parts.length > 0
            ? parts.join('&')
            : `utm_source=web_demo&utm_medium=demo_cta&utm_campaign=mathcoco_${encodeURIComponent(demoName)}_${encodeURIComponent(lang.toLowerCase())}`;
        return { utmObj, referrer, lang };
    }

    let lastTrackedUrl = '';
    let lastTrackedAt = 0;

    function enhanceAndTrackStoreUrl(rawUrl) {
        if (typeof rawUrl !== 'string') return rawUrl;
        const isAppStore = rawUrl.includes('apps.apple.com');
        const isPlayStore = rawUrl.includes('play.google.com/store/apps');
        if (!isAppStore && !isPlayStore) return rawUrl;

        const { utmObj, referrer, lang } = getUtmPayload();
        let finalUrl = rawUrl;

        if (isAppStore && rawUrl.includes('apps.apple.com/app/id6806621843')) {
            const cc = getStorefrontCode(lang);
            if (cc) {
                finalUrl = rawUrl.replace('apps.apple.com/app/id6806621843', `apps.apple.com/${cc}/app/id6806621843`);
            }
        } else if (isPlayStore && !rawUrl.includes('referrer=')) {
            const sep = rawUrl.includes('?') ? '&' : '?';
            finalUrl = `${rawUrl}${sep}referrer=${encodeURIComponent(referrer)}`;
        }

        const now = Date.now();
        if (finalUrl !== lastTrackedUrl || now - lastTrackedAt > 500) {
            lastTrackedUrl = finalUrl;
            lastTrackedAt = now;
            if (typeof window.gtag === 'function') {
                const eventName = isAppStore ? 'app_store_click' : 'play_store_click';
                const rawMed = utmObj.utm_medium || '(none)';
                window.gtag('event', eventName, {
                    store_platform: isAppStore ? 'app_store' : 'google_play',
                    button_position: `web_demo_${demoName}`,
                    page_lang: lang,
                    client_platform: detectPlatform(),
                    utm_source: utmObj.utm_source || 'web_demo',
                    utm_medium: rawMed === 'vvc' ? 'paid_video' : rawMed,
                    utm_campaign: utmObj.utm_campaign || `mathcoco_${demoName}`,
                    link_url: finalUrl,
                    transport_type: 'beacon'
                });
            }
        }
        return finalUrl;
    }

    const origOpen = window.open;
    if (typeof origOpen === 'function') {
        window.open = function (url, target, features) {
            const nextUrl = enhanceAndTrackStoreUrl(url);
            return origOpen.call(window, nextUrl, target, features);
        };
    }

    // Fallback: capture any direct <a> store clicks inside the demo wrapper
    document.addEventListener('click', function (e) {
        const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
        if (!a) return;
        const href = a.getAttribute('href') || '';
        if (href.includes('apps.apple.com') || href.includes('play.google.com/store/apps')) {
            const updated = enhanceAndTrackStoreUrl(href);
            if (updated !== href) {
                a.setAttribute('href', updated);
            }
        }
    }, true);
})();
