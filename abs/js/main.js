// ABS – bootstrap (loaded last).

// Load disease_config and antibiotic_dosing together
Promise.all([
  d3.json("./abs/data/disease_config.json"),
  d3.json("./abs/data/antibiotic_dosing.json"),
]).then(function ([config, dosingData]) {
  diseaseConfig = config;
  antibioticDosingData = dosingData; // global variable
  initializeDiseaseSelector(config);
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

  // --- DEBOUNCED RESIZE ---
  let resizeTimeout;
  window.addEventListener("resize", function () {
    // 1. Stop execution while user is still dragging
    clearTimeout(resizeTimeout);

    // 2. Wait for 100ms of "silence" then rebuild
    resizeTimeout = setTimeout(function () {
      createTable(); // Rebuilds table for new width & restores lock
    }, 0);
  });
});
