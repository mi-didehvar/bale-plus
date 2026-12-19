let pendingSave = Promise.resolve();

browser.runtime.onConnect.addListener((port) => {
  if (port.name !== "balake-ai") return;
  console.info("Balake AI: request channel connected.");
  const controller = new AbortController();
  port.onDisconnect.addListener(() => {
    console.info("Balake AI: request channel disconnected.");
    controller.abort();
  });
  port.onMessage.addListener(async (message) => {
    if (message.type !== "generate") return;
    try {
      const { aiSettings } = await browser.storage.local.get("aiSettings");
      if (!aiSettings || !aiSettings.baseUrl || !aiSettings.token || !aiSettings.model) throw new Error("تنظیمات هوش مصنوعی را تکمیل کنید.");
      const base = new URL(aiSettings.baseUrl);
      if (!["https:", "http:"].includes(base.protocol) || base.username || base.password) throw new Error("نشانی سرویس معتبر نیست.");
      const endpoint = `${base.href.replace(/\/+$/, "")}/chat/completions`;
      console.info("Balake AI: sending request to configured service.");
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${aiSettings.token}` },
        body: JSON.stringify({ model: aiSettings.model, messages: [{ role: "user", content: message.prompt }] }),
        signal: controller.signal
      });
      console.info("Balake AI: service returned HTTP status", response.status);
      if (!response.ok) throw new Error(`خطای سرویس هوش مصنوعی (${response.status}).`);
      const data = await response.json();
      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) throw new Error("پاسخ متنی معتبری دریافت نشد.");
      if (!controller.signal.aborted) port.postMessage({ type: "result", content });
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("Balake AI: generation failed:", error.name, error.message);
        port.postMessage({ type: "error", error: error.message || "ارتباط با سرویس برقرار نشد." });
      }
    }
  });
});

browser.runtime.onMessage.addListener((message) => {
  if (message.type === "open-ai-settings") {
    return browser.windows.create({ url: browser.runtime.getURL("ai-settings.html"), type: "popup", width: 440, height: 480 });
  }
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
