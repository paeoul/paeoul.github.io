// ABS – bootstrap (loaded last).

let toastTimer;

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), 6000);
}

// Static listeners are bound exactly once.
bindMatrixEvents();
bindAllergyToggles();
bindInspector();
bindTherapyPanel();
bindImageModal();
bindZoomControls();
bindSearch();
bindKeyboard();
observeMatrixSize();

// Load disease_config and antibiotic_dosing together
Promise.all([
  d3.json("./abs/data/disease_config.json"),
  d3.json("./abs/data/antibiotic_dosing.json"),
])
  .then(function ([config, dosingData]) {
    diseaseConfig = config;
    antibioticDosingData = dosingData; // global variable
    initializeDiseaseSelector(config);
  })
  .catch(function (error) {
    console.error(error);
    showToast("Daten konnten nicht geladen werden. Bitte Seite neu laden.");
  });

// /////////////////////////////////////////////////////////////////////////////

document.addEventListener("DOMContentLoaded", function () {
  const diseaseContainer = document.getElementById(
    "disease-selection-container",
  );
  if (diseaseContainer) {
    diseaseContainer.classList.add("animated");
    setTimeout(() => {
      diseaseContainer.classList.remove("animated");
    }, 4000);
  }
});
