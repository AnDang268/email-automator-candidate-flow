---
name: executive-bsc-design
description: Design system and UI conventions for the BSC/KPI executive dashboard — Executive Navy palette, Space Grotesk + DM Sans typography, dense data-viz layouts with hierarchy, RAG status, evidence galleries. Use when building or refining any page, card, chart, or component in this project.
---

# Executive BSC Design

Visual language for the quarterly BSC company report and departmental KPI dashboard. Priorities (locked): **hierarchy & readability → data visualization → density & spacing**. Never drift into generic SaaS purple/indigo, playful gradients, or wellness-soft aesthetics.

## Aesthetic

- **Executive Navy**: deep navy `#0f1b3d` primary, `#1e3a5f` secondary, `#3b6fa0` accent, gold `#c9a84c` as a rare, high-signal highlight (never for body UI).
- **Surfaces**: near-white background `oklch(0.985 0.005 260)`, pure white cards, subtle `--surface-2` for zebra/nesting. Borders `oklch(0.92 0.01 260)` — hairline, never heavy.
- **Feel**: institutional, printed-report calm. Think FT / Bloomberg Terminal restraint, not startup dashboard.

## Typography

- Display: **Space Grotesk** (600/700) for headings, metric numbers, eyebrows.
- Body: **DM Sans** (400/500) for prose, table cells, labels.
- Numbers: always `.num` utility (`font-variant-numeric: tabular-nums`) for KPI values, %, currency, table columns — non-negotiable for scannability.
- Eyebrows: `.eyebrow` utility — 11px uppercase 0.12em tracking, muted. Use above every card title and section.

## Tokens & utilities (src/styles.css)

Always use semantic tokens. Never hardcode `text-white`, `bg-[#...]`, purple/indigo.

- Colors: `primary`, `secondary`, `accent`, `gold`, `success`, `warning`, `danger`, `info` + `-soft` variants for tinted backgrounds.
- RAG mapping: on-track → `success`, warning → `warning`, off-track → `danger`, not-started → `muted`.
- Utilities: `.card-executive` (surface + border + `--shadow-card` + `rounded-xl`), `.gradient-navy` (hero/sidebar only), `.gradient-gold-line` (thin divider accent), `.eyebrow`.
- Shadows: `--shadow-card` for resting, `--shadow-elevated` for hover/modal, `--shadow-glow` only for primary CTAs.

## Layout patterns

- **KPI card**: eyebrow (perspective) → title (Space Grotesk 600) → big tabular number → thin progress bar + RAG dot → tiny sparkline. Padding `p-5` to `p-6`. Never center-align data.
- **Tables**: dense rows (44–52px), zebra via `surface-2`, sticky header with border-b-strong, tabular numerics right-aligned, RAG chip left of title, weight/score right.
- **Charts** (recharts): navy/accent/gold palette only, gridlines `border` color at 40% opacity, axis text `muted-foreground` 11px, tooltip = `card-executive` with `.num`. No 3D, no shadows on bars.
- **Section grid**: 12-col, gap-6. Overview stats in 4-up cards; charts in 2-up; tables full-width.
- **Density rule**: prefer more information per screen over whitespace. Executive readers scan — pad tight, align hard, let type hierarchy do the separation.

## Evidence gallery pattern

Any KPI with proof imagery uses `EvidenceStrip` (horizontal thumbnail scroll, 132px tiles, caption + date underneath) + `Lightbox` (full-size modal, arrow nav, index counter, thumbnail rail). Gold count badge on the row title. Data shape: `Evidence = { src, caption, date, author? }` in `src/lib/bsc-data.ts`.

## Motion

Restrained. Fade + 4–8px translate on mount, 150–200ms `ease-out`. No spring bounces, no parallax, no scroll-jacking. Hover: border-strong + `-shadow-elevated`, 120ms.

## Iconography

`lucide-react` only, `size={16}` inline / `size={18}` in cards, `strokeWidth={1.75}`. Never emoji in the UI chrome.

## Guardrails (do not do)

- No purple/indigo/violet anywhere.
- No glassmorphism, no neon, no dark mode variant unless requested.
- No default fonts (Inter, Poppins, Roboto).
- No centered dashboards — always left-aligned data.
- Gold is a garnish (badges, dividers, active-state accent), never a fill for large surfaces.
https://friendly-kpi-booster.lovable.app
