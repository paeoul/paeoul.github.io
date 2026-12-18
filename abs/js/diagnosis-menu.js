// ABS – diagnosis switcher: the title opens a list of all diagnoses.

const OVERVIEW_LABEL = "Übersicht: alle Erreger";

function getDiagnosisOptions() {
  return [...document.querySelectorAll("#diagnosis-menu .diagnosis-option")];
}

// Renders the list once; entry 0 is the overview.
function buildDiagnosisMenu(config) {
  const menu = document.getElementById("diagnosis-menu");
  const entries = [
    { value: "", label: OVERVIEW_LABEL },
    ...Object.keys(config).map((name) => ({ value: name, label: name })),
  ];

  menu.replaceChildren();
  entries.forEach((entry, index) => {
    const option = createElement("button", "diagnosis-option");
    option.type = "button";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.dataset.disease = entry.value;
    option.appendChild(createElement("span", "diagnosis-name", entry.label));
    menu.appendChild(option);
    if (index === 0) menu.appendChild(createElement("div", "diagnosis-divider"));
  });

  // Invisible copies of every name keep the select as wide as the longest one.
  const value = document.querySelector(".switcher-value");
  value.querySelectorAll(".switcher-ghost").forEach((ghost) => ghost.remove());
  entries.forEach((entry) => {
    const ghost = createElement("span", "switcher-ghost", entry.label);
    ghost.setAttribute("aria-hidden", "true");
    value.appendChild(ghost);
  });
}

function markActiveDiagnosis(disease) {
  getDiagnosisOptions().forEach((option) => {
    option.setAttribute("aria-selected", String(option.dataset.disease === (disease || "")));
  });
}

function isDiagnosisMenuOpen() {
  return !document.getElementById("diagnosis-menu").hidden;
}

function openDiagnosisMenu() {
  document.getElementById("diagnosis-menu").hidden = false;
  document.getElementById("diagnosis-button").setAttribute("aria-expanded", "true");
  hideAntibioticTooltip();
  hideSourcePopover();
  const options = getDiagnosisOptions();
  const selected = options.find((o) => o.getAttribute("aria-selected") === "true");
  (selected || options[0])?.focus();
}

function closeDiagnosisMenu(returnFocus = false) {
  if (!isDiagnosisMenuOpen()) return;
  document.getElementById("diagnosis-menu").hidden = true;
  const button = document.getElementById("diagnosis-button");
  button.setAttribute("aria-expanded", "false");
  if (returnFocus) button.focus();
}

function toggleDiagnosisMenu() {
  if (isDiagnosisMenuOpen()) closeDiagnosisMenu(true);
  else openDiagnosisMenu();
}

// Keys inside the open list; handled keys stay away from the global shortcuts.
function handleDiagnosisMenuKey(event) {
  const options = getDiagnosisOptions();
  const current = options.indexOf(document.activeElement);
  let target = null;

  if (event.key === "ArrowDown") target = (current + 1) % options.length;
  else if (event.key === "ArrowUp") target = (current > 0 ? current : options.length) - 1;
  else if (event.key === "Home") target = 0;
  else if (event.key === "End") target = options.length - 1;
  else if (event.key === "Escape") closeDiagnosisMenu(true);
  else if (event.key === "Tab") {
    closeDiagnosisMenu();
    return; // keep the normal focus move
  } else if (/^[0-9]$/.test(event.key)) {
    options[Number(event.key)]?.click();
  } else return;

  event.preventDefault();
  event.stopPropagation();
  if (target !== null) options[target]?.focus();
}

// Bound once from main.js.
function bindDiagnosisMenu() {
  const button = document.getElementById("diagnosis-button");
  const menu = document.getElementById("diagnosis-menu");

  button.addEventListener("click", toggleDiagnosisMenu);

  // Also reached by the digit shortcuts while the list is closed.
  menu.addEventListener("click", (event) => {
    const option = event.target.closest(".diagnosis-option");
    if (!option) return;
    closeDiagnosisMenu(true);
    switchDisease(option.dataset.disease || null);
  });

  menu.addEventListener("keydown", handleDiagnosisMenuKey);
  // A click on the divider or padding keeps focus, and so the keys, in the list.
  menu.tabIndex = -1;

  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".title-block")) closeDiagnosisMenu();
  });
  // Focus moved elsewhere by keyboard, e.g. Cmd/Ctrl+K to the search.
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest(".title-block")) closeDiagnosisMenu();
  });
}
