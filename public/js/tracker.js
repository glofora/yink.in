/**
 * Yink.in Lightweight Website Telemetry Tracker
 * Ultra-lightweight, zero-dependency, privacy-friendly analytics script (~1.2 KB minified).
 */
(function (window) {
    'use strict';

    try {
        var doc = window.document;
        var nav = window.navigator;
        var loc = window.location;

        // Respect Do Not Track header unless debug mode is active
        var isDebug = false;
        try {
            isDebug = loc.search.indexOf('yink_debug=1') !== -1;
        } catch (e) {}

        if (!isDebug) {
            var dnt = nav.doNotTrack || window.doNotTrack || nav.msDoNotTrack;
            if (dnt === '1' || dnt === 'yes') {
                return;
            }

            // Exclude local development environments
            var host = loc.hostname;
            if (
                host === 'localhost' ||
                host === '127.0.0.1' ||
                host === '::1' ||
                host.indexOf('.local') !== -1
            ) {
                return;
            }
        }

        // Locate tracker script element to extract tracking token and endpoint
        var scriptEl =
            doc.currentScript ||
            doc.querySelector('script[data-token]') ||
            doc.querySelector('script[src*="tracker.js"]');

        if (!scriptEl) {
            return;
        }

        var token = scriptEl.getAttribute('data-token');
        if (!token) {
            return;
        }

        // Derive ingestion API endpoint from the script src
        var scriptSrc = scriptEl.getAttribute('src') || '';
        var endpoint = '';
        try {
            var base = new URL(scriptSrc, loc.href);
            endpoint = base.origin + '/api/telemetry/collect';
        } catch (e) {
            endpoint = '/api/telemetry/collect';
        }

        var lastTrackedUrl = '';
        var lastTrackedTime = 0;

        function track() {
            var currentUrl = loc.href;
            var now = Date.now();

            // Prevent rapid-fire duplicate hits to the same URL within 500ms
            if (currentUrl === lastTrackedUrl && now - lastTrackedTime < 500) {
                return;
            }

            lastTrackedUrl = currentUrl;
            lastTrackedTime = now;

            var payload = {
                token: token,
                pathname: loc.pathname || '/',
                url: currentUrl,
                referrer: doc.referrer || null,
                screen:
                    window.screen && window.screen.width
                        ? window.screen.width + 'x' + window.screen.height
                        : null,
            };

            var payloadStr = JSON.stringify(payload);

            // Transmit via navigator.sendBeacon with fallback to fetch
            var sent = false;
            if (nav.sendBeacon) {
                try {
                    var blob = new Blob([payloadStr], {
                        type: 'text/plain;charset=UTF-8',
                    });
                    sent = nav.sendBeacon(endpoint, blob);
                } catch (err) {
                    sent = false;
                }
            }

            if (!sent && window.fetch) {
                try {
                    window
                        .fetch(endpoint, {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: payloadStr,
                            keepalive: true,
                            credentials: 'omit',
                            mode: 'cors',
                        })
                        .catch(function () {});
                } catch (e) {}
            }
        }

        // 1. Initial pageview upon load
        if (doc.readyState === 'complete') {
            track();
        } else {
            window.addEventListener('load', track, false);
        }

        // 2. SPA Navigation: History pushState & replaceState Monkey-patching
        var his = window.history;
        if (his && his.pushState) {
            var originalPush = his.pushState;
            his.pushState = function () {
                var res = originalPush.apply(this, arguments);
                setTimeout(track, 50);
                return res;
            };

            var originalReplace = his.replaceState;
            his.replaceState = function () {
                var res = originalReplace.apply(this, arguments);
                setTimeout(track, 50);
                return res;
            };

            window.addEventListener('popstate', function () {
                setTimeout(track, 50);
            });
        }

        // Public programmatic trigger for manual event or pageview tracking if desired
        window.yink = window.yink || {
            track: track,
        };
    } catch (e) {}
})(window);

