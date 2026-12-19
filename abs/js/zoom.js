// ABS – column sizing, fit-to-screen and zoom controls.

// Must match the stacked-layout media query in styles.css
const COMPACT_QUERY = "(max-width: 900px), (max-height: 520px)";

const COLUMN_SIZES = {
  wide: { group: 120, antibiotic: 216, minBacterium: 34 },
  compact: { group: 0, antibiotic: 136, minBacterium: 36 },
};

const MIN_ZOOM = 0.25;

let currentZoom = 1;
let userZoom = null; // set by +/-; null = fit automatically

function isCompactLayout() {
  return window.matchMedia(COMPACT_QUERY).matches;
}

// Splits `total` px by share, but never below `min` px per column.
function distributeWidths(shares, total, min) {
  const atMinimum = new Set();
  let changed = true;
  let freeShare = 0;
  let freeWidth = 0;
  while (changed) {
    changed = false;
    freeShare = shares.reduce((s, v, i) => (atMinimum.has(i) ? s : s + v), 0);
    freeWidth = total - atMinimum.size * min;
    shares.forEach((share, i) => {
      if (atMinimum.has(i)) return;
      if (!freeShare || (share / freeShare) * freeWidth < min) {
        atMinimum.add(i);
        changed = true;
      }
    });
  }
  return shares.map((share, i) =>
    atMinimum.has(i) ? min : (share / freeShare) * freeWidth,
  );
}

// Column widths encode prevalence in a diagnosis view, otherwise they are equal.
function setColumnWidths(table, sizes, bacteriaTotal) {
  const weighted = hasPrevalenceView();
  // A pressed option can single out one column: it is sized as if it had that share.
  const emphasis = getActiveEmphasis();
  const shares = globalBacteriaList.map((b) => {
    if (!weighted) return 1;
    if (emphasis && emphasis.bacterium === b) return emphasis.share;
    return diseasePrevalenceData[b] || 0;
  });
  const widths = distributeWidths(shares, bacteriaTotal, sizes.minBacterium);

  const groupCol = table.querySelector("col.group-col");
  if (groupCol) groupCol.style.width = `${sizes.group}px`;
  table.querySelector("col.antibiotic-col").style.width =
    `${sizes.antibiotic}px`;
  table.querySelectorAll("col.bacterium-col").forEach((col, i) => {
    col.style.width = `${widths[i]}px`;
  });

  const tableWidth =
    sizes.group + sizes.antibiotic + widths.reduce((a, b) => a + b, 0);
  table.style.width = `${tableWidth}px`;
  table.style.setProperty("--group-w", `${sizes.group}px`);
  table.style.setProperty("--antibiotic-w", `${sizes.antibiotic}px`);
  return tableWidth;
}

function applyZoom() {
  const table = document.querySelector("#table-container table");
  if (table) table.style.zoom = currentZoom;
  document.getElementById("zoom-reset").textContent =
    `${Math.round(currentZoom * 100)}%`;
}

function fitTable() {
  const container = document.getElementById("table-container");
  const table = container.querySelector("table");
  if (!table) return;

  const compact = isCompactLayout();
  const sizes = compact ? COLUMN_SIZES.compact : COLUMN_SIZES.wide;
  const style = getComputedStyle(container);
  const availableWidth =
    container.clientWidth -
    parseFloat(style.paddingLeft) -
    parseFloat(style.paddingRight);
  const availableHeight = container.clientHeight;
  const fixedWidth = sizes.group + sizes.antibiotic;
  const minimumTotal = globalBacteriaList.length * sizes.minBacterium;

  let zoom = 1;
  if (compact) {
    // Readable size first; the matrix scrolls sideways.
    setColumnWidths(
      table,
      sizes,
      Math.max(availableWidth - fixedWidth, minimumTotal + 40),
    );
  } else {
    // Few rows: scale up. A bit too tall: shrink to fit. Much too tall: scroll.
    table.style.zoom = 1;
    setColumnWidths(table, sizes, Math.max(minimumTotal, 600));
    const heightFit = (availableHeight - 4) / table.offsetHeight;
    zoom = heightFit >= 0.8 ? Math.min(1.4, heightFit) : 0.9;

    // Keep spare width, otherwise every column sits at the minimum and
    // the widths no longer show prevalence. Only ever lowers the zoom.
    if (hasPrevalenceView()) {
      const widthFit = availableWidth / (fixedWidth + minimumTotal * 2.4);
      zoom = Math.min(zoom, Math.max(0.9, widthFit));
    }

    const total = Math.max(
      minimumTotal,
      Math.min(1500, Math.floor(availableWidth / zoom - fixedWidth)),
    );
    const tableWidth = setColumnWidths(table, sizes, total);
    if (tableWidth * zoom > availableWidth) {
      // The overview shrinks as a whole; a diagnosis view stays readable and scrolls.
      const floor = selectedDisease ? 0.75 : MIN_ZOOM;
      zoom = Math.max(floor, availableWidth / tableWidth);
    }
  }

  currentZoom = userZoom === null ? zoom : userZoom;
  applyZoom();
}

function changeZoom(step) {
  userZoom = Math.max(MIN_ZOOM, Math.min(2.2, currentZoom + step));
  currentZoom = userZoom;
  hideAntibioticTooltip();
  applyZoom();
}

function resetZoom() {
  userZoom = null;
  fitTable();
}

function bindZoomControls() {
  document
    .getElementById("zoom-in")
    .addEventListener("click", () => changeZoom(0.1));
  document
    .getElementById("zoom-out")
    .addEventListener("click", () => changeZoom(-0.1));
  document.getElementById("zoom-reset").addEventListener("click", resetZoom);
}

// Re-fit whenever the matrix area changes size; rebuild only if the layout mode flips.
function observeMatrixSize() {
  const container = document.getElementById("table-container");
  let lastWidth = 0;
  let lastHeight = 0;
  let timer;

  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const table = container.querySelector("table");
      if (!table) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      const compact = isCompactLayout();
      const modeChanged = table.classList.contains("compact") !== compact;
      // On phones the height follows the content and the browser bar; ignore it.
      const sizeChanged =
        Math.abs(width - lastWidth) > 4 ||
        (!compact && Math.abs(height - lastHeight) > 4);
      lastWidth = width;
      lastHeight = height;

      if (modeChanged) createTable();
      else if (sizeChanged) {
        hideAntibioticTooltip();
        fitTable();
      }
    }, 120);
  }).observe(container);
}
