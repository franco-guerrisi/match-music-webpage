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
  londres: {
    name: 'Londres',
    enName: 'London',
    tz: 'Europe/London',
    lat: 51.5074,
    lng: -0.1278,
    radiusKm: 50,
  },
};

const DEFAULT_NEARBY_SLUGS = ['madrid', 'barcelona', 'ciudad-de-mexico', 'buenos-aires', 'bogota'];
const CURATED_COUNTRIES = {
  madrid: 'ES',
  barcelona: 'ES',
  valencia: 'ES',
  sevilla: 'ES',
  bilbao: 'ES',
  'ciudad-de-mexico': 'MX',
  'buenos-aires': 'AR',
  bogota: 'CO',
  lima: 'PE',
  santiago: 'CL',
  londres: 'GB',
};
const SLUG_ALIASES = {
  ciudad_de_mexico: 'ciudad-de-mexico',
  buenos_aires: 'buenos-aires',
};
const COUNTRY_TIMEZONES = {
  ES: 'Europe/Madrid',
  GB: 'Europe/London',
  IE: 'Europe/Dublin',
  PT: 'Europe/Lisbon',
  FR: 'Europe/Paris',
  DE: 'Europe/Berlin',
  IT: 'Europe/Rome',
  NL: 'Europe/Amsterdam',
  BE: 'Europe/Brussels',
  AT: 'Europe/Vienna',
  CH: 'Europe/Zurich',
  SE: 'Europe/Stockholm',
  NO: 'Europe/Oslo',
  DK: 'Europe/Copenhagen',
  FI: 'Europe/Helsinki',
  PL: 'Europe/Warsaw',
  CZ: 'Europe/Prague',
  GR: 'Europe/Athens',
  TR: 'Europe/Istanbul',
  CY: 'Asia/Nicosia',
  AE: 'Asia/Dubai',
  SA: 'Asia/Riyadh',
  ZA: 'Africa/Johannesburg',
  NZ: 'Pacific/Auckland',
  AU: 'Australia/Sydney',
  JP: 'Asia/Tokyo',
  SG: 'Asia/Singapore',
  TH: 'Asia/Bangkok',
  US: 'America/New_York',
  CA: 'America/Toronto',
  MX: 'America/Mexico_City',
  BR: 'America/Sao_Paulo',
  AR: 'America/Argentina/Buenos_Aires',
  CL: 'America/Santiago',
  PE: 'America/Lima',
  CO: 'America/Bogota',
};
const CITY_TIMEZONE_OVERRIDES = {
  los_angeles: 'America/Los_Angeles',
  san_francisco: 'America/Los_Angeles',
  san_diego: 'America/Los_Angeles',
  las_vegas: 'America/Los_Angeles',
  seattle: 'America/Los_Angeles',
  portland_us: 'America/Los_Angeles',
  chicago: 'America/Chicago',
  houston: 'America/Chicago',
  austin: 'America/Chicago',
  dallas: 'America/Chicago',
  nashville: 'America/Chicago',
  new_orleans: 'America/Chicago',
  minneapolis: 'America/Chicago',
  kansas_city: 'America/Chicago',
  st_louis: 'America/Chicago',
  indianapolis: 'America/Indiana/Indianapolis',
  denver: 'America/Denver',
  salt_lake_city: 'America/Denver',
  phoenix: 'America/Phoenix',
  vancouver: 'America/Vancouver',
  calgary: 'America/Edmonton',
  edmonton: 'America/Edmonton',
  sydney: 'Australia/Sydney',
  canberra: 'Australia/Sydney',
  newcastle_au: 'Australia/Sydney',
  melbourne: 'Australia/Melbourne',
  brisbane: 'Australia/Brisbane',
  gold_coast: 'Australia/Brisbane',
  perth: 'Australia/Perth',
  adelaide: 'Australia/Adelaide',
  hobart: 'Australia/Hobart',
  sao_paulo: 'America/Sao_Paulo',
  rio_de_janeiro: 'America/Sao_Paulo',
  belo_horizonte: 'America/Sao_Paulo',
  curitiba: 'America/Sao_Paulo',
  porto_alegre: 'America/Sao_Paulo',
  brasilia: 'America/Sao_Paulo',
  salvador_br: 'America/Bahia',
  tijuana: 'America/Tijuana',
  cancun: 'America/Cancun',
};
const EN_CITY_NAMES = {
  munich: 'Munich',
  roma: 'Rome',
  milan: 'Milan',
  napoli: 'Naples',
  torino: 'Turin',
  firenze: 'Florence',
  venice: 'Venice',
  lisbon: 'Lisbon',
  cologne: 'Cologne',
  the_hague: 'The Hague',
  edimburgo: 'Edinburgh',
  londres: 'London',
  vina_del_mar: 'Viña del Mar',
};

function fallbackCatalog() {
  return Object.entries(CITY_ROUTES).map(([slug, city]) => ({
    slug,
    name: city.name,
    enName: city.enName || EN_CITY_NAMES[slug] || city.name,
    country: CURATED_COUNTRIES[slug] || '',
    lat: city.lat,
    lng: city.lng,
    radiusKm: city.radiusKm || 50,
    tz: city.tz,
  }));
}

function normalizeCatalogEntry(raw) {
  if (!raw || !raw.slug || !raw.name) return null;
  const slug = SLUG_ALIASES[raw.slug] || raw.slug;
  const curated = CITY_ROUTES[slug] || {};
  const lat = Number(raw.lat ?? curated.lat);
  const lng = Number(raw.lng ?? curated.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    slug,
    name: curated.name || raw.name,
    enName: curated.enName || EN_CITY_NAMES[slug] || raw.name,
    country: raw.country || CURATED_COUNTRIES[slug] || '',
    lat,
    lng,
    radiusKm: Number(raw.radiusKm || curated.radiusKm || 50),
    tz:
      curated.tz ||
      CITY_TIMEZONE_OVERRIDES[slug] ||
      COUNTRY_TIMEZONES[raw.country] ||
      'UTC',
  };
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getRequestGeo(request) {
  const cf = request.cf || {};
  const rawLat = Number(cf.latitude);
  const rawLng = Number(cf.longitude);
  const hasCoords =
    Number.isFinite(rawLat) && Number.isFinite(rawLng) && rawLat !== 0 && rawLng !== 0;
  const rawCountry = cf.country || request.headers.get('cf-ipcountry') || '';
  const country =
    rawCountry && rawCountry !== 'XX' && rawCountry !== 'T1' ? rawCountry.toUpperCase() : '';
  return { lat: hasCoords ? rawLat : null, lng: hasCoords ? rawLng : null, country };
}

async function fetchCityCatalog(ctx) {
  const cache = caches.default;
  const cacheKey = new Request(`${SITE_ORIGIN}/__cache/cities-catalog.json`, { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) {
    try {
      const data = await cached.json();
      if (Array.isArray(data) && data.length) return data;
    } catch {}
  }

  try {
    const res = await fetch(`${BACKEND_ORIGIN}/api/seo/cities`, {
      headers: { accept: 'application/json', 'user-agent': 'GiglyWebCityCatalog/1.0' },
    });
    if (res.ok) {
      const data = await res.json();
      const list = (Array.isArray(data.cities) ? data.cities : [])
        .map(normalizeCatalogEntry)
        .filter(Boolean);
      if (list.length) {
        const cacheResponse = new Response(JSON.stringify(list), {
          headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=86400' },
        });
        ctx.waitUntil(cache.put(cacheKey, cacheResponse));
        return list;
      }
    }
  } catch {}

  return fallbackCatalog();
}

function pickNearbyCities(catalog, geo, limit = 5) {
  if (geo && geo.lat != null && geo.lng != null) {
    const ranked = catalog
      .map((city) => ({ ...city, distanceKm: haversineKm(geo.lat, geo.lng, city.lat, city.lng) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
    const sameCountry = geo.country ? ranked.filter((city) => city.country === geo.country) : [];
    if (sameCountry.length >= limit) return sameCountry.slice(0, limit);
    const chosen = sameCountry.slice();
    const chosenSlugs = new Set(chosen.map((city) => city.slug));
    for (const city of ranked) {
      if (chosen.length >= limit) break;
      if (chosenSlugs.has(city.slug)) continue;
      chosen.push(city);
      chosenSlugs.add(city.slug);
    }
    return chosen;
  }

  if (geo && geo.country) {
    const sameCountry = catalog.filter((city) => city.country === geo.country);
    if (sameCountry.length >= limit) return sameCountry.slice(0, limit);
    const chosen = sameCountry.slice();
    const chosenSlugs = new Set(chosen.map((city) => city.slug));
    for (const slug of DEFAULT_NEARBY_SLUGS) {
      if (chosen.length >= limit) break;
      const city = catalog.find((item) => item.slug === slug);
      if (city && !chosenSlugs.has(city.slug)) {
        chosen.push(city);
        chosenSlugs.add(city.slug);
      }
    }
    if (chosen.length >= limit) return chosen;
    for (const city of catalog) {
      if (chosen.length >= limit) break;
      if (!chosenSlugs.has(city.slug)) {
        chosen.push(city);
        chosenSlugs.add(city.slug);
      }
    }
    return chosen;
  }

  const defaults = [];
  for (const slug of DEFAULT_NEARBY_SLUGS) {
    const city = catalog.find((item) => item.slug === slug);
    if (city) defaults.push(city);
  }
  for (const city of catalog) {
    if (defaults.length >= limit) break;
    if (!defaults.some((item) => item.slug === city.slug)) defaults.push(city);
  }
  return defaults.slice(0, limit);
}

function pickNearbyToCity(catalog, city, limit = 5) {
  const others = catalog.filter((item) => item.slug !== city.slug);
  const withDistance = others
    .map((item) => ({ ...item, distanceKm: haversineKm(city.lat, city.lng, item.lat, item.lng) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
  const sameCountry = city.country
    ? withDistance.filter((item) => item.country === city.country)
    : [];
  const chosen = sameCountry.slice(0, limit);
  if (chosen.length >= limit) return chosen;
  const chosenSlugs = new Set(chosen.map((item) => item.slug));
  for (const item of withDistance) {
    if (chosen.length >= limit) break;
    if (chosenSlugs.has(item.slug)) continue;
    chosen.push(item);
    chosenSlugs.add(item.slug);
  }
  return chosen;
}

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
    .city-search-section { margin: 0 0 34px; }
    .city-search-box { position: relative; max-width: 560px; }
    .city-search-input {
      width: 100%; padding: 15px 18px; border-radius: 16px; border: 1px solid rgba(234, 88, 12, 0.35);
      background: rgba(20, 14, 12, 0.85); color: #fff; font-size: 1rem; font-family: "Inter", sans-serif; outline: none;
    }
    .city-search-input:focus { border-color: var(--primary); box-shadow: 0 0 0 3px rgba(234, 88, 12, 0.18); }
    .city-search-input::placeholder { color: #a8a29e; }
    .city-search-results {
      margin-top: 10px; display: flex; flex-direction: column; gap: 6px; max-height: 360px; overflow-y: auto;
      background: rgba(20, 14, 12, 0.92); border: 1px solid rgba(234, 88, 12, 0.25); border-radius: 16px; padding: 8px;
    }
    .city-search-results[hidden] { display: none; }
    .city-search-result {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px;
      border-radius: 10px; color: #f5f5f4; text-decoration: none; font-weight: 500; font-size: 0.95rem;
    }
    .city-search-result:hover, .city-search-result:focus { background: rgba(234, 88, 12, 0.18); outline: none; }
    .city-search-country { color: var(--text-secondary); font-size: 0.78rem; letter-spacing: 0.08em; }
    .city-search-no-results { color: var(--text-secondary); font-size: 0.92rem; padding: 10px 12px; margin: 0; }
    .city-section-title { font-size: 1.35rem; color: #fff; margin: 0 0 14px; font-family: "Outfit", sans-serif; }
    .city-section-note { color: var(--text-secondary); font-size: 0.85rem; margin: -8px 0 16px; }
    .city-nearby-section { margin-bottom: 36px; }
    .city-top-actions { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 16px; }
    .city-back-link {
      display: inline-flex; align-items: center; gap: 6px; color: #fff; text-decoration: none;
      background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px; padding: 8px 14px; font-size: 0.86rem; font-weight: 600;
    }
    .city-back-link:hover { border-color: rgba(234, 88, 12, 0.5); color: var(--primary-light); }
    .city-date-filter {
      display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; margin: 0 0 26px; padding: 16px;
      border: 1px solid rgba(234, 88, 12, 0.18); border-radius: 18px; background: rgba(30, 20, 15, 0.65);
    }
    .city-date-field { display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem; color: var(--text-secondary); }
    .city-date-field input[type="date"] {
      background: rgba(10, 8, 7, 0.8); color: #fff; border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 10px; padding: 9px 10px; font-family: "Inter", sans-serif; font-size: 0.92rem; color-scheme: dark;
    }
    .city-filter-btn {
      background: var(--primary); color: #fff; border: 0; border-radius: 10px; padding: 10px 18px;
      font-family: "Outfit", sans-serif; font-weight: 700; cursor: pointer;
    }
    .city-filter-btn:hover { background: var(--primary-dark); }
    .city-filter-clear { color: var(--primary-light); text-decoration: none; font-size: 0.88rem; font-weight: 600; padding: 10px 4px; }
    .city-filter-summary { color: var(--text-secondary); font-size: 0.9rem; margin: -6px 0 18px; }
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

function formatDateOnly(value, lang) {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'es-ES', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return value;
  }
}

function renderChrome(lang, esHref = '/conciertos', enHref = '/en/concerts') {
  const es = lang !== 'en';
  const nav = `
  <nav class="navbar glass">
    <div class="nav-content">
      <a href="${es ? '/' : '/en'}" class="logo">
        <img class="logo-img" src="/assets/gigly-logo-badge-sm.png" alt="" width="34" height="34" />
        Gigly
      </a>
      <div class="nav-links">
        <a href="${es ? '/#showcase' : '/en#showcase'}">App Showcase</a>
        <a href="${es ? '/#features' : '/en#features'}">${es ? 'Características' : 'Features'}</a>
        <a href="${es ? '/#mission' : '/en#mission'}">${es ? 'Misión' : 'Mission'}</a>
        <a href="${es ? '/planes' : '/en/planes'}">${es ? 'Planes & Precios' : 'Plans & Pricing'}</a>
        <a href="${es ? '/conciertos' : '/en/concerts'}" class="active" aria-current="page">${es ? 'Conciertos' : 'Concerts'}</a>
        <div class="nav-more">
          <button type="button" class="nav-more-btn" aria-label="${es ? 'Más' : 'More'}" aria-haspopup="true" aria-expanded="false">
            <span class="material-symbols-rounded">&#xE5D3;</span>
          </button>
          <div class="nav-more-menu" role="menu">
            <a href="${es ? '/blog' : '/en/blog'}" role="menuitem">Blog</a>
            <a href="/guias" role="menuitem">${es ? 'Guías' : 'Guides'}</a>
            <a href="/ayuda" role="menuitem">${es ? 'Ayuda' : 'Help'}</a>
          </div>
        </div>
      </div>
      <div class="nav-actions">
        <div class="lang-switcher">
          <a class="lang-btn${es ? ' active' : ''}" href="${esHref}">ES</a>
          <span class="lang-divider">|</span>
          <a class="lang-btn${es ? '' : ' active'}" href="${enHref}">EN</a>
        </div>
        <div class="nav-store-badges">
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="${es ? 'Disponible en Google Play' : 'Get it on Google Play'}">
            <img src="${es ? '/assets/badges/google-play-es.png' : '/assets/badges/google-play-en.png'}" alt="${es ? 'Disponible en Google Play' : 'Get it on Google Play'}" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="${es ? 'Descargar en el App Store' : 'Download on the App Store'}">
            <img src="/assets/badges/app-store.svg" alt="${es ? 'Descargar en el App Store' : 'Download on the App Store'}" />
          </a>
        </div>
      </div>
      <button class="menu-btn material-symbols-rounded" aria-label="${es ? 'Abrir menú' : 'Open menu'}">&#xE5D2;</button>
    </div>
  </nav>`;

  const footer = `
  <footer class="footer">
    <div class="footer-content">
      <div class="footer-brand">
        <div class="logo">
          <img class="logo-img" src="/assets/gigly-logo-badge-sm.png" alt="" width="34" height="34" />
          Gigly
        </div>
        <p>${es ? 'Construido para el ritmo de la industria musical independiente.' : 'Built for the rhythm of the independent music industry.'}</p>
        <div class="store-badges footer-store-badges">
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="${es ? 'Disponible en Google Play' : 'Get it on Google Play'}">
            <img src="${es ? '/assets/badges/google-play-es.png' : '/assets/badges/google-play-en.png'}" alt="${es ? 'Disponible en Google Play' : 'Get it on Google Play'}" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="${es ? 'Descargar en el App Store' : 'Download on the App Store'}">
            <img src="/assets/badges/app-store.svg" alt="${es ? 'Descargar en el App Store' : 'Download on the App Store'}" />
          </a>
        </div>
      </div>
      <div class="footer-links">
        <div class="link-group">
          <h4>${es ? 'Navegación' : 'Navigation'}</h4>
          <a href="${es ? '/' : '/en'}">${es ? 'Inicio' : 'Home'}</a>
          <a href="${es ? '/#showcase' : '/en#showcase'}">App Showcase</a>
          <a href="${es ? '/#features' : '/en#features'}">${es ? 'Características' : 'Features'}</a>
          <a href="${es ? '/planes' : '/en/planes'}">${es ? 'Planes & Precios' : 'Plans & Pricing'}</a>
          <a href="${es ? '/conciertos' : '/en/concerts'}">${es ? 'Conciertos' : 'Concerts'}</a>
          <a href="${es ? '/blog' : '/en/blog'}">Blog</a>
          <a href="/guias">${es ? 'Guías' : 'Guides'}</a>
          <a href="${es ? '/glosario' : '/en/glossary'}">${es ? 'Glosario' : 'Glossary'}</a>
          <a href="/ayuda">${es ? 'Centro de Ayuda' : 'Help Center'}</a>
        </div>
        <div class="link-group">
          <h4>Legal</h4>
          <a href="${es ? '/terminos-de-servicio' : '/en/terminos-de-servicio'}">${es ? 'Términos de Servicio' : 'Terms of Service'}</a>
          <a href="${es ? '/politica-de-privacidad' : '/en/politica-de-privacidad'}">${es ? 'Política de Privacidad' : 'Privacy Policy'}</a>
          <a href="${es ? '/politica-de-cookies' : '/en/politica-de-cookies'}">${es ? 'Política de Cookies' : 'Cookie Policy'}</a>
          <a href="${es ? '/eliminacion-de-cuenta' : '/en/eliminacion-de-cuenta'}">${es ? 'Eliminación de cuenta' : 'Account Deletion'}</a>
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
  robots = 'index, follow, max-image-preview:large',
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
<link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/material-symbols-rounded.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${robots}" />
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

function renderCityPage({ city, slug, lang, events, otherCities = [], from = '', to = '' }) {
  const es = lang !== 'en';
  const cityName = cityDisplayName(city, lang);
  const path = es ? `/conciertos/${slug}` : `/en/concerts/${slug}`;
  const alternatePath = es ? `/en/concerts/${slug}` : `/conciertos/${slug}`;
  const searchPath = `${es ? '/conciertos' : '/en/concerts'}#city-search`;
  const hasDateFilter = Boolean(from || to);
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
      itemListElement: events.slice(0, 50).map((event, index) => ({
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

  const { nav, footer } = renderChrome(lang, `/conciertos/${slug}`, `/en/concerts/${slug}`);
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

  const emptyMessage = hasDateFilter
    ? es
      ? `No hay conciertos en ${cityName} en esas fechas. Prueba con otro rango o vuelve al buscador.`
      : `No concerts in ${cityName} for those dates. Try another range or go back to search.`
    : es
      ? `Todavía no hay conciertos publicados en ${cityName}. Explora otras ciudades o consulta la cartelera en la app.`
      : `There are no concerts published in ${cityName} yet. Explore other cities or check the full calendar in the app.`;
  const body =
    events.length > 0
      ? `<div class="city-grid">\n${cards}\n      </div>`
      : `<div class="city-empty">${emptyMessage}</div>`;

  const disclosure = es
    ? 'Algunos enlaces a boleterías son enlaces de afiliado. La compra se completa siempre en la boletería oficial del evento.'
    : 'Some ticketing links are affiliate links. Purchases are always completed on the event’s official ticketing provider.';

  const otherCitiesLinks = (otherCities.length ? otherCities : Object.entries(CITY_ROUTES).map(([slugKey, cityValue]) => ({ slug: slugKey, ...cityValue })))
    .filter((otherCity) => otherCity.slug !== slug)
    .map(
      (otherCity) =>
        `<a href="${es ? `/conciertos/${otherCity.slug}` : `/en/concerts/${otherCity.slug}`}">${escapeHtml(
          cityDisplayName(otherCity, lang)
        )}</a>`
    )
    .join('\n        ');

  const robots = hasDateFilter
    ? 'noindex, follow'
    : events.length > 0
      ? 'index, follow, max-image-preview:large'
      : 'noindex, follow';

  const fromLabel = formatDateOnly(from, lang);
  const toLabel = formatDateOnly(to, lang);
  const filterSummary = hasDateFilter
    ? es
      ? `Mostrando conciertos ${fromLabel ? `desde el ${fromLabel}` : ''}${fromLabel && toLabel ? ' ' : ''}${toLabel ? `hasta el ${toLabel}` : ''}.`
      : `Showing concerts ${fromLabel ? `from ${fromLabel}` : ''}${fromLabel && toLabel ? ' ' : ''}${toLabel ? `until ${toLabel}` : ''}.`
    : '';

  return `${renderHead({
    lang,
    title,
    description,
    canonical,
    alternates,
    jsonLd,
    robots,
  })}
${nav}
  <main class="city-page">
    <div class="city-shell">
      <div class="city-top-actions">
        <a class="city-back-link" href="${searchPath}">← ${es ? 'Volver al buscador' : 'Back to search'}</a>
      </div>
      <header class="city-hero">
        <div class="city-kicker">${es ? 'Conciertos en vivo' : 'Live concerts'}</div>
        <h1 class="city-title">${es ? `Conciertos en ${escapeHtml(cityName)}` : `Concerts in ${escapeHtml(cityName)}`}</h1>
        <p class="city-lead">${escapeHtml(lead)}</p>
      </header>
      <form class="city-date-filter" method="get" action="${path}" role="search" aria-label="${es ? 'Filtrar por fechas' : 'Filter by date'}">
        <div class="city-date-field">
          <label for="city-date-from">${es ? 'Desde' : 'From'}</label>
          <input type="date" id="city-date-from" name="from" value="${escapeHtml(from)}" />
        </div>
        <div class="city-date-field">
          <label for="city-date-to">${es ? 'Hasta' : 'To'}</label>
          <input type="date" id="city-date-to" name="to" value="${escapeHtml(to)}" />
        </div>
        <button type="submit" class="city-filter-btn">${es ? 'Filtrar' : 'Filter'}</button>
        ${hasDateFilter ? `<a class="city-filter-clear" href="${path}">${es ? 'Limpiar' : 'Clear'}</a>` : ''}
      </form>
      ${filterSummary ? `<p class="city-filter-summary">${escapeHtml(filterSummary)}</p>` : ''}
      ${body}
      <p class="city-disclosure">${escapeHtml(disclosure)}</p>
      <nav class="city-links" aria-label="${es ? 'Otras ciudades' : 'Other cities'}">
        <a href="${es ? '/conciertos' : '/en/concerts'}">${es ? 'Todas las ciudades' : 'All cities'}</a>
        <a href="${alternatePath}">${es ? 'English' : 'Español'}</a>
        ${otherCitiesLinks}
      </nav>
    </div>
  </main>
${footer}
  <script src="/app.js"></script>
    <!-- Cloudflare Web Analytics -->
    <script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "7ebee5cc023f4aeba16c3c6974fa3628"}'></script>
    <!-- End Cloudflare Web Analytics -->
</body>
</html>`;
}

function renderCityIndex(lang, { catalog = [], nearby = [], hasGeo = false } = {}) {
  const es = lang !== 'en';
  const path = es ? '/conciertos' : '/en/concerts';
  const canonical = `${SITE_ORIGIN}${path}`;
  const cityBase = es ? '/conciertos/' : '/en/concerts/';
  const title = es ? 'Conciertos por ciudad | Gigly' : 'Concerts by City | Gigly';
  const description = es
    ? 'Encuentra los próximos conciertos en vivo en tu ciudad. Busca entre más de 200 ciudades y consulta fechas, salas y entradas oficiales.'
    : 'Find upcoming live concerts in your city. Search more than 200 cities and check dates, venues, and official ticket links.';

  const cityLinks = nearby.map((city) => ({
    slug: city.slug,
    name: cityDisplayName(city, lang),
    country: city.country || '',
  }));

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
      itemListElement: cityLinks.map((city, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${SITE_ORIGIN}${cityBase}${city.slug}`,
      })),
    },
  };

  const alternates = [
    { lang: 'es', url: `${SITE_ORIGIN}/conciertos` },
    { lang: 'en', url: `${SITE_ORIGIN}/en/concerts` },
    { lang: 'x-default', url: `${SITE_ORIGIN}/conciertos` },
  ];

  const { nav, footer } = renderChrome(lang, '/conciertos', '/en/concerts');
  const cards = nearby
    .map(
      (city) => `        <a class="city-event-card" href="${cityBase}${city.slug}">
          <div class="city-event-body">
            <h3 class="city-event-title">${escapeHtml(cityDisplayName(city, lang))}</h3>
            <span class="city-event-venue">${es ? 'Próximos conciertos y eventos en vivo' : 'Upcoming concerts and live events'}</span>
            <span class="city-event-link">${es ? 'Ver conciertos →' : 'View concerts →'}</span>
          </div>
        </a>`
    )
    .join('\n');

  const sectionTitle = hasGeo
    ? es ? 'Ciudades cerca de ti' : 'Cities near you'
    : es ? 'Ciudades destacadas' : 'Featured cities';
  const sectionNote = hasGeo
    ? es
      ? 'Seleccionadas según tu ubicación aproximada. Usa el buscador para encontrar cualquier ciudad.'
      : 'Selected based on your approximate location. Use the search box to find any city.'
    : es
      ? 'Usa el buscador para encontrar tu ciudad entre más de 200 destinos.'
      : 'Use the search box to find your city among more than 200 destinations.';

  const searchData = catalog.map((city) => ({
    slug: city.slug,
    name: cityDisplayName(city, lang),
    enName: city.enName || city.name,
    country: city.country || '',
  }));
  const searchDataJson = JSON.stringify(searchData).replace(/</g, '\\u003c');
  const placeholder = es ? 'Buscar ciudad o país...' : 'Search city or country...';
  const noResults = es ? 'No se encontraron ciudades.' : 'No cities found.';
  const searchLabel = es ? 'Buscar ciudad' : 'Search city';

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
      <section id="city-search" class="city-search-section" aria-label="${searchLabel}">
        <div class="city-search-box">
          <label for="city-search-input" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);">${searchLabel}</label>
          <input id="city-search-input" class="city-search-input" type="search" autocomplete="off" placeholder="${placeholder}" data-base="${cityBase}" data-no-results="${noResults}" aria-controls="city-search-results" />
          <div id="city-search-results" class="city-search-results" role="listbox" hidden></div>
          <noscript><p class="city-section-note">${es ? 'Activa JavaScript para buscar por ciudad.' : 'Enable JavaScript to search by city.'}</p></noscript>
        </div>
      </section>
      <section class="city-nearby-section">
        <h2 class="city-section-title">${sectionTitle}</h2>
        <p class="city-section-note">${sectionNote}</p>
        <div class="city-grid">
${cards}
        </div>
      </section>
      <script type="application/json" id="city-search-data">${searchDataJson}</script>
      <script>
        (function () {
          var dataEl = document.getElementById('city-search-data');
          var input = document.getElementById('city-search-input');
          var results = document.getElementById('city-search-results');
          if (!dataEl || !input || !results) return;
          var cities = [];
          try { cities = JSON.parse(dataEl.textContent || '[]'); } catch (e) { return; }
          var base = input.getAttribute('data-base') || '/conciertos/';
          var noResults = input.getAttribute('data-no-results') || 'No cities found.';
          var normalize = function (value) {
            return (value || '').toString().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
          };
          var indexed = cities.map(function (city) {
            city._search = normalize([city.name, city.enName, city.country, city.slug].join(' '));
            return city;
          });
          var render = function (query) {
            var q = normalize(query);
            var list = q ? indexed.filter(function (city) { return city._search.indexOf(q) !== -1; }) : indexed.slice(0, 12);
            results.innerHTML = '';
            results.hidden = false;
            if (!list.length) {
              var empty = document.createElement('p');
              empty.className = 'city-search-no-results';
              empty.textContent = noResults;
              results.appendChild(empty);
              return;
            }
            list.slice(0, 15).forEach(function (city) {
              var link = document.createElement('a');
              link.className = 'city-search-result';
              link.href = base + city.slug;
              link.setAttribute('role', 'option');
              var name = document.createElement('span');
              name.className = 'city-search-name';
              name.textContent = city.name;
              var country = document.createElement('span');
              country.className = 'city-search-country';
              country.textContent = city.country || '';
              link.appendChild(name);
              link.appendChild(country);
              link.addEventListener('click', function () {
                try { sessionStorage.setItem('gigly_city_query', input.value); } catch (e) {}
              });
              results.appendChild(link);
            });
          };
          input.addEventListener('focus', function () { render(input.value); });
          input.addEventListener('input', function () { render(input.value); });
          input.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
              var first = results.querySelector('a.city-search-result');
              if (first) { event.preventDefault(); window.location.href = first.getAttribute('href'); }
            } else if (event.key === 'Escape') {
              results.hidden = true;
            }
          });
          if (window.location.hash === '#city-search') {
            try {
              var saved = sessionStorage.getItem('gigly_city_query');
              if (saved) input.value = saved;
            } catch (e) {}
            render(input.value);
            input.scrollIntoView({ block: 'center' });
            setTimeout(function () {
              try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
            }, 60);
          }
        })();
      </script>
      <nav class="city-links">
        <a href="${es ? '/en/concerts' : '/conciertos'}">${es ? 'English' : 'Español'}</a>
        <a href="${es ? '/' : '/en'}">${es ? 'Inicio' : 'Home'}</a>
        <a href="/guias">${es ? 'Guías' : 'Guides'}</a>
      </nav>
    </div>
  </main>
${footer}
  <script src="/app.js"></script>
    <!-- Cloudflare Web Analytics -->
    <script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "7ebee5cc023f4aeba16c3c6974fa3628"}'></script>
    <!-- End Cloudflare Web Analytics -->
</body>
</html>`;
}

async function fetchCityEvents(city, lang, { from = '', to = '' } = {}) {
  const radius = Number(city.radiusKm) || 50;
  const limit = from || to ? 50 : 20;
  const params = new URLSearchParams({
    lat: String(city.lat),
    lng: String(city.lng),
    radius: String(radius),
    limit: String(limit),
  });
  if (from) params.set('start_date', from);
  if (to) params.set('end_date', to);
  const url = `${BACKEND_ORIGIN}/api/events?${params.toString()}`;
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

async function handleCityRoute(url, request, ctx) {
  const { pathname, origin } = url;
  const normalized = pathname.replace(/\/+$/, '') || '/';

  let lang = 'es';
  let rawSlug = null;
  let isIndex = false;

  if (normalized === '/conciertos' || normalized === '/en/concerts') {
    isIndex = true;
    lang = normalized.startsWith('/en/') ? 'en' : 'es';
  } else if (normalized.startsWith('/conciertos/')) {
    rawSlug = normalized.slice('/conciertos/'.length);
  } else if (normalized.startsWith('/en/concerts/')) {
    lang = 'en';
    rawSlug = normalized.slice('/en/concerts/'.length);
  } else {
    return null;
  }

  // If the request used a trailing slash, redirect to the canonical path.
  if (pathname !== normalized) {
    return Response.redirect(`${origin}${normalized}${url.search}`, 301);
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  let from = (url.searchParams.get('from') || '').trim();
  let to = (url.searchParams.get('to') || '').trim();
  if (!dateRegex.test(from)) from = '';
  if (!dateRegex.test(to)) to = '';
  if (from && to && from > to) [from, to] = [to, from];
  const hasDateFilter = Boolean(from || to);

  const slug = rawSlug ? SLUG_ALIASES[rawSlug] || rawSlug : null;
  if (rawSlug && slug !== rawSlug) {
    const canonicalPath = lang === 'en' ? `/en/concerts/${slug}` : `/conciertos/${slug}`;
    return Response.redirect(`${origin}${canonicalPath}${url.search}`, 301);
  }

  const catalog = await fetchCityCatalog(ctx);

  if (isIndex) {
    const geo = getRequestGeo(request);
    const nearby = pickNearbyCities(catalog, geo, 5);
    const html = renderCityIndex(lang, {
      catalog,
      nearby,
      hasGeo: Boolean(geo.lat != null || geo.country),
    });
    return new Response(html, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'private, no-cache, no-store, must-revalidate',
        'x-content-type-options': 'nosniff',
      },
    });
  }

  const cache = caches.default;
  const cacheKey = new Request(
    `${SITE_ORIGIN}${normalized}${hasDateFilter ? `?from=${from}&to=${to}&v=glossary1` : '?v=glossary1'}`,
    { method: 'GET' }
  );
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const city = catalog.find((item) => item.slug === slug);
  if (!city) {
    return new Response('Not found', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' },
    });
  }

  const events = await fetchCityEvents(city, lang, { from, to });
  const otherCities = pickNearbyToCity(catalog, city, 5);
  const html = renderCityPage({ city, slug, lang, events, otherCities, from, to });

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
      const cityResponse = await handleCityRoute(url, request, ctx);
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
