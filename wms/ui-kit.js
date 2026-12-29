(function () {
  const SIZE = { confirm: 420, compact: 640, detail: 720, form: 760, import: 860, wide: 900 };
  let comboState = null;
  let tipTimer = null;
  let tipNode = null;

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function fieldKind(label, id) {
    const lab = String(label || "");
    const key = String(id || "");
    if (/备注|描述|地址|原因|说明|规则/.test(lab) || /Remark|Desc|Note|Addr/i.test(key)) return "area";
    if (/数量|安全库存|重量|净重|自重|承重|长度|宽度|高度|装数|电池数|盒数|排序|顺序|费用|金额|单价|容量|层号|格号/.test(lab)) return "qty";
    if (/混放|是否|类型|分类|渠道|状态|单位|默认/.test(lab)) return "plain";
    if (/关联SKU|^SKU$/.test(lab) || (/sku/i.test(key) && !/mix/i.test(key))) return "long";
    if (/产品包装盒|小包装盒|大外箱|内衬/.test(lab)) return "long";
    return "plain";
  }

  function fieldClass(kind) {
    if (kind === "area") return "span-all";
    if (kind === "long") return "span-2";
    if (kind === "qty") return "field-qty";
    return "";
  }

  function field(id, label, value, req, extra, errors) {
    extra = extra || "";
    const kind = fieldKind(label, id);
    const readonly = /\b(disabled|readonly)\b/.test(extra);
    const spanAll = /\bspan-all\b/.test(extra);
    const span2 = /\bspan-2\b/.test(extra);
    extra = extra.replace(/\bdisabled\b/g, "").replace(/\breadonly\b/g, "").replace(/\bspan-all\b/g, "").replace(/\bspan-2\b/g, "").trim();
    const err = errors && errors[id] ? `<span class="field-error">${esc(errors[id])}</span>` : "";
    const hint = readonly ? `<span class="field-hint">不可修改</span>` : "";
    const cls = spanAll ? "span-all" : (span2 ? "span-2" : fieldClass(kind));
    const ro = readonly ? ` readonly class="is-readonly"` : "";
    const control = kind === "area"
      ? `<textarea id="${esc(id)}"${ro} ${extra}>${esc(value ?? "")}</textarea>`
      : `<input id="${esc(id)}" value="${esc(value ?? "")}"${ro} ${extra} />`;
    return `<label class="${cls}"><span class="lbl">${label}${req ? '<span class="req">*</span>' : ""}</span>${control}${hint}${err}</label>`;
  }

  function select(id, label, value, options, req, extra) {
    extra = extra || "";
    const kind = fieldKind(label, id);
    const cls = /\bspan-all\b/.test(extra) ? "span-all" : (/\bspan-2\b/.test(extra) ? "span-2" : fieldClass(kind === "qty" ? "plain" : kind));
    return `<label class="${cls}"><span class="lbl">${label}${req ? '<span class="req">*</span>' : ""}</span><select id="${esc(id)}">${(options || []).map((o) => {
      const val = typeof o === "string" ? o : o.value;
      const text = typeof o === "string" ? o : o.label;
      const disabled = typeof o === "object" && o.disabled ? " disabled" : "";
      const reason = typeof o === "object" && o.reason ? ` data-reason="${esc(o.reason)}"` : "";
      return `<option value="${esc(val)}" ${String(value) === String(val) ? "selected" : ""}${disabled}${reason}>${esc(text)}</option>`;
    }).join("")}</select></label>`;
  }

  function modal(opts) {
    const size = opts.size || "form";
    const width = typeof opts.width === "number" ? opts.width : (SIZE[size] || 760);
    const maskId = opts.maskId || "appModalMask";
    const kind = opts.kind || size;
    return `<div class="modal-mask" id="${esc(maskId)}" data-modal-kind="${esc(kind)}">
      <div class="modal modal-${esc(size)}" role="dialog" aria-modal="true" aria-labelledby="${esc(maskId)}Title" style="width:min(${width}px, calc(100vw - 32px))">
        <div class="modal-hd">
          <h2 id="${esc(maskId)}Title" title="${esc(opts.title || "")}">${esc(opts.title || "")}</h2>
          <button type="button" class="modal-x" data-modal-close aria-label="关闭">×</button>
        </div>
        <div class="modal-bd">${opts.body || ""}</div>
        <div class="modal-ft">${opts.footer || ""}</div>
      </div>
    </div>`;
  }

  function check(opts) {
    opts = opts || {};
    const checked = opts.checked ? " checked" : "";
    const id = opts.id ? ` id="${esc(opts.id)}"` : "";
    const aria = opts.label ? ` aria-label="${esc(opts.label)}"` : "";
    return `<label class="check"><input type="checkbox"${id} ${opts.attrs || ""}${aria}${checked} /></label>`;
  }

  function radio(opts) {
    opts = opts || {};
    const checked = opts.checked ? " checked" : "";
    const id = opts.id ? ` id="${esc(opts.id)}"` : "";
    const name = opts.name ? ` name="${esc(opts.name)}"` : "";
    const value = opts.value != null ? ` value="${esc(opts.value)}"` : "";
    const aria = opts.label ? ` aria-label="${esc(opts.label)}"` : "";
    return `<label class="radio"><input type="radio"${id}${name}${value}${aria}${checked} /></label>`;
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
      const comboBtn = el.closest(".combo") && el.closest(".combo").querySelector(".combo-btn");
      if (comboBtn && el.tagName === "SELECT") {
        const current = el.options[el.selectedIndex];
        comboBtn.textContent = current ? current.textContent : "请选择";
      }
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
      const focusable = document.querySelector(".modal-bd input:not([readonly]):not([type=hidden]):not(.combo-native), .modal-bd textarea:not([readonly]), .modal-bd .combo-btn, .modal-ft .btn, .modal-ft button");
      if (focusable) focusable.focus();
    }
  }

  function hideTip() {
    clearTimeout(tipTimer);
    if (tipNode) tipNode.remove();
    tipNode = null;
  }

  function showTip(el, text) {
    hideTip();
    if (!text) return;
    tipTimer = setTimeout(() => {
      const box = el.getBoundingClientRect();
      tipNode = document.createElement("div");
      tipNode.className = "ui-tip";
      tipNode.textContent = text;
      document.body.appendChild(tipNode);
      const tipBox = tipNode.getBoundingClientRect();
      let left = box.left;
      let top = box.bottom + 4;
      if (left + tipBox.width > window.innerWidth - 8) left = window.innerWidth - tipBox.width - 8;
      if (top + tipBox.height > window.innerHeight - 8) top = box.top - tipBox.height - 4;
      tipNode.style.left = Math.max(8, left) + "px";
      tipNode.style.top = Math.max(8, top) + "px";
    }, 300);
  }

  function bindTips() {
    document.querySelectorAll("[data-tip]").forEach((el) => {
      const text = el.getAttribute("data-tip") || "";
      el.onmouseenter = () => {
        if (el.scrollWidth > el.clientWidth + 1 || el.classList.contains("force-tip")) showTip(el, text);
      };
      el.onmouseleave = hideTip;
      el.onfocus = () => {
        if (el.scrollWidth > el.clientWidth + 1 || el.classList.contains("force-tip")) showTip(el, text);
      };
      el.onblur = hideTip;
    });
  }

  function closeCombo() {
    if (!comboState) return;
    if (comboState.panel) comboState.panel.remove();
    if (comboState.wrap) comboState.wrap.classList.remove("open");
    comboState = null;
    document.removeEventListener("mousedown", onComboDoc, true);
    window.removeEventListener("resize", placeCombo);
    document.removeEventListener("scroll", placeCombo, true);
  }

  function onComboDoc(ev) {
    if (!comboState) return;
    if (comboState.panel.contains(ev.target) || comboState.btn.contains(ev.target)) return;
    closeCombo();
  }

  function placeCombo() {
    if (!comboState) return;
    const box = comboState.btn.getBoundingClientRect();
    const modalBd = comboState.btn.closest(".modal-bd");
    if (modalBd) {
      const area = modalBd.getBoundingClientRect();
      if (box.bottom < area.top || box.top > area.bottom) { closeCombo(); return; }
    }
    const panel = comboState.panel;
    const triggerW = Math.round(box.width);
    const viewMax = window.innerWidth - 32;
    const expandMax = Math.min(480, viewMax);
    panel.style.width = "max-content";
    const contentW = Math.ceil(panel.scrollWidth);
    let width = triggerW;
    if (contentW > triggerW + 8) width = Math.min(Math.max(triggerW, contentW), Math.max(triggerW, expandMax));
    width = Math.min(width, viewMax);
    panel.style.width = width + "px";
    let left = box.left;
    if (left + width > window.innerWidth - 16) left = window.innerWidth - width - 16;
    let top = box.bottom + 4;
    const height = Math.min(280, panel.scrollHeight || 280);
    if (top + height > window.innerHeight - 16) top = Math.max(16, box.top - height - 4);
    panel.style.left = Math.max(16, left) + "px";
    panel.style.top = top + "px";
  }

  function optionParts(opt) {
    const text = (opt.textContent || "").trim();
    const bits = text.split(/\s+\/\s+/);
    return { main: bits[0] || text, sub: bits.slice(1).join(" / ") };
  }

  function renderComboOptions(select, query) {
    const q = String(query || "").trim().toLowerCase();
    const opts = [...select.options].filter((opt) => {
      if (!q) return true;
      return (opt.textContent + " " + opt.value).toLowerCase().includes(q);
    });
    if (!opts.length) return `<div class="combo-empty">没有匹配的选项</div>`;
    return opts.map((opt) => {
      const parts = optionParts(opt);
      const disabled = opt.disabled;
      const reason = opt.getAttribute("data-reason") || (disabled ? "当前不可选" : "");
      return `<button type="button" class="combo-opt${opt.selected ? " active" : ""}" data-value="${esc(opt.value)}" ${disabled ? "disabled" : ""}>
        <span>${esc(parts.main)}</span>
        ${parts.sub || reason ? `<small>${esc(parts.sub || reason)}</small>` : ""}
      </button>`;
    }).join("");
  }

  function openCombo(select, wrap, btn) {
    closeCombo();
    const panel = document.createElement("div");
    panel.className = "combo-panel";
    const optionCount = select.options.length;
    const longList = /sku|cust|cell|loc|zone|mat|pack|scheme/i.test(select.id || "");
    const searchable = optionCount > 8 || (longList && optionCount > 6);
    panel.innerHTML = `${searchable ? `<div class="combo-search"><input type="search" placeholder="搜索编码或名称" /></div>` : ""}<div class="combo-list">${renderComboOptions(select, "")}</div>`;
    document.body.appendChild(panel);
    comboState = { select, wrap, btn, panel };
    wrap.classList.add("open");
    placeCombo();
    const search = panel.querySelector("input");
    if (search) {
      search.focus();
      search.oninput = () => { panel.querySelector(".combo-list").innerHTML = renderComboOptions(select, search.value); bindComboList(select, panel); };
    }
    bindComboList(select, panel);
    document.addEventListener("mousedown", onComboDoc, true);
    window.addEventListener("resize", placeCombo);
    document.addEventListener("scroll", placeCombo, true);
  }

  function bindComboList(select, panel) {
    panel.querySelectorAll(".combo-opt").forEach((optBtn) => {
      optBtn.onclick = () => {
        if (optBtn.disabled) return;
        select.value = optBtn.getAttribute("data-value");
        select.dispatchEvent(new Event("change", { bubbles: true }));
        const btn = comboState && comboState.btn;
        if (btn) btn.textContent = select.options[select.selectedIndex] ? select.options[select.selectedIndex].textContent : "";
        closeCombo();
        if (btn) btn.focus();
      };
    });
  }

  function bindCombos() {
    closeCombo();
    document.querySelectorAll("select").forEach((select) => {
      if (select.closest(".topbar") || select.dataset.comboBound) return;
      select.dataset.comboBound = "1";
      const wrap = document.createElement("div");
      wrap.className = "combo";
      select.parentNode.insertBefore(wrap, select);
      wrap.appendChild(select);
      select.classList.add("combo-native");
      select.tabIndex = -1;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "combo-btn";
      btn.setAttribute("aria-haspopup", "listbox");
      const current = select.options[select.selectedIndex];
      btn.textContent = current ? current.textContent : "请选择";
      btn.disabled = select.disabled;
      wrap.appendChild(btn);
      btn.onclick = (ev) => {
        ev.preventDefault();
        if (btn.disabled) return;
        if (comboState && comboState.select === select) closeCombo();
        else openCombo(select, wrap, btn);
      };
      btn.onkeydown = (ev) => {
        if (ev.key === "ArrowDown" || ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          openCombo(select, wrap, btn);
        }
      };
    });
  }

  function classifyHeader(text) {
    const t = String(text || "").replace(/\s/g, "");
    if (t === "操作") return "ops";
    if (t === "选择") return "check";
    if (/SKU|编码|库位|箱号|单号|调拨单|工单|RMA|批次|DPP|物料/.test(t)) return "code";
    if (/名称|客户|包装|方案|仓库$/.test(t) && !/编码/.test(t)) return "name";
    if (/备注|原因|说明/.test(t)) return "note";
    if (/时间|日期/.test(t)) return "time";
    return "";
  }

  function enhanceTables() {
    document.querySelectorAll("table").forEach((tableEl) => {
      const heads = [...tableEl.querySelectorAll("thead th")];
      heads.forEach((th, i) => {
        const kind = classifyHeader(th.textContent);
        if (!kind) return;
        th.classList.add("col-" + kind);
        if (kind === "code") th.classList.add("mono");
        tableEl.querySelectorAll("tbody tr").forEach((row) => {
          const cell = row.children[i];
          if (!cell || cell.querySelector(".empty") || cell.classList.contains("empty")) return;
          cell.classList.add("col-" + kind);
          if (kind === "code") cell.classList.add("mono");
          const text = (cell.textContent || "").trim();
          if (kind !== "ops" && kind !== "check" && text && text !== "—") {
            cell.setAttribute("data-tip", text);
            if (!cell.getAttribute("tabindex")) cell.tabIndex = 0;
          }
        });
      });
    });
    document.querySelectorAll(".filters input, .toolbar input").forEach((el) => {
      const ph = (el.getAttribute("placeholder") || "") + (el.id || "");
      if (/SKU|单号|客户|编码|名称|库位/.test(ph)) el.classList.add("filter-key");
    });
    document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=file]), .combo-btn, h1, .page-title, .modal-hd h2").forEach((el) => {
      const text = el.tagName === "INPUT" ? el.value : (el.textContent || "").trim();
      if (text) el.setAttribute("data-tip", text);
    });
    document.querySelectorAll(".kv-grid > div").forEach((box) => {
      const label = box.querySelector("span");
      const value = box.querySelector("b");
      if (!label || !value) return;
      if (/SKU|编码|库位|箱号|单号/.test(label.textContent || "")) value.classList.add("mono");
    });
  }

  function bindUi() {
    enhanceTables();
    bindCombos();
    bindTips();
  }

  if (!window.WMS_KIT_ESC) {
    window.WMS_KIT_ESC = true;
    document.addEventListener("keydown", (ev) => {
      if (ev.key !== "Escape" || !comboState) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      const btn = comboState.btn;
      closeCombo();
      if (btn) btn.focus();
    }, true);
  }

  window.WMS_KIT = {
    modal, switchField, switchOn, bindSwitches, ops, bindOpsMore, confirmModal, snapshot, stashModal, restoreModal, bindModal, syncOpen, esc,
    field, select, check, radio, bindUi, closeCombo, isComboOpen: () => !!comboState,
    formSize: (count) => (count <= 5 ? "compact" : count >= 12 ? "wide" : "form")
  };
})();
