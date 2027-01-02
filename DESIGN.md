---
name: MathCoco Gallery Atelier & Atmospheric Glass
colors:
  background: "#f7f9fc"
  surface: "#ffffff"
  surface-container-low: "#eef2f7"
  surface-container: "#e5ecf4"
  on-background: "#0f172a"
  on-surface: "#0f172a"
  on-surface-variant: "#475569"
  outline: "#cbd5e1"
  outline-variant: "#e2e8f0"
  primary: "#1d4ed8"
  on-primary: "#ffffff"
  primary-container: "#dbeafe"
  on-primary-container: "#1e3a8a"
  cosmos-surface: "#0b1326"
  cosmos-surface-low: "#131b2e"
  cosmos-on-surface: "#dae2fd"
  cosmos-on-surface-variant: "#c4c7c8"
  cosmos-secondary: "#adc9eb"
  cosmos-glass-standard: "rgba(255, 255, 255, 0.10)"
  cosmos-glass-elevated: "rgba(255, 255, 255, 0.18)"
  domain-number: "#c2412d"
  domain-arithmetic: "#0a755c"
  domain-time: "#a86008"
  domain-geometry: "#3649a8"
typography:
  display-hero:
    fontFamily: Pretendard Variable
    fontSize: clamp(2.5rem, 5.2vw, 4.15rem)
    fontWeight: "800"
    lineHeight: "1.1"
    letterSpacing: -0.04em
  section-heading:
    fontFamily: Pretendard Variable
    fontSize: clamp(1.65rem, 2.7vw, 2.25rem)
    fontWeight: "800"
    lineHeight: "1.24"
    letterSpacing: -0.03em
  body:
    fontFamily: Pretendard Variable
    fontSize: 16px
    fontWeight: "400"
    lineHeight: "1.68"
  label-sm:
    fontFamily: Pretendard Variable
    fontSize: 14px
    fontWeight: "600"
    lineHeight: "1.45"
rounded:
  sm: 0.625rem
  md: 1rem
  lg: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1200px
  section-y: clamp(4.5rem, 8vw, 6.5rem)
  glass-padding: 28px
components:
  glass-card-standard:
    backgroundColor: rgba(255, 255, 255, 0.10)
    backdropFilter: blur(20px)
    borderColor: rgba(255, 255, 255, 0.20)
    textColor: "{colors.cosmos-on-surface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.glass-padding}"
  button-primary:
    backgroundColor: "{colors.on-background}"
    textColor: "#ffffff"
    rounded: "{rounded.full}"
    height: 48px
  button-glass-primary:
    backgroundColor: "#ffffff"
    textColor: "#0b1326"
    rounded: "{rounded.full}"
    height: 48px
---

# Design System: MathCoco (매쓰고치) Web v3

## 1. Visual Theme & Atmosphere

MathCoco is a calm, zero-ad mathematics and astronomy instrument built for children and parents. The web experience pairs **Gallery Alabaster Light** for reading, worksheets, and curriculum clarity with Google Labs' **Atmospheric Glass** dark astronomy surface for live browser previews (MathCoco Play 20-quiz hub and 3D Mini Observatory).

Rather than defaulting to warm beige editorial templates or noisy neon SaaS gradients, the interface relies on crisp cool architectural neutrals, spacious margins, disciplined three-step body typography, and genuine interactive tools. Every section opens straight into its heading and live value without pre-heading kickers, decorative badge rows, or stacked marketing chrome.

## 2. Color Palette & Roles

### Primary Foundation (Light Gallery Atelier)
- **Gallery Alabaster** (`#F7F9FC`) : Primary page canvas with crisp contrast and zero glare.
- **Architectural Mist** (`#EEF2F7`) : Secondary band surface separating the PDF workbench and curriculum sections.
- **Pure Elevated White** (`#FFFFFF`) : Interactive paper desk, A4 worksheet sheets, and focused controls.

### Atmospheric Glass Surface (Deep Space Showcase)
- **Observatory Midnight** (`#0B1326`) : Deep space canvas matching official Atmospheric Glass surface tokens.
- **Frosted Lens Standard** (`rgba(255, 255, 255, 0.10)` with `blur(20px)`) : Translucent portal panels over the Nano Banana Earth-Moon backdrop.
- **Refraction Rim** (`rgba(255, 255, 255, 0.20)` solid border with brighter top/left edge) : Simulates optical light refraction without dark muddy shadows.
- **Starlight Ice** (`#DAE2FD`) & **Orbital Sky** (`#ADC9EB`) : High-contrast light typography and accents on dark space.

### Accent & Interactive
- **Observatory Cobalt** (`#1D4ED8`) : Deliberate single brand accent for focus states, active markers, and key interactive highlights (saturation kept below 80%).
- **Deep Midnight Ink** (`#0F172A`) : Primary store CTAs and high-authority controls (never pure `#000000`).
- **Four Learning Domain Markers** : Reserved strictly as thin 3px domain indicators and 8px semantic dots for Number Sense (`#C2412D`), Arithmetic (`#0A755C`), Time (`#A86008`), and Geometry (`#3649A8`).

### Typography & Text Hierarchy
- **Primary Ink** (`#0F172A`) : Headings and primary labels (`16.7:1` contrast on Gallery Alabaster).
- **Secondary Slate** (`#475569`) : Body prose and supporting descriptions (`7.0:1` contrast on Gallery Alabaster).
- **Crimson Answer Key** (`#B42318`) : Reserved solely for the red-pen solution sheet indicator and error notices.

## 3. Typography Rules

### Font Families (Maximum 2)
- **Primary UI & Display** : `Pretendard Variable` (with clean Korean fallback stack).
- **Tabular Numerals & Latin Display Accent** : `Plus Jakarta Sans` with `font-variant-numeric: tabular-nums` (no third monospace font, no `Inter`).

### Strict 3-Size Body Scale (Below Hero)
Above-the-fold Hero `<h1>` (`clamp(2.5rem, 5.2vw, 4.15rem)`) and navbar wordmark sit outside the body scale. All sections below the hero lock to three deliberate steps:
- **Section Heading (`--text-heading`)** : `clamp(1.65rem, 2.7vw, 2.25rem)`, weight `800`, line-height `1.24`, tracking `-0.03em`, `text-wrap: balance`.
- **Body & Card Titles (`--text-body`)** : `1rem` (`16px`), differentiated via weight (`700` for `<h3>` vs `400` for prose) and ink color, `max-width: 62ch`, `text-wrap: pretty`.
- **Controls & Metadata (`--text-sm`)** : `0.875rem` (`14px`), weight `600`, sentence case, zero `< 13px` text above the fold.

## 4. Component Stylings

- **Navigation** : Single-line borderless top bar bleeding cleanly into the hero at `y = 0`, transitioning to a frosted translucent surface once scrolled. The 19-language selector uses the native HTML Popover API (`popover="auto"`) with CSS Anchor Positioning and `@starting-style` entry transitions.
- **Hero Stage** : Full-width centered monumental headline paired with concise 1-2 line supporting copy, OS store buttons, and an immediately visible wide 3D Shorts showcase stage (click-to-play poster facade, zero eager iframes, `fetchpriority="high"` on the initial poster).
- **Atmospheric Glass Portals** : `20px` backdrop blur over a two-plane CSS `view-timeline` parallax stage (Nano Banana Earth-Moon backdrop + subtle orbital reticle plane).
- **PDF Worksheet Desk** : Connected category tab rows (`role="tablist"`), native `<select>` controls, and a real 2-page A4 sheet spread loaded lazily via `pdf.js` only when approaching the viewport.

## 5. Layout Principles

- **Max-Width & Rhythm** : `1200px` centered container with `clamp(1.25rem, 4vw, 2.5rem)` fluid inline padding and generous `clamp(4.5rem, 8vw, 6.5rem)` vertical spacing.
- **Pacing Variance** : Never repeat generic three-equal-card rows back to back. Alternate monumental centered hero, full-bleed dark glass two-up showcase, asymmetric 2-column editorial split (philosophy), interactive workbench (PDF desk), wide cinema video, asymmetric curriculum bento, and split safety/support band.
- **Modern Web Performance** : `content-visibility: auto` with `contain-intrinsic-size` strictly on below-the-fold sections; zero Bootstrap or AOS dependencies; `@supports ((animation-timeline: view()) and (animation-range: entry))` for scroll-driven motion with progressive fallback; `@media (prefers-reduced-motion: reduce)` fully honored.

## 6. Anti-Patterns (Strictly Banned)

- No warm beige/terracotta default clichés, no purple-pink AI gradients, no pure `#000000`.
- No pre-heading eyebrows or ALL-CAPS kickers above `<h1>`/`<h2>`.
- No decorative non-interactive chips, badges, version stamps, or fake `"LIVE"` telemetry dots.
- No decorative `01`/`02`/`03` or Roman numeral prefixes on non-sequential headings.
- No decorative Unicode emojis anywhere in copy, tabs, Shorts titles, or buttons.
- No 50/50 split hero with a 3-4 column KPI/spec footer strip.
- No em-dashes (`—`), spaced en-dashes, `<br><em>` italic headline splits, or `transition: all`.
