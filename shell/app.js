(function () {
  const cfg = window.APP_CONFIG;
  if (!cfg) return;

  const $ = (sel, root) => (root || document).querySelector(sel);
  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  const systems = [
    ["/wms/index.html", "仓库管理"],
    ["/ops/index.html", "OPS"],
    ["/pmc/index.html", "PMC"]
  ];

  let openGroups = new Set(cfg.groups.map((g) => g.name));
  let openSubs = new Set();
  let detailId = "";

  function currentHash() {
    return location.hash || cfg.defaultHash;
  }

  function walkItems(items, group, parent) {
    const pages = [];
    (items || []).forEach((item) => {
      if (item.children) {
        pages.push(...walkItems(item.children, group, item.label));
      } else if (item.href) {
        pages.push({ href: item.href, label: item.label, group, parent: parent || group });
      }
    });
    return pages;
  }

  function allPages() {
    return cfg.groups.flatMap((group) => walkItems(group.items, group.name));
  }

  function findPage(hash) {
    return allPages().find((page) => page.href === hash) || null;
  }

  function pageDef(hash) {
    return (cfg.pages && cfg.pages[hash]) || null;
  }

  function itemHtml(item, hash, level) {
    const cls = level === 3 ? "erp-l3" : "erp-l2";
    if (item.children) {
      const subOpen = openSubs.has(item.label) || item.children.some((child) => child.href === hash);
      return `<div class="erp-group ${subOpen ? "open" : ""}">
        <button class="${cls}" type="button" data-sub="${esc(item.label)}"><span>${esc(item.label)}</span><span class="erp-chev">${subOpen ? "▾" : "▸"}</span></button>
        <div class="erp-children">
          ${item.children.map((child) => itemHtml(child, hash, 3)).join("")}
        </div>
      </div>`;
    }
    return `<a class="${cls} ${hash === item.href ? "active" : ""}" href="${item.href}">${esc(item.label)}</a>`;
  }

  function navHtml(hash) {
    if (cfg.flatNav) {
      return cfg.groups.flatMap((group) => group.items).map((item) => itemHtml(item, hash, 2)).join("");
    }
    return cfg.groups.map((group) => {
      const open = openGroups.has(group.name);
      return `<div class="erp-group ${open ? "open" : ""}">
        <button class="erp-l1" type="button" data-group="${esc(group.name)}"><span>${esc(group.name)}</span><span class="erp-chev">${open ? "▾" : "▸"}</span></button>
        <div class="erp-children">
          ${group.items.map((item) => itemHtml(item, hash, 2)).join("")}
        </div>
      </div>`;
    }).join("");
  }

  function filterHtml(page) {
    const filters = page.filters || [];
    const tabs = page.tabs || [];
    return `
      ${tabs.length ? `<div class="erp-tabs">${tabs.map((tab, i) => `<button class="erp-tab ${i === 0 ? "active" : ""}" type="button">${esc(tab)}</button>`).join("")}</div>` : ""}
      <div class="erp-filters">
        ${filters.map((filter) => `<label>${esc(filter.label)}<input placeholder="${esc(filter.placeholder || "")}" /></label>`).join("")}
        ${(page.actions || []).map((action, i) => `<button class="erp-btn ${i === 0 ? "primary" : ""}" type="button">${esc(action)}</button>`).join("")}
        <button class="erp-btn primary" type="button">查询</button>
        <button class="erp-btn" type="button">重置</button>
      </div>`;
  }

  function tableHtml(page) {
    const cols = page.columns || [];
    const rows = page.rows || [];
    return `<div class="erp-table-wrap"><table class="erp-table">
      <thead><tr>${cols.map((col) => `<th>${esc(col)}</th>`).join("")}<th>操作</th></tr></thead>
      <tbody>
        ${rows.map((row) => `<tr>
          ${row.cells.map((cell) => `<td>${esc(cell)}</td>`).join("")}
          <td><button class="erp-link" type="button" data-detail="${esc(row.id)}">查看</button></td>
        </tr>`).join("") || `<tr><td colspan="${cols.length + 1}">暂无数据</td></tr>`}
      </tbody>
    </table></div>
    <div class="erp-pager">共 ${rows.length} 条记录　‹　1　›</div>`;
  }

  function detailHtml(page, row) {
    const detail = (cfg.details && cfg.details[row.id]) || {
      title: page.title + "详情",
      fields: page.columns.map((col, i) => [col, row.cells[i]]),
      lines: []
    };
    return `<div class="erp-detail">
      <div class="erp-actions"><button class="erp-btn" type="button" data-back>返回</button></div>
      <h1>${esc(detail.title)}</h1>
      <div class="erp-kv">${detail.fields.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("")}</div>
      ${detail.actions ? `<div class="erp-actions">${detail.actions.map((action) => `<button class="erp-btn primary" type="button" ${action.indexOf("PMC") >= 0 ? "data-to-pmc" : ""}>${esc(action)}</button>`).join("")}</div>` : ""}
      ${detail.lines && detail.lines.length ? `<div class="erp-table-wrap"><table class="erp-table">
        <thead><tr>${detail.lineColumns.map((col) => `<th>${esc(col)}</th>`).join("")}</tr></thead>
        <tbody>${detail.lines.map((line) => `<tr>${line.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>` : ""}
    </div>`;
  }

  function layout(hash) {
    const page = findPage(hash);
    const def = pageDef(hash);
    const row = detailId && def ? (def.rows || []).find((item) => item.id === detailId) : null;
    const title = page ? page.label : "页面不存在";
    return `
      <header class="erp-top">
        <div class="erp-logo">CS</div>
        <nav class="erp-mods">
          ${systems.map(([href, label]) => `<button class="erp-mod ${href.indexOf("/" + cfg.id + "/") >= 0 ? "active" : ""}" type="button" data-sys="${href}">${esc(label)}</button>`).join("")}
        </nav>
        <div class="erp-user"><span>示例环境</span><span class="erp-avatar">演</span><span>演示账号</span></div>
      </header>
      <div class="erp-body">
        <aside class="erp-side">
          <div class="erp-side-title">${esc(cfg.name)}</div>
          ${navHtml(hash)}
        </aside>
        <section class="erp-main">
          <div class="erp-tags"><span class="erp-tag">${esc(title)}</span></div>
          <div class="erp-content">
            ${!page || !def
              ? `<div class="erp-detail"><h1>页面不存在</h1></div>`
              : row ? detailHtml(def, row) : `${filterHtml(def)}${tableHtml(def)}`}
          </div>
        </section>
      </div>`;
  }

  function bind() {
    document.querySelectorAll("[data-sys]").forEach((btn) => {
      btn.onclick = () => { location.href = btn.dataset.sys; };
    });
    document.querySelectorAll("[data-group]").forEach((btn) => {
      btn.onclick = () => {
        if (openGroups.has(btn.dataset.group)) openGroups.delete(btn.dataset.group);
        else openGroups.add(btn.dataset.group);
        render();
      };
    });
    document.querySelectorAll("[data-sub]").forEach((btn) => {
      btn.onclick = () => {
        if (openSubs.has(btn.dataset.sub)) openSubs.delete(btn.dataset.sub);
        else openSubs.add(btn.dataset.sub);
        render();
      };
    });
    document.querySelectorAll("[data-detail]").forEach((btn) => {
      btn.onclick = () => { detailId = btn.dataset.detail; render(); };
    });
    const back = $("[data-back]");
    if (back) back.onclick = () => { detailId = ""; render(); };
    const toPmc = $("[data-to-pmc]");
    if (toPmc) toPmc.onclick = () => { location.href = "/pmc/index.html#/scheduling"; };
  }

  function render() {
    const hash = currentHash();
    const page = findPage(hash);
    document.title = page ? `CameronSino - ${page.label}` : "CameronSino";
    document.getElementById("app").innerHTML = layout(hash);
    bind();
  }

  window.addEventListener("hashchange", () => {
    detailId = "";
    render();
  });
  if (!location.hash) location.hash = cfg.defaultHash;
  render();
})();
