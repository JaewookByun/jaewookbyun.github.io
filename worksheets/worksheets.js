(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search || '');
  var incomingSource = params.get('utm_source') || 'worksheets_en';
  var incomingMedium = params.get('utm_medium') || 'organic';
  var pageSlug = document.body.getAttribute('data-page-slug') || 'en_hub';
  var incomingCampaign = params.get('utm_campaign') || ('ws_' + pageSlug);

  function forwardUtm(url) {
    try {
      var u = new URL(url, window.location.href);
      if (!u.searchParams.get('utm_source')) u.searchParams.set('utm_source', incomingSource);
      if (!u.searchParams.get('utm_medium')) u.searchParams.set('utm_medium', incomingMedium);
      if (!u.searchParams.get('utm_campaign')) u.searchParams.set('utm_campaign', incomingCampaign);
      return u.toString();
    } catch (e) {
      return url;
    }
  }

  document.querySelectorAll('a[data-utm-forward]').forEach(function (a) {
    a.href = forwardUtm(a.getAttribute('href'));
  });

  document.addEventListener('click', function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest('a') : null;
    if (!link) return;
    if (typeof window.gtag !== 'function') return;

    if (link.hasAttribute('data-pdf-file')) {
      window.gtag('event', 'worksheet_pdf_download', {
        worksheet_topic: pageSlug,
        pdf_file: link.getAttribute('data-pdf-file'),
        utm_source: incomingSource,
        utm_medium: incomingMedium,
        utm_campaign: incomingCampaign,
        transport_type: 'beacon'
      });
    } else if (link.hasAttribute('data-cta-kind')) {
      window.gtag('event', 'worksheet_cta_click', {
        worksheet_topic: pageSlug,
        cta_kind: link.getAttribute('data-cta-kind'),
        utm_source: incomingSource,
        utm_medium: incomingMedium,
        utm_campaign: incomingCampaign,
        transport_type: 'beacon'
      });
    }
  });
})();
