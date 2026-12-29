(function () {
  const routes = window.WMS_ROUTES || [];

  let state = WMS.load();
  let flash = null;
  let navOpen = false;
  let openNav = null;
  let lastNavHash = null;
  let searchText = "";
  let asnTab = "";
  let masterWh = "";
  let masterZone = "";
  let masterLoc = "";
  let openZones = {};
  let locCodeQ = "";
  let invFocus = "";
  let locKindQ = "";
  let locUsageQ = "";
  let whEdit = null;
  let whDraft = null;
  let whErrors = {};
  let flashTimer = null;
  let confirmKey = "";
  let confirmTimer = null;
  let escArmed = false;
  let lastHash = "";
  let lastPcHash = "#/home";
  try {
    const savedPc = sessionStorage.getItem("cs-wms-pc-hash");
    if (savedPc && savedPc.indexOf("#/pda") !== 0) lastPcHash = savedPc;
  } catch (err) {}

  const $ = (sel, root) => (root || document).querySelector(sel);
  function pageScroller() {
    return document.querySelector("body.app-shell .main");
  }
  function pageScrollY() {
    const el = pageScroller();
    return el ? el.scrollTop : (window.scrollY || 0);
  }
  function pageScrollTo(y) {
    const top = y || 0;
    const el = pageScroller();
    if (el) el.scrollTop = top;
    else window.scrollTo(0, top);
  }
  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function whName(code) {
    if (code === "ALL") return "全部仓库";
    const wh = state.warehouses.find((w) => w.code === code);
    return wh ? wh.name : code;
  }
  function product(sku) { return state.products.find((p) => p.sku === sku); }
  function material(code) { return state.materials.find((m) => m.code === code); }
  function tag(text, kind) { return `<span class="tag ${kind || ""}">${esc(text)}</span>`; }
  function statusTag(status) {
    const map = { 待到货: "warn", 待IQC: "warn", 待收货: "warn", 待上架: "warn", 已完成: "ok", 已关闭: "bad", 待审批: "warn", 已生效: "ok", 已驳回: "bad", 已审核: "ok", 待审核: "warn" };
    return tag(status, map[status] || "");
  }
  function stockTag(status) {
    const map = { available: "ok", locked: "info", frozen: "warn", qc_hold: "warn", pending_putaway: "warn", defective: "bad", in_transit: "info" };
    return tag(WMS.STATUS[status] || status, map[status] || "");
  }
  function navMatch(hash, href) {
    if (hash === "#/scan") hash = "#/f/WMS-0405";
    if (hash === href) return true;
    const legacy = window.WMS_LEGACY_HASH || {};
    const id = href.indexOf("#/f/") === 0 ? href.slice(4) : "";
    if (id && legacy[id] === hash) return true;
    const alias = { "WMS-0401": ["WMS-2701", "WMS-2102"], "WMS-0402": ["WMS-2702", "WMS-2703", "WMS-2704", "WMS-2705", "WMS-2706", "WMS-0405"] };
    const cur = hash.indexOf("#/f/") === 0 ? hash.slice(4) : "";
    return !!(id && alias[id] && alias[id].indexOf(cur) >= 0);
  }
  function groupOf(hash) {
    if (window.WMS_MODULES && WMS_MODULES.isModuleHash(hash)) {
      const page = WMS_MODULES.findPage(hash);
      return page ? page.group : WMS_MODULES.label(WMS_MODULES.moduleOf(hash));
    }
    const found = routes.find(([, items]) => items.some(([href]) => navMatch(hash, href)));
    if (found) return found[0];
    const extra = window.WMS_HASH_GROUP || {};
    return extra[hash] || "工作台";
  }
  const GROUP_I18N = {
    en: { 工作台: "Workbench", 作业看板: "Dashboard", 入库管理: "Inbound", 库存管理: "Inventory", 出库管理: "Outbound", 调拨管理: "Transfer", 包装管理: "Packaging", 质量与异常管理: "Quality", 合规与追溯: "Compliance", 报表中心: "Reports", 基础资料: "Master data", 系统管理: "System" },
    de: { 工作台: "Arbeitsplatz", 作业看板: "Übersicht", 入库管理: "Wareneingang", 库存管理: "Bestand", 出库管理: "Warenausgang", 调拨管理: "Umlagerung", 包装管理: "Verpackung", 质量与异常管理: "Qualität", 合规与追溯: "Compliance", 报表中心: "Berichte", 基础资料: "Stammdaten", 系统管理: "System" },
    pl: { 工作台: "Pulpit", 作业看板: "Pulpit", 入库管理: "Przyjęcie", 库存管理: "Zapas", 出库管理: "Wydanie", 调拨管理: "Transfer", 包装管理: "Pakowanie", 质量与异常管理: "Jakość", 合规与追溯: "Zgodność", 报表中心: "Raporty", 基础资料: "Dane podstawowe", 系统管理: "System" }
  };
  function groupLabel(name) {
    const pack = GROUP_I18N[state.lang];
    return pack && pack[name] ? pack[name] : name;
  }
  function menuTree() {
    return window.WMS_MENU_TREE || [];
  }
  function canSeeMenu(node) {
    if (!node || !node.permission) return true;
    const user = WMS.user(state);
    if (!user || !Array.isArray(user.permissions)) return true;
    return user.permissions.indexOf(node.permission) >= 0;
  }
  function visibleChildren(node) {
    return (node.children || []).filter((child) => {
      if (!canSeeMenu(child)) return false;
      if (child.children && child.children.length) return visibleChildren(child).length > 0;
      return true;
    });
  }
  function navContains(hash, node) {
    if (node.path && navMatch(hash, node.path)) return true;
    return visibleChildren(node).some((child) => navContains(hash, child));
  }
  function openModuleNav(mod) {
    openNav = new Set();
    if (mod) openNav.add(mod.id);
  }
  function openCurrentNav(hash) {
    openModuleNav(menuTree().find((item) => navContains(hash, item)));
  }
  function ensureNavOpen(hash) {
    if (!openNav) openNav = new Set();
    if (hash !== lastNavHash) openCurrentNav(hash);
    lastNavHash = hash;
  }
  function renderNav(hash) {
    ensureNavOpen(hash);
    return menuTree().filter(canSeeMenu).map((mod) => {
      const kids = visibleChildren(mod);
      if (!kids.length && mod.path) {
        const active = navMatch(hash, mod.path) || hash === "#/f/WMS-2001";
        return `<div class="nav-group"><a href="${esc(mod.path)}" class="nav-l1 nav-leaf${active ? " active" : ""}">${esc(groupLabel(mod.name))}</a></div>`;
      }
      const open = openNav.has(mod.id);
      const l1 = `<button class="nav-l1" type="button" data-nav-toggle="${esc(mod.id)}" aria-expanded="${open ? "true" : "false"}"><span>${esc(groupLabel(mod.name))}</span><span class="chev" aria-hidden="true"></span></button>`;
      if (!open) return `<div class="nav-group">${l1}</div>`;
      const body = kids.map((child) => {
        if (child.children && child.children.length) {
          return `<div class="nav-sub">${esc(child.name)}</div>${visibleChildren(child).map((page) => `<a href="${esc(page.path)}" class="nav-l3${navMatch(hash, page.path) ? " active" : ""}">${esc(page.name)}</a>`).join("")}`;
        }
        return `<a href="${esc(child.path)}" class="nav-l3${navMatch(hash, child.path) ? " active" : ""}">${esc(child.name)}</a>`;
      }).join("");
      return `<div class="nav-group open">${l1}<div class="nav-children">${body}</div></div>`;
    }).join("");
  }

  function emptyHtml(title, hint) {
    return `<div class="empty"><b>${esc(title || "没有记录")}</b><span>${esc(hint || "当前条件下没有可显示的数据。")}</span></div>`;
  }
  function emptyRow(cols, title, hint) {
    return `<tr><td colspan="${cols}">${emptyHtml(title, hint)}</td></tr>`;
  }
  function dangerAction(label, key, attrs) {
    if (confirmKey === key) {
      return `<button type="button" class="linkish bad" ${attrs}>确认</button><button type="button" class="linkish" data-confirm-cancel>取消</button>`;
    }
    return `<button type="button" class="linkish bad" data-ask-confirm="${esc(key)}">${esc(label)}</button>`;
  }
  function askConfirm(key) {
    confirmKey = key;
    clearTimeout(confirmTimer);
    confirmTimer = setTimeout(() => {
      if (confirmKey === key) {
        confirmKey = "";
        render();
      }
    }, 5000);
    render();
  }
  function formDirty() {
    if (!whEdit || !whDraft) return false;
    const code = $("#whCode");
    if (!code) return false;
    return ["whCode", "whName", "whType", "whCountry", "whTz", "whEu", "whPmc", "whAddress", "whContact"].some((id) => {
      const el = $("#" + id);
      return el && String(el.value) !== String(whDraft[id] ?? "");
    });
  }
  function captureWarehouseDraft() {
    whDraft = {
      whCode: ($("#whCode") && $("#whCode").value) || "",
      whName: ($("#whName") && $("#whName").value) || "",
      whType: ($("#whType") && $("#whType").value) || "",
      whCountry: ($("#whCountry") && $("#whCountry").value) || "",
      whTz: ($("#whTz") && $("#whTz").value) || "",
      whEu: ($("#whEu") && $("#whEu").value) || "",
      whPmc: ($("#whPmc") && $("#whPmc").value) || "",
      whAddress: ($("#whAddress") && $("#whAddress").value) || "",
      whContact: ($("#whContact") && $("#whContact").value) || ""
    };
  }
  function alignNumbers() {
    document.querySelectorAll("table").forEach((tableEl) => {
      const heads = [...tableEl.querySelectorAll("thead th")];
      const rows = [...tableEl.querySelectorAll("tbody tr")].filter((row) => !row.querySelector(".empty"));
      heads.forEach((th, i) => {
        const values = rows.map((row) => (row.children[i] ? row.children[i].textContent.trim() : "")).filter((text) => text && text !== "—");
        if (!values.length) return;
        if (values.every((text) => /^-?\d+(\.\d+)?$/.test(text) || /^-?\d+(\.\d+)?\s*→\s*-?\d+(\.\d+)?$/.test(text))) {
          th.classList.add("num");
          rows.forEach((row) => { if (row.children[i]) row.children[i].classList.add("num"); });
        }
      });
    });
  }
  function scheduleFlashClear() {
    clearTimeout(flashTimer);
    if (!flash || flash.err) return;
    flashTimer = setTimeout(() => {
      flash = null;
      const node = document.querySelector(".flash:not(.err)");
      if (node) node.remove();
    }, 3000);
  }
  function armButtons() {
    document.querySelectorAll("button").forEach((btn) => {
      const prev = btn.onclick;
      if (!prev || btn.dataset.armed) return;
      btn.dataset.armed = "1";
      btn.onclick = (ev) => {
        if (btn.disabled) return;
        const action = btn.classList.contains("btn") || btn.classList.contains("linkish");
        if (action && btn.classList.contains("btn")) {
          btn.disabled = true;
          btn.classList.add("is-busy");
          btn.dataset.label = btn.textContent;
          btn.style.minWidth = btn.offsetWidth + "px";
          btn.textContent = "处理中…";
        }
        try { prev.call(btn, ev); }
        finally {
          if (document.body.contains(btn) && btn.dataset.label) {
            btn.disabled = false;
            btn.classList.remove("is-busy");
            btn.textContent = btn.dataset.label;
          }
        }
      };
    });
  }

  function saveAndRender(message, isErr) {
    WMS.save(state);
    flash = message ? { text: message, err: !!isErr } : null;
    render();
  }

  function run(fn, okText) {
    try {
      fn();
      saveAndRender(okText || "已完成");
    } catch (err) {
      if (String(err.message || "").indexOf("SAVE_WARN:") === 0) {
        saveAndRender(err.message.slice(10));
        flash = { text: err.message.slice(10), err: true };
        render();
        return;
      }
      flash = { text: err.message, err: true };
      render();
    }
  }

  function layout(title, lead, body) {
    const user = WMS.user(state);
    const hash = location.hash || "#/home";
    const nav = renderNav(hash);
    const hits = searchText.trim() ? routes.flatMap(([group, items]) => items.filter(([, label]) => label.includes(searchText.trim()) || group.includes(searchText.trim())).map(([href, label]) => [href, label, group])) : [];
    return `
      <header class="topbar">
        <button class="icon-btn" id="menuBtn" type="button" aria-label="打开菜单">☰</button>
        <a class="brand" href="#/home">
          <span class="brand-mark">CS</span>
          <span class="brand-text">仓库管理 WMS<small>示例作业台</small></span>
        </a>
        <label class="sys-switch"><span>模块</span>
          <select id="sysSwitch" aria-label="切换模块">
            <option value="wms" selected>WMS 仓库管理</option>
            <option value="ops">OPS 订单履约</option>
            <option value="pmc">PMC 生产计划</option>
          </select>
        </label>
        <div class="top-search">
          <input id="pageSearch" placeholder="搜索页面" value="${esc(searchText)}" />
          ${hits.length ? `<div class="search-pop">${hits.map(([href, label, group]) => `<button type="button" data-go="${href}"><span>${esc(label)}</span><span class="muted">${esc(group)}</span></button>`).join("")}</div>` : ""}
        </div>
        <label class="top-select"><span>仓库</span><select id="wh">${(WMS.user(state).role === "主管" && ((location.hash || "#/home") === "#/home" || location.hash === "#/f/WMS-2001") ? `<option value="ALL" ${state.homeScope === "ALL" ? "selected" : ""}>全部仓库</option>` : "")}${state.warehouses.map((w) => `<option value="${w.code}" ${state.homeScope !== "ALL" && w.code === state.currentWh ? "selected" : ""}>${esc(w.name)} ${esc(w.code)}</option>`).join("")}</select></label>
        <label class="top-select"><span>用户</span><select id="user">${state.users.map((u) => `<option value="${u.id}" ${u.id === state.currentUserId ? "selected" : ""}>${esc(u.name)} · ${esc(u.role)}</option>`).join("")}</select></label>
        <button class="btn secondary" id="reset">恢复示例</button>
        <div class="user-chip"><span class="avatar">${esc(user.name.slice(0, 1))}</span><span>${esc(user.name)} · ${esc(user.role === "主管" && state.homeScope === "ALL" && ((location.hash || "#/home") === "#/home" || location.hash === "#/f/WMS-2001") ? "全部仓库" : whName(state.currentWh))}</span></div>
        <a class="btn secondary top-pda" href="#/pda" data-enter-pda>PDA作业</a>
      </header>
      <div class="layout">
        <nav class="sidebar ${navOpen ? "open" : ""}" aria-label="业务模块">
          ${nav}
          <div class="side-foot">示例环境，不连接生产 ERP。</div>
        </nav>
        <main class="main">
          ${window.WMS_HOME && WMS_HOME.isHome(hash) ? "" : `<div class="crumb">仓储管理 / ${esc(groupOf(hash))} / <b>${esc(title)}</b></div>
          <div class="page-head">
            <div>
              <h1>${esc(title)}</h1>
              ${lead ? `<p class="lead">${lead}</p>` : ""}
            </div>
          </div>`}
          ${flash ? `<div class="flash ${flash.err ? "err" : ""}">${esc(flash.text)}</div>` : ""}
          ${body}
        </main>
      </div>`;
  }

  function table(headers, rows) {
    return `<div class="list-card table-wrap"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || emptyRow(headers.length)}</tbody></table></div>`;
  }

  function notFound() {
    return layout("页面不存在", "这个地址没有对应页面。请从左侧菜单重新进入。", `
      <div class="panel">${emptyHtml("没有找到这个页面", "请从左侧菜单重新进入，或回到仓库作业看板。")}<div class="btn-row end"><a class="btn" href="#/home">回到仓库作业看板</a></div></div>`);
  }

  function home() {
    if (window.WMS_HOME) return WMS_HOME.page();
    return layout("仓库运营工作台", "首页模块未能加载。", `<div class="panel">${emptyHtml("首页暂不可用", "请刷新后重试。")}</div>`);
  }

  function zoneOf(code) { return state.zones.find((z) => z.code === code); }
  function locKind(loc) { return loc.locType || (loc.type === "暂存位" ? "暂存位" : "货架"); }
  function locUsage(loc) {
    if (loc.usage) return loc.usage;
    const zone = zoneOf(loc.zone);
    if (zone && zone.type === "PCK") return "拣货库位";
    if (zone && zone.type === "STO") return "存储库位";
    return "暂存库位";
  }
  function stockAt(cell) {
    return state.inventory.filter((r) => r.cell === cell).reduce((n, r) => n + r.qty, 0);
  }

  function masterPage() {
    const hash = location.hash || "";
    const title = hash.includes("WMS-0303") || hash === "#/locations" ? "库位" : "库区";
    if (!masterWh || !state.warehouses.some((w) => w.code === masterWh)) masterWh = state.currentWh;
    const zones = state.zones.filter((z) => z.wh === masterWh);
    if (!masterZone || !zones.some((z) => z.code === masterZone)) masterZone = zones[0] ? zones[0].code : "";
    if (masterZone && openZones[masterZone] !== false) openZones[masterZone] = true;
    if (masterLoc && !state.locations.some((l) => l.code === masterLoc && l.zone === masterZone)) masterLoc = "";
    const zone = zoneOf(masterZone);
    const locs = state.locations.filter((l) => l.wh === masterWh && (!masterZone || l.zone === masterZone)).filter((l) => {
      if (locCodeQ && !l.code.includes(locCodeQ)) return false;
      if (locKindQ && locKind(l) !== locKindQ) return false;
      if (locUsageQ && locUsage(l) !== locUsageQ) return false;
      return true;
    });
    const whTabs = state.warehouses.map((w) => `<button type="button" class="tab ${w.code === masterWh ? "active" : ""}" role="tab" aria-selected="${w.code === masterWh ? "true" : "false"}" data-pick-wh="${esc(w.code)}">${esc(w.name)}${w.provisionalCode ? " · 暂定" : ""}</button>`).join("");
    const zoneTree = zones.map((z) => {
      const children = state.locations.filter((l) => l.zone === z.code);
      const open = !!openZones[z.code];
      const leaves = children.map((l) => `<button type="button" class="zone-leaf ${l.code === masterLoc ? "active" : ""}" role="treeitem" data-pick-loc="${esc(l.code)}">${esc(l.code)}</button>`).join("");
      return `<div class="zone-branch">
        <div class="zone-row">
          <button type="button" class="zone-twist" data-toggle-zone="${esc(z.code)}" aria-expanded="${open ? "true" : "false"}" aria-label="${open ? "收起" : "展开"}${esc(z.name)}"><span class="chev"></span></button>
          <button type="button" class="zone-node ${z.code === masterZone ? "active" : ""}" role="treeitem" aria-selected="${z.code === masterZone ? "true" : "false"}" data-pick-zone="${esc(z.code)}"><b>${esc(z.name)}</b><span>${children.length}</span></button>
        </div>
        ${open ? `<div class="zone-children" role="group">${leaves || `<div class="zone-empty">还没有库位</div>`}</div>` : ""}
      </div>`;
    }).join("");
    const rows = locs.map((l, idx) => `<tr class="${l.code === masterLoc ? "picked" : ""}">
      <td>${idx + 1}</td><td>${esc(zoneOf(l.zone) ? zoneOf(l.zone).name : l.zone)}</td><td>${esc(l.code)}</td>
      <td>${esc(locKind(l))}</td><td>${esc(locUsage(l))}</td><td>${esc(l.level)}</td><td>${esc(l.shelf)}</td><td>${esc(l.bin)}</td>
      <td>${l.disabled ? "停用" : "启用"}</td>
      <td class="ops"><button type="button" class="linkish" data-loc-stock="${esc(l.code)}">库存</button>
      <button type="button" class="linkish" data-loc-toggle="${esc(l.code)}">${l.disabled ? "启用" : "停用"}</button>
      ${dangerAction("删除", "loc:" + l.code, `data-loc-del="${esc(l.code)}"`)}</td>
    </tr>`);
    return layout(title, "上方切换仓库，左侧是库区树，展开后显示库位。右侧查看选中库区的库位。库位码继续使用仓库编码-货架-层格。", `
      <div class="list-card wh-switch"><div class="tabs" role="tablist">${whTabs}</div></div>
      <div class="master-grid">
        <section class="master-col"><div class="master-head"><h2>库区</h2><span>${zones.length} 个</span><button class="btn" data-add-zone>新增</button></div><label class="stack"><span class="lbl">库区名称<span class="req">*</span></span><input id="newZoneName" class="stack-input" placeholder="新库区名称" /></label>${zoneTree ? `<div class="zone-tree" role="tree">${zoneTree}</div>` : emptyHtml("这个仓库还没有库区", "填写名称后点击新增。")}</section>
        <section class="master-col master-locs">
          <div class="master-head"><h2>库位</h2><span>${locs.length} 个</span><button class="btn secondary" id="printLoc">打印库位码</button><button class="btn" data-add-loc>新增</button></div>
          <div class="toolbar">
            <input id="locCodeQ" placeholder="库位编码" value="${esc(locCodeQ)}" />
            <select id="locKindQ"><option value="">库位类型</option>${["货架", "暂存位"].map((v) => `<option ${locKindQ === v ? "selected" : ""}>${v}</option>`).join("")}</select>
            <select id="locUsageQ"><option value="">使用方式</option>${["存储库位", "拣货库位", "暂存库位"].map((v) => `<option ${locUsageQ === v ? "selected" : ""}>${v}</option>`).join("")}</select>
            <button class="btn" id="locFilter">查询</button>
          </div>
          ${zone ? `<p class="muted">当前：${esc(whName(masterWh))} / ${esc(zone.name)}</p>` : ""}
          ${table(["序号", "所属库区", "库位编码", "库位类型", "使用方式", "层", "货架", "格号", "状态", "操作"], rows)}
        </section>
      </div>
    `);
  }

  function warehouseTypes() { return ["成品", "物料", "贴纸", "增料"]; }

  function seedWarehouseLayout(code) {
    const zoneTypes = [
      ["RCV", "收货暂存区"], ["IQC", "IQC待检区"], ["STO", "存储区"], ["PCK", "拣货区"],
      ["LBL", "PMC贴标区"], ["PKG", "包装区"], ["SHP", "发货暂存区"], ["NG", "不良品区"],
      ["DG", "危险品隔离区"], ["RTN", "退货区"]
    ];
    zoneTypes.forEach(([type, name]) => {
      const zone = code + "-" + type;
      if (!state.zones.some((z) => z.code === zone)) state.zones.push({ code: zone, wh: code, type, name });
      if (type === "STO" || type === "PCK") {
        ["01-A1", "01-A2", "160-F2"].forEach((cell, i) => {
          const locCode = code + "-" + cell;
          if (!state.locations.some((l) => l.code === locCode)) {
            state.locations.push({
              code: locCode, wh: code, zone, shelf: cell.split("-")[0], level: cell.split("-")[1][0], bin: cell.split("-")[1][1],
              type: type === "PCK" ? "散件位" : "整箱位", capacity: 20, pickSeq: i + 1
            });
          }
        });
      } else {
        const locCode = code + "-" + type + "-01";
        if (!state.locations.some((l) => l.code === locCode)) {
          state.locations.push({ code: locCode, wh: code, zone, shelf: type, level: "0", bin: "1", type: "暂存位", capacity: 200, pickSeq: 90 });
        }
      }
    });
  }

  function warehouses() {
    const editing = whEdit ? state.warehouses.find((w) => w.code === whEdit) : null;
    const formWh = whEdit === "new" ? { code: "", name: "", type: "成品", country: "CN", tz: "Asia/Shanghai", eu: false, pmc: false, address: "", contact: "" } : editing;
    const rows = state.warehouses.map((w) => `<tr>
      <td>${esc(w.code)}</td>
      <td><button type="button" class="linkish" data-wh-edit="${esc(w.code)}">${esc(w.name)}</button></td>
      <td>${esc(w.type || "成品")}</td>
      <td>${esc(w.country)}</td>
      <td>${esc(w.tz)}</td>
      <td>${w.eu ? "是" : "否"}</td>
      <td>${w.pmc ? "是" : "否"}</td>
      <td>${esc(w.address || "")}</td>
      <td>${esc(w.contact || "")}</td>
      <td class="ops"><button type="button" class="linkish" data-wh-edit="${esc(w.code)}">编辑</button>
      ${dangerAction("删除", "wh:" + w.code, `data-wh-del="${esc(w.code)}"`)}</td>
    </tr>`);
    const err = (id) => whErrors[id] ? `<span class="field-error">${esc(whErrors[id])}</span>` : "";
    const invalid = (id) => whErrors[id] ? "invalid" : "";
    const form = formWh ? `<div class="panel form-panel">
      <h2>${whEdit === "new" ? "新增仓库" : "编辑仓库"}</h2>
      <div class="form-grid">
        <label><span class="lbl">仓库编码<span class="req">*</span></span><input id="whCode" class="${invalid("whCode")}" value="${esc(formWh.code)}" ${whEdit === "new" ? "" : "disabled"} />${whEdit === "new" ? "" : `<span class="muted">编码保存后不能修改</span>`}${err("whCode")}</label>
        <label><span class="lbl">名称<span class="req">*</span></span><input id="whName" class="${invalid("whName")}" value="${esc(formWh.name)}" />${err("whName")}</label>
        <label>类型<select id="whType">${warehouseTypes().map((v) => `<option ${formWh.type === v ? "selected" : ""}>${v}</option>`).join("")}</select></label>
        <label>国家<input id="whCountry" value="${esc(formWh.country)}" /></label>
        <label>时区<input id="whTz" value="${esc(formWh.tz)}" /></label>
        <label>是否EU<select id="whEu"><option value="否" ${formWh.eu ? "" : "selected"}>否</option><option value="是" ${formWh.eu ? "selected" : ""}>是</option></select></label>
        <label>可贴标<select id="whPmc"><option value="否" ${formWh.pmc ? "" : "selected"}>否</option><option value="是" ${formWh.pmc ? "selected" : ""}>是</option></select></label>
        <label>地址<input id="whAddress" value="${esc(formWh.address || "")}" /></label>
        <label>联系人<input id="whContact" value="${esc(formWh.contact || "")}" /></label>
      </div>
      <div class="btn-row end"><button class="btn secondary" id="whCancel" type="button">取消</button><button class="btn" id="whSave" type="button">保存</button></div>
    </div>` : "";
    return layout("仓库", "维护仓库编码、名称、类型、国家、时区、是否EU、可贴标、地址和联系人。示例数据，不连接生产系统。", `
      ${form}
      <div class="list-card">
        <div class="toolbar list-actions"><span class="muted">共 ${state.warehouses.length} 条</span><button class="btn" id="whNew">新增</button></div>
        <div class="table-wrap"><table><thead><tr>${["仓库编码", "名称", "类型", "国家", "时区", "是否EU", "可贴标", "地址", "联系人", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || emptyRow(10, "还没有仓库", "点击新增维护仓库资料。")}</tbody></table></div>
      </div>
    `);
  }

  function locations() { return masterPage(); }

  function products() {
    return layout("产品列表", "SKU来自示例主数据。仓储属性包括尺寸、重量、电池参数和默认包装方案。CS-EFT822SL 的尺寸重量取自此前只读看到的产品详情，其余SKU是包装设计里的演示尺寸。", table(
      ["SKU", "名称", "体系", "电压", "容量", "Wh", "尺寸 mm", "净重 g", "DPP", "默认方案"],
      state.products.map((p) => `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${esc(p.chemistry)}</td><td class="num">${p.voltage}</td><td class="num">${p.mah}</td><td class="num">${p.wh}</td><td>${p.l}×${p.w}×${p.h}</td><td class="num">${p.netG}</td><td>${p.dpp ? "需要" : "不需要"}</td><td>${esc(p.scheme || "未配置")}</td></tr>`)
    ));
  }

  function dgPage() {
    const today = "2026-12-23";
    return layout("DG危险品属性", "UN38.3 或 MSDS 缺失、过期时，后续出库阶段会拦截。本阶段先把属性和风险标出来。", table(
      ["SKU", "UN", "包装说明", "Section", "UN38.3", "有效期", "MSDS", "标签", "出库风险"],
      state.dg.map((d) => {
        const missing = d.un && (!d.un383 || !d.msds);
        const expired = d.un383Exp && d.un383Exp < today;
        const risk = !d.un ? "非锂电" : missing ? "资料缺失" : expired ? "证书过期" : "资料齐全";
        return `<tr><td>${esc(d.sku)}</td><td>${esc(d.un || "—")}</td><td>${esc(d.pi || "—")}</td><td>${esc(d.section || "—")}</td><td>${esc(d.un383 || "—")}</td><td>${esc(d.un383Exp || "—")}</td><td>${esc(d.msds || "—")}</td><td>${esc(d.label)}</td><td>${tag(risk, risk === "资料齐全" || risk === "非锂电" ? "ok" : "bad")}</td></tr>`;
      })
    ));
  }

  function simpleTable(title, lead, headers, rows) {
    return layout(title, lead, table(headers, rows));
  }

  function materials() {
    return layout("包材", "四级包材中的产品盒、小包装盒和大外箱。尺寸来自包装设计页的演示数据，上线前要以实测为准。", table(
      ["编码", "层级", "名称", "内尺寸 mm", "自重 g", "承重 kg", "物料仓库位"],
      state.materials.map((m) => `<tr><td>${esc(m.code)}</td><td>${esc(m.level)}</td><td>${esc(m.name)}</td><td>${m.l}×${m.w}×${m.h}</td><td>${m.tareG}</td><td>${m.loadKg}</td><td>${esc(m.cell)}</td></tr>`)
    ));
  }

  function schemes() {
    const rows = state.schemes.map((s) => {
      const plan = WMS.cartonPlan(s, s.n * s.m);
      return `<tr><td>${esc(s.id)}</td><td>${esc(s.sku)}</td><td>${esc(s.l1)}</td><td>${esc(s.l2)} × ${s.n}</td><td>${esc(s.l3)} × ${s.m}</td><td class="num">${plan.perBox}</td><td>${statusTag(s.status)}</td><td class="ops">${s.status === "待审核" ? `<button type="button" class="linkish" data-approve-scheme="${esc(s.id)}">审核生效</button>` : ""}</td></tr>`;
    });
    return layout("包装方案", "已审核方案才能被发货检索使用。推荐按每边 3mm 余量选择最小可容纳产品盒。", `
      <div class="toolbar">
        <select id="recSku">${state.products.map((p) => `<option>${esc(p.sku)}</option>`).join("")}</select>
        <button class="btn" id="recommend">生成推荐方案</button>
      </div>
      ${table(["方案", "SKU", "产品盒", "小盒", "外箱", "每箱电池数", "状态", "操作"], rows)}
    `);
  }

  function scanPage() {
    if (window.WMS_SCAN) return WMS_SCAN.page();
    return layout("扫码即查包装", "扫码查询模块未能加载。", `<div class="panel">${emptyHtml("扫码查询页暂不可用", "请刷新后重试。")}</div>`);
  }

  function asnPage() {
    const docs = state.asns.filter((a) => a.wh === state.currentWh).filter((a) => !asnTab || a.status === asnTab);
    const tabs = ["", "待到货", "待IQC", "待收货", "待上架", "已完成"];
    const rows = docs.map((a) => {
      let action = "";
      if (a.status === "待到货") action = `<button type="button" class="linkish" data-sign="${a.id}">签收</button>`;
      if (a.status === "待IQC") action = `<button type="button" class="linkish" data-iqc-pass="${a.id}">IQC合格</button>${dangerAction("整批不良", "iqc:" + a.id, `data-iqc-fail="${a.id}"`)}`;
      if (a.status === "待收货") action = `<button type="button" class="linkish" data-receive="${a.id}">按合格数收货</button>`;
      if (a.status === "待上架") action = `<button type="button" class="linkish" data-putaway="${a.id}">上架到 ${esc(a.suggestCell)}</button>`;
      return `<tr><td>${esc(a.id)}</td><td>${esc(a.po)}</td><td>${esc(a.supplier)}</td><td>${esc(a.lines[0].sku)}</td><td class="num">${a.lines[0].qty}</td><td>${statusTag(a.status)}</td><td>${esc(a.batch || "—")}</td><td><div class="ops">${action}</div></td></tr>`;
    });
    return layout("到货预约", "流程：签收进入待检，IQC 合格后才能收货，收货生成批次，上架后才变为可用。", `
      <div class="note">示例预约 ASN-20261223-01 可按按钮走完。签收会把 200 块记入待检；上架前这些数量不计入可用。</div>
      <div class="list-card">
        <div class="tabs">${tabs.map((tab) => `<button type="button" class="tab ${asnTab === tab ? "active" : ""}" data-asn-tab="${tab}">${tab || "全部"}</button>`).join("")}</div>
        <div class="table-wrap"><table><thead><tr>${["ASN", "采购单", "供应商", "SKU", "数量", "状态", "批次", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || emptyRow(8, "没有到货预约", "切换页签或仓库后再查看。")}</tbody></table></div>
      </div>
    `);
  }

  function inbound() {
    const rows = state.asns.map((a) => `<tr><td>${esc(a.id)}</td><td>采购到货</td><td>${esc(whName(a.wh))}</td><td>${esc(a.lines[0].sku)}</td><td>${a.lines[0].qty}</td><td>${statusTag(a.status)}</td><td>${esc(a.batch || "—")}</td><td>${esc(a.putawayCell || "—")}</td></tr>`);
    return layout("入库单", "统一查看采购到货。销售退货和其他入库在入库分组里单独处理。", table(
      ["单号", "类型", "仓库", "SKU", "数量", "状态", "批次", "上架库位"], rows
    ));
  }

  function opening() {
    return layout("期初库存导入", "每行：仓库编码,库位码,SKU,批次,数量。导入后直接成为可用库存，并写期初流水。", `
      <textarea id="openText" class="full" rows="6">WH001,WH001-01-A2,CS-18650-3000,US-OPEN-001,24</textarea>
      <div class="toolbar block-gap"><button class="btn" id="openGo">校验并导入</button></div>
    `);
  }

  function inventory() {
    const q = ($("#invQ") && $("#invQ").value.trim()) || invFocus;
    invFocus = "";
    const status = ($("#invStatus") && $("#invStatus").value) || "";
    const rows = state.inventory.filter((r) => r.wh === state.currentWh)
      .filter((r) => !q || r.sku.includes(q) || r.cell.includes(q) || r.batch.includes(q))
      .filter((r) => !status || r.status === status)
      .map((r) => `<tr><td>${esc(r.sku)}</td><td>${esc(r.cell)}</td><td>${esc(r.zone)}</td><td>${esc(r.batch)}</td><td>${stockTag(r.status)}</td><td class="num">${r.qty}</td></tr>`);
    const sum = WMS.stockSummary(state, state.currentWh);
    return layout("多维库存", "按仓库、库位、批次和状态查看。同一SKU可以分布在多个库位。", `
      <div class="grid kpis">
        ${[["在库", sum.onHand], ["可用", sum.available], ["锁定", sum.locked], ["冻结", sum.frozen], ["待检", sum.qc], ["待上架", sum.pending]].map(([k, v]) => `<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("")}
      </div>
      <div class="list-card block-gap">
        <div class="filters">
          <input id="invQ" placeholder="SKU / 库位 / 批次" value="${esc(q)}" />
          <select id="invStatus"><option value="">全部状态</option>${Object.entries(WMS.STATUS).map(([k, v]) => `<option value="${k}" ${status === k ? "selected" : ""}>${v}</option>`).join("")}</select>
          <button class="btn" id="invSearch">查询</button>
        </div>
        <div class="table-wrap"><table><thead><tr>${["SKU", "库位", "库区", "批次", "状态", "数量"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || emptyRow(6, "没有库存记录", "调整筛选条件后再查询。")}</tbody></table></div>
        ${rows.length > 200 ? `<p class="muted list-note">结果超过 200 行，请缩小筛选范围。</p>` : ""}
      </div>
    `);
  }

  function ledger() {
    const rows = state.ledger.filter((r) => !r.wh || r.wh === state.currentWh || r.docNo.includes(state.currentWh)).slice(0, 80).map((r) =>
      `<tr><td>${esc(r.time.replace("T", " ").slice(0, 19))}</td><td>${esc(r.docType)}</td><td>${esc(r.docNo)}</td><td>${esc(r.sku)}</td><td>${esc(r.batch)}</td><td>${esc(r.cell)}</td><td>${esc(WMS.STATUS[r.status] || r.status)}</td><td class="num">${r.qty}</td><td class="num">${r.before} → ${r.after}</td><td>${esc(r.user)}</td></tr>`
    );
    return layout("库存流水", "每次签收、质检、收货、上架、期初和调整都会留下变动前后数量。", table(
      ["时间", "单据类型", "单号", "SKU", "批次", "库位", "状态", "变动", "前后", "操作人"], rows
    ));
  }

  function adjust() {
    const rows = state.adjustments.map((a) => `<tr><td>${esc(a.id)}</td><td>${esc(a.sku)}</td><td>${esc(a.cell)}</td><td>${esc(a.batch)}</td><td class="num">${a.qty}</td><td>${esc(a.reason)}</td><td>${statusTag(a.status)}</td><td class="ops">${a.status === "待审批" ? `<button type="button" class="linkish" data-adj-ok="${a.id}">通过</button><button type="button" class="linkish" data-adj-no="${a.id}">驳回</button>` : ""}</td></tr>`);
    return layout("库存调整", "库存不能直接删除。调整单提交后，需切换到主管账号审批才会改库存。", `
      <div class="form-grid panel">
        <label><span class="lbl">SKU<span class="req">*</span></span><input id="adjSku" value="CS-18650-3000" /></label>
        <label><span class="lbl">库位<span class="req">*</span></span><input id="adjCell" value="WH755-01-A1" /></label>
        <label><span class="lbl">批次<span class="req">*</span></span><input id="adjBatch" value="HL-20261201-001" /></label>
        <label><span class="lbl">数量，负数为减少<span class="req">*</span></span><input id="adjQty" value="-2" /></label>
        <label><span class="lbl">原因<span class="req">*</span></span><input id="adjReason" value="错录修正" /></label>
      </div>
      <div class="toolbar block-gap"><button class="btn" id="adjGo">提交调整单</button></div>
      ${table(["单号", "SKU", "库位", "批次", "数量", "原因", "状态", "操作"], rows)}
    `);
  }

  function auditPage() {
    return layout("操作日志", "记录操作人、时间和前后状态。", table(
      ["时间", "操作人", "终端", "动作", "对象", "之前", "之后"],
      state.audit.slice(0, 100).map((a) => `<tr><td>${esc(a.time.replace("T", " ").slice(0, 19))}</td><td>${esc(a.user)}</td><td>${esc(a.terminal)}</td><td>${esc(a.action)}</td><td>${esc(a.target)}</td><td>${esc(a.before)}</td><td>${esc(a.after)}</td></tr>`)
    ));
  }

  function coverage() {
    return layout("功能清单", "按 CS-WMS 功能需求清单列出全部功能。页面使用示例数据，外部系统以示例报文代替。", `
      ${table(["编号", "模块", "功能", "优先级", "版本"], (window.WMS_FEATURES || []).map((f) => `<tr><td>${esc(f.id)}</td><td>${esc(f.module)}</td><td>${f.id === "WMS-0308" ? esc(f.name) : `<a class="linkish" href="#/f/${esc(f.id)}">${esc(f.name)}</a>`}</td><td>${esc(f.priority)}</td><td>${esc(f.version)}</td></tr>`))}
      <div class="note list-note">还需要业务确认的事项：产品尺寸以 ERP 还是仓内实测为准。新品差异按清单使用 5%。ERP、OPS、PMC、TMS、DPP 目前没有可调用接口。</div>
    `);
  }

  const pages = {
    "#/home": home,
    "#/warehouses": warehouses,
    "#/locations": locations,
    "#/products": products,
    "#/dg": dgPage,
    "#/oem": () => simpleTable("客户标/OEM标规则", "客户标与SKU多对多。这里先维护示例规则。", ["客户", "SKU", "标签模板", "条码", "允许 CS 品牌露出"], state.oemRules.map((r) => `<tr><td>${esc(r.customer)}</td><td>${esc(r.sku)}</td><td>${esc(r.template)}</td><td>${esc(r.barcode)}</td><td>${r.showCs ? "是" : "否"}</td></tr>`)),
    "#/materials": materials,
    "#/schemes": schemes,
    "#/scan": scanPage,
    "#/asn": asnPage,
    "#/inbound": inbound,
    "#/opening": opening,
    "#/inventory": inventory,
    "#/ledger": ledger,
    "#/adjust": adjust,
    "#/audit": auditPage,
    "#/coverage": coverage
  };

  function bind() {
    if (window.WMS_PDA && WMS_PDA.isHash(location.hash || "")) {
      document.body.classList.add("pda-mode");
      document.body.classList.remove("app-shell");
      window.WMS_PDA_RENDER = () => { state = WMS.load(); render(); };
      WMS_PDA.bind();
      return;
    }
    if (window.WMS_MODULES && WMS_MODULES.isModuleHash(location.hash || "")) {
      document.body.classList.add("erp-mode");
      document.body.classList.remove("app-shell");
      WMS_MODULES.bind({ render });
      armButtons();
      return;
    }
    document.body.classList.remove("erp-mode");
    if (window.WMS_KIT && WMS_KIT.bindUi) WMS_KIT.bindUi();
    if (window.WMS_HOME && WMS_HOME.isHome(location.hash || "#/home")) {
      window.WMS_HOME_RENDER = () => { state = WMS.load(); render(); };
      window.WMS_HOME_FLASH = (text, err) => { flash = { text, err: !!err }; render(); };
      WMS_HOME.bind();
    }
    if (window.WMS_SCAN && WMS_SCAN.isScan(location.hash || "")) {
      window.WMS_SCAN_RENDER = () => { state = WMS.load(); render(); };
      window.WMS_SCAN_FLASH = (text, err) => { flash = { text, err: !!err }; render(); };
      WMS_SCAN.bind();
    }
    $("#wh").onchange = (e) => {
      if (e.target.value === "ALL") state.homeScope = "ALL";
      else { state.homeScope = ""; state.currentWh = e.target.value; }
      saveAndRender();
    };
    $("#user").onchange = (e) => {
      state.currentUserId = e.target.value;
      if (WMS.user(state).role !== "主管") state.homeScope = "";
      saveAndRender();
    };
    const sysSwitch = $("#sysSwitch");
    if (sysSwitch) sysSwitch.onchange = (e) => {
      const next = e.target.value;
      if (next === "ops" || next === "pmc") location.hash = WMS_MODULES.defaultHash(next);
      else location.hash = "#/home";
    };
    $("#reset").onclick = () => { state = WMS.reset(); whEdit = null; if (window.WMS_MASTER_RESET) window.WMS_MASTER_RESET(); if (window.WMS_STOCK_RESET) window.WMS_STOCK_RESET(); if (window.WMS_FLOW_RESET) window.WMS_FLOW_RESET(); if (window.WMS_RMA_RESET) window.WMS_RMA_RESET(); if (window.WMS_OTHER_RESET) window.WMS_OTHER_RESET(); if (window.WMS_BASE_RESET) window.WMS_BASE_RESET(); if (window.WMS_DPP_RESET) window.WMS_DPP_RESET(); flash = { text: "已恢复示例数据" }; render(); };
    const menuBtn = $("#menuBtn");
    if (menuBtn) menuBtn.onclick = () => { navOpen = !navOpen; render(); };
    document.querySelectorAll("[data-nav-toggle]").forEach((btn) => {
      btn.onclick = () => {
        if (!openNav) openNav = new Set();
        const id = btn.dataset.navToggle;
        const mod = menuTree().find((item) => item.id === id);
        if (!mod) return;
        if (openNav.has(id)) openNav = new Set();
        else openModuleNav(mod);
        render();
      };
    });
    const pageSearch = $("#pageSearch");
    if (pageSearch) {
      pageSearch.oninput = () => { searchText = pageSearch.value; render(); const again = $("#pageSearch"); if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); } };
    }
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.onclick = () => { searchText = ""; location.hash = btn.dataset.go; };
    });
    document.querySelectorAll("[data-asn-tab]").forEach((btn) => {
      btn.onclick = () => { asnTab = btn.dataset.asnTab; render(); };
    });
    const printLoc = $("#printLoc");
    if (printLoc) printLoc.onclick = () => window.print();
    const whNew = $("#whNew");
    if (whNew) whNew.onclick = () => { whEdit = "new"; whErrors = {}; escArmed = false; render(); };
    document.querySelectorAll("[data-wh-edit]").forEach((btn) => {
      btn.onclick = () => { whEdit = btn.dataset.whEdit; whErrors = {}; escArmed = false; render(); };
    });
    const whCancel = $("#whCancel");
    if (whCancel) whCancel.onclick = () => { whEdit = null; whErrors = {}; whDraft = null; render(); };
    const whSave = $("#whSave");
    if (whSave) whSave.onclick = () => {
      const code = $("#whCode").value.trim();
      const name = $("#whName").value.trim();
      whErrors = {};
      if (!code) whErrors.whCode = "请填写仓库编码";
      if (!name) whErrors.whName = "请填写仓库名称";
      if (whEdit === "new" && code && state.warehouses.some((w) => w.code === code)) whErrors.whCode = "仓库编码已存在，请换一个编码";
      if (Object.keys(whErrors).length) { render(); return; }
      run(() => {
        const patch = {
          name,
          type: $("#whType").value,
          country: $("#whCountry").value.trim(),
          tz: $("#whTz").value.trim(),
          eu: $("#whEu").value === "是",
          pmc: $("#whPmc").value === "是",
          address: $("#whAddress").value.trim(),
          contact: $("#whContact").value.trim()
        };
        if (whEdit === "new") {
          state.warehouses.push({ code, ...patch, modules: patch.type });
          seedWarehouseLayout(code);
          WMS.audit(state, "新增仓库", code, "", name);
        } else {
          const wh = state.warehouses.find((w) => w.code === whEdit);
          if (!wh) throw new Error("仓库不存在");
          Object.assign(wh, patch);
          WMS.audit(state, "编辑仓库", wh.code, "", name);
        }
        whEdit = null;
        whErrors = {};
        whDraft = null;
      }, "仓库已保存");
    };
    ["whCode", "whName"].forEach((id) => {
      const el = $("#" + id);
      if (!el || el.disabled) return;
      el.onblur = () => {
        const message = id === "whCode" ? "请填写仓库编码" : "请填写仓库名称";
        const bad = !el.value.trim();
        el.classList.toggle("invalid", bad);
        const label = el.closest("label");
        const old = label && label.querySelector(".field-error");
        if (old) old.remove();
        if (bad && label) label.insertAdjacentHTML("beforeend", `<span class="field-error">${message}</span>`);
        if (bad) whErrors[id] = message;
        else delete whErrors[id];
      };
    });
    document.querySelectorAll("[data-ask-confirm]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.askConfirm;
        if (key.indexOf("wh:") === 0) {
          const code = key.slice(3);
          if (state.warehouses.length <= 1) { flash = { text: "至少保留一个仓库", err: true }; render(); return; }
          if (state.inventory.some((r) => r.wh === code && r.qty > 0)) { flash = { text: "仓库还有库存，不能删除", err: true }; render(); return; }
        }
        if (key.indexOf("loc:") === 0) {
          const code = key.slice(4);
          if (stockAt(code) > 0) { flash = { text: "库位上还有库存，不能删除", err: true }; render(); return; }
        }
        askConfirm(key);
      };
    });
    document.querySelectorAll("[data-confirm-cancel]").forEach((btn) => {
      btn.onclick = () => { confirmKey = ""; clearTimeout(confirmTimer); render(); };
    });
    document.querySelectorAll("[data-wh-del]").forEach((btn) => {
      btn.onclick = () => run(() => {
        const code = btn.dataset.whDel;
        if (state.warehouses.length <= 1) throw new Error("至少保留一个仓库");
        if (state.inventory.some((r) => r.wh === code && r.qty > 0)) throw new Error("仓库还有库存，不能删除");
        state.warehouses = state.warehouses.filter((w) => w.code !== code);
        state.zones = state.zones.filter((z) => z.wh !== code);
        state.locations = state.locations.filter((l) => l.wh !== code);
        if (state.currentWh === code) state.currentWh = state.warehouses[0].code;
        if (masterWh === code) masterWh = "";
        if (whEdit === code) whEdit = null;
        confirmKey = "";
        WMS.audit(state, "删除仓库", code, "", "已删除");
      }, "仓库已删除");
    });
    document.querySelectorAll("[data-pick-wh]").forEach((btn) => {
      btn.onclick = () => { masterWh = btn.dataset.pickWh; masterZone = ""; masterLoc = ""; openZones = {}; locCodeQ = ""; locKindQ = ""; locUsageQ = ""; render(); };
    });
    document.querySelectorAll("[data-toggle-zone]").forEach((btn) => {
      btn.onclick = () => {
        const code = btn.dataset.toggleZone;
        openZones[code] = !openZones[code];
        render();
      };
    });
    document.querySelectorAll("[data-pick-zone]").forEach((btn) => {
      btn.onclick = () => { masterZone = btn.dataset.pickZone; masterLoc = ""; openZones[masterZone] = true; locCodeQ = ""; locKindQ = ""; locUsageQ = ""; render(); };
    });
    document.querySelectorAll("[data-pick-loc]").forEach((btn) => {
      btn.onclick = () => {
        const loc = state.locations.find((item) => item.code === btn.dataset.pickLoc);
        if (!loc) return;
        masterZone = loc.zone;
        masterLoc = loc.code;
        openZones[masterZone] = true;
        locCodeQ = "";
        locKindQ = "";
        locUsageQ = "";
        render();
      };
    });
    const locFilter = $("#locFilter");
    if (locFilter) locFilter.onclick = () => {
      locCodeQ = $("#locCodeQ").value.trim();
      locKindQ = $("#locKindQ").value;
      locUsageQ = $("#locUsageQ").value;
      render();
    };
    const addZone = $("[data-add-zone]");
    if (addZone) addZone.onclick = () => run(() => {
      const name = ($("#newZoneName") && $("#newZoneName").value.trim()) || "";
      if (!name) throw new Error("请填写库区名称");
      let n = 1;
      let code = "Z" + n;
      while (state.zones.some((z) => z.code === masterWh + "-" + code)) { n += 1; code = "Z" + n; }
      state.zones.push({ code: masterWh + "-" + code, wh: masterWh, type: code, name });
      masterZone = masterWh + "-" + code;
      masterLoc = "";
      openZones[masterZone] = true;
      WMS.audit(state, "新增库区", masterZone, "", masterWh);
    }, "库区已新增");
    const addLoc = $("[data-add-loc]");
    if (addLoc) addLoc.onclick = () => run(() => {
      if (!masterZone) throw new Error("请先选择库区");
      const zone = zoneOf(masterZone);
      const shelf = "02";
      const level = "A";
      let n = 1;
      let code = masterWh + "-" + shelf + "-" + level + n;
      while (state.locations.some((l) => l.code === code)) {
        n += 1;
        code = masterWh + "-" + shelf + "-" + level + n;
      }
      const bin = String(n);
      state.locations.push({ code, wh: masterWh, zone: masterZone, shelf, level, bin, type: zone && zone.type === "PCK" ? "散件位" : "整箱位", locType: "货架", usage: zone && zone.type === "PCK" ? "拣货库位" : "存储库位", capacity: 20, pickSeq: 20, disabled: false });
      WMS.audit(state, "新增库位", code, "", masterZone);
    }, "库位已新增");
    document.querySelectorAll("[data-loc-toggle]").forEach((btn) => {
      btn.onclick = () => run(() => {
        const loc = state.locations.find((l) => l.code === btn.dataset.locToggle);
        if (!loc) throw new Error("库位不存在");
        loc.disabled = !loc.disabled;
        WMS.audit(state, loc.disabled ? "停用库位" : "启用库位", loc.code, "", loc.disabled ? "停用" : "启用");
      }, "库位状态已更新");
    });
    document.querySelectorAll("[data-loc-del]").forEach((btn) => {
      btn.onclick = () => run(() => {
        const code = btn.dataset.locDel;
        if (stockAt(code) > 0) throw new Error("库位上还有库存，不能删除");
        state.locations = state.locations.filter((l) => l.code !== code);
        confirmKey = "";
        WMS.audit(state, "删除库位", code, "", "已删除");
      }, "库位已删除");
    });
    document.querySelectorAll("[data-loc-stock]").forEach((btn) => {
      btn.onclick = () => {
        invFocus = btn.dataset.locStock;
        if (masterWh) state.currentWh = masterWh;
        location.hash = "#/f/WMS-0601";
      };
    });
    const recommend = $("#recommend");
    if (recommend) recommend.onclick = () => run(() => WMS.recommendScheme(state, $("#recSku").value), "已生成待审核方案");
    document.querySelectorAll("[data-approve-scheme]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.approveScheme(state, btn.dataset.approveScheme), "方案已审核");
    });
    document.querySelectorAll("[data-sign]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.signAsn(state, btn.dataset.sign, 4, "无"), "已签收，库存进入待检");
    });
    document.querySelectorAll("[data-iqc-pass]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.iqcAsn(state, btn.dataset.iqcPass, true, 0, ""), "IQC 合格，等待收货");
    });
    document.querySelectorAll("[data-iqc-fail]").forEach((btn) => {
      btn.onclick = () => run(() => {
        confirmKey = "";
        WMS.iqcAsn(state, btn.dataset.iqcFail, false, 200, "漏液");
      }, "整批转入不良");
    });
    document.querySelectorAll("[data-receive]").forEach((btn) => {
      btn.onclick = () => {
        const doc = state.asns.find((a) => a.id === btn.dataset.receive);
        const pending = state.inventory.find((r) => r.batch === "待收货-" + doc.id);
        run(() => WMS.receiveAsn(state, doc.id, pending ? pending.qty : 0), "已生成批次，等待上架");
      };
    });
    document.querySelectorAll("[data-putaway]").forEach((btn) => {
      btn.onclick = () => {
        const doc = state.asns.find((a) => a.id === btn.dataset.putaway);
        run(() => WMS.putawayAsn(state, doc.id, doc.suggestCell), "已上架，库存转为可用");
      };
    });
    const openGo = $("#openGo");
    if (openGo) openGo.onclick = () => run(() => WMS.importOpening(state, $("#openText").value), "期初库存已导入");
    const invSearch = $("#invSearch");
    if (invSearch) invSearch.onclick = () => render();
    const adjGo = $("#adjGo");
    if (adjGo) adjGo.onclick = () => run(() => WMS.createAdjust(state, {
      sku: $("#adjSku").value.trim(), cell: $("#adjCell").value.trim(), batch: $("#adjBatch").value.trim(),
      qty: $("#adjQty").value, reason: $("#adjReason").value.trim()
    }), "调整单已提交，等待主管审批");
    document.querySelectorAll("[data-adj-ok]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.approveAdjust(state, btn.dataset.adjOk, true), "调整已生效");
    });
    document.querySelectorAll("[data-adj-no]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.approveAdjust(state, btn.dataset.adjNo, false), "调整已驳回");
    });
    if (window.WMS_BIND) window.WMS_BIND({
      state: () => state,
      run,
      save: () => saveAndRender("已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_MASTER_BIND) window.WMS_MASTER_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); },
      ask: askConfirm
    });
    if (window.WMS_STOCK_BIND) window.WMS_STOCK_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_FLOW_BIND) window.WMS_FLOW_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_RMA_BIND) window.WMS_RMA_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_OTHER_BIND) window.WMS_OTHER_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_ARCH_BIND) window.WMS_ARCH_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_BASE_BIND) window.WMS_BASE_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    if (window.WMS_DPP_BIND) window.WMS_DPP_BIND({
      state: () => state,
      run,
      render,
      save: (text) => saveAndRender(text || "已保存"),
      fail: (message) => { flash = { text: message, err: true }; render(); }
    });
    document.querySelectorAll(".filters input, .toolbar input, #locCodeQ").forEach((input) => {
      input.onkeydown = (ev) => {
        if (ev.key !== "Enter") return;
        const go = input.closest(".filters, .master-locs, .toolbar");
        const btn = go && go.querySelector("button.btn");
        if (btn) { ev.preventDefault(); btn.click(); }
      };
    });
    document.onkeydown = (ev) => {
      if (ev.key !== "Escape") return;
      if (window.WMS_KIT && WMS_KIT.isComboOpen && WMS_KIT.isComboOpen()) return;
      if (document.querySelector(".combo-panel")) return;
      if (whEdit) {
        if (formDirty() && !escArmed) {
          escArmed = true;
          flash = { text: "仓库表单有未保存内容。再按一次 ESC 或点击取消才会关闭。", err: true };
          render();
          return;
        }
        whEdit = null;
        whErrors = {};
        whDraft = null;
        escArmed = false;
        render();
        return;
      }
      if (document.querySelector(".modal-mask")) return;
    };
    armButtons();
  }

  function isPdaHash(hash) {
    return String(hash || "").indexOf("#/pda") === 0;
  }
  function rememberPcHash(hash) {
    const next = hash || "#/home";
    if (isPdaHash(next)) return;
    lastPcHash = next;
    try { sessionStorage.setItem("cs-wms-pc-hash", next); } catch (err) {}
  }
  function pcHash() {
    return lastPcHash && !isPdaHash(lastPcHash) ? lastPcHash : "#/home";
  }
  function blockedByDraft() {
    if (!(whEdit && formDirty())) return false;
    flash = { text: "仓库表单有未保存内容。请先保存或取消。", err: true };
    render();
    return true;
  }
  function leavePda(nextHash) {
    if (blockedByDraft()) return;
    const explicit = typeof nextHash === "string" ? nextHash : "";
    const next = explicit && !isPdaHash(explicit) ? explicit : pcHash();
    if ((location.hash || "#/home") !== next) location.hash = next;
    render();
  }
  function enterPda(nextHash) {
    if (blockedByDraft()) return;
    if (!isPdaHash(location.hash)) rememberPcHash(location.hash || "#/home");
    const next = isPdaHash(nextHash) ? nextHash : "#/pda";
    if ((location.hash || "#/home") !== next) location.hash = next;
    render();
  }
  function viewMatchesHash() {
    const wantPda = isPdaHash(location.hash);
    return wantPda === !!document.querySelector(".pda-app");
  }
  function syncView() {
    if (!viewMatchesHash()) render();
  }

  function render() {
    if ((location.hash || "") === "#/f/WMS-2102") {
      location.hash = "#/f/WMS-0401";
      return;
    }
    if (["#/f/WMS-2002", "#/f/WMS-2003", "#/f/WMS-2004"].indexOf(location.hash || "") >= 0) {
      location.hash = "#/home";
      return;
    }
    if ((location.hash || "") === "#/f/WMS-0311") {
      location.hash = "#/f/WMS-0303";
      return;
    }
    if ((location.hash || "") === "#/f/WMS-2707") {
      location.hash = "#/f/WMS-0409";
      return;
    }
    let hash = location.hash || "#/home";
    if (hash === "#/f/WMS-0104" || hash === "#/f/WMS-0204") {
      location.hash = hash === "#/f/WMS-0204" ? "#/pda/tasks" : "#/pda";
      return;
    }
    if ((hash || "").indexOf("#/pda") === 0) {
      document.body.classList.add("pda-mode");
      document.body.classList.remove("erp-mode");
      document.body.classList.remove("app-shell");
      document.title = "PDA作业 · 仓库管理 WMS";
      try {
        if (!window.WMS_PDA) throw new Error("PDA 模块未能加载");
        document.getElementById("app").innerHTML = WMS_PDA.render(hash);
        bind();
      } catch (err) {
        document.getElementById("app").innerHTML = `<div class="pda-app"><header class="pda-chrome"><a class="pda-switch" href="${esc(pcHash())}">返回电脑端</a></header><div class="pda-stage"><div class="pda-card"><span class="k">PDA 页面打开失败</span><div class="v">${esc((err && err.message) || "未知错误")}</div></div></div></div>`;
        document.querySelectorAll(".pda-switch").forEach((el) => {
          el.onclick = (ev) => { ev.preventDefault(); leavePda(); };
        });
      }
      lastHash = hash;
      return;
    }
    document.body.classList.remove("pda-mode");
    rememberPcHash(hash);
    if (window.WMS_MODULES && WMS_MODULES.isModuleHash(hash)) {
      const view = WMS_MODULES.shell(hash);
      document.body.classList.add("erp-mode");
      document.body.classList.remove("app-shell");
      document.title = view.title;
      document.getElementById("app").innerHTML = view.html;
      bind();
      rememberPcHash(hash);
      lastHash = hash;
      return;
    }
    document.body.classList.remove("erp-mode");
    document.body.classList.add("app-shell");
    const known = hash === "#/barcodes" || pages[hash] || (window.WMS_PAGES && window.WMS_PAGES[hash]);
    const page = hash === "#/barcodes" ? (window.WMS_PAGES && window.WMS_PAGES["#/f/WMS-0308"]) || home : (pages[hash] || (window.WMS_PAGES && window.WMS_PAGES[hash]) || notFound);
    if (!known && hash !== "#/home" && hash !== "") {
      document.title = "页面不存在 · 仓库管理 WMS";
    } else {
      document.title = "仓库管理 WMS";
    }
    let html = "";
    try {
      html = page();
    } catch (err) {
      flash = { text: "页面打开失败：" + ((err && err.message) || "未知错误"), err: true };
      html = layout("页面打开失败", "", `<div class="panel">${emptyHtml("当前页面未能打开", "请刷新后重试，或返回其他菜单。")}</div>`);
    }
    const samePage = lastHash === hash;
    const prevMain = document.querySelector(".main");
    const prevSide = document.querySelector(".sidebar");
    const mainScroll = samePage && prevMain ? prevMain.scrollTop : 0;
    const sideScroll = prevSide ? prevSide.scrollTop : 0;
    document.getElementById("app").innerHTML = html;
    const nextMain = document.querySelector(".main");
    const nextSide = document.querySelector(".sidebar");
    if (nextMain) nextMain.scrollTop = mainScroll;
    if (nextSide) nextSide.scrollTop = sideScroll;
    bind();
    alignNumbers();
    scheduleFlashClear();
    const activeWhTab = document.querySelector(".wh-switch .tab.active");
    if (activeWhTab) activeWhTab.scrollIntoView({ inline: "nearest", block: "nearest" });
    if (whEdit) {
      captureWarehouseDraft();
      const first = $("#whCode") && !$("#whCode").disabled ? $("#whCode") : $("#whName");
      if (first) first.focus();
      const bad = $(".invalid");
      if (bad) { bad.focus(); bad.scrollIntoView({ block: "center" }); }
    }
    rememberPcHash(hash);
    lastHash = hash;
    const activeNav = document.querySelector(".nav-l3.active, .nav-l2.active");
    if (activeNav) activeNav.scrollIntoView({ block: "nearest" });
  }

  window.WMS_LEGACY = {
    "#/home": home, "#/warehouses": warehouses, "#/locations": locations, "#/products": products,
    "#/dg": dgPage, "#/oem": pages["#/oem"],
    "#/materials": materials, "#/schemes": schemes, "#/scan": scanPage, "#/asn": asnPage,
    "#/inbound": inbound, "#/opening": opening, "#/inventory": inventory, "#/ledger": ledger,
    "#/adjust": adjust, "#/audit": auditPage
  };
  window.WMS_UI = { layout, table, esc, statusTag, state: () => state, dangerAction, emptyHtml, confirmKey: () => confirmKey, pageScrollY, pageScrollTo };
  window.WMS_PC_HASH = pcHash;
  window.WMS_LEAVE_PDA = leavePda;
  window.WMS_ENTER_PDA = enterPda;
  window.WMS_UI_RENDER = () => { state = WMS.load(); render(); };
  document.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (href.charAt(0) !== "#") return;
    const enter = link.classList.contains("top-pda") || link.hasAttribute("data-enter-pda") || href.indexOf("#/pda") === 0;
    const leave = link.classList.contains("pda-switch") || link.hasAttribute("data-leave-pc");
    if (!enter && !leave) return;
    event.preventDefault();
    if (enter) enterPda(href);
    else leavePda(href);
  }, true);
  let revertingHash = false;
  window.addEventListener("hashchange", (event) => {
    if (revertingHash) { revertingHash = false; return; }
    if (whEdit && formDirty()) {
      revertingHash = true;
      location.hash = lastHash || "#/warehouses";
      flash = { text: "仓库表单有未保存内容。请先保存或取消。", err: true };
      render();
      return;
    }
    flash = null; navOpen = false; lastNavHash = null; searchText = ""; whEdit = null; whErrors = {}; whDraft = null; confirmKey = "";
    try {
      if (window.WMS_MODULES) window.WMS_MODULES.resetView();
      if (window.WMS_MASTER_RESET) window.WMS_MASTER_RESET();
      if (window.WMS_STOCK_RESET) window.WMS_STOCK_RESET();
      if (window.WMS_FLOW_RESET) window.WMS_FLOW_RESET();
      if (window.WMS_RMA_RESET) window.WMS_RMA_RESET();
      if (window.WMS_OTHER_RESET) window.WMS_OTHER_RESET();
      if (window.WMS_ARCH_RESET) window.WMS_ARCH_RESET();
      if (window.WMS_BASE_RESET) window.WMS_BASE_RESET();
      if (window.WMS_DPP_RESET) window.WMS_DPP_RESET();
      if (window.WMS_PDA) window.WMS_PDA.resetView();
      if (window.WMS_HOME) window.WMS_HOME.resetView();
      if (window.WMS_SCAN) window.WMS_SCAN.resetView(event);
    } finally {
      render();
      requestAnimationFrame(syncView);
    }
  });
  if (!location.hash) location.hash = "#/home";
  render();
})();
