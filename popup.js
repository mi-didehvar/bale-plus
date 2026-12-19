const enabled = document.getElementById("enabled");
const status = document.getElementById("status");
const accentColor = document.getElementById("accent-color");
const accentReset = document.getElementById("accent-reset");

function showStatus(message, error = false) {
  status.textContent = message;
  status.dataset.error = String(error);
}

browser.storage.local.get("shortcutsEnabled").then((result) => {
  enabled.checked = result.shortcutsEnabled !== false;
  enabled.disabled = false;
}).catch(() => showStatus("خواندن تنظیمات انجام نشد.", true));

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.shortcutsEnabled) enabled.checked = changes.shortcutsEnabled.newValue !== false;
  if (area === "local" && changes.accentColor) updateAccent(changes.accentColor.newValue);
});

function updateAccent(value) {
  accentColor.value = /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#4255d4";
  accentReset.disabled = !value;
}

browser.storage.local.get("accentColor").then(({ accentColor: value }) => {
  updateAccent(value);
  accentColor.disabled = false;
}).catch(() => showStatus("خواندن رنگ اصلی انجام نشد.", true));

accentColor.addEventListener("change", async () => {
  try {
    await browser.storage.local.set({ accentColor: accentColor.value });
    showStatus("");
  } catch (error) {
    showStatus("ذخیره رنگ اصلی انجام نشد.", true);
  }
});

accentReset.addEventListener("click", async () => {
  try {
    await browser.storage.local.remove("accentColor");
    showStatus("");
  } catch (error) {
    showStatus("بازگردانی رنگ اصلی انجام نشد.", true);
  }
});

enabled.addEventListener("change", async () => {
  enabled.disabled = true;
  try {
    await browser.runtime.sendMessage({ type: "set-shortcuts-enabled", enabled: enabled.checked });
    showStatus("");
  } catch (error) {
    enabled.checked = !enabled.checked;
    showStatus("ذخیره تنظیمات انجام نشد.", true);
  } finally {
    enabled.disabled = false;
  }
});

document.getElementById("backup").addEventListener("click", async () => {
  try {
    const data = await browser.storage.local.get(["shortcuts", "shortcutsEnabled", "hiddenDialogKeys", "hiddenDialogNames", "accentColor"]);
    const backup = { version: 1, shortcuts: data.shortcuts || [], shortcutsEnabled: data.shortcutsEnabled !== false, hiddenDialogKeys: data.hiddenDialogKeys || [], hiddenDialogNames: data.hiddenDialogNames || {}, accentColor: data.accentColor || null };
    const objectUrl = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "balake-backup.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    showStatus("نسخه پشتیبان آماده دانلود است.");
  } catch (error) {
    showStatus("تهیه نسخه پشتیبان انجام نشد.", true);
  }
});

document.getElementById("restore").addEventListener("click", async () => {
  try {
    await browser.tabs.create({ url: browser.runtime.getURL("restore.html") });
    window.close();
  } catch (error) {
    showStatus("باز کردن صفحه بازگردانی انجام نشد.", true);
  }
});

document.getElementById("select-element").addEventListener("click", async () => {
  try {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id === undefined || !tab.url || new URL(tab.url).origin !== "https://web.bale.ai") {
      showStatus("برای انتخاب گفتگو، بله را باز کنید.", true);
      return;
    }
    const results = await browser.scripting.executeScript({ target: { tabId: tab.id }, files: ["picker.js"] });
    if (results.some((result) => result.result === "mobile")) {
      showStatus("افزونه در نمای موبایل غیرفعال است.", true);
      return;
    }
    window.close();
  } catch (error) {
    showStatus("انتخاب گفتگو انجام نشد؛ صفحه بله را تازه‌سازی کنید.", true);
  }
});
