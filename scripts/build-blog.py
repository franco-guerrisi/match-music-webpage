#!/usr/bin/env python3
"""Generate public /blog (ES) and /en/blog (EN) pages from docs/blog markdown."""

import html
import importlib.util
import json
import os
import re
import shutil
import sys
from datetime import datetime

sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.normpath(os.path.join(ROOT, "..", "docs", "blog"))
OUT = os.path.join(ROOT, "blog")
ORIGIN = "https://gigly-app.com"

spec = importlib.util.spec_from_file_location(
    "build_guides", os.path.join(ROOT, "scripts", "build-guides.py")
)
guides = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guides)

POSTS = [
    {
        "slug_es": "encontrar-musicos-para-tu-banda",
        "slug_en": "find-musicians-for-your-band",
        "file_es": "encontrar-musicos-para-tu-banda.md",
        "file_en": "en/find-musicians-for-your-band.md",
        "date": "2026-12-29",
        "category_es": "Bandas",
        "category_en": "Bands",
    },
    {
        "slug_es": "promocionar-un-concierto",
        "slug_en": "promote-a-concert",
        "file_es": "promocionar-un-concierto.md",
        "file_en": "en/promote-a-concert.md",
        "date": "2027-01-01",
        "category_es": "Eventos",
        "category_en": "Events",
    },
]

MONTHS_ES = [
    "ene",
    "feb",
    "mar",
    "abr",
    "may",
    "jun",
    "jul",
    "ago",
    "sep",
    "oct",
    "nov",
    "dic",
]
MONTHS_EN = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
]


def pretty_date(date_str, lang):
    d = datetime.strptime(date_str, "%Y-%m-%d")
    months = MONTHS_EN if lang == "en" else MONTHS_ES
    return f"{d.day} {months[d.month - 1]} {d.year}"


def reading_time(md):
    words = len(re.findall(r"\w+", md))
    return max(1, round(words / 200))


EXTRA_CSS = """    <style>
      .blog-meta { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; color: var(--text-secondary); font-size: 0.88rem; margin-bottom: 22px; }
      .blog-meta .dot { opacity: 0.6; }
      .blog-card-date { color: var(--text-secondary); font-size: 0.82rem; margin-bottom: 8px; }
      .lang-link {
        color: #fff; text-decoration: none; border: 1px solid rgba(234, 88, 12, 0.34);
        background: rgba(234, 88, 12, 0.16); border-radius: 999px; padding: 7px 14px;
        font-size: 0.82rem; font-weight: 700; margin-right: 8px;
      }
      .lang-link:hover { background: rgba(234, 88, 12, 0.28); }
    </style>"""


def chrome(lang, es_href, en_href):
    es = lang != "en"
    nav = f"""  <nav class="navbar glass">
    <div class="nav-content">
      <a href="{"/" if es else "/en"}" class="logo">
        <img class="logo-img" src="/assets/gigly-logo-badge-sm.png" alt="" width="34" height="34" />
        Gigly
      </a>
      <div class="nav-links">
        <a href="{"/#showcase" if es else "/en#showcase"}">App Showcase</a>
        <a href="{"/#features" if es else "/en#features"}">{"Características" if es else "Features"}</a>
        <a href="{"/#mission" if es else "/en#mission"}">{"Misión" if es else "Mission"}</a>
        <a href="{"/planes" if es else "/en/planes"}">{"Planes & Precios" if es else "Plans & Pricing"}</a>
        <a href="{"/conciertos" if es else "/en/concerts"}">{"Conciertos" if es else "Concerts"}</a>
        <div class="nav-more">
          <button type="button" class="nav-more-btn active" aria-label="{"Más" if es else "More"}" aria-haspopup="true" aria-expanded="false">
            <span class="material-symbols-rounded">&#xE5D3;</span>
          </button>
          <div class="nav-more-menu" role="menu">
            <a href="{"/blog" if es else "/en/blog"}" role="menuitem" class="active" aria-current="page">Blog</a>
            <a href="/guias" role="menuitem">{"Guías" if es else "Guides"}</a>
            <a href="/ayuda" role="menuitem">{"Ayuda" if es else "Help"}</a>
          </div>
        </div>
      </div>
      <div class="nav-actions">
        <div class="lang-switcher">
          <a class="lang-btn{" active" if es else ""}" href="{es_href}">ES</a>
          <span class="lang-divider">|</span>
          <a class="lang-btn{" active" if not es else ""}" href="{en_href}">EN</a>
        </div>
        <div class="nav-store-badges">
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="{"Disponible en Google Play" if es else "Get it on Google Play"}">
            <img src="{"/assets/badges/google-play-es.png" if es else "/assets/badges/google-play-en.png"}" alt="{"Disponible en Google Play" if es else "Get it on Google Play"}" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="{"Descargar en el App Store" if es else "Download on the App Store"}">
            <img src="/assets/badges/app-store.svg" alt="{"Descargar en el App Store" if es else "Download on the App Store"}" />
          </a>
        </div>
      </div>
      <button class="menu-btn material-symbols-rounded" aria-label="{"Abrir menú" if es else "Open menu"}">&#xE5D2;</button>
    </div>
  </nav>"""
    footer = f"""  <footer class="footer">
    <div class="footer-content">
      <div class="footer-brand">
        <div class="logo">
          <img class="logo-img" src="/assets/gigly-logo-badge-sm.png" alt="" width="34" height="34" />
          Gigly
        </div>
        <p>{"Construido para el ritmo de la industria musical independiente." if es else "Built for the rhythm of the independent music industry."}</p>
        <div class="store-badges footer-store-badges">
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="{"Disponible en Google Play" if es else "Get it on Google Play"}">
            <img src="{"/assets/badges/google-play-es.png" if es else "/assets/badges/google-play-en.png"}" alt="{"Disponible en Google Play" if es else "Get it on Google Play"}" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="{"Descargar en el App Store" if es else "Download on the App Store"}">
            <img src="/assets/badges/app-store.svg" alt="{"Descargar en el App Store" if es else "Download on the App Store"}" />
          </a>
        </div>
      </div>
      <div class="footer-links">
        <div class="link-group">
          <h4>{"Navegación" if es else "Navigation"}</h4>
          <a href="{"/" if es else "/en"}">{"Inicio" if es else "Home"}</a>
          <a href="{"/#showcase" if es else "/en#showcase"}">App Showcase</a>
          <a href="{"/#features" if es else "/en#features"}">{"Características" if es else "Features"}</a>
          <a href="{"/planes" if es else "/en/planes"}">{"Planes & Precios" if es else "Plans & Pricing"}</a>
          <a href="{"/conciertos" if es else "/en/concerts"}">{"Conciertos" if es else "Concerts"}</a>
          <a href="{"/blog" if es else "/en/blog"}">Blog</a>
          <a href="/guias">{"Guías" if es else "Guides"}</a>
          <a href="{"/glosario" if es else "/en/glossary"}">{"Glosario" if es else "Glossary"}</a>
          <a href="/ayuda">{"Centro de Ayuda" if es else "Help Center"}</a>
        </div>
        <div class="link-group">
          <h4>Legal</h4>
          <a href="{"/terminos-de-servicio" if es else "/en/terminos-de-servicio"}">{"Términos de Servicio" if es else "Terms of Service"}</a>
          <a href="{"/politica-de-privacidad" if es else "/en/politica-de-privacidad"}">{"Política de Privacidad" if es else "Privacy Policy"}</a>
          <a href="{"/politica-de-cookies" if es else "/en/politica-de-cookies"}">{"Política de Cookies" if es else "Cookie Policy"}</a>
          <a href="{"/eliminacion-de-cuenta" if es else "/en/eliminacion-de-cuenta"}">{"Eliminación de cuenta" if es else "Account Deletion"}</a>
        </div>
        <div class="link-group">
          <h4>{"Contacto & Soporte" if es else "Contact & Support"}</h4>
          <a href="mailto:support@gigly-app.com" style="color: var(--primary-light)">support@gigly-app.com</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; 2026 Gigly Inc. (Gigly). {"Todos los derechos reservados." if es else "All rights reserved."}</p>
    </div>
  </footer>"""
    return nav, footer


def head(lang, title, description, canonical, alternates, json_ld_blocks):
    es = lang != "en"
    hreflang = "\n".join(
        f'    <link rel="alternate" hreflang="{a["lang"]}" href="{html.escape(a["url"])}" />'
        for a in alternates
    )
    lds = "\n".join(
        f'    <script type="application/ld+json">\n{json.dumps(block, indent=2, ensure_ascii=False)}\n    </script>'
        for block in json_ld_blocks
    )
    return f"""<!doctype html>
<html lang="{lang}">
<head>
{guides.HEAD_COMMON}
    <title>{html.escape(title)}</title>
    <meta name="description" content="{html.escape(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="{html.escape(canonical)}" />
{hreflang}
    <meta property="og:type" content="article" />
    <meta property="og:url" content="{html.escape(canonical)}" />
    <meta property="og:site_name" content="Gigly" />
    <meta property="og:locale" content="{"en_US" if not es else "es_ES"}" />
    <meta property="og:locale:alternate" content="{"es_ES" if not es else "en_US"}" />
    <meta property="og:title" content="{html.escape(title)}" />
    <meta property="og:description" content="{html.escape(description)}" />
    <meta property="og:image" content="{ORIGIN}/assets/og/og-default.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{html.escape(title)}" />
    <meta name="twitter:description" content="{html.escape(description)}" />
    <meta name="twitter:image" content="{ORIGIN}/assets/og/og-default.png" />
{lds}
{guides.PAGE_CSS}
{EXTRA_CSS}
<link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/material-symbols-rounded.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/fonts.css" />
</head>
<body>"""


def article_page(post, lang):
    es = lang != "en"
    slug = post["slug_es"] if es else post["slug_en"]
    alt_slug = post["slug_en"] if es else post["slug_es"]
    file_rel = post["file_es"] if es else post["file_en"]
    md = open(os.path.join(DOCS, file_rel), encoding="utf-8").read()
    title, description, body = guides.extract(md)
    minutes = reading_time(md)
    canonical = f"{ORIGIN}/{'' if es else 'en/'}blog/{slug}"
    es_url = f"{ORIGIN}/blog/{post['slug_es']}"
    en_url = f"{ORIGIN}/en/blog/{post['slug_en']}"
    alternates = [
        {"lang": "es", "url": es_url},
        {"lang": "en", "url": en_url},
        {"lang": "x-default", "url": es_url},
    ]
    category = post["category_es"] if es else post["category_en"]
    date_str = pretty_date(post["date"], lang)
    read_label = f"{minutes} min de lectura" if es else f"{minutes} min read"

    article_ld = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": title,
        "description": description,
        "inLanguage": "es" if es else "en",
        "datePublished": post["date"],
        "dateModified": post["date"],
        "mainEntityOfPage": canonical,
        "author": {"@type": "Organization", "name": "Gigly", "url": f"{ORIGIN}/"},
        "publisher": {"@id": f"{ORIGIN}/#organization"},
        "image": f"{ORIGIN}/assets/og/og-default.png",
    }
    breadcrumb_ld = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": "Inicio" if es else "Home",
                "item": f"{ORIGIN}/" if es else f"{ORIGIN}/en",
            },
            {
                "@type": "ListItem",
                "position": 2,
                "name": "Blog",
                "item": f"{ORIGIN}/blog" if es else f"{ORIGIN}/en/blog",
            },
            {"@type": "ListItem", "position": 3, "name": title, "item": canonical},
        ],
    }
    es_href = f"/blog/{post['slug_es']}"
    en_href = f"/en/blog/{post['slug_en']}"
    nav, footer = chrome(lang, es_href, en_href)

    return f"""{head(lang, f"{title} - Gigly", description, canonical, alternates, [article_ld, breadcrumb_ld])}
{nav}
  <main class="guide-page">
    <article class="guide-shell">
      <nav class="guide-breadcrumb" aria-label="{"Migas de pan" if es else "Breadcrumb"}">
        <a href="{"/" if es else "/en"}">{"Inicio" if es else "Home"}</a>
        <span>/</span>
        <a href="{"/blog" if es else "/en/blog"}">Blog</a>
        <span>/</span>
        <span>{html.escape(category)}</span>
      </nav>
      <div class="guide-kicker">{html.escape(category)}</div>
      <h1 class="guide-title">{html.escape(title)}</h1>
      <div class="blog-meta">
        <span>{html.escape(date_str)}</span>
        <span class="dot">·</span>
        <span>{read_label}</span>
      </div>
      <div class="guide-body">
{body}
      </div>
      <div class="guide-related">
        <a href="{"/blog" if es else "/en/blog"}">← Blog</a>
        <a href="/guias">{"Guías de uso" if es else "How-to guides"}</a>
        <a href="{"/conciertos" if es else "/en/concerts"}">{"Conciertos" if es else "Concerts"}</a>
        <a href="{"/planes" if es else "/en/planes"}">{"Planes" if es else "Plans"}</a>
      </div>
    </article>
  </main>
{footer}
  <script src="/app.js"></script>
    <!-- Cloudflare Web Analytics -->
    <script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "7ebee5cc023f4aeba16c3c6974fa3628"}}'></script>
    <!-- End Cloudflare Web Analytics -->
</body>
</html>
"""


def index_page(lang):
    es = lang != "en"
    canonical = f"{ORIGIN}/blog" if es else f"{ORIGIN}/en/blog"
    es_url, en_url = f"{ORIGIN}/blog", f"{ORIGIN}/en/blog"
    alternates = [
        {"lang": "es", "url": es_url},
        {"lang": "en", "url": en_url},
        {"lang": "x-default", "url": es_url},
    ]
    title = "Blog de Gigly" if es else "Gigly Blog"
    description = (
        "Artículos sobre bandas, conciertos, promoción musical y herramientas para músicos independientes."
        if es
        else "Articles about bands, live concerts, music promotion, and tools for independent musicians."
    )
    cards = []
    ld_items = []
    for i, post in enumerate(POSTS, start=1):
        slug = post["slug_es"] if es else post["slug_en"]
        file_rel = post["file_es"] if es else post["file_en"]
        md = open(os.path.join(DOCS, file_rel), encoding="utf-8").read()
        post_title, post_desc, _ = guides.extract(md)
        href = f"/blog/{slug}" if es else f"/en/blog/{slug}"
        category = post["category_es"] if es else post["category_en"]
        cards.append(
            f"""        <a class="guide-card" href="{href}">
          <div class="blog-card-date">{html.escape(category)} · {html.escape(pretty_date(post["date"], lang))}</div>
          <h3>{html.escape(post_title)}</h3>
          <p>{html.escape(post_desc)}</p>
          <span>{"Leer artículo →" if es else "Read article →"}</span>
        </a>"""
        )
        ld_items.append(
            {
                "@type": "ListItem",
                "position": i,
                "url": f"{ORIGIN}{href}",
                "name": post_title,
            }
        )
    ld = {
        "@context": "https://schema.org",
        "@type": "Blog",
        "name": title,
        "description": description,
        "url": canonical,
        "inLanguage": "es" if es else "en",
        "publisher": {"@id": f"{ORIGIN}/#organization"},
        "blogPost": ld_items,
    }
    nav, footer = chrome(lang, "/blog", "/en/blog")
    return f"""{head(lang, title, description, canonical, alternates, [ld])}
{nav}
  <main class="guide-page">
    <header class="guides-hero">
      <div class="guide-kicker">Blog</div>
      <h1>{title}</h1>
      <p>{"Ideas prácticas para músicos, bandas y organizadores de conciertos." if es else "Practical ideas for musicians, bands, and concert organizers."}</p>
    </header>
    <section class="guides-section">
      <div class="guides-grid">
{chr(10).join(cards)}
      </div>
    </section>
    <div class="guide-related" style="max-width: 980px; margin: 0 auto;">
      <a href="/guias">{"Guías de uso" if es else "How-to guides"}</a>
      <a href="{"/conciertos" if es else "/en/concerts"}">{"Conciertos" if es else "Concerts"}</a>
    </div>
  </main>
{footer}
  <script src="/app.js"></script>
    <!-- Cloudflare Web Analytics -->
    <script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "7ebee5cc023f4aeba16c3c6974fa3628"}}'></script>
    <!-- End Cloudflare Web Analytics -->
</body>
</html>
"""


def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT, exist_ok=True)

    for post in POSTS:
        for lang in ("es", "en"):
            slug = post["slug_es"] if lang == "es" else post["slug_en"]
            base = OUT if lang == "es" else os.path.join(OUT, "..", "en", "blog")
            out_dir = os.path.join(base, slug)
            os.makedirs(out_dir, exist_ok=True)
            with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
                f.write(article_page(post, lang))
            print("post:", lang, slug)

    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(index_page("es"))
    os.makedirs(os.path.join(ROOT, "en", "blog"), exist_ok=True)
    with open(
        os.path.join(ROOT, "en", "blog", "index.html"), "w", encoding="utf-8"
    ) as f:
        f.write(index_page("en"))
    print("indexes: /blog and /en/blog")


if __name__ == "__main__":
    main()
