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

function showAntibioticTooltip(referenceElement, text) {
  hideSourcePopover(); // one popover at a time
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.innerHTML = text;
  tooltip.style.display = "block";
  placePopover(tooltip, referenceElement);
}

function hideAntibioticTooltip() {
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.style.display = "none";
}

function isAntibioticTooltipVisible() {
  return document.getElementById("antibiotic-tooltip").style.display !== "none";
}
