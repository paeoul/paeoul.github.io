// ABS – antibiotic dosing tooltip.

function showAntibioticTooltip(referenceElement, text) {
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.innerHTML = text;
  tooltip.style.display = "block";

  const tooltipRect = tooltip.getBoundingClientRect();
  const tooltipHeight = tooltipRect.height;
  const tooltipWidth = tooltipRect.width;
  const refRect = referenceElement.getBoundingClientRect();

  tooltip.style.top = `${window.scrollY + refRect.bottom + 10}px`;
  const leftPos =
    refRect.left + refRect.width / 2 - tooltipWidth / 2 + window.scrollX;
  tooltip.style.left = `${leftPos}px`;
  tooltip.style.setProperty("--arrow-left", `${tooltipWidth / 2}px`);
}

function hideAntibioticTooltip() {
  const tooltip = document.getElementById("antibiotic-tooltip");
  tooltip.style.display = "none";
}
