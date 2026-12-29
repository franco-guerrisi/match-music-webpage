# Gigly (Gigly Webpage)

This repository contains the official landing page and companion web platform for the **Gigly** mobile application (`https://gigly-app.com`).
Gigly is the ultimate platform for live music discovery, band management, and professional musician networking.

## ✨ Features
- **🌐 Full Multilingual Support:** Seamless real-time English and Spanish (ES / EN) internationalization (`i18n.js`).
- **📱 Interactive 15-Screen App Showcase:** Live mobile preview of all domain flows (Bands, Events, Messaging, Analytics, Dark Mode).
- **💳 Pricing & Subscription Tiers:** Comparison between Freemium and Gigly PRO with annual discount calculator.
- **🛡️ Legal & Privacy Compliance:** Canonical Terms of Service (`/terminos-de-servicio`), Privacy Policy (`/politica-de-privacidad`), Apple Standard EULA, and GDPR controls.
- **⚡ Dark Glassmorphism Design:** Cohesive styling across all pages with Outfit & Inter typography and orange neon accents (`#ea580c`).

## 📁 Project Structure
- `index.html` - Main landing page and interactive showcase
- `planes/index.html` - Pricing plans, high-contrast FAQ accordion, and feature comparison matrix
- `terminos-de-servicio/index.html` - Official Terms of Service and EULA agreement
- `politica-de-privacidad/index.html` - Privacy Policy, PostGIS geolocation disclosures, and GDPR rights
- `politica-de-cookies/index.html` - Dedicated Cookie Policy, technical storage disclosures, and zero ad tracking
- `verify-email.html` - Account verification screen
- `i18n.js` - Internationalization controller and translation dictionaries
- `app.js` - Showcase controller, pricing toggle, and interactive accordions
- `styles.css` - Unified design system tokens and glassmorphism styling
- `wrangler.jsonc` - Cloudflare Workers deployment configuration (Static Assets)
- `_redirects` - Cloudflare canonical 301 redirects, clean URLs, and reverse proxy for event sharing
- `_headers` - Cloudflare HTTP headers for deep linking (.well-known), security headers, and noindex rules
- `robots.txt` - Crawler policy: AI search/answer bots allowed, AI training-only bots blocked
- `sitemap.xml` - Canonical ES/EN sitemap with `hreflang` alternates
- `llms.txt` / `llms-full.txt` - Curated index and full reference for language models (GEO)
- `en/` - Static English pages generated from `i18n.js` and the bilingual legal pages
- `guias/` - Public help guides generated from `docs/help-center` markdown
- `blog/` - Public ES blog generated from `docs/blog` markdown; English blog lives in `en/blog/`
- `src/index.js` - Cloudflare Worker: reverse-proxy for public share pages and server-rendered city concert pages (`/conciertos/:city`, `/en/concerts/:city`)
- `scripts/build-en.mjs` - Regenerates `en/` and injects `hreflang` into ES pages (`node scripts/build-en.mjs`)
- `scripts/build-guides.py` - Regenerates `guias/` from `docs/help-center` (`python scripts/build-guides.py`)
- `scripts/build-blog.py` - Regenerates `blog/` and `en/blog/` from `docs/blog` (`python scripts/build-blog.py`)
- `scripts/indexnow-ping.mjs` - Submits sitemap URLs to IndexNow after a deploy (`node scripts/indexnow-ping.mjs`)

## 📄 License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
