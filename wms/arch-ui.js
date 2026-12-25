(function () {
  const PAGE = 8;
  const uiState = { q: {}, extra: {}, page: {}, view: "", form: null, errors: {}, confirm: null, discardOpen: false, formSnap: "", modalScroll: 0 };

  function ui() { return window.WMS_UI; }
  function S() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function kit() { return window.WMS_KIT; }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function titleOf(id) { return (window.WMS_TITLE && window.WMS_TITLE(id)) || id; }
  function whName(code) { const w = S().warehouses.find((x) => x.code === code); return w ? w.name : (code || "—"); }
  function fmt(t) { return t ? String(t).replace("T", " ").slice(0, 19) : "—"; }
  function tag(text, kind) { return `<span class="tag ${kind || ""}">${esc(text || "—")}</span>`; }
  function statusTag(status) {
    const map = { 启用: "ok", 已完成: "ok", 已生效: "ok", 正常: "ok", 待处理: "warn", 待到货: "warn", 待出库: "warn", 预警: "warn", 停用: "", 拦截: "bad", 异常: "bad" };
    return tag(status, map[status] || "");
  }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page || 1), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-apage="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-apage="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function linkBtn(label, attrs, bad) { return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` }; }
  function pageModals(html) { return html || ""; }
  function hashId() { const h = location.hash || ""; return h.indexOf("#/f/") === 0 ? h.slice(4) : ""; }
  function pageKey(id) { return id || hashId(); }
  function qOf(id) { return uiState.q[pageKey(id)] || ""; }
  function extraOf(id) { return uiState.extra[pageKey(id)] || ""; }
  function pageOf(id) { return uiState.page[pageKey(id)] || 1; }

  function storeKey(id) { return "arch:" + id; }
  function extraRows(id) {
    if (!window.WMS_ARCH_STORE) window.WMS_ARCH_STORE = {};
    return window.WMS_ARCH_STORE[storeKey(id)] || [];
  }
  function saveExtra(id, rows) {
    if (!window.WMS_ARCH_STORE) window.WMS_ARCH_STORE = {};
    window.WMS_ARCH_STORE[storeKey(id)] = rows;
  }

  function defOf(id) { return DEFS[id]; }

  function filtered(id) {
    const def = defOf(id);
    const s = S();
    const q = qOf(id).toLowerCase();
    const extra = extraOf(id);
    return extraRows(id).concat(def.rows(s)).filter((row) => {
      if (q && !(def.search(row) || "").toLowerCase().includes(q)) return false;
      if (extra && def.extraVal && def.extraVal(row) !== extra) return false;
      return true;
    });
  }

  function listPage(id) {
    const def = defOf(id);
    const s = S();
    const list = filtered(id);
    const info = pageSlice(list, pageOf(id));
    uiState.page[id] = info.page;
    const extras = def.extras ? def.extras(s) : [];
    const view = uiState.view ? list.find((r) => def.key(r) === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: titleOf(id) + "详情",
      body: `<div class="kv-grid">${def.cols.map((col, i) => `<div><span>${esc(col)}</span><b>${esc(def.cells(view)[i] == null || def.cells(view)[i] === "" ? "—" : def.cells(view)[i])}</b></div>`).join("")}</div>`,
      footer: `<button type="button" class="btn secondary" id="archClose">关闭</button>`
    }) : "";
    const form = uiState.form ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增" + titleOf(id),
      body: `<div class="form-grid">${(def.form || def.cols).map((col, i) => kit().field("archF" + i, col, (uiState.form.data && uiState.form.data[i]) || "", i === 0, "", uiState.errors)).join("")}</div>`,
      footer: `<button type="button" class="btn secondary" id="archCancel">取消</button><button type="button" class="btn" id="archSave">保存</button>`
    }) : "";
    const rows = info.rows.map((row) => {
      const cells = def.cells(row);
      return `<tr>${cells.map((c, i) => `<td class="${def.num && def.num[i] ? "num" : ""}">${def.statusCol === i ? statusTag(c) : esc(c == null || c === "" ? "—" : c)}</td>`).join("")}<td>${kit().ops([linkBtn("详情", `data-aview="${esc(def.key(row))}"`)])}</td></tr>`;
    });
    const lead = def.lead ? `<p class="note">${esc(def.lead)}</p>` : "";
    return ui().layout(titleOf(id), def.hint || "", `${lead}<div class="list-card">
      <div class="filters">
        <input id="archQ" placeholder="${esc(def.placeholder || "关键字")}" value="${esc(qOf(id))}" />
        ${extras.length ? `<select id="archExtra"><option value="">${esc(def.extraLabel || "全部")}</option>${extras.map((x) => `<option ${extraOf(id) === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>` : ""}
        <button type="button" class="btn" id="archSearch">查询</button>
        <button type="button" class="btn secondary" id="archReset">重置</button>
      </div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="archNew">${esc(def.action || "新增")}</button></div>
      <div class="table-wrap"><table><thead><tr>${def.cols.map((h) => `<th>${h}</th>`).join("")}<th>操作</th></tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="${def.cols.length + 1}">${ui().emptyHtml("没有记录", "调整筛选条件或新增演示数据。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>${pageModals(form || detail)}`);
  }

  function overviewPage() {
    const s = S();
    const q = qOf("WMS-2002");
    const extra = extraOf("WMS-2002");
    const list = s.warehouses.filter((w) => (!q || (w.name + w.code + w.country).toLowerCase().includes(q.toLowerCase())) && (!extra || w.country === extra));
    const info = pageSlice(list, pageOf("WMS-2002"));
    uiState.page["WMS-2002"] = info.page;
    const rows = info.rows.map((w) => {
      const sum = WMS.stockSummary(s, w.code);
      return `<tr><td>${esc(w.name)}</td><td>${esc(w.code)}</td><td>${esc(w.country)}</td><td>${esc(w.attr)}</td><td class="num">${sum.onHand}</td><td class="num">${sum.available}</td><td class="num">${sum.locked}</td><td class="num">${sum.qc}</td><td class="num">${sum.defective}</td><td class="num">${sum.transit}</td><td>${statusTag(w.status)}</td><td>${kit().ops([linkBtn("库存查询", `data-go-stock="${esc(w.code)}"`)])}</td></tr>`;
    });
    return ui().layout(titleOf("WMS-2002"), "按仓库、国家查看在库、可用、待检和在途。", `<div class="list-card">
      <div class="filters"><input id="archQ" placeholder="仓库名称 / 编码 / 国家" value="${esc(qOf("WMS-2002"))}" />
        <select id="archExtra"><option value="">全部国家</option>${[...new Set(s.warehouses.map((w) => w.country))].map((c) => `<option ${extra === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        <button type="button" class="btn" id="archSearch">查询</button><button type="button" class="btn secondary" id="archReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["仓库", "编码", "国家", "属性", "在库", "可用", "锁定", "待检", "不良", "在途", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="12">${ui().emptyHtml("没有仓库", "调整筛选后再查询。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>`);
  }

  function alertPage() {
    const s = S();
    const alerts = [];
    s.products.forEach((p) => {
      const dg = WMS_OPS.dgCheck(s, p.sku);
      if (!dg.ok) alerts.push({ type: "DG", obj: p.sku, note: dg.note, status: "拦截" });
      if (!p.scheme) alerts.push({ type: "包装", obj: p.sku, note: "缺少已审核方案", status: "预警" });
    });
    (s.safety || []).forEach((row) => {
      const avail = WMS_STOCK && WMS_STOCK.availableQty ? WMS_STOCK.availableQty(s, row.sku, row.wh) : WMS.stockSummary(s, row.wh).available;
      if (avail < row.min) alerts.push({ type: "安全库存", obj: row.wh + " / " + row.sku, note: "可用 " + avail + "，低于 " + row.min, status: "预警" });
    });
    (s.exceptions || []).filter((e) => e.status === "待处理").forEach((e) => alerts.push({ type: "仓储异常", obj: e.ref, note: e.note, status: "待处理" }));
    const q = qOf("WMS-2003").toLowerCase();
    const extra = extraOf("WMS-2003");
    const list = alerts.filter((r) => (!q || (r.type + r.obj + r.note).toLowerCase().includes(q)) && (!extra || r.type === extra));
    const info = pageSlice(list, pageOf("WMS-2003"));
    uiState.page["WMS-2003"] = info.page;
    const rows = info.rows.map((r) => `<tr><td>${esc(r.type)}</td><td>${esc(r.obj)}</td><td>${esc(r.note)}</td><td>${statusTag(r.status)}</td></tr>`);
    return ui().layout(titleOf("WMS-2003"), "集中查看库存、包装、DG 和仓储异常预警。", `<div class="list-card">
      <div class="filters"><input id="archQ" placeholder="类型 / 对象 / 说明" value="${esc(qOf("WMS-2003"))}" />
        <select id="archExtra"><option value="">全部类型</option>${["DG", "包装", "安全库存", "仓储异常"].map((x) => `<option ${extra === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="archSearch">查询</button><button type="button" class="btn secondary" id="archReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["类型", "对象", "说明", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="4">${ui().emptyHtml("没有预警", "当前没有待处理预警。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>`);
  }

  function taskPage() {
    const s = S();
    const user = WMS.user(s);
    const tasks = [];
    (s.asns || []).filter((a) => a.wh === s.currentWh && a.status !== "已完成" && a.status !== "已关闭").forEach((a) => tasks.push({ type: "入库", no: a.id, title: a.status, href: "#/f/WMS-2201", owner: user.name }));
    (s.adjustments || []).filter((a) => a.status === "待审批").forEach((a) => tasks.push({ type: "调整", no: a.id, title: "待审批", href: "#/f/WMS-0608", owner: user.name }));
    (s.counts || []).filter((a) => a.status && a.status !== "已完成").forEach((a) => tasks.push({ type: "盘点", no: a.id, title: a.status, href: "#/f/WMS-2506", owner: user.name }));
    (s.rmas || []).filter((a) => a.status && a.status !== "已完成" && a.status !== "已关闭").forEach((a) => tasks.push({ type: "退货", no: a.id, title: a.status, href: "#/f/WMS-1501", owner: user.name }));
    (s.schemes || []).filter((a) => a.status === "待审核").forEach((a) => tasks.push({ type: "包装方案", no: a.id, title: "待审核", href: "#/f/WMS-0402", owner: user.name }));
    const q = qOf("WMS-2004").toLowerCase();
    const extra = extraOf("WMS-2004");
    const list = tasks.filter((r) => (!q || (r.type + r.no + r.title).toLowerCase().includes(q)) && (!extra || r.type === extra));
    const info = pageSlice(list, pageOf("WMS-2004"));
    uiState.page["WMS-2004"] = info.page;
    const rows = info.rows.map((r) => `<tr><td>${esc(r.type)}</td><td>${esc(r.no)}</td><td>${esc(r.title)}</td><td>${esc(r.owner)}</td><td>${kit().ops([{ html: `<a class="linkish" href="${r.href}">处理</a>` }])}</td></tr>`);
    return ui().layout(titleOf("WMS-2004"), user.name + " 在 " + whName(s.currentWh) + " 的待办。", `<div class="list-card">
      <div class="filters"><input id="archQ" placeholder="类型 / 单号 / 状态" value="${esc(qOf("WMS-2004"))}" />
        <select id="archExtra"><option value="">全部类型</option>${["入库", "调整", "盘点", "退货", "包装方案"].map((x) => `<option ${extra === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="archSearch">查询</button><button type="button" class="btn secondary" id="archReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["类型", "单号", "状态", "责任人", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="5">${ui().emptyHtml("没有待办", "当前仓库没有待处理任务。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>`);
  }

  function packAnalysisPage() {
    const s = S();
    const covered = s.products.filter((p) => p.scheme).length;
    const pending = (s.schemes || []).filter((x) => x.status === "待审核" || x.status === "草稿").length;
    const q = qOf("WMS-2707").toLowerCase();
    const list = s.products.filter((p) => !q || (p.sku + p.name).toLowerCase().includes(q));
    const info = pageSlice(list, pageOf("WMS-2707"));
    uiState.page["WMS-2707"] = info.page;
    const rows = info.rows.map((p) => {
      const sch = (s.schemes || []).find((x) => x.id === p.scheme) || (s.schemes || []).find((x) => x.sku === p.sku && x.status === "已生效");
      return `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${esc(p.scheme || "未配置")}</td><td>${esc(sch ? sch.l1 : "—")}</td><td>${esc(sch ? sch.l2 : "—")}</td><td>${esc(sch ? sch.l3 : "—")}</td><td>${statusTag(p.scheme ? "已配置" : "未配置")}</td></tr>`;
    });
    return ui().layout(titleOf("WMS-2707"), "查看 SKU 与三级包装方案的覆盖情况。", `
      <div class="grid kpis"><div class="kpi"><div class="k">已配置方案</div><div class="v">${covered}/${s.products.length}</div></div><div class="kpi"><div class="k">待完善方案</div><div class="v">${pending}</div></div><div class="kpi"><div class="k">包材种类</div><div class="v">${(s.materials || []).length}</div></div></div>
      <div class="list-card block-gap"><div class="filters"><input id="archQ" placeholder="SKU / 名称" value="${esc(qOf("WMS-2707"))}" />
        <button type="button" class="btn" id="archSearch">查询</button><button type="button" class="btn secondary" id="archReset">重置</button></div>
        <div class="table-wrap"><table><thead><tr>${["SKU", "名称", "默认方案", "产品包装", "外包装", "运输箱", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.join("")}</tbody></table></div>${pager(info)}</div>`);
  }

  function ifaceHubPage() {
    const s = S();
    const systems = [
      ["ERP", "商品、采购主数据与当前销售库存扣减", "预留"],
      ["OPS", "销售发货与包装匹配调用", "预留"],
      ["PMC", "生产计划、贴标与当前销售打包发货", "预留"],
      ["QMS", "专业质量检验及质量判定", "预留"],
      ["TMS", "物流渠道、运单、面单及物流轨迹", "预留"],
      ["DPP", "数字身份、码池及数字身份状态", "预留"],
      ["WMS", "仓储资料、库存、入库、出库、调拨、包装", "本系统"]
    ];
    const logs = (s.ifaceLogs || []).slice(0, 8);
    return ui().layout(titleOf("WMS-1401"), "预留 ERP、PMC、QMS、TMS、DPP、OPS 集成能力，当前不连接生产系统。", `
      <div class="list-card"><div class="table-wrap"><table><thead><tr>${["系统", "职责", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${systems.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${statusTag(r[2] === "本系统" ? "启用" : "待处理")}</td></tr>`).join("")}</tbody></table></div></div>
      <div class="list-card block-gap"><div class="table-wrap"><table><thead><tr>${["时间", "系统", "方向", "单据", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${logs.map((r) => `<tr><td>${esc(fmt(r.time))}</td><td>${esc(r.system)}</td><td>${esc(r.direction)}</td><td>${esc(r.doc)}</td><td>${esc(r.status)}</td></tr>`).join("") || `<tr><td colspan="5">${ui().emptyHtml("没有接口记录", "后续接入真实报文后在此查看。")}</td></tr>`}</tbody></table></div></div>`);
  }

  const DEFS = {
    "WMS-0308": {
      hint: "维护产品条码及编码规则示例。",
      placeholder: "SKU / 条码",
      cols: ["SKU", "产品名称", "产品条码", "规则", "状态"],
      search: (r) => r.sku + r.name + r.barcode,
      key: (r) => r.sku,
      cells: (r) => [r.sku, r.name, r.barcode, r.rule, r.status],
      statusCol: 4,
      rows: (s) => s.products.map((p) => ({ sku: p.sku, name: p.name, barcode: "CS-" + p.sku, rule: "产品条码", status: "启用" }))
    },
    "WMS-2101": {
      hint: "包材分类来自现有包材档案，后续可独立维护。",
      placeholder: "分类名称",
      cols: ["分类编码", "分类名称", "包材数量", "状态"],
      search: (r) => r.code + r.name,
      key: (r) => r.code,
      cells: (r) => [r.code, r.name, r.count, r.status],
      num: { 2: true },
      statusCol: 3,
      rows: (s) => (s.matCategories || []).map((name, i) => ({ code: "MC" + String(i + 1).padStart(2, "0"), name, count: (s.materials || []).filter((m) => m.category === name).length, status: "启用" }))
    },
    "WMS-2103": {
      hint: "产品特殊仓储属性框架，后续补充温控、易碎、禁混放等规则。",
      placeholder: "SKU / 名称",
      cols: ["SKU", "名称", "DPP", "DG", "默认仓属性", "状态"],
      search: (r) => r.sku + r.name,
      key: (r) => r.sku,
      cells: (r) => [r.sku, r.name, r.dpp, r.dg, r.attr, r.status],
      statusCol: 5,
      rows: (s) => s.products.map((p) => {
        const dg = (s.dg || []).find((d) => d.sku === p.sku);
        return { sku: p.sku, name: p.name, dpp: p.dpp ? "需要" : "不需要", dg: dg && dg.un ? dg.un : "常规", attr: p.dpp ? "出库需校验" : "常规存储", status: "启用" };
      })
    },
    "WMS-2104": {
      hint: "拣货车及相关作业设备框架。",
      placeholder: "设备编码 / 类型",
      extras: (s) => [...new Set((s.warehouses || []).map((w) => w.code))],
      extraLabel: "全部仓库",
      extraVal: (r) => r.wh,
      cols: ["设备编码", "类型", "规格", "仓库", "状态"],
      search: (r) => r.code + r.kind + r.spec,
      key: (r) => r.code,
      cells: (r) => [r.code, r.kind, r.spec, r.wh, r.status],
      statusCol: 4,
      rows: (s) => [
        { code: "CART-755-01", kind: "拣货车", spec: "三层周转车", wh: "WH755", status: "启用" },
        { code: "CART-755-02", kind: "拣货车", spec: "笼车", wh: "WH755", status: "启用" },
        { code: "SCALE-049-01", kind: "电子秤", spec: "30kg", wh: "WH049", status: "启用" },
        { code: "PACK-001-01", kind: "打包台", spec: "标准打包台", wh: "WH001", status: "启用" }
      ].concat((s.devices || []).filter((d) => /车|秤|台/.test(d.kind || "")).map((d) => ({ code: d.code, kind: d.kind, spec: d.spec, wh: d.wh, status: "启用" })))
    },
    "WMS-2206": {
      hint: "生产退料入库由 PMC 下发，当前仅建立仓库接收框架。",
      placeholder: "退料单 / SKU",
      cols: ["退料单", "来源工单", "仓库", "SKU", "数量", "状态"],
      search: (r) => r.id + r.mo + r.sku,
      key: (r) => r.id,
      cells: (r) => [r.id, r.mo, r.wh, r.sku, r.qty, r.status],
      num: { 4: true },
      statusCol: 5,
      rows: () => [
        { id: "MR-261225-01", mo: "MO-261220-08", wh: "WH755", sku: "CS-18650-3000", qty: 12, status: "待收货" },
        { id: "MR-261224-02", mo: "MO-261218-03", wh: "WH755", sku: "CS-21700-5000", qty: 6, status: "已完成" }
      ]
    },
    "WMS-2207": {
      hint: "订单截单与截单后货物回库分开管理。本页只处理回库作业。",
      placeholder: "回库单 / 订单",
      cols: ["回库单", "订单", "仓库", "SKU", "数量", "状态"],
      search: (r) => r.id + r.order + r.sku,
      key: (r) => r.id,
      cells: (r) => [r.id, r.order, r.wh, r.sku, r.qty, r.status],
      num: { 4: true },
      statusCol: 5,
      rows: (s) => (s.cancels || []).map((c, i) => ({ id: "RB-" + (c.id || i), order: c.order, wh: s.currentWh, sku: "CS-18650-3000", qty: 2, status: c.status === "待判定" ? "待回库" : "已完成" }))
    },
    "WMS-2208": {
      hint: "汇总采购、生产、退货和其他入库单。",
      placeholder: "入库单 / 来源单",
      extras: () => ["采购入库", "生产入库", "退货入库", "其他入库"],
      extraLabel: "全部类型",
      extraVal: (r) => r.type,
      cols: ["入库单", "类型", "仓库", "SKU", "数量", "状态"],
      search: (r) => r.id + r.type + r.sku,
      key: (r) => r.id,
      cells: (r) => [r.id, r.type, r.wh, r.sku, r.qty, r.status],
      num: { 4: true },
      statusCol: 5,
      rows: (s) => (s.asns || []).map((a) => ({ id: a.id, type: "采购入库", wh: a.wh, sku: (a.lines[0] && a.lines[0].sku) || "—", qty: (a.lines[0] && a.lines[0].qty) || 0, status: a.status }))
        .concat((s.fgIns || s.finished || []).map((a) => ({ id: a.id, type: "生产入库", wh: a.wh || s.currentWh, sku: a.sku, qty: a.qty, status: a.status })))
        .concat((s.returns || []).map((a) => ({ id: a.id, type: "退货入库", wh: a.wh || s.currentWh, sku: a.sku, qty: a.qty, status: a.status })))
    },
    "WMS-2209": {
      hint: "按流水查看入库相关库存变动。",
      placeholder: "单号 / SKU / 批次",
      cols: ["时间", "单据", "单号", "SKU", "批次", "数量", "操作人"],
      search: (r) => r.docNo + r.sku + r.batch + r.docType,
      key: (r) => r.time + r.docNo + r.sku,
      cells: (r) => [fmt(r.time), r.docType, r.docNo, r.sku, r.batch, r.qty, r.user],
      num: { 5: true },
      rows: (s) => (s.ledger || []).filter((r) => /入|收|上架|期初|退/.test(r.docType || "") || r.qty > 0).slice(0, 40)
    },
    "WMS-2307": {
      hint: "样品出库框架。当前不参与 PMC 销售出库执行。",
      placeholder: "出库单 / SKU",
      cols: ["出库单", "仓库", "SKU", "数量", "用途", "状态"],
      search: (r) => r.id + r.sku + r.reason,
      key: (r) => r.id,
      cells: (r) => [r.id, r.wh, r.sku, r.qty, r.reason, r.status],
      num: { 3: true },
      statusCol: 5,
      rows: () => [
        { id: "SP-261225-01", wh: "WH755", sku: "CS-EFT822SL", qty: 2, reason: "客户样品", status: "待出库" },
        { id: "SP-261220-02", wh: "WH049", sku: "CS-18650-3000", qty: 1, reason: "展会样品", status: "已出库" }
      ]
    },
    "WMS-2308": {
      hint: "报废出库框架，库存变化后续由库存作业入账。",
      placeholder: "报废单 / SKU",
      cols: ["报废单", "仓库", "SKU", "数量", "原因", "状态"],
      search: (r) => r.id + r.sku + r.reason,
      key: (r) => r.id,
      cells: (r) => [r.id, r.wh, r.sku, r.qty, r.reason, r.status],
      num: { 3: true },
      statusCol: 5,
      rows: (s) => (s.defects || []).filter((d) => d.status === "报废" || d.type === "报废").map((d) => ({ id: d.id, wh: d.wh || s.currentWh, sku: d.sku, qty: d.qty, reason: d.type || "不良报废", status: d.status })).concat([
        { id: "SC-261225-01", wh: "WH755", sku: "CS-21700-5000", qty: 3, reason: "过期报废", status: "待出库" }
      ])
    },
    "WMS-2309": {
      hint: "汇总销售、领料和其他出库单。当前销售出库仅作框架预留。",
      placeholder: "出库单 / SKU",
      extras: () => ["销售出库", "生产领料", "其他出库"],
      extraLabel: "全部类型",
      extraVal: (r) => r.type,
      cols: ["出库单", "类型", "仓库", "SKU", "数量", "状态"],
      search: (r) => r.id + r.type + r.sku,
      key: (r) => r.id,
      cells: (r) => [r.id, r.type, r.wh, r.sku, r.qty, r.status],
      num: { 4: true },
      statusCol: 5,
      rows: (s) => (s.b2b || []).map((o) => ({ id: o.id, type: "销售出库", wh: o.wh, sku: o.sku, qty: o.qty, status: o.status }))
        .concat((s.prodOuts || []).map((o) => ({ id: o.id, type: "生产领料", wh: o.wh, sku: o.sku || o.code, qty: o.qty, status: o.status })))
        .concat((s.otherOuts || []).map((o) => ({ id: o.id, type: "其他出库", wh: o.wh, sku: o.sku, qty: o.qty, status: o.status })))
    },
    "WMS-2310": {
      hint: "按流水查看出库相关库存变动。",
      placeholder: "单号 / SKU",
      cols: ["时间", "单据", "单号", "SKU", "数量", "操作人"],
      search: (r) => r.docNo + r.sku + r.docType,
      key: (r) => r.time + r.docNo + r.sku,
      cells: (r) => [fmt(r.time), r.docType, r.docNo, r.sku, r.qty, r.user],
      num: { 4: true },
      rows: (s) => (s.ledger || []).filter((r) => /出|拣|领/.test(r.docType || "") || r.qty < 0).slice(0, 40)
    },
    "WMS-2401": {
      hint: "记录分批发运、部分到货和调拨差异。在途虚拟仓不设库区库位。",
      placeholder: "调拨单 / SKU",
      cols: ["调拨单", "SKU", "发出数量", "实收数量", "差异", "状态"],
      search: (r) => r.id + r.sku,
      key: (r) => r.id + r.sku,
      cells: (r) => [r.id, r.sku, r.outQty, r.inQty, r.diff, r.status],
      num: { 2: true, 3: true, 4: true },
      statusCol: 5,
      rows: (s) => (s.transfers || []).map((t) => {
        const line = (t.lines && t.lines[0]) || t;
        const outQty = line.qty || t.qty || 0;
        const inQty = t.status === "已完成" || t.status === "已入库" ? outQty : (t.recvQty || 0);
        return { id: t.id, sku: line.sku || t.sku || "—", outQty, inQty, diff: outQty - inQty, status: t.status };
      }).concat((s.transfers || []).length ? [] : [{ id: "TF-DEMO-01", sku: "CS-18650-3000", outQty: 40, inQty: 36, diff: 4, status: "待对账" }])
    },
    "WMS-2508": {
      hint: "库存调整记录来自已提交或已审批的调整单。",
      placeholder: "调整单 / SKU",
      cols: ["调整单", "仓库", "SKU", "数量", "原因", "状态"],
      search: (r) => r.id + r.sku + (r.reason || ""),
      key: (r) => r.id,
      cells: (r) => [r.id, r.wh, r.sku, r.qty, r.reason, r.status],
      num: { 3: true },
      statusCol: 5,
      rows: (s) => (s.adjustments || []).map((a) => ({ id: a.id, wh: a.wh, sku: a.sku, qty: a.qty, reason: a.reason, status: a.status })).concat((s.adjustments || []).length ? [] : [{ id: "AJ-DEMO-01", wh: "WH755", sku: "CS-18650-3000", qty: -2, reason: "盘亏示例", status: "已生效" }])
    },
    "WMS-2510": {
      hint: "标签库存由库存管理统一维护，包装管理不建第二套台账。",
      placeholder: "标签 / 仓库",
      cols: ["标签编码", "名称", "仓库", "库存", "安全库存", "状态"],
      search: (r) => r.code + r.name,
      key: (r) => r.code + r.wh,
      cells: (r) => [r.code, r.name, r.wh, r.qty, r.safety, r.status],
      num: { 3: true, 4: true },
      statusCol: 5,
      rows: (s) => s.warehouses.slice(0, 3).map((w, i) => ({ code: "LB-CS", name: "CS 标准标", wh: w.code, qty: 1200 - i * 80, safety: 300, status: "启用" }))
        .concat([{ code: "LB-OEM", name: "OEM 客户标", wh: "WH755", qty: 260, safety: 100, status: "启用" }])
    },
    "WMS-2511": {
      hint: "其他物料库存框架，例如缠绕膜、托盘。",
      placeholder: "物料编码 / 名称",
      cols: ["物料编码", "名称", "仓库", "库存", "单位", "状态"],
      search: (r) => r.code + r.name,
      key: (r) => r.code + r.wh,
      cells: (r) => [r.code, r.name, r.wh, r.qty, r.unit, r.status],
      num: { 3: true },
      statusCol: 5,
      rows: () => [
        { code: "MT-FILM", name: "缠绕膜", wh: "WH755", qty: 48, unit: "卷", status: "启用" },
        { code: "MT-PALLET", name: "托盘", wh: "WH755", qty: 36, unit: "个", status: "启用" },
        { code: "MT-TAPE", name: "封箱胶带", wh: "WH049", qty: 90, unit: "卷", status: "启用" }
      ]
    },
    "WMS-2801": {
      hint: "按批次追溯入库、库存和出库去向。",
      placeholder: "批次 / SKU",
      cols: ["批次", "SKU", "仓库", "库位", "数量", "状态"],
      search: (r) => r.batch + r.sku + r.cell,
      key: (r) => r.batch + r.sku + r.cell + r.wh,
      cells: (r) => [r.batch, r.sku, r.wh, r.cell, r.qty, r.status],
      num: { 4: true },
      statusCol: 5,
      rows: (s) => (s.inventory || []).map((r) => ({ batch: r.batch, sku: r.sku, wh: r.wh, cell: r.cell, qty: r.qty, status: (WMS.STATUS && WMS.STATUS[r.status]) || r.status }))
    },
    "WMS-2802": {
      hint: "库龄与周转分析框架，当前按批次日期估算。",
      placeholder: "SKU / 批次",
      cols: ["SKU", "批次", "仓库", "数量", "库龄天数", "周转提示"],
      search: (r) => r.sku + r.batch,
      key: (r) => r.sku + r.batch + r.wh,
      cells: (r) => [r.sku, r.batch, r.wh, r.qty, r.age, r.hint],
      num: { 3: true, 4: true },
      rows: (s) => (s.inventory || []).map((r) => {
        const day = String(r.batch || "").match(/20\d{6}/);
        const age = day ? Math.max(0, Math.round((Date.now() - Date.parse(day[0].slice(0, 4) + "-" + day[0].slice(4, 6) + "-" + day[0].slice(6, 8))) / 86400000)) : 30;
        return { sku: r.sku, batch: r.batch, wh: r.wh, qty: r.qty, age, hint: age > 90 ? "超龄关注" : "正常" };
      })
    },
    "WMS-2803": {
      hint: "质量异常分析框架，汇总退货、不良和仓储异常。",
      placeholder: "类型 / 单号",
      cols: ["类型", "单号", "对象", "数量", "状态"],
      search: (r) => r.type + r.id + r.obj,
      key: (r) => r.type + r.id,
      cells: (r) => [r.type, r.id, r.obj, r.qty, r.status],
      num: { 3: true },
      statusCol: 4,
      rows: (s) => (s.rmas || []).map((r) => ({ type: "客户退货", id: r.id, obj: r.customer || r.sku || "—", qty: r.qty || (r.lines && r.lines[0] && r.lines[0].qty) || 0, status: r.status }))
        .concat((s.defects || []).map((d) => ({ type: "不良品", id: d.id, obj: d.sku, qty: d.qty, status: d.status })))
        .concat((s.exceptions || []).map((e) => ({ type: "仓储异常", id: e.id, obj: e.ref, qty: 0, status: e.status })))
    },
    "WMS-2901": {
      hint: "角色权限框架，当前按示例岗位展示。",
      placeholder: "角色 / 岗位",
      cols: ["角色", "岗位人数", "仓库范围", "权限摘要", "状态"],
      search: (r) => r.role + r.scope,
      key: (r) => r.role,
      cells: (r) => [r.role, r.count, r.scope, r.perm, r.status],
      num: { 1: true },
      statusCol: 4,
      rows: (s) => [...new Set((s.users || []).map((u) => u.role))].map((role) => ({ role, count: s.users.filter((u) => u.role === role).length, scope: "按所属仓库", perm: role === "主管" ? "审批与主数据" : "本岗位作业", status: "启用" }))
    },
    "WMS-2902": {
      hint: "编码规则框架，沿用现有批次、库位、箱号和 DPP 示例。",
      placeholder: "规则对象",
      cols: ["对象", "规则", "示例", "状态"],
      search: (r) => r.kind + r.pattern,
      key: (r) => r.kind,
      cells: (r) => [r.kind, r.pattern, r.example, r.status],
      statusCol: 3,
      rows: (s) => (s.barcodeRules || []).map((r) => ({ kind: r.kind, pattern: r.pattern, example: r.example, status: "启用" }))
    }
  };

  const CUSTOM = {
    "WMS-2002": overviewPage,
    "WMS-2003": alertPage,
    "WMS-2004": taskPage,
    "WMS-2707": packAnalysisPage,
    "WMS-1401": ifaceHubPage
  };

  function renderArch() {
    const id = hashId();
    if (CUSTOM[id]) return CUSTOM[id]();
    if (DEFS[id]) return listPage(id);
    return ui().layout("页面不存在", "", `<div class="panel">${ui().emptyHtml("没有找到这个页面", "请从左侧菜单重新进入。")}</div>`);
  }

  function closeForms() {
    uiState.view = "";
    uiState.form = null;
    uiState.errors = {};
    uiState.confirm = null;
    uiState.discardOpen = false;
    uiState.formSnap = "";
    document.body.classList.remove("modal-open");
  }

  function bind(ctx) {
    const id = hashId();
    if (!CUSTOM[id] && !DEFS[id]) return;
    const rerender = () => ctx.render();
    const click = (elId, fn) => { const el = document.getElementById(elId); if (el) el.onclick = fn; };
    click("archSearch", () => { uiState.q[id] = val("archQ"); uiState.extra[id] = val("archExtra"); uiState.page[id] = 1; rerender(); });
    click("archReset", () => { uiState.q[id] = ""; uiState.extra[id] = ""; uiState.page[id] = 1; rerender(); });
    click("archNew", () => { uiState.form = { data: [] }; uiState.errors = {}; rerender(); });
    click("archCancel", () => { uiState.form = null; rerender(); });
    click("archClose", () => { uiState.view = ""; rerender(); });
    click("archSave", () => {
      const def = DEFS[id];
      if (!def) { uiState.form = null; rerender(); return; }
      const cols = def.form || def.cols;
      const data = cols.map((_, i) => val("archF" + i).trim());
      if (!data[0]) { uiState.errors = { archF0: "请填写" + cols[0] }; rerender(); return; }
      const row = {};
      cols.forEach((col, i) => { row["c" + i] = data[i]; });
      const built = {};
      const sample = def.rows(S())[0] || {};
      const keys = Object.keys(sample);
      if (keys.length) keys.forEach((k, i) => { built[k] = data[i] != null ? data[i] : sample[k]; });
      else cols.forEach((col, i) => { built[col] = data[i]; });
      const rows = extraRows(id);
      rows.unshift(built);
      saveExtra(id, rows);
      uiState.form = null;
      ctx.save("已保存演示记录");
    });
    document.querySelectorAll("[data-apage]").forEach((btn) => {
      btn.onclick = () => { uiState.page[id] = pageOf(id) + Number(btn.dataset.apage); rerender(); };
    });
    document.querySelectorAll("[data-aview]").forEach((btn) => { btn.onclick = () => { uiState.view = btn.dataset.aview; rerender(); }; });
    document.querySelectorAll("[data-go-stock]").forEach((btn) => { btn.onclick = () => { location.hash = "#/f/WMS-2501"; }; });
    if (kit() && kit().bindModal) {
      kit().bindModal({ maskId: "appModalMask", kind: uiState.form ? "form" : "detail", onClose: () => { closeForms(); rerender(); }, onMask: () => { closeForms(); rerender(); } });
      kit().syncOpen();
    }
  }

  const pages = {};
  Object.keys(DEFS).concat(Object.keys(CUSTOM)).forEach((id) => { pages["#/f/" + id] = renderArch; });
  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, pages);
  window.WMS_ARCH_BIND = bind;
  window.WMS_ARCH_RESET = closeForms;
})();
