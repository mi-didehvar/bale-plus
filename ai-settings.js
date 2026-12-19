const form = document.querySelector("form");
const error = document.querySelector(".balake-error");
const status = document.querySelector(".balake-ai-status");
browser.storage.local.get("aiSettings").then(({ aiSettings = {} }) => {
  form.elements.baseUrl.value = aiSettings.baseUrl || "https://api.openai.com/v1";
  form.elements.token.value = aiSettings.token || "";
  form.elements.model.value = aiSettings.model || "";
}).catch(() => { error.textContent = "خواندن تنظیمات انجام نشد."; });
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  error.textContent = "";
  status.textContent = "";
  let url;
  try {
    url = new URL(form.elements.baseUrl.value.trim());
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new Error();
  } catch { error.textContent = "نشانی پایه معتبر وارد کنید."; return; }
  const settings = { baseUrl: url.href.replace(/\/+$/, ""), token: form.elements.token.value.trim(), model: form.elements.model.value.trim() };
  if (!settings.token || !settings.model) { error.textContent = "کلید و مدل را وارد کنید."; return; }
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  try {
    const granted = await browser.permissions.request({ origins: [`${url.protocol}//${url.hostname}/*`] });
    if (!granted) { error.textContent = "دسترسی به سرویس داده نشد."; return; }
    await browser.storage.local.set({ aiSettings: settings });
    status.textContent = "تنظیمات ذخیره شد.";
  } catch (saveError) {
    console.error("Balake could not save AI settings:", saveError);
    error.textContent = "ذخیره تنظیمات یا درخواست دسترسی انجام نشد. جزئیات را در کنسول افزونه بررسی کنید.";
  }
  finally { submit.disabled = false; }
});
