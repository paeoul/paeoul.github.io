// ABS – table rendering.

function init() {
  d3.select("#penicillin-toggle").on("change", function (event) {
    penicillinAllergy = d3.select(this).property("checked");
    updateRecommendationsHighlighting();
  });

  d3.select("#blactam-toggle").on("change", function (event) {
    bLactamAllergy = d3.select(this).property("checked");
    updateRecommendationsHighlighting();
  });

  createTable();
}

function createTable() {
  // --- 1. CLEANUP & SETUP ---
  d3.select("#table-container").select("table").remove();
  const container = d3.select("#table-container");
  // RESET REFERENCES & STATE (The "Clean Slate")
  bacteriumHeaderCells = {};
  dataCellsByBacterium = {};
  antibioticNameCells = {};

  // --- ADD THESE TWO LINES ---
  lockedAntibiotic = null;
  hideAntibioticTooltip();
  // ---------------------------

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

  // Count rowspan
  const groupCounts = {};
  antibiotics.forEach((entry) => {
    groupCounts[entry.group] = (groupCounts[entry.group] || 0) + 1;
  });

  // --- 3. MATH & WIDTHS ---
  const prevalenceData = diseasePrevalenceData;
  let totalPrevalence = 0;

  for (const bacterium of bacteria) {
    totalPrevalence += prevalenceData[bacterium] || 0;
  }

  const isDefaultView = totalPrevalence === 0 || !selectedDisease;
  if (isDefaultView) totalPrevalence = bacteria.length;

  // --- NEW WIDTH CALCULATION (Safety Floor + Max Cap) ---

  // 1. Calculate the available dynamic space
  const availableSpace = window.innerWidth - 800;

  // 2. Define Constraints
  const minBacteriaWidth = 600; // SAFETY FLOOR: Prevents squishing on small screens
  const maxBacteriaWidth = 1200; // CEILING: Prevents table getting too wide on huge screens

  // 3. The Logic:
  //    a. Take available space, but stop at 1500px.
  //    b. If the result is less than 800px, force it up to 800px.
  const totalBacteriaWidth = Math.max(
    minBacteriaWidth,
    Math.min(maxBacteriaWidth, availableSpace),
  );

  const bacteriaWidths = {};
  for (const bacterium of bacteria) {
    let rawVal = prevalenceData[bacterium] || 0;
    if (isDefaultView) rawVal = 1;

    const widthPx = (rawVal / totalPrevalence) * totalBacteriaWidth;
    bacteriaWidths[bacterium] = widthPx;
  }

  // --- 4. BUILD TABLE ---
  const table = container.append("table");

  // Colgroups
  const colgroup = table.append("colgroup");
  colgroup
    .append("col")
    .attr("class", "group-col")
    .style("width", "135px");
  colgroup
    .append("col")
    .attr("class", "antibiotic-col")
    .style("width", "135px");
  colgroup
    .selectAll("col.bacterium-col")
    .data(bacteriaGroupsOrdered)
    .enter()
    .append("col")
    .attr("class", "bacterium-col")
    .style("width", (d) => bacteriaWidths[d.name] + "px");

  // THEAD
  const thead = table.append("thead");
  const groupHeaderRow = thead.append("tr");
  groupHeaderRow.append("th").attr("colspan", 2);
  groupHeaderRow
    .selectAll("th.bacteria-group")
    .data(groupSpans)
    .enter()
    .append("th")
    .attr("class", (d, i) =>
      i === 0 || i > 0
        ? "bacteria-group bacterial-group-start"
        : "bacteria-group",
    )
    .attr("colspan", (d) => d.span)
    .style(
      "background-color",
      (d) => bacteriaGroupColors[d.group] || "#e2e3e5",
    )
    .text((d) => d.group);

  const headerRow = thead.append("tr");
  headerRow.append("th").text("");
  headerRow.append("th").text("");
  headerRow
    .selectAll("th.bacterium")
    .data(bacteriaGroupsOrdered)
    .enter()
    .append("th")
    .attr("class", (d) =>
      d.isGroupStart ? "bacterium bacterial-group-start" : "bacterium",
    )
    .style(
      "background-color",
      (d) => bacteriaGroupColors[d.group] || "#f2f2f2",
    )
    .text((d) => d.name)
    .each(function (d) {
      bacteriumHeaderCells[d.name] = d3.select(this);
    })
    .on("mouseover", function (event, d) {
      if (lockedAntibiotic !== null) return;
      const bacterium = d.name;
      d3.select(this).classed("bacterium-name-hover", true);
      const dataCells = dataCellsByBacterium[bacterium];
      if (dataCells)
        dataCells.forEach((cellData) =>
          cellData.cell.classed("highlighted-column", true),
        );
      antibiotics.forEach((entry) => {
        const sens = entry.sensitivities
          ? entry.sensitivities[bacterium]
          : null;
        const abCell = antibioticNameCells[entry.antibiotic];
        if (sens === 0.0)
          abCell.classed("antibiotic-low-sensitivity", true);
        else if (sens === 0.5)
          abCell.classed("antibiotic-intermedium-sensitivity", true);
        else if (sens === 1.0)
          abCell.classed("antibiotic-high-sensitivity", true);
        else if (sens === null)
          abCell.classed("antibiotic-unknown-sensitivity", true);
      });
    })
    .on("mouseout", function (event, d) {
      if (lockedAntibiotic !== null) return;
      const bacterium = d.name;
      d3.select(this).classed("bacterium-name-hover", false);
      const dataCells = dataCellsByBacterium[bacterium];
      if (dataCells)
        dataCells.forEach((cellData) =>
          cellData.cell.classed("highlighted-column", false),
        );
      antibiotics.forEach((entry) => {
        const abCell = antibioticNameCells[entry.antibiotic];
        abCell
          .classed("antibiotic-low-sensitivity", false)
          .classed("antibiotic-intermedium-sensitivity", false)
          .classed("antibiotic-high-sensitivity", false)
          .classed("antibiotic-unknown-sensitivity", false);
      });
    });

  // TBODY
  const tbody = table.append("tbody");
  let previousGroup = null;

  antibiotics.forEach((entry) => {
    const row = tbody.append("tr");
    if (entry.group !== previousGroup) {
      row.classed("antibiotic-group-start", true);
      row
        .append("td")
        .attr("class", "group-name")
        .attr("rowspan", groupCounts[entry.group])
        .style("background-color", groupToColor[entry.group])
        .text(entry.group);
      previousGroup = entry.group;
    }

    const abCell = row
      .append("td")
      .attr("class", "antibiotic-name")
      .style("background-color", groupToColor[entry.group])
      .text(entry.antibiotic)
      .datum(entry.antibiotic)
      .on("mouseover", function () {
        if (lockedAntibiotic !== null) return;
        d3.select(this).classed("antibiotic-name-hover", true);
        // NEW FIX: Apply the class to the CELLS, not the ROW
        d3.select(this.parentNode)
          .selectAll("td.data-cell")
          .classed("highlighted-row", true);
        const sens = entry.sensitivities;
        for (const b in sens) {
          if (bacteriumHeaderCells[b]) {
            if (sens[b] === 0.0)
              bacteriumHeaderCells[b].classed(
                "bacterium-low-sensitivity",
                true,
              );
            else if (sens[b] === 0.5)
              bacteriumHeaderCells[b].classed(
                "bacterium-intermedium-sensitivity",
                true,
              );
            else if (sens[b] === 1.0)
              bacteriumHeaderCells[b].classed(
                "bacterium-high-sensitivity",
                true,
              );
          }
        }
      })
      .on("mouseout", function () {
        if (lockedAntibiotic !== null) return;
        d3.select(this).classed("antibiotic-name-hover", false);
        d3.select(this.parentNode)
          .selectAll("td.data-cell")
          .classed("highlighted-row", false);
        for (const b in entry.sensitivities) {
          if (bacteriumHeaderCells[b]) {
            bacteriumHeaderCells[b]
              .classed("bacterium-low-sensitivity", false)
              .classed("bacterium-intermedium-sensitivity", false)
              .classed("bacterium-high-sensitivity", false);
          }
        }
      })
      .on("click", function (event, antibioticName) {
        event.stopPropagation();
        if (lockedAntibiotic === antibioticName) {
          clearLockedAntibiotic();
          hideAntibioticTooltip();
        } else {
          lockAntibiotic(antibioticName);
          hideAntibioticTooltip();
          const dose = getDoseForAntibiotic(antibioticName);
          if (dose) {
            const ref = this.querySelector(".pill-marker") || this;
            showAntibioticTooltip(ref, dose);
          }
        }
      });

    const dose = getDoseForAntibiotic(entry.antibiotic);
    if (dose) abCell.append("span").attr("class", "pill-marker");
    antibioticNameCells[entry.antibiotic] = abCell;

    bacteriaGroupsOrdered.forEach((bacteriumData) => {
      const bacterium = bacteriumData.name;
      const sensitivity = entry.sensitivities[bacterium];
      const cell = row
        .append("td")
        .attr("class", () => {
          let cls = "data-cell";
          if (bacteriumData.isGroupStart) cls += " bacterial-group-start";
          if (sensitivity === 1.0) cls += " sensitivity-high";
          else if (sensitivity === 0.5) cls += " sensitivity-medium";
          else if (sensitivity === 0.0) cls += " sensitivity-low";
          else cls += " sensitivity-unknown";
          return cls;
        })
        .datum({
          antibiotic: entry.antibiotic,
          bacterium: bacterium,
          sensitivity: sensitivity,
        })
        .text("")
        .on("mouseover", function (e, d) {
          if (lockedAntibiotic !== null) return;

          // 1. Highlight THIS cell
          d3.select(this).classed("data-cell-hover", true);

          // 2. Highlight the Antibiotic Name (Left)
          if (antibioticNameCells[d.antibiotic]) {
            antibioticNameCells[d.antibiotic].classed(
              "antibiotic-name-hover",
              true,
            );
            // REMOVED: The line that added 'highlighted-row' to the parentNode (TR)
          }

          // 3. Highlight the Bacterium Header (Top)
          if (bacteriumHeaderCells[d.bacterium])
            bacteriumHeaderCells[d.bacterium].classed(
              "bacterium-name-hover",
              true,
            );

          // 4. Highlight the Row (Data Cells ONLY)
          d3.select(this.parentNode)
            .selectAll("td.data-cell") // Strictly target cells, not the TR
            .classed("highlighted-row", true);

          // 5. Highlight the Column
          if (dataCellsByBacterium[d.bacterium])
            dataCellsByBacterium[d.bacterium].forEach((c) =>
              c.cell.classed("highlighted-column", true),
            );
        })
        .on("mouseout", function (e, d) {
          if (lockedAntibiotic !== null) return;

          // 1. Un-highlight THIS cell
          d3.select(this).classed("data-cell-hover", false);

          // 2. Un-highlight Antibiotic Name
          if (antibioticNameCells[d.antibiotic]) {
            antibioticNameCells[d.antibiotic].classed(
              "antibiotic-name-hover",
              false,
            );
            // REMOVED: The line that removed 'highlighted-row' from parentNode (TR)
          }

          // 3. Un-highlight Bacterium Header
          if (bacteriumHeaderCells[d.bacterium])
            bacteriumHeaderCells[d.bacterium].classed(
              "bacterium-name-hover",
              false,
            );

          // 4. Un-highlight Row
          d3.select(this.parentNode)
            .selectAll("td.data-cell")
            .classed("highlighted-row", false);

          // 5. Un-highlight Column
          if (dataCellsByBacterium[d.bacterium])
            dataCellsByBacterium[d.bacterium].forEach((c) =>
              c.cell.classed("highlighted-column", false),
            );
        });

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
  if (selectedDisease && !isDefaultView) {
    const tfoot = table.append("tfoot");

    // A. The Ghost Spacer Row
    const spacerRow = tfoot
      .append("tr")
      .attr("class", "table-spacer-row");
    spacerRow.append("td").attr("colspan", 2 + bacteria.length);

    // B. The Axis Row
    const prevalenceRow = tfoot
      .append("tr")
      .attr("class", "prevalence-row");

    // Axis Label
    prevalenceRow
      .append("td")
      .attr("class", "prevalence-label")
      .attr("colspan", 2)
      .text("Prävalenz");

    // Axis Data Points
    bacteriaGroupsOrdered.forEach((bacteriumData, index) => {
      const bacterium = bacteriumData.name;
      const rawVal = prevalenceData[bacterium] || 0;
      const absolutePercentage = rawVal * 100;

      let displayString = Math.round(absolutePercentage) + "%";
      if (absolutePercentage > 0 && absolutePercentage < 1)
        displayString = "<1%";
      if (absolutePercentage === 0) displayString = "-";

      const cell = prevalenceRow
        .append("td")
        .attr("class", "prevalence-cell")
        .text(displayString);

      // --- THE START TICK (Bulletproof) ---
      if (index === 0) {
        cell.append("div").attr("class", "left-tick");
      }
    });
  }

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".antibiotic-name")) {
      clearLockedAntibiotic();
      hideAntibioticTooltip();
    }
  });

  updateRecommendationsHighlighting();
  autoAdjustZoom();
}
