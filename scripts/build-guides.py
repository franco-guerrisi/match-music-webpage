#!/usr/bin/env python3
"""Generate public /guias pages from docs/help-center markdown files."""

import html
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.normpath(os.path.join(ROOT, "..", "docs", "help-center"))
OUT = os.path.join(ROOT, "guias")
ORIGIN = "https://gigly-app.com"

CATEGORIES = [
    (
        "Primeros Pasos",
        "🚀",
        [
            (
                "primeros-pasos/perfil-de-musico.md",
                "Configura tu perfil, instrumentos y reproductor de Spotify.",
            ),
            (
                "primeros-pasos/explorar-musicos.md",
                "Filtros de búsqueda, conexiones, seguimiento y mensajes directos.",
            ),
        ],
    ),
    (
        "Gestión de Bandas",
        "🎸",
        [
            (
                "bandas/crear-y-gestionar-bandas.md",
                "Crea tu banda, invita conexiones y gestiona sus miembros.",
            ),
            (
                "bandas/band-inbox.md",
                "Buzón compartido de la banda para mensajes de salas y organizadores.",
            ),
            (
                "bandas/roles-y-transferencia.md",
                "Permisos de cada rol y transferencia segura de la propiedad.",
            ),
        ],
    ),
    (
        "Eventos y Conciertos",
        "🎪",
        [
            (
                "eventos/publicar-eventos.md",
                "Publica eventos, invita artistas y entiende la política de no edición.",
            ),
            (
                "eventos/mapa-y-geolocalizacion.md",
                "Descubre conciertos cercanos en el mapa interactivo.",
            ),
            (
                "eventos/venta-y-precios-de-entradas.md",
                "Precios y enlaces a boleterías oficiales.",
            ),
        ],
    ),
    (
        "Promoción y Visibilidad",
        "📣",
        [
            (
                "promociones/niveles-de-visibilidad.md",
                "Niveles Básico, Intermedio y Premium.",
            ),
            (
                "promociones/algoritmo-de-ranking.md",
                "Cómo se ordenan y recomiendan los eventos.",
            ),
        ],
    ),
    (
        "Mensajería",
        "💬",
        [
            (
                "mensajes/chats-y-notas-de-voz.md",
                "Chats directos, grupos, notas de voz y reacciones.",
            ),
        ],
    ),
    (
        "Gigly PRO",
        "⭐",
        [
            (
                "gigly-pro/beneficios-y-analiticas.md",
                "Analíticas avanzadas, demografía y reportes.",
            ),
            (
                "gigly-pro/restaurar-compras.md",
                "Recupera tu suscripción en otro dispositivo.",
            ),
        ],
    ),
    (
        "Ayuda y FAQ",
        "❓",
        [
            (
                "faq/preguntas-frecuentes.md",
                "Respuestas rápidas a las consultas más habituales.",
            ),
        ],
    ),
]


def slug_for(md_path):
    return os.path.splitext(os.path.basename(md_path))[0]


def inline(text):
    text = html.escape(text, quote=False)
    code_tokens = []

    def save_code(m):
        code_tokens.append(m.group(1))
        return f"\x00{len(code_tokens) - 1}\x00"

    text = re.sub(r"`([^`]+)`", save_code, text)

    def link(m):
        label, href = m.group(1), m.group(2)
        if href.startswith("file://"):
            return label
        if href.endswith(".md"):
            target = slug_for(href)
            href = f"/guias/{target}"
        if href.startswith("http"):
            return f'<a href="{html.escape(href)}" target="_blank" rel="noopener noreferrer">{label}</a>'
        return f'<a href="{html.escape(href)}">{label}</a>'

    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", link, text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)", r"<em>\1</em>", text)
    text = re.sub(
        r"\x00(\d+)\x00", lambda m: f"<code>{code_tokens[int(m.group(1))]}</code>", text
    )
    return text


LIST_RE = re.compile(r"^(\s*)([*\-]|\d+\.)\s+(.*)$")


def parse_list(lines, i):
    items = []
    stack = [(-1, items)]

    while i < len(lines):
        m = LIST_RE.match(lines[i])
        if not m:
            break
        indent = len(m.group(1))
        ordered = m.group(2)[0].isdigit()
        text = m.group(3)
        while len(stack) > 1 and indent <= stack[-1][0]:
            stack.pop()
        node = {"text": text, "ordered": ordered, "children": []}
        stack[-1][1].append(node)
        stack.append((indent, node["children"]))
        i += 1

    def render(nodes):
        tag = "ol" if nodes[0]["ordered"] else "ul"
        out = f"<{tag}>"
        for node in nodes:
            out += "<li>" + inline(node["text"])
            if node["children"]:
                out += render(node["children"])
            out += "</li>"
        return out + f"</{tag}>"

    return render(items), i


def md_to_html(md):
    lines = md.replace("\r\n", "\n").split("\n")
    out = []
    i = 0
    paragraph = []

    def flush_paragraph():
        if paragraph:
            out.append("<p>" + inline(" ".join(paragraph)) + "</p>")
            paragraph.clear()

    while i < len(lines):
        line = lines[i].rstrip()
        stripped = line.strip()

        if not stripped:
            flush_paragraph()
            i += 1
            continue

        if re.match(r"^---+$", stripped):
            flush_paragraph()
            out.append("<hr />")
            i += 1
            continue

        heading = re.match(r"^(#{1,4})\s+(.*)$", stripped)
        if heading:
            flush_paragraph()
            level = len(heading.group(1))
            out.append(f"<h{level}>{inline(heading.group(2))}</h{level}>")
            i += 1
            continue

        if (
            stripped.startswith("|")
            and i + 1 < len(lines)
            and re.match(r"^\s*\|[\s:|-]+\|\s*$", lines[i + 1])
        ):
            flush_paragraph()
            header = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2
            rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                rows.append([c.strip() for c in lines[i].strip().strip("|").split("|")])
                i += 1
            table = '<div class="guide-table-wrap"><table><thead><tr>'
            table += "".join(f"<th>{inline(c)}</th>" for c in header)
            table += "</tr></thead><tbody>"
            for row in rows:
                table += (
                    "<tr>" + "".join(f"<td>{inline(c)}</td>" for c in row) + "</tr>"
                )
            table += "</tbody></table></div>"
            out.append(table)
            continue

        if LIST_RE.match(line):
            flush_paragraph()
            block, i = parse_list(lines, i)
            out.append(block)
            continue

        paragraph.append(stripped)
        i += 1

    flush_paragraph()
    return "\n".join(out)


def plain(text):
    text = re.sub(r"`([^`]+)`", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = text.replace("**", "").replace("*", "")
    return text.strip()


def extract(md):
    lines = md.replace("\r\n", "\n").split("\n")
    title = None
    body_start = 0
    for idx, line in enumerate(lines):
        m = re.match(r"^#\s+(.*)$", line.strip())
        if m:
            title = m.group(1).strip()
            body_start = idx + 1
            break
    description = ""
    for line in lines[body_start:]:
        s = line.strip()
        if not s or s.startswith("#") or s == "---" or s.startswith("|"):
            continue
        description = plain(s)
        break
    body = "\n".join(lines[body_start:])
    return title, description, md_to_html(body)


HEAD_COMMON = """    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#ea580c" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/assets/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
<link rel="preload" href="/assets/fonts/outfit-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/assets/fonts/material-symbols-rounded.woff2" as="font" type="font/woff2" crossorigin />
<link rel="stylesheet" href="/styles.css" />"""

PAGE_CSS = """    <style>
      .guide-page {
        background:
          radial-gradient(circle at 22% 0%, rgba(234, 88, 12, 0.14), transparent 42%),
          var(--bg-color);
        min-height: 100vh;
        padding: calc(84px + 24px) 20px 72px;
      }
      .guide-shell {
        max-width: 780px;
        margin: 0 auto;
        background: linear-gradient(180deg, rgba(30, 20, 15, 0.78), rgba(18, 12, 10, 0.86));
        border: 1px solid rgba(234, 88, 12, 0.18);
        border-radius: 24px;
        padding: clamp(24px, 5vw, 48px);
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35);
      }
      .guide-breadcrumb {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        font-size: 0.86rem;
        color: var(--text-secondary);
        margin-bottom: 18px;
      }
      .guide-breadcrumb a { color: var(--primary-light); text-decoration: none; }
      .guide-breadcrumb a:hover { text-decoration: underline; }
      .guide-kicker {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 0.78rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--primary-light);
        background: rgba(234, 88, 12, 0.12);
        border: 1px solid rgba(234, 88, 12, 0.28);
        border-radius: 999px;
        padding: 6px 14px;
        margin-bottom: 16px;
      }
      .guide-title {
        font-size: clamp(2rem, 5vw, 2.75rem);
        line-height: 1.12;
        margin-bottom: 12px;
        color: #fff;
      }
      .guide-desc {
        color: var(--text-secondary);
        font-size: 1.05rem;
        margin-bottom: 28px;
      }
      .guide-body { color: #e7e5e4; font-size: 1rem; }
      .guide-body h2 {
        font-size: 1.45rem;
        margin: 34px 0 12px;
        padding-top: 18px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        color: #fff;
      }
      .guide-body h3 { font-size: 1.2rem; margin: 28px 0 10px; color: var(--primary-light); }
      .guide-body h4 { font-size: 1.05rem; margin: 20px 0 8px; color: #fff; }
      .guide-body p { margin: 12px 0; line-height: 1.75; }
      .guide-body ul, .guide-body ol { margin: 12px 0 18px 22px; }
      .guide-body li { margin: 6px 0; line-height: 1.7; }
      .guide-body a { color: var(--primary-light); text-decoration: underline; }
      .guide-body code {
        background: rgba(255, 255, 255, 0.08);
        border-radius: 6px;
        padding: 1px 6px;
        font-size: 0.9em;
        color: #fed7aa;
      }
      .guide-body hr { border: 0; border-top: 1px solid rgba(255, 255, 255, 0.08); margin: 26px 0; }
      .guide-body strong { color: #fff; }
      .guide-table-wrap { overflow-x: auto; margin: 18px 0 24px; }
      .guide-body table { width: 100%; border-collapse: collapse; min-width: 560px; font-size: 0.94rem; }
      .guide-body th, .guide-body td { text-align: left; padding: 10px 12px; border: 1px solid rgba(255, 255, 255, 0.1); vertical-align: top; }
      .guide-body th { background: rgba(234, 88, 12, 0.14); color: #fff; }
      .guide-related {
        margin-top: 36px;
        padding-top: 22px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .guide-related a {
        color: #fff;
        text-decoration: none;
        background: rgba(234, 88, 12, 0.16);
        border: 1px solid rgba(234, 88, 12, 0.34);
        border-radius: 999px;
        padding: 9px 16px;
        font-size: 0.9rem;
        font-weight: 600;
      }
      .guide-related a:hover { background: rgba(234, 88, 12, 0.28); }
      .guides-hero { max-width: 860px; margin: 0 auto 36px; text-align: center; }
      .guides-hero h1 { font-size: clamp(2.2rem, 6vw, 3.2rem); margin-bottom: 14px; }
      .guides-hero p { color: var(--text-secondary); font-size: 1.05rem; }
      .guides-section { max-width: 980px; margin: 0 auto 40px; }
      .guides-section h2 { font-size: 1.5rem; margin-bottom: 16px; color: #fff; }
      .guides-grid { display: grid; gap: 14px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
      .guide-card {
        display: block;
        text-decoration: none;
        background: rgba(30, 20, 15, 0.78);
        border: 1px solid rgba(234, 88, 12, 0.18);
        border-radius: 18px;
        padding: 20px;
        transition: var(--transition);
      }
      .guide-card:hover { border-color: rgba(234, 88, 12, 0.5); transform: translateY(-2px); }
      .guide-card h3 { font-size: 1.08rem; color: #fff; margin-bottom: 8px; }
      .guide-card p { font-size: 0.92rem; color: var(--text-secondary); line-height: 1.55; }
      .guide-card span { display: inline-block; margin-top: 12px; color: var(--primary-light); font-weight: 600; font-size: 0.88rem; }
      @media (max-width: 720px) {
        .guide-page { padding-top: calc(72px + 20px); }
        .nav-links { display: none; }
      }
    </style>"""

NAV = """  <nav class="navbar glass">
    <div class="nav-content">
      <a href="/" class="logo">
        <img class="logo-img" src="/assets/gigly-logo-badge-sm.png" alt="" width="34" height="34" />
        Gigly
      </a>
      <div class="nav-links">
        <a href="/#showcase">App Showcase</a>
        <a href="/#features">Características</a>
        <a href="/#mission">Misión</a>
        <a href="/planes">Planes &amp; Precios</a>
        <a href="/conciertos">Conciertos</a>
        <div class="nav-more">
          <button type="button" class="nav-more-btn active" aria-label="Más" aria-haspopup="true" aria-expanded="false">
            <span class="material-symbols-rounded">&#xE5D3;</span>
          </button>
          <div class="nav-more-menu" role="menu">
            <a href="/blog" role="menuitem">Blog</a>
            <a href="/guias" role="menuitem" class="active" aria-current="page">Guías</a>
            <a href="/ayuda" role="menuitem">Ayuda</a>
          </div>
        </div>
      </div>
      <div class="nav-actions">
        <div class="lang-switcher">
          <a class="lang-btn active" href="/guias">ES</a>
          <span class="lang-divider">|</span>
          <a class="lang-btn" href="/en">EN</a>
        </div>
        <div class="nav-store-badges">
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Disponible en Google Play">
            <img src="/assets/badges/google-play-es.png" alt="Disponible en Google Play" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Descargar en el App Store">
            <img src="/assets/badges/app-store.svg" alt="Descargar en el App Store" />
          </a>
        </div>
      </div>
      <button class="menu-btn material-symbols-rounded" aria-label="Abrir menú">&#xE5D2;</button>
    </div>
  </nav>"""

FOOTER = """  <footer class="footer">
    <div class="footer-content">
      <div class="footer-brand">
        <div class="logo">
          <img class="logo-img" src="/assets/gigly-logo-badge-sm.png" alt="" width="34" height="34" />
          Gigly
        </div>
        <p>Construido para el ritmo de la industria musical independiente.</p>
        <div class="store-badges footer-store-badges">
          <a href="https://play.google.com/store/apps/details?id=com.gigly.app" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Disponible en Google Play">
            <img src="/assets/badges/google-play-es.png" alt="Disponible en Google Play" />
          </a>
          <a href="https://apps.apple.com/app/id6832022939" target="_blank" rel="noopener noreferrer" class="store-badge" aria-label="Descargar en el App Store">
            <img src="/assets/badges/app-store.svg" alt="Descargar en el App Store" />
          </a>
        </div>
      </div>
      <div class="footer-links">
        <div class="link-group">
          <h4>Navegación</h4>
          <a href="/">Inicio</a>
          <a href="/#showcase">App Showcase</a>
          <a href="/#features">Características</a>
          <a href="/planes">Planes &amp; Precios</a>
          <a href="/conciertos">Conciertos</a>
          <a href="/blog">Blog</a>
          <a href="/guias">Guías</a>
          <a href="/glosario">Glosario</a>
          <a href="/ayuda">Centro de Ayuda</a>
        </div>
        <div class="link-group">
          <h4>Legal</h4>
          <a href="/terminos-de-servicio">Términos de Servicio</a>
          <a href="/politica-de-privacidad">Política de Privacidad</a>
          <a href="/politica-de-cookies">Política de Cookies</a>
          <a href="/eliminacion-de-cuenta">Eliminación de cuenta</a>
        </div>
        <div class="link-group">
          <h4>Contacto &amp; Soporte</h4>
          <a href="mailto:support@gigly-app.com" style="color: var(--primary-light)">support@gigly-app.com</a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>&copy; 2026 Gigly Inc. (Gigly). Todos los derechos reservados.</p>
    </div>
  </footer>"""


def guide_page(
    title, description, canonical, category, body_html, breadcrumb_ld, article_ld
):
    return f"""<!doctype html>
<html lang="es">
<head>
{HEAD_COMMON}
    <title>{html.escape(title)} - Gigly</title>
    <meta name="description" content="{html.escape(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="{canonical}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="{canonical}" />
    <meta property="og:site_name" content="Gigly" />
    <meta property="og:locale" content="es_ES" />
    <meta property="og:title" content="{html.escape(title)} - Gigly" />
    <meta property="og:description" content="{html.escape(description)}" />
    <meta property="og:image" content="{ORIGIN}/assets/og/og-default.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{html.escape(title)} - Gigly" />
    <meta name="twitter:description" content="{html.escape(description)}" />
    <meta name="twitter:image" content="{ORIGIN}/assets/og/og-default.png" />
    <script type="application/ld+json">
{article_ld}
    </script>
    <script type="application/ld+json">
{breadcrumb_ld}
    </script>
{PAGE_CSS}
</head>
<body>
{NAV}
  <main class="guide-page">
    <article class="guide-shell">
      <nav class="guide-breadcrumb" aria-label="Migas de pan">
        <a href="/">Inicio</a>
        <span>/</span>
        <a href="/ayuda">Centro de Ayuda</a>
        <span>/</span>
        <a href="/guias">Guías</a>
        <span>/</span>
        <span>{html.escape(category)}</span>
      </nav>
      <div class="guide-kicker">{html.escape(category)}</div>
      <h1 class="guide-title">{html.escape(title)}</h1>
      <p class="guide-desc">{html.escape(description)}</p>
      <div class="guide-body">
{body_html}
      </div>
      <div class="guide-related">
        <a href="/ayuda">← Centro de Ayuda</a>
        <a href="/guias">Ver todas las guías</a>
        <a href="/planes">Planes &amp; Precios</a>
      </div>
    </article>
  </main>
{FOOTER}
  <script src="/app.js"></script>
    <!-- Cloudflare Web Analytics -->
    <script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{{"token": "7ebee5cc023f4aeba16c3c6974fa3628"}}'></script>
    <!-- End Cloudflare Web Analytics -->
</body>
</html>
"""


def index_page():
    sections = []
    for name, emoji, docs in CATEGORIES:
        cards = []
        for md_path, blurb in docs:
            full = os.path.join(DOCS, md_path)
            md = open(full, encoding="utf-8").read()
            title, _, _ = extract(md)
            slug = slug_for(md_path)
            cards.append(
                f'        <a class="guide-card" href="/guias/{slug}">\n'
                f"          <h3>{html.escape(title)}</h3>\n"
                f"          <p>{html.escape(blurb)}</p>\n"
                f"          <span>Leer guía →</span>\n"
                f"        </a>"
            )
        sections.append(
            f'    <section class="guides-section">\n'
            f"      <h2>{emoji} {html.escape(name)}</h2>\n"
            f'      <div class="guides-grid">\n'
            + "\n".join(cards)
            + "\n      </div>\n    </section>"
        )

    canonical = f"{ORIGIN}/guias"
    description = (
        "Guías oficiales de Gigly: perfil de músico, gestión de bandas, eventos, "
        "promociones, mensajería y Gigly PRO."
    )
    ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Guías de Gigly",
        "description": description,
        "url": canonical,
        "inLanguage": "es",
        "isPartOf": {"@id": f"{ORIGIN}/#website"},
    }
    import json

    return f"""<!doctype html>
<html lang="es">
<head>
{HEAD_COMMON}
    <title>Guías de Gigly - Tutoriales y Ayuda Oficial</title>
    <meta name="description" content="{description}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="{canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="{canonical}" />
    <meta property="og:site_name" content="Gigly" />
    <meta property="og:locale" content="es_ES" />
    <meta property="og:title" content="Guías de Gigly - Tutoriales y Ayuda Oficial" />
    <meta property="og:description" content="{description}" />
    <meta property="og:image" content="{ORIGIN}/assets/og/og-default.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Guías de Gigly - Tutoriales y Ayuda Oficial" />
    <meta name="twitter:description" content="{description}" />
    <meta name="twitter:image" content="{ORIGIN}/assets/og/og-default.png" />
    <script type="application/ld+json">
{json.dumps(ld, indent=2, ensure_ascii=False)}
    </script>
{PAGE_CSS}
</head>
<body>
{NAV}
  <main class="guide-page">
    <header class="guides-hero">
      <div class="guide-kicker">Centro de Ayuda</div>
      <h1>Guías de Gigly</h1>
      <p>Aprende paso a paso a usar Gigly: configura tu perfil, gestiona tu banda, publica eventos, entiende las promociones y saca partido a Gigly PRO.</p>
    </header>
{chr(10).join(sections)}
  </main>
{FOOTER}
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
    import json

    count = 0
    for name, emoji, docs in CATEGORIES:
        for md_path, _ in docs:
            full = os.path.join(DOCS, md_path)
            md = open(full, encoding="utf-8").read()
            title, description, body_html = extract(md)
            slug = slug_for(md_path)
            canonical = f"{ORIGIN}/guias/{slug}"
            article_ld = json.dumps(
                {
                    "@context": "https://schema.org",
                    "@type": "TechArticle",
                    "headline": title,
                    "description": description,
                    "inLanguage": "es",
                    "mainEntityOfPage": canonical,
                    "author": {
                        "@type": "Organization",
                        "name": "Gigly",
                        "url": f"{ORIGIN}/",
                    },
                    "publisher": {"@id": f"{ORIGIN}/#organization"},
                },
                indent=2,
                ensure_ascii=False,
            )
            breadcrumb_ld = json.dumps(
                {
                    "@context": "https://schema.org",
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                        {
                            "@type": "ListItem",
                            "position": 1,
                            "name": "Inicio",
                            "item": f"{ORIGIN}/",
                        },
                        {
                            "@type": "ListItem",
                            "position": 2,
                            "name": "Centro de Ayuda",
                            "item": f"{ORIGIN}/ayuda",
                        },
                        {
                            "@type": "ListItem",
                            "position": 3,
                            "name": "Guías",
                            "item": f"{ORIGIN}/guias",
                        },
                        {
                            "@type": "ListItem",
                            "position": 4,
                            "name": title,
                            "item": canonical,
                        },
                    ],
                },
                indent=2,
                ensure_ascii=False,
            )
            out_dir = os.path.join(OUT, slug)
            os.makedirs(out_dir, exist_ok=True)
            with open(os.path.join(out_dir, "index.html"), "w", encoding="utf-8") as f:
                f.write(
                    guide_page(
                        title,
                        description,
                        canonical,
                        name,
                        body_html,
                        breadcrumb_ld,
                        article_ld,
                    )
                )
            count += 1
            print("guide:", slug, "-", title)

    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(index_page())
    print("index: /guias")
    print(f"Generated {count} guides")


if __name__ == "__main__":
    main()
