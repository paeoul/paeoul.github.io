// ABS – severity buttons, therapy panel, spotlight, header and image modal.

const SEVERITY_KEYS = ["Q", "W", "E"];

const RECOMMENDATION_TIERS = [
  { key: "primary_recommendation", tier: "primary", badge: "★", label: "Leitlinienempfehlung" },
  { key: "secondary_recommendation", tier: "secondary", badge: "A1", label: "1. Alternative" },
  { key: "tertiary_recommendation", tier: "tertiary", badge: "A2", label: "2. Alternative" },
];

function createSeverityButtons() {
  hideVariantInfo(); // its chip is about to be replaced
  const container = d3.select("#severity-container");
  container.html("");

  // 1. Create the Header Row Container
  const headerRow = container
    .append("div")
    .attr("class", "severity-header-row");

  // 2. Add the Header: "EINTEILUNG"
  headerRow
    .append("h3")
    .attr("class", "sidebar-section-header")
    .text("Einteilung");

  // 3. Add the Link: "(i) Info" (Only if image exists)
  if (currentSeverityImage) {
    headerRow
      .append("button")
      .attr("type", "button")
      .attr("id", "einteilung-link")
      .attr("class", "einteilung-link")
      .html("<span class='info-icon-small'>i</span> Info")
      .on("click", openSeverityImage);
  }

  // One group per level: its button, plus the options that unfold under it
  const groups = container
    .selectAll(".severity-group")
    .data(severityLevels)
    .enter()
    .append("div")
    .attr("class", "severity-group");

  groups
    .append("button")
    .attr("type", "button")
    .attr("class", "severity-button")
    .attr("aria-pressed", "false")
    .on("click", (event, d) => selectSeverity(d))
    .append("span")
    .text((d) => d);

  groups.each(function (level) {
    const variants = severityVariants[level] || [];
    if (!variants.length) return;
    const rows = d3
      .select(this)
      .append("div")
      .attr("class", "severity-variants")
      .selectAll(".severity-variant-row")
      .data(variants.map((variant) => ({ ...variant, level })))
      .enter()
      .append("div")
      .attr("class", "severity-variant-row");

    rows
      .append("button")
      .attr("type", "button")
      .attr("class", "severity-variant-button")
      .attr("aria-pressed", "false")
      .on("click", (event, d) => selectVariant(d.key))
      .append("span")
      .text((d) => d.label);

    // The (i) is a sibling of the option, never inside it: a click on it only explains.
    rows
      .filter((d) => d.info && variantInfoData[d.info])
      .append("button")
      .attr("type", "button")
      .attr("class", "variant-info-chip")
      .attr("data-info", (d) => d.info)
      .attr("aria-haspopup", "dialog")
      .attr("aria-expanded", "false")
      .attr("aria-controls", "info-popover")
      .attr("aria-label", (d) => `Erläuterung: ${variantInfoData[d.info].title}`)
      .text("i");
  });
}

// Selects a patient group; selecting the active one again clears it.
// Any change of group also returns to its first option ("default").
function selectSeverity(level) {
  hideVariantInfo();
  selectedSeverityLevel = selectedSeverityLevel === level ? null : level;
  selectedVariant = "default";
  syncSeveritySelection();
  refreshRecommendations();
  fitTable();
  if (selectedSeverityLevel) unfoldSidebar();
}

// Selects an option of the open group. Radio-style: one option is always
// active, so a click on the active one changes nothing.
function selectVariant(key) {
  if (!selectedSeverityLevel || key === selectedVariant) return;
  hideVariantInfo();
  selectedVariant = key;
  syncSeveritySelection();
  refreshRecommendations();
  fitTable();
  unfoldSidebar();
}

// Mirrors the selection onto the buttons; the options show only under the open
// group, and only an option of that group can be pressed (every group has a "default").
function syncSeveritySelection() {
  d3.selectAll(".severity-button")
    .classed("pressed", (d) => d === selectedSeverityLevel)
    .attr("aria-pressed", (d) => String(d === selectedSeverityLevel));
  d3.selectAll(".severity-group").classed("open", (d) => d === selectedSeverityLevel);
  d3.selectAll(".severity-variant-button")
    .classed("pressed", isVariantPressed)
    .attr("aria-pressed", (d) => String(isVariantPressed(d)));
}

function isVariantPressed(option) {
  return option.level === selectedSeverityLevel && option.key === selectedVariant;
}

// The column the pressed option singles out (see "emphasis" in disease_config.json),
// or null. Shared by the column widths and the frame / footer marker.
function getActiveEmphasis() {
  if (!selectedSeverityLevel || !hasPrevalenceView()) return null;
  const option = (severityVariants[selectedSeverityLevel] || []).find(
    (variant) => variant.key === selectedVariant,
  );
  const emphasis = option && option.emphasis;
  return emphasis && bacteriumHeaderCells[emphasis.bacterium] ? emphasis : null;
}

// True when the open disease has any option with an emphasis (reserves the footer height).
function diseaseHasEmphasis() {
  return Object.values(severityVariants).some((variants) =>
    variants.some((variant) => variant.emphasis),
  );
}

// Replays the reveal; the forced reflow lets the same animation start again.
function unfoldSidebar() {
  const content = document.getElementById("sidebar-main");
  content.classList.remove("unfold");
  void content.offsetWidth;
  content.classList.add("unfold");
}

// One entry point after any change of severity, allergy or table content.
function refreshRecommendations() {
  updateRecommendationsHighlighting();
  applyColumnEmphasis();
  updateRightSidebar(selectedSeverityLevel);
  applySpotlight();
  renderFocus(); // a pinned β-lactam gains or loses its partner row
}

function applySpotlight() {
  const table = document.querySelector("#table-container table");
  const button = document.getElementById("spotlight-btn");
  if (!table) return;

  let marked = 0;
  table.querySelectorAll("tbody tr").forEach((row) => {
    const isMarked = !!row.querySelector(
      ".primary-recommendation, .secondary-recommendation, .tertiary-recommendation, .addon-recommendation",
    );
    row.classList.toggle("is-recommended", isMarked);
    if (isMarked) marked += 1;
  });

  // Never dim the whole matrix when nothing is marked.
  table.classList.toggle("spotlight", spotlightEnabled && marked > 0);
  button.hidden = !selectedSeverityLevel;
  button.setAttribute("aria-pressed", String(spotlightEnabled));
}

function toggleSpotlight() {
  spotlightEnabled = !spotlightEnabled;
  applySpotlight();
}

function updateRightSidebar(severityLevel) {
  const sidebarContent = d3.select("#sidebar-content");
  hideSourcePopover(); // its circle is about to be replaced
  closeDoseChipPopup(); // so is its chip
  resetSourceNumbering();
  sidebarContent.html("");

  if (!severityLevel || !severityInfoData[severityLevel]) {
    const empty = sidebarContent.append("div").attr("class", "guidance-empty");
    empty
      .append("strong")
      .text(selectedDisease ? "Einteilung wählen" : "Diagnose wählen");
    empty
      .append("p")
      .text(
        selectedDisease
          ? "Danach erscheinen hier Leitlinientext, Empfehlung und Dosierung."
          : "Nach Diagnose und Einteilung erscheinen hier Leitlinientext, Empfehlung und Dosierung.",
      );
    return;
  }

  sidebarContent
    .append("div")
    .attr("class", "sidebar-tag")
    .text("Leitlinienempfehlung");

  // An option brings its own guideline text; the default and options without
  // one use the level's text.
  const info =
    (selectedVariant !== "default" && severityInfoData[selectedVariant]) ||
    severityInfoData[severityLevel];

  sidebarContent
    .append("h3")
    .attr("class", "right-sidebar-title")
    .text(info.title);

  const allergyKey = getActiveAllergyKey();
  if (allergyKey !== "no_penicillin_allergy") {
    sidebarContent
      .append("div")
      .attr("class", "allergy-banner")
      .text(
        allergyKey === "penicillin_allergy"
          ? "Allergie-Filter aktiv: Penicillin"
          : "Allergie-Filter aktiv: ß-Lactam",
      );
  }

  // Trailing line breaks would push the source circle onto an empty line.
  const guidelineText = sidebarContent
    .append("div")
    .attr("class", "right-sidebar-content")
    .html(info.content.replace(/(?:\s*<br\s*\/?>)+\s*$/i, ""));
  renderSourceMarkers(guidelineText.node(), "guideline");

  renderRecommendationTiers(sidebarContent.node());
  const shownAntibiotics = [
    ...sidebarContent.node().querySelectorAll(".rx-item"),
  ].map((item) => item.dataset.antibiotic);
  renderSourceRow(sidebarContent.node(), "dosing", shownAntibiotics);
  markPinnedEntry();

  if (info.image) {
    sidebarContent
      .append("img")
      .attr("src", info.image)
      .attr("alt", info.title)
      .attr("class", "right-sidebar-image");
  }

  if (info.table) {
    const table = sidebarContent
      .append("table")
      .attr("class", "right-sidebar-table");
    const thead = table.append("thead");
    const headerRow = thead.append("tr");
    headerRow
      .selectAll("th")
      .data(info.table.headers)
      .enter()
      .append("th")
      .text((d) => d);

    const tbody = table.append("tbody");
    info.table.rows.forEach((rowData) => {
      const row = tbody.append("tr");
      row
        .selectAll("td")
        .data(rowData)
        .enter()
        .append("td")
        .text((d) => d);
    });
  }
}

// Lists exactly the three tiers the matrix highlights, with the stored dosing.
function renderRecommendationTiers(parent) {
  const recommendations = getActiveRecommendations();
  if (!recommendations) return;

  const wrapper = createElement("section", "rx-list");
  parent.appendChild(wrapper);

  let total = 0;
  RECOMMENDATION_TIERS.forEach(({ key, tier, badge, label }) => {
    const names = (recommendations[key] || []).filter(Boolean);
    if (!names.length) return;
    total += names.length;

    const group = createElement("div", `rx-tier tier-${tier}`);
    const heading = createElement("div", "rx-tier-head");
    heading.append(
      createElement("span", "rx-badge", badge),
      createElement("span", "", label),
    );
    group.appendChild(heading);
    names.forEach((name) => group.appendChild(createRecommendationItem(name)));
    if (tier === "primary") total += appendAddon(group, recommendations);
    wrapper.appendChild(group);
  });

  if (!total) {
    wrapper.appendChild(
      createElement(
        "p",
        "rx-none",
        "Für diese Auswahl ist keine Substanz hinterlegt.",
      ),
    );
  }
}

// Combination partner inside the primary group; its badge matches the matrix.
function appendAddon(group, recommendations) {
  const names = (recommendations.primary_recommendation_addon || []).filter(Boolean);
  if (!names.length) return 0;

  const required = isAddonRequired(recommendations);
  // The drug class of the partner comes from the data; CAP's macrolide is the default.
  const partner = `Kombination mit ${recommendations.primary_recommendation_addon_class || "Makrolid"}`;
  // Junction between the alternatives and the partner: the square badge sits
  // on the tier rail (it doubles as the matrix legend), a rule runs to the edge.
  const junction = createElement(
    "div",
    `rx-junction ${required ? "is-required" : "is-optional"}`,
  );
  junction.append(
    createElement("span", "rx-badge", required ? "+" : "±"),
    createElement("span", "rx-junction-label", required ? partner : `ggf. ${partner}`),
  );
  group.appendChild(junction);

  const box = createElement(
    "div",
    `rx-addon ${required ? "is-required" : "is-optional"}`,
  );
  names.forEach((name) => box.appendChild(createRecommendationItem(name)));
  group.appendChild(box);
  return names.length;
}

// One drug row: the name pins it in the matrix, the Dosis chip opens its dose.
// Two sibling buttons (never nested); the name button's ::after covers the row.
function createRecommendationItem(antibiotic) {
  const item = createElement("div", "rx-item");
  item.dataset.antibiotic = antibiotic;

  const pin = createElement("button", "rx-pin");
  pin.type = "button";
  pin.setAttribute("aria-pressed", "false");
  pin.appendChild(createElement("span", "rx-name", antibiotic));

  const title = createElement("div", "rx-title");
  title.appendChild(pin);

  const inData = Object.values(antibioticsData).some((g) => g[antibiotic]);
  if (!inData) {
    item.classList.add("is-disabled");
    pin.disabled = true;
    title.appendChild(createElement("span", "rx-flag", "nicht in Tabelle"));
  }

  const head = createElement("div", "rx-head");
  head.appendChild(title);
  item.appendChild(head);

  // Every row has the chip; a drug without a stored dose opens a note instead.
  const chip = createElement("button", "rx-dose-chip", "Dosis");
  chip.type = "button";
  chip.dataset.antibiotic = antibiotic;
  chip.setAttribute("aria-haspopup", "dialog");
  chip.setAttribute("aria-expanded", "false");
  chip.setAttribute("aria-controls", "antibiotic-tooltip");
  chip.setAttribute("aria-label", `Dosierung ${antibiotic}`);
  head.appendChild(chip);
  return item;
}

// Keeps the panel entry of a pinned antibiotic marked, also after a re-render.
// A required partner (CAP schwer) is marked alongside, but is not "pressed".
function markPinnedEntry() {
  const partners = getPinnedPartners();
  document.querySelectorAll("#sidebar-content .rx-item").forEach((item) => {
    const antibiotic = item.dataset.antibiotic;
    const pinned = isSameFocus(pinnedFocus, { antibiotic });
    item.classList.toggle("is-pinned", pinned || partners.includes(antibiotic));
    item.querySelector(".rx-pin").setAttribute("aria-pressed", String(pinned));
  });
}

// Clicking a drug name pins it in the matrix (again releases it). The Dosis
// chip only opens the dose and leaves the matrix selection alone.
function bindTherapyPanel() {
  document.getElementById("sidebar-content").addEventListener("click", (event) => {
    const chip = event.target.closest(".rx-dose-chip");
    if (chip) {
      toggleDoseChip(chip);
      return;
    }
    const pin = event.target.closest(".rx-pin");
    if (!pin) return;
    const antibiotic = pin.closest(".rx-item").dataset.antibiotic;
    if (isSameFocus(pinnedFocus, { antibiotic })) clearPin();
    else showAntibioticInMatrix(antibiotic);
  });

  // The popup is fixed to the screen, so it would drift away from its chip.
  document
    .getElementById("right-sidebar")
    .addEventListener("scroll", closeDoseChipPopup, { passive: true });
  window.addEventListener("resize", closeDoseChipPopup);

  // A click anywhere outside the pin's own field releases it: the matrix (it
  // manages its pin itself), the dose popup and the pinned row with its Dosis
  // chip stay. Capture phase, so the pin ends before the click's own handler
  // runs and can set a new one (another drug, a search result).
  document.addEventListener(
    "click",
    (event) => {
      if (!pinnedFocus) return;
      if (event.target.closest("#table-container, #antibiotic-tooltip, .rx-item.is-pinned")) {
        return;
      }
      clearPin();
    },
    true,
  );
}

function showAntibioticInMatrix(antibiotic) {
  if (!antibioticNameCells[antibiotic]) setFilterMode(0);
  if (!antibioticNameCells[antibiotic]) return;
  pinFocus({ antibiotic });
  revealInMatrix(pinnedFocus);
}

function openSeverityImage() {
  if (!currentSeverityImage) return;
  hideAntibioticTooltip();
  hideSourcePopover();
  document.getElementById("modal-image").src = currentSeverityImage;
  document.getElementById("caption").textContent = "Einteilung";
  document.getElementById("image-modal").style.display = "flex";
}

function closeSeverityImage() {
  document.getElementById("image-modal").style.display = "none";
}

function isSeverityImageOpen() {
  return document.getElementById("image-modal").style.display === "flex";
}

function bindImageModal() {
  document.getElementById("image-modal").addEventListener("click", (event) => {
    // Backdrop, caption or close button; a click on the image keeps it open.
    if (!event.target.closest(".modal-content")) closeSeverityImage();
  });
}

function updateHeader() {
  document.getElementById("dynamic-header").textContent = selectedDisease || OVERVIEW_LABEL;
  document.getElementById("diagnosis-label").textContent = selectedDisease
    ? "Diagnose"
    : "Diagnose wählen";
}
