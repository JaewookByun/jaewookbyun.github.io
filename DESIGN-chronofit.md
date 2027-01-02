# ChronoFit 2.0 Web Design System (`DESIGN-chronofit.md`)

Single source of truth for the ChronoFit (크로노핏) 2.0 official web storefront across all 19 language pages (`jaewookbyun.github.io/chronofit*.html`). Complements `DESIGN.md` (MathCoco) under the shared **ChronoLab** studio typography and cross-app navigation architecture, while giving ChronoFit its own unmistakable flagship athletic identity.

---

## 1. Visual North Star: Obsidian Precision Atelier

ChronoFit is an engineering-grade circadian fitness and interval training instrument (Wear OS, BLE HR sensors, 5 adaptive Android form factors, deterministic barcode nutrition, Local-First privacy). Its web presence draws material cues from **machined titanium watch bezels, matte carbon telemetry instruments, and high-contrast OLED sports HUDs**—rejecting generic "AI SaaS" purple-indigo glow blobs, stacked hype badges, and card-in-card cages.

Two purposeful surfaces carry the experience:
1. **Obsidian Carbon & Specular Atmospheric Glass (Primary Dark Surface)** — Deep matte obsidian `#070A0F` canvas with machined graphite panels (`rgba(14, 19, 29, 0.80)`, `backdrop-filter: blur(18px)`) and crisp `1px` top specular rims (`rgba(255, 255, 255, 0.11)`).
2. **Luminous Ceramic Report Surface (Embedded App Light Surface)** — Reserved exclusively inside the live mobile Report preview phone (`#F3F6FA` / `#FFFFFF`) to reflect ChronoFit's authentic light-mode reporting experience with full WCAG AA contrast.

---

## 2. Color Tokens & WCAG 2.1 AA Contrast Contract

Every foreground/background pair MUST meet **WCAG 2.1 AA** (`>= 4.5:1` body text, `>= 3.0:1` large display text & UI controls).

### Dark Carbon & Atmospheric Glass Tokens
| Token | Value | Role & Contrast |
| --- | --- | --- |
| `--cf-bg` | `#070A0F` | Primary page canvas (matte obsidian carbon) |
| `--cf-bg-elev` | `#0E131D` | Elevated section surface & subtle contrast bands |
| `--cf-glass` | `rgba(14, 19, 29, 0.82)` | Atmospheric Glass studio shells (`blur(18px)`) |
| `--cf-glass-strong` | `rgba(17, 24, 38, 0.94)` | Menus, tooltips, interactive popovers |
| `--cf-border` | `rgba(255, 255, 255, 0.10)` | `1px` structural hairlines |
| `--cf-border-rim` | `rgba(255, 255, 255, 0.18)` | Specular top rim & hover hairlines |
| `--cf-ink` | `#F5F7FA` | Primary headings & copy (`18.1:1` on `--cf-bg`) |
| `--cf-ink-secondary` | `#C7D0DF` | Supporting copy (`12.4:1` on `--cf-bg`) |
| `--cf-ink-muted` | `#9AA6BC` | Captions, metadata, disclaimers (`7.9:1` on `--cf-bg`, `6.7:1` on `--cf-bg-elev`) |

### Deliberate Brand Accent & Semantic Telemetry Colors
- **Single Brand Performance Accent**: `--cf-accent: #2EE6C5` (Electric Mint-Cyan — `13.2:1` on `--cf-bg`; button ink `#041114` gives `12.6:1` contrast).
- **Accent Tint**: `--cf-accent-soft: rgba(46, 230, 197, 0.12)` / border `rgba(46, 230, 197, 0.36)`.
- **Focus Ring**: `3px solid #2EE6C5` with `2px` offset (`:focus-visible` everywhere, never suppressed).
- **Semantic Telemetry Only** (strictly reserved for live HR zones, muscle thermal states, and dietary safety verdicts):
  - HR Zones: Z1 `#38BDF8`, Z2 `#34D399`, Z3 `#FACC15`, Z4 `#FB923C`, Z5 `#FB7185`
  - Dietary Verdicts: Avoid `#FB7185` (`#FECDD3` text), Caution `#FBBF24` (`#FEF3C7` text), Compatible `#34D399` (`#D1FAE5` text)
  - Light Report Surface AA-Safe Accents: Primary `#0369A1` (`5.9:1` on `#FFFFFF`), Positive `#047857` (`5.5:1` on `#F1F5F9`), Slate `#475569` (`6.4:1` on `#F1F5F9`), YouTube Badge `#C80028` (`5.5:1` with `#FFFFFF`).

---

## 3. Typography System (2-Family · 3-Size Body Discipline)

Aligned with ChronoLab's `DESIGN.md` so MathCoco and ChronoFit share one studio typographic voice:
- **Primary UI / Korean Sans (`--font-sans`)**: `'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', sans-serif`
- **Display & Tabular Numerals (`--font-display`)**: `'Plus Jakarta Sans', 'Pretendard Variable', sans-serif` with `font-variant-numeric: tabular-nums` (never load a 3rd monospace font).
- **Strict Scale**:
  - **Navbar Wordmark & Hero `<h1>`** (architectural exempt tier): `clamp(2.35rem, 4.9vw, 3.85rem)`, weight `800`, line-height `1.12`, letter-spacing `-0.038em`, `text-wrap: balance`, `word-break: keep-all`.
  - **Body Step 1 (`--cf-text-h2`)**: `clamp(1.65rem, 3vw, 2.35rem)`, weight `800`, line-height `1.2`, letter-spacing `-0.03em`, `text-wrap: balance`.
  - **Body Step 2 (`--cf-text-body`)**: `1rem` (`16px`), line-height `1.68`, measure `<= 62ch` (used consistently across paragraphs, lists, and `<h3>` card titles differentiated by weight `700` and color `--cf-ink`).
  - **Body Step 3 (`--cf-text-sm`)**: `0.875rem` (`14px`), line-height `1.55` for metadata, captions, disclaimers, and tab controls. Zero `< 13px` text above the fold.

---

## 4. Layout, Navigation & Anti-Clutter Contract

1. **Opening Screen (Monumental Centered Headline + Wide Interactive Stage)**:
   - Bleeds cleanly to `y = 0` behind a single-line borderless top bar (which gains subtle glass surface separation once scrolled).
   - Starts **directly with `<h1>`** (zero pre-heading eyebrow pill or synthetic live-dot badge).
   - One razor-sharp supporting sentence (`<= 25` words), one primary action (`Google Play에서 무료 시작`) plus a calm inline link (`60초 공식 필름 보기`), immediately framing the 5-device + 3D athlete interactive stage.
   - Zero bottom KPI/trust-chip bar bolted beneath the hero.
2. **Unified ChronoLab Navigation**:
   - Single compact row: `ChronoFit` brand wordmark + ChronoLab app switcher (`매쓰고치` / `크로노핏` with `aria-current="page"`) + concise section links + accessible 19-language dropdown + single `앱 설치` CTA.
3. **Zero Decorative Chrome**:
   - Every major section starts directly with `<h2>` (no uppercase `.section-eyebrow` kickers).
   - Zero Unicode emojis; crisp vector icons (`aria-hidden="true"`).
   - Zero uppercase non-interactive badges (`FREE`, `BEST VALUE`, `v2.0.1`) or chip walls for plain specs.
   - Hairline editorial dividers and generous vertical rhythm (`clamp(4.25rem, 7vw, 6.25rem)`) instead of nested card cages.
4. **Strict Heading & Landmark Hierarchy**:
   - Skip link → `<header>` + labeled `<nav>`s → single `<main id="main-content">` → `<footer>`.
   - Strict `h1 → h2 → h3` order with zero skipped heading levels.

---

## 5. Modern Web Guidance & Performance Contract

- **Modular External Assets**: All styles live in `assets/chronofit-v3.css` and all interactive logic lives in `assets/chronofit-v3.js` so all 19 localized HTML files stay lightweight (`~60KB` vs `412KB` monolithic inline HTML) and visually synchronized.
- **Zero-Clipping Accessible Tablists**:
  - All 4 tablists (`#device-tabs`, `#circadian-tabs`, `#safety-tabs`, `#ov-sport-tabs`) implement `role="tablist"`, `role="tab"`, `aria-selected`, roving `tabindex`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation.
  - Selected state is driven directly by `[aria-selected="true"]` with both high-contrast fill and a forced-colors-safe border/underline indicator.
  - Scrollable tab strips use `@property --fade-start` / `--fade-end` + `animation-timeline: scroll(self inline)` edge-fade masks (with `IntersectionObserver` fallback) and `scrollIntoView({ block: 'nearest', inline: 'nearest' })`, while desktop layouts give full width so tabs never collide with adjacent controls.
- **YouTube Poster Facade & Lazy Media**:
  - Official 1080p Film renders an Atmospheric Glass poster facade with accessible play button; the `youtube-nocookie.com` iframe mounts only on click.
  - Off-screen `<video>` elements use `preload="none"` and automatically pause via `IntersectionObserver` when scrolled out of view; off-screen `requestAnimationFrame` loops pause automatically to save CPU/battery.
- **Reduced Motion & Explicit Transitions**:
  - Scroll-driven `[data-reveal]` entrances and decorative ambient pulses are gated inside `@media (prefers-reduced-motion: no-preference)`.
  - Zero `transition: all`; every transition explicitly lists compositor-friendly properties (`transform`, `opacity`, `border-color`, `background-color`, `color`).
  - Every auto-running simulator provides a visible Pause/Play button (WCAG 2.2.2) without conflicting `aria-pressed` when the button text itself toggles.
- **Touch Targets**: All primary buttons, nav controls, and interactive controls maintain `>= 44×44px` hit targets.
