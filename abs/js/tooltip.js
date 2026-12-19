// ABS – popovers: the antibiotic dosing tooltip and the shared placement helper.

// Places a visible popover under its reference element, inside the viewport.
function placePopover(popover, referenceElement) {
  popover.style.left = "0px";
  popover.style.top = "0px";

  const popoverRect = popover.getBoundingClientRect();
  const refRect = referenceElement.getBoundingClientRect();
  const refCenter = refRect.left + refRect.width / 2;

  // Keep the popover inside the viewport; flip above the reference near the bottom.
  const left = Math.max(
    8,
    Math.min(refCenter - popoverRect.width / 2, window.innerWidth - popoverRect.width - 8),
  );
  let top = refRect.bottom + 12;
  const flip = top + popoverRect.height > window.innerHeight - 8;
  if (flip) top = Math.max(8, refRect.top - popoverRect.height - 12);

  popover.classList.toggle("above", flip);
  popover.style.left = `${left}px`;
  popover.style.top = `${top}px`;
  popover.style.setProperty("--arrow-left", `${refCenter - left}px`);
}

// The side panel's Dosis chip whose popup is open (null: none, or opened from the matrix).
let openDoseChip = null;

function showAntibioticTooltip(referenceElement, text) {
  hideSourcePopover(); // one popover at a time
  hideVariantInfo();
  releaseDoseChip();
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.innerHTML = text;
  tooltip.style.display = "block";
  placePopover(tooltip, referenceElement);
}

function hideAntibioticTooltip() {
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.style.display = "none";
  releaseDoseChip();
}

function releaseDoseChip() {
  if (openDoseChip) openDoseChip.setAttribute("aria-expanded", "false");
  openDoseChip = null;
}

// Same chip again closes the dose; another chip switches to its dose.
function toggleDoseChip(chip) {
  if (chip === openDoseChip) {
    hideAntibioticTooltip();
    return;
  }
  const name = chip.dataset.antibiotic;
  const dose = getDoseForAntibiotic(name) || missingDoseHtml(name);
  showAntibioticTooltip(chip, dose);
  openDoseChip = chip;
  chip.setAttribute("aria-expanded", "true");
}

// Only a popup that belongs to a chip: a matrix tooltip is not ours to close.
function closeDoseChipPopup() {
  if (openDoseChip) hideAntibioticTooltip();
}

function isAntibioticTooltipVisible() {
  return document.getElementById("antibiotic-tooltip").style.display !== "none";
}
