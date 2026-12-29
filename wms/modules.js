(function () {
  const configs = {
    ops: window.OPS_CONFIG,
    pmc: window.PMC_CONFIG
  };
  const defaults = {
    ops: "#/ops/b2b-processing",
    pmc: "#/pmc/scheduling"
  };
  const labels = {
    ops: "OPS",
    pmc: "PMC"
  };

  let detailId = "";
  let openGroups = new Set(["B2B订单处理", "B2D订单管理", "PMC"]);
  let openSubs = new Set();

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function kit() { return window.WMS_KIT; }
  function ui() { return window.WMS_UI; }

  function isModuleHash(hash) {
    return /^#\/(ops|pmc)(\/|$)/.test(hash || "");
  }
  function moduleOf(hash) {
    if ((hash || "").indexOf("#/ops") === 0) return "ops";
    if ((hash || "").indexOf("#/pmc") === 0) return "pmc";
    return "";
  }
  function localHash(hash) {
    const id = moduleOf(hash);
    if (!id) return hash;
    const rest = hash.slice(("#/" + id).length);
    return rest ? "#" + rest : (configs[id] && configs[id].defaultHash) || "#/";
  }
  function moduleHash(id, href) {
    return "#/" + id + String(href || "").replace(/^#/, "");
  }
  function defaultHash(id) {
    return defaults[id] || "#/home";
  }

  function walkItems(items, group, parent) {
    const pages = [];
    (items || []).forEach((item) => {
      if (item.children) pages.push(...walkItems(item.children, group, item.label));
      else if (item.href) pages.push({ href: item.href, label: item.label, group, parent: parent || group });
    });
    return pages;
  }
  function allPages(id) {
    const cfg = configs[id];
    if (!cfg) return [];
    return cfg.groups.flatMap((group) => walkItems(group.items, group.name));
  }
  function findPage(hash) {
    const id = moduleOf(hash);
    if (!id) return null;
    let local = localHash(hash);
    if (id === "pmc" && local.indexOf("#/packing-detail/") === 0) local = "#/packing";
    if (id === "ops" && window.OPS_UI) local = OPS_UI.listParent(hash);
    const page = allPages(id).find((item) => item.href === local);
    return page ? Object.assign({ module: id }, page, { href: moduleHash(id, page.href) }) : null;
  }
  function pageDef(hash) {
    const id = moduleOf(hash);
    const cfg = configs[id];
    if (!cfg) return null;
    return (cfg.pages && cfg.pages[localHash(hash)]) || null;
  }

  function itemHtml(id, item, hash, level) {
    const local = localHash(hash);
    const cls = level === 3 ? "erp-l3" : "erp-l2";
    if (item.children) {
      const subOpen = openSubs.has(item.label) || item.children.some((child) => child.href === local || (id === "ops" && window.OPS_UI && OPS_UI.listParent(hash) === child.href));
      return `<div class="erp-group ${subOpen ? "open" : ""}">
        <button class="${cls}" type="button" data-sub="${esc(item.label)}"><span>${esc(item.label)}</span><span class="erp-chev">${subOpen ? "▾" : "▸"}</span></button>
        <div class="erp-children">${item.children.map((child) => itemHtml(id, child, hash, 3)).join("")}</div>
      </div>`;
    }
    const href = moduleHash(id, item.href);
    const active = hash === href
      || (href === "#/pmc/packing" && (hash || "").indexOf("#/pmc/packing-detail/") === 0)
      || (id === "ops" && window.OPS_UI && ("#/ops" + OPS_UI.listParent(hash).replace(/^#/, "")) === href);
    return `<a class="${cls} ${active ? "active" : ""}" href="${href}">${esc(item.label)}</a>`;
  }
  function navHtml(hash) {
    const id = moduleOf(hash);
    const cfg = configs[id];
    if (!cfg) return "";
    if (cfg.flatNav) return cfg.groups.flatMap((group) => group.items).map((item) => itemHtml(id, item, hash, 2)).join("");
    return cfg.groups.map((group) => {
      const open = openGroups.has(group.name);
      return `<div class="erp-group ${open ? "open" : ""}">
        <button class="erp-l1" type="button" data-group="${esc(group.name)}"><span>${esc(group.name)}</span><span class="erp-chev">${open ? "▾" : "▸"}</span></button>
        <div class="erp-children">${group.items.map((item) => itemHtml(id, item, hash, 2)).join("")}</div>
      </div>`;
    }).join("");
  }
  function searchHits(text) {
    const q = String(text || "").trim();
    if (!q) return [];
    return ["ops", "pmc"].flatMap((id) => allPages(id)
      .filter((page) => page.label.includes(q) || page.group.includes(q) || labels[id].includes(q))
      .map((page) => [moduleHash(id, page.href), page.label, labels[id] + " / " + page.group]));
  }
  function groupNames(id) {
    const cfg = configs[id];
    if (!cfg) return [];
    if (cfg.flatNav) return [labels[id]];
    return cfg.groups.map((group) => group.name);
  }

  function filterHtml(def) {
    const filters = def.filters || [];
    const tabs = def.tabs || [];
    return `
      ${tabs.length ? `<div class="erp-tabs">${tabs.map((tab, i) => `<button class="erp-tab ${i === 0 ? "active" : ""}" type="button">${esc(tab)}</button>`).join("")}</div>` : ""}
      <div class="erp-filters">
        ${filters.map((filter) => `<label>${esc(filter.label)}<input placeholder="${esc(filter.placeholder || "")}" /></label>`).join("")}
        ${(def.actions || []).map((action, i) => `<button class="erp-btn ${i === 0 ? "primary" : ""}" type="button">${esc(action)}</button>`).join("")}
        <button class="erp-btn primary" type="button">查询</button>
        <button class="erp-btn" type="button">重置</button>
      </div>`;
  }
  function tableHtml(def) {
    const cols = def.columns || [];
    const rows = def.rows || [];
    return `<div class="erp-table-wrap"><table class="erp-table">
      <thead><tr>${cols.map((col) => `<th>${esc(col)}</th>`).join("")}<th>操作</th></tr></thead>
      <tbody>
        ${rows.map((row) => `<tr>${row.cells.map((cell) => `<td>${esc(cell)}</td>`).join("")}<td><button class="erp-link" type="button" data-detail="${esc(row.id)}">查看</button></td></tr>`).join("") || `<tr><td colspan="${cols.length + 1}">暂无数据</td></tr>`}
      </tbody>
    </table></div>
    <div class="erp-pager">共 ${rows.length} 条记录　‹　1　›</div>`;
  }
  function detailHtml(id, def, row) {
    const cfg = configs[id];
    const detail = (cfg.details && cfg.details[row.id]) || {
      title: def.title + "详情",
      fields: (def.columns || []).map((col, i) => [col, row.cells[i]]),
      lines: []
    };
    return `<div class="erp-detail">
      <div class="erp-actions"><button class="erp-btn" type="button" data-back>返回</button></div>
      <h1>${esc(detail.title)}</h1>
      <div class="erp-kv">${detail.fields.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v || "—")}</b></div>`).join("")}</div>
      ${detail.actions ? `<div class="erp-actions">${detail.actions.map((action) => `<button class="erp-btn primary" type="button" ${action.indexOf("PMC") >= 0 ? "data-to-pmc" : ""}>${esc(action)}</button>`).join("")}</div>` : ""}
      ${detail.lines && detail.lines.length ? `<div class="erp-table-wrap"><table class="erp-table">
        <thead><tr>${detail.lineColumns.map((col) => `<th>${esc(col)}</th>`).join("")}</tr></thead>
        <tbody>${detail.lines.map((line) => `<tr>${line.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>` : ""}
    </div>`;
  }

  function shell(hash) {
    const id = moduleOf(hash) || "ops";
    const cfg = configs[id];
    const page = findPage(hash);
    const def = pageDef(hash);
    const packing = window.PMC_PACKING && PMC_PACKING.isPackingHash(hash);
    const opsPage = id === "ops" && window.OPS_UI && OPS_UI.isOpsHash(hash);
    const row = !packing && !opsPage && detailId && def ? (def.rows || []).find((item) => item.id === detailId) : null;
    const title = opsPage ? OPS_UI.titleOf(hash) : (packing ? PMC_PACKING.titleOf(hash) : (page ? page.label : "页面不存在"));
    const switchOptions = [
      ["wms", "WMS 仓库管理"],
      ["ops", "OPS 订单履约"],
      ["pmc", "PMC 生产计划"]
    ];
    const currentSwitch = switchOptions.find((item) => item[0] === id) || switchOptions[1];
    const html = `
      <header class="erp-top">
        <div class="erp-logo">CS</div>
        <div class="erp-switch" id="sysSwitch">
          <button class="erp-switch-btn" type="button" aria-label="切换模块" aria-haspopup="listbox" aria-expanded="false">
            <span>${esc(currentSwitch[1])}</span>
            <span class="erp-switch-caret" aria-hidden="true"></span>
          </button>
          <div class="erp-switch-menu" role="listbox" hidden>
            ${switchOptions.map(([value, label]) => `<button type="button" role="option" data-mod="${value}" aria-selected="${id === value ? "true" : "false"}" class="${id === value ? "active" : ""}">${esc(label)}</button>`).join("")}
          </div>
        </div>
        <div class="erp-user"><span>示例环境</span><span class="erp-avatar">演</span><span>演示账号</span></div>
      </header>
      <div class="erp-body">
        <aside class="erp-side">
          <div class="erp-side-title">${esc(cfg ? cfg.name : labels[id])}</div>
          ${navHtml(hash)}
        </aside>
        <section class="erp-main">
          <div class="erp-tags"><span class="erp-tag">${esc(title)}</span></div>
          <div class="erp-content">
            ${opsPage
              ? OPS_UI.contentHtml(hash)
              : packing
              ? PMC_PACKING.contentHtml(hash)
              : (!page || !def
              ? `<div class="erp-detail"><h1>页面不存在</h1></div>`
              : row ? detailHtml(id, def, row) : `${filterHtml(def)}${tableHtml(def)}`)}
          </div>
        </section>
      </div>`;
    return { title: `CameronSino - ${title}`, html };
  }

  function bind(ctx) {
    const sysSwitch = document.getElementById("sysSwitch");
    if (sysSwitch) {
      const trigger = sysSwitch.querySelector(".erp-switch-btn");
      const menu = sysSwitch.querySelector(".erp-switch-menu");
      const close = () => {
        sysSwitch.classList.remove("open");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
        if (menu) menu.hidden = true;
      };
      if (trigger && menu) {
        trigger.onclick = (ev) => {
          ev.stopPropagation();
          const open = menu.hidden;
          sysSwitch.classList.toggle("open", open);
          trigger.setAttribute("aria-expanded", open ? "true" : "false");
          menu.hidden = !open;
          if (open) document.addEventListener("click", close, { once: true });
        };
      }
      sysSwitch.querySelectorAll("[data-mod]").forEach((btn) => {
        btn.onclick = (ev) => {
          ev.stopPropagation();
          const next = btn.dataset.mod;
          location.hash = next === "ops" || next === "pmc" ? defaultHash(next) : "#/home";
        };
      });
    }
    document.querySelectorAll("[data-group]").forEach((btn) => {
      btn.onclick = () => {
        if (openGroups.has(btn.dataset.group)) openGroups.delete(btn.dataset.group);
        else openGroups.add(btn.dataset.group);
        ctx.render();
      };
    });
    document.querySelectorAll("[data-sub]").forEach((btn) => {
      btn.onclick = () => {
        if (openSubs.has(btn.dataset.sub)) openSubs.delete(btn.dataset.sub);
        else openSubs.add(btn.dataset.sub);
        ctx.render();
      };
    });
    if (window.PMC_PACKING && PMC_PACKING.isPackingHash(location.hash || "")) PMC_PACKING.bind(ctx);
    if (window.OPS_UI && OPS_UI.isOpsHash(location.hash || "")) OPS_UI.bind(ctx);
    document.querySelectorAll("[data-detail]").forEach((btn) => {
      btn.onclick = () => { detailId = btn.dataset.detail; ctx.render(); };
    });
    const back = document.querySelector("[data-back]");
    if (back) back.onclick = () => { detailId = ""; ctx.render(); };
    const toPmc = document.querySelector("[data-to-pmc]");
    if (toPmc) toPmc.onclick = () => { detailId = ""; location.hash = defaultHash("pmc"); };
  }

  function resetView() {
    detailId = "";
    if (window.PMC_PACKING) PMC_PACKING.resetView();
    if (window.OPS_UI) OPS_UI.resetView();
  }

  window.WMS_MODULES = {
    isModuleHash,
    moduleOf,
    defaultHash,
    findPage,
    shell,
    bind,
    resetView,
    label: (id) => labels[id] || ""
  };
})();
