(() => {
  const dialogSelector = '[data-dialog-list-item="true"][data-dialog-key]';
  const managedSelector = `${dialogSelector}, [data-balake-hidden-dialog]`;
  const mobileMode = window.matchMedia("(max-width: 600px)");
  let hiddenKeys = new Set();
  let storageChanged = false;
  let enabledChanged = false;
  let enabled = false;

  function updateDialog(dialog) {
    const shouldHide = enabled && !mobileMode.matches && dialog.matches(dialogSelector) && hiddenKeys.has(dialog.getAttribute("data-dialog-key"));
    dialog.toggleAttribute("data-balake-hidden-dialog", shouldHide);
  }

  function updateDialogs(root) {
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
    const dialogs = root.querySelectorAll(managedSelector);
    if (root.nodeType === Node.ELEMENT_NODE && root.matches(managedSelector)) updateDialog(root);
    dialogs.forEach(updateDialog);
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "attributes") updateDialogs(mutation.target);
      else mutation.addedNodes.forEach(updateDialogs);
    }
  });
  observer.observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-dialog-key", "data-dialog-list-item"]
  });
  mobileMode.addEventListener("change", () => updateDialogs(document));

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.hiddenDialogKeys) {
      storageChanged = true;
      hiddenKeys = new Set(changes.hiddenDialogKeys.newValue || []);
    }
    if (changes.shortcutsEnabled) {
      enabledChanged = true;
      enabled = changes.shortcutsEnabled.newValue !== false;
    }
    if (changes.hiddenDialogKeys || changes.shortcutsEnabled) updateDialogs(document);
  });

  browser.storage.local.get(["hiddenDialogKeys", "shortcutsEnabled"]).then((result) => {
    if (!storageChanged) hiddenKeys = new Set(result.hiddenDialogKeys || []);
    if (!enabledChanged) enabled = result.shortcutsEnabled !== false;
    updateDialogs(document);
  }).catch((error) => console.error("Balake could not load hidden dialogs:", error));
})();
