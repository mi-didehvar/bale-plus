(() => {
  const icon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c.5 4.5 2.5 6.5 7 7-4.5.5-6.5 2.5-7 7-.5-4.5-2.5-6.5-7-7 4.5-.5 6.5-2.5 7-7Z"/><path d="M19 16c.2 1.8 1.2 2.8 3 3-1.8.2-2.8 1.2-3 3-.2-1.8-1.2-2.8-3-3 1.8-.2 2.8-1.2 3-3ZM4 2v4M2 4h4"/></svg>';
  const gear = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 13.5 4.5l2.9.5 2.4-1.2 2.4 4.1-2.2 1.8.3 2.9 1.9 2-2.4 4.1-2.8-.7-2.2 1.9L12 22l-1.8-2.1L8 18l-2.8.7-2.4-4.1 1.9-2 .3-2.9-2.2-1.8 2.4-4.1L7.6 5l2.9-.5L12 2Z"/><circle cx="12" cy="12" r="3"/></svg>';

  function install() {
    document.querySelectorAll('[aria-label="message-composer"]').forEach((composer) => {
      if (composer.querySelector('[data-balake-ai]')) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "balake-ai-icon";
      button.dataset.balakeAi = "";
      button.setAttribute("aria-label", "نوشتن با هوش مصنوعی");
      button.title = "نوشتن با هوش مصنوعی";
      button.innerHTML = icon;
      button.addEventListener("click", () => openComposer(composer));
      const emoji = composer.querySelector('[aria-label="emoji-icon"]');
      if (emoji) emoji.after(button);
      else composer.prepend(button);
    });
  }

  function openSettings() {
    browser.runtime.sendMessage({ type: "open-ai-settings" }).catch(() => {
      const error = document.querySelector(".balake-ai-dialog .balake-error");
      if (error) error.textContent = "باز کردن تنظیمات انجام نشد.";
    });
  }

  function openComposer(composer) {
    if (document.querySelector(".balake-ai-dialog")) return;
    const editor = composer.querySelector('#editable-message-text');
    if (!editor) return;
    const dialog = document.createElement("dialog");
    dialog.className = "balake-dialog balake-ai-dialog";
    dialog.dir = "rtl";
    dialog.innerHTML = `<form><div class="balake-ai-header"><h2>نوشتن با هوش مصنوعی</h2><button type="button" class="balake-ai-gear" aria-label="تنظیمات هوش مصنوعی" title="تنظیمات">${gear}</button></div><label>درخواست شما<textarea name="prompt" required rows="6" placeholder="متن مورد نظر خود را توضیح دهید..."></textarea></label><p class="balake-ai-status" role="status" aria-live="polite"></p><p class="balake-error" role="alert"></p><div class="balake-actions"><button type="button" class="balake-ai-close">بستن</button><button type="submit">تولید متن</button><button type="button" class="balake-ai-cancel" hidden>لغو تولید</button></div></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form");
    const error = dialog.querySelector(".balake-error");
    const status = dialog.querySelector(".balake-ai-status");
    const submit = form.querySelector('[type="submit"]');
    const cancel = dialog.querySelector(".balake-ai-cancel");
    let port = null;
    function stop() {
      if (port) { const activePort = port; port = null; activePort.disconnect(); }
      submit.disabled = false;
      cancel.hidden = true;
      status.textContent = "";
    }
    dialog.querySelector(".balake-ai-gear").addEventListener("click", openSettings);
    dialog.querySelector(".balake-ai-close").addEventListener("click", () => dialog.close());
    cancel.addEventListener("click", () => { stop(); status.textContent = "تولید متن لغو شد."; });
    dialog.addEventListener("close", () => { stop(); dialog.remove(); });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const prompt = form.elements.prompt.value.trim();
      if (!prompt || port) return;
      error.textContent = "";
      status.textContent = "در حال تولید متن...";
      submit.disabled = true;
      cancel.hidden = false;
      port = browser.runtime.connect({ name: "balake-ai" });
      const requestPort = port;
      requestPort.onDisconnect.addListener(() => {
        if (port !== requestPort) return;
        const reason = requestPort.error?.message || browser.runtime.lastError?.message;
        console.error("Balake AI: request channel disconnected unexpectedly:", reason || "No browser error provided.");
        port = null;
        stop();
        error.textContent = reason ? `ارتباط با افزونه قطع شد: ${reason}` : "ارتباط با افزونه قطع شد. جزئیات را در کنسول افزونه بررسی کنید.";
      });
      requestPort.onMessage.addListener((message) => {
        if (port !== requestPort) return;
        stop();
        if (message.type === "error") { error.textContent = message.error; return; }
        if (message.type !== "result") return;
        if (!editor.isConnected || !composer.contains(editor)) { error.textContent = "گفتگو تغییر کرده است؛ دوباره تلاش کنید."; return; }
        dialog.close();
        editor.focus();
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
        if (!document.execCommand("insertText", false, message.content)) {
          editor.append(document.createTextNode(message.content));
          editor.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: message.content }));
        }
      });
      requestPort.postMessage({ type: "generate", prompt });
    });
    dialog.showModal();
    form.elements.prompt.focus();
  }

  new MutationObserver(install).observe(document, { childList: true, subtree: true });
  install();
})();
