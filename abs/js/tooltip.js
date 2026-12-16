// ABS – antibiotic dosing popover (wide screens; narrow screens show dosing in the inspector).

function showAntibioticTooltip(referenceElement, text) {
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.innerHTML = text;
  tooltip.style.display = "block";
  tooltip.style.left = "0px";
  tooltip.style.top = "0px";

  const tooltipRect = tooltip.getBoundingClientRect();
  const refRect = referenceElement.getBoundingClientRect();
  const refCenter = refRect.left + refRect.width / 2;

  // Keep the popover inside the viewport; flip above the cell near the bottom.
  const left = Math.max(
    8,
    Math.min(refCenter - tooltipRect.width / 2, window.innerWidth - tooltipRect.width - 8),
  );
  let top = refRect.bottom + 12;
  const flip = top + tooltipRect.height > window.innerHeight - 8;
  if (flip) top = Math.max(8, refRect.top - tooltipRect.height - 12);

  tooltip.classList.toggle("above", flip);
  tooltip.style.left = `${left}px`;
  tooltip.style.top = `${top}px`;
  tooltip.style.setProperty("--arrow-left", `${refCenter - left}px`);
}

function hideAntibioticTooltip() {
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.style.display = "none";
}

function isAntibioticTooltipVisible() {
  return document.getElementById("antibiotic-tooltip").style.display !== "none";
}
