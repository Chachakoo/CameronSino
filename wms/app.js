(function () {
  const routes = [
    ["工作台", [["#/home", "作业看板"], ["#/coverage", "阶段范围"]]],
    ["基础数据", [["#/warehouses", "仓库"], ["#/locations", "库区库位"], ["#/products", "产品档案"], ["#/dg", "DG属性"], ["#/oem", "客户标规则"], ["#/barcodes", "条码规则"]]],
    ["包装匹配", [["#/materials", "包材库"], ["#/schemes", "包装方案"], ["#/scan", "扫码查包装"]]],
    ["入库", [["#/asn", "到货预约"], ["#/inbound", "入库单"], ["#/opening", "期初导入"]]],
    ["库存", [["#/inventory", "多维库存"], ["#/ledger", "库存流水"], ["#/adjust", "库存调整"]]],
    ["审计", [["#/audit", "操作日志"]]]
  ];

  let state = WMS.load();
  let flash = null;

  const $ = (sel, root) => (root || document).querySelector(sel);
  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function whName(code) {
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
      flash = { text: err.message, err: true };
      render();
    }
  }

  function layout(title, lead, body) {
    const user = WMS.user(state);
    const hash = location.hash || "#/home";
    const nav = routes.map(([group, items]) => `
      <div class="nav-group"><h3>${group}</h3>
        ${items.map(([href, label]) => `<a href="${href}" class="${hash === href ? "active" : ""}">${label}</a>`).join("")}
      </div>`).join("");
    return `
      <div class="app">
        <aside class="side">
          <div class="brand">CS WMS<small>第一阶段原型 · 示例数据</small></div>
          <nav class="nav">${nav}</nav>
        </aside>
        <div class="main">
          <header class="top">
            <div>
              <strong>${esc(title)}</strong>
              <div class="muted">${esc(whName(state.currentWh))} · ${esc(user.name)}</div>
            </div>
            <div class="who">
              <select id="wh">${state.warehouses.map((w) => `<option value="${w.code}" ${w.code === state.currentWh ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>
              <select id="user">${state.users.map((u) => `<option value="${u.id}" ${u.id === state.currentUserId ? "selected" : ""}>${esc(u.name)} · ${esc(u.role)}</option>`).join("")}</select>
              <button class="btn secondary" id="reset">恢复示例数据</button>
            </div>
          </header>
          <main class="content">
            <h1>${esc(title)}</h1>
            <p class="lead">${lead}</p>
            ${flash ? `<div class="flash ${flash.err ? "err" : ""}">${esc(flash.text)}</div>` : ""}
            ${body}
          </main>
        </div>
      </div>`;
  }

  function table(headers, rows) {
    return `<table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="${headers.length}" class="muted">没有记录</td></tr>`}</tbody></table>`;
  }

  function home() {
    const wh = state.currentWh;
    const count = (status) => state.asns.filter((a) => a.wh === wh && a.status === status).length;
    const sum = WMS.stockSummary(state, wh);
    const cards = [
      ["待到货", count("待到货"), "#/asn"],
      ["待IQC", count("待IQC"), "#/asn"],
      ["待上架", count("待上架"), "#/asn"],
      ["待审批调整", state.adjustments.filter((a) => a.status === "待审批").length, "#/adjust"],
      ["可用库存", sum.available, "#/inventory"],
      ["待检 / 待上架", sum.qc + sum.pending, "#/inventory"]
    ];
    return layout("作业看板", "点击数字进入对应列表。贴标、出库、调拨待办在后续阶段接入。", `
      <div class="note">当前是可操作原型，数据保存在本机浏览器。仓库、型号和库存都是示例，不是生产 ERP 账。波兰仓编码尚未定稿，暂用 WH-PL。</div>
      <div class="grid cards">${cards.map(([k, v, href]) => `<a class="card" href="${href}" style="text-decoration:none;color:inherit"><div class="k">${k}</div><div class="v">${v}</div></a>`).join("")}</div>
      <div class="card" style="margin-top:12px">
        <div class="k">本仓库存口径</div>
        <p>在库 ${sum.onHand} · 可用 ${sum.available} · 锁定 ${sum.locked} · 冻结 ${sum.frozen} · 待检 ${sum.qc} · 待上架 ${sum.pending} · 不良 ${sum.defective} · 在途 ${sum.transit}</p>
        <p class="muted">可用量只统计已上架且未锁定、未冻结的数量。收货后、上架前的数量不可用。</p>
      </div>`);
  }

  function warehouses() {
    return layout("仓库", "8 个仓库，含新建波兰仓。EU 仓标记为后续 DPP 强校验范围。", table(
      ["编码", "名称", "国家", "时区", "EU", "PMC贴标", "地址", "启用模块"],
      state.warehouses.map((w) => `<tr><td>${esc(w.code)}${w.provisionalCode ? " " + tag("暂定编码", "warn") : ""}</td><td>${esc(w.name)}</td><td>${esc(w.country)}</td><td>${esc(w.tz)}</td><td>${w.eu ? "是" : "否"}</td><td>${w.pmc ? "是" : "否"}</td><td>${esc(w.address)}</td><td>${esc(w.modules)}</td></tr>`)
    ));
  }

  function locations() {
    const wh = state.currentWh;
    const zones = state.zones.filter((z) => z.wh === wh);
    const locs = state.locations.filter((l) => l.wh === wh);
    return layout("库区库位", "库位沿用货架-层-格。美国仓和波兰仓已补示例库位。打印只生成预览，不连接标签机。", `
      <div class="toolbar no-print"><button class="btn" id="printLoc">打印当前仓库位码</button></div>
      <h2>库区</h2>
      ${table(["库区编码", "类型", "名称"], zones.map((z) => `<tr><td>${esc(z.code)}</td><td>${esc(z.type)}</td><td>${esc(z.name)}</td></tr>`))}
      <h2 style="margin-top:16px">库位</h2>
      ${table(["库位码", "库区", "类型", "容量", "拣货顺序"], locs.map((l) => `<tr><td>${esc(l.code)}</td><td>${esc(l.zone)}</td><td>${esc(l.type)}</td><td>${l.capacity}</td><td>${l.pickSeq}</td></tr>`))}
    `);
  }

  function products() {
    return layout("产品档案", "型号来自示例主数据。仓储属性包括尺寸、重量、电池参数和默认包装方案。CS-EFT822SL 的尺寸重量取自此前只读看到的产品详情，其余型号是包装设计里的演示尺寸。", table(
      ["型号", "名称", "体系", "电压", "容量", "Wh", "尺寸 mm", "净重 g", "DPP", "默认方案"],
      state.products.map((p) => `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${esc(p.chemistry)}</td><td>${p.voltage}</td><td>${p.mah}</td><td>${p.wh}</td><td>${p.l}×${p.w}×${p.h}</td><td>${p.netG}</td><td>${p.dpp ? "需要" : "不需要"}</td><td>${esc(p.scheme || "未配置")}</td></tr>`)
    ));
  }

  function dgPage() {
    const today = "2026-12-23";
    return layout("DG 属性库", "UN38.3 或 MSDS 缺失、过期时，后续出库阶段会拦截。本阶段先把属性和风险标出来。", table(
      ["型号", "UN", "包装说明", "Section", "UN38.3", "有效期", "MSDS", "标签", "出库风险"],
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
    return layout("包材库", "四级包材中的产品盒、小包装盒和大外箱。尺寸来自包装设计页的演示数据，上线前要以实测为准。", table(
      ["编码", "层级", "名称", "内尺寸 mm", "自重 g", "承重 kg", "物料仓库位"],
      state.materials.map((m) => `<tr><td>${esc(m.code)}</td><td>${esc(m.level)}</td><td>${esc(m.name)}</td><td>${m.l}×${m.w}×${m.h}</td><td>${m.tareG}</td><td>${m.loadKg}</td><td>${esc(m.cell)}</td></tr>`)
    ));
  }

  function schemes() {
    const rows = state.schemes.map((s) => {
      const plan = WMS.cartonPlan(s, s.n * s.m);
      return `<tr><td>${esc(s.id)}</td><td>${esc(s.sku)}</td><td>${esc(s.l1)}</td><td>${esc(s.l2)} × ${s.n}</td><td>${esc(s.l3)} × ${s.m}</td><td>${plan.perBox}</td><td>${statusTag(s.status)}</td><td>${s.status === "待审核" ? `<button class="btn" data-approve-scheme="${esc(s.id)}">审核生效</button>` : ""}</td></tr>`;
    });
    return layout("包装方案", "已审核方案才能被发货检索使用。推荐按每边 3mm 余量选择最小可容纳产品盒。", `
      <div class="toolbar">
        <select id="recSku">${state.products.map((p) => `<option>${esc(p.sku)}</option>`).join("")}</select>
        <button class="btn" id="recommend">生成推荐方案</button>
      </div>
      ${table(["方案", "型号", "产品盒", "小盒", "外箱", "每箱电池数", "状态", "操作"], rows)}
    `);
  }

  function scanPage() {
    return layout("扫码查包装", "输入型号或出库数量，只读取已审核方案。待审核方案不会出现在这里。", `
      <div class="toolbar">
        <input id="scanSku" placeholder="电池型号" value="CS-18650-3000" />
        <input id="scanQty" type="number" min="1" value="1000" />
        <button class="btn" id="scanGo">查询</button>
      </div>
      <div id="scanResult"></div>
    `);
  }

  function renderScan() {
    const sku = $("#scanSku").value.trim();
    const qty = Number($("#scanQty").value || 0);
    const scheme = WMS.schemeOf(state, sku);
    const box = $("#scanResult");
    if (!scheme) {
      box.innerHTML = `<div class="flash err">${esc(sku)} 没有已审核包装方案，发货前需要先补方案。</div>`;
      return;
    }
    const l1 = material(scheme.l1), l2 = material(scheme.l2), l3 = material(scheme.l3);
    const plan = WMS.cartonPlan(scheme, qty);
    const p = product(sku);
    box.innerHTML = `
      <div class="pack">
        <article><div class="muted">产品包装盒</div><div class="big">${esc(l1.code)}</div><div>${esc(l1.name)}</div><div>1 块 / 盒 · ${esc(l1.cell)}</div></article>
        <article><div class="muted">小包装盒</div><div class="big">${esc(l2.code)}</div><div>${esc(l2.name)}</div><div>每盒 ${scheme.n} 个产品盒</div></article>
        <article><div class="muted">大外箱</div><div class="big">${esc(l3.code)}</div><div>${esc(l3.name)}</div><div>每箱 ${scheme.m} 个小盒，共 ${plan.perBox} 块</div></article>
      </div>
      <div class="card" style="margin-top:12px">
        <div>订单 ${qty} 块：整箱 ${plan.full} 箱，尾数 ${plan.tail} 块，尾箱需 ${plan.tailInner} 个小盒，合计外箱 ${plan.cartons} 个。</div>
        <div class="muted">单块净重 ${p.netG} g。DG：${esc(p.un || "非锂电")}。${p.dpp ? "该型号需要 DPP 码。" : "该型号不要求 DPP 码。"}</div>
      </div>`;
  }

  function asnPage() {
    const rows = state.asns.filter((a) => a.wh === state.currentWh).map((a) => {
      let action = "";
      if (a.status === "待到货") action = `<button class="btn" data-sign="${a.id}">签收</button>`;
      if (a.status === "待IQC") action = `<button class="btn" data-iqc-pass="${a.id}">IQC合格</button> <button class="btn danger" data-iqc-fail="${a.id}">整批不良</button>`;
      if (a.status === "待收货") action = `<button class="btn" data-receive="${a.id}">按合格数收货</button>`;
      if (a.status === "待上架") action = `<button class="btn" data-putaway="${a.id}">上架到 ${esc(a.suggestCell)}</button>`;
      return `<tr><td>${esc(a.id)}</td><td>${esc(a.po)}</td><td>${esc(a.supplier)}</td><td>${esc(a.lines[0].sku)}</td><td>${a.lines[0].qty}</td><td>${statusTag(a.status)}</td><td>${esc(a.batch || "—")}</td><td>${action}</td></tr>`;
    });
    return layout("到货预约", "流程：签收进入待检，IQC 合格后才能收货，收货生成批次，上架后才变为可用。", `
      <div class="note">示例预约 ASN-20261223-01 可按按钮走完。签收会把 200 块记入待检；上架前这些数量不计入可用。</div>
      ${table(["ASN", "采购单", "供应商", "型号", "数量", "状态", "批次", "操作"], rows)}
    `);
  }

  function inbound() {
    const rows = state.asns.map((a) => `<tr><td>${esc(a.id)}</td><td>采购到货</td><td>${esc(whName(a.wh))}</td><td>${esc(a.lines[0].sku)}</td><td>${a.lines[0].qty}</td><td>${statusTag(a.status)}</td><td>${esc(a.batch || "—")}</td><td>${esc(a.putawayCell || "—")}</td></tr>`);
    return layout("入库单", "统一查看采购到货。调拨入库、退货入库和其他入库在后续阶段补上。", table(
      ["单号", "类型", "仓库", "型号", "数量", "状态", "批次", "上架库位"], rows
    ));
  }

  function opening() {
    return layout("期初库存导入", "每行：仓库编码,库位码,型号,批次,数量。导入后直接成为可用库存，并写期初流水。", `
      <textarea id="openText" rows="6" style="width:100%">WH001,WH001-01-A2,CS-18650-3000,US-OPEN-001,24</textarea>
      <div class="toolbar" style="margin-top:8px"><button class="btn" id="openGo">校验并导入</button></div>
    `);
  }

  function inventory() {
    const q = ($("#invQ") && $("#invQ").value.trim()) || "";
    const status = ($("#invStatus") && $("#invStatus").value) || "";
    const rows = state.inventory.filter((r) => r.wh === state.currentWh)
      .filter((r) => !q || r.sku.includes(q) || r.cell.includes(q) || r.batch.includes(q))
      .filter((r) => !status || r.status === status)
      .map((r) => `<tr><td>${esc(r.sku)}</td><td>${esc(r.cell)}</td><td>${esc(r.zone)}</td><td>${esc(r.batch)}</td><td>${tag(WMS.STATUS[r.status])}</td><td>${r.qty}</td></tr>`);
    const sum = WMS.stockSummary(state, state.currentWh);
    return layout("多维库存", "按仓库、库位、批次和状态查看。同一型号可以分布在多个库位。", `
      <div class="grid cards">
        ${[["在库", sum.onHand], ["可用", sum.available], ["锁定", sum.locked], ["冻结", sum.frozen], ["待检", sum.qc], ["待上架", sum.pending], ["不良", sum.defective]].map(([k, v]) => `<div class="card"><div class="k">${k}</div><div class="v">${v}</div></div>`).join("")}
      </div>
      <div class="toolbar" style="margin-top:12px">
        <input id="invQ" placeholder="型号 / 库位 / 批次" value="${esc(q)}" />
        <select id="invStatus"><option value="">全部状态</option>${Object.entries(WMS.STATUS).map(([k, v]) => `<option value="${k}" ${status === k ? "selected" : ""}>${v}</option>`).join("")}</select>
        <button class="btn secondary" id="invSearch">筛选</button>
      </div>
      ${table(["型号", "库位", "库区", "批次", "状态", "数量"], rows)}
    `);
  }

  function ledger() {
    const rows = state.ledger.filter((r) => !r.wh || r.wh === state.currentWh || r.docNo.includes(state.currentWh)).slice(0, 80).map((r) =>
      `<tr><td>${esc(r.time.replace("T", " ").slice(0, 19))}</td><td>${esc(r.docType)}</td><td>${esc(r.docNo)}</td><td>${esc(r.sku)}</td><td>${esc(r.batch)}</td><td>${esc(r.cell)}</td><td>${esc(WMS.STATUS[r.status] || r.status)}</td><td>${r.qty}</td><td>${r.before} → ${r.after}</td><td>${esc(r.user)}</td></tr>`
    );
    return layout("库存流水", "每次签收、质检、收货、上架、期初和调整都会留下变动前后数量。", table(
      ["时间", "单据类型", "单号", "型号", "批次", "库位", "状态", "变动", "前后", "操作人"], rows
    ));
  }

  function adjust() {
    const rows = state.adjustments.map((a) => `<tr><td>${esc(a.id)}</td><td>${esc(a.sku)}</td><td>${esc(a.cell)}</td><td>${esc(a.batch)}</td><td>${a.qty}</td><td>${esc(a.reason)}</td><td>${statusTag(a.status)}</td><td>${a.status === "待审批" ? `<button class="btn" data-adj-ok="${a.id}">通过</button> <button class="btn secondary" data-adj-no="${a.id}">驳回</button>` : ""}</td></tr>`);
    return layout("库存调整", "库存不能直接删除。调整单提交后，需切换到主管账号审批才会改库存。", `
      <div class="form-grid card">
        <label>型号<input id="adjSku" value="CS-18650-3000" /></label>
        <label>库位<input id="adjCell" value="WH755-01-A1" /></label>
        <label>批次<input id="adjBatch" value="HL-20261201-001" /></label>
        <label>数量，负数为减少<input id="adjQty" value="-2" /></label>
        <label>原因<input id="adjReason" value="错录修正" /></label>
      </div>
      <div class="toolbar" style="margin-top:8px"><button class="btn" id="adjGo">提交调整单</button></div>
      ${table(["单号", "型号", "库位", "批次", "数量", "原因", "状态", "操作"], rows)}
    `);
  }

  function auditPage() {
    return layout("操作日志", "记录操作人、时间和前后状态。", table(
      ["时间", "操作人", "终端", "动作", "对象", "之前", "之后"],
      state.audit.slice(0, 100).map((a) => `<tr><td>${esc(a.time.replace("T", " ").slice(0, 19))}</td><td>${esc(a.user)}</td><td>${esc(a.terminal)}</td><td>${esc(a.action)}</td><td>${esc(a.target)}</td><td>${esc(a.before)}</td><td>${esc(a.after)}</td></tr>`)
    ));
  }

  function coverage() {
    const phase1 = ["WMS-0101","WMS-0105","WMS-0106","WMS-0201","WMS-0301","WMS-0302","WMS-0303","WMS-0304","WMS-0306","WMS-0308","WMS-0309","WMS-0401","WMS-0402","WMS-0403","WMS-0405","WMS-0501","WMS-0502","WMS-0503","WMS-0504","WMS-0505","WMS-0506","WMS-0509","WMS-0601","WMS-0603","WMS-0608"];
    const later = ["WMS-0102 历史迁移","WMS-0103 打印客户端","WMS-0104 PDA","WMS-070x 贴标与 DPP","WMS-080x 三条出库线","WMS-090x 调拨在途","WMS-100x 不良与退货","WMS-110x 出库 DG 拦截","WMS-120x DPP 拦截与补码","WMS-140x 外部接口","P1：冻结、移库、安全库存、箱库存、退货入库、报表、多语言"];
    return layout("阶段范围", "P0 和 P1 按阶段做。这一页标明第一阶段已经能操作的部分。", `
      <div class="split">
        <div class="card"><h2>第一阶段已接入</h2><p>${phase1.map(esc).join("、")}</p><p class="muted">这些功能以示例数据和本机状态运行，用来确认流程和库存口径。</p></div>
        <div class="card"><h2>后续阶段</h2><p>${later.map(esc).join("、")}</p></div>
      </div>
      <div class="note" style="margin-top:12px">还需要业务确认的事项：波兰仓正式编码；产品尺寸以 ERP 还是仓内实测为准；新品差异阈值用 3% 还是 5%；ERP、OPS、PMC、TMS、DPP 目前没有可调用接口，所以单据先按示例下发。</div>
    `);
  }

  const pages = {
    "#/home": home,
    "#/warehouses": warehouses,
    "#/locations": locations,
    "#/products": products,
    "#/dg": dgPage,
    "#/oem": () => simpleTable("客户标规则", "客户标与型号多对多。这里先维护示例规则。", ["客户", "型号", "标签模板", "条码", "允许 CS 品牌露出"], state.oemRules.map((r) => `<tr><td>${esc(r.customer)}</td><td>${esc(r.sku)}</td><td>${esc(r.template)}</td><td>${esc(r.barcode)}</td><td>${r.showCs ? "是" : "否"}</td></tr>`)),
    "#/barcodes": () => simpleTable("条码规则", "批次、库位、箱号和 DPP 码的编码规则。", ["类型", "规则", "示例"], state.barcodeRules.map((r) => `<tr><td>${esc(r.kind)}</td><td>${esc(r.pattern)}</td><td>${esc(r.example)}</td></tr>`)),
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
    $("#wh").onchange = (e) => { state.currentWh = e.target.value; saveAndRender(); };
    $("#user").onchange = (e) => { state.currentUserId = e.target.value; saveAndRender(); };
    $("#reset").onclick = () => { state = WMS.reset(); flash = { text: "已恢复示例数据" }; render(); };
    const printLoc = $("#printLoc");
    if (printLoc) printLoc.onclick = () => window.print();
    const recommend = $("#recommend");
    if (recommend) recommend.onclick = () => run(() => WMS.recommendScheme(state, $("#recSku").value), "已生成待审核方案");
    document.querySelectorAll("[data-approve-scheme]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.approveScheme(state, btn.dataset.approveScheme), "方案已审核");
    });
    const scanGo = $("#scanGo");
    if (scanGo) { scanGo.onclick = renderScan; renderScan(); }
    document.querySelectorAll("[data-sign]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.signAsn(state, btn.dataset.sign, 4, "无"), "已签收，库存进入待检");
    });
    document.querySelectorAll("[data-iqc-pass]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.iqcAsn(state, btn.dataset.iqcPass, true, 0, ""), "IQC 合格，等待收货");
    });
    document.querySelectorAll("[data-iqc-fail]").forEach((btn) => {
      btn.onclick = () => run(() => WMS.iqcAsn(state, btn.dataset.iqcFail, false, 200, "漏液"), "整批转入不良");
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
  }

  function render() {
    const hash = location.hash || "#/home";
    const page = pages[hash] || home;
    document.getElementById("app").innerHTML = page();
    bind();
  }

  window.addEventListener("hashchange", () => { flash = null; render(); });
  if (!location.hash) location.hash = "#/home";
  render();
})();
