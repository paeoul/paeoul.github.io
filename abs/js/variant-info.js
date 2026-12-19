// ABS – the (i) on an option row: a popup that explains the option's wording
// (e.g. what counts as a comorbidity). Data: abs/data/CAP_variant_info.json,
// linked per option by `info` in disease_config.json. Nothing here is clinical content.

let openVariantChip = null;

function isVariantInfoOpen() {
  return !document.getElementById("info-popover").hidden;
}

// All text goes in as text; nothing from the JSON is parsed as HTML.
function fillVariantInfo(popover, info) {
  popover.replaceChildren(createElement("div", "info-title", info.title));

  if (info.intro) popover.appendChild(createElement("p", "info-intro", info.intro));

  if (Array.isArray(info.items) && info.items.length) {
    const list = createElement("ul", "info-list");
    info.items.forEach((item) => list.appendChild(createElement("li", "", item)));
    popover.appendChild(list);
  }

  if (info.note) popover.appendChild(createElement("p", "info-note", info.note));
  if (info.reference) popover.appendChild(createElement("p", "source-meta", info.reference));
}

function showVariantInfo(chip) {
  const info = variantInfoData[chip.dataset.info];
  if (!info) return;

  hideAntibioticTooltip(); // one popover at a time
  hideSourcePopover();
  if (openVariantChip && openVariantChip !== chip) {
    openVariantChip.setAttribute("aria-expanded", "false");
  }

  const popover = document.getElementById("info-popover");
  fillVariantInfo(popover, info);
  popover.hidden = false;
  placePopover(popover, chip);

  openVariantChip = chip;
  chip.setAttribute("aria-expanded", "true");
  popover.focus({ preventScroll: true });
}

function hideVariantInfo(returnFocus = false) {
  const popover = document.getElementById("info-popover");
  if (popover.hidden) return;
  popover.hidden = true;

  const chip = openVariantChip;
  openVariantChip = null;
  if (!chip) return;
  chip.setAttribute("aria-expanded", "false");
  if (returnFocus && chip.isConnected) chip.focus();
}

// Bound once; the option rows are rebuilt with every diagnosis, so the clicks are delegated.
function bindVariantInfo() {
  const rail = document.getElementById("left-sidebar");

  rail.addEventListener("click", (event) => {
    const chip = event.target.closest(".variant-info-chip");
    if (!chip) return;
    if (chip === openVariantChip) hideVariantInfo();
    else showVariantInfo(chip);
  });

  // Capture phase: the matrix stops its clicks from reaching the document.
  document.addEventListener(
    "click",
    (event) => {
      if (!isVariantInfoOpen()) return;
      if (event.target.closest("#info-popover, .variant-info-chip")) return;
      hideVariantInfo();
    },
    true,
  );

  // The popup is fixed to the screen, so it would drift away from its chip.
  rail.addEventListener("scroll", () => hideVariantInfo(), { passive: true });
  window.addEventListener("resize", () => hideVariantInfo());
}
