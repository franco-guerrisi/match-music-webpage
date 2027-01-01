#!/usr/bin/env python3
"""Generate public /glosario (ES) and /en/glossary (EN) from docs/glossary/terms.json."""

import html
import importlib.util
import json
import os
import re
import shutil
import sys

sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.normpath(os.path.join(ROOT, "..", "docs", "glossary", "terms.json"))
OUT_ES = os.path.join(ROOT, "glosario")
OUT_EN = os.path.join(ROOT, "en", "glossary")
ORIGIN = "https://gigly-app.com"
SITEMAP = os.path.join(ROOT, "sitemap.xml")

spec = importlib.util.spec_from_file_location(
    "build_guides", os.path.join(ROOT, "scripts", "build-guides.py")
)
guides = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guides)

BEACON = """    <!-- Cloudflare Web Analytics -->
    <script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "7ebee5cc023f4aeba16c3c6974fa3628"}'></script>
    <!-- End Cloudflare Web Analytics -->"""

EXTRA_CSS = """    <style>
      .glossary-hero { max-width: 860px; margin: 0 auto 36px; text-align: center; }
      .glossary-hero h1 { font-size: clamp(2.1rem, 5vw, 3rem); margin-bottom: 14px; color: #fff; }
      .glossary-hero p { color: var(--text-secondary); font-size: 1.05rem; line-height: 1.7; }
      .glossary-section { max-width: 1040px; margin: 0 auto 40px; }
      .glossary-section h2 { font-size: 1.45rem; margin-bottom: 16px; color: #fff; font-family: 'Outfit', sans-serif; }
      .glossary-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
      .glossary-card {
        display: block; text-decoration: none; background: rgba(30, 20, 15, 0.78);
        border: 1px solid rgba(234, 88, 12, 0.18); border-radius: 18px; padding: 20px;
        transition: var(--transition);
      }
      .glossary-card:hover { border-color: rgba(234, 88, 12, 0.5); transform: translateY(-2px); }
      .glossary-card h3 { font-size: 1.1rem; color: #fff; margin-bottom: 8px; }
      .glossary-card p { font-size: 0.92rem; color: var(--text-secondary); line-height: 1.55; margin: 0; }
      .glossary-card span { display: inline-block; margin-top: 12px; color: var(--primary-light); font-weight: 600; font-size: 0.88rem; }
      .glossary-term-body h2 { margin-top: 28px; }
      .glossary-box {
        background: rgba(234, 88, 12, 0.08); border: 1px solid rgba(234, 88, 12, 0.22);
        border-radius: 16px; padding: 16px 18px; margin: 14px 0 20px;
      }
      .glossary-box p { margin: 0; }
      .glossary-box strong { color: #fff; }
    </style>"""

BADGES_ES = """          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Disponible en Google Play">
            <img src="/assets/badges/google-play-es.png" alt="Disponible en Google Play" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Descargar en el App Store">
            <img src="/assets/badges/app-store.svg" alt="Descargar en el App Store" />
          </a>"""

BADGES_EN = """          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Get it on Google Play">
            <img src="/assets/badges/google-play-en.png" alt="Get it on Google Play" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Download on the App Store">
            <img src="/assets/badges/app-store.svg" alt="Download on the App Store" />
          </a>"""


def chrome(lang, es_href, en_href):
    es = lang != "en"
    badges = BADGES_ES if es else BADGES_EN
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
          <button type="button" class="nav-more-btn" aria-label="{"Más" if es else "More"}" aria-haspopup="true" aria-expanded="false">
            <span class="material-symbols-rounded">&#xE5D3;</span>
          </button>
          <div class="nav-more-menu" role="menu">
            <a href="{"/blog" if es else "/en/blog"}" role="menuitem">Blog</a>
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
{badges}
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
{badges}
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
</head>
<body>
"""


def slug_for(term, lang):
    return term["slug"] if lang == "es" else term.get("slug_en") or term["slug"]


def load_data():
    with open(DATA, encoding="utf-8") as f:
        return json.load(f)


def index_page(lang, data):
    es = lang != "en"
    canonical = f"{ORIGIN}/glosario" if es else f"{ORIGIN}/en/glossary"
    es_url, en_url = f"{ORIGIN}/glosario", f"{ORIGIN}/en/glossary"
    alternates = [
        {"lang": "es", "url": es_url},
        {"lang": "en", "url": en_url},
        {"lang": "x-default", "url": es_url},
    ]
    title = (
        "Glosario de música en vivo | Gigly" if es else "Live Music Glossary | Gigly"
    )
    description = (
        "Glosario de términos de la industria musical: sonidista, iluminación, backline, booking, rider, taquilla, merch y más."
        if es
        else "Glossary of live music industry terms: sound engineer, lighting, backline, booking, rider, door deal, merch, and more."
    )
    terms = data["terms"]
    categories = data["categories"]
    cat_map = {c["id"]: c[lang] for c in categories}
    term_url = lambda t: (
        f"{ORIGIN}{'/glosario/' if es else '/en/glossary/'}{slug_for(t, lang)}"
    )
    ld = {
        "@context": "https://schema.org",
        "@type": "DefinedTermSet",
        "name": title,
        "description": description,
        "url": canonical,
        "inLanguage": "es" if es else "en",
        "hasDefinedTerm": [
            {
                "@type": "DefinedTerm",
                "name": t["term"][lang],
                "description": t["definition"][lang],
                "url": term_url(t),
            }
            for t in terms
        ],
    }
    nav, footer = chrome(lang, "/glosario", "/en/glossary")
    sections = []
    for cat in categories:
        cat_terms = [t for t in terms if t["category"] == cat["id"]]
        if not cat_terms:
            continue
        cards = "\n".join(
            f'''        <a class="glossary-card" href="{"/glosario/" if es else "/en/glossary/"}{slug_for(t, lang)}">
          <h3>{html.escape(t["term"][lang])}</h3>
          <p>{html.escape(t["definition"][lang])}</p>
          <span>{"Leer término →" if es else "Read term →"}</span>
        </a>'''
            for t in cat_terms
        )
        sections.append(
            f"""    <section class="glossary-section">
      <h2>{html.escape(cat[lang])}</h2>
      <div class="glossary-grid">
{cards}
      </div>
    </section>"""
        )

    return (
        head(lang, title, description, canonical, alternates, [ld])
        + f"""{nav}
  <main class="guide-page">
    <header class="glossary-hero">
      <div class="guide-kicker">{"Glosario" if es else "Glossary"}</div>
      <h1>{"Glosario de música en vivo" if es else "Live Music Glossary"}</h1>
      <p>{"Términos clave de la industria musical explicados de forma clara: producción técnica, bandas, conciertos, entradas y merch." if es else "Key live music industry terms explained clearly: technical production, bands, concerts, tickets, and merch."}</p>
    </header>
{chr(10).join(sections)}
    <div class="guide-related" style="max-width: 1040px; margin: 0 auto;">
      <a href="/guias">{"Guías de uso" if es else "How-to guides"}</a>
      <a href="/blog">Blog</a>
      <a href="{"/conciertos" if es else "/en/concerts"}">{"Conciertos" if es else "Concerts"}</a>
    </div>
  </main>
{footer}
  <script src="/app.js"></script>
{BEACON}
</body>
</html>
"""
    )


def term_page(lang, data, term):
    es = lang != "en"
    slug = slug_for(term, lang)
    canonical = f"{ORIGIN}{'/glosario/' if es else '/en/glossary/'}{slug}"
    es_url = f"{ORIGIN}/glosario/{term['slug']}"
    en_url = f"{ORIGIN}/en/glossary/{term.get('slug_en') or term['slug']}"
    alternates = [
        {"lang": "es", "url": es_url},
        {"lang": "en", "url": en_url},
        {"lang": "x-default", "url": es_url},
    ]
    cat_map = {c["id"]: c[lang] for c in data["categories"]}
    category = cat_map.get(term["category"], "")
    name = term["term"][lang]
    definition = term["definition"][lang]
    example = term["example"][lang]
    gigly = term["gigly"][lang]
    title = f"{name} - Glosario | Gigly" if es else f"{name} - Glossary | Gigly"
    description = (
        definition if len(definition) <= 155 else definition[:152].rstrip() + "..."
    )
    by_slug = {t["slug"]: t for t in data["terms"]}
    related = [by_slug[r] for r in term.get("related", []) if r in by_slug]
    term_ld = {
        "@context": "https://schema.org",
        "@type": "DefinedTerm",
        "name": name,
        "description": definition,
        "url": canonical,
        "inLanguage": "es" if es else "en",
        "inDefinedTermSet": f"{ORIGIN}/{'glosario' if es else 'en/glossary'}",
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
                "name": "Glosario" if es else "Glossary",
                "item": f"{ORIGIN}/{'glosario' if es else 'en/glossary'}",
            },
            {"@type": "ListItem", "position": 3, "name": name, "item": canonical},
        ],
    }
    nav, footer = chrome(lang, f"/glosario/{slug}", f"/en/glossary/{slug}")
    related_html = "\n".join(
        f'        <a href="{"/glosario/" if es else "/en/glossary/"}{slug_for(r, lang)}">{html.escape(r["term"][lang])}</a>'
        for r in related
    )

    return (
        head(lang, title, description, canonical, alternates, [term_ld, breadcrumb_ld])
        + f"""{nav}
  <main class="guide-page">
    <article class="guide-shell">
      <nav class="guide-breadcrumb" aria-label="{"Migas de pan" if es else "Breadcrumb"}">
        <a href="{"/" if es else "/en"}">{"Inicio" if es else "Home"}</a>
        <span>/</span>
        <a href="{"/glosario" if es else "/en/glossary"}">{"Glosario" if es else "Glossary"}</a>
        <span>/</span>
        <span>{html.escape(category)}</span>
      </nav>
      <div class="guide-kicker">{html.escape(category)}</div>
      <h1 class="guide-title">{html.escape(name)}</h1>
      <p class="guide-desc">{html.escape(definition)}</p>
      <div class="guide-body glossary-term-body">
        <h2>{"Ejemplo de uso" if es else "Usage example"}</h2>
        <div class="glossary-box"><p>{html.escape(example)}</p></div>
        <h2>{"En Gigly" if es else "On Gigly"}</h2>
        <p>{html.escape(gigly)}</p>
        <h2>{"Términos relacionados" if es else "Related terms"}</h2>
        <div class="guide-related">
{related_html}
        </div>
      </div>
      <div class="guide-related">
        <a href="{"/glosario" if es else "/en/glossary"}">← {"Glosario" if es else "Glossary"}</a>
        <a href="/guias">{"Guías de uso" if es else "How-to guides"}</a>
        <a href="{"/conciertos" if es else "/en/concerts"}">{"Conciertos" if es else "Concerts"}</a>
      </div>
    </article>
  </main>
{footer}
  <script src="/app.js"></script>
{BEACON}
</body>
</html>
"""
    )


def update_sitemap(data):
    if not os.path.exists(SITEMAP):
        return 0
    s = open(SITEMAP, encoding="utf-8").read()
    # remove previous glossary blocks so slugs can be rebuilt cleanly
    blocks = re.findall(r"  <url>[\s\S]*?</url>\n?", s)
    for block in blocks:
        if "/glosario" in block or "/en/glossary" in block:
            s = s.replace(block, "")
    entries = []
    lastmod = "2027-01-01"
    categories = {c["id"]: c for c in data["categories"]}
    index_es = f"{ORIGIN}/glosario"
    index_en = f"{ORIGIN}/en/glossary"

    def add(loc, es, en, priority, freq):
        nonlocal s
        if f"<loc>{loc}</loc>" in s:
            return
        entries.append(
            f'''  <url>
    <loc>{loc}</loc>
    <xhtml:link rel="alternate" hreflang="es" href="{es}"/>
    <xhtml:link rel="alternate" hreflang="en" href="{en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="{es}"/>
    <lastmod>{lastmod}</lastmod>
    <changefreq>{freq}</changefreq>
    <priority>{priority}</priority>
  </url>'''
        )

    add(index_es, index_es, index_en, "0.6", "monthly")
    add(index_en, index_es, index_en, "0.6", "monthly")
    for t in data["terms"]:
        es = f"{ORIGIN}/glosario/{t['slug']}"
        en = f"{ORIGIN}/en/glossary/{t.get('slug_en') or t['slug']}"
        add(es, es, en, "0.5", "yearly")
        add(en, es, en, "0.5", "yearly")
    if entries:
        s = s.replace("</urlset>", "\n".join(entries) + "\n</urlset>")
        open(SITEMAP, "w", encoding="utf-8", newline="\n").write(s)
    return len(entries)


def main():
    data = load_data()
    for d in (OUT_ES, OUT_EN):
        if os.path.isdir(d):
            shutil.rmtree(d)
        os.makedirs(d, exist_ok=True)

    for lang in ("es", "en"):
        base = OUT_ES if lang == "es" else OUT_EN
        with open(os.path.join(base, "index.html"), "w", encoding="utf-8") as f:
            f.write(index_page(lang, data))
        print("index:", lang)
        for term in data["terms"]:
            d = os.path.join(base, slug_for(term, lang))
            os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
                f.write(term_page(lang, data, term))
    print("terms generated:", len(data["terms"]), "x2 languages")
    print("sitemap entries added:", update_sitemap(data))


def calculate_sitemap():  # noqa: D401
    pass


if __name__ == "__main__":
    main()
