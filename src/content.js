(() => {
  const CONNECTIONS_PATH = "/mynetwork/invite-connect/connections";
  const INJECTED_FLAG = "ocrliInjected";
  const REMOVED_FLAG = "ocrliRemoved";

  let skipConfirmThisSession = false;

  const isConnectionsPage = () =>
    location.pathname.startsWith(CONNECTIONS_PATH);

  function injectButtons() {
    if (!isConnectionsPage()) return;
    const moreBtns = document.querySelectorAll(
      'button[aria-label^="More actions for "]'
    );
    moreBtns.forEach((moreBtn) => {
      if (moreBtn.dataset[INJECTED_FLAG]) return;
      const container = moreBtn.parentElement;
      if (!container) return;
      moreBtn.dataset[INJECTED_FLAG] = "1";

      const name = (moreBtn.getAttribute("aria-label") || "")
        .replace(/^More actions for /, "")
        .trim();

      const removeBtn = createRemoveButton(name, moreBtn);
      container.insertBefore(removeBtn, moreBtn);
    });
  }

  function createRemoveButton(name, moreBtn) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ocrli-remove-btn";
    btn.textContent = "Remove";
    btn.setAttribute("aria-label", `Remove connection ${name}`);
    btn.addEventListener("click", (e) => onRemoveClick(e, name, moreBtn, btn));
    return btn;
  }

  async function onRemoveClick(event, name, moreBtn, btn) {
    event.preventDefault();
    event.stopPropagation();

    const confirmed =
      skipConfirmThisSession || (await openConfirmModal(name));
    if (!confirmed) return;

    btn.disabled = true;
    const originalText = btn.textContent;
    btn.textContent = "Removing…";

    try {
      await performRemoval(moreBtn);
      markRowRemoved(moreBtn);
      showToast(`Removed ${name}`);
    } catch (err) {
      console.error("[One-Click Remove] failed:", err);
      btn.disabled = false;
      btn.textContent = originalText;
      showToast(`Couldn't remove ${name}`, true);
      closeAnyOpenMenu();
    }
  }

  async function performRemoval(moreBtn) {
    moreBtn.click();

    const item = await waitFor(
      () =>
        [...document.querySelectorAll('[role="menuitem"]')].find((el) =>
          /Remove connection/i.test(el.textContent || "")
        ),
      1500
    );
    if (!item) throw new Error('"Remove connection" menu item not found');
    item.click();
  }

  function closeAnyOpenMenu() {
    if (document.querySelector('[role="menu"]')) {
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      );
    }
  }

  function markRowRemoved(moreBtn) {
    const row =
      moreBtn.closest("li") ||
      moreBtn.closest("[data-view-name]") ||
      moreBtn.parentElement?.parentElement;
    if (!row) return;
    row.dataset[REMOVED_FLAG] = "1";
    row.classList.add("ocrli-row-removed");
  }

  function waitFor(check, timeoutMs) {
    return new Promise((resolve) => {
      const start = performance.now();
      const tick = () => {
        const result = check();
        if (result) return resolve(result);
        if (performance.now() - start > timeoutMs) return resolve(null);
        requestAnimationFrame(tick);
      };
      tick();
    });
  }

  function openConfirmModal(name) {
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.className = "ocrli-backdrop";

      const modal = document.createElement("div");
      modal.className = "ocrli-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "ocrli-title");

      const title = document.createElement("h2");
      title.id = "ocrli-title";
      title.textContent = "Remove connection?";

      const body = document.createElement("p");
      body.className = "ocrli-body";
      const strong = document.createElement("strong");
      strong.textContent = name;
      body.append(
        "This will remove ",
        strong,
        " from your LinkedIn connections. They won't be notified, and this can't be undone."
      );

      const skipLabel = document.createElement("label");
      skipLabel.className = "ocrli-skip";
      const skipInput = document.createElement("input");
      skipInput.type = "checkbox";
      skipLabel.append(skipInput, " Don't ask again this session");

      const actions = document.createElement("div");
      actions.className = "ocrli-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "ocrli-btn ocrli-btn-secondary";
      cancel.textContent = "Cancel";
      const confirm = document.createElement("button");
      confirm.type = "button";
      confirm.className = "ocrli-btn ocrli-btn-danger";
      confirm.textContent = "Remove";
      actions.append(cancel, confirm);

      modal.append(title, body, skipLabel, actions);
      backdrop.append(modal);

      const cleanup = (result) => {
        document.removeEventListener("keydown", onKey, true);
        backdrop.remove();
        resolve(result);
      };
      const onKey = (e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          cleanup(false);
        } else if (e.key === "Enter") {
          e.stopPropagation();
          if (skipInput.checked) skipConfirmThisSession = true;
          cleanup(true);
        }
      };
      document.addEventListener("keydown", onKey, true);

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) cleanup(false);
      });
      cancel.addEventListener("click", () => cleanup(false));
      confirm.addEventListener("click", () => {
        if (skipInput.checked) skipConfirmThisSession = true;
        cleanup(true);
      });

      document.body.appendChild(backdrop);
      confirm.focus();
    });
  }

  function showToast(message, isError = false) {
    const toast = document.createElement("div");
    toast.className = "ocrli-toast" + (isError ? " ocrli-toast-error" : "");
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("ocrli-toast-show"));
    setTimeout(() => {
      toast.classList.remove("ocrli-toast-show");
      setTimeout(() => toast.remove(), 250);
    }, 2500);
  }

  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      injectButtons();
    });
  }

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });
  injectButtons();
})();
