# Student Risk XAI — Visual Design Specification

Implementation reference for the frontend rebuild. This document describes the shipped interface, not an aspirational mock. The public Dub pages at `dub.co` and `dub.co/analytics` were inspected for measurable layout, grid and surface values only; no Dub brand, copy, artwork or proprietary component was copied.

## 1. Reference measurements

- Content grid: approximately 1080px in Dub's public layout. This build uses a 1120px content maximum to fit the seven-column academic table without crowding.
- Background grid: 60px squares, 1px strokes, sampled from Dub's SVG pattern as `#E5E5E5`.
- Ink: `#171717`; body text: `#262626`; muted text: `#666666`.
- Quiet surfaces: `#FAFAFA` and `#F5F5F5`.
- Lower environmental wash: neutral grey with restrained blush and mint edge tints, taken from the rendered public page rather than asserted source tokens.
- Radii are small (5–10px). Shadows are reserved for overlays.

## 2. Application shell

- Horizontal, sticky header instead of a permanent sidebar. Height 60px desktop, 56px phone.
- Header contents: mobile menu trigger (narrow widths), compact mark and wordmark, role-aware primary navigation, semester selector, account identity and sign out.
- Content is centred at `max-width: 1120px` with 24px desktop gutters, 16px tablet and 12px phone.
- Page header: 26px sentence-case title, optional compact provenance line, then a single hairline divider. Page actions live on the same rule, right-aligned.
- No sidebar, global command palette, marketing banner, breadcrumb strip or duplicated title block.
- Navigation labels and destinations preserve the existing role model:
  - Teacher: Class Overview, Students, What-If Simulator, Interventions, Data Entry.
  - Admin: Department Overview, Students, What-If Simulator, Interventions, Data Entry.
  - Student: My Dashboard, My Academic Profile, What-If Simulator.
- The semester selector stores `academic_semester` in `sessionStorage` and dispatches `academicSemesterChanged`, preserving the original page-controller contract. Labels shorten to `Sem 5` / `Sem 4` below 640px.

## 3. Background grid

The atmosphere is a single reusable fixed layer on `body::before` in `frontend/assets/css/base.css`:

- Two `repeating-linear-gradient` layers at 60px intervals produce exactly 1px `#E5E5E5` lines.
- The layer is `position: fixed`, `z-index: -1`, and `pointer-events: none`; it cannot intercept interaction.
- A vertical mask keeps the grid fully visible through the upper 58% of the viewport and fades it out before the page footer.
- Three broad washes sit beneath the grid: pale neutral across the lower page, a restrained blush on the left, and a restrained mint on the right.
- Grid visibility was verified in screenshots at 375, 768, 1024, 1280, 1440 and 1920px. The old 2.5% alpha grid was removed entirely.

## 4. Color system

Tokens live in `frontend/assets/css/tokens.css`.

| Token | Value | Use |
|---|---|---|
| `--bg`, `--surface` | `#FFFFFF` | Page and table surfaces |
| `--ink`, `--accent` | `#171717` | Headings, primary text, primary buttons |
| `--ink-hover` | `#262626` | Primary hover |
| `--text` | `#262626` | Body copy |
| `--text-muted` | `#666666` | Secondary labels and notes |
| `--border` | `#E5E5E5` | Section, table and header dividers |
| `--border-soft` | `#EDEDED` | Row and inner dividers |
| `--border-control` | `#D4D4D4` | Input and secondary-button edges |
| `--surface-inset` | `#FAFAFA` | Quiet inset |
| `--surface-selected` | `#F5F5F5` | Selected navigation and filters |
| `--risk-low` | `#287354` | Low risk, always with a text label |
| `--risk-medium` | `#8A5A00` | Medium risk, always with a text label |
| `--risk-high` | `#A53232` | High risk, always with a text label |
| `--chart-grid` | `#ECECEC` | Chart gridlines |
| `--chart-ink` | `#171717` | Primary chart series |
| `--chart-secondary` | `#A3A3A3` | Comparison series |

Risk colour is never the only carrier of meaning. Badges, table cells and probability rows always include `Low`, `Medium`, `High`, `Planned`, `In progress`, `Completed` or another status word.

## 5. Typography

- UI: Inter with the system sans-serif fallback stack.
- Numerals: IBM Plex Mono with system monospace fallback and tabular numerals.
- Page title 26px/600; login title 25px/600; section titles 15px/600; body and tables 13px; helper text 11.5–12.5px; summary figures 27px/600 mono.
- Sentence case throughout. No decorative display face, no letter-spaced uppercase micro-labels. The only uppercase string is the required demo disclosure.
- Negative tracking is limited to headings (`-0.02em` to `-0.035em`).

## 6. Open surfaces and components

- **Sections:** vertical rhythm and one hairline divider. No panel background, border, radius or shadow around ordinary sections.
- **Metadata strips:** typographic alignment and dividers; no metric cards.
- **Tables:** full-width, transparent header, 1px header rule, fine row rules and a subtle row hover. First and last cells align to the page edge. Horizontal scrolling stays local to the table container.
- **Buttons:** black filled primary, white outlined secondary, 38px standard and 30px compact. Focus is a visible 2px ring.
- **Forms:** visible labels, 38px inputs, 1px neutral edges, a 3px low-opacity focus halo, and explicit inline validation. No surrounding card.
- **Tabs:** text tabs with a 2px black active rule.
- **Filter pills:** quiet selected background; pressed state is `aria-pressed`-equivalent through the active class.
- **Probability bars:** 6px tracks, semantic colours, mono percentage labels.
- **SHAP rows:** signed contribution bars on a centre axis, with a text value and an explanatory sentence. Positive/negative colour is paired with a signed number.
- **Recommendations:** list rows separated by hairlines; assignment checkbox and label.
- **Dialogs:** the only intentionally bordered floating surface, with a dimmed backdrop, used for quick intervention logging.
- **Upload:** a dashed functional drop zone; the dashed edge communicates a target and is not applied to content sections.
- **Login:** a single unboxed 352px form column on the visible grid. No demo workspace section, demo shortcuts, database copy or status text appears below the sign-in button.

## 7. Charts

Chart.js is the only chart library. All chart configuration lives in `frontend/assets/js/charts.js`; colours are read from CSS tokens at runtime.

- No gradients, shadows, glows, gauges, donuts, 3D or animation.
- Line charts: 1.75px strokes, no area fill, no persistent points, 3px hover points.
- Bars: square edges; low/medium/high use the restrained semantic palette; comparison series use near-black and grey.
- Gridlines are 1px `#ECECEC`. Category axes have no grid. Value axes start at zero where the data requires it.
- Legends are minimal and top-aligned; tooltips are compact black surfaces with small type.
- Charts sit directly on the grid; their containers are transparent. Empty or failed data produces a short text state instead of a blank canvas.
- Current charts: division risk distribution (stacked, count/percentage), class-wide SHAP factors, attendance/quiz trends, past SGPA, subject attendance/quiz comparison, and simulator SHAP contributions.

## 8. Page compositions

- **Dashboard:** cohort scope toolbar, four-cell summary strip separated by hairlines, division and SHAP charts on a split rule, full-width attention table, two-column recent intervention feed. Student role replaces the cohort view with a personal summary, indicators, recommendations, SHAP factors and support history.
- **Students:** a five-part filter row on a single rule, directory heading with export action, full-width sortable table and a compact pagination bar.
- **Student profile:** identity block, status tabs, overview split between SHAP factors and indicator/probability rail, then subjects, trends, recommendations and intervention history.
- **What-If Simulator:** target selector, disclosure, then a two-column workspace (inputs left, current/simulated comparison and SHAP right) separated by one hairline.
- **Interventions:** open 5/7 split on desktop; form left, filtered record table right.
- **Data Entry:** tabs, one focused form column, in-form validation and success states. Bulk upload includes template download, drop zone, preview table and submit/discard actions.
- **Login:** centred unboxed form; hidden internal demo access via a `?demo=TEACHER|ADMIN|STUDENT` query parameter.

## 9. Responsive behaviour

Verified with real headless Chrome screenshots at 375 × 812, 768 × 1024, 1024 × 900, 1280 × 900, 1440 × 900 and 1920 × 1080.

- ≤940px: horizontal navigation becomes a menu panel; split chart and workspace grids stack; gutters shrink.
- ≤760px: summary strip becomes 2 × 2; form rows stack; intervention feed becomes one column.
- ≤680px: directory filters and profile rails stack; header page actions become full-width button groups.
- ≤640px: header shrinks to 56px; semester labels shorten; brand wordmark hides below 1040px and the mark remains; mobile account copy is hidden.
- Data tables retain horizontal scrolling rather than compressing columns into unreadable text.
- The simulator's target selector and reset action stack vertically on phones instead of stretching the button.

## 10. Accessibility and integrity

- Semantic landmarks (`header`, `main`, `nav`, `section`, headings), associated form labels, `aria-current`, `aria-selected`, `aria-live` status regions and table headers are retained.
- Visible `:focus-visible` outlines on links, buttons, inputs and tabs.
- Mobile menu toggles `aria-expanded`, supports Escape and closes on outside click or navigation.
- Reduced-motion media query disables non-essential transition and animation.
- Contrast was checked for body text, muted labels, primary buttons and status badges against their surfaces.
- Demo mode is disclosed with the exact string `DEMO DATA — NOT REAL RESEARCH RESULTS` beneath the page title. Live mode shows a separate caveat only where backend defaults are possible; live failures never switch to mock data.
- The hidden demo query is an internal testing affordance; it is not visible copy on the login page.

## 11. Verification notes

- Live authentication was exercised against `POST /api/v1/auth/login` with the seeded teacher and student accounts.
- Live dashboard and student portal requests were inspected in the browser network log. With model artifacts absent, the backend returns 503 and the UI renders an honest error rather than hanging.
- Demo flows were exercised for filters, pagination, profile tabs, recommendation assignment, simulator slider changes, intervention creation, attendance/assessment entry and CSV import.
- No page produced console exceptions during the reviewed runs.
- Files changed are limited to `frontend/` plus this document and `CONTENT_MAP.md`; backend code, database schema, model training, SHAP computation and API contracts were not modified.
