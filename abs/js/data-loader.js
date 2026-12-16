// ABS – disease tabs and data loading.

let loadSequence = 0; // only the newest request may update the screen
let requestedDisease;

function initializeDiseaseSelector(config) {
  const entries = [
    { value: "", label: "Übersicht" },
    ...Object.keys(config).map((name) => ({ value: name, label: name })),
  ];

  const tabs = d3
    .select("#disease-tabs")
    .selectAll("button.disease-tab")
    .data(entries)
    .enter()
    .append("button")
    .attr("type", "button")
    .attr("class", "disease-tab")
    .attr("data-disease", (d) => d.value)
    .on("click", (event, d) => switchDisease(d.value || null));

  tabs.append("kbd").text((d, i) => i);
  tabs.append("span").text((d) => d.label);

  initThreeWayToggle();
  document.getElementById("three-way-toggle-container").style.display =
    "block";

  // Load initial data without a specific disease (Immediate load for first time)
  switchDisease(null, false);
}

function markActiveDiseaseTab(disease) {
  document.querySelectorAll(".disease-tab").forEach((tab) => {
    const active = tab.dataset.disease === (disease || "");
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
    if (active) {
      // Keep the active tab visible in the scrollable row on phones.
      const row = tab.parentElement;
      row.scrollTo({
        left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2,
        behavior: "smooth",
      });
    }
  });
}

// Loads a diagnosis (null = overview). Resolves true once it is on screen.
function switchDisease(disease, animate = true) {
  if (disease === requestedDisease) return Promise.resolve(false);
  requestedDisease = disease;
  const sequence = ++loadSequence;
  markActiveDiseaseTab(disease);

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
      markActiveDiseaseTab(selectedDisease);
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
    focusAntibioticsData = loadedFocusAntibioticsData;

    selectedSeverityLevel = null;
    severityLevels = [];
    resetAllergyState();

    d3.select("#severity-container").style("display", "none").html("");
    d3.select("#allergy-toggle-container").classed("visible", false);

    renderDiseaseView();
  });
}

function loadDiseaseData(disease) {
  const diseaseSettings = diseaseConfig[disease];

  return Promise.all([
    d3.json(diseaseSettings.dataFile),
    d3.json(diseaseSettings.prevalenceFile),
    d3.json(diseaseSettings.recommendationsFile),
    d3.json(diseaseSettings.focusAntibioticsFile),
    d3.json(diseaseSettings.highFocusAntibioticsFile),
    d3.json(diseaseSettings.severityInfoFile),
  ]).then(([
    loadedAntibioticsData,
    loadedPrevalenceData,
    loadedRecommendationsData,
    loadedFocusAntibioticsData,
    loadedHighFocusAntibioticsData,
    loadedSeverityInfoData,
  ]) => () => {
    selectedDisease = disease;
    currentSeverityImage = diseaseSettings.severityImage || null;
    antibioticsData = loadedAntibioticsData;
    diseasePrevalenceData = loadedPrevalenceData;
    recommendationsData = loadedRecommendationsData;
    focusAntibioticsData = loadedFocusAntibioticsData;
    highFocusAntibioticsData = loadedHighFocusAntibioticsData;
    severityInfoData = loadedSeverityInfoData;

    severityLevels = diseaseSettings.severityLevels;
    selectedSeverityLevel = null;
    resetAllergyState();

    d3.select("#severity-container").style("display", "flex");
    createSeverityButtons();

    renderDiseaseView();
  });
}
