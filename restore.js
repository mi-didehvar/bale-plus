const backupFile = document.getElementById("backup-file");
const status = document.getElementById("status");

backupFile.addEventListener("change", async () => {
  const [file] = backupFile.files;
  if (!file) return;
  backupFile.disabled = true;
  try {
    const backup = JSON.parse(await file.text());
    const validUrl = (value) => {
      try { return typeof value === "string" && /^https?:$/.test(new URL(value).protocol); }
      catch (error) { return false; }
    };
    if (!backup || backup.version !== 1 || typeof backup.shortcutsEnabled !== "boolean" ||
        !Array.isArray(backup.shortcuts) || !backup.shortcuts.every((item) => item && typeof item.title === "string" && item.title.trim() && validUrl(item.url) && typeof item.icon === "string" && (!item.icon || validUrl(item.icon))) ||
        !Array.isArray(backup.hiddenDialogKeys) || !backup.hiddenDialogKeys.every((key) => typeof key === "string") ||
        (backup.hiddenDialogNames !== undefined && (!backup.hiddenDialogNames || typeof backup.hiddenDialogNames !== "object" || Array.isArray(backup.hiddenDialogNames) || !Object.values(backup.hiddenDialogNames).every((name) => typeof name === "string"))) ||
        (backup.accentColor != null && (typeof backup.accentColor !== "string" || !/^#[0-9a-f]{6}$/i.test(backup.accentColor)))) {
      throw new Error("Invalid backup");
    }
    await browser.runtime.sendMessage({ type: "restore-backup", data: { shortcuts: backup.shortcuts, shortcutsEnabled: backup.shortcutsEnabled, hiddenDialogKeys: backup.hiddenDialogKeys, hiddenDialogNames: backup.hiddenDialogNames || {}, accentColor: backup.accentColor || null } });
    status.dataset.error = "false";
    status.textContent = `${backup.shortcuts.length} میانبر بازگردانی شد. بله پلاس ${backup.shortcutsEnabled ? "فعال" : "غیرفعال"} است. برای اعمال همه تغییرات، صفحه بله را تازه‌سازی کنید.`;
  } catch (error) {
    status.dataset.error = "true";
    status.textContent = "بازگردانی انجام نشد؛ فایل پشتیبان معتبر را انتخاب کنید.";
  } finally {
    backupFile.value = "";
    backupFile.disabled = false;
  }
});
