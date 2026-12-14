(() => {
  if (window.balakePickerCleanup) {
    window.balakePickerCleanup();
  }
  const mobileMode = window.matchMedia("(max-width: 600px)");
  if (mobileMode.matches) return "mobile";

  const highlight = document.createElement("div");
  Object.assign(highlight.style, {
    position: "fixed",
    pointerEvents: "none",
    zIndex: "2147483647",
    boxSizing: "border-box",
    border: "2px solid #4255d4",
    background: "rgba(66, 85, 212, 0.18)",
    display: "none"
  });
  document.documentElement.appendChild(highlight);

  let selectedElement = null;
  const dialogSelector = '[data-dialog-list-item="true"][data-dialog-key]';

  function updateHighlight(element) {
    const rect = element.getBoundingClientRect();
    Object.assign(highlight.style, {
      display: "block",
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`
    });
  }

  function onMove(event) {
    const dialog = event.target instanceof Element ? event.target.closest(dialogSelector) : null;
    if (dialog) updateHighlight(dialog);
    else highlight.style.display = "none";
  }

  async function onClick(event) {
    const dialog = event.target instanceof Element ? event.target.closest(dialogSelector) : null;
    if (!dialog) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    selectedElement = dialog;
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    updateHighlight(selectedElement);
    try {
      await browser.runtime.sendMessage({ type: "hide-dialog", key: dialog.getAttribute("data-dialog-key"), name: (dialog.innerText || "").split("\n").map((line) => line.trim()).find(Boolean) || "" });
    } catch (error) {
      console.error("Balake could not save the selected dialog:", error);
    }
    cleanup();
  }

  function onKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      cleanup();
    }
  }

  function onViewportChange() {
    if (selectedElement) {
      updateHighlight(selectedElement);
    }
  }

  function onMobileModeChange(event) {
    if (event.matches) cleanup();
  }

  function cleanup() {
    document.removeEventListener("mousemove", onMove, true);
    document.removeEventListener("click", onClick, true);
    document.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("scroll", onViewportChange, true);
    window.removeEventListener("resize", onViewportChange);
    mobileMode.removeEventListener("change", onMobileModeChange);
    highlight.remove();
    delete window.balakePickerCleanup;
  }

  window.balakePickerCleanup = cleanup;
  document.addEventListener("mousemove", onMove, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("scroll", onViewportChange, true);
  window.addEventListener("resize", onViewportChange);
  mobileMode.addEventListener("change", onMobileModeChange);
})();
