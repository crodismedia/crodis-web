(() => {
    'use strict';

    if (window.__tallerMapCookieConsentLoaded) {
        return;
    }
    window.__tallerMapCookieConsentLoaded = true;

    const STORAGE_KEY = 'tallermap_cookie_consent_v1';
    const POLICY_VERSION = '1.0';
    const TAG_MANAGER_ID = 'GTM-KCZJZT7T';
    const MEASUREMENT_ID = 'G-787BJMRCE7';
    const ANALYTICS_CONSENT_EVENT = 'tallermap_analytics_consent';
    const ACCEPTED = 'accepted';
    const REJECTED = 'rejected';
    let analyticsLoaded = false;
    window['ga-disable-' + MEASUREMENT_ID] = true;
    let banner = null;

    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () {
        window.dataLayer.push(arguments);
    };

    window.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        functionality_storage: 'granted',
        security_storage: 'granted',
        wait_for_update: 500
    });

    function ensureConsentStyles() {
        if (document.querySelector('link[href*="cookie-consent.css"]')) {
            return;
        }

        const stylesheet = document.createElement('link');
        stylesheet.rel = 'stylesheet';
        stylesheet.href = '/css/cookie-consent.css?v=20260809-5';
        document.head.appendChild(stylesheet);
    }

    function loadTagManager() {
        if (document.querySelector('script[data-tallermap-tag-manager]')) {
            return;
        }

        window.dataLayer.push({
            'gtm.start': Date.now(),
            event: 'gtm.js'
        });

        const script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(TAG_MANAGER_ID);
        script.dataset.tallermapTagManager = 'true';
        document.head.appendChild(script);
    }

    ensureConsentStyles();

    function readChoice() {
        try {
            const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
            if (stored && stored.version === POLICY_VERSION && (stored.choice === ACCEPTED || stored.choice === REJECTED)) {
                return stored.choice;
            }
        } catch (error) {
            return null;
        }
        return null;
    }

    function saveChoice(choice) {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
                choice: choice,
                version: POLICY_VERSION,
                updatedAt: new Date().toISOString()
            }));
        } catch (error) {
            // El consentimiento sigue funcionando durante la visita aunque el navegador bloquee localStorage.
        }
    }

    function clearAnalyticsCookies() {
        document.cookie.split(';').forEach((cookie) => {
            const name = cookie.split('=')[0].trim();
            if (name === '_ga' || name.indexOf('_ga_') === 0) {
                const domains = ['', window.location.hostname, '.' + window.location.hostname, 'tallermap.es', '.tallermap.es'];
                domains.forEach((domain) => {
                    const domainPart = domain ? '; Domain=' + domain : '';
                    document.cookie = name + '=; Max-Age=0; Path=/' + domainPart + '; SameSite=Lax';
                });
            }
        });
    }

    function loadAnalytics() {
        if (analyticsLoaded) {
            return;
        }

        analyticsLoaded = true;
        window['ga-disable-' + MEASUREMENT_ID] = false;
        window.gtag('consent', 'update', {
            analytics_storage: 'granted',
            ad_storage: 'denied',
            ad_user_data: 'denied',
            ad_personalization: 'denied'
        });
        loadTagManager();
        window.dataLayer.push({
            event: ANALYTICS_CONSENT_EVENT
        });
        window.dispatchEvent(new Event('tallermap:analytics-consent'));
    }

    function hideBanner() {
        if (banner) {
            banner.hidden = true;
        }
    }

    function choose(choice) {
        saveChoice(choice);
        if (choice === ACCEPTED) {
            loadAnalytics();
        } else {
            const reloadWithoutAnalytics = analyticsLoaded;
            analyticsLoaded = false;
            window['ga-disable-' + MEASUREMENT_ID] = true;
            window.gtag('consent', 'update', {
                analytics_storage: 'denied',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
            });
            clearAnalyticsCookies();
            if (reloadWithoutAnalytics) {
                window.setTimeout(() => { window.location.reload(); }, 50);
            }
        }
        hideBanner();
    }

    function createBanner() {
        const wrapper = document.createElement('aside');
        wrapper.className = 'cookie-banner';
        wrapper.setAttribute('role', 'region');
        wrapper.setAttribute('aria-labelledby', 'cookie-banner-title');
        wrapper.setAttribute('aria-describedby', 'cookie-banner-description');

        const content = document.createElement('div');
        content.className = 'cookie-banner__content';

        const copy = document.createElement('div');
        copy.className = 'cookie-banner__copy';

        const title = document.createElement('strong');
        title.id = 'cookie-banner-title';
        title.textContent = 'Tu privacidad, tu elección';

        const description = document.createElement('p');
        description.id = 'cookie-banner-description';
        description.append('Usamos cookies analíticas opcionales para saber cómo se utiliza TallerMap y mejorarlo. No se activarán hasta que las aceptes. ');

        const policyLink = document.createElement('a');
        policyLink.href = resolvePolicyUrl();
        policyLink.textContent = 'Ver política de cookies';
        description.appendChild(policyLink);

        copy.append(title, description);

        const actions = document.createElement('div');
        actions.className = 'cookie-banner__actions';

        const reject = document.createElement('button');
        reject.type = 'button';
        reject.className = 'cookie-choice';
        reject.textContent = 'Rechazar';
        reject.addEventListener('click', () => { choose(REJECTED); });

        const accept = document.createElement('button');
        accept.type = 'button';
        accept.className = 'cookie-choice';
        accept.textContent = 'Aceptar analítica';
        accept.addEventListener('click', () => { choose(ACCEPTED); });

        actions.append(reject, accept);
        content.append(copy, actions);
        wrapper.appendChild(content);
        document.body.appendChild(wrapper);
        return wrapper;
    }

    function resolvePolicyUrl() {
        return '/pages/cookies.html';
    }

    function openPreferences() {
        if (!banner) {
            banner = createBanner();
        }
        banner.hidden = false;
        const firstButton = banner.querySelector('button');
        if (firstButton) {
            firstButton.focus();
        }
    }

    function init() {
        const choice = readChoice();

        document.addEventListener('click', (event) => {
            const trigger = event.target.closest('[data-cookie-preferences]');
            if (trigger) {
                event.preventDefault();
                openPreferences();
            }
        });

        if (choice === ACCEPTED) {
            loadAnalytics();
        } else {
            clearAnalyticsCookies();
            if (!choice) openPreferences();
        }
    }

    function initMunicipioAccentInsensitiveFilter() {
        const input = document.getElementById('buscar-municipio');
        const items = [...document.querySelectorAll('#lista-municipios li')];
        const empty = document.getElementById('sin-resultados-municipios');
        if (!input || !items.length) return;

        const normalize = (value) => String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase('es')
            .trim();

        input.addEventListener('input', () => {
            const term = normalize(input.value);
            let visible = 0;
            items.forEach((item) => {
                const show = !term || normalize(item.dataset.nombre).includes(term);
                item.hidden = !show;
                if (show) visible += 1;
            });
            if (empty) empty.hidden = visible !== 0;
        });
    }

    function hasAnalyticsConsent() {
        return analyticsLoaded && window['ga-disable-' + MEASUREMENT_ID] !== true;
    }

    // One delegated listener per action. Never send text entered by visitors,
    // phone numbers, coordinates, request codes or external destination URLs.
    const actionNames = new Set(['click_llamar','click_como_llegar','click_web','click_ficha','buscar_taller','solicitar_pieza','reclamar_ficha','copiar_insignia']);
    const searchFormIds = new Set(['formulario-buscador-publico','buscador-municipio','form-buscar','form-oficiales']);
    const publicHosts = new Set(['tallermap.es','www.tallermap.es']);
    function localUrl(href) {
        try {
            const url = new URL(href, window.location.origin);
            return url.protocol === 'https:' && publicHosts.has(url.hostname) ? url : null;
        } catch (_) { return null; }
    }
    function fichaPath(pathname) {
        return /^\/(?:talleres|desguace)\/[a-z0-9-]+\/?$/.test(pathname || '') ? pathname.replace(/\/$/,'') : '';
    }
    function currentPage() {
        const p = window.location.pathname;
        if (fichaPath(p)) return p.startsWith('/desguace/') ? 'desguace' : 'taller';
        if (p === '/' || p === '/index.html') return 'portada';
        if (p.startsWith('/municipios/')) return 'municipio';
        if (p.startsWith('/provincias/')) return 'provincia';
        if (p.startsWith('/servicios/')) return 'servicio';
        if (['/talleres.html','/talleres-oficiales.html','/recambios-oficiales.html','/desguaces.html'].includes(p)) return 'directorio';
        return '';
    }
    function relatedFicha(el, destination) {
        const current = fichaPath(window.location.pathname);
        if (destination && fichaPath(destination.pathname)) return fichaPath(destination.pathname);
        const card = el.closest('article.taller,article.taller-card,article.desguace-card');
        if (card) {
            for (const a of card.querySelectorAll('a[href]')) {
                const u = localUrl(a.getAttribute('href'));
                if (u && fichaPath(u.pathname)) return fichaPath(u.pathname);
            }
        }
        return current;
    }
    function recordAction(name, el, destination) {
        if (!hasAnalyticsConsent() || !actionNames.has(name) || !publicHosts.has(window.location.hostname)) return;
        const type = currentPage();
        if (!type) return;
        const params = {
            send_to: MEASUREMENT_ID,
            page_location: window.location.origin + window.location.pathname,
            tipo_pagina: type
        };
        // A public listing slug is not a customer/session identifier.
        const ficha = relatedFicha(el, destination);
        const slug = ficha.split('/').pop();
        if (slug && slug.length <= 100) params.ficha_slug = slug;
        const municipality = window.location.pathname.match(/^\/municipios\/[a-z0-9-]+-(\d{5})\.html$/);
        if (municipality) params.municipio_codigo = municipality[1];
        if (name === 'buscar_taller') {
            const select = el.querySelector('select#servicio,select[name="servicio"]');
            if (select && /^[a-z0-9-]{1,60}$/.test(select.value) &&
                Array.from(select.options).some(option => option.value === select.value)) {
                params.servicio = select.value;
            }
        }
        window.gtag('event', name, params);
    }

    document.addEventListener('click', event => {
        if (!hasAnalyticsConsent() || !event.isTrusted) return;
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const button = target.closest('#tm-badge-copy');
        if (button && fichaPath(window.location.pathname)) {
            recordAction('copiar_insignia', button, null);
            return;
        }
        const a = target.closest('a[href]');
        if (!a) return;
        const raw = String(a.getAttribute('href') || '').trim();
        if (!raw) return;
        const destination = localUrl(raw);
        if (a.id === 'reclamar-ficha' || (destination && destination.pathname === '/pages/reclamar-taller.html' && fichaPath(window.location.pathname))) {
            recordAction('reclamar_ficha', a, destination);
        } else if (destination && destination.pathname === '/solicitar-pieza.html' && fichaPath(window.location.pathname)) {
            recordAction('solicitar_pieza', a, destination);
        } else if (destination && fichaPath(destination.pathname)) {
            recordAction('click_ficha', a, destination);
        } else if (/^tel:/i.test(raw)) {
            if (relatedFicha(a, null)) recordAction('click_llamar', a, null);
        } else {
            let external;
            try { external = new URL(raw, window.location.origin); } catch (_) { return; }
            if (!/^https?:$/.test(external.protocol) || !relatedFicha(a, null)) return;
            if ((external.hostname === 'www.google.com' && /^\/maps(?:\/|$)/.test(external.pathname)) ||
                external.hostname === 'maps.google.com' || external.hostname === 'maps.app.goo.gl') {
                recordAction('click_como_llegar', a, null);
            } else if (!destination && (a.classList.contains('accion-web') ||
                (a.closest('article.taller,article.taller-card,article.desguace-card,#taller-acciones,.actions') &&
                 /^(?:p[aá]gina\s+)?web$/i.test(a.textContent.trim().replace(/^[↗\s]+/,''))))) {
                recordAction('click_web', a, null);
            }
        }
    }, true);

    document.addEventListener('submit', event => {
        const form = event.target;
        if (!hasAnalyticsConsent() || !event.isTrusted || !form || !searchFormIds.has(form.id)) return;
        recordAction('buscar_taller', form, null);
    }, true);

    window.addEventListener('storage', event => {
        if (event.key === STORAGE_KEY && analyticsLoaded && readChoice() !== ACCEPTED) {
            analyticsLoaded = false;
            window['ga-disable-' + MEASUREMENT_ID] = true;
            window.gtag('consent', 'update', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
            clearAnalyticsCookies();
            window.location.reload();
        }
    });
    window.TallerMapCookies = { open: openPreferences, hasAnalyticsConsent };

    initMunicipioAccentInsensitiveFilter();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
