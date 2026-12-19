// ABS – diagnosis selection and data loading.

let loadSequence = 0; // only the newest request may update the screen
let requestedDisease;

function initializeDiseaseSelector(config) {
  buildDiagnosisMenu(config);

  initThreeWayToggle();
  document.getElementById("three-way-toggle-container").style.display =
    "block";

  // Load initial data without a specific disease (Immediate load for first time)
  switchDisease(null, false);
}

// Loads a diagnosis (null = overview). Resolves true once it is on screen.
function switchDisease(disease, animate = true) {
  if (disease === requestedDisease) return Promise.resolve(false);
  requestedDisease = disease;
  const sequence = ++loadSequence;
  markActiveDiagnosis(disease);

  const container = d3.select("#table-container");
  if (animate) container.classed("fade-out", true);

  const request = disease ? loadDiseaseData(disease) : loadDefaultData();
  const fade = new Promise((resolve) => setTimeout(resolve, animate ? 180 : 0));

  return Promise.all([request, fade])
    .then(([apply]) => {
      if (sequence !== loadSequence) return false;
      apply();
      container.classed("fade-out", false);
      return true;
    })
    .catch((error) => {
      if (sequence !== loadSequence) return false;
      console.error(error);
      showToast("Daten konnten nicht geladen werden. Bitte erneut versuchen.");
      requestedDisease = selectedDisease;
      markActiveDiagnosis(selectedDisease);
      container.classed("fade-out", false);
      return false;
    });
}

function resetAllergyState() {
  penicillinAllergy = false;
  bLactamAllergy = false;
  d3.select("#penicillin-toggle").property("checked", false);
  d3.select("#blactam-toggle").property("checked", false);
}

// Draws the view after the data of a diagnosis (or the overview) has been set.
function renderDiseaseView() {
  document.body.dataset.mode = selectedDisease ? "disease" : "overview";
  pinnedFocus = null;
  userZoom = null;
  clearSearch();
  updateHeader();
  updateFilterModeOptions();
  createTable();
  const container = document.getElementById("table-container");
  container.scrollTop = 0;
  container.scrollLeft = 0;
}

// Both loaders fetch first and return a function that applies everything at once.
function loadDefaultData() {
  return Promise.all([
    d3.json("./abs/data/antibiotics_data.json"),
    d3.json("./abs/data/default_prevalence.json"),
    d3.json("./abs/data/default_focus_antibiotics.json"),
  ]).then(([loadedAntibioticsData, loadedPrevalenceData, loadedFocusAntibioticsData]) => () => {
    selectedDisease = null;
    currentSeverityImage = null;
    antibioticsData = loadedAntibioticsData;
    diseasePrevalenceData = loadedPrevalenceData;
    prevalenceDisplayData = {};
    prevalenceBasis = null;
    focusAntibioticsData = loadedFocusAntibioticsData;

    selectedSeverityLevel = null;
    selectedVariant = "default";
    severityLevels = [];
    severityVariants = {};
    variantInfoData = {};
    resetAllergyState();

    hideVariantInfo();
    d3.select("#severity-container").style("display", "none").html("");
    d3.select("#allergy-toggle-container").classed("visible", false);

    renderDiseaseView();
  });
}

// The explanations are optional: without them the options simply show no (i).
function loadVariantInfo(path) {
  if (!path) return Promise.resolve({});
  return d3.json(path).catch((error) => {
    console.warn(`${path} could not be loaded; no (i) will show on the options.`, error);
    return {};
  });
}

// The display labels are optional: without them the row falls back to the rounded raw value.
function loadPrevalenceDisplay(path) {
  if (!path) return Promise.resolve({});
  return d3.json(path).catch((error) => {
    console.warn(`${path} could not be loaded; Häufigkeit falls back to the raw values.`, error);
    return {};
  });
}

function loadDiseaseData(disease) {
  const diseaseSettings = diseaseConfig[disease];

  return Promise.all([
    d3.json(diseaseSettings.dataFile),
    d3.json(diseaseSettings.prevalenceFile),
    loadPrevalenceDisplay(diseaseSettings.prevalenceDisplayFile),
    d3.json(diseaseSettings.recommendationsFile),
    d3.json(diseaseSettings.focusAntibioticsFile),
    d3.json(diseaseSettings.highFocusAntibioticsFile),
    d3.json(diseaseSettings.severityInfoFile),
    loadVariantInfo(diseaseSettings.variantInfoFile),
  ]).then(([
    loadedAntibioticsData,
    loadedPrevalenceData,
    loadedPrevalenceDisplayData,
    loadedRecommendationsData,
    loadedFocusAntibioticsData,
    loadedHighFocusAntibioticsData,
    loadedSeverityInfoData,
    loadedVariantInfoData,
  ]) => () => {
    selectedDisease = disease;
    currentSeverityImage = diseaseSettings.severityImage || null;
    antibioticsData = loadedAntibioticsData;
    diseasePrevalenceData = loadedPrevalenceData;
    prevalenceDisplayData = loadedPrevalenceDisplayData;
    prevalenceBasis = diseaseSettings.prevalenceBasis || null;
    recommendationsData = loadedRecommendationsData;
    focusAntibioticsData = loadedFocusAntibioticsData;
    highFocusAntibioticsData = loadedHighFocusAntibioticsData;
    severityInfoData = loadedSeverityInfoData;
    variantInfoData = loadedVariantInfoData;

    severityLevels = diseaseSettings.severityLevels;
    severityVariants = diseaseSettings.severityVariants || {};
    selectedSeverityLevel = null;
    selectedVariant = "default";
    resetAllergyState();

    d3.select("#severity-container").style("display", "flex");
    createSeverityButtons();

    renderDiseaseView();
  });
}
