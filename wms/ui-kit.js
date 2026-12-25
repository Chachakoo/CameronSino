(function () {
  const SIZE = { confirm: 420, detail: 720, form: 760, import: 860, wide: 900 };

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function modal(opts) {
    const size = opts.size || "form";
    const width = SIZE[size] || 760;
    const maskId = opts.maskId || "appModalMask";
    const kind = opts.kind || size;
    return `<div class="modal-mask" id="${esc(maskId)}" data-modal-kind="${esc(kind)}">
      <div class="modal modal-${esc(size)}" role="dialog" aria-modal="true" aria-labelledby="${esc(maskId)}Title" style="width:min(${width}px, calc(100vw - 32px))">
        <div class="modal-hd">
          <h2 id="${esc(maskId)}Title">${esc(opts.title || "")}</h2>
          <button type="button" class="modal-x" data-modal-close aria-label="关闭">×</button>
        </div>
        <div class="modal-bd">${opts.body || ""}</div>
        <div class="modal-ft">${opts.footer || ""}</div>
      </div>
    </div>`;
  }

  function switchField(id, on, label) {
    const checked = !!on;
    return `<label class="switch-field"><span class="lbl">${esc(label || "状态")}</span>
      <span class="switch-row">
        <button type="button" class="switch${checked ? " on" : ""}" id="${esc(id)}" role="switch" aria-checked="${checked ? "true" : "false"}" aria-label="${esc(label || "状态")}">
          <span class="switch-knob"></span>
        </button>
        <span class="switch-text" data-switch-text="${esc(id)}">${checked ? "启用" : "停用"}</span>
      </span>
    </label>`;
  }

  function switchOn(id) {
    const el = document.getElementById(id);
    return !!(el && el.getAttribute("aria-checked") === "true");
  }

  function bindSwitches() {
    document.querySelectorAll(".switch").forEach((btn) => {
      btn.onclick = () => {
        const next = btn.getAttribute("aria-checked") !== "true";
        btn.setAttribute("aria-checked", next ? "true" : "false");
        btn.classList.toggle("on", next);
        const text = document.querySelector(`[data-switch-text="${btn.id}"]`);
        if (text) text.textContent = next ? "启用" : "停用";
      };
    });
  }

  function ops(items) {
    const list = (items || []).filter(Boolean);
    const more = list.length > 3 ? list.slice(2) : [];
    const shown = list.length > 3 ? list.slice(0, 2) : list;
    const html = shown.map((item) => item.html).join("");
    const extra = more.length ? `<span class="ops-more"><button type="button" class="linkish" data-ops-more>更多</button><span class="ops-menu">${more.map((item) => item.html).join("")}</span></span>` : "";
    return `<div class="ops">${html}${extra}</div>`;
  }

  function bindOpsMore() {
    document.querySelectorAll("[data-ops-more]").forEach((btn) => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const box = btn.closest(".ops-more");
        document.querySelectorAll(".ops-more.open").forEach((el) => { if (el !== box) el.classList.remove("open"); });
        if (box) box.classList.toggle("open");
      };
    });
  }

  function confirmModal(state) {
    if (!state) return "";
    return modal({
      maskId: "confirmModalMask",
      size: "confirm",
      kind: "confirm",
      title: state.title || "确认操作",
      body: `<p class="confirm-copy">${esc(state.message || "")}</p>`,
      footer: `<button type="button" class="btn secondary" data-confirm-no>取消</button><button type="button" class="btn${state.danger ? " danger" : ""}" data-confirm-yes>${esc(state.okText || "确认")}</button>`
    });
  }

  function stashModal() {
    const data = { fields: {}, switches: {} };
    document.querySelectorAll(".modal-mask input, .modal-mask select, .modal-mask textarea").forEach((el) => {
      if (!el.id || el.closest("#confirmModalMask")) return;
      if (el.type === "file") return;
      data.fields[el.id] = el.type === "checkbox" ? el.checked : el.value;
    });
    document.querySelectorAll(".modal-mask .switch").forEach((el) => {
      if (el.id) data.switches[el.id] = el.getAttribute("aria-checked") === "true";
    });
    return data;
  }

  function restoreModal(data) {
    if (!data) return;
    Object.keys(data.fields || {}).forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.closest("#confirmModalMask")) return;
      if (el.type === "checkbox") el.checked = !!data.fields[id];
      else el.value = data.fields[id];
    });
    Object.keys(data.switches || {}).forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const on = !!data.switches[id];
      btn.setAttribute("aria-checked", on ? "true" : "false");
      btn.classList.toggle("on", on);
      const text = document.querySelector(`[data-switch-text="${id}"]`);
      if (text) text.textContent = on ? "启用" : "停用";
    });
  }

  function snapshot(root) {
    const box = root || document.querySelector(".modal-bd");
    if (!box) return "";
    return [...box.querySelectorAll("input, select, textarea")].map((el) => {
      if (el.type === "file") return el.id + ":" + ((el.files && el.files[0] && el.files[0].name) || "");
      if (el.type === "checkbox") return el.id + ":" + el.checked;
      return (el.id || el.name || "") + ":" + el.value;
    }).join("|") + "|" + [...box.querySelectorAll(".switch")].map((el) => el.id + ":" + el.getAttribute("aria-checked")).join("|");
  }

  function bindModal(opts) {
    const mask = document.getElementById(opts.maskId || "appModalMask");
    if (!mask) return;
    const close = () => opts.onClose && opts.onClose();
    mask.onclick = (ev) => {
      if (ev.target !== mask) return;
      if ((opts.kind || mask.dataset.modalKind) === "detail") close();
      else if (opts.onMask) opts.onMask();
      else close();
    };
    const dialog = mask.querySelector(".modal");
    if (dialog) dialog.onclick = (ev) => ev.stopPropagation();
    mask.querySelectorAll("[data-modal-close]").forEach((btn) => { btn.onclick = close; });
  }

  function syncOpen() {
    const open = !!document.querySelector(".modal-mask");
    document.body.classList.toggle("modal-open", open);
    if (open) {
      const focusable = document.querySelector(".modal input:not([disabled]):not([type=hidden]), .modal select, .modal textarea, .modal-ft .btn, .modal-ft button");
      if (focusable) focusable.focus();
    }
  }

  window.WMS_KIT = {
    modal, switchField, switchOn, bindSwitches, ops, bindOpsMore, confirmModal, snapshot, stashModal, restoreModal, bindModal, syncOpen, esc
  };
})();
