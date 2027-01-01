// Cloudflare Worker:
// 1. Reverse-proxy the public share pages to the backend while keeping the URL on gigly-app.com.
// 2. Render server-side city concert pages (/conciertos/:city and /en/concerts/:city) from the
//    public events API, with canonical/hreflang metadata and JSON-LD for crawlers.
// All other requests are served by the static assets binding.

const BACKEND_ORIGIN = 'https://match-music-backend-production.up.railway.app';
const SITE_ORIGIN = 'https://gigly-app.com';

const SHARE_ROUTES = [
  { prefix: '/band/', toBackend: (id) => `/api/bands/share/${id}` },
  { prefix: '/profile/', toBackend: (id) => `/api/users/share/${id}` },
  { prefix: '/event/', toBackend: (id) => `/api/events/share/${id}` },
];

const CITY_ROUTES = {
  madrid: { name: 'Madrid', tz: 'Europe/Madrid', lat: 40.4168, lng: -3.7038 },
  barcelona: { name: 'Barcelona', tz: 'Europe/Madrid', lat: 41.3851, lng: 2.1734 },
  valencia: { name: 'Valencia', tz: 'Europe/Madrid', lat: 39.4699, lng: -0.3763 },
  sevilla: { name: 'Sevilla', tz: 'Europe/Madrid', lat: 37.3891, lng: -5.9845 },
  bilbao: { name: 'Bilbao', tz: 'Europe/Madrid', lat: 43.263, lng: -2.935 },
  'ciudad-de-mexico': {
    name: 'Ciudad de México',
    enName: 'Mexico City',
    tz: 'America/Mexico_City',
    lat: 19.4326,
    lng: -99.1332,
  },
  'buenos-aires': {
    name: 'Buenos Aires',
    tz: 'America/Argentina/Buenos_Aires',
    lat: -34.6037,
    lng: -58.3816,
  },
  bogota: { name: 'Bogotá', tz: 'America/Bogota', lat: 4.711, lng: -74.0721 },
  lima: { name: 'Lima', tz: 'America/Lima', lat: -12.0464, lng: -77.0428 },
  santiago: { name: 'Santiago', tz: 'America/Santiago', lat: -33.4489, lng: -70.6693 },
};

const CITY_PAGE_CSS = `
    .city-page {
      background: radial-gradient(circle at 22% 0%, rgba(234, 88, 12, 0.14), transparent 42%), var(--bg-color);
      min-height: 100vh;
      padding: calc(84px + 24px) 20px 72px;
    }
    .city-shell { max-width: 960px; margin: 0 auto; }
    .city-hero { margin-bottom: 28px; }
    .city-kicker {
      display: inline-flex; align-items: center; gap: 8px;
      font-size: 0.78rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;
      color: var(--primary-light); background: rgba(234, 88, 12, 0.12);
      border: 1px solid rgba(234, 88, 12, 0.28); border-radius: 999px; padding: 6px 14px; margin-bottom: 16px;
    }
    .city-title { font-size: clamp(2rem, 5vw, 2.75rem); line-height: 1.12; margin-bottom: 12px; color: #fff; }
    .city-lead { color: #e7e5e4; font-size: 1.05rem; line-height: 1.75; max-width: 780px; }
    .city-grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
    .city-event-card {
      display: flex; flex-direction: column; overflow: hidden; text-decoration: none;
      background: linear-gradient(180deg, rgba(30, 20, 15, 0.82), rgba(18, 12, 10, 0.9));
      border: 1px solid rgba(234, 88, 12, 0.18); border-radius: 20px; transition: var(--transition);
    }
    .city-event-card:hover { border-color: rgba(234, 88, 12, 0.5); transform: translateY(-2px); }
    .city-event-img { width: 100%; height: 170px; object-fit: cover; background: rgba(255, 255, 255, 0.04); }
    .city-event-body { padding: 18px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .city-event-date { color: var(--primary-light); font-weight: 700; font-size: 0.86rem; text-transform: uppercase; letter-spacing: 0.04em; }
    .city-event-title { color: #fff; font-size: 1.12rem; line-height: 1.3; font-family: "Outfit", sans-serif; }
    .city-event-venue { color: var(--text-secondary); font-size: 0.92rem; line-height: 1.5; }
    .city-event-link { margin-top: auto; padding-top: 10px; color: var(--primary-light); font-weight: 700; font-size: 0.9rem; }
    .city-empty {
      background: rgba(30, 20, 15, 0.78); border: 1px dashed rgba(234, 88, 12, 0.35);
      border-radius: 18px; padding: 24px; color: var(--text-secondary);
    }
    .city-disclosure { margin-top: 26px; color: var(--text-secondary); font-size: 0.84rem; line-height: 1.6; }
    .city-links { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 28px; }
    .city-links a {
      color: #fff; text-decoration: none; background: rgba(234, 88, 12, 0.16);
      border: 1px solid rgba(234, 88, 12, 0.34); border-radius: 999px; padding: 9px 16px; font-size: 0.9rem; font-weight: 600;
    }
    .city-links a:hover { background: rgba(234, 88, 12, 0.28); }
    @media (max-width: 720px) { .city-page { padding-top: calc(72px + 20px); } .nav-links { display: none; } }
`;

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => {
    switch (char) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });

function cityDisplayName(city, lang) {
  return lang === 'en' ? city.enName || city.name : city.name;
}

function formatEventDate(iso, lang, tz) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'es-ES', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: tz,
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function renderChrome(lang) {
  const es = lang !== 'en';
  const nav = `
  <nav class="navbar glass">
    <div class="nav-content">
      <a href="${es ? '/' : '/en'}" class="logo">
        <span class="material-symbols-rounded logo-icon">graphic_eq</span>
        Gigly
      </a>
      <div class="nav-links">
        <a href="${es ? '/' : '/en'}">${es ? 'Inicio' : 'Home'}</a>
        <a href="${es ? '/#features' : '/en#features'}">${es ? 'Características' : 'Features'}</a>
        <a href="${es ? '/planes' : '/en/planes'}">${es ? 'Planes & Precios' : 'Plans & Pricing'}</a>
        <a href="/ayuda">${es ? 'Ayuda' : 'Help'}</a>
        <a href="${es ? '/conciertos' : '/en/concerts'}" style="color: var(--primary-light); font-weight: 700;">${es ? 'Conciertos' : 'Concerts'}</a>
      </div>
      <div class="nav-actions">
        <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="btn btn-primary">${es ? 'Descargar App' : 'Get the App'}</a>
      </div>
      <button class="menu-btn material-symbols-rounded" aria-label="${es ? 'Abrir menú' : 'Open menu'}">menu</button>
    </div>
  </nav>`;

  const footer = `
  <footer class="footer">
    <div class="footer-content">
      <div class="footer-brand">
        <div class="logo">
          <span class="material-symbols-rounded logo-icon">graphic_eq</span>
          Gigly
        </div>
        <p>${es ? 'Construido para el ritmo de la industria musical independiente.' : 'Built for the rhythm of the independent music industry.'}</p>
      </div>
      <div class="footer-links">
        <div class="link-group">
          <h4>${es ? 'Navegación' : 'Navigation'}</h4>
          <a href="${es ? '/' : '/en'}">${es ? 'Inicio' : 'Home'}</a>
          <a href="${es ? '/planes' : '/en/planes'}">${es ? 'Planes & Precios' : 'Plans & Pricing'}</a>
          <a href="${es ? '/conciertos' : '/en/concerts'}">${es ? 'Conciertos' : 'Concerts'}</a>
          <a href="/ayuda">${es ? 'Centro de Ayuda' : 'Help Center'}</a>
          <a href="/guias">${es ? 'Guías' : 'Guides'}</a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer">App Store (iOS)</a>
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer">Google Play</a>
        </div>
        <div class="link-group">
          <h4>${es ? 'Legal' : 'Legal'}</h4>
          <a href="${es ? '/terminos-de-servicio' : '/en/terminos-de-servicio'}">${es ? 'Términos de Servicio' : 'Terms of Service'}</a>
          <a href="${es ? '/politica-de-privacidad' : '/en/politica-de-privacidad'}">${es ? 'Política de Privacidad' : 'Privacy Policy'}</a>
          <a href="${es ? '/politica-de-cookies' : '/en/politica-de-cookies'}">${es ? 'Política de Cookies' : 'Cookie Policy'}</a>
        </div>
        <div class="link-group">
          <h4>${es ? 'Contacto & Soporte' : 'Contact & Support'}</h4>
          <a href="mailto:support@gigly-app.com" style="color: var(--primary-light)">support@gigly-app.com</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; 2026 Gigly Inc. (Gigly). ${es ? 'Todos los derechos reservados.' : 'All rights reserved.'}</p>
    </div>
  </footer>`;

  return { nav, footer };
}

function renderHead({
  lang,
  title,
  description,
  canonical,
  alternates,
  jsonLd,
}) {
  const locale = lang === 'en' ? 'en_US' : 'es_ES';
  const altLocale = lang === 'en' ? 'es_ES' : 'en_US';
  const hreflang = alternates
    .map((a) => `    <link rel="alternate" hreflang="${a.lang}" href="${escapeHtml(a.url)}" />`)
    .join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#ea580c" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,0,0" rel="stylesheet" />
    <link rel="stylesheet" href="/styles.css" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
${hreflang}
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:site_name" content="Gigly" />
    <meta property="og:locale" content="${locale}" />
    <meta property="og:locale:alternate" content="${altLocale}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${SITE_ORIGIN}/assets/og/og-default.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${SITE_ORIGIN}/assets/og/og-default.png" />
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
    <style>${CITY_PAGE_CSS}</style>
</head>
<body>`;
}

function renderCityPage({ city, slug, lang, events }) {
  const es = lang !== 'en';
  const cityName = cityDisplayName(city, lang);
  const path = es ? `/conciertos/${slug}` : `/en/concerts/${slug}`;
  const alternatePath = es ? `/en/concerts/${slug}` : `/conciertos/${slug}`;
  const canonical = `${SITE_ORIGIN}${path}`;
  const title = es ? `Conciertos en ${cityName} | Gigly` : `Concerts in ${cityName} | Gigly`;
  const description = es
    ? `Descubre los próximos conciertos y eventos en vivo en ${cityName}. Consulta fechas, salas y enlaces a las boleterías oficiales.`
    : `Discover upcoming live concerts and events in ${cityName}. Check dates, venues, and links to official ticketing providers.`;
  const lead = es
    ? `Estos son los próximos conciertos en ${cityName} según la cartelera de Gigly. La lista se actualiza automáticamente e incluye fecha, sala, ciudad y enlace al detalle del evento con las entradas oficiales.`
    : `These are the upcoming concerts in ${cityName} on Gigly. The list updates automatically and includes date, venue, city, and a link to the event page with official ticket links.`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description,
    url: canonical,
    inLanguage: lang,
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: events.length,
      itemListElement: events.slice(0, 20).map((event, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_ORIGIN}/event/${encodeURIComponent(event.id)}`,
        item: {
          '@type': 'Event',
          name: event.title,
          startDate: event.start_time,
          url: `${SITE_ORIGIN}/event/${encodeURIComponent(event.id)}`,
          location: {
            '@type': 'Place',
            name: event.venue_name || cityName,
            address: event.address || cityName,
          },
        },
      })),
    },
  };

  const alternates = [
    { lang: 'es', url: `${SITE_ORIGIN}/conciertos/${slug}` },
    { lang: 'en', url: `${SITE_ORIGIN}/en/concerts/${slug}` },
    { lang: 'x-default', url: `${SITE_ORIGIN}/conciertos/${slug}` },
  ];

  const { nav, footer } = renderChrome(lang);
  const cards = events
    .map((event) => {
      const href = `/event/${encodeURIComponent(event.id)}`;
      const date = formatEventDate(event.start_time, lang, city.tz);
      const image = event.image
        ? `<img class="city-event-img" src="${escapeHtml(event.image)}" alt="${escapeHtml(event.title)}" loading="lazy" />`
        : '';
      const venue = [event.venue_name, cityName].filter(Boolean).join(' · ');
      return `        <a class="city-event-card" href="${href}">
          ${image}
          <div class="city-event-body">
            <span class="city-event-date">${escapeHtml(date)}</span>
            <h2 class="city-event-title">${escapeHtml(event.title)}</h2>
            <span class="city-event-venue">${escapeHtml(venue)}</span>
            <span class="city-event-link">${es ? 'Ver evento y entradas →' : 'View event & tickets →'}</span>
          </div>
        </a>`;
    })
    .join('\n');

  const body =
    events.length > 0
      ? `<div class="city-grid">\n${cards}\n      </div>`
      : `<div class="city-empty">${
          es
            ? `Todavía no hay conciertos publicados en ${cityName}. Explora otras ciudades o consulta la cartelera en la app.`
            : `There are no concerts published in ${cityName} yet. Explore other cities or check the full calendar in the app.`
        }</div>`;

  const disclosure = es
    ? 'Algunos enlaces a boleterías son enlaces de afiliado. La compra se completa siempre en la boletería oficial del evento.'
    : 'Some ticketing links are affiliate links. Purchases are always completed on the event’s official ticketing provider.';

  const otherCities = Object.entries(CITY_ROUTES)
    .filter(([otherSlug]) => otherSlug !== slug)
    .map(
      ([otherSlug, otherCity]) =>
        `<a href="${es ? `/conciertos/${otherSlug}` : `/en/concerts/${otherSlug}`}">${escapeHtml(
          cityDisplayName(otherCity, lang)
        )}</a>`
    )
    .join('\n        ');

  return `${renderHead({
    lang,
    title,
    description,
    canonical,
    alternates,
    jsonLd,
  })}
${nav}
  <main class="city-page">
    <div class="city-shell">
      <header class="city-hero">
        <div class="city-kicker">${es ? 'Conciertos en vivo' : 'Live concerts'}</div>
        <h1 class="city-title">${es ? `Conciertos en ${escapeHtml(cityName)}` : `Concerts in ${escapeHtml(cityName)}`}</h1>
        <p class="city-lead">${escapeHtml(lead)}</p>
      </header>
      ${body}
      <p class="city-disclosure">${escapeHtml(disclosure)}</p>
      <nav class="city-links" aria-label="${es ? 'Otras ciudades' : 'Other cities'}">
        <a href="${es ? '/conciertos' : '/en/concerts'}">${es ? 'Todas las ciudades' : 'All cities'}</a>
        <a href="${alternatePath}">${es ? 'English' : 'Español'}</a>
        ${otherCities}
      </nav>
    </div>
  </main>
${footer}
</body>
</html>`;
}

function renderCityIndex(lang) {
  const es = lang !== 'en';
  const path = es ? '/conciertos' : '/en/concerts';
  const canonical = `${SITE_ORIGIN}${path}`;
  const title = es ? 'Conciertos por ciudad | Gigly' : 'Concerts by City | Gigly';
  const description = es
    ? 'Encuentra los próximos conciertos en vivo por ciudad: Madrid, Barcelona, Valencia, Ciudad de México, Buenos Aires y más.'
    : 'Find upcoming live concerts by city: Madrid, Barcelona, Valencia, Mexico City, Buenos Aires, and more.';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description,
    url: canonical,
    inLanguage: lang,
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: Object.keys(CITY_ROUTES).map((slug, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: es ? `${SITE_ORIGIN}/conciertos/${slug}` : `${SITE_ORIGIN}/en/concerts/${slug}`,
      })),
    },
  };
  const alternates = [
    { lang: 'es', url: `${SITE_ORIGIN}/conciertos` },
    { lang: 'en', url: `${SITE_ORIGIN}/en/concerts` },
    { lang: 'x-default', url: `${SITE_ORIGIN}/conciertos` },
  ];
  const { nav, footer } = renderChrome(lang);
  const cards = Object.entries(CITY_ROUTES)
    .map(
      ([slug, city]) => `        <a class="city-event-card" href="${es ? `/conciertos/${slug}` : `/en/concerts/${slug}`}">
          <div class="city-event-body">
            <h2 class="city-event-title">${escapeHtml(cityDisplayName(city, lang))}</h2>
            <span class="city-event-venue">${es ? 'Próximos conciertos y eventos en vivo' : 'Upcoming concerts and live events'}</span>
            <span class="city-event-link">${es ? 'Ver conciertos →' : 'View concerts →'}</span>
          </div>
        </a>`
    )
    .join('\n');

  return `${renderHead({
    lang,
    title,
    description,
    canonical,
    alternates,
    jsonLd,
  })}
${nav}
  <main class="city-page">
    <div class="city-shell">
      <header class="city-hero">
        <div class="city-kicker">${es ? 'Conciertos en vivo' : 'Live concerts'}</div>
        <h1 class="city-title">${es ? 'Conciertos por ciudad' : 'Concerts by City'}</h1>
        <p class="city-lead">${
          es
            ? 'Elige una ciudad para ver los próximos conciertos, su fecha, sala y enlace al detalle del evento con las entradas oficiales.'
            : 'Choose a city to see upcoming concerts with their date, venue, and a link to the event page with official ticket links.'
        }</p>
      </header>
      <div class="city-grid">
${cards}
      </div>
      <nav class="city-links">
        <a href="${es ? '/en/concerts' : '/conciertos'}">${es ? 'English' : 'Español'}</a>
        <a href="${es ? '/' : '/en'}">${es ? 'Inicio' : 'Home'}</a>
        <a href="/guias">${es ? 'Guías' : 'Guides'}</a>
      </nav>
    </div>
  </main>
${footer}
</body>
</html>`;
}

async function fetchCityEvents(city, lang) {
  const url = `${BACKEND_ORIGIN}/api/events?lat=${city.lat}&lng=${city.lng}&radius=50&limit=20`;
  try {
    const res = await fetch(url, {
      headers: {
        accept: 'application/json',
        'accept-language': lang === 'en' ? 'en' : 'es',
        'user-agent': 'GiglyWebCityPages/1.0',
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.events) ? data.events : [];
  } catch {
    return [];
  }
}

async function handleCityRoute(url, ctx) {
  const { pathname, origin } = url;
  const normalized = pathname.replace(/\/+$/, '') || '/';

  let lang = 'es';
  let slug = null;
  let isIndex = false;

  if (normalized === '/conciertos' || normalized === '/en/concerts') {
    isIndex = true;
    lang = normalized.startsWith('/en/') ? 'en' : 'es';
  } else if (normalized.startsWith('/conciertos/')) {
    slug = normalized.slice('/conciertos/'.length);
  } else if (normalized.startsWith('/en/concerts/')) {
    lang = 'en';
    slug = normalized.slice('/en/concerts/'.length);
  } else {
    return null;
  }

  const cache = caches.default;
  const cacheKey = new Request(`${SITE_ORIGIN}${normalized}`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  // If the request used a trailing slash, redirect to the canonical path before caching.
  if (pathname !== normalized) {
    return Response.redirect(`${origin}${normalized}${url.search}`, 301);
  }

  let html;
  if (isIndex) {
    html = renderCityIndex(lang);
  } else {
    const city = CITY_ROUTES[slug];
    if (!city) {
      return new Response('Not found', {
        status: 404,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' },
      });
    }
    const events = await fetchCityEvents(city, lang);
    html = renderCityPage({ city, slug, lang, events });
  }

  const response = new Response(html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600',
      'x-content-type-options': 'nosniff',
    },
  });
  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

async function proxyShareSitemap(ctx) {
  const cache = caches.default;
  const cacheKey = new Request(`${SITE_ORIGIN}/sitemap-shares.xml`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const backendRes = await fetch(`${BACKEND_ORIGIN}/api/seo/sitemap.xml`, {
      headers: { accept: 'application/xml', 'user-agent': 'GiglyWebSitemap/1.0' },
    });
    if (!backendRes.ok) {
      return new Response('Sitemap unavailable', {
        status: 502,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
      });
    }
    const body = await backendRes.text();
    const response = new Response(body, {
      status: 200,
      headers: {
        'content-type': 'application/xml; charset=utf-8',
        'cache-control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
        'x-content-type-options': 'nosniff',
      },
    });
    ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch {
    return new Response('Sitemap unavailable', {
      status: 502,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    // Canonicalize alternate Cloudflare HTTPS ports (e.g. 8443, 2087) to the main origin.
    if (url.port && url.port !== '443') {
      const canonical = new URL(request.url);
      canonical.port = '';
      return Response.redirect(canonical.toString(), 301);
    }

    if ((request.method === 'GET' || request.method === 'HEAD') && pathname === '/sitemap-shares.xml') {
      return proxyShareSitemap(ctx);
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      const cityResponse = await handleCityRoute(url, ctx);
      if (cityResponse) return cityResponse;

      for (const route of SHARE_ROUTES) {
        if (!pathname.startsWith(route.prefix)) continue;

        const rawId = pathname.slice(route.prefix.length).replace(/\/+$/, '');
        if (!rawId || rawId.includes('/')) break;

        const id = decodeURIComponent(rawId);
        if (!id) break;

        const backendUrl = `${BACKEND_ORIGIN}${route.toBackend(encodeURIComponent(id))}${search}`;

        let backendResponse;
        try {
          backendResponse = await fetch(backendUrl, {
            method: request.method,
            headers: {
              'user-agent': request.headers.get('user-agent') || 'GiglyShareProxy/1.0',
              accept: request.headers.get('accept') || 'text/html',
              'accept-language': request.headers.get('accept-language') || 'es',
            },
            redirect: 'manual',
          });
        } catch (error) {
          return new Response('No se pudo cargar la página. Inténtalo de nuevo.', {
            status: 502,
            headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
          });
        }

        // Rebuild headers so backend-specific headers (server, cookies, redirects, etc.)
        // are never leaked to the client.
        const headers = new Headers();
        headers.set('content-type', backendResponse.headers.get('content-type') || 'text/html; charset=utf-8');
        headers.set('cache-control', 'no-store, max-age=0');
        headers.set('x-content-type-options', 'nosniff');
        headers.set('referrer-policy', 'same-origin');

        return new Response(backendResponse.body, {
          status: backendResponse.status,
          headers,
        });
      }
    }

    // Everything else: normal static asset handling (including _redirects/_headers).
    return env.ASSETS.fetch(request);
  },
};
