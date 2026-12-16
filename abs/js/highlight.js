// ABS – antibiotic row/column highlighting and click-lock.

function highlightAntibiotic(antibiotic) {
  const antibioticNameCell = antibioticNameCells[antibiotic];
  if (!antibioticNameCell) return;

  // 1. Highlight the Name Cell (Left)
  antibioticNameCell.classed("antibiotic-name-hover", true);

  // 2. Highlight the Data Cells (The Row)
  // FIX: Target the specific cells, NOT the parent TR
  d3.select(antibioticNameCell.node().parentNode)
    .selectAll("td.data-cell")
    .classed("highlighted-row", true);

  // 3. Highlight the Cross-Referencing Headers (Top)
  const entry = findAntibioticEntryByName(antibiotic);
  if (!entry) return;

  const sensitivities = entry.sensitivities;
  for (const bacterium in sensitivities) {
    const val = sensitivities[bacterium];
    if (bacteriumHeaderCells[bacterium]) {
      if (val === 0.0) {
        bacteriumHeaderCells[bacterium].classed(
          "bacterium-low-sensitivity",
          true,
        );
      } else if (val === 0.5) {
        bacteriumHeaderCells[bacterium].classed(
          "bacterium-intermedium-sensitivity",
          true,
        );
      } else if (val === 1.0) {
        bacteriumHeaderCells[bacterium].classed(
          "bacterium-high-sensitivity",
          true,
        );
      }
    }
  }
}

function unhighlightAntibiotic(antibiotic) {
  const antibioticNameCell = antibioticNameCells[antibiotic];
  if (!antibioticNameCell) return;

  // 1. Un-highlight the Name Cell
  antibioticNameCell.classed("antibiotic-name-hover", false);

  // 2. Un-highlight the Data Cells
  // FIX: Target the specific cells, NOT the parent TR
  d3.select(antibioticNameCell.node().parentNode)
    .selectAll("td.data-cell")
    .classed("highlighted-row", false);

  // 3. Un-highlight the Headers
  const entry = findAntibioticEntryByName(antibiotic);
  if (!entry) return;

  const sensitivities = entry.sensitivities;
  for (const bacterium in sensitivities) {
    if (bacteriumHeaderCells[bacterium]) {
      bacteriumHeaderCells[bacterium]
        .classed("bacterium-low-sensitivity", false)
        .classed("bacterium-intermedium-sensitivity", false)
        .classed("bacterium-high-sensitivity", false);
    }
  }
}

function lockAntibiotic(antibiotic) {
  if (lockedAntibiotic && lockedAntibiotic !== antibiotic) {
    unhighlightAntibiotic(lockedAntibiotic);
  }
  lockedAntibiotic = antibiotic;
  highlightAntibiotic(antibiotic);
}

function clearLockedAntibiotic() {
  if (lockedAntibiotic) {
    unhighlightAntibiotic(lockedAntibiotic);
    lockedAntibiotic = null;
  }
}

function findAntibioticEntryByName(antibioticName) {
  return (
    globalAntibioticsList.find((e) => e.antibiotic === antibioticName) ||
    null
  );
}
