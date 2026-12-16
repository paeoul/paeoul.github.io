// ABS – disease selector and data loading.

function initializeDiseaseSelector(config) {
  const diseases = Object.keys(config);
  const diseaseSelector = d3.select("#disease-selector");

  // Add a default option to prompt user selection
  diseaseSelector
    .append("option")
    .attr("value", "")
    .attr("selected", true)
    .text("keine gewählt");

  diseaseSelector
    .selectAll("option.disease-option")
    .data(diseases)
    .enter()
    .append("option")
    .attr("class", "disease-option")
    .attr("value", (d) => d)
    .text((d) => d);

  initThreeWayToggle();
  document.getElementById("three-way-toggle-container").style.display =
    "block";

  // Load initial data without a specific disease (Immediate load for first time)
  loadDefaultData(false);
  updateFilterModeOptions();

  // Add event listener for disease selection
  diseaseSelector.on("change", function () {
    const newDisease = d3.select(this).property("value");

    // START FADE OUT IMMEDIATELY ON DISEASE CHANGE
    const container = d3.select("#table-container");
    container.classed("fade-out", true);

    // SHORT TIMEOUT TO ALLOW FADE TO START BEFORE DATA FETCH
    setTimeout(() => {
      selectedDisease = newDisease;
      if (selectedDisease === "") {
        selectedDisease = null;
      }
      // Update header
      updateHeader();

      if (selectedDisease === null) {
        // Pass true to indicate we want to animate the transition
        loadDefaultData(true);
        updateFilterModeOptions();
      } else {
        loadDiseaseData(selectedDisease, true);
        updateFilterModeOptions();
      }
    }, 50);
  });
}

// =================================================================
//  NEW TRANSITION HELPER (Only used for Disease Switching now)
// =================================================================
function performUpdateWithFade(updateCallback) {
  const container = d3.select("#table-container");

  // 1. Fade Out
  container.classed("fade-out", true);

  // 2. Wait for fade (300ms matches CSS), then Update & Zoom, then Fade In
  setTimeout(() => {
    updateCallback();
    container.classed("fade-out", false);
  }, 300);
}

function loadDefaultData(animate) {
  currentSeverityImage = null;

  const dataPromise = Promise.all([
    d3.json("./abs/data/antibiotics_data.json"),
    d3.json("./abs/data/default_prevalence.json"),
    d3.json("./abs/data/default_focus_antibiotics.json"),
  ]);

  dataPromise.then(function ([
    loadedAntibioticsData,
    loadedPrevalenceData,
    loadedFocusAntibioticsData,
  ]) {
    const updateLogic = () => {
      antibioticsData = loadedAntibioticsData;
      diseasePrevalenceData = loadedPrevalenceData;
      focusAntibioticsData = loadedFocusAntibioticsData;

      selectedSeverityLevel = null;
      severityLevels = [];
      penicillinAllergy = false;

      d3.select("#severity-container").style("display", "none");
      d3.select("#allergy-toggle-container").classed("visible", false);
      updateRightSidebar(null);

      d3.select("#penicillin-toggle").property("checked", false);
      d3.select("#blactam-toggle").property("checked", false);

      init(); // Builds table and zooms
    };

    if (animate) {
      // We are already faded out from the change listener, just run logic and fade in
      setTimeout(() => {
        updateLogic();
        d3.select("#table-container").classed("fade-out", false);
      }, 300);
    } else {
      // Immediate load (first run)
      updateLogic();
    }
  });
}

function loadDiseaseData(disease, animate) {
  const diseaseSettings = diseaseConfig[disease];
  currentSeverityImage = diseaseSettings.severityImage || null;

  const dataPromise = Promise.all([
    d3.json(diseaseSettings.dataFile),
    d3.json(diseaseSettings.prevalenceFile),
    d3.json(diseaseSettings.recommendationsFile),
    d3.json(diseaseSettings.focusAntibioticsFile),
    d3.json(diseaseSettings.highFocusAntibioticsFile),
    d3.json(diseaseSettings.severityInfoFile),
  ]);

  dataPromise.then(function ([
    loadedAntibioticsData,
    loadedPrevalenceData,
    loadedRecommendationsData,
    loadedFocusAntibioticsData,
    loadedHighFocusAntibioticsData,
    loadedSeverityInfoData,
  ]) {
    const updateLogic = () => {
      antibioticsData = loadedAntibioticsData;
      diseasePrevalenceData = loadedPrevalenceData;
      recommendationsData = loadedRecommendationsData;
      focusAntibioticsData = loadedFocusAntibioticsData;
      highFocusAntibioticsData = loadedHighFocusAntibioticsData;
      severityInfoData = loadedSeverityInfoData;

      severityLevels = diseaseSettings.severityLevels;
      selectedSeverityLevel = null;
      penicillinAllergy = false;
      bLactamAllergy = false; // NEW: Explicitly reset variable

      updateRightSidebar(null);

      // NEW: RESET DOM ELEMENTS (Crucial for UI sync)
      d3.select("#penicillin-toggle").property("checked", false);
      d3.select("#blactam-toggle").property("checked", false);
      d3.select("#severity-container").style("display", "flex");
      createSeverityButtons();

      init(); // Builds table and zooms
    };

    if (animate) {
      setTimeout(() => {
        updateLogic();
        d3.select("#table-container").classed("fade-out", false);
      }, 300);
    } else {
      updateLogic();
    }
  });
}
