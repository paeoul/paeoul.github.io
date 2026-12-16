// ABS – matrix focus (hover preview, click-to-pin) and the readout bar below the matrix.

const SENSITIVITY_LABELS = {
  high: "hoch",
  medium: "mittel",
  low: "niedrig",
  unknown: "unbekannt",
};

// Single mapping from data value to visual class, used by matrix and readout.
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
  const table = document.querySelector("#table-container table");
  if (!table) return;

  table
    .querySelectorAll(FOCUS_CLASSES.map((c) => "." + c).join(","))
    .forEach((el) => el.classList.remove(...FOCUS_CLASSES));

  const focus = pinnedFocus || hoverFocus;
  table.classList.toggle("is-pinned", !!pinnedFocus);
  renderInspector();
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

// Small DOM helper shared by the readout, therapy panel and search.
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

function createSensitivityChip(key) {
  return createElement(
    "span",
    `sens-chip swatch-${key}`,
    `Sensibilität ${SENSITIVITY_LABELS[key]}`,
  );
}

function renderInspector() {
  const inspector = document.getElementById("inspector");
  const focus = pinnedFocus || hoverFocus;
  inspector.replaceChildren();
  inspector.classList.toggle("has-selection", !!focus);
  inspector.classList.toggle("is-pinned", !!pinnedFocus);

  if (!focus) {
    const touch = window.matchMedia("(pointer: coarse)").matches;
    inspector.appendChild(
      createElement(
        "p",
        "inspector-hint",
        touch
          ? "Tippen Sie auf eine Zelle, eine Substanz oder einen Erreger."
          : "Klick auf Zelle, Substanz oder Erreger fixiert die Auswahl · / Suche · ? Tastenkürzel",
      ),
    );
    return;
  }

  const { antibiotic, bacterium } = focus;
  const body = createElement("div", "inspector-body");
  inspector.appendChild(body);

  if (antibiotic && bacterium) {
    const entry = findAntibioticEntryByName(antibiotic);
    if (!entry) return;
    const line = createElement("div", "inspector-line");
    line.append(
      createElement("strong", "", antibiotic),
      createElement("span", "inspector-times", "·"),
      createElement("strong", "", bacterium),
      createSensitivityChip(getSensitivityKey(entry.sensitivities[bacterium])),
    );
    body.appendChild(line);
  } else if (antibiotic) {
    renderAntibioticReadout(body, antibiotic);
  } else if (bacterium) {
    renderBacteriumReadout(body, bacterium);
  }

  if (pinnedFocus) {
    const close = createElement("button", "inspector-close", "×");
    close.type = "button";
    close.title = "Auswahl lösen (Esc)";
    close.setAttribute("aria-label", "Auswahl lösen");
    inspector.appendChild(close);
  }
}

function renderAntibioticReadout(body, antibiotic) {
  const entry = findAntibioticEntryByName(antibiotic);
  if (!entry) return;

  const counts = { high: 0, medium: 0, low: 0, unknown: 0 };
  globalBacteriaList.forEach((name) => {
    counts[getSensitivityKey(entry.sensitivities[name])] += 1;
  });

  const line = createElement("div", "inspector-line");
  line.append(
    createElement("strong", "", antibiotic),
    createElement("span", "inspector-meta", entry.group),
  );
  Object.keys(counts).forEach((key) => {
    if (!counts[key]) return;
    line.appendChild(
      createElement(
        "span",
        `sens-chip swatch-${key}`,
        `${SENSITIVITY_LABELS[key]} ${counts[key]}`,
      ),
    );
  });
  body.appendChild(line);

  // Narrow screens have no popover: show the dosing here once pinned.
  if (pinnedFocus && isCompactLayout()) {
    const dose = getDoseBodyHtml(antibiotic);
    if (dose) {
      const doseLine = createElement("div", "inspector-dose");
      doseLine.innerHTML = dose;
      body.appendChild(doseLine);
    }
  }
}

function renderBacteriumReadout(body, bacterium) {
  const line = createElement("div", "inspector-line");
  line.appendChild(createElement("strong", "", bacterium));
  if (selectedDisease && diseasePrevalenceData[bacterium] !== undefined) {
    line.appendChild(
      createElement(
        "span",
        "inspector-meta",
        `Prävalenz ${formatPrevalence(diseasePrevalenceData[bacterium])}`,
      ),
    );
  }
  body.appendChild(line);

  ["high", "medium"].forEach((key) => {
    const names = globalAntibioticsList
      .filter((e) => getSensitivityKey(e.sensitivities[bacterium]) === key)
      .map((e) => e.antibiotic);
    const row = createElement("div", "inspector-chips");
    row.appendChild(
      createElement("span", `sens-chip swatch-${key}`, SENSITIVITY_LABELS[key]),
    );
    if (!names.length) {
      row.appendChild(createElement("span", "inspector-meta", "–"));
    }
    names.forEach((name) => {
      const chip = createElement("button", "antibiotic-chip", name);
      chip.type = "button";
      chip.dataset.antibiotic = name;
      chip.dataset.bacterium = bacterium;
      row.appendChild(chip);
    });
    body.appendChild(row);
  });
}

function bindInspector() {
  document.getElementById("inspector").addEventListener("click", (event) => {
    // The click may rebuild the readout; keep outside-click handlers from seeing a detached node.
    event.stopPropagation();
    if (event.target.closest(".inspector-close")) {
      clearPin();
      return;
    }
    const chip = event.target.closest(".antibiotic-chip");
    if (chip) {
      pinFocus({
        antibiotic: chip.dataset.antibiotic,
        bacterium: chip.dataset.bacterium,
      });
      revealInMatrix(pinnedFocus);
    }
  });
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
