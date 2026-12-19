(() => {
  let changed = false;
  let original = null;
  function apply(value) {
    const color = /^#[0-9a-f]{6}$/i.test(value || "") ? value : null;
    const style = document.documentElement.style;
    if (color) {
      if (!original) original = { value: style.getPropertyValue("--color-primary-p-50"), priority: style.getPropertyPriority("--color-primary-p-50") };
      style.setProperty("--color-primary-p-50", color, "important");
    } else if (original) {
      if (original.value) style.setProperty("--color-primary-p-50", original.value, original.priority);
      else style.removeProperty("--color-primary-p-50");
      original = null;
    }
  }
  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.accentColor) return;
    changed = true;
    apply(changes.accentColor.newValue);
  });
  browser.storage.local.get("accentColor").then(({ accentColor }) => {
    if (!changed) apply(accentColor);
  }).catch((error) => console.error("Balake could not load the accent color:", error));
})();
