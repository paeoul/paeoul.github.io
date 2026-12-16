# Changelog

## 2026-12-16: ABS redesign (branch `exp/bold-redesign`)

### 1. JS/CSS files (none renamed)
- New `abs/js/search.js`: pathogen/antibiotic search, result list, live dimming of the matrix.
- New `abs/js/keyboard.js`: shortcuts (0–3, Q/W/E, P/B, A, H, I, /, +/−, F, ?, Esc), help overlay, fullscreen.
- `abs/css/styles.css` rewritten (absorbs the old inline `<style>` of `abs.html`); no new CSS files.
- Load order: `search.js` and `keyboard.js` sit after `zoom.js`, before `data-loader.js`; `main.js` stays last and binds all static listeners once.
- `table.js` builds the matrix (`init()` removed); `highlight.js` holds pin/hover and `#inspector`; `sidebar.js` holds severity buttons and therapy panel; `data-loader.js` holds disease tabs and loading.
- `recommendations.js`: only change is the extracted `getActiveAllergyKey()`; `constants.js` and `data/*.json` unchanged.

### 2. DOM in `abs.html` (old → new)
- `#dashboard`: flex row of 3 columns → CSS grid `top / rail main guide`; `body[data-mode="overview"]` hides both sidebars.
- Header: `h1#dynamic-header` in `#header-container`, logo in right sidebar → `header#topbar` with logo, title, tabs, Impressum, `#fullscreen-btn`, `#help-btn`.
- Diagnosis: `select#disease-selector` in left sidebar → `nav#disease-selection-container > #disease-tabs`.
- Left sidebar `#left-sidebar`: now only `#severity-container` and `#allergy-toggle-container` (same checkbox IDs).
- Filter bar: `#three-way-toggle-container` in left sidebar → in `#header-container` with `#search-box`, `#spotlight-btn`, `#zoom-out/#zoom-reset/#zoom-in` (were `div`s, no reset).
- Matrix wrapper: `#header_table_container` is now `<main>`: `#header-container`, `#legend-strip`, `#table-container`, `#inspector`; `#table-container` scrolls both axes (was horizontal only).
- Right sidebar `#right-sidebar > #sidebar-content`: therapy and dosing; `#right-sidebar-footer` removed, `#recommendation-legend` moved to `#legend-strip`.
- Added outside `#dashboard`: `#help-overlay`, `#toast` (plus the viewport meta tag in `<head>`).
- Stacked layout at `(max-width: 900px), (max-height: 520px)` (old: no media queries); must equal `COMPACT_QUERY` in `zoom.js`.

### 3. Zoom and table fitting (HTML `<table>` built by D3; no SVG)
- Old widths (`table.js`): `clamp(window.innerWidth - 800, 600, 1200)` split by prevalence; group and antibiotic columns 135px each.
- Old zoom (`autoAdjustZoom`): CSS `zoom` on `#table-container`, width only, `min(1, (container - 32) / table)`, clamped 0.25–2; buttons ±0.05, overwritten on each rebuild.
- Old triggers: every `createTable()`; `window.resize` in `main.js` rebuilt the table (0ms debounce).
- New measurement (`fitTable`): `#table-container` `clientWidth` minus horizontal padding, `clientHeight`, and `#table-container table` `offsetHeight` at zoom 1.
- New widths: `<col>` and table pixel widths; group/antibiotic/min pathogen = 130/236/34 wide, 0/136/36 compact; prevalence-weighted in disease views, equal in overview.
- Wide: `h = (clientHeight - 4) / tableHeight`; `zoom = h >= 0.8 ? min(1.4, h) : 0.9`; pathogen total = `available / zoom - fixed`, capped at 1500; if still too wide, `zoom = max(0.75, available / tableWidth)`.
- Compact: zoom 1; pathogen total = `max(available - fixed, count * 36 + 40)`; matrix scrolls sideways.
- Applied as CSS `zoom` on the `<table>` (not the container, no transform); `#zoom-reset` shows the percentage.
- Manual zoom: ±0.1, clamped 0.5–2.2, stored in `userZoom` until `#zoom-reset` or a diagnosis/overview switch.
- Triggers: `createTable()` (load, diagnosis switch, filter mode) calls `fitTable()`; `#zoom-reset` calls it too.
- Resize: no handler in `main.js` now; `observeMatrixSize()` in `zoom.js` uses a `ResizeObserver` on `#table-container` (120ms, >4px; height ignored when compact); layout-mode flip calls `createTable()`.

### 4. New functions and why
- `data-loader.js`: `switchDisease` (one entry point for tabs, keys and search; drops stale loads), `renderDiseaseView` (same redraw for overview and diagnosis), `markActiveDiseaseTab` (tabs replace the select), `resetAllergyState` (β-lactam state was not reset with its checkbox).
- `table.js`: `bindMatrixEvents`, `bindAllergyToggles` (bind once, so listeners no longer stack per rebuild); `getFocusFromElement`, `activateMatrixElement` (shared by delegated mouse and keyboard events); `hasPrevalenceView`, `formatPrevalence` (decide on and label the prevalence footer).
- `highlight.js`, selection: `pinFocus`, `togglePin`, `clearPin`, `setHoverFocus`, `isSameFocus`, `renderFocus` (one pin/hover model for cells, drugs and pathogens, on touch too); `revealInMatrix` (scroll a selection into view).
- `highlight.js`, readout: `renderInspector`, `renderAntibioticReadout`, `renderBacteriumReadout`, `bindInspector` (show the selection in words); `getSensitivityKey`, `createSensitivityChip` (same value-to-class mapping as the matrix); `getDoseBodyHtml` (dose text without repeated heading); `createElement` (DOM helper).
- `sidebar.js`, therapy: `refreshRecommendations` (highlight, panel and spotlight update together), `selectSeverity` (clicks and Q/W/E share it), `renderRecommendationTiers`, `createRecommendationItem` (list the marked drugs with doses).
- `sidebar.js`, interaction: `applySpotlight`, `toggleSpotlight` (fade unmarked drugs); `bindTherapyPanel`, `showAntibioticInMatrix` (panel entry pins the drug); `bindImageModal`, `openSeverityImage`, `closeSeverityImage`, `isSeverityImageOpen` (bind once; `I` and `Esc` control the image).
- `recommendations.js`, `filters.js`, `tooltip.js`: `getActiveAllergyKey` (matrix and panel cannot diverge); `setFilterMode`, `cycleFilterMode` (filter from keyboard and search); `isAntibioticTooltipVisible` (`Esc` order).
- `zoom.js`: `isCompactLayout`, `distributeWidths`, `setColumnWidths`, `fitTable` (fit width and height with a minimum column width); `changeZoom`, `resetZoom`, `bindZoomControls` (manual zoom that can be undone); `observeMatrixSize` (refit on any container resize).
- `search.js`: `normalizeSearchText`, `matchesSearch`, `getSearchQuery`, `findSearchMatches`, `renderSearchResults`, `selectSearchResult`, `applySearchFilter`, `clearSearch`, `bindSearch` (find a pathogen or drug quickly in a live talk).
- `keyboard.js`, `main.js`: `bindKeyboard`, `handleShortcut`, `handleEscape`, `toggleAllergy`, `toggleFullscreen`, `isHelpOpen`, `setHelpOpen` (present without the mouse); `showToast` (report failed loads on screen).
- Removed: `init`, `autoAdjustZoom`, `lockAntibiotic`, `clearLockedAntibiotic`, `highlightAntibiotic`, `unhighlightAntibiotic`, `performUpdateWithFade`, `updateLogic` (replaced by the functions above).
