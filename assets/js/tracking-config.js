/**
 * Bogemia B2B (bogemia.in.ua) — Centralized Analytics & Pixel Configuration
 * Step 1 of Two-Step B2B Funnel (bogemia.in.ua -> retargeting to drazice.in.ua / atmos.in.ua / ferroli.in.ua)
 * Ad Channels: Meta Ads (Facebook & Instagram, Business Portfolio 2874441042788821, B2B Ad Account 1890771594769681) + TikTok Ads
 */
(function (w, d) {
  'use strict';

  w.BOGEMIA_B2B_TRACKING = {
    targetDomain: 'bogemia.in.ua',
    metaBusinessId: '2874441042788821',
    metaAdAccountId: '1890771594769681',
    metaPixelId: '',   // Вставити ID B2B Meta Pixel для bogemia.in.ua з кабінету 1890771594769681
    tiktokPixelId: '', // Вставити ID TikTok Pixel (за потреби для TikTok Ads)
    gtmContainerId: '' // За потреби — ID GTM-контейнера для bogemia.in.ua
  };

  var cfg = w.BOGEMIA_B2B_TRACKING;
  w.dataLayer = w.dataLayer || [];

  if (cfg.gtmContainerId) {
    (function (w, d, s, l, i) {
      w[l] = w[l] || [];
      w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0];
      var j = d.createElement(s);
      var dl = l !== 'dataLayer' ? '&l=' + l : '';
      j.async = true;
      j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
      f.parentNode.insertBefore(j, f);
    })(w, d, 'script', 'dataLayer', cfg.gtmContainerId);
  }

  if (cfg.metaPixelId) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(w, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    w.fbq('init', cfg.metaPixelId);
    w.fbq('track', 'PageView');
  }

  if (cfg.tiktokPixelId) {
    !function (w, d, t) {
      w.TiktokAnalyticsObject = t;
      var ttq = w[t] = w[t] || [];
      ttq.methods = [
        'page', 'track', 'identify', 'instances', 'debug', 'on', 'off',
        'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie',
        'holdConsent', 'revokeConsent', 'grantConsent'
      ];
      ttq.setAndDefer = function (t, e) {
        t[e] = function () {
          t.push([e].concat(Array.prototype.slice.call(arguments, 0)));
        };
      };
      for (var i = 0; i < ttq.methods.length; i++) {
        ttq.setAndDefer(ttq, ttq.methods[i]);
      }
      ttq.instance = function (t) {
        for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) {
          ttq.setAndDefer(e, ttq.methods[n]);
        }
        return e;
      };
      ttq.load = function (e, n) {
        var r = 'https://analytics.tiktok.com/i18n/pixel/events.js';
        ttq._i = ttq._i || {};
        ttq._i[e] = [];
        ttq._i[e]._u = r;
        ttq._t = ttq._t || {};
        ttq._t[e] = +new Date();
        ttq._o = ttq._o || {};
        ttq._o[e] = n || {};
        var a = d.createElement('script');
        a.type = 'text/javascript';
        a.async = !0;
        a.src = r + '?sdkid=' + e + '&lib=' + t;
        var s = d.getElementsByTagName('script')[0];
        s.parentNode.insertBefore(a, s);
      };
      ttq.load(cfg.tiktokPixelId);
      ttq.page();
    }(w, d, 'ttq');
  }
})(window, document);
