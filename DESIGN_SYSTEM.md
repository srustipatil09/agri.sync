# DESIGN_SYSTEM.md

## Source lock
The following design specification is reproduced verbatim from `krishimitra_design_system.md` in the supplied Stitch ZIP. All five `code.html` files share an identical Tailwind configuration. Preserve the light-first visual design; do not add a dark-mode feature merely because dark tokens exist. The original component sticker sheets referenced below are absent from the ZIP; use actual screen markup as the reference. External fonts/icons and CDN plugins require the approval noted in AGENTS.md; no new packages are authorised.

---
name: "KrishiMitra"
description: "High-contrast light-mode agricultural market intelligence and collective allocation design system anchored by Forest Green, Light Green, Cream, and Dark Coffee Brown."
---

## Overview

KrishiMitra is an AI-powered agricultural market intelligence platform that predicts crop prices, market arrivals and supply-demand imbalances, while providing feedback-aware selling recommendations to prevent market oversaturation and help farmers make informed selling decisions. The interface balances **Corporate / Modern** SaaS clarity with **High-Contrast** light-mode legibility for field and office use during live market windows and 3-minute hackathon demonstrations.

- **Brand Personality:** Grounded, transparent, analytical, and beginner-friendly—never speculative or cluttered.
- **Theme Polarity:** Light-first surface hierarchy anchored by warm Cream (`#FFF8E1`) canvas backgrounds and crisp white/sage containers (`#FFFFFF`, `#EFF5EE`, `#E9EFE9`) so charts, risk badges, and allocation figures remain legible in bright daylight.
- **Primary Visual Anchors:** Forest Green (`#2E7D32`) for primary actions and active states, Light Green (`#A5D6A7`) for subtle container highlights and secondary accents, Cream (`#FFF8E1`) for the main page background, and Dark Coffee Brown (`#4E342E`) for earthy containment accents.

## Colors

The palette preserves KrishiMitra's four brand colors verbatim (`forest-green`, `light-green`, `cream`, `dark-coffee-brown`) alongside contrast-compliant light and dark semantic roles.

- **Primary & Forest Green:** Forest Green (`#2E7D32`) drives primary CTAs, active navigation, and high-contrast text accents on light surfaces.
- **Secondary & Light Green:** Light Green (`#A5D6A7`) and `light-secondary-container` (`#BDEFBE`) highlight positive forecast states, balanced supply-demand badges, and coordinated scenario gains.
- **Cream & Dark Coffee Brown:** Cream (`#FFF8E1`) serves as the warm, low-glare canvas background; Dark Coffee Brown (`#4E342E`) grounds earthy accents, chart baselines, and simulation disclaimers.
- **Semantic Status:** `light-warning` (`#855300`) and `light-error` (`#BA1A1A`) are reserved strictly for volatility risk, oversaturation, surplus/shortage alerts, and validation errors—paired with text labels and icons, never color alone.

```yaml
colors:
  forest-green: "#2E7D32"
  light-green: "#A5D6A7"
  cream: "#FFF8E1"
  dark-coffee-brown: "#4E342E"
  light:
    primary: "#0D631B"
    on-primary: "#FFFFFF"
    primary-container: "#2E7D32"
    on-primary-container: "#CBFFC2"
    secondary: "#3C6842"
    on-secondary: "#FFFFFF"
    secondary-container: "#BDEFBE"
    on-secondary-container: "#426E47"
    tertiary: "#6B4E48"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#86665F"
    on-tertiary-container: "#FFEDE9"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    warning: "#855300"
    on-warning: "#FFFFFF"
    warning-container: "#FFDDB8"
    on-warning-container: "#2A1700"
    background: "#F5FBF4"
    on-background: "#171D19"
    surface: "#F5FBF4"
    surface-dim: "#D6DCD5"
    surface-bright: "#F5FBF4"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#EFF5EE"
    surface-container: "#E9EFE9"
    surface-container-high: "#E4EAE3"
    surface-container-highest: "#DEE4DD"
    on-surface: "#171D19"
    surface-variant: "#DBE6D5"
    on-surface-variant: "#40493D"
    outline: "#707A6C"
    outline-variant: "#BFCABA"
  dark:
    primary: "#88D982"
    on-primary: "#003909"
    primary-container: "#2E7D32"
    on-primary-container: "#CBFFC2"
    secondary: "#A2D3A4"
    on-secondary: "#0A3817"
    secondary-container: "#24502C"
    on-secondary-container: "#91C193"
    tertiary: "#E5BEB5"
    on-tertiary: "#432A25"
    tertiary-container: "#86665F"
    on-tertiary-container: "#FFEDE9"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    warning: "#FFB95F"
    on-warning: "#472A00"
    warning-container: "#653E00"
    on-warning-container: "#FFDDB8"
    background: "#0F1511"
    on-background: "#DEE4DD"
    surface: "#0F1511"
    surface-dim: "#0F1511"
    surface-bright: "#343B36"
    surface-container-lowest: "#0A0F0C"
    surface-container-low: "#171D19"
    surface-container: "#1B211D"
    surface-container-high: "#252B27"
    surface-container-highest: "#303632"
    on-surface: "#DEE4DD"
    surface-variant: "#40493D"
    on-surface-variant: "#BFCABA"
    outline: "#8A9485"
    outline-variant: "#40493D"
```

## Typography

KrishiMitra pairs **Plus Jakarta Sans** for crisp geometric headlines and KPI titles with **Instrument Sans** for highly legible body copy, form labels, and data tables. **Red Hat Mono** is used for tabular prices (`₹/kg`), tonnage (`T`), forecast error metrics (`MAE`/`RMSE`), and observation timestamps.

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Desktop-First Sidebar Shell** (`256px` persistent navigation rail on `lg:` viewports, collapsing to a slide-over drawer with top bar on mobile/tablet) paired with a **12-column Fluid Grid** inside a `1280px` max-width content canvas. A strict `4px` base unit (`8px` primary rhythm) governs all component padding and grid gaps.

- **Breakpoints:** Mobile (`<768px`) collapses multi-column grids to single column; Tablet (`768px–1023px`) uses 2-column metric and chart splits; Desktop (`>=1024px`) displays the persistent sidebar and 12-column analytical grids.
- **Density:** Comfortable analytical density—tables use `12px` vertical cell padding, cards use `20px–24px` internal padding, and section gaps remain `24px` to keep a 3-minute live demo effortless to scan.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **Tonal Layers** and **Low-Contrast Outlines** rather than heavy drop shadows. In light mode, surfaces step from the warm Cream (`#FFF8E1`) page canvas and `light-surface-container-low` (`#EFF5EE`) sidebar to crisp `light-surface-container-lowest` (`#FFFFFF`) primary cards and `light-surface-container-high` (`#E4EAE3`) interactive controls and table headers, separated by subtle `1px` `light-outline-variant` (`#BFCABA`) hairlines.

## Shapes

KrishiMitra uses clean, approachable geometry: `8px` (`DEFAULT`) for buttons and inputs, `12px` (`md`) for data cards and alert banners, `16px` (`lg`) for primary analytical panels, and `9999px` (`full`) for status pills and market selector chips. Nested inner containers step down one radius tier relative to their parent.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and restrained. Interactive controls respond immediately (`100ms`–`150ms`), while scenario recalculations, drawer transitions, and state banners enter smoothly (`220ms`) with deceleration. Nothing loops decoratively, and all transitions respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Clear, factual, and cooperative—written for FPO representatives and mandi coordinators. Distinguish **Historical**, **Forecast**, **Manual**, and **Simulated** data explicitly; never claim guaranteed prices or profits.
- **Capitalisation:** Sentence case for headings, labels, buttons, and table headers; proper nouns for Karnataka markets (`Bengaluru`, `Mysuru`, `Hubballi`) and `KrishiMitra`.
- **Action Labels:** Use specific verb-object phrases (`Confirm 15 T Commitment`, `Recalculate Allocation`, `Reset Demo State`, `Apply Demand Estimate`).
- **Empty, Loading, & Error States:** Always explain why data is unavailable (e.g., missing demand input or stale dataset) and provide a direct recovery action.
- **Numbers & Units:** Prices in `₹/kg` (e.g., `₹30.00/kg`), quantities in tonnes (`T`, e.g., `40 T`), currency totals in Indian numbering (`₹25,52,500`), and dates in `DD MMM YYYY` format using `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Alert** → `@components/alert.html` — `alert-info`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`


## Exact screen implementation details extracted from HTML
All five bodies: `bg-cream text-light-on-surface font-body antialiased`. Shared sidebar: `lg:w-64` (256px), `min-h-[1024px]`, `p-gutter-md` (16px), low surface, 1px outline-variant right border; mobile sticky header with 16px horizontal and 8px vertical padding, menu 40×40px, close 32×32px. Main: `flex-1 min-w-0 p-gutter-md lg:p-gutter-xl` (16/32px); inner `max-w-6xl mx-auto flex flex-col gap-gutter-lg` (standard Tailwind 72rem/1152px at 16px root, 24px gap). This differs from the supplied prose 1280px canvas; table markup uses `px-gutter-md py-gutter-sm` (16/8px) rather than prose 12px vertical. Exact rendered markup is recorded here; final precedence requires approval, not silent reconciliation.

| Component | Exact Stitch styling |
|---|---|
| Primary add action | Forest green #2E7D32, cream #FFF8E1 text, hover #0D631B / #FFFFFF, radius 8px, padding 16px horizontal / 8px vertical, min height 40px, label-lg, 8px icon gap, 120ms transition |
| Reset / secondary | #E4EAE3 fill, #BFCABA border, #171D19 text, hover border #2E7D32, radius 8px, 16/8px padding |
| Market tabs | Active #2E7D32 / #FFF8E1; inactive #E4EAE3 / #40493D, #BFCABA border, hover forest border; 9999px radius, 16/8px padding, label-md |
| Confirm | Forest/cream, 16/4px padding, 8px radius, label-md, disabled opacity 40%, hover primary/white |
| Cancel | #FFDAD6 fill, #93000A text, #BA1A1A border at 40% opacity, 16/4px padding, 8px radius, label-md |
| Inputs | #EFF5EE fill, #BFCABA border, #171D19 text, 8px radius, 16/8px padding, forest border and 1px ring on focus; body-md or mono-md |
| Analytical card | White #FFFFFF, #BFCABA border, rounded-md 12px, p-gutter-lg 24px; use exact per-screen markup for variants |
| Status pill | 9999px radius, 8/4px padding, label-md; confirmed #BDEFBE / #0D631B; pending #FFDDB8 / #2A1700 |
| Table | Horizontal overflow container; numeric cells right-aligned, Red Hat Mono tabular figures; row hover #E4EAE3 at 50%; 16/8px cell padding |
| Chart | Inline SVG in export; historical solid and forecast dashed; exact chart accents #2E7D32, #4E342E, #40493D, #707A6C, #BFCABA; no chart library approved |

## Screen inventory (no new screens)
| Source | Existing layout and controls |
|---|---|
| market_intelligence/code.html | Shared shell, market tabs, view-state controls Live/Loading/Empty/Error, latest price and arrivals, provenance, 14-day dual trend, mandi comparison, forecast link |
| prediction_and_risk/code.html | Market tabs, forecast range/cumulative arrivals, held-out evaluation, volatility warning, price SVG and mismatch input/result panel |
| collective_allocation/code.html | Simulated scenario badge, three capacity cards, anonymous group name/quantity/preferred market form, allocation table, confirm/cancel, unallocated total |
| impact_simulator/code.html | Supply input, 100 T/120 T presets, reset, three scenario cards, comparison table and disclaimer |
| advisory_summary/code.html | English/Kannada toggle, coordinated produce/revenue/unallocated cards, group table and limitations |

The screen HTML is a visual prototype, not validated data or working production logic. Required PRD controls absent from the designs are listed in AGENTS.md for approval; do not invent a new screen or style. Replace hardcoded claims and numbers with genuine calculated values or labelled fixtures. Use the existing loading, empty, error, status and table patterns. Keep Kannada optional. Do not copy prototype DOM injection or per-page reset logic into the application.

## Supabase provenance treatment

Database-backed loading must preserve the five-screen layout and existing visual states. Persistent reference and mock records must remain labelled by provenance. Supabase loading/failure states may use the existing alert/banner patterns but must not add a new screen or imply that historical or forecast values are verified or live.
