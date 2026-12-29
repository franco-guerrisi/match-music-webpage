# Gigly (Gigly Webpage)

This repository contains the official landing page and companion web platform for the **Gigly** mobile application (`https://gigly-app.com`).
Gigly is the ultimate platform for live music discovery, band management, and professional musician networking.

**Stores:** [Google Play](https://play.google.com/store/apps/details?id=com.gigly.app) (`com.gigly.app`) · [App Store](https://apps.apple.com/app/id6832022939) (`Gigly - Musicians & Bands`, id `6832022939`).

## ✨ Features
- **🌐 Full Multilingual Support with Static URLs:** `i18n.js` ES/EN dictionaries plus statically generated English pages under `/en`, `/en/planes` and `/en/{terminos-de-servicio,politica-de-privacidad,politica-de-cookies,eliminacion-de-cuenta}`. Bidirectional `hreflang` and a language switcher that navigates between canonical URLs.
- **🔎 SEO / GEO:** `robots.txt` (AI search/answer bots allowed, training-only bots blocked, `Content-Signal`), `sitemap.xml` (54 URLs with `xhtml:link` alternates), `llms.txt` / `llms-full.txt`, JSON-LD (`Organization`, `WebSite`, `MobileApplication` Android + iOS, `FAQPage`, `TechArticle`, `BlogPosting`, `BreadcrumbList`, `CollectionPage`/`ItemList`/`Event`), Open Graph, Twitter Card, `og:image` 1200×630, `favicon.svg`, `site.webmanifest`, `apple-touch-icon.png` and IndexNow.
- **📚 Public Help Guides (`/guias`):** index + 14 guides generated from `../docs/help-center` markdown (`TechArticle` + `BreadcrumbList`).
- **📝 Bilingual Blog (`/blog`, `/en/blog`):** posts generated from `../docs/blog` markdown (`BlogPosting` + `BreadcrumbList`), starting with "Cómo encontrar músicos para tu banda" / "How to Find Musicians for Your Band".
- **🎪 City Concert Pages (`/conciertos`, `/en/concerts`):** index + 10 cities (`madrid`, `barcelona`, `valencia`, `sevilla`, `bilbao`, `ciudad-de-mexico`, `buenos-aires`, `bogota`, `lima`, `santiago`) rendered server-side by the Cloudflare Worker from the public events API, with 15-minute caching and affiliate disclosure.
- **📱 Interactive 15-Screen App Showcase:** Live mobile preview of all domain flows (Bands, Events, Messaging, Analytics, Dark Mode).
- **💳 Pricing & Subscription Tiers:** Comparison between Freemium and Gigly PRO with annual discount calculator and real App Store / Google Play links.
- **🛡️ Legal & Privacy Compliance:** Canonical Terms of Service (`/terminos-de-servicio`), Privacy Policy (`/politica-de-privacidad`), Cookie Policy (`/politica-de-cookies`), Account/Data Deletion (`/eliminacion-de-cuenta`), Apple Standard EULA and GDPR controls. Tickets link to official ticketing providers (affiliate links disclosed); subscriptions/promotions use Google Play Billing / Apple StoreKit. No third-party tracking scripts (Skimlinks removed).
- **⚡ Dark Glassmorphism Design:** Cohesive styling across all pages with Outfit & Inter typography and orange neon accents (`#ea580c`).

## 📁 Project Structure
- `index.html` - Main landing page, interactive showcase and real store links
- `planes/index.html` - Pricing plans, high-contrast FAQ accordion and feature comparison matrix
- `terminos-de-servicio/index.html` - Official Terms of Service and EULA agreement (section 5: official ticketing providers)
- `politica-de-privacidad/index.html` - Privacy Policy, PostGIS geolocation disclosures, GDPR rights and Google Play/App Store IAP processing
- `politica-de-cookies/index.html` - Dedicated Cookie Policy, technical storage disclosures and zero third-party tracking
- `eliminacion-de-cuenta/index.html` - Account and data deletion instructions
- `ayuda/index.html` - Help center with FAQPage JSON-LD and links to `/guias`
- `verify-email.html`, `reset-password.html`, `band.html`, `profile.html` - Functional/share shells (`noindex`)
- `i18n.js` - Internationalization controller, ES/EN dictionaries and URL-based language routing
- `app.js` - Showcase controller, pricing toggle and interactive accordions
- `styles.css` - Unified design system tokens and glassmorphism styling
- `en/` - Static English pages (home, planes, legal, blog)
- `guias/` - Public help guides generated from `../docs/help-center`
- `blog/` - Public ES blog generated from `../docs/blog` (EN blog in `en/blog/`)
- `src/index.js` - Cloudflare Worker: reverse-proxy for share pages (`/band/:id`, `/profile/:id`, `/event/:id`) and SSR city pages (`/conciertos/:city`, `/en/concerts/:city`) using `CITY_ROUTES`
- `wrangler.jsonc` - Cloudflare Workers config (`run_worker_first` for share and city routes, `drop-trailing-slash`)
- `_redirects` - Cloudflare canonical 301 redirects, clean URLs and ES/EN aliases
- `_headers` - Security headers (CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy), deep linking (.well-known) and `noindex` rules
- `.assetsignore` - Excludes `src/`, `scripts/`, `wrangler.jsonc`, `README.md`, `LICENSE`, `.git*` and `node_modules/` from public assets
- `robots.txt` - Crawler policy and `Content-Signal`
- `sitemap.xml` - Canonical ES/EN sitemap (54 URLs) with `hreflang` alternates
- `llms.txt` / `llms-full.txt` - Curated index and full reference for language models (GEO)
- `assets/og/og-default.png` - 1200×630 Open Graph image
- `favicon.svg`, `site.webmanifest`, `assets/apple-touch-icon.png` - Icons and manifest
- `5fa82ccd-77c8-43cb-8d55-13433bb24fe1.txt` - IndexNow key file
- `scripts/build-en.mjs` - Regenerates `en/` and injects `hreflang`/locale meta into ES pages
- `scripts/build-guides.py` - Regenerates `guias/` from `../docs/help-center`
- `scripts/build-blog.py` - Regenerates `blog/` and `en/blog/` from `../docs/blog`
- `scripts/indexnow-ping.mjs` - Submits all sitemap URLs to IndexNow after a deploy

## 🚀 Build & Deploy
```bash
node scripts/build-en.mjs        # after editing ES copy, legal pages or i18n.js
python scripts/build-guides.py   # after editing docs/help-center
python scripts/build-blog.py     # after editing docs/blog
npx wrangler deploy
node scripts/indexnow-ping.mjs   # after deploy
```

## 📄 License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
