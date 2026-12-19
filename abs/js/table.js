// ABS – matrix rendering and matrix / allergy-toggle events.

// Shorter column-header text so the label does not wrap. Display only: data
// keys, search and the pathogen names elsewhere keep the full name.
const bacteriumHeaderLabels = {
  "Methicillinsensibler Staph. aureus (MSSA)": "Staph. aureus (MSSA)",
  "Methicillinresistenter Staph. aureus (MRSA)": "Staph. aureus (MRSA)",
  "Koagulasenegative Staphylokokken": "Koag.-neg. Staph. (KNS)",
  "Staphylococcus saprophyticus": "Staph. saprophyticus",
  "Stenotrophomonas maltophilia": "S. maltophilia",
  "Neisseria gonorrhoeae (Gonokokken)": "Neisseria gonorrhoeae",
  "Neisseria meningitidis (Meningokokken)": "Neisseria meningitidis",
};

function formatPrevalence(rawValue) {
  const absolutePercentage = (rawValue || 0) * 100;
  if (absolutePercentage === 0) return "-";
  if (absolutePercentage < 1) return "<1%";
  return Math.round(absolutePercentage) + "%";
}

// Fills one footer cell: the prevalence label, or the marker of the emphasised column.
function fillPrevalenceCell(cell, bacterium) {
  const emphasis = getActiveEmphasis();
  const marked = !!emphasis && emphasis.bacterium === bacterium;
  cell.classed("risk-column", marked).text("");
  if (marked) {
    const box = cell.append("div").attr("class", "risk-box");
    box.append("span").attr("class", "risk-marker").text(emphasis.marker);
    box.append("span").attr("class", "risk-note").text(emphasis.note);
  } else {
    cell.text(
      prevalenceDisplayData[bacterium] ??
        formatPrevalence(diseasePrevalenceData[bacterium]),
    );
  }
}

// Frames the emphasised column and swaps its footer label. Safe to run on every
// state change: it only toggles classes and rewrites the footer cells.
function applyColumnEmphasis() {
  const table = document.querySelector("#table-container table");
  if (!table) return;
  const emphasis = getActiveEmphasis();
  const marked = emphasis ? emphasis.bacterium : null;

  Object.entries(bacteriumHeaderCells).forEach(([name, header]) => {
    header.classed("risk-column", name === marked);
  });
  Object.entries(dataCellsByBacterium).forEach(([name, entries]) => {
    entries.forEach((entry) => entry.cell.classed("risk-column", name === marked));
  });
  d3.select(table)
    .selectAll("td.prevalence-cell")
    .each(function () {
      const cell = d3.select(this);
      fillPrevalenceCell(cell, cell.attr("data-bacterium"));
    });
}

// True when the diagnosis view has real prevalence values to encode.
function hasPrevalenceView() {
  const total = globalBacteriaList.reduce(
    (sum, b) => sum + (diseasePrevalenceData[b] || 0),
    0,
  );
  return !!selectedDisease && total > 0;
}

function createTable() {
  // --- 1. CLEANUP & SETUP ---
  d3.select("#table-container").select("table").remove();
  const container = d3.select("#table-container");
  // RESET REFERENCES & STATE (The "Clean Slate")
  bacteriumHeaderCells = {};
  dataCellsByBacterium = {};
  antibioticNameCells = {};
  hoverFocus = null;
  hideAntibioticTooltip();

  // --- 2. DATA PREPARATION ---
  const bacteriaSet = new Set();
  const antibioticToGroup = {};

  for (const group in antibioticsData) {
    for (const antibiotic in antibioticsData[group]) {
      antibioticToGroup[antibiotic] = group;
      for (const bacterium in antibioticsData[group][antibiotic]) {
        bacteriaSet.add(bacterium);
      }
    }
  }

  let bacteria = Array.from(bacteriaSet);

  // Filter bacteria
  if (selectedDisease) {
    bacteria = bacteria.filter(
      (bacterium) => bacterium in diseasePrevalenceData,
    );
  }

  // Sort bacteria
  bacteria.sort((a, b) => {
    const indexA = desiredOrderBacteria.indexOf(a);
    const indexB = desiredOrderBacteria.indexOf(b);
    if (indexA === -1 && indexB === -1) return 0;
    if (indexA === -1) return 1;
    if (indexB === -1) return -1;
    return indexA - indexB;
  });

  // Organize header groups
  let bacteriaGroupsOrdered = [];
  let currentGroup = null;

  bacteria.forEach((bacterium) => {
    const group = bacteriaGroups[bacterium] || "Unknown";
    const isGroupStart = group !== currentGroup;
    if (isGroupStart) currentGroup = group;
    bacteriaGroupsOrdered.push({
      name: bacterium,
      group: group,
      isGroupStart: isGroupStart,
    });
  });

  // Calculate Header Spans
  let groupSpans = [];
  currentGroup = null;
  let currentSpan = 0;

  bacteriaGroupsOrdered.forEach((bacteriumData, index) => {
    if (bacteriumData.group !== currentGroup) {
      if (currentGroup !== null) {
        groupSpans.push({ group: currentGroup, span: currentSpan });
      }
      currentGroup = bacteriumData.group;
      currentSpan = 1;
    } else {
      currentSpan++;
    }
    if (index === bacteriaGroupsOrdered.length - 1) {
      groupSpans.push({ group: currentGroup, span: currentSpan });
    }
  });

  // Filter Antibiotics
  let antibiotics = desiredOrderAntibiotics
    .map((antibiotic) => {
      const group = antibioticToGroup[antibiotic];
      if (group && antibioticsData[group][antibiotic]) {
        return {
          group: group,
          antibiotic: antibiotic,
          sensitivities: antibioticsData[group][antibiotic],
        };
      }
      return null;
    })
    .filter((entry) => entry !== null);

  switch (filterMode) {
    case 1: // Fokus
      antibiotics = antibiotics.filter((entry) =>
        focusAntibioticsData.focus_antibiotics.includes(entry.antibiotic),
      );
      break;
    case 2: // Empfehlung
      if (
        selectedDisease &&
        highFocusAntibioticsData?.high_focus_antibiotics
      ) {
        antibiotics = antibiotics.filter((entry) =>
          highFocusAntibioticsData.high_focus_antibiotics.includes(
            entry.antibiotic,
          ),
        );
      }
      break;
  }

  globalAntibioticsList = antibiotics;
  globalBacteriaList = bacteria;

  // Count rowspan
  const groupCounts = {};
  antibiotics.forEach((entry) => {
    groupCounts[entry.group] = (groupCounts[entry.group] || 0) + 1;
  });

  // --- 3. LAYOUT ---
  // Narrow screens drop the group column and use group heading rows instead.
  const compact = isCompactLayout();
  const labelColumns = compact ? 1 : 2;
  const showPrevalence = hasPrevalenceView();

  // --- 4. BUILD TABLE --- (column widths are set by fitTable)
  const table = container
    .append("table")
    .classed("compact", compact)
    .classed("has-risk-marker", showPrevalence && diseaseHasEmphasis());

  const colgroup = table.append("colgroup");
  if (!compact) colgroup.append("col").attr("class", "group-col");
  colgroup.append("col").attr("class", "antibiotic-col");
  colgroup
    .selectAll("col.bacterium-col")
    .data(bacteriaGroupsOrdered)
    .enter()
    .append("col")
    .attr("class", "bacterium-col");

  // THEAD
  const thead = table.append("thead");
  const groupHeaderRow = thead.append("tr").attr("class", "group-header-row");
  groupHeaderRow
    .append("th")
    .attr("class", "corner")
    .attr("colspan", labelColumns);
  groupHeaderRow
    .selectAll("th.bacteria-group")
    .data(groupSpans)
    .enter()
    .append("th")
    .attr("class", "bacteria-group bacterial-group-start")
    .attr("colspan", (d) => d.span)
    .attr("title", (d) => d.group)
    .style(
      "background-color",
      (d) => bacteriaGroupColors[d.group] || "#e2e3e5",
    )
    .text((d) => d.group);

  const headerRow = thead.append("tr").attr("class", "bacterium-row");
  if (!compact) headerRow.append("th").attr("class", "corner corner-group");
  headerRow.append("th").attr("class", "corner corner-antibiotic");
  headerRow
    .selectAll("th.bacterium")
    .data(bacteriaGroupsOrdered)
    .enter()
    .append("th")
    .attr("class", (d) =>
      d.isGroupStart ? "bacterium bacterial-group-start" : "bacterium",
    )
    .attr("data-bacterium", (d) => d.name)
    .attr("tabindex", 0)
    .style(
      "background-color",
      (d) => bacteriaGroupColors[d.group] || "#f2f2f2",
    )
    .each(function (d) {
      bacteriumHeaderCells[d.name] = d3.select(this);
    })
    .append("span")
    .attr("class", "bacterium-label")
    .text((d) => bacteriumHeaderLabels[d.name] || d.name);

  // TBODY
  const tbody = table.append("tbody");
  let previousGroup = null;

  antibiotics.forEach((entry) => {
    const isGroupStart = entry.group !== previousGroup;
    previousGroup = entry.group;

    if (isGroupStart && compact) {
      tbody
        .append("tr")
        .attr("class", "group-row")
        .append("td")
        .attr("colspan", 1 + bacteria.length)
        .style("background-color", groupToColor[entry.group])
        .append("span")
        .text(entry.group);
    }

    const row = tbody.append("tr");
    if (isGroupStart) {
      row.classed("antibiotic-group-start", true);
      if (!compact) {
        row
          .append("td")
          .attr("class", "group-name")
          .attr("rowspan", groupCounts[entry.group])
          .style("background-color", groupToColor[entry.group])
          .text(entry.group);
      }
    }

    const abCell = row
      .append("td")
      .attr("class", "antibiotic-name")
      .attr("data-antibiotic", entry.antibiotic)
      .attr("tabindex", 0)
      .style("--group-color", groupToColor[entry.group])
      .datum(entry.antibiotic);

    const inner = abCell.append("div").attr("class", "ab-inner");
    inner.append("span").attr("class", "ab-label").text(entry.antibiotic);
    if (getDoseForAntibiotic(entry.antibiotic)) {
      inner
        .append("span")
        .attr("class", "pill-marker")
        .attr("aria-label", "Dosierung verfügbar");
    }
    antibioticNameCells[entry.antibiotic] = abCell;

    bacteriaGroupsOrdered.forEach((bacteriumData) => {
      const bacterium = bacteriumData.name;
      const sensitivity = entry.sensitivities[bacterium];
      const key = getSensitivityKey(sensitivity);
      const cell = row
        .append("td")
        .attr(
          "class",
          `data-cell sensitivity-${key}` +
            (bacteriumData.isGroupStart ? " bacterial-group-start" : ""),
        )
        .attr("data-antibiotic", entry.antibiotic)
        .attr("data-bacterium", bacterium);

      if (!dataCellsByBacterium[bacterium])
        dataCellsByBacterium[bacterium] = [];
      dataCellsByBacterium[bacterium].push({
        cell: cell,
        sensitivity: sensitivity,
        antibiotic: entry.antibiotic,
      });
    });
  });

  // --- 5. THE CLINICAL AXIS FOOTER ---
  if (showPrevalence) {
    const prevalenceRow = table
      .append("tfoot")
      .append("tr")
      .attr("class", "prevalence-row");

    const prevalenceLabel = prevalenceRow
      .append("td")
      .attr("class", "prevalence-label")
      .attr("colspan", labelColumns)
      .text("Anteil ");
    prevalenceLabel.append("span").attr("class", "prevalence-approx").text("(ca.)");
    // What the values are a share of, as a muted second line
    if (prevalenceBasis) {
      prevalenceLabel.classed("has-basis", true);
      prevalenceLabel.append("span").attr("class", "prevalence-basis").text(prevalenceBasis);
    }

    // Sources of the Anteil values: circles on their own line below the label
    const prevalenceSources = createElement("span", "prevalence-sources");
    if (renderSourceMarkers(prevalenceSources, "prevalence")) {
      prevalenceLabel.node().appendChild(prevalenceSources);
    }

    bacteriaGroupsOrdered.forEach((bacteriumData) => {
      const cell = prevalenceRow
        .append("td")
        .attr("class", "prevalence-cell")
        .attr("data-bacterium", bacteriumData.name);
      fillPrevalenceCell(cell, bacteriumData.name);
    });
  }

  // Keep the pinned selection across rebuilds as long as it is still visible.
  if (
    pinnedFocus &&
    ((pinnedFocus.antibiotic &&
      !antibioticNameCells[pinnedFocus.antibiotic]) ||
      (pinnedFocus.bacterium && !bacteriumHeaderCells[pinnedFocus.bacterium]))
  ) {
    pinnedFocus = null;
  }

  refreshRecommendations();
  fitTable();
  renderFocus();
  applySearchFilter();
}

// --- EVENTS (bound once; delegated so rebuilds never stack listeners) ---

function getFocusFromElement(element) {
  const cell = element.closest("td.data-cell");
  if (cell) {
    return {
      antibiotic: cell.dataset.antibiotic,
      bacterium: cell.dataset.bacterium,
    };
  }
  const name = element.closest("td.antibiotic-name");
  if (name) return { antibiotic: name.dataset.antibiotic };
  const header = element.closest("th.bacterium");
  if (header) return { bacterium: header.dataset.bacterium };
  return null;
}

function activateMatrixElement(element) {
  // A source circle in the footer opens its popup (sources.js); it is no empty click.
  if (element.closest(".source-marker")) return;
  const focus = getFocusFromElement(element);
  if (!focus) {
    clearPin();
    return;
  }

  togglePin(focus);

  // Pinning an antibiotic name opens its dosing next to it.
  if (pinnedFocus && focus.antibiotic && !focus.bacterium) {
    const dose = getDoseForAntibiotic(focus.antibiotic);
    if (dose) {
      const nameCell = element.closest("td.antibiotic-name");
      // Small screens hide the pill icon on recommended rows.
      const pill = nameCell.querySelector(".pill-marker");
      showAntibioticTooltip(
        pill && pill.getClientRects().length ? pill : nameCell,
        dose,
      );
    }
  }
}

function bindMatrixEvents() {
  const container = document.getElementById("table-container");

  container.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch") return;
    setHoverFocus(getFocusFromElement(event.target));
  });
  container.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    setHoverFocus(null);
  });
  container.addEventListener("click", (event) => {
    event.stopPropagation();
    activateMatrixElement(event.target);
  });
  container.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!getFocusFromElement(event.target)) return;
    event.preventDefault();
    activateMatrixElement(event.target);
  });
  container.addEventListener("scroll", hideAntibioticTooltip, { passive: true });
  window.addEventListener("scroll", hideAntibioticTooltip, { passive: true });

  // A click anywhere else closes the dosing popover but keeps the selection.
  document.addEventListener("click", (event) => {
    // The Dosis chip toggles its own popup (see toggleDoseChip).
    if (!event.target.closest("#antibiotic-tooltip, .rx-dose-chip")) {
      hideAntibioticTooltip();
    }
  });
}

function bindAllergyToggles() {
  d3.select("#penicillin-toggle").on("change", function () {
    penicillinAllergy = d3.select(this).property("checked");
    refreshRecommendations();
  });

  d3.select("#blactam-toggle").on("change", function () {
    bLactamAllergy = d3.select(this).property("checked");
    refreshRecommendations();
  });
}
