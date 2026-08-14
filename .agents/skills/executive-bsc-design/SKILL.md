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

## Modal & Dialog Layout Conventions

- **Split-Pane Layouts (Gray Header/Footer)**:
  - To implement headers and footers with a distinct background (e.g., `bg-slate-50/50`) that extends edge-to-edge, disable the parent `DialogContent` default padding using `data-padding="none" className="p-0 overflow-hidden"`.
  - To maintain alignment, manually apply identical horizontal padding (typically `px-6` or 24px) to the Header, the Body container, and the Footer.
- **Footer Buttons Alignment & Containers**:
  - Avoid using library-dependent `<DialogFooter>` components directly if they merge layout overrides (such as `space-x` or `sm:justify-end`). Instead, use a standard HTML `div` with flex properties (`flex justify-between items-center w-full px-6 py-4 flex-row gap-2`) to ensure absolute horizontal alignment.
  - Group action-oriented buttons (e.g., *Thêm*, *Sửa*, *Xóa*) on the left inside a `<div className="flex gap-2">` container.
  - Place navigation/dismissal buttons (e.g., *Đóng*, *Hủy*) on the right, pushed to the far right using `ml-auto`.
  - Maintain absolute height (`h-8` or `h-9`), typography (`text-[11px]` or `text-xs`), and icon sizing (`w-3.5 h-3.5`) cohesion across all buttons in the footer.
- **Defensive CSS for Dialog Elements**:
  - Never define overly broad selectors (like `[role="dialog"] .flex.items-center`) in CSS stylesheets, as they will match and break custom icons/buttons inside dialogs.
  - Always narrow target scope using specific selectors or state selectors (e.g., `:has(input[type="checkbox"])`).

## Theme Customization & Real-time Styling Engine

To achieve institutional-grade customization and live configuration previews across multiple screens, follow this design configuration pattern:

### 1. CSS Variable Mapping & DOM Binding

All custom theme properties must map to CSS custom properties defined on the root container (`.bod-report-theme-root` or `<html>` element):

- **Typography & Grid**: `--theme-font-family`, `--theme-font-scale` (base scaling factor), `--theme-border-radius`, `--theme-table-padding`.
- **Primary Color**: `--primary` and `--primary-foreground` in HSL.
- **Custom Backgrounds**: `--bg-page-custom-hsl`, `--bg-card-custom-hsl`, `--bg-hover-custom-hsl`, `--bg-disabled-custom-hsl`.
- **Hero/Scorecard Banner Background**: `--theme-hero-bg`, `--theme-hero-border`, `--theme-hero-divider`, `--theme-hero-progress-bg` + matching typography contrast variables `--insights-text-white` & `--insights-text-light`.

### 2. Multi-screen State Sync Engine

- **Storage**: Store the active configuration state in `localStorage` under a standard key (`bod-report-theme-config`) using JSON formatting.
- **Instant Preview**: To synchronize state updates between tabs/screens instantly without a page refresh:
  1. Trigger an inline `useEffect` hook in `ThemeSettings.tsx` to call `applyThemeConfigToDOM(tempConfig)` and propagate changes on every slider or preset click.
  2. Dispatch a custom window event `"bod-theme-changed"` with the updated config details.
  3. Listen to the custom event `"bod-theme-changed"` in the parent dashboard container (`BODReport.tsx`) to update parent states and re-render sub-components in real-time.
- **Banner Coupling**: By default, link the default dashboard hero background preset (`Mặc định (Navy)`) to automatically map to the selected Primary Brand Color (e.g. changing Primary color to Red automatically sets the banner to a Red gradient), while keeping it decoupled if custom Hex inputs are selected.

### 3. Defensive Styling Fallbacks (Cache Overrides)

To prevent legacy templates or hot-reload caches from breaking dynamic updates:

- Write defensive CSS rules in `index.css` targeting old Tailwind classes (e.g. `.bg-gradient-to-br.from-\[\#0a192f\]`) using `!important` to force theme variable bindings (`background: var(--theme-hero-bg) !important`).

### 4. Dynamic Data Switcher & Grouping

- **Dynamic Names**: Never hardcode department names. Fetch lists dynamically from the DB (`departments` table) and map the header and select items dynamically using `dept.name` (e.g. "Phòng IT" instead of description "Phòng Công nghệ thông tin").
- **Group-by Layout**: For lists managing multiple departments across quarters:
  - Add filters for Year and Quarter alongside Department in the filters bar.
  - Automatically group reports dynamically by Year & Quarter (e.g. "Quý 4, Năm 2026") into collapsible or visually distinct grid sections with report count badges.

## Guardrails (do not do)

- No purple/indigo/violet anywhere.
- No glassmorphism, no neon, no dark mode variant unless requested.
- No default fonts (Inter, Poppins, Roboto).
- No centered dashboards — always left-aligned data.
- Gold is a garnish (badges, dividers, active-state accent), never a fill for large surfaces.
  https://friendly-kpi-booster.lovable.app
