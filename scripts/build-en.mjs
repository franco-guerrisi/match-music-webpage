import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const i18nSrc = await readFile(path.join(root, 'i18n.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  i18nSrc + '\n;globalThis.__T = GIGLY_TRANSLATIONS; globalThis.__S = GIGLY_SHOWCASE_DATA;',
  ctx
);
const EN = ctx.__T.en;
const EN_SHOWCASE = ctx.__S.en;

const ORIGIN = 'https://gigly-app.com';

const PAGES = [
  {
    src: 'index.html',
    enPath: 'en/index.html',
    esUrl: `${ORIGIN}/`,
    enUrl: `${ORIGIN}/en`,
    title: 'Gigly - Take Your Music Career to the Next Level',
    description:
      'Gigly is the definitive mobile app for music discovery, band management, live events, and professional analytics. Join the independent music network.',
    ogAlt: 'Gigly — The social network and music platform for musicians, bands, and live events',
    home: true,
  },
  {
    src: 'planes/index.html',
    enPath: 'en/planes/index.html',
    esUrl: `${ORIGIN}/planes`,
    enUrl: `${ORIGIN}/en/planes`,
    title: 'Plans and Pricing - Gigly | Freemium and Gigly PRO',
    description:
      'Compare the Freemium and Gigly PRO plans. Find the best option to connect with musicians, manage your band, and access advanced analytics.',
    faq: true,
  },
  {
    src: 'terminos-de-servicio/index.html',
    enPath: 'en/terminos-de-servicio/index.html',
    esUrl: `${ORIGIN}/terminos-de-servicio`,
    enUrl: `${ORIGIN}/en/terminos-de-servicio`,
    title: 'Terms of Service - Gigly',
    description:
      'Terms of Service and Conditions of Use of the Gigly platform and mobile application. Understand your rights, responsibilities, and license agreement.',
    legal: true,
  },
  {
    src: 'politica-de-privacidad/index.html',
    enPath: 'en/politica-de-privacidad/index.html',
    esUrl: `${ORIGIN}/politica-de-privacidad`,
    enUrl: `${ORIGIN}/en/politica-de-privacidad`,
    title: 'Privacy Policy - Gigly',
    description:
      'Gigly Privacy Policy and Data Processing. Learn how we protect your data, geolocation, GDPR rights, and account deletion options.',
    legal: true,
  },
  {
    src: 'politica-de-cookies/index.html',
    enPath: 'en/politica-de-cookies/index.html',
    esUrl: `${ORIGIN}/politica-de-cookies`,
    enUrl: `${ORIGIN}/en/politica-de-cookies`,
    title: 'Cookie Policy - Gigly',
    description:
      'Gigly Cookie Policy and Local Storage Technologies. Learn what data we store to keep your account secure and remember your preferences.',
    legal: true,
  },
  {
    src: 'eliminacion-de-cuenta/index.html',
    enPath: 'en/eliminacion-de-cuenta/index.html',
    esUrl: `${ORIGIN}/eliminacion-de-cuenta`,
    enUrl: `${ORIGIN}/en/eliminacion-de-cuenta`,
    title: 'Account & Data Deletion - Gigly',
    description:
      'Instructions and policy for account deletion and user data erasure in the Gigly app (Google Play / App Store).',
    legal: true,
    deletion: true,
  },
];

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function applyDataI18n(html) {
  html = html.replace(
    /<([a-zA-Z0-9]+)([^>]*\sdata-i18n-html="([^"]+)"[^>]*)>[\s\S]*?<\/\1>/g,
    (m, tag, attrs, key) => {
      if (!(key in EN)) {
        console.warn('  missing data-i18n-html key:', key);
        return m;
      }
      return `<${tag}${attrs}>${EN[key]}</${tag}>`;
    }
  );
  html = html.replace(
    /<([a-zA-Z0-9]+)([^>]*\sdata-i18n="([^"]+)"[^>]*)>[\s\S]*?<\/\1>/g,
    (m, tag, attrs, key) => {
      if (!(key in EN)) {
        console.warn('  missing data-i18n key:', key);
        return m;
      }
      return `<${tag}${attrs}>${escText(EN[key])}</${tag}>`;
    }
  );
  return html;
}

function setMeta(html, attr, value, content) {
  const re = new RegExp(`<meta\\s+${attr}="${value}"[\\s\\S]*?>`, 'i');
  if (!re.test(html)) return html;
  return html.replace(re, `<meta ${attr}="${value}" content="${escAttr(content)}" />`);
}

function ensureLocaleMeta(html, locale, alternate) {
  const hasLocale = /property="og:locale"/.test(html);
  if (hasLocale) {
    html = setMeta(html, 'property', 'og:locale', locale);
  } else {
    html = html.replace(
      /(<meta property="og:site_name"[^>]*>)/,
      `$1\n  <meta property="og:locale" content="${locale}" />`
    );
  }
  if (alternate && /property="og:locale:alternate"/.test(html)) {
    html = setMeta(html, 'property', 'og:locale:alternate', alternate);
  } else if (alternate) {
    html = html.replace(
      /(<meta property="og:locale"[^>]*>)/,
      `$1\n  <meta property="og:locale:alternate" content="${alternate}" />`
    );
  }
  return html;
}

function addHreflang(html, esUrl, enUrl) {
  if (html.includes('hreflang=')) return html;
  const block =
    `  <link rel="alternate" hreflang="es" href="${esUrl}" />\n` +
    `  <link rel="alternate" hreflang="en" href="${enUrl}" />\n` +
    `  <link rel="alternate" hreflang="x-default" href="${esUrl}" />\n`;
  return html.replace(/(<link rel="canonical" href="[^"]+"\s*\/?>\s*\n)/, (m) => m + block);
}

function rewriteUrls(html, src) {
  const selfEn = src === 'index.html' ? '/en' : `/en/${src.replace(/\/index\.html$/, '')}`;
  const routes = {
    'planes/index.html': '/en/planes',
    'politica-de-privacidad/index.html': '/en/politica-de-privacidad',
    'politica-de-cookies/index.html': '/en/politica-de-cookies',
    'terminos-de-servicio/index.html': '/en/terminos-de-servicio',
    'eliminacion-de-cuenta/index.html': '/en/eliminacion-de-cuenta',
    'styles.css': '/styles.css',
    'i18n.js': '/i18n.js',
    'app.js': '/app.js',
  };

  return html.replace(/(href|src)="([^"]+)"/g, (m, attr, val) => {
    if (val === '/assets/badges/google-play-es.png') {
      return `${attr}="/assets/badges/google-play-en.png"`;
    }
    if (val === '/conciertos' || val.startsWith('/conciertos/')) {
      return `${attr}="/en/concerts${val.slice('/conciertos'.length)}"`;
    }
    if (val === '/blog' || val.startsWith('/blog/')) {
      return `${attr}="/en/blog${val.slice('/blog'.length)}"`;
    }
    if (val === '/que-es-gigly') return `${attr}="/en/what-is-gigly"`;
    if (val === '/encontrar-musicos') return `${attr}="/en/find-musicians"`;
    if (val === '/mapa-de-conciertos') return `${attr}="/en/concert-map"`;
    if (val === '/gestionar-banda') return `${attr}="/en/manage-band"`;
    if (val === '/glosario' || val.startsWith('/glosario/')) {
      return `${attr}="/en/glossary${val.slice('/glosario'.length)}"`;
    }
    if (val === '/') return `${attr}="/en"`;
    if (val.startsWith('/#')) return `${attr}="/en${val.slice(1)}"`;
    if (val === '/planes' || val === '/planes/') return `${attr}="/en/planes"`;
    if (
      val === '/terminos-de-servicio' ||
      val === '/politica-de-privacidad' ||
      val === '/politica-de-cookies' ||
      val === '/eliminacion-de-cuenta'
    ) {
      return `${attr}="/en${val}"`;
    }
    if (/^(https?:|mailto:|tel:|data:|#|\/)/.test(val)) return m;
    const hashIdx = val.indexOf('#');
    const frag = hashIdx >= 0 ? val.slice(hashIdx) : '';
    const rawPath = hashIdx >= 0 ? val.slice(0, hashIdx) : val;
    const isParent = rawPath.startsWith('../');
    const clean = rawPath.replace(/^\.\.\//, '');

    let mapped;
    if (clean === 'index.html') {
      mapped = isParent ? '/en' : selfEn;
    } else if (routes[clean]) {
      mapped = routes[clean];
    } else if (clean.startsWith('assets/')) {
      mapped = `/${clean}`;
    } else if (clean === '') {
      mapped = '';
    } else {
      mapped = `/${clean}`;
    }
    return `${attr}="${mapped}${frag}"`;
  });
}

function swapLegalLang(html) {
  html = html.replace(/(<(?:ul|div)[^>]*data-lang-content="es")(\s*>)/g, '$1 style="display: none;"$2');
  html = html.replace(
    /(<(?:ul|div)[^>]*data-lang-content="en")\s+style="display:\s*none;"(\s*>)/g,
    '$1$2'
  );
  return html;
}

function swapDeletionLang(html) {
  html = html.replace(/(<(?:div|span)[^>]*class="lang-es")(\s*>)/g, '$1 style="display: none;"$2');
  html = html.replace(
    /(<(?:div|span)[^>]*class="lang-en")\s+style="display:\s*none;"(\s*>)/g,
    '$1$2'
  );
  return html;
}

function swapSwitcher(html) {
  html = html.replace(/class="lang-btn active" data-lang="es"/g, 'class="lang-btn" data-lang="es"');
  html = html.replace(/class="lang-btn" data-lang="en"/g, 'class="lang-btn active" data-lang="en"');
  return html;
}

function translateShowcaseFallback(html) {
  const first = EN_SHOWCASE.bands[0];
  html = html.replace(
    /(<div id="showcase-badge" class="showcase-badge">)[\s\S]*?(<\/div>)/,
    `$1${escText(first.badge)}$2`
  );
  html = html.replace(
    /(<h3 id="showcase-title" class="showcase-title">)[\s\S]*?(<\/h3>)/,
    `$1${escText(first.title)}$2`
  );
  html = html.replace(
    /(<p id="showcase-desc" class="showcase-desc">)[\s\S]*?(<\/p>)/,
    `$1${escText(first.desc)}$2`
  );
  const li = first.features
    .map(
      (f) =>
        `<li><span class="material-symbols-rounded">&#xE86C;</span><span>${escText(f)}</span></li>`
    )
    .join('\n          ');
  html = html.replace(
    /(<ul id="showcase-features" class="showcase-features-list">)[\s\S]*?(<\/ul>)/,
    `$1\n          ${li}\n        $2`
  );
  return html;
}

function homeJsonLdEn() {
  const desc =
    'Gigly is the social network and all-in-one music platform for connecting musicians, managing bands, and promoting live events.';
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://gigly-app.com/#organization',
        name: 'Gigly',
        legalName: 'Gigly Inc.',
        url: 'https://gigly-app.com/',
        logo: 'https://gigly-app.com/assets/apple-touch-icon.png',
        description: desc,
        email: 'support@gigly-app.com',
        contactPoint: [
          {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            email: 'support@gigly-app.com',
            availableLanguage: ['es', 'en'],
          },
        ],
        sameAs: [
          'https://play.google.com/store/apps/details?id=com.gigly.app',
          'https://apps.apple.com/app/id6832022939',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': 'https://gigly-app.com/#website',
        url: 'https://gigly-app.com/',
        name: 'Gigly',
        description: desc,
        inLanguage: ['en', 'es'],
        publisher: { '@id': 'https://gigly-app.com/#organization' },
      },
      {
        '@type': 'MobileApplication',
        '@id': 'https://gigly-app.com/#app-android',
        name: 'Gigly',
        url: 'https://gigly-app.com/',
        operatingSystem: 'Android',
        applicationCategory: 'MusicApplication',
        description:
          'Mobile app for musicians, bands, and live music fans: discover nearby concerts, connect with musicians, manage your band, share events, and view analytics.',
        downloadUrl: 'https://play.google.com/store/apps/details?id=com.gigly.app',
        installUrl: 'https://play.google.com/store/apps/details?id=com.gigly.app',
        publisher: { '@id': 'https://gigly-app.com/#organization' },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
          description:
            'Free Freemium plan. Gigly PRO available as an in-app subscription (from €4.99/month or €39.99/year) with a 14-day free trial.',
        },
      },
      {
        '@type': 'MobileApplication',
        '@id': 'https://gigly-app.com/#app-ios',
        name: 'Gigly',
        url: 'https://gigly-app.com/',
        operatingSystem: 'iOS',
        applicationCategory: 'MusicApplication',
        description:
          'Mobile app for musicians, bands, and live music fans: discover nearby concerts, connect with musicians, manage your band, share events, and view analytics.',
        downloadUrl: 'https://apps.apple.com/app/id6832022939',
        installUrl: 'https://apps.apple.com/app/id6832022939',
        publisher: { '@id': 'https://gigly-app.com/#organization' },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'EUR',
          description:
            'Free Freemium plan. Gigly PRO available as an in-app subscription (from €4.99/month or €39.99/year) with a 14-day free trial.',
        },
      },
    ],
  };
}

function faqJsonLdEn() {
  const strip = (s) => s.replace(/<[^>]+>/g, '');
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: 'en',
    mainEntity: [1, 2, 3, 4].map((n) => ({
      '@type': 'Question',
      name: strip(EN[`pricing.faq.q${n}`]),
      acceptedAnswer: { '@type': 'Answer', text: strip(EN[`pricing.faq.a${n}`]) },
    })),
  };
}

function replaceJsonLd(html, data) {
  const block = `  <script type="application/ld+json">\n${JSON.stringify(data, null, 2)}\n  </script>`;
  return html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, block);
}

// ---------- 1. ES source pages: hreflang + og:locale ----------
for (const page of PAGES) {
  const esFile = path.join(root, page.src);
  let html = await readFile(esFile, 'utf8');
  const before = html;
  html = addHreflang(html, page.esUrl, page.enUrl);
  html = ensureLocaleMeta(html, 'es_ES', 'en_US');
  if (html !== before) await writeFile(esFile, html);
  console.log('ES updated:', page.src);
}

function replaceLegalJsonLd(html, page) {
  const labels = {
    'terminos-de-servicio/index.html': 'Terms of Service',
    'politica-de-privacidad/index.html': 'Privacy Policy',
    'politica-de-cookies/index.html': 'Cookie Policy',
    'eliminacion-de-cuenta/index.html': 'Account Deletion',
  };
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${page.enUrl}#webpage`,
        url: page.enUrl,
        name: page.title,
        inLanguage: 'en',
        isPartOf: { '@id': 'https://gigly-app.com/#website' },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://gigly-app.com/en' },
          { '@type': 'ListItem', position: 2, name: labels[page.src] || page.title, item: page.enUrl },
        ],
      },
    ],
  };
  const block = `    <script type="application/ld+json">
${JSON.stringify(data, null, 2)}
    </script>
`;
  html = html.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  return html.replace('</head>', block + '</head>');
}

// ---------- 2. Build EN pages ----------
for (const page of PAGES) {
  let html = await readFile(path.join(root, page.src), 'utf8');

  // base head changes
  html = html.replace(/<html lang="es">/, '<html lang="en">');
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escAttr(page.title)}</title>`);
  html = setMeta(html, 'name', 'description', page.description);
  html = setMeta(html, 'property', 'og:title', page.title);
  html = setMeta(html, 'property', 'og:description', page.description);
  html = setMeta(html, 'name', 'twitter:title', page.title);
  html = setMeta(html, 'name', 'twitter:description', page.description);
  if (page.ogAlt) html = setMeta(html, 'property', 'og:image:alt', page.ogAlt);
  html = html.replace(
    /<link rel="canonical" href="[^"]+"\s*\/?>/,
    `<link rel="canonical" href="${page.enUrl}" />`
  );
  html = setMeta(html, 'property', 'og:url', page.enUrl);
  html = ensureLocaleMeta(html, 'en_US', 'es_ES');
  html = addHreflang(html, page.esUrl, page.enUrl);

  // content
  html = rewriteUrls(html, page.src);
  html = applyDataI18n(html);
  html = html
    .replace(/aria-label="Disponible en Google Play"/g, 'aria-label="Get it on Google Play"')
    .replace(/alt="Disponible en Google Play"/g, 'alt="Get it on Google Play"')
    .replace(/aria-label="Descargar en el App Store"/g, 'aria-label="Download on the App Store"')
    .replace(/alt="Descargar en el App Store"/g, 'alt="Download on the App Store"')
    .replace(/aria-label="Más"/g, 'aria-label="More"');
  if (page.legal) html = swapLegalLang(html);
  if (page.deletion) html = swapDeletionLang(html);
  html = swapSwitcher(html);
  if (page.home) {
    html = translateShowcaseFallback(html);
    html = replaceJsonLd(html, homeJsonLdEn());
  }
  if (page.faq) html = replaceJsonLd(html, faqJsonLdEn());
  if (page.legal) html = replaceLegalJsonLd(html, page);

  const outFile = path.join(root, page.enPath);
  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, html);
  console.log('EN generated:', page.enPath);
}
