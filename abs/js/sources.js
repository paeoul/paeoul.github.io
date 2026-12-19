// ABS – source references: numbered circles that open a citation popup.
// Data: abs/data/sources.json (the sources) and abs/data/source_map.json
// (which source covers which part of a diagnosis). Nothing here is clinical content.

const SVG_NS = "http://www.w3.org/2000/svg";

let openSourceMarker = null;

// Order of the scopes for the page-wide numbering: the matrix footer first (it is
// always on screen with a diagnosis), then the side panel (only once an Einteilung is chosen).
const SOURCE_SCOPES = ["prevalence", "guideline", "dosing"];

// One number per source for the whole page. It depends only on the diagnosis
// (scope order, then order in the source map), not on what is drawn first, so
// the side panel and the matrix can be rebuilt independently and never clash.
function sourceNumber(id) {
  const order = [];
  const entry = sourceMapData[selectedDisease] || {};
  SOURCE_SCOPES.forEach((scope) => {
    const config = entry[scope];
    if (!config) return;
    const ids = Array.isArray(config) ? config : Object.values(config).flat();
    ids.forEach((sourceId) => {
      if (sourcesData[sourceId] && !order.includes(sourceId)) order.push(sourceId);
    });
  });
  return order.indexOf(id) + 1;
}

// Sources of one scope ("guideline", "dosing", later "matrix") for the current
// diagnosis, as Map(id -> { all, names }).
// A scope is a list of ids (covers everything) or an object { item: [ids], "*": [ids] }.
// With `items`, keyed entries count only for items that are on screen.
function resolveSources(scope, items) {
  const resolved = new Map();
  const config = sourceMapData[selectedDisease]?.[scope];
  if (!config) return resolved;

  const add = (id, name) => {
    const entry = resolved.get(id) || { all: false, names: [] };
    if (name === null) entry.all = true;
    else if (!entry.names.includes(name)) entry.names.push(name);
    resolved.set(id, entry);
  };

  if (Array.isArray(config)) {
    config.forEach((id) => add(id, null));
  } else {
    Object.entries(config).forEach(([key, ids]) => {
      if (key !== "*" && items && !items.includes(key)) return;
      ids.forEach((id) => add(id, key === "*" ? null : key));
    });
  }
  return resolved;
}

// Appends one circle per source of the scope; returns how many were added.
function renderSourceMarkers(parent, scope, items) {
  let added = 0;
  resolveSources(scope, items).forEach((applies, id) => {
    if (!sourcesData[id]) {
      console.warn(`Source "${id}" (${scope}) is not in sources.json`);
      return;
    }
    const number = sourceNumber(id);

    const marker = createElement("button", "source-marker", String(number));
    marker.type = "button";
    marker.dataset.source = id;
    if (!applies.all && applies.names.length) {
      marker.dataset.appliesTo = applies.names.join(", ");
    }
    marker.setAttribute("aria-haspopup", "dialog");
    marker.setAttribute("aria-expanded", "false");
    marker.setAttribute("aria-controls", "source-popover");
    marker.setAttribute("aria-label", `Quelle ${number}: ${sourcesData[id].title}`);
    parent.appendChild(marker);
    added += 1;
  });
  return added;
}

// Own line for circles that do not follow a text, e.g. under the dose list.
function renderSourceRow(parent, scope, items) {
  const row = createElement("div", "source-row");
  if (renderSourceMarkers(row, scope, items)) parent.appendChild(row);
}

// Only https links are ever made clickable.
function safeHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function createSourceLink(className, href, text) {
  const link = createElement("a", className);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  const icon = document.createElementNS(SVG_NS, "svg");
  icon.setAttribute("class", "icon");
  icon.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG_NS, "use");
  use.setAttribute("href", "#i-external");
  icon.appendChild(use);

  // The icon stays with the last word, so it never wraps onto a line of its own.
  const words = text.split(" ");
  const tail = createElement("span", "source-link-tail", words.pop());
  tail.appendChild(icon);
  if (words.length) link.append(`${words.join(" ")} `);
  link.appendChild(tail);
  return link;
}

// All text goes in as text; nothing from the JSON is parsed as HTML.
function fillSourcePopover(popover, source, appliesTo) {
  const url = safeHttpsUrl(source.url);
  const title = url
    ? createSourceLink("source-title", url, source.title)
    : createElement("div", "source-title", source.title);
  popover.replaceChildren(title);

  if (source.authors) {
    popover.appendChild(createElement("p", "source-line", source.authors));
  }

  const doiUrl = source.doi ? safeHttpsUrl(`https://doi.org/${encodeURI(source.doi)}`) : null;
  if (source.citation || doiUrl) {
    const line = createElement("p", "source-line");
    if (source.citation) line.append(source.citation);
    if (source.citation && doiUrl) line.append(" · ");
    if (doiUrl) {
      const doi = createElement("a", "source-doi", `doi: ${source.doi}`);
      doi.href = doiUrl;
      doi.target = "_blank";
      doi.rel = "noopener noreferrer";
      line.appendChild(doi);
    }
    popover.appendChild(line);
  }

  if (source.meta) {
    popover.appendChild(createElement("p", "source-meta", source.meta));
  }
  if (appliesTo) {
    popover.appendChild(createElement("p", "source-meta", `Gilt für: ${appliesTo}`));
  }

  const pdfUrl = source.pdf ? safeHttpsUrl(source.pdf) : null;
  if (pdfUrl) {
    popover.appendChild(createSourceLink("source-open", pdfUrl, "Volltext (PDF)"));
  }
}

function isSourcePopoverOpen() {
  return !document.getElementById("source-popover").hidden;
}

function showSourcePopover(marker) {
  const source = sourcesData[marker.dataset.source];
  if (!source) return;

  hideAntibioticTooltip();
  hideVariantInfo();
  if (openSourceMarker && openSourceMarker !== marker) {
    openSourceMarker.setAttribute("aria-expanded", "false");
  }

  const popover = document.getElementById("source-popover");
  fillSourcePopover(popover, source, marker.dataset.appliesTo);
  popover.hidden = false;
  placePopover(popover, marker);

  openSourceMarker = marker;
  marker.setAttribute("aria-expanded", "true");
  popover.focus({ preventScroll: true });
}

function hideSourcePopover(returnFocus = false) {
  const popover = document.getElementById("source-popover");
  if (popover.hidden) return;
  popover.hidden = true;

  const marker = openSourceMarker;
  openSourceMarker = null;
  if (!marker) return;
  marker.setAttribute("aria-expanded", "false");
  if (returnFocus && marker.isConnected) marker.focus();
}

// Bound once; the side panel and the matrix are rebuilt often, so the clicks are delegated.
function bindSources() {
  const sidebar = document.getElementById("right-sidebar");
  const matrix = document.getElementById("table-container");

  const onMarkerClick = (event) => {
    const marker = event.target.closest(".source-marker");
    if (!marker) return;
    if (marker === openSourceMarker) hideSourcePopover();
    else showSourcePopover(marker);
  };
  sidebar.addEventListener("click", onMarkerClick);
  matrix.addEventListener("click", onMarkerClick);

  // Capture phase: the matrix stops its clicks from reaching the document.
  document.addEventListener(
    "click",
    (event) => {
      if (!isSourcePopoverOpen()) return;
      if (event.target.closest("#source-popover, .source-marker")) return;
      hideSourcePopover();
    },
    true,
  );

  // The popup is fixed to the screen, so it would drift away from its circle.
  sidebar.addEventListener("scroll", () => hideSourcePopover(), { passive: true });
  matrix.addEventListener("scroll", () => hideSourcePopover(), { passive: true });
  window.addEventListener("resize", () => hideSourcePopover());
}
