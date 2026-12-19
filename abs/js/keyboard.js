// ABS – keyboard shortcuts for presenting (one listener, bound once).

function isHelpOpen() {
  return !document.getElementById("help-overlay").hidden;
}

function setHelpOpen(open) {
  document.getElementById("help-overlay").hidden = !open;
  if (open) {
    hideAntibioticTooltip();
    hideSourcePopover();
    hideVariantInfo();
  }
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

// Esc closes the topmost thing first.
function handleEscape() {
  if (isVariantInfoOpen()) hideVariantInfo(true);
  else if (isSourcePopoverOpen()) hideSourcePopover(true);
  else if (isDiagnosisMenuOpen()) closeDiagnosisMenu(true);
  else if (isHelpOpen()) setHelpOpen(false);
  else if (isSeverityImageOpen()) closeSeverityImage();
  else if (document.getElementById("search-input").value) clearSearch();
  else if (isAntibioticTooltipVisible()) hideAntibioticTooltip();
  else if (pinnedFocus) clearPin();
  else if (selectedSeverityLevel) selectSeverity(selectedSeverityLevel);
}

function toggleAllergy(id) {
  // The toggles only exist on screen once a patient group is selected.
  if (selectedSeverityLevel) document.getElementById(id).click();
}

function handleShortcut(event) {
  const disclaimer = document.getElementById("disclaimer-modal");
  if (getComputedStyle(disclaimer).display !== "none") return;

  const searchInput = document.getElementById("search-input");

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.focus();
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (event.key === "Escape") {
    if (event.target !== searchInput) handleEscape();
    return;
  }
  if (event.target === searchInput) return;
  // The open diagnosis list handles its own keys.
  if (isDiagnosisMenuOpen()) return;

  if (event.key === "?") {
    setHelpOpen(!isHelpOpen());
    return;
  }
  if (isHelpOpen() || isSeverityImageOpen()) return;
  if (event.repeat) return;

  const key = event.key.toLowerCase();

  if (/^[0-9]$/.test(key)) {
    const option = getDiagnosisOptions()[Number(key)];
    if (option) option.click();
  } else if (key === "d") {
    toggleDiagnosisMenu();
  } else if (SEVERITY_KEYS.includes(key.toUpperCase())) {
    const level = severityLevels[SEVERITY_KEYS.indexOf(key.toUpperCase())];
    if (selectedDisease && level) selectSeverity(level);
  } else if (key === "/") {
    event.preventDefault();
    searchInput.focus();
  } else if (key === "p") toggleAllergy("penicillin-toggle");
  else if (key === "b") toggleAllergy("blactam-toggle");
  else if (key === "a") cycleFilterMode();
  else if (key === "h") toggleSpotlight();
  else if (key === "i") openSeverityImage();
  else if (key === "f") toggleFullscreen();
  else if (key === "+") changeZoom(0.1);
  else if (key === "-") changeZoom(-0.1);
}

function bindKeyboard() {
  document.addEventListener("keydown", handleShortcut);

  document.getElementById("help-btn").addEventListener("click", () => setHelpOpen(true));
  document.getElementById("help-overlay").addEventListener("click", (event) => {
    if (!event.target.closest(".help-card") || event.target.closest("#help-close")) {
      setHelpOpen(false);
    }
  });

  const fullscreenButton = document.getElementById("fullscreen-btn");
  if (document.documentElement.requestFullscreen) {
    fullscreenButton.addEventListener("click", toggleFullscreen);
  } else {
    fullscreenButton.hidden = true; // e.g. iPhone Safari
  }

  document.getElementById("spotlight-btn").addEventListener("click", toggleSpotlight);
}
