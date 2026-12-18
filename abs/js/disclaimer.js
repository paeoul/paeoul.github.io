// ABS – disclaimer modal.

// --- DISCLAIMER LOGIC ---
document.addEventListener("DOMContentLoaded", function () {
  const disclaimerModal = document.getElementById("disclaimer-modal");
  const acceptBtn = document.getElementById("accept-disclaimer");

  // Local preview (VS Code Go Live) skips the modal; any other host (e.g.
  // paeoul.github.io) still shows it.
  const isLocalPreview = ["localhost", "127.0.0.1", "[::1]"].includes(
    location.hostname,
  );
  if (isLocalPreview) {
    disclaimerModal.style.display = "none";
  }

  // Optional: Check localStorage if user already accepted
  // For now, we force it every time for safety

  acceptBtn.addEventListener("click", function () {
    disclaimerModal.style.opacity = "0";
    disclaimerModal.style.transition = "opacity 0.5s ease";
    setTimeout(() => {
      disclaimerModal.style.display = "none";
    }, 500);
  });
});
