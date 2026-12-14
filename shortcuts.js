(() => {
  const navigationSelector = '.NQWeKw:has(svg[aria-label="Flow-icon"]):has(svg[aria-label="Contacts-icon"])';
  const mobileMode = window.matchMedia("(max-width: 600px)");
  let shortcuts = [];
  let storageChanged = false;
  let enabledChanged = false;
  let shortcutsEnabled = true;
  let renderedNavigation = null;
  function createItem(title, icon, order) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "balake-shortcut";
    item.dataset.balakeShortcut = "true";
    item.style.order = order;
    const iconElement = document.createElement("span");
    iconElement.className = "balake-shortcut-icon";
    if (icon) {
      const image = document.createElement("img");
      image.src = icon;
      image.alt = "";
      iconElement.append(image);
    } else {
      iconElement.textContent = title === "افزودن شورت کات" ? "+" : title.charAt(0);
    }
    const label = document.createElement("span");
    label.className = "balake-shortcut-label";
    label.textContent = title;
    item.append(iconElement, label);
    return item;
  }

  function render() {
    const navigation = document.querySelector(navigationSelector);
    if (!shortcutsEnabled || mobileMode.matches) {
      const dialog = document.querySelector(".balake-dialog");
      if (dialog) dialog.close();
    }
    if (!navigation) {
      renderedNavigation = null;
      return;
    }
    navigation.querySelectorAll('[data-balake-shortcut="true"]').forEach((item) => item.remove());
    renderedNavigation = navigation;
    if (!shortcutsEnabled || mobileMode.matches) return;
    shortcuts.forEach((shortcut, index) => {
      const wrapper = document.createElement("div");
      wrapper.className = "balake-shortcut-wrapper";
      wrapper.dataset.balakeShortcut = "true";
      wrapper.style.order = index + 6;
      const item = createItem(shortcut.title, shortcut.icon, index + 6);
      delete item.dataset.balakeShortcut;
      item.addEventListener("click", () => window.open(shortcut.url, "_blank", "noopener,noreferrer"));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "balake-shortcut-delete";
      remove.setAttribute("aria-label", `حذف ${shortcut.title}`);
      remove.title = `حذف ${shortcut.title}`;
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        try {
          await browser.runtime.sendMessage({ type: "delete-shortcut", shortcut, index });
        } catch (error) {
          remove.disabled = false;
          console.error("Balake could not delete the shortcut:", error);
        }
      });
      wrapper.append(item, remove);
      navigation.append(wrapper);
    });
    const add = createItem("افزودن شورت کات", "", shortcuts.length + 6);
    add.classList.add("balake-shortcut-add");
    add.addEventListener("click", openDialog);
    navigation.append(add);
    const hidden = createItem("چت‌های مخفی", "", shortcuts.length + 7);
    hidden.querySelector(".balake-shortcut-icon").innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    hidden.addEventListener("click", openHiddenDialogs);
    navigation.append(hidden);
  }

  async function openHiddenDialogs() {
    if (document.querySelector(".balake-dialog")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "balake-dialog";
    dialog.dir = "rtl";
    dialog.innerHTML = '<h2>چت‌های مخفی</h2><div class="balake-hidden-list"></div><div class="balake-context-menu" role="menu" hidden><button type="button" role="menuitem">بازگردانی</button></div><p class="balake-error" role="alert"></p><div class="balake-actions"><button type="button" class="balake-cancel">بستن</button></div>';
    document.body.append(dialog);
    const list = dialog.querySelector(".balake-hidden-list");
    const error = dialog.querySelector(".balake-error");
    const menu = dialog.querySelector(".balake-context-menu");
    const restore = menu.querySelector("button");
    let selectedKey = null;
    let updateNumber = 0;
    let movedCards = [];
    function returnCards() {
      movedCards.forEach(({ card, marker }) => {
        card.removeAttribute("data-balake-in-dialog");
        if (marker.isConnected) marker.replaceWith(card);
        else card.remove();
      });
      movedCards = [];
    }
    async function updateList() {
      const currentUpdate = ++updateNumber;
      try {
        const { hiddenDialogKeys = [], hiddenDialogNames = {} } = await browser.storage.local.get(["hiddenDialogKeys", "hiddenDialogNames"]);
        if (currentUpdate !== updateNumber || !dialog.isConnected) return;
        menu.hidden = true;
        returnCards();
        list.replaceChildren();
        if (!hiddenDialogKeys.length) {
          list.textContent = "چت مخفی‌شده‌ای وجود ندارد.";
          return;
        }
        hiddenDialogKeys.forEach((key) => {
          const row = document.createElement("div");
          row.className = "balake-hidden-row";
          row.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            window.location.assign(`https://web.bale.ai/chat?uid=${encodeURIComponent(key)}`);
          }, true);
          row.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            event.stopPropagation();
            selectedKey = key;
            menu.hidden = false;
            menu.style.left = `${event.clientX}px`;
            menu.style.top = `${event.clientY}px`;
            const bounds = menu.getBoundingClientRect();
            menu.style.left = `${Math.max(0, Math.min(event.clientX, window.innerWidth - bounds.width))}px`;
            menu.style.top = `${Math.max(0, Math.min(event.clientY, window.innerHeight - bounds.height))}px`;
            restore.focus();
          }, true);
          const existing = Array.from(document.querySelectorAll('[data-dialog-list-item="true"][data-dialog-key]')).find((item) => item.getAttribute("data-dialog-key") === key);
          if (existing) {
            const marker = document.createComment("balake-hidden-dialog");
            existing.before(marker);
            existing.setAttribute("data-balake-in-dialog", "");
            movedCards.push({ card: existing, marker });
            row.append(existing);
          } else {
            row.textContent = hiddenDialogNames[key] || key;
          }
          list.append(row);
        });
      } catch (loadError) {
        error.textContent = "خواندن گفتگوهای مخفی انجام نشد.";
      }
    }
    function onStorageChanged(changes, area) {
      if (area === "local" && (changes.hiddenDialogKeys || changes.hiddenDialogNames)) updateList();
    }
    restore.addEventListener("click", async () => {
      const key = selectedKey;
      if (key === null) return;
      restore.disabled = true;
      try {
        await browser.runtime.sendMessage({ type: "restore-dialog", key });
        menu.hidden = true;
        error.textContent = "";
      } catch (saveError) {
        error.textContent = "بازگرداندن گفتگو انجام نشد.";
      } finally {
        restore.disabled = false;
      }
    });
    dialog.addEventListener("click", (event) => {
      const bounds = dialog.getBoundingClientRect();
      const outside = event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
      if (outside) {
        dialog.close();
        return;
      }
      if (!menu.contains(event.target)) menu.hidden = true;
    });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !menu.hidden) {
        event.preventDefault();
        event.stopPropagation();
        menu.hidden = true;
      }
    });
    browser.storage.onChanged.addListener(onStorageChanged);
    dialog.addEventListener("close", () => {
      browser.storage.onChanged.removeListener(onStorageChanged);
      returnCards();
      dialog.remove();
    });
    dialog.querySelector(".balake-cancel").addEventListener("click", () => dialog.close());
    dialog.showModal();
    await updateList();
  }

  function openDialog() {
    if (document.querySelector(".balake-dialog")) return;
    const dialog = document.createElement("dialog");
    dialog.className = "balake-dialog";
    dialog.dir = "rtl";
    dialog.innerHTML = '<form><h2>افزودن میانبر</h2><label>عنوان<input name="title" required maxlength="80" autocomplete="off"></label><label>نشانی<input name="url" type="url" required placeholder="https://example.com" dir="ltr"></label><label>نشانی آیکون (اختیاری)<input name="icon" type="url" placeholder="https://example.com/icon.png" dir="ltr"></label><p class="balake-error" role="alert"></p><div class="balake-actions"><button type="button" class="balake-cancel">انصراف</button><button type="submit">افزودن</button></div></form>';
    document.body.append(dialog);
    dialog.addEventListener("close", () => dialog.remove());
    dialog.addEventListener("click", (event) => {
      const bounds = dialog.getBoundingClientRect();
      const outside = event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom);
      if (outside || event.target.closest(".balake-cancel")) {
        event.preventDefault();
        event.stopPropagation();
        dialog.close();
        dialog.remove();
      }
    }, true);
    const form = dialog.querySelector("form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const title = form.elements.title.value.trim();
      const url = form.elements.url.value.trim();
      const icon = form.elements.icon.value.trim();
      const error = dialog.querySelector(".balake-error");
      if (!title || !/^https?:$/.test(new URL(url).protocol) || (icon && !/^https?:$/.test(new URL(icon).protocol))) {
        error.textContent = "عنوان و نشانی معتبر وارد کنید. نشانی‌ها باید با http یا https شروع شوند.";
        return;
      }
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      try {
        await browser.runtime.sendMessage({ type: "add-shortcut", shortcut: { title, url, icon } });
        dialog.close();
      } catch (saveError) {
        error.textContent = "ذخیره میانبر انجام نشد. دوباره تلاش کنید.";
        submit.disabled = false;
      }
    });
    dialog.showModal();
    form.elements.title.focus();
  }

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.shortcuts) {
      storageChanged = true;
      shortcuts = changes.shortcuts.newValue || [];
    }
    if (changes.shortcutsEnabled) {
      enabledChanged = true;
      shortcutsEnabled = changes.shortcutsEnabled.newValue !== false;
    }
    if (changes.shortcuts || changes.shortcutsEnabled) render();
  });
  browser.storage.local.get(["shortcuts", "shortcutsEnabled"]).then((result) => {
    if (!storageChanged) shortcuts = result.shortcuts || [];
    if (!enabledChanged) shortcutsEnabled = result.shortcutsEnabled !== false;
    render();
  }).catch((error) => console.error("Balake could not load shortcuts:", error));

  mobileMode.addEventListener("change", render);
  new MutationObserver(() => {
    const navigation = document.querySelector(navigationSelector);
    if (navigation !== renderedNavigation || (shortcutsEnabled && !mobileMode.matches && navigation && !navigation.querySelector('[data-balake-shortcut="true"]'))) render();
  }).observe(document, { childList: true, subtree: true });
})();
