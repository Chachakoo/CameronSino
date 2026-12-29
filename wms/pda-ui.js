(function () {
  const uiState = { scan: "", hint: "", hintKind: "warn", step: 0, docId: "", packSku: "", packQty: 0, bindWo: "", bindN: 0 };

  function state() {
    const s = window.WMS_UI && window.WMS_UI.state ? window.WMS_UI.state() : null;
    if (!s) throw new Error("仓库数据未加载");
    if (!Array.isArray(s.warehouses)) s.warehouses = [];
    if (!Array.isArray(s.users)) s.users = [];
    return s;
  }
  function user() {
    const s = state();
    return WMS.user(s) || s.users[0] || { id: "", name: "作业员", role: "" };
  }
  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function whName(code) {
    const wh = (state().warehouses || []).find((w) => w.code === code);
    return wh ? wh.name : code;
  }
  function mat(code) { return (state().materials || []).find((m) => m.code === code); }
  function schemeOf(sku) {
    return (state().schemes || []).find((s) => s.sku === sku && s.status === "已生效" && s.isDefault !== false)
      || (state().schemes || []).find((s) => s.sku === sku && s.status === "已生效");
  }
  function clock() {
    const d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  function lineSku(doc) {
    if (!doc) return "";
    if (doc.sku) return doc.sku;
    if (doc.sourceSku) return doc.sourceSku;
    if (doc.lines && doc.lines[0]) return doc.lines[0].sku;
    return "";
  }
  function lineQty(doc) {
    if (!doc) return "";
    if (doc.qty != null) return doc.qty;
    if (doc.lines && doc.lines[0]) return doc.lines[0].qty;
    return "";
  }
  function salesStatus(status) {
    return window.WMS_OPS && WMS_OPS.salesStep ? WMS_OPS.salesStep(status) : status;
  }
  function isSalesJob(job) {
    return job && /^(pickb2b|pickb2d|qc|packb2b|pallet|handoff|fnsku|fbapack|dppout)$/.test(job.id);
  }
  function viewStatus(job, doc) {
    if (!doc) return "";
    return isSalesJob(job) ? salesStatus(doc.status) : (doc.status || "待处理");
  }
  function docNo(job, doc) {
    if (!doc) return "";
    if (job && (job.id === "fnsku" || job.id === "fbapack")) return doc.shipment || doc.id;
    return doc.id;
  }
  function openSales(doc) {
    const step = salesStatus(doc.status);
    return step !== "已出库" && doc.status !== "已取消";
  }
  function inWh(doc, keys) {
    const wh = state().currentWh;
    return (keys || ["wh"]).some((k) => !doc[k] || doc[k] === wh);
  }
  function kv(pairs) {
    return `<div class="pda-kv">${pairs.map(([k, v]) => `<span class="k">${esc(k)}</span><span class="v">${esc(v == null || v === "" ? "—" : v)}</span>`).join("")}</div>`;
  }
  function alertBox(kind, text) {
    return text ? `<div class="pda-alert ${kind || "warn"}">${esc(text)}</div>` : "";
  }

  const JOBS = [
    { id: "sign", title: "到仓签收", tile: "收货", group: "入库", pc: "#/f/WMS-2202", pcName: "到货登记", scan: "ASN / 采购单", steps: ["扫描ASN", "确认到货箱数", "完成签收"], docs: (s) => (s.asns || []).filter((a) => inWh(a) && a.status === "待到货"), fields: (d) => [["ASN", d.id], ["采购单", d.po], ["供应商", d.supplier], ["仓库", d.wh], ["箱数", d.cartons], ["SKU", lineSku(d)], ["数量", lineQty(d)], ["状态", d.status]] },
    { id: "iqc", title: "IQC抽检", tile: "质检", group: "入库", pc: "#/f/WMS-2204", pcName: "待检库存", scan: "ASN / 质检任务", steps: ["扫描ASN", "录入抽检结果", "完成判定"], docs: (s) => (s.asns || []).filter((a) => inWh(a) && a.status === "待IQC"), fields: (d) => [["ASN", d.id], ["SKU", lineSku(d)], ["数量", lineQty(d)], ["仓库", d.wh], ["状态", d.status]] },
    { id: "recv", title: "PDA收货", tile: "收货", group: "入库", pc: "#/f/WMS-2203", pcName: "收货管理", scan: "ASN / SKU", steps: ["扫描ASN", "扫描SKU", "确认数量"], docs: (s) => (s.asns || []).filter((a) => inWh(a) && a.status === "待收货"), fields: (d) => [["收货单", d.id], ["ASN", d.id], ["SKU", lineSku(d)], ["预报数", lineQty(d)], ["批次", d.batch], ["状态", d.status]] },
    { id: "put", title: "推荐上架", tile: "上架", group: "入库", pc: "#/f/WMS-2205", pcName: "上架管理", scan: "上架任务 / 库位", steps: ["扫描任务", "扫描库位", "确认上架"], docs: (s) => (s.asns || []).filter((a) => inWh(a) && a.status === "待上架"), fields: (d) => [["上架任务", d.id], ["SKU", lineSku(d)], ["批次", d.batch], ["数量", lineQty(d)], ["推荐库位", d.putawayCell], ["状态", d.status]] },
    { id: "measure", title: "新品测量", tile: "测量", group: "入库", pc: "#/f/WMS-0305", pcName: "产品规格与尺寸", scan: "SKU", steps: ["扫描SKU", "录入实测尺寸", "写回档案"], docs: (s) => (s.products || []).slice(0, 8).map((p) => ({ id: p.sku, sku: p.sku, name: p.name, status: "待测量", l: p.l, w: p.w, h: p.h })), fields: (d) => [["SKU", d.sku], ["名称", d.name], ["长", d.l], ["宽", d.w], ["高", d.h], ["状态", d.status]] },
    { id: "rma", title: "销售退货", tile: "退货", group: "入库", pc: "#/f/WMS-0507", pcName: "销售退货入库", scan: "退货入库单 / DPP码", steps: ["扫描退货单", "扫描序列号", "QC判定"], docs: (s) => (s.returns || []).filter((d) => inWh(d, ["wh"])), fields: (d) => [["入库单", d.id], ["RMA", d.rmaId], ["客户", d.customer], ["SKU", lineSku(d)], ["数量", lineQty(d)], ["状态", d.status]] },
    { id: "pickb2b", title: "B2B拣货", tile: "拣货", group: "出库", pc: "#/f/WMS-2301", pcName: "B2B出库", scan: "出库单 / 库位", steps: ["扫描出库单", "扫描库位", "扫描SKU确认"], docs: (s) => (s.b2b || []).filter((d) => inWh(d) && salesStatus(d.status) === "待拣货"), fields: (d) => [["出库单", d.id], ["销售单", d.so], ["客户", d.customer], ["SKU", d.sku], ["数量", d.qty], ["状态", salesStatus(d.status)]] },
    { id: "pickb2d", title: "波次拣货", tile: "拣货", group: "出库", pc: "#/f/WMS-2302", pcName: "B2D出库", scan: "波次 / 库位", steps: ["扫描波次", "按路径扫库位", "扫描SKU"], docs: (s) => (s.b2d || []).filter((d) => inWh(d) && salesStatus(d.status) === "待拣货"), fields: (d) => [["单据", d.id], ["销售单", d.so], ["SKU", lineSku(d)], ["数量", lineQty(d)], ["状态", salesStatus(d.status)]] },
    { id: "qc", title: "出货QC", tile: "质检", group: "出库", pc: "#/f/WMS-2301", pcName: "B2B出库", scan: "出库单", steps: ["扫描出库单", "抽检录入", "合格放行"], docs: (s) => (s.b2b || []).concat(s.b2d || []).concat(s.fba || []).filter((d) => inWh(d) && salesStatus(d.status) === "待复核"), fields: (d) => [["出库单", d.id], ["SKU", d.sku], ["数量", d.qty], ["状态", salesStatus(d.status)]] },
    { id: "packb2b", title: "B2B装箱", tile: "装箱", group: "出库", pc: "#/f/WMS-2301", pcName: "B2B出库", scan: "出库单 / 箱号", steps: ["扫描出库单", "按方案装箱", "打印箱唛"], docs: (s) => (s.b2b || []).filter((d) => inWh(d) && salesStatus(d.status) === "待出库确认"), fields: (d) => [["出库单", d.id], ["SKU", d.sku], ["数量", d.qty], ["状态", salesStatus(d.status)]] },
    { id: "pallet", title: "托盘交接", tile: "交接", group: "出库", pc: "#/f/WMS-2301", pcName: "B2B出库", scan: "托盘号 / 箱号", steps: ["扫描托盘", "扫描箱号", "完成交接"], docs: (s) => (s.b2b || []).filter((d) => inWh(d) && salesStatus(d.status) === "待交接"), fields: (d) => [["出库单", d.id], ["客户", d.customer], ["状态", salesStatus(d.status)]] },
    { id: "handoff", title: "揽收交接", tile: "交接", group: "出库", pc: "#/f/WMS-2302", pcName: "B2D出库", scan: "包裹号", steps: ["扫描包裹", "确认承运商", "完成交接"], docs: (s) => (s.b2d || []).concat(s.fba || []).filter((d) => inWh(d) && /待出库确认|待交接/.test(salesStatus(d.status))), fields: (d) => [["出库单", d.id], ["客户", d.customer || d.fc], ["SKU", d.sku], ["数量", d.qty], ["状态", salesStatus(d.status)]] },
    { id: "fnsku", title: "FNSKU贴标", tile: "贴标", group: "出库", pc: "#/f/WMS-2303", pcName: "FBA出库", scan: "FBA货件 / FNSKU", steps: ["扫描货件", "扫描FNSKU", "确认贴标数"], docs: (s) => (s.fba || []).filter((d) => inWh(d) && salesStatus(d.status) === "待拣货"), fields: (d) => [["货件", d.shipment || d.id], ["FC", d.fc], ["FNSKU", d.fnsku], ["SKU", d.sku], ["数量", d.qty], ["状态", salesStatus(d.status)]] },
    { id: "fbapack", title: "FBA装箱", tile: "装箱", group: "出库", pc: "#/f/WMS-2303", pcName: "FBA出库", scan: "货件 / 箱号", steps: ["扫描货件", "装箱校验", "生成箱单"], docs: (s) => (s.fba || []).filter((d) => inWh(d) && salesStatus(d.status) === "待出库确认"), fields: (d) => [["货件", d.shipment || d.id], ["SKU", d.sku], ["数量", d.qty], ["状态", salesStatus(d.status)]] },
    { id: "dppout", title: "出库绑码", tile: "绑码", group: "出库", pc: "#/f/WMS-1203", pcName: "出库绑码", scan: "出库单 / DPP码", steps: ["扫描出库单", "扫描DPP码", "回写出库绑定"], docs: (s) => (s.b2d || []).concat(s.b2b || []).concat(s.fba || []).filter((d) => inWh(d) && salesStatus(d.status) === "待复核"), fields: (d) => [["出库单", d.id], ["SKU", lineSku(d)], ["数量", lineQty(d)], ["状态", salesStatus(d.status)]] },
    { id: "move", title: "移库", tile: "移库", group: "库存", pc: "#/f/WMS-0604", pcName: "移库管理", scan: "源库位 / 目标库位", steps: ["扫描源库位", "扫描SKU数量", "扫描目标库位"], docs: (s) => (s.inventory || []).filter((r) => inWh(r) && r.qty > 0).slice(0, 12).map((r) => ({ id: r.cell + " / " + r.sku, sku: r.sku, cell: r.cell, batch: r.batch, qty: r.qty, status: r.status, wh: r.wh })), fields: (d) => [["库位", d.cell], ["SKU", d.sku], ["批次", d.batch], ["数量", d.qty], ["状态", d.status]] },
    { id: "count", title: "库存盘点", tile: "盘点", group: "库存", pc: "#/f/WMS-2505", pcName: "库存盘点", scan: "盘点单 / 库位", steps: ["扫描盘点单", "盲盘录入", "提交差异"], docs: (s) => (s.counts || []).filter((d) => inWh(d)), fields: (d) => [["盘点单", d.id], ["类型", d.kind], ["状态", d.status], ["行数", (d.lines || []).length]] },
    { id: "trout", title: "调拨出库", tile: "调拨", group: "调拨", pc: "#/f/WMS-0902", pcName: "调拨出库", scan: "调拨单 / 箱号", steps: ["扫描调拨单", "整箱拣货", "完成出库"], docs: (s) => (s.transfers || []).filter((d) => d.from === state().currentWh && (d.status === "待出库" || d.status === "在途")), fields: (d) => [["调拨单", d.id], ["调出仓", d.from], ["调入仓", d.to], ["SKU", d.sku], ["数量", d.qty], ["状态", d.status]] },
    { id: "trin", title: "调拨签收", tile: "签收", group: "调拨", pc: "#/f/WMS-0904", pcName: "调拨入库", scan: "调拨单 / 箱号", steps: ["扫描箱号", "登记差异", "完成签收"], docs: (s) => (s.transfers || []).filter((d) => d.to === state().currentWh && d.status === "待签收"), fields: (d) => [["调拨单", d.id], ["调出仓", d.from], ["调入仓", d.to], ["SKU", d.sku], ["数量", d.qty], ["箱号", (d.cartons || []).join(",") || "—"], ["状态", d.status]] },
    { id: "issue", title: "贴标领料", tile: "领料", group: "贴标", pc: "#/f/WMS-2304", pcName: "生产领料出库", scan: "领料单 / 库位", steps: ["扫描工单", "扫描物料", "确认领料"], docs: (s) => (s.prodOuts || []).filter((d) => inWh(d) && d.status === "待出库"), fields: (d) => [["领料单", d.id], ["类型", d.kind], ["对象", d.sku || d.code], ["数量", d.qty], ["去向", d.dest], ["状态", d.status]] },
    { id: "bind", title: "贴码绑定", tile: "贴码", group: "贴标", pc: "#/f/WMS-1201", pcName: "DPP码池", scan: "工单 / DPP码", steps: ["扫描贴标工单", "扫描DPP码", "完成绑定"], custom: "bind" },
    { id: "qcpack", title: "贴标后QC装箱", tile: "装箱", group: "贴标", pc: "#/f/WMS-0707", pcName: "贴标工单作业", scan: "工单 / 产品码", steps: ["扫描工单", "QC抽检", "三层装箱"], docs: (s) => (s.labelOrders || []).filter((d) => d.status !== "已完成"), fields: (d) => [["工单", d.id], ["成品", d.targetSku], ["数量", d.qty], ["已绑码", (d.bound || []).length], ["状态", d.status]] },
    { id: "fgin", title: "成品入库", tile: "入库", group: "贴标", pc: "#/f/WMS-0506", pcName: "生产完工入库", scan: "完工单 / 箱号", steps: ["扫描工单", "扫描箱号", "上架成品区"], docs: (s) => (s.fgIns || []).filter((d) => inWh(d, ["wh"]) && d.status === "待入库"), fields: (d) => [["入库单", d.id], ["SKU", d.sku], ["数量", d.qty], ["库位", d.cell], ["箱号", d.carton], ["来源", d.source], ["状态", d.status]] },
    { id: "recode", title: "历史补码", tile: "补码", group: "贴标", pc: "#/f/WMS-1205", pcName: "历史补码", scan: "补码任务 / DPP码", steps: ["扫描任务", "贴码绑定", "统计进度"], docs: (s) => (s.dppTasks || []).filter((d) => inWh(d, ["wh"])), fields: (d) => [["补码任务号", d.id], ["仓库", d.wh], ["SKU", d.sku], ["存量", d.stock], ["已补码数", d.done], ["进度", d.stock ? Math.round((d.done / d.stock) * 100) + "%" : "—"], ["状态", d.status]] },
    { id: "pack", title: "扫码即查包装", tile: "包装", group: "包装", pc: "#/f/WMS-0405", pcName: "扫码即查包装", custom: "pack" }
  ];

  const TILES = [
    ["收货", "sign"], ["上架", "put"], ["拣货", "pickb2d"], ["贴码", "bind"],
    ["装箱", "qcpack"], ["包装", "pack"], ["移库", "move"], ["盘点", "count"], ["调拨签收", "trin"]
  ];
  const TILE_ICO = {
    sign: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14.5V19h16v-4.5"/><path d="M12 4v10.5"/><path d="M8.2 10.8 12 14.6l3.8-3.8"/></svg>`,
    put: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16"/><path d="M6 20v-5.5h12V20"/><path d="M6 11.5h12"/><path d="M12 11V4.5"/><path d="M8.6 7.4 12 4.5l3.4 2.9"/></svg>`,
    pickb2d: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="18.2" r="1.5"/><circle cx="17.2" cy="18.2" r="1.5"/><path d="M3.5 6.2h2.4l1.5 8.2h10.4l1.8-6.2H7.2"/><path d="M10.2 10.2h5.2"/></svg>`,
    bind: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7.2V5.2h3.2"/><path d="M19.5 7.2V5.2h-3.2"/><path d="M4.5 16.8v2h3.2"/><path d="M19.5 16.8v2h-3.2"/><path d="M7.2 8.4v7.2M9.4 8.4v7.2M11.2 8.4v7.2M13.4 8.4v7.2M15.6 8.4v7.2M17.4 8.4v7.2"/></svg>`,
    qcpack: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 8.2 12 4.4l7.8 3.8v8.2L12 20.2 4.2 16.4z"/><path d="M4.2 8.2 12 12l7.8-3.8M12 12v8.2"/></svg>`,
    pack: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.2" y="8.4" width="15.6" height="11.2" rx="1.4"/><path d="M4.2 12.2h15.6"/><path d="M9.2 8.4V6.2h5.6v2.2"/><path d="M12 12.2v7.4"/></svg>`,
    move: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="7.2" width="6.4" height="9.6" rx="1"/><rect x="14.4" y="7.2" width="6.4" height="9.6" rx="1"/><path d="M10.2 12h3.6"/><path d="M12.4 9.8 14.6 12l-2.2 2.2"/></svg>`,
    count: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.6" width="12" height="15.2" rx="1.4"/><path d="M9.2 4.6V3.4h5.6v1.2"/><path d="M9 10h6M9 13.2h6M9 16.4h4"/></svg>`,
    trin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 10.2 12 4.6l8.4 5.6V20H3.6z"/><path d="M9.2 14.6 11.2 16.6 15.4 12.2"/></svg>`
  };

  function jobOf(id) { return JOBS.find((j) => j.id === id); }
  function parseHash(hash) {
    const raw = (hash || "#/pda").replace(/^#\/pda\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    if (!parts.length || parts[0] === "home") return { page: "home" };
    if (parts[0] === "tasks") return { page: "tasks" };
    if (parts[0] === "more") return { page: "more" };
    if (parts[0] === "pack") return { page: "pack" };
    if (parts[0] === "job") return { page: parts[2] ? "work" : "list", jobId: parts[1], docId: parts[2] ? decodeURIComponent(parts[2]) : "" };
    return { page: "home" };
  }
  function pendingTasks() {
    const s = state();
    return JOBS.filter((j) => j.docs).flatMap((j) => j.docs(s).filter((d) => !/已完成|已出库|已关闭|已取消/.test(viewStatus(j, d) || "")).slice(0, 3).map((d) => ({
      job: j, doc: d, title: j.title, no: docNo(j, d), id: d.id, status: viewStatus(j, d)
    }))).slice(0, 12);
  }
  function findDoc(job, id) {
    if (!job || !id) return null;
    const s = state();
    const match = (d) => String(d.id) === String(id) || String(d.shipment || "") === String(id) || String(d.code || "") === String(id);
    if (job.docs) {
      const hit = job.docs(s).find(match);
      if (hit) return hit;
    }
    const pools = [s.asns, s.b2b, s.b2d, s.fba, s.transfers, s.labelOrders, s.fgIns, s.prodOuts, s.returns, s.counts, s.dppCodes, s.products, s.inventory];
    for (let i = 0; i < pools.length; i += 1) {
      const hit = (pools[i] || []).find(match);
      if (hit) return hit;
    }
    return null;
  }

  function shell(title, body, foot, back) {
    const s = state();
    const u = user();
    return `<div class="pda-app">
      <header class="pda-chrome">
        <label class="pda-wh">仓库
          <select id="pdaWh">${s.warehouses.map((w) => `<option value="${esc(w.code)}" ${w.code === s.currentWh ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>
        </label>
        <div class="pda-chrome-right">
          <div class="pda-user"><span class="avatar">${esc(u.name.slice(0, 1))}</span><span>${esc(u.name)} · ${esc(whName(s.currentWh))}</span></div>
          <a class="pda-switch" href="${esc((window.WMS_PC_HASH && window.WMS_PC_HASH()) || "#/home")}">返回电脑端</a>
        </div>
      </header>
      <div class="pda-stage">
        <div class="pda" aria-label="PDA模拟器">
          <div class="pda-screen">
            <div class="pda-status"><span>${esc(whName(s.currentWh))}</span><span>${esc(u.name)} · ${clock()}</span></div>
            <div class="pda-head">
              ${back ? `<button type="button" class="pda-back" data-pda-go="${back}" aria-label="返回">‹</button>` : ""}
              <span>${esc(title)}</span>
              <small>PDA</small>
            </div>
            <div class="pda-body">${body}</div>
            ${foot || ""}
          </div>
        </div>
      </div>
    </div>`;
  }

  function homePage() {
    const tasks = pendingTasks();
    const put = (state().asns || []).filter((a) => a.wh === state().currentWh && a.status === "待上架").length;
    const pick = (state().b2d || []).filter((d) => d.wh === state().currentWh && openSales(d)).length
      + (state().b2b || []).filter((d) => d.wh === state().currentWh && openSales(d)).length;
    const count = (state().counts || []).filter((c) => c.wh === state().currentWh && c.status !== "已完成").length;
    return shell("CS WMS · PDA", `
      <div class="pda-card"><span class="k">我的任务</span><div class="v">上架 ${put} · 拣货 ${pick} · 盘点 ${count}</div></div>
      <div class="pda-grid">${TILES.map(([name, id]) => `<button type="button" class="pda-tile" data-pda-go="#/pda/job/${id}"><span class="pda-tile-ico">${TILE_ICO[id] || ""}</span>${esc(name)}</button>`).join("")}</div>
      <button type="button" class="pda-more" data-pda-go="#/pda/tasks">我的任务 ${tasks.length}</button>
      <button type="button" class="pda-more" data-pda-go="#/pda/more">全部作业页</button>
    `);
  }

  function tasksPage() {
    const tasks = pendingTasks();
    return shell("我的任务", tasks.length ? tasks.map((t) => `
      <button type="button" class="pda-card pda-task" data-pda-go="#/pda/job/${t.job.id}/${encodeURIComponent(t.id)}">
        <span class="k">${esc(t.title)} · ${esc(t.status)}</span>
        <div class="v">${esc(t.no)}</div>
      </button>`).join("") : alertBox("ok", "当前仓库没有待处理任务"), "", "#/pda");
  }

  function morePage() {
    const groups = [...new Set(JOBS.map((j) => j.group))];
    return shell("全部作业", groups.map((g) => `
      <div class="pda-card"><span class="k">${esc(g)}</span>
        ${JOBS.filter((j) => j.group === g).map((j) => `<button type="button" class="pda-more" data-pda-go="${j.custom === "pack" ? "#/pda/pack" : "#/pda/job/" + j.id}">${esc(j.title)}</button>`).join("")}
      </div>`).join(""), "", "#/pda");
  }

  function listPage(job) {
    const rows = job.docs ? job.docs(state()) : [];
    return shell(job.title, `
      ${uiState.hint ? alertBox(uiState.hintKind, uiState.hint) : ""}
      <div class="pda-scan"><input id="pdaScan" value="${esc(uiState.scan)}" placeholder="扫描${esc(job.scan || "单号")}" /><button type="button" data-pda-scan="list">扫描</button></div>
      ${rows.map((d) => `<button type="button" class="pda-card pda-task" data-pda-go="#/pda/job/${job.id}/${encodeURIComponent(d.id)}">
        <span class="k">${esc(viewStatus(job, d))} · ${esc(lineSku(d) || d.sku || d.code || "—")}</span>
        <div class="v">${esc(docNo(job, d))}</div>
        <span class="k">数量 ${esc(lineQty(d) === "" ? "—" : lineQty(d))}</span>
      </button>`).join("") || alertBox("warn", "当前仓库没有对应单据")}
    `, `<div class="pda-foot"><a class="sec" href="${esc(job.pc)}" data-leave-pc>电脑端</a><button type="button" class="ok" data-pda-go="#/pda">返回首页</button></div>`, "#/pda");
  }

  function workPage(job, doc) {
    const step = uiState.step || 0;
    const done = step >= job.steps.length;
    const fields = job.fields ? job.fields(doc) : [["单号", doc.id], ["状态", doc.status]];
    return shell(job.title, `
      <div class="pda-scan"><input id="pdaScan" value="${esc(uiState.scan)}" placeholder="${done ? "已完成，可继续下一单" : "请扫描：" + job.steps[step]}" /><button type="button" data-pda-scan="work">扫描</button></div>
      ${uiState.hint ? alertBox(uiState.hintKind, uiState.hint) : ""}
      <div class="pda-card">${kv(fields)}</div>
    `, `<div class="pda-foot"><button type="button" class="sec" data-pda-reset>重置</button><button type="button" class="ok" data-pda-scan="work">${done ? "下一单" : "确认"}</button></div>`, `#/pda/job/${job.id}`);
  }

  function packPage() {
    const sku = uiState.packSku;
    const sch = sku ? (WMS.schemeOf(state(), sku) || schemeOf(sku)) : null;
    const l1 = sch && mat(sch.l1);
    const l2 = sch && mat(sch.l2);
    const l3 = sch && mat(sch.l3);
    const qty = Number(uiState.packQty || 0);
    const plan = sch && qty ? WMS.cartonPlan(sch, qty) : null;
    const p = sku ? (state().products || []).find((x) => x.sku === sku) : null;
    const dg = p && p.un ? p.un + " · 需锂电池标" : (p ? "非危险品 · 普货" : "");
    return shell("扫码即查包装", `
      <div class="pda-scan"><input id="pdaScan" value="${esc(uiState.scan || sku)}" placeholder="扫描SKU / 单号 / DPP码" /><button type="button" data-pda-scan="pack">查</button></div>
      ${uiState.hint ? alertBox(uiState.hintKind, uiState.hint) : ""}
      ${sch ? `
        ${qty ? `<div class="pda-card">${kv([["SKU", sku], ["数量", qty], ["方案", sch.id], ["整箱", plan.full + " 箱"], ["尾数", plan.tail + " 块"]])}</div>` : ""}
        <div class="pda-card pda-layer l1"><span class="k">① 产品盒</span><div class="v">${esc(sch.l1)}</div><span class="k">${esc(l1 ? l1.name : "")} · ${esc((l1 && (l1.cell || l1.loc)) || "—")}</span></div>
        <div class="pda-card pda-layer l2"><span class="k">② 小盒 · 每盒 ${esc(sch.n)} 个</span><div class="v">${esc(sch.l2)}</div><span class="k">${esc(l2 ? l2.name : "")} · ${esc((l2 && (l2.cell || l2.loc)) || "—")}</span></div>
        <div class="pda-card pda-layer l3"><span class="k">③ 外箱 · 每箱 ${esc(sch.m)} 小盒${plan ? " = " + plan.perBox + " 块" : ""}</span><div class="v">${esc(sch.l3)}</div><span class="k">${esc(l3 ? l3.name : "")} · ${esc((l3 && (l3.cell || l3.loc)) || "—")}</span></div>
        ${dg ? alertBox(p && p.un ? "warn" : "ok", dg) : ""}
      ` : ""}
    `, `<div class="pda-foot"><a class="sec" href="#/f/WMS-0405" data-leave-pc>电脑端查询</a><button type="button" class="ok" data-pda-go="#/pda">返回首页</button></div>`, "#/pda");
  }

  function bindPage() {
    const orders = state().labelOrders || [];
    const wo = orders.find((d) => d.id === uiState.bindWo);
    const total = wo ? wo.qty : 0;
    return shell("贴码绑定", !wo ? `
      ${uiState.hint ? alertBox(uiState.hintKind, uiState.hint) : ""}
      <div class="pda-scan"><input id="pdaScan" value="${esc(uiState.scan)}" placeholder="扫描工单号" /><button type="button" data-pda-scan="bind">扫描</button></div>
      ${orders.map((d) => `<button type="button" class="pda-card pda-task" data-pda-bindwo="${esc(d.id)}"><span class="k">${esc(d.status)} · ${esc(d.targetSku)}</span><div class="v">${esc(d.id)}</div></button>`).join("")}
    ` : `
      <div class="pda-card">${kv([["工单", wo.id], ["成品SKU", wo.targetSku], ["标签", wo.label], ["数量", wo.qty], ["状态", wo.status]])}</div>
      <div class="pda-card"><div class="pda-progress-hd"><span class="k">绑定进度</span><b>${(wo.bound || []).length} / ${total}</b></div><div class="pda-progress"><i style="width:${total ? ((wo.bound || []).length / total * 100) : 0}%"></i></div></div>
      ${uiState.hint ? alertBox(uiState.hintKind, uiState.hint) : ""}
      <div class="pda-scan"><input id="pdaScan" value="${esc(uiState.scan)}" placeholder="② 扫电池上的DPP二维码" /><button type="button" data-pda-scan="bind">扫码</button></div>
    `, `<div class="pda-foot"><button type="button" class="sec" data-pda-bindreset>重置</button><button type="button" class="ok" data-pda-go="#/pda/job/qcpack">完成 → QC装箱</button></div>`, "#/pda");
  }

  function render(hash) {
    try {
      const route = parseHash(hash);
      if (route.page === "home") return homePage();
      if (route.page === "tasks") return tasksPage();
      if (route.page === "more") return morePage();
      if (route.page === "pack") return packPage();
      const job = jobOf(route.jobId);
      if (!job) return shell("页面不存在", alertBox("err", "没有这个 PDA 作业页"), "", "#/pda");
      if (job.custom === "bind") return bindPage();
      if (job.custom === "pack") return packPage();
      if (route.page === "list") return listPage(job);
      const doc = findDoc(job, route.docId);
      if (!doc) return shell(job.title, alertBox("err", "没有找到单据 " + route.docId + "，请回到列表重新选择。"), "", `#/pda/job/${job.id}`);
      if (uiState.docId !== doc.id) { uiState.docId = doc.id; uiState.step = 0; uiState.hint = ""; uiState.scan = ""; }
      return workPage(job, doc);
    } catch (err) {
      const message = (err && err.message) || "未知错误";
      return `<div class="pda-app">
        <header class="pda-chrome"><a class="pda-switch" href="${esc((window.WMS_PC_HASH && window.WMS_PC_HASH()) || "#/home")}">返回电脑端</a></header>
        <div class="pda-stage"><div class="pda-card"><span class="k">PDA 页面打开失败</span><div class="v">${esc(message)}</div></div></div>
      </div>`;
    }
  }

  function scanValue() {
    const el = document.getElementById("pdaScan");
    return el ? el.value.trim() : "";
  }
  function salesTypeOf(doc) {
    if (!doc) return "";
    if ((state().b2b || []).some((x) => x.id === doc.id)) return "B2B";
    if ((state().b2d || []).some((x) => x.id === doc.id)) return "B2D";
    if ((state().fba || []).some((x) => x.id === doc.id || x.shipment === doc.id)) return "FBA";
    return "";
  }
  function boundCode(doc) {
    const hit = (state().dppCodes || []).find((c) => c.status === "已绑定" && c.sku === doc.sku && (!c.wh || c.wh === doc.wh));
    return hit ? hit.code : "";
  }
  function reviewScan(doc, q) {
    if (q && q !== doc.id && q !== doc.shipment) return q;
    if (doc.fnsku) return doc.fnsku;
    return boundCode(doc) || doc.sku;
  }
  function prepareLabel(id) {
    const s = state();
    const doc = (s.labelOrders || []).find((x) => x.id === id);
    if (!doc) throw new Error("工单不存在");
    if (doc.status === "待接收") WMS_OPS.acceptLabel(s, id);
    if (doc.status === "待备料") WMS_OPS.labelPick(s, id);
    if (doc.status === "待打印") WMS_OPS.labelPrint(s, id);
    return doc;
  }
  function persistJob(job, doc, q) {
    const s = state();
    if (job.id === "sign") WMS.signAsn(s, doc.id, doc.cartons || 1, "无");
    else if (job.id === "iqc") WMS.iqcAsn(s, doc.id, true, 0, "");
    else if (job.id === "recv") WMS.receiveAsn(s, doc.id, lineQty(doc));
    else if (job.id === "put") {
      const cell = (s.locations || []).some((l) => l.code === q && l.wh === doc.wh) ? q : (doc.suggestCell || WMS.recommendCell(s, doc.wh, lineSku(doc)));
      WMS.putawayAsn(s, doc.id, cell);
    } else if (job.id === "pickb2b" || job.id === "pickb2d" || job.id === "fnsku") {
      WMS_OPS.salesAdvance(s, salesTypeOf(doc), doc.id, {});
    } else if (job.id === "qc" || job.id === "dppout") {
      WMS_OPS.salesAdvance(s, salesTypeOf(doc), doc.id, { scanned: reviewScan(doc, q) });
    } else if (job.id === "packb2b" || job.id === "fbapack") {
      WMS_OPS.salesAdvance(s, salesTypeOf(doc), doc.id, {});
    } else if (job.id === "pallet" || job.id === "handoff") {
      if (salesStatus(doc.status) === "待出库确认") WMS_OPS.salesAdvance(s, salesTypeOf(doc), doc.id, {});
      const latest = salesTypeOf(doc) === "B2B" ? s.b2b.find((x) => x.id === doc.id) : salesTypeOf(doc) === "B2D" ? s.b2d.find((x) => x.id === doc.id) : s.fba.find((x) => x.id === doc.id);
      WMS_OPS.salesAdvance(s, salesTypeOf(doc), doc.id, {});
      if (latest && latest.status === "已出库") return "出库交接完成，锁定库存已扣减";
    } else if (job.id === "trout") {
      if (doc.status === "待出库") WMS_OPS.transferAdvance(s, doc.id);
      let guard = 0;
      while ((s.transfers.find((x) => x.id === doc.id) || {}).status === "在途" && guard < 8) {
        WMS_OPS.transferAdvance(s, doc.id);
        guard += 1;
      }
    } else if (job.id === "trin") {
      WMS_OPS.transferAdvance(s, doc.id, q && (doc.cartons || []).includes(q) ? q : (doc.cartons || [])[0], doc.qty);
    } else if (job.id === "issue") {
      WMS_OPS.shipProdOut(s, doc.id);
    } else if (job.id === "qcpack") {
      prepareLabel(doc.id);
      const latest = s.labelOrders.find((x) => x.id === doc.id);
      if (latest.status === "待绑定") WMS_OPS.labelBindAll(s, doc.id);
      WMS_OPS.labelFinish(s, doc.id);
    } else if (job.id === "fgin") {
      WMS_OPS.confirmFgIn(s, doc.id);
    } else if (job.id === "move") {
      return "";
    } else {
      return "";
    }
    WMS.save(s);
    return "本单已完成，单据和库存已回写";
  }
  function matchDoc(job, q) {
    const text = q.toLowerCase();
    return (job.docs ? job.docs(state()) : []).find((d) => [d.id, d.po, d.so, d.sku, d.code, d.shipment, d.fnsku, d.rmaId, lineSku(d)].some((v) => String(v || "").toLowerCase() === text));
  }

  function leaveTarget(el) {
    const href = el && el.getAttribute ? (el.getAttribute("href") || "") : "";
    if (href.charAt(0) === "#" && href.indexOf("#/pda") !== 0) return href;
    return (window.WMS_PC_HASH && window.WMS_PC_HASH()) || "#/home";
  }
  function leavePda(ev) {
    if (ev) ev.preventDefault();
    const next = leaveTarget(ev && ev.currentTarget);
    if (window.WMS_LEAVE_PDA) {
      window.WMS_LEAVE_PDA(next);
      return;
    }
    if ((location.hash || "#/home") !== next) location.hash = next;
    if (window.WMS_UI_RENDER) window.WMS_UI_RENDER();
  }

  function bind() {
    document.querySelectorAll(".pda-switch, [data-leave-pc]").forEach((el) => {
      el.onclick = leavePda;
    });
    document.querySelectorAll("[data-pda-go]").forEach((btn) => {
      btn.onclick = () => { location.hash = btn.dataset.pdaGo; };
    });
    const wh = document.getElementById("pdaWh");
    if (wh) wh.onchange = () => { state().currentWh = wh.value; WMS.save(state()); uiState.hint = ""; location.hash = location.hash || "#/pda"; window.WMS_PDA_RENDER && window.WMS_PDA_RENDER(); };
    const scanBtn = document.querySelector("[data-pda-scan]");
    const input = document.getElementById("pdaScan");
    const runScan = () => {
      const route = parseHash(location.hash);
      const q = scanValue();
      uiState.scan = q;
      if (!q) { uiState.hint = "请先扫描或输入内容"; uiState.hintKind = "err"; window.WMS_PDA_RENDER(); return; }
      if (route.page === "pack" || (scanBtn && scanBtn.dataset.pdaScan === "pack")) {
        const found = window.WMS_SCAN ? WMS_SCAN.resolve(q) : null;
        let sku = q;
        let qty = 0;
        if (found && found.error) {
          uiState.packSku = "";
          uiState.packQty = 0;
          uiState.hint = found.error;
          uiState.hintKind = "err";
          window.WMS_PDA_RENDER();
          return;
        }
        if (found && found.sku) {
          sku = found.sku;
          qty = Number(found.qty || 0);
        } else {
          const order = (state().b2d || []).concat(state().b2b || []).concat(state().fba || []).find((d) => d.id === q || d.so === q || d.shipment === q);
          const dpp = (state().dppCodes || []).find((c) => c.code === q);
          sku = dpp ? dpp.sku : (order ? order.sku : q);
          qty = order ? Number(order.qty || 0) : 0;
        }
        const sch = WMS.schemeOf(state(), sku) || schemeOf(sku);
        uiState.packSku = sku;
        uiState.packQty = qty || 300;
        uiState.hint = sch ? "已匹配方案 " + sch.id + (found && found.source ? " · " + found.source : "") : "没有找到已生效包装方案：" + sku;
        uiState.hintKind = sch ? "ok" : "err";
        window.WMS_PDA_RENDER();
        return;
      }
      if (route.page === "job" || (jobOf(route.jobId) && jobOf(route.jobId).custom === "bind") || location.hash.indexOf("#/pda/job/bind") === 0) {
        if (!uiState.bindWo) {
          const wo = (state().labelOrders || []).find((d) => d.id === q);
          if (!wo) { uiState.hint = "工单不存在：" + q; uiState.hintKind = "err"; }
          else {
            try {
              prepareLabel(wo.id);
              WMS.save(state());
              const latest = (state().labelOrders || []).find((d) => d.id === wo.id);
              uiState.bindWo = wo.id;
              uiState.bindN = (latest.bound || []).length;
              uiState.hint = "已识别工单 " + wo.id + "，当前状态 " + latest.status;
              uiState.hintKind = "ok";
              uiState.scan = "";
            } catch (err) {
              uiState.hint = err.message;
              uiState.hintKind = "err";
            }
          }
          window.WMS_PDA_RENDER();
          return;
        }
        try {
          const printed = (state().dppCodes || []).find((c) => c.code === q && c.status === "已打印");
          const next = printed || (state().dppCodes || []).find((c) => c.order === uiState.bindWo && c.status === "已打印");
          if (!next) throw new Error("没有可绑定的已打印 DPP 码");
          WMS_OPS.labelBind(state(), uiState.bindWo, next.code);
          WMS.save(state());
          const latest = (state().labelOrders || []).find((d) => d.id === uiState.bindWo);
          uiState.bindN = (latest.bound || []).length;
          uiState.hint = "已绑定 " + next.code + "（" + uiState.bindN + "/" + latest.qty + "）";
          uiState.hintKind = "ok";
          uiState.scan = "";
        } catch (err) {
          uiState.hint = err.message;
          uiState.hintKind = "err";
        }
        window.WMS_PDA_RENDER();
        return;
      }
      const job = jobOf(route.jobId);
      if (route.page === "list" && job) {
        const doc = matchDoc(job, q);
        if (!doc) { uiState.hint = "没有匹配到单据：" + q; uiState.hintKind = "err"; window.WMS_PDA_RENDER(); return; }
        location.hash = "#/pda/job/" + job.id + "/" + encodeURIComponent(doc.id);
        return;
      }
      if (route.page === "work" && job) {
        if ((uiState.step || 0) >= job.steps.length) {
          location.hash = "#/pda/job/" + job.id;
          return;
        }
        uiState.step = Math.min(job.steps.length, (uiState.step || 0) + 1);
        if (uiState.step >= job.steps.length) {
          try {
            const doc = findDoc(job, route.docId);
            uiState.hint = persistJob(job, doc, q) || "本单已完成";
            uiState.hintKind = "ok";
          } catch (err) {
            uiState.step = job.steps.length - 1;
            uiState.hint = err.message;
            uiState.hintKind = "err";
          }
        } else {
          uiState.hint = "已识别：" + q;
          uiState.hintKind = "ok";
        }
        uiState.scan = "";
        window.WMS_PDA_RENDER();
      }
    };
    if (scanBtn) scanBtn.onclick = runScan;
    document.querySelectorAll("[data-pda-scan]").forEach((btn) => { btn.onclick = runScan; });
    if (input) input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); runScan(); } };
    const reset = document.querySelector("[data-pda-reset]");
    if (reset) reset.onclick = () => { uiState.step = 0; uiState.hint = ""; uiState.scan = ""; window.WMS_PDA_RENDER(); };
    document.querySelectorAll("[data-pda-bindwo]").forEach((btn) => {
      btn.onclick = () => {
        try {
          prepareLabel(btn.dataset.pdaBindwo);
          WMS.save(state());
          const latest = (state().labelOrders || []).find((d) => d.id === btn.dataset.pdaBindwo);
          uiState.bindWo = btn.dataset.pdaBindwo;
          uiState.bindN = (latest.bound || []).length;
          uiState.hint = "工单已备料到 " + latest.status;
          uiState.hintKind = "ok";
        } catch (err) {
          uiState.bindWo = "";
          uiState.hint = err.message;
          uiState.hintKind = "err";
        }
        uiState.scan = "";
        window.WMS_PDA_RENDER();
      };
    });
    const bindReset = document.querySelector("[data-pda-bindreset]");
    if (bindReset) bindReset.onclick = () => { uiState.bindWo = ""; uiState.bindN = 0; uiState.hint = ""; uiState.scan = ""; window.WMS_PDA_RENDER(); };
    if (input) input.focus();
  }

  function resetView() {
    uiState.scan = "";
    uiState.hint = "";
    uiState.step = 0;
    uiState.docId = "";
  }

  window.WMS_PDA = { render, bind, resetView, isHash: (hash) => (hash || "").indexOf("#/pda") === 0 };
})();
