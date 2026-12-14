let pendingSave = Promise.resolve();

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "set-shortcuts-enabled" || message.type === "restore-backup") {
    pendingSave = pendingSave.catch(() => {}).then(() => browser.storage.local.set(
      message.type === "restore-backup" ? message.data : { shortcutsEnabled: message.enabled }
    ));
    return pendingSave;
  }
  if (message.type === "delete-shortcut") {
    pendingSave = pendingSave.catch(() => {}).then(async () => {
      const { shortcuts = [] } = await browser.storage.local.get("shortcuts");
      const matches = (shortcut) => shortcut && shortcut.title === message.shortcut.title && shortcut.url === message.shortcut.url && shortcut.icon === message.shortcut.icon;
      const index = matches(shortcuts[message.index]) ? message.index : shortcuts.findIndex(matches);
      if (index !== -1) {
        shortcuts.splice(index, 1);
        await browser.storage.local.set({ shortcuts });
      }
    });
    return pendingSave;
  }
  if (message.type === "add-shortcut") {
    pendingSave = pendingSave.catch(() => {}).then(async () => {
      const { shortcuts = [] } = await browser.storage.local.get("shortcuts");
      await browser.storage.local.set({ shortcuts: [...shortcuts, message.shortcut] });
    });
    return pendingSave;
  }
  if (!["hide-dialog", "restore-dialog"].includes(message.type) || typeof message.key !== "string" || !message.key) return;
  pendingSave = pendingSave.catch(() => {}).then(async () => {
    const { hiddenDialogKeys = [], hiddenDialogNames = {} } = await browser.storage.local.get(["hiddenDialogKeys", "hiddenDialogNames"]);
    if (message.type === "restore-dialog") {
      delete hiddenDialogNames[message.key];
      await browser.storage.local.set({ hiddenDialogKeys: hiddenDialogKeys.filter((key) => key !== message.key), hiddenDialogNames });
    } else {
      if (typeof message.name === "string" && message.name) hiddenDialogNames[message.key] = message.name;
      await browser.storage.local.set({ hiddenDialogKeys: hiddenDialogKeys.includes(message.key) ? hiddenDialogKeys : [...hiddenDialogKeys, message.key], hiddenDialogNames });
    }
  });
  return pendingSave;
});
