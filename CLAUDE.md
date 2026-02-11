# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**CalcuFrance** (calcufrance.fr) — A static French financial calculator website with three tools:
- **Salaire Brut/Net** — Gross-to-net salary converter (supports cadre, non-cadre, fonction publique, alternant statuses)
- **Simulateur Crédit Immobilier** — Mortgage simulator with amortization table and charts
- **Calculateur Frais de Notaire** — Notary fees estimator by département (ancien/neuf/terrain)

All calculations use **2026 French tax rates and regulations** (URSSAF, AGIRC-ARRCO, DMTO, etc.).

## Architecture

This is a **pure static site** — no build step, no framework, no bundler. HTML/CSS/JS served directly.

**Hosting:** Cloudflare Pages (see `_headers` for caching and Early Hints config).

### File Structure

- Each calculator lives in its own directory (`salaire-brut-net/`, `simulation-credit-immobilier/`, `frais-de-notaire/`) with an `index.html`
- Static pages: `a-propos/`, `contact/`, `mentions-legales/`, `confidentialite/`
- `assets/css/` — Three CSS files: `global.css` (base + layout + DSFR-inspired design tokens), `components.css` (calculator UI components), `calculator.css` (calculator-specific styles)
- `assets/js/` — Each calculator has its own JS file; `global.js` provides shared utilities

### JavaScript Architecture

- `global.js` — Exposes `window.CalcuFrance` with shared utilities: `formatCurrency()`, `formatNumber()`, `formatPercent()`, `debounce()`, `animateResult()`, `loadChartJS()`. Also handles mobile nav, sticky header, FAQ accordion, slider-input sync, and lazy Chart.js loading via IntersectionObserver.
- `salaire-brut-net.js` — Salary calculator with detailed cotisation breakdown per status. CSG/CRDS calculated on 98.25% of gross (`ASSIETTE_CSG`). Alternant exemption threshold at `SEUIL_EXONERATION_ALTERNANT`.
- `credit-immobilier.js` — Mortgage calculator with full amortization schedule, monthly/yearly view toggle, two Chart.js charts (doughnut + line).
- `frais-notaire.js` — Notary fees with per-département DMTO rates (majoré/standard/réduit). Uses tiered notary fee schedule (`BAREME_EMOLUMENTS`).
- `seo.js` — Dynamically injects JSON-LD structured data (BreadcrumbList, FAQPage, WebApplication, WebSite).
- `ads.js` — Deferred AdSense loading (on interaction or after 8s timeout).

All calculator JS files use the IIFE pattern, vanilla JS (no ES6 modules), and debounced input handlers.

### CSS Design System

Design inspired by the French government's DSFR (Système de Design de l'État). Key tokens in `:root`:
- Primary: `#000091` (DSFR blue), Accent: `#C9191E` (DSFR red)
- Fonts: Inter (body), Plus Jakarta Sans (headings) — loaded with `display: optional` and font-face fallback metrics to prevent CLS
- Critical CSS is inlined in each page's `<head>`; external CSS loaded non-blocking via `media="print"` + `onload`

### Performance Patterns

- Critical CSS inlined in `<head>`, external CSS loaded async
- Chart.js lazy-loaded only when canvas enters viewport
- AdSense deferred until user interaction or 8s timeout
- Google Fonts loaded non-blocking with fallback font metrics
- `content-visibility: auto` on footer

## Development

No build tools required. To develop locally, serve the root directory with any static file server:

```
npx serve .
# or
python3 -m http.server 8000
```

## Key Data to Keep Updated

When French regulations change (typically January each year):
- `salaire-brut-net.js`: `PMSS`, cotisation rates in `TAUX`, `SEUIL_EXONERATION_ALTERNANT`
- `frais-notaire.js`: `DEPT_STANDARD`, `DEPT_REDUIT` arrays, `TAUX_DEPT_*` values, `BAREME_EMOLUMENTS`
- Update year references in HTML meta descriptions and content text
