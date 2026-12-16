// ABS – disclaimer modal.

// --- DISCLAIMER LOGIC ---
document.addEventListener("DOMContentLoaded", function () {
  const disclaimerModal = document.getElementById("disclaimer-modal");
  const acceptBtn = document.getElementById("accept-disclaimer");

  // Optional: Check localStorage if user already accepted
  // For now, we force it every time for safety

  acceptBtn.addEventListener("click", function () {
    disclaimerModal.style.opacity = "0";
    disclaimerModal.style.transition = "opacity 0.5s ease";
    setTimeout(() => {
      disclaimerModal.style.display = "none";
    }, 500);

    // Trigger animations after accept
    const diseaseContainer = document.getElementById(
      "disease-selection-container",
    );
    if (diseaseContainer) diseaseContainer.classList.add("animated");
    setTimeout(() => {
      if (diseaseContainer) diseaseContainer.classList.remove("animated");
    }, 4000);
  });
});
