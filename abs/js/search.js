// ABS – instant search for pathogens and antibiotics.

let searchResults = [];
let searchActiveIndex = 0; // -1 = no result selected (mouse left the list)

function normalizeSearchText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ß]+/g, " ")
    .trim();
}

// Every typed word must start a word of the name: "e coli", "pip taz", "mrsa".
function matchesSearch(name, query) {
  const words = normalizeSearchText(name).split(" ");
  return query.split(" ").every((token) => words.some((w) => w.startsWith(token)));
}

function getSearchQuery() {
  return normalizeSearchText(document.getElementById("search-input").value);
}

// All names of the loaded data set, flagged if the current view hides them.
function findSearchMatches(query) {
  const antibiotics = new Set();
  const bacteria = new Set();
  Object.values(antibioticsData).forEach((group) => {
    Object.entries(group).forEach(([antibiotic, sensitivities]) => {
      antibiotics.add(antibiotic);
      Object.keys(sensitivities).forEach((b) => bacteria.add(b));
    });
  });

  const pick = (order, available, type, visible) =>
    order
      .filter((name) => available.has(name) && matchesSearch(name, query))
      .map((name) => ({ type, name, visible: !!visible[name] }));

  return [
    ...pick(desiredOrderBacteria, bacteria, "bacterium", bacteriumHeaderCells),
    ...pick(desiredOrderAntibiotics, antibiotics, "antibiotic", antibioticNameCells),
  ].sort((a, b) => Number(b.visible) - Number(a.visible));
}

// While the user is typing, the matrix previews the result selected in the
// dropdown: its row or column stays lit, everything else fades. A result the
// current view does not show ("→ Alle", "→ Übersicht") fades nothing.
function applySearchFilter() {
  const table = document.querySelector("#table-container table");
  if (!table) return;
  table
    .querySelectorAll(".search-dim")
    .forEach((el) => el.classList.remove("search-dim"));

  const active = getSearchQuery() ? searchResults[searchActiveIndex] : null;
  if (!active) return;
  // Checked live: the table may have re-rendered since the list was built.
  const shown = active.type === "antibiotic" ? antibioticNameCells : bacteriumHeaderCells;
  if (!shown[active.name]) return;

  const dim = (selector, key) =>
    table.querySelectorAll(selector).forEach((cell) => {
      if (cell.dataset[key] !== active.name) cell.classList.add("search-dim");
    });

  if (active.type === "antibiotic") {
    dim("td.data-cell, td.antibiotic-name", "antibiotic");
  } else {
    dim("td.data-cell, th[data-bacterium]", "bacterium");
  }
}

function renderSearchResults() {
  const list = document.getElementById("search-results");
  const query = getSearchQuery();
  list.replaceChildren();
  list.hidden = !query;
  if (!query) return;

  searchResults = findSearchMatches(query).slice(0, 12);
  searchActiveIndex = Math.min(searchActiveIndex, Math.max(0, searchResults.length - 1));

  if (!searchResults.length) {
    list.appendChild(createElement("p", "search-empty", "Kein Treffer in der Tabelle"));
    return;
  }

  searchResults.forEach((item, index) => {
    const option = createElement("button", "search-result");
    option.type = "button";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(index === searchActiveIndex));
    option.dataset.index = index;
    option.append(
      createElement("span", "search-type", item.type === "bacterium" ? "Erreger" : "Antibiotikum"),
      createElement("span", "search-name", item.name),
    );
    if (!item.visible) {
      option.appendChild(
        createElement(
          "span",
          "search-note",
          item.type === "bacterium" ? "→ Übersicht" : "→ Alle",
        ),
      );
    }
    list.appendChild(option);
  });
}

function clearSearch() {
  const input = document.getElementById("search-input");
  input.value = "";
  searchActiveIndex = 0;
  renderSearchResults();
  applySearchFilter();
}

function selectSearchResult(item) {
  clearSearch();
  document.getElementById("search-input").blur();

  if (item.type === "antibiotic") {
    showAntibioticInMatrix(item.name);
    return;
  }

  const pin = () => {
    if (!bacteriumHeaderCells[item.name]) return;
    pinFocus({ bacterium: item.name });
    revealInMatrix(pinnedFocus);
  };
  // A pathogen outside the current diagnosis is only listed in the overview.
  if (bacteriumHeaderCells[item.name]) pin();
  else switchDisease(null).then((applied) => applied && pin());
}

function bindSearch() {
  const input = document.getElementById("search-input");
  const list = document.getElementById("search-results");

  input.addEventListener("input", () => {
    searchActiveIndex = 0;
    hideAntibioticTooltip();
    renderSearchResults();
    applySearchFilter();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      clearSearch();
      input.blur();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!searchResults.length) return;
      const down = event.key === "ArrowDown";
      const count = searchResults.length;
      // -1 = nothing selected: Down starts at the top, Up at the bottom.
      if (searchActiveIndex < 0) searchActiveIndex = down ? 0 : count - 1;
      else searchActiveIndex = (searchActiveIndex + (down ? 1 : -1) + count) % count;
      renderSearchResults();
      applySearchFilter();
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (getSearchQuery() && searchResults[searchActiveIndex]) {
        selectSearchResult(searchResults[searchActiveIndex]);
      }
    }
  });

  list.addEventListener("click", (event) => {
    event.stopPropagation();
    const option = event.target.closest(".search-result");
    if (option) selectSearchResult(searchResults[Number(option.dataset.index)]);
  });

  // Hover selects like the arrow keys, so the matrix previews the result.
  // Only aria-selected is toggled: re-rendering would replace the hovered row.
  list.addEventListener("mouseover", (event) => {
    const option = event.target.closest(".search-result");
    if (!option) return;
    const index = Number(option.dataset.index);
    if (index === searchActiveIndex) return;
    searchActiveIndex = index;
    list.querySelectorAll(".search-result").forEach((el) => {
      el.setAttribute("aria-selected", String(el === option));
    });
    applySearchFilter();
  });

  // Leaving the dropdown drops the selection: no row marked, nothing faded.
  list.addEventListener("mouseleave", () => {
    if (searchActiveIndex < 0) return;
    searchActiveIndex = -1;
    list.querySelectorAll(".search-result").forEach((el) => {
      el.setAttribute("aria-selected", "false");
    });
    applySearchFilter();
  });

  // pointerdown: matrix and panel clicks stop propagation before reaching document
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest("#search-box")) list.hidden = true;
  });
  input.addEventListener("focus", renderSearchResults);
}
