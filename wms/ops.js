(function () {
  function user(state) { return WMS.user(state); }
  function need(state, roles) {
    if (!roles.includes(user(state).role) && user(state).role !== "主管") throw new Error("当前岗位不能执行这个操作");
  }
  function product(state, sku) {
    const p = state.products.find((x) => x.sku === sku);
    if (!p) throw new Error("SKU不存在");
    return p;
  }
  function dgOf(state, sku) { return state.dg.find((d) => d.sku === sku); }
  function logIface(state, system, direction, doc, payload) {
    state.ifaceLogs.unshift({ time: WMS.now(), system, direction, doc, status: "示例成功", payload });
  }

  function dgCheck(state, sku, channel) {
    const p = product(state, sku);
    if (!p.un) return { ok: true, note: "非锂电，不做出库 DG 拦截" };
    const dg = dgOf(state, sku);
    if (!dg || !dg.un383 || !dg.msds) return { ok: false, note: sku + " 缺少 UN38.3 或 MSDS" };
    if (dg.un383Exp && dg.un383Exp < "2026-12-24") return { ok: false, note: sku + " 的 UN38.3 已过期" };
    if (channel === "空运" && dg.section === "IA") return { ok: true, note: "IA 需第9类标和 DGD" };
    return { ok: true, note: dg.un + " / " + dg.section + " 资料有效" };
  }

  function euNeedsCode(state, wh, dest) {
    const warehouse = state.warehouses.find((w) => w.code === wh);
    return !!(warehouse && warehouse.eu) || ["DE", "PL", "EU"].includes(dest);
  }

  function measure(state, sku, l, w, h, netG) {
    const p = product(state, sku);
    const diffs = [["长", p.l, l], ["宽", p.w, w], ["高", p.h, h], ["重量", p.netG, netG]].map(([k, a, b]) => ({
      k, pct: Math.abs(Number(b) - Number(a)) / Number(a) * 100
    }));
    const over = diffs.filter((d) => d.pct > 5);
    state.measurements.unshift({ sku, l: Number(l), w: Number(w), h: Number(h), netG: Number(netG), over: over.length > 0, user: user(state).name, time: WMS.now() });
    if (over.length) {
      state.exceptions.unshift({ id: "EX-M-" + sku, type: "新品测量差异", ref: sku, status: "待处理", note: "差异超过 5%，需复核包装方案" });
    }
    WMS.audit(state, "新品测量", sku, "", over.length ? "超差" : "在阈值内");
    return over;
  }

  function importSchemeLine(state, text) {
    const [sku, l1, n, l3, m] = text.split(/[,\t]/).map((s) => s.trim());
    product(state, sku);
    if (!state.materials.some((x) => x.code === l1)) throw new Error("产品盒不存在");
    if (!state.materials.some((x) => x.code === l3)) throw new Error("外箱不存在");
    const id = "IMP-" + sku;
    state.schemes.unshift({ id, sku, channel: "导入", l1, l2: "SB-50", n: Number(n), l3, m: Number(m), status: "待审核", version: 1 });
    WMS.audit(state, "导入包装方案", id, "", "待主管和PMC确认");
  }

  function mixedPack(state, lines) {
    const parsed = lines.split(/\n/).map((s) => s.trim()).filter(Boolean).map((line) => {
      const [sku, qty] = line.split(/[,\t]/).map((x) => x.trim());
      return { sku, qty: Number(qty), product: product(state, sku) };
    });
    let weight = 0;
    let volume = 0;
    parsed.forEach((line) => {
      weight += line.product.netG * line.qty;
      volume += line.product.l * line.product.w * line.product.h * line.qty;
    });
    const box = state.materials.find((m) => m.code === "CT-A");
    const boxVol = box.l * box.w * box.h * 0.7;
    const byWeight = Math.ceil(weight / (23 * 1000));
    const byVol = Math.ceil(volume / boxVol);
    return { lines: parsed, weight, cartons: Math.max(1, byWeight, byVol), note: "同SKU先整箱，零散按体积和 23kg 限制估算外箱数" };
  }

  function issueMaterial(state, code, qty) {
    const row = state.materialStock.find((r) => r.code === code);
    if (!row || row.qty < qty) throw new Error("包材或标签库存不足");
    row.qty -= Number(qty);
    state.materialIssues.unshift({ code, qty: Number(qty), user: user(state).name, time: WMS.now() });
    WMS.audit(state, "包材领用", code, "", String(qty));
  }

  function dimOf(row) {
    return window.WMS_BIZ ? WMS_BIZ.dims(row) : { bizType: (row && row.bizType) || "标准品", custCode: (row && row.custCode) || "CS", custMark: (row && row.custMark) || "" };
  }
  function withDim(base, src) {
    return Object.assign({}, base, dimOf(src || base));
  }

  function moveStock(state, sku, from, to, qty) {
    need(state, ["上架员", "仓管"]);
    const src = state.inventory.find((r) => r.wh === state.currentWh && r.cell === from && r.sku === sku && r.status === "available");
    if (!src || src.qty < qty) throw new Error("源库位可用库存不足");
    const target = state.locations.find((l) => l.code === to && l.wh === state.currentWh);
    if (!target) throw new Error("目标库位不存在");
    if (window.WMS_BIZ) WMS_BIZ.assertOemLoc(state, target.code, dimOf(src).bizType);
    WMS.removeStock(state, src, Number(qty), "移库", "MV-" + sku);
    WMS.addStock(state, withDim({ wh: state.currentWh, zone: target.zone, cell: target.code, sku, batch: src.batch, status: "available", qty: Number(qty) }, src), "移库", "MV-" + sku);
    state.moves.unshift({ sku, from, to, qty: Number(qty), user: user(state).name });
    WMS.audit(state, "移库", sku, from, to);
  }

  function freeze(state, sku, batch, on) {
    const rows = state.inventory.filter((r) => r.wh === state.currentWh && r.sku === sku && r.batch === batch && r.status === (on ? "available" : "frozen"));
    if (!rows.length) throw new Error(on ? "没有可冻结的可用库存" : "没有已冻结库存");
    rows.forEach((row) => {
      WMS.removeStock(state, row, row.qty, on ? "冻结" : "解冻", batch);
      WMS.addStock(state, { ...row, status: on ? "frozen" : "available" }, on ? "冻结" : "解冻", batch);
    });
    WMS.audit(state, on ? "冻结库存" : "解冻库存", sku, batch, on ? "frozen" : "available");
  }

  function createCount(state, kind) {
    const id = "CNT-" + String(state.counts.length + 1).padStart(3, "0");
    const lines = state.inventory.filter((r) => r.wh === state.currentWh && r.status === "available").map((r) => ({ sku: r.sku, cell: r.cell, batch: r.batch, system: r.qty, counted: null }));
    state.counts.unshift({ id, kind, wh: state.currentWh, status: "待盲盘", lines });
    WMS.audit(state, "创建盘点", id, "", kind);
    return id;
  }

  function submitCount(state, id, countedText) {
    const doc = state.counts.find((c) => c.id === id);
    if (!doc || doc.status !== "待盲盘") throw new Error("盘点单不能提交");
    const counted = countedText.split(/\n/).map((s) => s.trim()).filter(Boolean);
    doc.lines.forEach((line, idx) => { line.counted = Number(counted[idx] || 0); });
    doc.status = doc.lines.some((l) => l.counted !== l.system) ? "待复盘审批" : "已完成";
    WMS.audit(state, "提交盲盘", id, "待盲盘", doc.status);
  }

  function approveCount(state, id) {
    if (user(state).role !== "主管") throw new Error("只有主管可以审批盘点差异");
    const doc = state.counts.find((c) => c.id === id);
    if (!doc || doc.status !== "待复盘审批") throw new Error("没有待审批差异");
    doc.lines.forEach((line) => {
      const diff = line.counted - line.system;
      if (!diff) return;
      const row = state.inventory.find((r) => r.wh === doc.wh && r.cell === line.cell && r.sku === line.sku && r.batch === line.batch && r.status === "available" && (!window.WMS_BIZ || WMS_BIZ.match(r, line)));
      if (diff > 0) WMS.addStock(state, withDim({ wh: doc.wh, zone: row ? row.zone : doc.wh + "-STO", cell: line.cell, sku: line.sku, batch: line.batch, status: "available", qty: diff }, line), "盘盈", id);
      else WMS.removeStock(state, withDim({ wh: doc.wh, cell: line.cell, sku: line.sku, batch: line.batch, status: "available" }, line), Math.abs(diff), "盘亏", id);
    });
    doc.status = "已完成";
    WMS.audit(state, "审批盘点差异", id, "待复盘审批", "已完成");
  }

  function unpack(state, cartonId) {
    const carton = state.cartons.find((c) => c.id === cartonId);
    if (!carton || carton.status !== "在库") throw new Error("箱库存不可拆");
    carton.status = "已拆箱";
    WMS.addStock(state, withDim({ wh: carton.wh, zone: carton.wh + "-PCK", cell: carton.wh + "-01-A2", sku: carton.sku, batch: "UNPACK-" + carton.id, status: "available", qty: carton.qty }, carton), "拆箱", carton.id);
    WMS.audit(state, "拆箱", carton.id, "在库", "已拆箱");
  }

  function acceptLabel(state, id) {
    const doc = state.labelOrders.find((x) => x.id === id);
    if (!doc || doc.status !== "待接收") throw new Error("工单不能接收");
    doc.status = "待备料";
    logIface(state, "PMC", "回写", id, "工单已接收");
    WMS.audit(state, "接收贴标工单", id, "待接收", "待备料");
  }

  function labelPick(state, id) {
    need(state, ["贴标员", "拣货员"]);
    const doc = state.labelOrders.find((x) => x.id === id);
    if (!doc || doc.status !== "待备料") throw new Error("工单不能备料");
    const want = dimOf(doc.bizType ? doc : { bizType: "标准品", custCode: "CS" });
    const pickDim = want.bizType === "OEM" ? { bizType: "OEM", custCode: "待指定" } : want;
    const row = state.inventory.find((r) => r.wh === "WH755" && r.sku === doc.sourceSku && r.status === "available" && r.qty >= doc.qty && (!window.WMS_BIZ || WMS_BIZ.match(r, pickDim)));
    if (!row) throw new Error("深圳1仓可用电池不足");
    WMS.removeStock(state, row, doc.qty, "贴标领料", id);
    issueMaterial(state, "PB-C18", doc.qty);
    issueMaterial(state, "LBL-CS", doc.qty);
    issueMaterial(state, "LBL-DPP", doc.qty);
    doc.status = "待打印";
    logIface(state, "PMC", "回写", id, "领料完成");
    WMS.audit(state, "贴标领料", id, "待备料", "待打印");
  }

  function labelPrint(state, id) {
    const doc = state.labelOrders.find((x) => x.id === id);
    if (!doc || doc.status !== "待打印") throw new Error("工单不能打印");
    for (let i = 0; i < doc.qty; i++) {
      const code = "CS18650-P" + String(state.dppCodes.length + 1).padStart(3, "0");
      state.dppCodes.unshift({ code, sku: doc.targetSku, batch: "LBL-" + id, status: "已打印", wh: "WH755", order: id });
    }
    state.printJobs.unshift({ id: "PRN-" + id, type: "CS标/DPP码", qty: doc.qty, status: "已生成预览" });
    doc.status = "待绑定";
    WMS.audit(state, "打印标签", id, "待打印", "待绑定");
  }

  function labelBind(state, id, code) {
    const doc = state.labelOrders.find((x) => x.id === id);
    if (!doc || doc.status !== "待绑定") throw new Error("工单不能绑定");
    const item = state.dppCodes.find((c) => c.code === code);
    if (!item) throw new Error("码不在码池中");
    if (item.status !== "已打印") throw new Error("重复绑定或状态不允许");
    item.status = "已绑定";
    item.order = id;
    doc.bound.push(code);
    if (doc.bound.length >= doc.qty) doc.status = "待QC装箱";
    logIface(state, "DPP", "回写", code, "贴码绑定 " + id);
    WMS.audit(state, "贴码绑定", code, "已打印", "已绑定");
  }

  function labelBindAll(state, id) {
    const doc = state.labelOrders.find((x) => x.id === id);
    if (!doc || doc.status !== "待绑定") throw new Error("工单不能绑定");
    state.dppCodes.filter((c) => c.order === id && c.status === "已打印").forEach((c) => labelBind(state, id, c.code));
  }

  function labelFinish(state, id) {
    const doc = state.labelOrders.find((x) => x.id === id);
    if (!doc || doc.status !== "待QC装箱") throw new Error("请先完成贴码绑定");
    if (doc.bound.length < doc.qty) throw new Error("仍有电池未绑定 DPP 码");
    const cartonId = "CTN-LBL-" + id.slice(-2);
    const finishDim = dimOf(doc);
    const finishCell = finishDim.bizType === "OEM" && window.WMS_BIZ ? (WMS_BIZ.oemCell(state, "WH755") || "WH755-OEM-01") : "WH755-160-F2";
    const finishLoc = state.locations.find((l) => l.code === finishCell) || { zone: "WH755-STO", code: finishCell };
    state.cartons.unshift({ id: cartonId, wh: "WH755", cell: finishLoc.code, sku: doc.targetSku, qty: doc.qty, scheme: "SCH-18650", status: "在库", codes: doc.bound.slice(), bizType: finishDim.bizType, custCode: finishDim.custCode, custMark: finishDim.custMark });
    WMS.addStock(state, withDim({ wh: "WH755", zone: finishLoc.zone, cell: finishLoc.code, sku: doc.targetSku, batch: "FG-" + id, status: "available", qty: doc.qty }, finishDim), "贴标成品入库", id);
    doc.status = "已完成";
    doc.carton = cartonId;
    state.fgIns = state.fgIns || [];
    if (!state.fgIns.some((row) => row.source === id)) {
      state.fgIns.unshift(withDim({
        id: "FG-" + id, sku: doc.targetSku, qty: doc.qty, carton: cartonId, cell: finishLoc.code,
        status: "已完成", source: id, user: user(state).name, time: WMS.now(), wh: "WH755"
      }, finishDim));
    }
    logIface(state, "PMC", "回写", id, "完工 " + doc.qty);
    WMS.audit(state, "贴标完工入库", id, "待QC装箱", cartonId);
  }

  function shipGuard(state, order) {
    const dg = dgCheck(state, order.sku, "快递");
    if (!dg.ok) {
      state.exceptions.unshift({ id: "EX-" + order.id, type: "DG校验失败", ref: order.id, status: "待处理", note: dg.note });
      throw new Error(dg.note);
    }
    if (euNeedsCode(state, order.wh, order.dest)) {
      const code = (order.scanned || "").trim();
      const hit = state.dppCodes.find((c) => c.code === code && c.status === "已绑定");
      if (!hit) {
        state.exceptions.unshift({ id: "EX-" + order.id, type: "DPP未绑码", ref: order.id, status: "待处理", note: "EU 出库无码不出" });
        throw new Error("发往欧盟必须扫描已绑定的 DPP 码");
      }
      hit.status = "已出库";
      hit.order = order.id;
      logIface(state, "DPP", "回写", code, "出库绑定 " + order.id);
    }
  }

  function deductAvailable(state, wh, sku, qty, docType, docNo, dim) {
    let left = qty;
    const want = dimOf(dim || { bizType: "标准品", custCode: "CS" });
    if (want.bizType === "OEM" && (!want.custCode || want.custCode === "待指定")) throw new Error("OEM 出库必须先指定客户");
    state.inventory.filter((r) => r.wh === wh && r.sku === sku && r.status === "available" && (!window.WMS_BIZ || WMS_BIZ.match(r, want))).forEach((row) => {
      if (left <= 0) return;
      const take = Math.min(left, row.qty);
      WMS.removeStock(state, row, take, docType, docNo);
      left -= take;
    });
    if (left > 0) throw new Error("可用库存不足");
  }

  function lockForOrder(state, doc) {
    if (doc.stockLocked) return;
    const want = dimOf(doc);
    if (want.bizType === "OEM" && (!want.custCode || want.custCode === "待指定")) throw new Error("OEM 出库必须先指定客户");
    let left = Number(doc.qty);
    const takes = [];
    state.inventory.filter((r) => r.wh === doc.wh && r.sku === doc.sku && r.status === "available" && (!window.WMS_BIZ || WMS_BIZ.match(r, want))).forEach((row) => {
      if (left <= 0) return;
      const take = Math.min(left, row.qty);
      takes.push({
        wh: row.wh, zone: row.zone, cell: row.cell, sku: row.sku, batch: row.batch, qty: take,
        bizType: row.bizType, custCode: row.custCode, custMark: row.custMark
      });
      left -= take;
    });
    if (left > 0) throw new Error("可用库存不足，不能锁定");
    takes.forEach((row) => {
      WMS.removeStock(state, Object.assign({}, row, { status: "available" }), row.qty, "出库锁定", doc.id);
      WMS.addStock(state, Object.assign({}, row, { status: "locked" }), "出库锁定", doc.id);
    });
    doc.locks = takes;
    doc.stockLocked = true;
  }

  function shipLocked(state, doc, docType) {
    if (doc.stockLocked && doc.locks && doc.locks.length) {
      doc.locks.forEach((row) => {
        WMS.removeStock(state, Object.assign({}, row, { status: "locked" }), row.qty, docType, doc.id);
      });
      doc.locks = [];
      doc.stockLocked = false;
      return;
    }
    deductAvailable(state, doc.wh, doc.sku, doc.qty, docType, doc.id, doc);
  }

  function b2bAdvance(state, id, scanned) {
    const doc = state.b2b.find((x) => x.id === id);
    if (!doc) throw new Error("B2B 出库单不存在");
    const flow = ["待拣货", "待QC", "待装箱", "待交接", "已出库"];
    if (doc.status === "待拣货") { need(state, ["拣货员"]); lockForOrder(state, doc); doc.status = "待QC"; }
    else if (doc.status === "待QC") { need(state, ["QC"]); doc.status = "待装箱"; }
    else if (doc.status === "待装箱") {
      const scheme = WMS.schemeOf(state, doc.sku);
      if (!scheme) throw new Error("没有已审核包装方案");
      doc.plan = WMS.cartonPlan(scheme, doc.qty);
      doc.status = "待交接";
    } else if (doc.status === "待交接") {
      doc.scanned = scanned || "";
      shipGuard(state, doc);
      shipLocked(state, doc, "B2B出库");
      doc.status = "已出库";
      logIface(state, "TMS", "回写", doc.id, "示例运单 TMS-" + doc.id);
      logIface(state, "ERP", "回写", doc.id, "出库完成");
    } else throw new Error("出库单已完成");
    WMS.audit(state, "B2B作业", id, "", doc.status);
    return flow;
  }

  function makeWave(state) {
    const open = state.b2d.filter((o) => o.wh === state.currentWh && o.status === "待组波");
    if (!open.length) throw new Error("当前仓库没有待组波订单");
    const id = "WV-" + String(state.waves.length + 1).padStart(3, "0");
    open.forEach((o) => { o.status = "待拣货"; o.wave = id; });
    state.waves.unshift({ id, orders: open.map((o) => o.id), status: "待拣货" });
    WMS.audit(state, "生成波次", id, "", String(open.length));
  }

  function b2dAdvance(state, id, scanned, weight) {
    const doc = state.b2d.find((x) => x.id === id);
    if (!doc) throw new Error("B2D 订单不存在");
    if (doc.status === "待拣货" || doc.status === "待组波") { lockForOrder(state, doc); doc.status = "待复核"; }
    else if (doc.status === "待复核") {
      doc.scanned = scanned || "";
      if (doc.sku && scanned && scanned !== doc.sku && !state.dppCodes.some((c) => c.code === scanned)) throw new Error("复核商品与订单不一致");
      shipGuard(state, doc);
      doc.status = "待称重";
    } else if (doc.status === "待称重") {
      const p = product(state, doc.sku);
      const expect = p.netG * doc.qty;
      const actual = Number(weight || expect);
      if (Math.abs(actual - expect) / expect > 0.05) throw new Error("称重差异超过 5%");
      doc.weight = actual;
      doc.status = "待交接";
      logIface(state, "TMS", "获取面单", doc.id, "示例面单，含 DG 信息");
    } else if (doc.status === "待交接") {
      shipLocked(state, doc, "B2D出库");
      doc.status = "已出库";
      logIface(state, "ERP", "回写", doc.id, "跟踪号已回传");
    } else throw new Error("当前状态不能继续");
    WMS.audit(state, "B2D作业", id, "", doc.status);
  }

  function sowWave(state) {
    const wave = state.waves[0];
    if (!wave) throw new Error("请先生成波次");
    const orders = state.b2d.filter((o) => o.wave === wave.id);
    state.wall.slots = orders.map((o, idx) => ({ slot: "A" + (idx + 1), order: o.id, sku: o.sku, qty: o.qty }));
    WMS.audit(state, "播种分拣", wave.id, "", String(orders.length));
  }

  function splitParcel(state, id) {
    const doc = state.b2d.find((x) => x.id === id);
    if (!doc || doc.qty < 2) throw new Error("该订单不需要拆包");
    doc.parcels = 2;
    WMS.audit(state, "拆包", id, "1", "2");
  }

  function fbaAdvance(state, id) {
    const doc = state.fba.find((x) => x.id === id);
    if (!doc) throw new Error("FBA 货件不存在");
    if (doc.status === "待贴标") { lockForOrder(state, doc); doc.status = "待装箱"; }
    else if (doc.status === "待装箱") {
      const scheme = WMS.schemeOf(state, doc.sku);
      if (!scheme) throw new Error("没有包装方案");
      const box = state.materials.find((m) => m.code === scheme.l3);
      const p = product(state, doc.sku);
      const plan = WMS.cartonPlan(scheme, doc.qty);
      const weight = (plan.perBox * p.netG + box.tareG) / 1000;
      const side = Math.max(box.l, box.w, box.h) / 10;
      if (weight > 23 || side > 63.5) throw new Error("超过 FBA 单箱 23kg 或单边 63.5cm");
      doc.plan = { ...plan, weight, side };
      doc.status = "待发运";
    } else if (doc.status === "待发运") {
      shipLocked(state, doc, "FBA出库");
      doc.status = "已出库";
      logIface(state, "TMS", "回写", doc.shipment, "FBA 发运");
    }
    WMS.audit(state, "FBA作业", id, "", doc.status);
  }

  function createTransfer(state, to, sku, qty, form) {
    if (window.WMS_MASTER) {
      window.WMS_MASTER.assertWhActive(state, state.currentWh);
      window.WMS_MASTER.assertWhActive(state, to);
    }
    if (state.currentWh !== "WH755") throw new Error("只有深圳1仓已贴标成品可调往海外仓");
    product(state, sku);
    const dim = form ? (window.WMS_BIZ ? WMS_BIZ.assertForm(state, form, { inbound: false }) : dimOf(form)) : { bizType: "标准品", custCode: "CS", custMark: "" };
    const id = "TR-" + String(state.transfers.length + 1).padStart(2, "0") + Date.now().toString().slice(-4);
    state.transfers.unshift(withDim({ id, from: "WH755", to, sku, qty: Number(qty), status: "待出库", node: "待出库", cartons: [] }, dim));
    WMS.audit(state, "创建调拨计划", id, "", to);
    return id;
  }

  function recordTransferDiff(state, id, received) {
    const doc = state.transfers.find((x) => x.id === id);
    if (!doc) throw new Error("调拨单不存在");
    const qty = Number(received);
    state.transferDiffs.unshift({ id, plan: doc.qty, received: qty, diff: qty - doc.qty, status: qty === doc.qty ? "无差异" : "待对账" });
    WMS.audit(state, "调拨对账", id, String(doc.qty), String(qty));
  }

  function transferAdvance(state, id, carton, received) {
    const doc = state.transfers.find((x) => x.id === id);
    if (!doc) throw new Error("调拨单不存在");
    if (doc.status === "待出库") {
      if (doc.from !== "WH755") throw new Error("只有深圳贴标成品可调往海外仓");
      deductAvailable(state, doc.from, doc.sku, doc.qty, "调拨出库", doc.id, doc);
      const inCell = dimOf(doc).bizType === "OEM" && window.WMS_BIZ ? (WMS_BIZ.oemCell(state, doc.to) || doc.to + "-OEM-01") : doc.to + "-01-A1";
      const inLoc = state.locations.find((l) => l.code === inCell) || { zone: doc.to + "-STO", code: inCell };
      WMS.addStock(state, withDim({ wh: doc.to, zone: inLoc.zone, cell: inLoc.code, sku: doc.sku, batch: "TR-" + doc.id, status: "in_transit", qty: doc.qty }, doc), "调拨在途", doc.id);
      doc.cartons = ["CTN-" + doc.id];
      doc.status = "在途";
      doc.node = "已订舱";
    } else if (doc.status === "在途") {
      const nodes = ["已订舱", "已开船", "到港", "清关", "派送", "到仓"];
      const idx = nodes.indexOf(doc.node);
      doc.node = nodes[Math.min(nodes.length - 1, idx + 1)];
      if (doc.node === "到仓") doc.status = "待签收";
    } else if (doc.status === "待签收") {
      if (carton && !doc.cartons.includes(carton)) throw new Error("箱号不属于这张调拨单");
      const row = state.inventory.find((r) => r.wh === doc.to && r.batch === "TR-" + doc.id && r.status === "in_transit" && (!window.WMS_BIZ || WMS_BIZ.match(r, doc)));
      if (!row) throw new Error("没有在途库存");
      const qty = received == null || received === "" ? doc.qty : Number(received);
      if (!qty || qty <= 0) throw new Error("签收数量必须大于 0");
      if (qty > doc.qty) throw new Error("签收数量不能大于调出数量");
      WMS.removeStock(state, row, row.qty, "调拨签收", doc.id);
      WMS.addStock(state, withDim({ wh: doc.to, zone: row.zone, cell: row.cell, sku: doc.sku, batch: "TR-" + doc.id, status: "available", qty }, doc), "调拨上架", doc.id);
      doc.status = "已完成";
      doc.received = qty;
      recordTransferDiff(state, id, qty);
    } else throw new Error("调拨单已完成");
    WMS.audit(state, "调拨作业", id, "", doc.status + "/" + doc.node);
  }

  function salesStep(status) {
    return {
      待组波: "待拣货", 待拣货: "待拣货", 待贴标: "待拣货",
      待QC: "待复核", 待复核: "待复核",
      待装箱: "待出库确认", 待称重: "待出库确认",
      待交接: "待交接", 待发运: "待交接",
      已出库: "已出库", 已取消: "已取消", 待回库: "待回库"
    }[status] || status;
  }

  function salesOrder(state, type, id) {
    if (type === "B2B") return state.b2b.find((x) => x.id === id);
    if (type === "B2D") return state.b2d.find((x) => x.id === id);
    if (type === "FBA") return state.fba.find((x) => x.id === id);
    return null;
  }

  function salesAdvance(state, type, id, payload) {
    const scanned = String((payload && payload.scanned) || "").trim();
    const weight = payload && payload.weight;
    const doc = salesOrder(state, type, id);
    if (!doc) throw new Error("销售出库单不存在");
    if (doc.status === "已出库" || doc.status === "已取消") throw new Error("出库单已完成");
    const step = salesStep(doc.status);
    if (step === "待拣货") {
      if (type === "B2D" && doc.status === "待组波") doc.wave = doc.wave || "WV-SALES";
      if (type === "FBA" && !doc.fnsku) throw new Error("FBA 货件缺少 FNSKU");
      lockForOrder(state, doc);
      doc.status = type === "B2B" ? "待QC" : type === "FBA" ? "待装箱" : "待复核";
      if (type === "FBA") doc.status = "待复核";
    } else if (step === "待复核") {
      if (!scanned) throw new Error("出库复核必须扫描商品或 DPP 码");
      const dppHit = state.dppCodes.find((c) => c.code === scanned && (c.status === "已绑定" || c.status === "已出库"));
      if (type === "FBA" && scanned !== doc.fnsku && scanned !== doc.sku && !dppHit) throw new Error("FNSKU 或SKU与货件不一致");
      if (type !== "FBA" && scanned !== doc.sku && !dppHit) throw new Error("复核商品与订单不一致");
      const dest = doc.dest || (type === "FBA" && String(doc.fc || "").indexOf("DTM") === 0 ? "DE" : doc.dest);
      let guardScan = scanned;
      if (euNeedsCode(state, doc.wh, dest) && !(dppHit && dppHit.status === "已绑定")) {
        const auto = state.dppCodes.find((c) => c.sku === doc.sku && c.status === "已绑定" && (!c.wh || c.wh === doc.wh));
        if (!auto) throw new Error("发往欧盟必须扫描已绑定的 DPP 码");
        guardScan = auto.code;
      }
      const guardDoc = Object.assign({}, doc, { scanned: guardScan, dest });
      shipGuard(state, guardDoc);
      doc.scanned = scanned;
      doc.review = { dg: true, dpp: true, user: user(state).name, time: WMS.now() };
      doc.status = type === "B2B" ? "待装箱" : type === "B2D" ? "待称重" : "待装箱";
    } else if (step === "待出库确认") {
      if (type === "B2D") {
        const p = product(state, doc.sku);
        const expect = p.netG * doc.qty;
        const actual = Number(weight || expect);
        if (Math.abs(actual - expect) / expect > 0.05) throw new Error("称重差异超过 5%");
        doc.weight = actual;
        doc.status = "待交接";
      } else {
        const scheme = WMS.schemeOf(state, doc.sku);
        if (!scheme) throw new Error("没有已审核包装方案");
        const plan = WMS.cartonPlan(scheme, doc.qty);
        if (type === "FBA") {
          const box = state.materials.find((m) => m.code === scheme.l3);
          const p = product(state, doc.sku);
          const w = (plan.perBox * p.netG + box.tareG) / 1000;
          const side = Math.max(box.l, box.w, box.h) / 10;
          if (w > 23 || side > 63.5) throw new Error("超过 FBA 单箱 23kg 或单边 63.5cm");
          doc.plan = { ...plan, weight: w, side };
          doc.status = "待发运";
        } else {
          doc.plan = plan;
          doc.status = "待交接";
        }
      }
    } else if (step === "待交接") {
      shipLocked(state, doc, type + "出库");
      doc.status = "已出库";
      logIface(state, "TMS", "回写", doc.id, "出库交接完成");
      logIface(state, "ERP", "回写", doc.id, "出库完成");
    } else throw new Error("当前状态不能继续");
    WMS.audit(state, "销售出库", id, type, salesStep(doc.status));
  }

  function confirmFgIn(state, id) {
    const doc = (state.fgIns || []).find((x) => x.id === id);
    if (!doc || doc.status !== "待入库") throw new Error("成品入库单不能确认");
    const loc = (state.locations || []).find((l) => l.code === doc.cell && l.wh === (doc.wh || "WH755"));
    if (!loc) throw new Error("上架库位不存在");
    if (window.WMS_BIZ) WMS_BIZ.assertOemLoc(state, loc.code, dimOf(doc).bizType);
    WMS.addStock(state, withDim({ wh: loc.wh, zone: loc.zone, cell: loc.code, sku: doc.sku, batch: "FG-" + doc.id, status: "available", qty: doc.qty }, doc), "贴标成品入库", doc.id);
    if (doc.carton) {
      state.cartons.unshift(withDim({ id: doc.carton, wh: loc.wh, zone: loc.zone, cell: loc.code, sku: doc.sku, qty: doc.qty, batch: "FG-" + doc.id, scheme: (state.products.find((p) => p.sku === doc.sku) || {}).scheme || "", schemeVer: 1, status: "在库", lines: [withDim({ sku: doc.sku, batch: "FG-" + doc.id, qty: doc.qty }, doc)] }, doc));
    }
    doc.status = "已完成";
    doc.user = user(state).name;
    doc.time = WMS.now();
    WMS.audit(state, "成品入库", doc.id, "待入库", "已完成");
  }

  function createFgIn(state, form) {
    const sku = String(form.sku || "").trim();
    const qty = Number(form.qty);
    const cell = String(form.cell || "").trim();
    if (!sku) throw new Error("请选择SKU");
    if (!qty || qty <= 0) throw new Error("数量必须大于 0");
    if (!cell) throw new Error("请选择库位");
    product(state, sku);
    const dim = window.WMS_BIZ ? WMS_BIZ.assertForm(state, form, { inbound: true }) : dimOf(form);
    if (window.WMS_BIZ) WMS_BIZ.assertOemLoc(state, cell, dim.bizType);
    const id = "FG-" + Date.now().toString().slice(-8);
    state.fgIns = state.fgIns || [];
    state.fgIns.unshift(withDim({ id, sku, qty, carton: String(form.carton || "").trim(), cell, status: "待入库", source: String(form.source || "成品入库"), user: "", time: "", wh: form.wh || state.currentWh }, dim));
    WMS.audit(state, "新增成品入库", id, "", sku);
    return id;
  }

  function shipProdOut(state, id) {
    const doc = (state.prodOuts || []).find((x) => x.id === id);
    if (!doc || doc.status !== "待出库") throw new Error("生产领料单不能出库");
    if (doc.kind === "包材领料") {
      const row = (state.materialStock || []).find((r) => r.code === doc.code && r.wh === doc.wh);
      if (!row || (row.available != null ? row.available : row.qty) < doc.qty) throw new Error("包材库存不足");
      row.qty -= doc.qty;
      if (row.available != null) row.available = Math.max(0, row.available - doc.qty);
      state.materialIssues.unshift({ id: "MI-" + doc.id, code: doc.code, qty: doc.qty, user: user(state).name, time: WMS.now(), ref: doc.id, wh: doc.wh, cell: row.cell });
    } else {
      deductAvailable(state, doc.wh, doc.sku, doc.qty, "生产领料出库", doc.id, doc);
    }
    doc.status = "已出库";
    doc.user = user(state).name;
    doc.time = WMS.now();
    WMS.audit(state, "生产领料出库", doc.id, "待出库", "已出库");
  }

  function createProdOut(state, form) {
    const kind = form.kind || "成品领料";
    const qty = Number(form.qty);
    if (!qty || qty <= 0) throw new Error("数量必须大于 0");
    if (kind === "包材领料" && !form.code) throw new Error("请选择包材");
    if (kind !== "包材领料" && !form.sku) throw new Error("请选择SKU");
    const id = "PL-" + Date.now().toString().slice(-8);
    state.prodOuts = state.prodOuts || [];
    const dim = kind === "包材领料" ? { bizType: "标准品", custCode: "CS", custMark: "" } : (window.WMS_BIZ ? WMS_BIZ.assertForm(state, form, { inbound: false }) : dimOf(form));
    state.prodOuts.unshift(withDim({ id, kind, sku: form.sku || "", code: form.code || "", qty, wh: form.wh || state.currentWh, dest: form.dest || "生产领料", status: "待出库", user: "", time: "" }, dim));
    WMS.audit(state, "新增生产领料", id, "", kind);
    return id;
  }

  function createOtherOut(state, form) {
    const sku = String(form.sku || "").trim();
    const qty = Number(form.qty);
    const reason = String(form.reason || "").trim();
    if (!sku) throw new Error("请选择SKU");
    if (!qty || qty <= 0) throw new Error("数量必须大于 0");
    if (!reason) throw new Error("请填写出库原因");
    const id = "OO-" + Date.now().toString().slice(-8);
    const wh = form.wh || state.currentWh;
    const dim = window.WMS_BIZ ? WMS_BIZ.assertForm(state, form, { inbound: false }) : dimOf(form);
    deductAvailable(state, wh, sku, qty, "其他出库", id, dim);
    state.otherOuts = state.otherOuts || [];
    state.otherOuts.unshift(withDim({ id, sku, qty, reason, status: "已出库", user: user(state).name, time: WMS.now(), wh }, dim));
    WMS.audit(state, "其他出库", id, "", reason);
    return id;
  }

  function receiveReturn(state, id, result) {
    const doc = state.returns.find((x) => x.id === id);
    if (!doc || doc.status !== "待签收") throw new Error("退货单不能签收");
    const code = state.dppCodes.find((c) => c.code === doc.dpp);
    if (doc.dpp && !code) throw new Error("DPP 码无法识别原出库");
    doc.result = result;
    doc.status = "已完成";
    if (result === "良品") WMS.addStock(state, withDim({ wh: state.currentWh, zone: state.currentWh + "-RTN", cell: state.currentWh + "-RTN-01", sku: doc.sku, batch: "RTN-" + id, status: "available", qty: doc.qty }, doc), "销售退货", id);
    else WMS.addStock(state, withDim({ wh: state.currentWh, zone: state.currentWh + "-NG", cell: state.currentWh + "-NG-01", sku: doc.sku, batch: "RTN-" + id, status: "defective", qty: doc.qty }, doc), "退货不良", id);
    if (code) { code.status = result === "报废" ? "报废" : "退回"; logIface(state, "DPP", "回写", code.code, code.status); }
    WMS.audit(state, "销售退货", id, "待签收", result);
  }

  function otherInbound(state, sku, qty, reason) {
    const dim = { bizType: "标准品", custCode: "CS", custMark: "" };
    WMS.addStock(state, withDim({ wh: state.currentWh, zone: state.currentWh + "-RCV", cell: state.currentWh + "-RCV-01", sku, batch: "OTH-" + Date.now().toString().slice(-4), status: "available", qty: Number(qty) }, dim), "其他入库", reason);
    state.otherIns.unshift(withDim({ sku, qty: Number(qty), reason, user: user(state).name }, dim));
    WMS.audit(state, "其他入库", sku, "", reason);
  }

  function handleDefect(state, id, action) {
    const doc = state.defects.find((x) => x.id === id);
    if (!doc) throw new Error("不良记录不存在");
    doc.status = action;
    if (action === "退供应商") state.supplierReturns.unshift(withDim({ id: "VR-" + id, sku: doc.sku, qty: doc.qty, status: "待出库" }, doc));
    WMS.audit(state, "不良品处理", id, "待处理", action);
    if (window.WMS_RMA) window.WMS_RMA.onDefectHandled(state, doc);
  }

  function shipSupplierReturn(state, id) {
    const doc = state.supplierReturns.find((x) => x.id === id);
    if (!doc || doc.status !== "待出库") throw new Error("退货单不能出库");
    doc.status = "已出库";
    logIface(state, "采购", "回写", id, "供应商退货，待扣款");
    WMS.audit(state, "供应商退货", id, "待出库", "已出库");
  }

  function resolveException(state, id) {
    const doc = state.exceptions.find((x) => x.id === id);
    if (!doc) throw new Error("异常不存在");
    doc.status = "已关闭";
    WMS.audit(state, "关闭异常", id, "待处理", "已关闭");
  }

  function judgeCancel(state, id) {
    const doc = state.cancels.find((x) => x.id === id);
    const order = state.b2d.find((o) => o.id === doc.order);
    if (!order) throw new Error("订单不存在");
    if (order.status === "待组波" || order.status === "待拣货") { order.status = "已取消"; doc.result = "未拣货，已释放"; }
    else if (order.status === "已出库") doc.result = "已交接，拦截失败";
    else { order.status = "待回库"; doc.result = "已拣货，等待回库上架"; }
    doc.status = "已判定";
    WMS.audit(state, "截单判定", id, "", doc.result);
  }

  function ensureDpp(state) {
    state.dppCodes = state.dppCodes || [];
    state.dppSegments = state.dppSegments || [];
    state.dppIntercepts = state.dppIntercepts || [];
    state.dppBinds = state.dppBinds || [];
    state.dppEvents = state.dppEvents || [];
    state.dppTasks = state.dppTasks || [];
    state.dppLogs = state.dppLogs || [];
  }

  function dppLog(state, page, event, doc, result, cost) {
    ensureDpp(state);
    state.dppLogs.unshift({ page, time: WMS.now().replace("T", " ").slice(0, 16), event, doc, result: result || "成功", cost: cost || "120 ms" });
  }

  function nextCode(state, sku) {
    const prefix = String(sku || "CS").replace(/[^A-Z0-9]/gi, "").slice(0, 8).toUpperCase();
    return prefix + "-" + String(state.dppCodes.length + 1).padStart(6, "0");
  }

  function applySegment(state, sku, qty) {
    ensureDpp(state);
    product(state, sku);
    const n = Number(qty);
    if (!n || n < 1) throw new Error("申请数量必须大于 0");
    const id = "SEG-" + String(state.dppSegments.length + 1).padStart(4, "0");
    const codes = [];
    for (let i = 0; i < n; i++) {
      const code = nextCode(state, sku);
      state.dppCodes.unshift({ code, sku, batch: id, status: "未使用", wh: state.currentWh, order: "", segment: id });
      codes.push(code);
    }
    const row = { id, sku, start: codes[codes.length - 1], end: codes[0], qty: n, status: "未使用", applicant: user(state).name, time: WMS.now().replace("T", " ").slice(0, 16), wh: state.currentWh };
    state.dppSegments.unshift(row);
    logIface(state, "DPP", "申请", id, sku + " × " + n);
    dppLog(state, "WMS-1201", "WMS申请码段", id, "成功", "102 ms");
    WMS.audit(state, "申请DPP码段", id, "", sku + " × " + n);
    return row;
  }

  function printSegment(state, id) {
    ensureDpp(state);
    const row = state.dppSegments.find((x) => x.id === id);
    if (!row) throw new Error("码段不存在");
    const codes = state.dppCodes.filter((c) => c.segment === id && (c.status === "未使用" || c.status === "已打印"));
    if (!codes.length) throw new Error("该码段没有可打印的码");
    codes.forEach((c) => { if (c.status === "未使用") c.status = "已打印"; });
    row.status = "已打印";
    state.printJobs = state.printJobs || [];
    state.printJobs.unshift({ id: "PRN-" + id, type: "DPP码", qty: codes.length, status: "已生成预览" });
    dppLog(state, "WMS-1201", "打印", id, "成功", "104 ms");
    WMS.audit(state, "打印DPP码段", id, "未使用", "已打印");
  }

  function retryDpp(state, page) {
    ensureDpp(state);
    const failed = state.dppLogs.filter((r) => r.page === page && String(r.result).indexOf("失败") === 0);
    if (!failed.length) throw new Error("没有待重试记录");
    failed.forEach((r) => { r.result = "成功"; r.cost = "98 ms"; });
    if (page === "WMS-1204") state.dppEvents.forEach((e) => { if (e.synced === "待重试") e.synced = "已回写"; });
    dppLog(state, page, "失败重试", failed[0].doc, "成功", "98 ms");
  }

  function simulateIntercept(state, payload) {
    ensureDpp(state);
    const need = Number(payload.need || 0);
    const scanned = Number(payload.scanned || 0);
    const order = payload.order || ("SIM-" + Date.now().toString().slice(-6));
    const dest = payload.dest || "DE";
    const eu = payload.eu !== false;
    const pass = !eu || scanned >= need;
    const row = {
      id: "CK-" + String(state.dppIntercepts.length + 1).padStart(4, "0"),
      order, dest, eu, need, scanned,
      status: pass ? "已通过" : "已拦截",
      wh: payload.wh || state.currentWh,
      time: WMS.now().replace("T", " ").slice(0, 16)
    };
    state.dppIntercepts.unshift(row);
    if (!pass) {
      state.exceptions.unshift({ id: "EX-" + order, type: "DPP未绑码", ref: order, status: "待处理", note: "还差 " + (need - scanned) + " 个DPP码" });
      dppLog(state, "WMS-1202", "通过/拦截", order, "失败·已入重试队列", "251 ms");
    } else {
      dppLog(state, "WMS-1202", "通过/拦截", order, "成功", "180 ms");
    }
    return row;
  }

  function bindOutbound(state, orderId, code) {
    ensureDpp(state);
    const order = (state.b2d || []).concat(state.b2b || []).concat(state.fba || []).find((o) => o.id === orderId || o.so === orderId || o.shipment === orderId);
    if (!order) throw new Error("出库单不存在");
    const item = state.dppCodes.find((c) => c.code === code);
    if (!item) throw new Error("码不在码池中");
    if (item.status !== "已绑定" && item.status !== "已打印") throw new Error("当前码状态不能出库绑定");
    if (item.sku && order.sku && item.sku !== order.sku) throw new Error("DPP码与出库单SKU不一致");
    item.status = "已出库";
    item.order = order.id;
    const dest = order.dest || order.fc || "";
    const customer = order.customer || order.fc || "";
    const time = WMS.now().replace("T", " ").slice(0, 16);
    state.dppBinds.unshift({ code, order: order.id, customer, dest, time, wh: order.wh || state.currentWh, sku: item.sku });
    logIface(state, "DPP", "回写", code, "出库绑定 " + order.id);
    dppLog(state, "WMS-1203", "绑定", order.id, "成功", "132 ms");
    WMS.audit(state, "出库绑定DPP", code, "已绑定", order.id);
    return { code, order: order.id, customer, dest, time };
  }

  function writebackStatus(state, code, eventType) {
    ensureDpp(state);
    const item = state.dppCodes.find((c) => c.code === code);
    if (!item) throw new Error("码不在码池中");
    const map = { 退货: "退回", 报废: "报废", 作废: "作废", 供应商退货: "作废" };
    const next = map[eventType];
    if (!next) throw new Error("事件类型无效");
    const prev = item.status;
    item.status = next;
    const time = WMS.now().replace("T", " ").slice(0, 16);
    state.dppEvents.unshift({ code, event: eventType, status: next, time, wh: item.wh || state.currentWh, synced: "已回写" });
    logIface(state, "DPP", "回写", code, eventType + " → " + next);
    dppLog(state, "WMS-1204", "回写DPP状态", code, "成功", "125 ms");
    WMS.audit(state, "DPP状态回写", code, prev, next);
  }

  function createReplenishTask(state, sku, wh) {
    ensureDpp(state);
    product(state, sku);
    const warehouse = wh || state.currentWh;
    const stock = (state.inventory || []).filter((r) => r.wh === warehouse && r.sku === sku && r.status !== "in_transit").reduce((n, r) => n + r.qty, 0);
    if (!stock) throw new Error("该仓库没有可补码存量");
    const id = "RP-" + String(state.dppTasks.length + 1).padStart(4, "0");
    const row = { id, wh: warehouse, sku, stock, done: 0, status: "待打印", time: WMS.now().replace("T", " ").slice(0, 16) };
    state.dppTasks.unshift(row);
    WMS.audit(state, "建立补码任务", id, "", sku);
    return row;
  }

  function printReplenish(state, id) {
    ensureDpp(state);
    const row = state.dppTasks.find((x) => x.id === id);
    if (!row) throw new Error("补码任务不存在");
    const left = Math.max(0, row.stock - row.done);
    if (!left) throw new Error("该任务已补完");
    for (let i = 0; i < left; i++) {
      const code = nextCode(state, row.sku);
      state.dppCodes.unshift({ code, sku: row.sku, batch: row.id, status: "已打印", wh: row.wh, order: row.id, segment: row.id });
    }
    row.status = "待绑定";
    state.printJobs = state.printJobs || [];
    state.printJobs.unshift({ id: "PRN-" + id, type: "历史补码", qty: left, status: "已生成预览" });
    WMS.audit(state, "打印补码", id, "待打印", "待绑定");
  }

  function bindReplenish(state, taskId, code) {
    ensureDpp(state);
    const row = state.dppTasks.find((x) => x.id === taskId);
    if (!row) throw new Error("补码任务不存在");
    const item = state.dppCodes.find((c) => c.code === code);
    if (!item) throw new Error("码不在码池中");
    if (item.status !== "已打印") throw new Error("请扫描已打印的补码");
    item.status = "已绑定";
    item.order = taskId;
    row.done += 1;
    row.status = row.done >= row.stock ? "已完成" : "进行中";
    logIface(state, "DPP", "回写", code, "历史补码绑定 " + taskId);
    WMS.audit(state, "补码绑定", code, "已打印", taskId);
  }

  function replenish(state, sku, qty) {
    ensureDpp(state);
    const task = createReplenishTask(state, sku, state.currentWh);
    printReplenish(state, task.id);
    const codes = state.dppCodes.filter((c) => c.order === task.id && c.status === "已打印").slice(0, Number(qty) || task.stock);
    codes.forEach((c) => bindReplenish(state, task.id, c.code));
  }

  function reconcileMigration(state) {
    state.migration.status = "已对账";
    WMS.audit(state, "迁移对账", "MIG", "待对账", "已对账");
  }

  window.WMS_OPS = {
    dgCheck, euNeedsCode, measure, importSchemeLine, mixedPack, issueMaterial, moveStock, freeze,
    createCount, submitCount, approveCount, unpack, acceptLabel, labelPick, labelPrint, labelBind, labelFinish,
    labelBindAll, b2bAdvance, makeWave, sowWave, b2dAdvance, splitParcel, fbaAdvance, createTransfer, recordTransferDiff, transferAdvance, receiveReturn,
    otherInbound, handleDefect, shipSupplierReturn, resolveException, judgeCancel, replenish, reconcileMigration,
    ensureDpp, applySegment, printSegment, retryDpp, simulateIntercept, bindOutbound, writebackStatus,
    createReplenishTask, printReplenish, bindReplenish,
    salesStep, salesAdvance, confirmFgIn, createFgIn, shipProdOut, createProdOut, createOtherOut,
    lockForOrder, shipLocked
  };
})();
