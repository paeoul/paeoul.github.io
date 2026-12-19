// ABS – dosing lookup and three-way filter toggle.

// Helper function to retrieve dose
function getDoseForAntibiotic(antibioticName) {
  const doseInfo = antibioticDosingData[antibioticName];
  if (!doseInfo) {
    // No entry for this antibiotic => no tooltip
    return null;
  }

  // If no disease is selected, use default (if available)
  if (!selectedDisease) {
    return doseInfo.default || null;
  }

  // Otherwise, we have a disease; only show if there's disease-specific dosing
  return doseInfo[selectedDisease] || null;
}

// Popup content for a drug without a stored dose (same layout as a stored dose).
function missingDoseHtml(antibioticName) {
  const name = document.createElement("span");
  name.className = "antibiotic-dosing-name";
  name.textContent = antibioticName;
  return `${name.outerHTML}<br/><span class='dose-missing'>keine Dosierung hinterlegt</span>`;
}

function initThreeWayToggle() {
  const radioButtons = document.querySelectorAll(
    '.three-way-toggle input[type="radio"]',
  );
  radioButtons.forEach((rb) => {
    rb.addEventListener("change", function () {
      filterMode = parseInt(this.value, 10); // 0, 1, or 2
      // INSTANT CHANGE: No Fade
      createTable();
    });
  });
}

function setFilterMode(mode) {
  const radio = document.getElementById("filterMode" + mode);
  if (!radio) return;
  radio.checked = true;
  filterMode = mode;
  createTable();
}

// Keyboard: Alle -> Fokus -> Empfehlung (the last one only with a diagnosis)
function cycleFilterMode() {
  const modeCount = selectedDisease ? 3 : 2;
  setFilterMode((filterMode + 1) % modeCount);
}

function updateFilterModeOptions() {
  const highFocusRadio = document.getElementById("filterMode2");
  const highFocusLabel = document.querySelector(
    'label[for="filterMode2"]',
  );

  if (!selectedDisease) {
    // Hide the third radio if no disease
    highFocusRadio.style.display = "none";
    highFocusLabel.style.display = "none";

    // If the user had it selected before, revert to "Alle" or "Fokus"
    if (filterMode === 2) {
      filterMode = 1; // e.g. reset to "Alle"
      document.getElementById("filterMode1").checked = true;
    }
  } else {
    // Show the third radio
    highFocusRadio.style.display = "";
    highFocusLabel.style.display = "flex";
    filterMode = 2;
    document.getElementById("filterMode2").checked = true;
  }
}
