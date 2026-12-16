// ABS – matrix focus (hover preview, click-to-pin).

// Single mapping from data value to visual class, used by matrix and search.
function getSensitivityKey(value) {
  if (value === 1.0) return "high";
  if (value === 0.5) return "medium";
  if (value === 0.0) return "low";
  return "unknown";
}

const FOCUS_CLASSES = [
  "highlighted-row",
  "highlighted-column",
  "data-cell-hover",
  "antibiotic-name-hover",
  "bacterium-name-hover",
  "bacterium-low-sensitivity",
  "bacterium-intermedium-sensitivity",
  "bacterium-high-sensitivity",
  "antibiotic-low-sensitivity",
  "antibiotic-intermedium-sensitivity",
  "antibiotic-high-sensitivity",
  "antibiotic-unknown-sensitivity",
];

const SENSITIVITY_CLASS_PART = {
  high: "high",
  medium: "intermedium",
  low: "low",
  unknown: "unknown",
};

function findAntibioticEntryByName(antibioticName) {
  return (
    globalAntibioticsList.find((e) => e.antibiotic === antibioticName) ||
    null
  );
}

function isSameFocus(a, b) {
  return (
    !!a && !!b && a.antibiotic === b.antibiotic && a.bacterium === b.bacterium
  );
}

function setHoverFocus(focus) {
  if (pinnedFocus) return;
  if (isSameFocus(hoverFocus, focus) || (!hoverFocus && !focus)) return;
  hoverFocus = focus;
  renderFocus();
}

function pinFocus(focus) {
  pinnedFocus = focus;
  hoverFocus = null;
  hideAntibioticTooltip();
  renderFocus();
}

function togglePin(focus) {
  if (isSameFocus(pinnedFocus, focus)) clearPin();
  else pinFocus(focus);
}

function clearPin() {
  pinnedFocus = null;
  hoverFocus = null;
  hideAntibioticTooltip();
  renderFocus();
}

// Applies all highlight classes for the pinned (or hovered) selection.
function renderFocus() {
  markPinnedEntry();
  const table = document.querySelector("#table-container table");
  if (!table) return;

  table
    .querySelectorAll(FOCUS_CLASSES.map((c) => "." + c).join(","))
    .forEach((el) => el.classList.remove(...FOCUS_CLASSES));

  const focus = pinnedFocus || hoverFocus;
  table.classList.toggle("is-pinned", !!pinnedFocus);
  if (!focus) return;

  const { antibiotic, bacterium } = focus;
  const nameCell = antibiotic && antibioticNameCells[antibiotic];
  const headerCell = bacterium && bacteriumHeaderCells[bacterium];

  if (nameCell) {
    nameCell.classed("antibiotic-name-hover", true);
    d3.select(nameCell.node().parentNode)
      .selectAll("td.data-cell")
      .classed("highlighted-row", true);
  }

  if (headerCell) {
    headerCell.classed("bacterium-name-hover", true);
    (dataCellsByBacterium[bacterium] || []).forEach((c) => {
      c.cell.classed("highlighted-column", true);
      if (c.antibiotic === antibiotic) c.cell.classed("data-cell-hover", true);
    });
  }

  // Only an antibiotic selected: colour the pathogen headers by its spectrum.
  if (nameCell && !bacterium) {
    const entry = findAntibioticEntryByName(antibiotic);
    globalBacteriaList.forEach((name) => {
      const key = getSensitivityKey(entry.sensitivities[name]);
      if (key !== "unknown") {
        bacteriumHeaderCells[name].classed(
          `bacterium-${SENSITIVITY_CLASS_PART[key]}-sensitivity`,
          true,
        );
      }
    });
  }

  // Only a pathogen selected: colour the antibiotic names by their activity.
  if (headerCell && !antibiotic) {
    globalAntibioticsList.forEach((entry) => {
      const key = getSensitivityKey(entry.sensitivities[bacterium]);
      antibioticNameCells[entry.antibiotic].classed(
        `antibiotic-${SENSITIVITY_CLASS_PART[key]}-sensitivity`,
        true,
      );
    });
  }
}

// Small DOM helper shared by the therapy panel and search.
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// Dosing text without its heading (the heading repeats the antibiotic name).
function getDoseBodyHtml(antibiotic) {
  const dose = getDoseForAntibiotic(antibiotic);
  if (!dose) return null;
  const holder = document.createElement("div");
  holder.innerHTML = dose;
  const title = holder.querySelector(".antibiotic-dosing-name");
  if (title) {
    if (title.nextSibling && title.nextSibling.nodeName === "BR") {
      title.nextSibling.remove();
    }
    title.remove();
  }
  return holder.innerHTML;
}

// Scrolls the matrix so that the selected row / column is visible.
function revealInMatrix(focus) {
  const nameCell = focus.antibiotic && antibioticNameCells[focus.antibiotic];
  const headerCell = focus.bacterium && bacteriumHeaderCells[focus.bacterium];
  let target = null;

  if (nameCell && headerCell) {
    const match = dataCellsByBacterium[focus.bacterium].find(
      (c) => c.antibiotic === focus.antibiotic,
    );
    target = match && match.cell.node();
  } else if (nameCell) {
    target = nameCell.node();
  } else if (headerCell) {
    target = headerCell.node();
  }

  if (target) {
    target.scrollIntoView({
      behavior: "smooth",
      block: nameCell ? "center" : "nearest",
      inline: headerCell ? "center" : "nearest",
    });
  }
}
