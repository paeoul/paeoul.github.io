// ABS – zoom controls.

// ///////////////////// Zoom function ///////////////////////////
let currentZoom = 1;

function applyZoom() {
  const tableContainer = document.getElementById("table-container");
  tableContainer.style.zoom = currentZoom;
}

document.getElementById("zoom-in").addEventListener("click", () => {
  currentZoom += 0.05;
  applyZoom();
});

document.getElementById("zoom-out").addEventListener("click", () => {
  currentZoom = Math.max(0.5, currentZoom - 0.05);
  applyZoom();
});

function autoAdjustZoom() {
  const tableEl = document.querySelector("#table-container table");
  const containerEl = document.getElementById("table-container");
  if (!tableEl || !containerEl) return;

  // 1. Measure the CURRENT dimensions (already zoomed)
  let tableRect = tableEl.getBoundingClientRect();
  let containerRect = containerEl.getBoundingClientRect();

  // 2. Calculate the "Natural" (100%) width mathematically
  // Natural Width = Current Rendered Width / Current Zoom Factor
  const naturalTableWidth = tableRect.width / currentZoom;

  // 3. Calculate target based on the natural width
  // Math.min(1.0, ...) ensures we don't stretch small tables
  let targetZoom = Math.min(
    1.0,
    (containerRect.width - 32) / naturalTableWidth,
  );

  // 4. Clamp strictly between 0.25 and 2.0
  currentZoom = Math.max(0.25, Math.min(2.0, targetZoom));

  // --- TRACKING ---
  console.log(
    `Zoom Level: ${currentZoom.toFixed(2)} (Natural Width: ${Math.round(
      naturalTableWidth,
    )}px | Container: ${Math.round(containerRect.width)}px)`,
  );

  // 5. Apply the new zoom only once
  applyZoom();
}
