// ABS – bootstrap (loaded last).

let toastTimer;

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 6000);
}

// The source files only add citations; the tool still works without them.
function loadOptionalJson(path) {
  return d3.json(path).catch((error) => {
    console.warn(`${path} could not be loaded; no source markers will show.`, error);
    return {};
  });
}

// Static listeners are bound exactly once.
bindMatrixEvents();
bindAllergyToggles();
bindTherapyPanel();
bindSources();
bindVariantInfo();
bindImageModal();
bindZoomControls();
bindSearch();
bindDiagnosisMenu();
bindKeyboard();
observeMatrixSize();

// Load disease_config, antibiotic_dosing and the source files together
Promise.all([
  d3.json("./abs/data/disease_config.json"),
  d3.json("./abs/data/antibiotic_dosing.json"),
  loadOptionalJson("./abs/data/sources.json"),
  loadOptionalJson("./abs/data/source_map.json"),
])
  .then(function ([config, dosingData, sources, sourceMap]) {
    diseaseConfig = config;
    antibioticDosingData = dosingData; // global variable
    sourcesData = sources;
    sourceMapData = sourceMap;
    initializeDiseaseSelector(config);
  })
  .catch(function (error) {
    console.error(error);
    showToast("Daten konnten nicht geladen werden. Bitte Seite neu laden.");
  });
