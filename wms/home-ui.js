(function () {
  const SHORT_KEY = "cs-wms-home-shortcuts";
  const ROLE_KEY = "cs-wms-home-role-shortcuts";
  const ASSIGN_KEY = "cs-wms-home-assign";
  const uiState = {
    skuQ: "", skuHit: "", taskTab: "all", stockDim: "qty",
    modal: "", taskId: "", cfgIds: [], cfgRole: false
  };

  const SHORTCUTS = [
    { id: "pda", group: "其他常用功能", name: "PDA作业", desc: "打开手持作业页，扫码回写单据和库存", href: "#/pda" },
    { id: "pack", group: "包装与产品", name: "包装查询", desc: "扫描SKU或单号查询三层包装与装数", href: "#/f/WMS-0405" },
    { id: "sku", group: "包装与产品", name: "SKU快速查询", desc: "查询档案、库存、库位和业务属性", href: "#homeSku" },
    { id: "asn", group: "入库作业", name: "到货预约", desc: "创建并管理采购到货 ASN", href: "#/f/WMS-2201" },
    { id: "recv", group: "入库作业", name: "收货作业", desc: "到货签收与按批次收货", href: "#/f/WMS-2203" },
    { id: "put", group: "入库作业", name: "上架作业", desc: "处理待上架任务", href: "#/f/WMS-2205" },
    { id: "issue", group: "生产协同", name: "生产领料任务", desc: "查看领料需求与执行任务", href: "#/f/WMS-2304" },
    { id: "fgin", group: "生产协同", name: "生产入库", desc: "查看完工入库任务", href: "#/f/WMS-0506" },
    { id: "label", group: "生产协同", name: "贴标工单", desc: "接收工单并完成领料、绑码和成品入库", href: "#/f/WMS-0707" },
    { id: "review", group: "出库与调拨", name: "出库复核", desc: "进入出库扫码复核页面", href: "#/f/WMS-2301" },
    { id: "trout", group: "出库与调拨", name: "调拨申请", desc: "创建或查看仓间调拨", href: "#/f/WMS-0901" },
    { id: "trin", group: "出库与调拨", name: "调拨收货", desc: "目的仓调拨签收", href: "#/f/WMS-0904" },
    { id: "stock", group: "库存管理", name: "库存查询", desc: "查询 SKU、批次、库位和多仓库存", href: "#/f/WMS-2501" },
    { id: "count", group: "库存管理", name: "库存盘点", desc: "进入盘点计划与盘点任务", href: "#/f/WMS-2505" },
    { id: "adjust", group: "库存管理", name: "库存调整", desc: "提交并跟踪库存调整单", href: "#/f/WMS-0608" },
    { id: "print", group: "其他常用功能", name: "标签打印", desc: "预览库位码、箱唛和标签", href: "#/f/WMS-0103" },
    { id: "alert", group: "其他常用功能", name: "异常处理", desc: "查看当前仓库异常预警", href: "#/home" }
  ];

  const ROLE_DEFAULTS = {
    主管: SHORTCUTS.map((x) => x.id),
    收货员: ["pda", "asn", "recv", "sku", "stock", "alert"],
    QC: ["pda", "recv", "sku", "stock", "alert"],
    上架员: ["pda", "put", "sku", "stock", "count"],
    拣货员: ["pda", "review", "trout", "sku", "stock"],
    打包员: ["pda", "review", "pack", "sku", "print"],
    贴标员: ["pda", "label", "issue", "fgin", "print", "sku"]
  };

  function ui() { return window.WMS_UI; }
  function state() { return ui().state(); }
  function user() { return WMS.user(state()); }
  function kit() { return window.WMS_KIT; }
  function esc(v) { return ui().esc(v); }
  function isMgr() { return user().role === "主管"; }
  function homeAll() { return isMgr() && state().homeScope === "ALL"; }
  function scopeWh() { return homeAll() ? "" : state().currentWh; }
  function inScope(wh) { return homeAll() || !wh || wh === state().currentWh; }
  function whName(code) {
    if (!code || code === "ALL") return "全部仓库";
    const wh = (state().warehouses || []).find((w) => w.code === code);
    return wh ? wh.name : code;
  }
  function todayText() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; } catch (e) { return fallback; }
  }
  function writeJson(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  function assigns() { return readJson(ASSIGN_KEY, {}); }
  function ownerOf(id, fallback) { return assigns()[id] || fallback || ""; }
  function roleDefaults(role) {
    const saved = readJson(ROLE_KEY, {});
    return saved[role] || ROLE_DEFAULTS[role] || ROLE_DEFAULTS.收货员;
  }
  function userShortcuts() {
    const saved = readJson(SHORT_KEY, {});
    const allow = isMgr() ? SHORTCUTS.map((x) => x.id) : roleDefaults(user().role);
    const ids = (saved[user().id] || roleDefaults(user().role)).filter((id) => allow.indexOf(id) >= 0);
    if (allow.indexOf("pda") >= 0 && ids.indexOf("pda") < 0) ids.unshift("pda");
    return ids.map((id) => SHORTCUTS.find((x) => x.id === id)).filter(Boolean);
  }
  function lineSku(doc) {
    if (!doc) return "";
    if (doc.sku) return doc.sku;
    if (doc.lines && doc.lines[0]) return doc.lines[0].sku;
    return "";
  }
  function lineQty(doc) {
    if (!doc) return "";
    if (doc.qty != null) return doc.qty;
    if (doc.lines && doc.lines[0]) return doc.lines[0].qty;
    return "";
  }
  function statusTag(status) {
    const map = {
      待分配: "warn", 待领取: "warn", 进行中: "info", 已完成: "ok", 异常: "bad",
      待处理: "warn", 预警: "warn", 已关闭: "bad", 高: "bad", 中: "warn", 低: "info",
      待到货: "warn", 待IQC: "warn", 待收货: "warn", 待上架: "warn", 待入库: "warn", 待出库: "warn",
      待盲盘: "warn", 待复盘: "warn", 待审批: "warn", 在途: "info", 待签收: "warn"
    };
    if (map[status]) return `<span class="tag ${map[status]}">${esc(status)}</span>`;
    return ui().statusTag(status);
  }
  function linkBtn(label, attrs, bad) {
    return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` };
  }

  function asnTask(a) {
    const map = {
      待到货: { stage: "待领取", role: "收货员", href: "#/f/WMS-2202", zone: "收货区", type: "采购入库" },
      待IQC: { stage: "进行中", role: "QC", href: "#/f/WMS-2204", zone: "待检区", type: "采购入库" },
      待收货: { stage: "进行中", role: "收货员", href: "#/f/WMS-2203", zone: "收货区", type: "采购入库" },
      待上架: { stage: "待领取", role: "上架员", href: "#/f/WMS-2205", zone: "存储区", type: "上架作业" },
      已完成: { stage: "已完成", role: "上架员", href: "#/f/WMS-2201", zone: "存储区", type: "采购入库" }
    };
    const meta = map[a.status] || { stage: "进行中", role: "收货员", href: "#/f/WMS-2201", zone: "收货区", type: "采购入库" };
    return {
      id: "T-" + a.id, type: meta.type, no: a.id, wh: a.wh, zone: meta.zone, qty: lineQty(a),
      owner: ownerOf("T-" + a.id, ""), stage: meta.stage, role: meta.role, href: meta.href,
      created: a.eta || todayText(), status: a.status, urgent: a.status === "待到货"
    };
  }

  function collectTasks() {
    const s = state();
    const rows = [];
    (s.asns || []).filter((a) => inScope(a.wh) && a.status !== "已关闭").forEach((a) => rows.push(asnTask(a)));
    (s.fgIns || []).filter((a) => inScope(a.wh)).forEach((a) => rows.push({
      id: "T-" + a.id, type: "生产入库", no: a.id, wh: a.wh || s.currentWh, zone: "成品区", qty: a.qty,
      owner: ownerOf("T-" + a.id, a.user || ""), stage: a.status === "已完成" ? "已完成" : "待领取",
      role: "上架员", href: "#/f/WMS-0506", created: (a.time || "").slice(0, 10) || todayText(), status: a.status
    }));
    (s.prodOuts || []).filter((a) => inScope(a.wh)).forEach((a) => rows.push({
      id: "T-" + a.id, type: "生产领料", no: a.id, wh: a.wh, zone: "贴标区", qty: a.qty,
      owner: ownerOf("T-" + a.id, a.user || ""), stage: a.status === "已出库" ? "已完成" : "待领取",
      role: "贴标员", href: "#/f/WMS-2304", created: (a.time || "").slice(0, 10) || todayText(), status: a.status
    }));
    (s.labelOrders || []).forEach((a) => rows.push({
      id: "T-" + a.id, type: "贴标工单", no: a.id, wh: "WH755", zone: "贴标区", qty: a.qty,
      owner: ownerOf("T-" + a.id, ""), stage: a.status === "已完成" ? "已完成" : (a.status === "待接收" ? "待领取" : "进行中"),
      role: "贴标员", href: "#/f/WMS-0707", created: a.due || todayText(), status: a.status
    }));
    const salesHref = { B2B: "#/f/WMS-2301", B2D: "#/f/WMS-2302", FBA: "#/f/WMS-2303" };
    [["B2B", s.b2b], ["B2D", s.b2d], ["FBA", s.fba]].forEach(([type, list]) => {
      (list || []).filter((a) => inScope(a.wh) && a.status !== "已取消").forEach((a) => {
        const step = window.WMS_OPS && WMS_OPS.salesStep ? WMS_OPS.salesStep(a.status) : a.status;
        rows.push({
          id: "T-" + a.id, type: type + "出库", no: a.id, wh: a.wh, zone: "拣货区", qty: a.qty,
          owner: ownerOf("T-" + a.id, ""), stage: step === "已出库" ? "已完成" : (step === "待拣货" ? "待领取" : "进行中"),
          role: "拣货员", href: salesHref[type], created: todayText(), status: step
        });
      });
    });
    (s.transfers || []).forEach((a) => {
      if (inScope(a.from) && a.status === "待出库") rows.push({
        id: "T-" + a.id + "-OUT", type: "调拨出库", no: a.id, wh: a.from, zone: "发货暂存区", qty: a.qty,
        owner: ownerOf("T-" + a.id + "-OUT", ""), stage: "待领取", role: "拣货员", href: "#/f/WMS-0902",
        created: todayText(), status: a.status
      });
      if (inScope(a.to) && (a.status === "待签收" || a.status === "在途")) rows.push({
        id: "T-" + a.id + "-IN", type: "调拨入库", no: a.id, wh: a.to, zone: "收货区", qty: a.qty,
        owner: ownerOf("T-" + a.id + "-IN", ""), stage: a.status === "待签收" ? "待领取" : "进行中",
        role: "收货员", href: "#/f/WMS-0904", created: todayText(), status: a.status
      });
    });
    (s.counts || []).filter((a) => inScope(a.wh)).forEach((a) => rows.push({
      id: "T-" + a.id, type: "库存盘点", no: a.id, wh: a.wh, zone: "存储区", qty: (a.lines || []).length,
      owner: ownerOf("T-" + a.id, a.counter || ""), stage: /已完成|已生成调整/.test(a.status) ? "已完成" : (a.status === "待盲盘" ? "待领取" : "进行中"),
      role: "上架员", href: "#/f/WMS-2506", created: (a.startAt || "").slice(0, 10) || todayText(), status: a.status
    }));
    (s.adjustments || []).filter((a) => inScope(a.wh)).forEach((a) => rows.push({
      id: "T-" + a.id, type: "库存调整", no: a.id, wh: a.wh, zone: "存储区", qty: a.qty,
      owner: ownerOf("T-" + a.id, ""), stage: a.status === "待审批" ? "待分配" : "已完成",
      role: "主管", href: "#/f/WMS-0608", created: (a.time || "").slice(0, 10) || todayText(), status: a.status
    }));
    rows.forEach((row) => {
      if (!row.owner && row.stage === "待领取") row.stage = isMgr() ? "待分配" : "待领取";
      if (row.owner && row.stage === "待分配") row.stage = "待领取";
    });
    return rows;
  }

  function visibleTasks() {
    const me = user();
    let rows = collectTasks();
    if (!isMgr()) {
      rows = rows.filter((r) => r.owner === me.name || (!r.owner && r.role === me.role));
    }
    return rows;
  }

  function collectAlerts() {
    const s = state();
    const rows = [];
    (s.exceptions || []).forEach((e) => rows.push({
      id: e.id, type: e.type || "出库作业异常", ref: e.ref, wh: e.wh || s.currentWh,
      time: e.time || "2026-12-23", level: "高", status: e.status, href: "#/f/WMS-1001", owner: ""
    }));
    (s.defects || []).forEach((e) => rows.push({
      id: e.id, type: "库存异常", ref: e.sku, wh: e.wh || "WH755",
      time: "2026-12-10", level: "中", status: e.status, href: "#/f/WMS-1003", owner: ""
    }));
    (s.transferDiffs || []).forEach((e) => rows.push({
      id: e.id, type: "调拨收货差异", ref: e.transferId || e.id, wh: e.wh || e.to,
      time: (e.time || "").slice(0, 10) || todayText(), level: "中", status: e.status || "待处理", href: "#/f/WMS-2401", owner: ""
    }));
    (s.counts || []).filter((c) => inScope(c.wh) && (c.lines || []).some((l) => Number(l.diff))).forEach((c) => rows.push({
      id: "DF-" + c.id, type: "库存盘点差异", ref: c.id, wh: c.wh,
      time: (c.endAt || "").slice(0, 10) || todayText(), level: "中", status: c.status, href: "#/f/WMS-2507", owner: c.counter || ""
    }));
    (s.safety || []).forEach((row) => {
      if (!inScope(row.wh)) return;
      const avail = WMS.stockSummary(s, row.wh).available;
      if (avail < row.min) rows.push({
        id: "SF-" + row.wh + "-" + row.sku, type: "库存异常", ref: row.sku, wh: row.wh,
        time: todayText(), level: "中", status: "预警", href: "#/f/WMS-2501", owner: ""
      });
    });
    return rows.filter((r) => inScope(r.wh) && (isMgr() || mineAlert(r)));
  }
  function mineAlert(row) {
    const me = user();
    if (row.owner) return row.owner === me.name;
    const type = String(row.type || "");
    if (me.role === "收货员") return /收货|调拨/.test(type);
    if (me.role === "QC") return /质检|不合格|IQC|DG/.test(type);
    if (me.role === "上架员") return /上架|盘点/.test(type);
    if (me.role === "拣货员" || me.role === "打包员") return /出库/.test(type);
    if (me.role === "贴标员") return /库存|出库|DG/.test(type);
    return false;
  }

  function kpiCards() {
    const tasks = visibleTasks();
    const alerts = collectAlerts().filter((a) => a.status !== "已完成" && a.status !== "已关闭");
    if (isMgr()) {
      return [
        ["今日待处理任务", tasks.filter((t) => t.stage === "待分配" || t.stage === "待领取").length, "pending"],
        ["今日进行中任务", tasks.filter((t) => t.stage === "进行中").length, "doing"],
        ["今日已完成任务", tasks.filter((t) => t.stage === "已完成").length, "done"],
        ["异常待处理任务", alerts.length, "alert"]
      ];
    }
    return [
      ["我的待领取任务", tasks.filter((t) => t.stage === "待领取" || t.stage === "待分配").length, "claim"],
      ["我的进行中任务", tasks.filter((t) => t.stage === "进行中").length, "doing"],
      ["今日已完成任务", tasks.filter((t) => t.stage === "已完成").length, "done"],
      ["我的异常任务", alerts.length, "alert"]
    ];
  }

  function progressRows() {
    const s = state();
    const pack = (type, list, done, doing, pending) => {
      const total = list.length;
      const doneN = list.filter(done).length;
      const doingN = list.filter(doing).length;
      const waitN = list.filter(pending).length;
      return { type, total, done: doneN, doing: doingN, pending: waitN, pct: total ? Math.round(doneN / total * 100) : 0 };
    };
    const asns = (s.asns || []).filter((a) => inScope(a.wh) && a.status !== "已关闭");
    const mine = (rows, role) => isMgr() ? rows : (user().role === role ? rows : []);
    return [
      pack("采购入库", mine(asns, "收货员"), (a) => a.status === "已完成", (a) => /待IQC|待收货/.test(a.status), (a) => a.status === "待到货"),
      pack("生产入库", mine((s.fgIns || []).filter((a) => inScope(a.wh)), "上架员"), (a) => a.status === "已完成", () => false, (a) => a.status === "待入库"),
      pack("生产领料", mine((s.prodOuts || []).filter((a) => inScope(a.wh)), "贴标员"), (a) => a.status === "已出库", () => false, (a) => a.status === "待出库"),
      pack("贴标工单", mine(s.labelOrders || [], "贴标员"), (a) => a.status === "已完成", (a) => a.status !== "待接收" && a.status !== "已完成", (a) => a.status === "待接收"),
      pack("销售出库", mine([].concat(s.b2b || [], s.b2d || [], s.fba || []).filter((a) => inScope(a.wh) && a.status !== "已取消"), "拣货员"), (a) => a.status === "已出库", (a) => a.status !== "已出库" && a.status !== "待拣货" && a.status !== "待组波" && a.status !== "待贴标", (a) => /待拣货|待组波|待贴标/.test(a.status)),
      pack("上架作业", mine(asns.filter((a) => a.status === "待上架" || a.status === "已完成"), "上架员"), (a) => a.status === "已完成", () => false, (a) => a.status === "待上架"),
      pack("调拨出库", mine((s.transfers || []).filter((a) => inScope(a.from)), "拣货员"), (a) => a.status === "已完成" || a.status === "在途" || a.status === "待签收", () => false, (a) => a.status === "待出库"),
      pack("调拨入库", mine((s.transfers || []).filter((a) => inScope(a.to)), "收货员"), (a) => a.status === "已完成", (a) => a.status === "在途", (a) => a.status === "待签收"),
      pack("库存盘点", mine((s.counts || []).filter((a) => inScope(a.wh)), "上架员"), (a) => /已完成|已生成调整/.test(a.status), (a) => /待复盘|待审批/.test(a.status), (a) => a.status === "待盲盘")
    ];
  }

  function barcodeOf(sku) { return String(sku || ""); }
  function barcodeKeys(sku) { return [String(sku || ""), "CS-" + String(sku || "")]; }
  function findProducts(q) {
    const text = String(q || "").trim().toLowerCase();
    if (!text) return [];
    return (state().products || []).filter((p) => (p.sku + p.name + barcodeKeys(p.sku).join("")).toLowerCase().includes(text));
  }
  function schemeOf(sku) {
    return (state().schemes || []).find((s) => s.sku === sku && s.status === "已生效" && s.isDefault !== false)
      || (state().schemes || []).find((s) => s.sku === sku && s.status === "已生效");
  }

  function skuResultHtml() {
    const hits = findProducts(uiState.skuQ);
    if (!uiState.skuQ) return `<p class="muted">输入 SKU、产品名称或产品条码后查询。</p>`;
    if (!hits.length) return ui().emptyHtml("没有匹配的产品", "请核对 SKU、名称或条码后再查询。");
    const p = hits.find((x) => x.sku === uiState.skuHit) || hits[0];
    const sch = schemeOf(p.sku);
    const dg = (state().dg || []).find((d) => d.sku === p.sku);
    const inv = (state().inventory || []).filter((r) => r.sku === p.sku);
    const byWh = {};
    inv.forEach((r) => {
      byWh[r.wh] = byWh[r.wh] || { qty: 0, cells: [] };
      if (r.status !== "in_transit") byWh[r.wh].qty += r.qty;
      byWh[r.wh].cells.push(r);
    });
    return `
      ${hits.length > 1 ? `<div class="home-hit-list">${hits.map((x) => `<button type="button" class="btn secondary" data-sku-hit="${esc(x.sku)}">${esc(x.sku)}</button>`).join("")}</div>` : ""}
      <div class="kv-grid">
        <div><span>SKU</span><b class="mono">${esc(p.sku)}</b></div>
        <div><span>产品名称</span><b>${esc(p.name)}</b></div>
        <div><span>产品条码</span><b class="mono">${esc(barcodeOf(p.sku))}</b></div>
        <div><span>规格尺寸</span><b>${esc(p.l)}×${esc(p.w)}×${esc(p.h)} mm · ${esc(p.netG)} g</b></div>
        <div><span>包装方案</span><b>${esc(sch ? sch.id : "未配置")}</b></div>
        <div><span>DG 属性</span><b>${esc(dg ? ((dg.un || "非危") + " " + (dg.label || "")) : (p.un || "—"))}</b></div>
      </div>
      ${sch ? `<div class="home-layers"><div><span>产品包装</span><b class="mono">${esc(sch.l1)}</b></div><div><span>外包装 × ${esc(sch.n)}</span><b class="mono">${esc(sch.l2)}</b></div><div><span>运输箱 × ${esc(sch.m)}</span><b class="mono">${esc(sch.l3)}</b></div></div>` : `<p class="muted">该SKU还没有已生效包装方案。</p>`}
      <div class="table-wrap"><table><thead><tr><th>仓库</th><th>库位</th><th>批次</th><th>状态</th><th class="num">数量</th></tr></thead>
      <tbody>${inv.map((r) => `<tr><td>${esc(whName(r.wh))}</td><td class="mono">${esc(r.cell)}</td><td class="mono">${esc(r.batch)}</td><td>${esc((WMS.STATUS && WMS.STATUS[r.status]) || r.status)}</td><td class="num">${r.qty}</td></tr>`).join("") || `<tr><td colspan="5">${ui().emptyHtml("没有库存", "当前没有该SKU库存行。")}</td></tr>`}</tbody></table></div>
      <div class="btn-row">
        <a class="btn secondary" href="#/f/WMS-1603">产品详情</a>
        <a class="btn secondary" href="#/f/WMS-0405">包装查询</a>
        <a class="btn secondary" href="#/f/WMS-2502">库存详情</a>
      </div>`;
  }

  function saveShortcutIds(ids) {
    const saved = readJson(SHORT_KEY, {});
    saved[user().id] = ids.slice();
    writeJson(SHORT_KEY, saved);
  }
  const TRASH_ICO = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 4.4h9.6M6.3 4.4V3.3h3.4v1.1M5.1 4.4l.45 8.3h4.9l.45-8.3M7 6.6v4.2M9 6.6v4.2"/></svg>`;
  const SET_ICO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const SHORT_ICO = {
    pack: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 5.2 8 2.6l5.4 2.6v6.2L8 14 2.6 11.4z"/><path d="M2.6 5.2 8 7.8l5.4-2.6M8 7.8V14"/></svg>`,
    sku: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3.2v9.6M4.6 3.2v9.6M6 3.2v9.6M7.8 3.2v9.6M9.4 3.2v9.6M11 3.2v9.6M13 3.2v9.6"/></svg>`,
    asn: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.6" y="3.4" width="10.8" height="10.2" rx="1.2"/><path d="M2.6 6.4h10.8M5.6 2.4v2M10.4 2.4v2"/></svg>`,
    recv: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 9.6v3.4h10.8V9.6"/><path d="M8 2.6v7M5.6 7.2 8 9.6l2.4-2.4"/></svg>`,
    put: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 13.2h10.8M3.6 13.2V9.4h8.8v3.8"/><path d="M8 8.6V3.2M5.8 5.2 8 3.2l2.2 2"/></svg>`,
    issue: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.4" y="4.2" width="7.6" height="8.4" rx="1"/><path d="M10.4 8.4h3.4M12.2 6.8 13.8 8.4 12.2 10"/></svg>`,
    fgin: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.6 6.2 8 3.4l5.4 2.8v6.4L8 13.6 2.6 10.6z"/><path d="M8 7.2v4.2M6 9.3h4"/></svg>`,
    review: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2.6" width="10" height="10.8" rx="1.2"/><path d="M5.4 8.1 7.1 9.8 10.8 6"/></svg>`,
    trout: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.8" y="4.4" width="5" height="7.2" rx=".8"/><rect x="9.2" y="4.4" width="5" height="7.2" rx=".8"/><path d="M7.1 8h1.8M8.1 6.6 9.4 8 8.1 9.4"/></svg>`,
    trin: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.4 7.2 8 3.2l5.6 4V13.2H2.4z"/><path d="M6.1 10.1 7.5 11.5 10.2 8.6"/></svg>`,
    stock: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.6" y="8.4" width="10.8" height="4.8" rx=".8"/><rect x="3.8" y="3.2" width="8.4" height="4.8" rx=".8"/></svg>`,
    count: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.6" y="3" width="8.8" height="10.6" rx="1.2"/><path d="M6.2 3V2.2h3.6V3M6.2 7h3.6M6.2 9.6h3.6"/></svg>`,
    adjust: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.8 4.6h10.4M2.8 8h10.4M2.8 11.4h10.4"/><circle cx="6" cy="4.6" r="1.3"/><circle cx="10.2" cy="8" r="1.3"/><circle cx="7.2" cy="11.4" r="1.3"/></svg>`,
    print: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.6 6.2V3h6.8v3.2"/><rect x="2.8" y="6.2" width="10.4" height="5.2" rx="1"/><path d="M5.2 11.4h5.6V14H5.2z"/></svg>`,
    alert: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.6 14.2 13.4H1.8z"/><path d="M8 6.4v3.4M8 11.6h.01"/></svg>`
  };
  function shortcutHtml() {
    const items = userShortcuts();
    return `<section class="panel home-block">
      <div class="home-block-hd"><h2>快捷入口</h2><button type="button" class="home-set-btn" id="homeCfgOpen" aria-label="设置" title="设置">${SET_ICO}</button></div>
      ${items.length ? `<div class="home-short-grid">${items.map((x) => `
        <div class="home-short">
          <a href="${esc(x.href)}" title="${esc(x.name)}" ${x.id === "sku" ? 'data-home-sku="1"' : ""} ${x.id === "alert" ? 'data-home-alert="1"' : ""}>
            <span class="home-mark">${SHORT_ICO[x.id] || ""}</span>
            <b>${esc(x.name)}</b>
          </a>
          <button type="button" class="home-short-del" data-short-del="${esc(x.id)}" aria-label="从快捷入口删除${esc(x.name)}" title="删除">${TRASH_ICO}</button>
        </div>`).join("")}</div>` : `<p class="muted">还没有快捷入口，可点设置添加。</p>`}
    </section>`;
  }

  function taskRowsHtml() {
    let rows = visibleTasks();
    const tab = uiState.taskTab;
    if (tab === "assign") rows = rows.filter((r) => r.stage === "待分配");
    else if (tab === "claim") rows = rows.filter((r) => r.stage === "待领取");
    else if (tab === "doing") rows = rows.filter((r) => r.stage === "进行中");
    else if (tab === "alert") rows = rows.filter((r) => r.status === "异常" || /差异|不合格/.test(r.status));
    else if (tab === "pending") rows = rows.filter((r) => r.stage === "待分配" || r.stage === "待领取");
    else if (tab === "done") rows = rows.filter((r) => r.stage === "已完成");
    rows = rows.slice().sort((a, b) => Number(b.urgent) - Number(a.urgent) || String(a.created).localeCompare(String(b.created)));
    return rows.map((r) => {
      const actions = [linkBtn("查看详情", `data-home-task="${esc(r.id)}"`)];
      if (isMgr()) actions.push(linkBtn(r.owner ? "调整负责人" : "分配人员", `data-home-assign="${esc(r.id)}"`));
      else {
        if (r.stage === "待领取" || r.stage === "待分配") actions.push(linkBtn("开始作业", `data-home-go="${esc(r.href)}"`));
        if (r.stage === "进行中") actions.push(linkBtn("继续作业", `data-home-go="${esc(r.href)}"`));
        actions.push(linkBtn("提交结果", `data-home-go="${esc(r.href)}"`));
        actions.push(linkBtn("反馈异常", `data-home-alert="1"`, true));
      }
      return `<tr>
        <td class="mono">${esc(r.id)}</td><td>${esc(r.type)}</td><td class="mono"><a class="linkish" href="${esc(r.href)}">${esc(r.no)}</a></td>
        <td>${esc(whName(r.wh))}</td><td>${esc(r.zone)}</td><td class="num">${esc(r.qty === "" ? "—" : r.qty)}</td>
        <td>${esc(r.owner || "—")}</td><td>${esc(r.created)}</td><td>${statusTag(r.stage)}</td>
        <td class="col-ops">${kit().ops(actions)}</td></tr>`;
    }).join("") || `<tr><td colspan="10">${ui().emptyHtml("没有任务", "当前筛选条件下没有待办。")}</td></tr>`;
  }

  function alertRowsHtml() {
    const rows = collectAlerts();
    return rows.map((r) => `<tr>
      <td class="mono">${esc(r.id)}</td><td>${esc(r.type)}</td><td class="mono">${esc(r.ref)}</td>
      <td>${esc(whName(r.wh))}</td><td>${esc(r.time)}</td><td>${statusTag(r.level)}</td><td>${statusTag(r.status)}</td>
      <td class="col-ops">${kit().ops([linkBtn(isMgr() ? "处理" : "反馈", `data-home-go="${esc(r.href)}"`)])}</td>
    </tr>`).join("") || `<tr><td colspan="8">${ui().emptyHtml("没有异常", "当前仓库没有待关注异常。")}</td></tr>`;
  }

  function staffHtml() {
    const tasks = collectTasks();
    const rows = (state().users || []).filter((u) => u.role !== "主管" && (homeAll() || u.wh === state().currentWh || !u.wh)).map((u) => {
      const mine = tasks.filter((t) => t.owner === u.name || (!t.owner && t.role === u.role));
      const doing = mine.filter((t) => t.stage === "进行中").length;
      return `<tr>
        <td>${esc(u.name)}</td><td>${esc(u.role)}</td>
        <td class="num">${mine.filter((t) => t.stage === "待分配" || t.stage === "待领取").length}</td>
        <td class="num">${doing}</td>
        <td class="num">${mine.filter((t) => t.stage === "已完成").length}</td>
        <td>${doing ? "作业中" : "空闲"}</td>
        <td class="col-ops">${kit().ops([linkBtn("任务详情", `data-home-staff="${esc(u.name)}"`)])}</td>
      </tr>`;
    }).join("");
    return `<section class="list-card home-block">
      <div class="home-block-hd pad"><h2>人员作业情况</h2></div>
      <div class="table-wrap"><table><thead><tr>${["员工姓名", "所属岗位", "待处理任务数", "进行中任务数", "今日完成任务数", "当前作业状态", "操作"].map((h) => `<th${/数/.test(h) ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows || `<tr><td colspan="7">${ui().emptyHtml("没有人员", "当前仓库没有可展示的作业人员。")}</td></tr>`}</tbody></table></div>
    </section>`;
  }

  function stockHtml() {
    const s = state();
    const dim = uiState.stockDim;
    const cards = (s.warehouses || []).map((w) => {
      const sum = WMS.stockSummary(s, w.code);
      const rows = (s.inventory || []).filter((r) => r.wh === w.code && r.qty > 0);
      const skuOf = (status) => new Set(rows.filter((r) => !status || r.status === status).map((r) => r.sku)).size;
      const cartonN = (s.cartons || []).filter((c) => c.wh === w.code).length;
      const pick = (n, status) => dim === "sku" ? skuOf(status) : dim === "carton" ? cartonN : n;
      return `<a class="metric" href="#/f/WMS-2501">
        <div class="k">${esc(w.name)}</div>
        <div class="v">${pick(sum.onHand)}</div>
        <div class="hint">在库 · 可用 ${pick(sum.available, "available")} · 待检 ${pick(sum.qc, "qc_hold")} · 待上架 ${pick(sum.pending, "pending_putaway")}</div>
        <div class="muted">冻结 ${pick(sum.frozen, "frozen")} · 不良 ${pick(sum.defective, "defective")} · 在途 ${pick(sum.transit, "in_transit")}</div>
      </a>`;
    }).join("");
    return `<section class="panel home-block">
      <div class="home-block-hd"><h2>多仓库存概况</h2>
        <div class="tabs home-inline-tabs">${[["qty", "库存数量"], ["sku", "SKU 数量"], ["carton", "箱数"]].map(([k, n]) => `<button type="button" class="tab ${dim === k ? "active" : ""}" data-stock-dim="${k}">${n}</button>`).join("")}</div>
      </div>
      <div class="grid home-wh-grid">${cards}</div>
    </section>`;
  }

  function modalHtml() {
    if (uiState.modal === "task" || uiState.modal === "assign") {
      const task = collectTasks().find((t) => t.id === uiState.taskId);
      if (!task) return "";
      if (uiState.modal === "assign") {
        return kit().modal({
          maskId: "appModalMask", size: "form", kind: "form", title: task.owner ? "调整任务负责人" : "分配作业人员",
          body: `<div class="form-grid">${kit().select("homeOwner", "作业人员", task.owner || "", (state().users || []).filter((u) => u.role !== "主管").map((u) => ({ value: u.name, label: u.name + " · " + u.role })), true)}</div>`,
          footer: `<button type="button" class="btn secondary" id="homeModalClose">取消</button><button type="button" class="btn" id="homeAssignSave">保存</button>`
        });
      }
      return kit().modal({
        maskId: "appModalMask", size: "detail", kind: "detail", title: "任务详情",
        body: `<div class="kv-grid">
          <div><span>任务编号</span><b class="mono">${esc(task.id)}</b></div>
          <div><span>任务类型</span><b>${esc(task.type)}</b></div>
          <div><span>关联业务单号</span><b class="mono">${esc(task.no)}</b></div>
          <div><span>所属仓库</span><b>${esc(whName(task.wh))}</b></div>
          <div><span>作业区域</span><b>${esc(task.zone)}</b></div>
          <div><span>作业数量</span><b>${esc(task.qty === "" ? "—" : task.qty)}</b></div>
          <div><span>任务负责人</span><b>${esc(task.owner || "—")}</b></div>
          <div><span>当前状态</span><b>${esc(task.stage)}</b></div>
        </div>`,
        footer: `<button type="button" class="btn secondary" id="homeModalClose">关闭</button><a class="btn" href="${esc(task.href)}">进入业务页</a>`
      });
    }
    if (uiState.modal === "cfg") {
      const ids = uiState.cfgIds;
      return kit().modal({
        maskId: "appModalMask", size: "wide", kind: "form", title: "调整快捷入口",
        body: `<p class="muted">勾选要显示的入口，并用上移、下移调整顺序。</p>
          <div class="home-cfg-list">${ids.map((id, i) => {
            const item = SHORTCUTS.find((x) => x.id === id) || { name: id };
            return `<div class="home-cfg-row">${kit().check({ id: "cfg-" + id, checked: true, label: item.name })}<span>${esc(item.name)}</span>
              <button type="button" class="btn secondary" data-cfg-up="${esc(id)}" ${i === 0 ? "disabled" : ""}>上移</button>
              <button type="button" class="btn secondary" data-cfg-down="${esc(id)}" ${i === ids.length - 1 ? "disabled" : ""}>下移</button>
              <button type="button" class="btn secondary" data-cfg-hide="${esc(id)}">隐藏</button></div>`;
          }).join("")}</div>
          <div class="section-title">可添加</div>
          <div class="home-cfg-list">${SHORTCUTS.filter((x) => ids.indexOf(x.id) < 0 && (isMgr() || roleDefaults(user().role).indexOf(x.id) >= 0)).map((x) => `<div class="home-cfg-row"><span>${esc(x.name)}</span><button type="button" class="btn secondary" data-cfg-show="${esc(x.id)}">显示</button></div>`).join("") || `<p class="muted">没有可添加的入口。</p>`}</div>
          ${isMgr() ? `<div class="home-role-default">${kit().check({ id: "homeCfgRole", checked: uiState.cfgRole, label: "同时保存为当前岗位默认入口" })}<span>同时保存为当前岗位默认入口</span></div>` : ""}`,
        footer: `<button type="button" class="btn secondary" id="homeModalClose">取消</button><button type="button" class="btn" id="homeCfgSave">保存</button>`
      });
    }
    return "";
  }

  function page() {
    const kpis = kpiCards();
    const tabs = isMgr()
      ? [["all", "全部任务"], ["pending", "待处理"], ["assign", "待分配"], ["claim", "待领取"], ["doing", "进行中"], ["done", "已完成"], ["alert", "异常任务"]]
      : [["all", "全部任务"], ["claim", "待领取"], ["doing", "进行中"], ["done", "已完成"], ["alert", "异常任务"]];
    return ui().layout("仓库运营工作台", "", `
      <div class="home-block-hd"><h2>今日作业概况</h2></div>
      <div class="grid home-kpis">${kpis.map(([k, v, key]) => `<button type="button" class="metric" data-home-kpi="${key}"><div class="k">${esc(k)}</div><div class="v">${v}</div><div class="hint">${key === "alert" ? "查看异常预警" : "进入任务列表"}</div></button>`).join("")}</div>
      ${shortcutHtml()}
      <section class="panel home-block" id="homeSku">
        <div class="home-block-hd"><h2>SKU快速查询</h2></div>
        <div class="toolbar home-sku-bar">
          <input id="homeSkuQ" value="${esc(uiState.skuQ)}" placeholder="SKU编码 / 产品名称 / 产品条码" />
          <button type="button" class="btn" id="homeSkuGo">查询</button>
        </div>
        <div class="home-sku-result">${skuResultHtml()}</div>
      </section>
      <section class="panel home-block">
        <div class="home-block-hd"><h2>${isMgr() ? "今日作业进度" : "我的作业进度"}</h2></div>
        <p class="muted">统计采购入库、贴标、生产入库、销售出库、调拨和盘点。点击待办可进入对应作业页。</p>
        <div class="home-progress">${progressRows().map((r) => `<div class="home-progress-row">
          <div class="home-progress-name">${esc(r.type)}</div>
          <div class="home-bar"><i style="width:${r.pct}%"></i></div>
          <div class="home-progress-num">完成 ${r.done} / ${r.total} · 进行中 ${r.doing} · 待处理 ${r.pending}</div>
        </div>`).join("")}</div>
      </section>
      <section class="list-card home-block" id="homeTasks">
        <div class="home-block-hd pad"><h2>${isMgr() ? "待办任务中心" : "我的任务"}</h2></div>
        <div class="tabs">${tabs.map(([k, n]) => `<button type="button" class="tab ${uiState.taskTab === k ? "active" : ""}" data-home-tab="${k}">${n}</button>`).join("")}</div>
        <div class="table-wrap"><table><thead><tr>${["任务编号", "任务类型", "关联业务单号", "所属仓库", "作业区域", "作业数量", "任务负责人", "创建时间", "当前状态", "操作"].map((h) => `<th${h === "作业数量" ? ' class="num"' : ""}>${h}</th>`).join("")}</tr></thead>
        <tbody>${taskRowsHtml()}</tbody></table></div>
      </section>
      <section class="list-card home-block" id="homeAlerts">
        <div class="home-block-hd pad"><h2>${isMgr() ? "异常预警中心" : "我的异常"}</h2></div>
        <div class="table-wrap"><table><thead><tr>${["异常编号", "异常类型", "关联业务单据", "所属仓库", "发生时间", "异常等级", "处理状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${alertRowsHtml()}</tbody></table></div>
      </section>
      ${isMgr() ? staffHtml() : ""}
      ${isMgr() || roleDefaults(user().role).indexOf("stock") >= 0 ? stockHtml() : ""}
      ${modalHtml()}
    `);
  }

  function rerender() {
    if (window.WMS_HOME_RENDER) window.WMS_HOME_RENDER();
  }
  function closeModal() { uiState.modal = ""; uiState.taskId = ""; rerender(); }

  function bind() {
    const skuGo = document.getElementById("homeSkuGo");
    const skuQ = document.getElementById("homeSkuQ");
    const runSku = () => {
      uiState.skuQ = skuQ ? skuQ.value.trim() : "";
      const hits = findProducts(uiState.skuQ);
      uiState.skuHit = hits[0] ? hits[0].sku : "";
      rerender();
    };
    if (skuGo) skuGo.onclick = runSku;
    if (skuQ) skuQ.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); runSku(); } };
    document.querySelectorAll("[data-sku-hit]").forEach((btn) => {
      btn.onclick = () => { uiState.skuHit = btn.dataset.skuHit; rerender(); };
    });
    document.querySelectorAll("[data-home-sku]").forEach((a) => {
      a.onclick = (e) => { e.preventDefault(); const box = document.getElementById("homeSkuQ"); if (box) box.focus(); };
    });
    document.querySelectorAll("[data-home-alert]").forEach((el) => {
      el.onclick = (e) => {
        e.preventDefault();
        const alertEl = document.getElementById("homeAlerts");
        if (alertEl) alertEl.scrollIntoView({ block: "start" });
      };
    });
    document.querySelectorAll("[data-home-kpi]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.homeKpi;
        if (key === "alert") {
          rerender();
          const alertEl = document.getElementById("homeAlerts");
          if (alertEl) alertEl.scrollIntoView({ block: "start" });
          return;
        }
        uiState.taskTab = key === "doing" ? "doing" : key === "done" ? "done" : (isMgr() ? "pending" : "claim");
        rerender();
        const el = document.getElementById("homeTasks");
        if (el) el.scrollIntoView({ block: "start" });
      };
    });
    document.querySelectorAll("[data-home-tab]").forEach((btn) => {
      btn.onclick = () => { uiState.taskTab = btn.dataset.homeTab; rerender(); };
    });
    document.querySelectorAll("[data-stock-dim]").forEach((btn) => {
      btn.onclick = () => { uiState.stockDim = btn.dataset.stockDim; rerender(); };
    });
    document.querySelectorAll("[data-home-task]").forEach((btn) => {
      btn.onclick = () => { uiState.modal = "task"; uiState.taskId = btn.dataset.homeTask; rerender(); };
    });
    document.querySelectorAll("[data-home-assign]").forEach((btn) => {
      btn.onclick = () => { uiState.modal = "assign"; uiState.taskId = btn.dataset.homeAssign; rerender(); };
    });
    document.querySelectorAll("[data-home-go]").forEach((btn) => {
      btn.onclick = () => { location.hash = btn.dataset.homeGo; };
    });
    document.querySelectorAll("[data-home-staff]").forEach((btn) => {
      btn.onclick = () => { uiState.taskTab = "all"; rerender(); const el = document.getElementById("homeTasks"); if (el) el.scrollIntoView({ block: "start" }); };
    });
    document.querySelectorAll("[data-short-del]").forEach((btn) => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        saveShortcutIds(userShortcuts().map((x) => x.id).filter((id) => id !== btn.dataset.shortDel));
        if (window.WMS_HOME_FLASH) window.WMS_HOME_FLASH("已从快捷入口移除");
        else rerender();
      };
    });
    const cfgOpen = document.getElementById("homeCfgOpen");
    if (cfgOpen) cfgOpen.onclick = () => { uiState.modal = "cfg"; uiState.cfgIds = userShortcuts().map((x) => x.id); uiState.cfgRole = false; rerender(); };
    document.querySelectorAll("[data-cfg-up]").forEach((btn) => {
      btn.onclick = () => {
        const i = uiState.cfgIds.indexOf(btn.dataset.cfgUp);
        if (i > 0) { const t = uiState.cfgIds[i - 1]; uiState.cfgIds[i - 1] = uiState.cfgIds[i]; uiState.cfgIds[i] = t; rerender(); }
      };
    });
    document.querySelectorAll("[data-cfg-down]").forEach((btn) => {
      btn.onclick = () => {
        const i = uiState.cfgIds.indexOf(btn.dataset.cfgDown);
        if (i >= 0 && i < uiState.cfgIds.length - 1) { const t = uiState.cfgIds[i + 1]; uiState.cfgIds[i + 1] = uiState.cfgIds[i]; uiState.cfgIds[i] = t; rerender(); }
      };
    });
    document.querySelectorAll("[data-cfg-hide]").forEach((btn) => {
      btn.onclick = () => { uiState.cfgIds = uiState.cfgIds.filter((id) => id !== btn.dataset.cfgHide); rerender(); };
    });
    document.querySelectorAll("[data-cfg-show]").forEach((btn) => {
      btn.onclick = () => { uiState.cfgIds.push(btn.dataset.cfgShow); rerender(); };
    });
    const cfgSave = document.getElementById("homeCfgSave");
    if (cfgSave) cfgSave.onclick = () => {
      saveShortcutIds(uiState.cfgIds);
      const roleBox = document.getElementById("homeCfgRole");
      if (isMgr() && roleBox && roleBox.checked) {
        const roles = readJson(ROLE_KEY, {});
        roles[user().role] = uiState.cfgIds.slice();
        writeJson(ROLE_KEY, roles);
      }
      uiState.modal = "";
      if (window.WMS_HOME_FLASH) window.WMS_HOME_FLASH("快捷入口已保存");
      else rerender();
    };
    const assignSave = document.getElementById("homeAssignSave");
    if (assignSave) assignSave.onclick = () => {
      const sel = document.getElementById("homeOwner");
      const name = sel ? sel.value : "";
      if (!name) { if (window.WMS_HOME_FLASH) window.WMS_HOME_FLASH("请选择作业人员", true); return; }
      const map = assigns();
      map[uiState.taskId] = name;
      writeJson(ASSIGN_KEY, map);
      uiState.modal = "";
      if (window.WMS_HOME_FLASH) window.WMS_HOME_FLASH("已分配给 " + name);
      else rerender();
    };
    const closeBtn = document.getElementById("homeModalClose");
    if (closeBtn) closeBtn.onclick = closeModal;
    if (kit() && kit().bindModal && uiState.modal) {
      kit().bindModal({ maskId: "appModalMask", kind: uiState.modal === "task" ? "detail" : "form", onClose: closeModal, onMask: closeModal });
    }
    if (kit() && kit().syncOpen) kit().syncOpen();
    if (kit() && kit().bindOpsMore) kit().bindOpsMore();
  }

  function resetView() {
    uiState.modal = "";
    uiState.taskId = "";
  }

  window.WMS_HOME = { page, bind, resetView, isHome: (hash) => !hash || hash === "#/home" || hash === "#/f/WMS-2001" };
})();
