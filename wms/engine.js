(function () {
  const KEY = "cs-wms-v8";
  const STATUS = {
    available: "可用",
    locked: "锁定",
    frozen: "冻结",
    qc_hold: "待检",
    pending_putaway: "待上架",
    defective: "不良",
    in_transit: "在途"
  };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function now() { return new Date().toISOString(); }
  function user(state) { return state.users.find((u) => u.id === state.currentUserId); }

  function fillWarehouseAttrs(row, seedWh) {
    if (!row || !seedWh) return false;
    let changed = false;
    ["name", "type", "country", "province", "city", "address", "zip", "contact", "phone", "tz", "attr", "remark", "shipAddress", "modules"].forEach((key) => {
      if (row[key] == null || row[key] === "") {
        row[key] = seedWh[key];
        changed = true;
      }
    });
    if (row.eu == null) { row.eu = !!seedWh.eu; changed = true; }
    if (row.pmc == null) { row.pmc = !!seedWh.pmc; changed = true; }
    if (row.defaultShip == null) { row.defaultShip = !!seedWh.defaultShip; changed = true; }
    if (!row.status) { row.status = seedWh.status || "启用"; changed = true; }
    if (!row.shipAddress) { row.shipAddress = row.address || seedWh.shipAddress || ""; changed = true; }
    return changed;
  }
  function ensureCanonicalWarehouses(state) {
    const fresh = window.WMS_SEED();
    let changed = false;
    state.warehouses = state.warehouses || [];
    state.zones = state.zones || [];
    state.locations = state.locations || [];
    fresh.warehouses.forEach((seedWh) => {
      let row = state.warehouses.find((w) => w.code === seedWh.code);
      if (!row) {
        state.warehouses.push(clone(seedWh));
        changed = true;
      } else {
        if (!row.shipAddress) {
          ["name", "type", "country", "tz", "eu", "pmc", "modules", "shipAddress"].forEach((key) => { row[key] = seedWh[key]; });
          changed = true;
        }
        if (fillWarehouseAttrs(row, seedWh)) changed = true;
      }
      if (!state.zones.some((z) => z.wh === seedWh.code)) {
        fresh.zones.filter((z) => z.wh === seedWh.code).forEach((z) => state.zones.push(clone(z)));
        fresh.locations.filter((l) => l.wh === seedWh.code).forEach((l) => state.locations.push(clone(l)));
        changed = true;
      }
    });
    const order = fresh.warehouses.map((w) => w.code);
    state.warehouses.sort((a, b) => {
      const ia = order.indexOf(a.code);
      const ib = order.indexOf(b.code);
      if (ia < 0 && ib < 0) return 0;
      if (ia < 0) return 1;
      if (ib < 0) return -1;
      return ia - ib;
    });
    if (!state.whTypes || state.whTypes.join() !== fresh.whTypes.join()) {
      state.whTypes = fresh.whTypes.slice();
      changed = true;
    }
    if (!state.whModules) {
      state.whModules = (fresh.whModules || []).slice();
      changed = true;
    }
    if (state.currentWh && !state.warehouses.some((w) => w.code === state.currentWh)) {
      state.currentWh = state.warehouses[0] ? state.warehouses[0].code : "WH755";
      changed = true;
    }
    if (state.migration && Array.isArray(state.migration.rows)) {
      state.migration.rows.forEach((row) => {
        if (row.item === "仓库") {
          row.next = 8;
          row.note = "维护深圳1仓、深圳2仓、深圳物料仓、深圳贴纸仓、香港仓、德国仓、美国仓、波兰仓";
          changed = true;
        }
      });
    }
    return changed;
  }
  function load() {
    let state = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) state = JSON.parse(raw);
    } catch (e) {}
    if (!state) return window.WMS_SEED();
    const fresh = window.WMS_SEED();
    Object.keys(fresh).forEach((key) => { if (state[key] == null) state[key] = fresh[key]; });
    if (ensureCanonicalWarehouses(state)) save(state);
    let renamed = false;
    (state.barcodeRules || []).forEach((r) => {
      if (r.pattern && r.pattern.indexOf("型号") >= 0) { r.pattern = r.pattern.replace(/型号/g, "SKU"); renamed = true; }
    });
    if (state.migration && state.migration.rows) {
      state.migration.rows.forEach((r) => {
        if (r.item && r.item.indexOf("型号") >= 0) { r.item = r.item.replace(/型号/g, "SKU"); renamed = true; }
      });
    }
    if (renamed) save(state);
    if (window.WMS_BIZ) window.WMS_BIZ.ensure(state);
    return state;
  }
  function save(state) { localStorage.setItem(KEY, JSON.stringify(state)); }
  function reset() { const state = window.WMS_SEED(); save(state); return state; }

  function audit(state, action, target, before, after) {
    const u = user(state);
    state.audit.unshift({ time: now(), user: u.name, terminal: "PC", action, target, before: before || "", after: after || "" });
  }

  function findRow(state, key) {
    return state.inventory.find((r) => r.wh === key.wh && r.cell === key.cell && r.sku === key.sku && r.batch === key.batch && r.status === key.status && (!window.WMS_BIZ || WMS_BIZ.match(r, key)));
  }

  function ledgerMeta(state, docType, qty) {
    state.ledgerSeq = (state.ledgerSeq || 1000) + 1;
    const changeMap = {
      到货签收: "入库增加", 期初: "入库增加", 上架: "其他业务变动", 移库转出: "移库转出", 移库转入: "移库转入",
      冻结: "冻结", 解冻: "解冻", 盘盈: "盘盈", 盘亏: "盘亏", 库存调整: "库存调整", 拆箱: "拆箱",
      贴标领料: "出库减少", 出库: "出库减少"
    };
    return {
      id: "LDG-" + state.ledgerSeq,
      changeType: changeMap[docType] || (qty < 0 ? "出库减少" : "其他业务变动"),
      reason: docType
    };
  }

  function addStock(state, row, docType, docNo) {
    if (!row.qty) return;
    const nextRow = clone(row);
    if (window.WMS_BIZ) WMS_BIZ.stamp(nextRow, nextRow);
    const found = findRow(state, nextRow);
    const before = found ? found.qty : 0;
    if (found) {
      found.qty += nextRow.qty;
      found.updatedAt = now();
    } else {
      nextRow.updatedAt = now();
      state.inventory.push(nextRow);
    }
    const after = before + nextRow.qty;
    const u = user(state);
    const meta = ledgerMeta(state, docType, nextRow.qty);
    const dim = window.WMS_BIZ ? WMS_BIZ.dims(nextRow) : { bizType: nextRow.bizType || "标准品", custCode: nextRow.custCode || "CS", custMark: nextRow.custMark || "" };
    state.ledger.unshift({
      id: meta.id, time: now(), docType, changeType: meta.changeType, docNo, sku: nextRow.sku, batch: nextRow.batch,
      cell: nextRow.cell, zone: nextRow.zone || (found && found.zone) || "", qty: nextRow.qty, before, after,
      reason: meta.reason, user: u.name, status: nextRow.status, wh: nextRow.wh,
      bizType: dim.bizType, custCode: dim.custCode, custMark: dim.custMark
    });
  }

  function removeStock(state, key, qty, docType, docNo) {
    const found = findRow(state, key);
    if (!found || found.qty < qty) throw new Error("库存不足，不能扣减");
    const before = found.qty;
    found.qty -= qty;
    found.updatedAt = now();
    const zone = found.zone;
    const dim = window.WMS_BIZ ? WMS_BIZ.dims(found) : { bizType: found.bizType || "标准品", custCode: found.custCode || "CS", custMark: found.custMark || "" };
    if (found.qty === 0) state.inventory = state.inventory.filter((r) => r !== found);
    const u = user(state);
    const meta = ledgerMeta(state, docType, -qty);
    state.ledger.unshift({
      id: meta.id, time: now(), docType, changeType: meta.changeType, docNo, sku: key.sku, batch: key.batch,
      cell: key.cell, zone: zone || key.zone || "", qty: -qty, before, after: before - qty,
      reason: meta.reason, user: u.name, status: key.status, wh: key.wh,
      bizType: dim.bizType, custCode: dim.custCode, custMark: dim.custMark
    });
  }

  function loc(state, wh, zoneType) {
    const zone = state.zones.find((z) => z.wh === wh && (z.type === zoneType || z.typeName === zoneType || String(z.code).endsWith("-" + zoneType)));
    if (!zone) throw new Error("仓库缺少" + zoneType + "作业库区");
    const found = state.locations.find((l) => l.zone === zone.code);
    if (!found) throw new Error("仓库缺少" + zoneType + "作业库位");
    return found;
  }

  function recommendCell(state, wh, sku, bizType) {
    const oem = bizType === "OEM";
    const existing = state.inventory.find((r) => r.wh === wh && r.sku === sku && (r.status === "available" || r.status === "pending_putaway") && (!oem || r.bizType === "OEM") && (oem || r.bizType !== "OEM"));
    if (existing) return existing.cell;
    if (oem && window.WMS_BIZ) {
      const cell = WMS_BIZ.oemCell(state, wh);
      if (cell) return cell;
    }
    const occupied = new Set(state.inventory.filter((r) => r.wh === wh).map((r) => r.cell));
    const empty = state.locations.find((l) => l.wh === wh && l.zone.endsWith("-STO") && !occupied.has(l.code));
    return (empty || loc(state, wh, "STO")).code;
  }

  function asn(state, id) {
    const doc = state.asns.find((a) => a.id === id);
    if (!doc) throw new Error("找不到到货预约");
    return doc;
  }

  function createAsn(state, form) {
    const po = String(form.po || "").trim();
    const supplier = String(form.supplier || "").trim();
    const sku = String(form.sku || "").trim();
    const qty = Number(form.qty);
    const eta = String(form.eta || "").trim();
    const wh = form.wh || state.currentWh;
    if (!po) throw new Error("请填写采购单号");
    if (!supplier) throw new Error("请填写供应商");
    if (!sku) throw new Error("请选择SKU");
    if (!qty || qty <= 0) throw new Error("预报数量必须大于 0");
    if (!eta) throw new Error("请填写预计到货日期");
    if (!state.products.some((p) => p.sku === sku)) throw new Error("SKU不存在");
    const dim = window.WMS_BIZ ? WMS_BIZ.assertForm(state, form, { inbound: true }) : { bizType: form.bizType || "标准品", custCode: form.custCode || "CS", custMark: form.custMark || "" };
    const id = "ASN-" + String(state.asns.length + 1).padStart(2, "0") + Date.now().toString().slice(-6);
    state.asns.unshift({ id, po, supplier, wh, eta, status: "待到货", cartons: Number(form.cartons || 1), bizType: dim.bizType, custCode: dim.custCode, custMark: dim.custMark, lines: [{ sku, qty, bizType: dim.bizType, custCode: dim.custCode, custMark: dim.custMark }], sign: null, iqc: null, batch: null });
    audit(state, "新增采购入库", id, "", po);
    return id;
  }

  function asnDim(doc, line) {
    return window.WMS_BIZ ? WMS_BIZ.payload({}, line && line.bizType ? line : doc) : { bizType: (line && line.bizType) || doc.bizType || "标准品", custCode: (line && line.custCode) || doc.custCode || "CS", custMark: (line && line.custMark) || doc.custMark || "" };
  }

  function signAsn(state, id, cartons, damage) {
    const doc = asn(state, id);
    if (window.WMS_MASTER) window.WMS_MASTER.assertWhActive(state, doc.wh);
    if (doc.status !== "待到货") throw new Error("当前状态不能签收");
    doc.sign = { cartons: Number(cartons), damage: damage || "无", user: user(state).name, time: now() };
    doc.status = "待IQC";
    doc.lines.forEach((line) => {
      const cell = loc(state, doc.wh, "IQC").code;
      addStock(state, Object.assign({ wh: doc.wh, zone: doc.wh + "-IQC", cell, sku: line.sku, batch: "待检-" + doc.id, status: "qc_hold", qty: line.qty }, asnDim(doc, line)), "到货签收", doc.id);
    });
    audit(state, "到仓签收", doc.id, "待到货", "待IQC");
  }

  function iqcAsn(state, id, pass, defectQty, defectType) {
    const doc = asn(state, id);
    if (doc.status !== "待IQC") throw new Error("当前状态不能质检");
    const bad = Number(defectQty || 0);
    doc.iqc = { pass: !!pass, defectQty: bad, defectType: defectType || "", user: user(state).name, time: now() };
    doc.lines.forEach((line) => {
      const dim = asnDim(doc, line);
      const from = Object.assign({ wh: doc.wh, cell: loc(state, doc.wh, "IQC").code, sku: line.sku, batch: "待检-" + doc.id, status: "qc_hold" }, dim);
      removeStock(state, from, line.qty, "IQC", doc.id);
      const ng = pass ? bad : line.qty;
      const good = line.qty - ng;
      if (ng > 0) {
        addStock(state, Object.assign({ wh: doc.wh, zone: doc.wh + "-NG", cell: loc(state, doc.wh, "NG").code, sku: line.sku, batch: "待检-" + doc.id, status: "defective", qty: ng }, dim), "IQC不合格", doc.id);
      }
      if (good > 0) {
        addStock(state, Object.assign({ wh: doc.wh, zone: doc.wh + "-RCV", cell: loc(state, doc.wh, "RCV").code, sku: line.sku, batch: "待收货-" + doc.id, status: "pending_putaway", qty: good }, dim), "IQC合格", doc.id);
      }
    });
    doc.status = pass || bad < doc.lines[0].qty ? "待收货" : "已关闭";
    audit(state, "IQC判定", doc.id, "待IQC", doc.status);
  }

  function receiveAsn(state, id, qty) {
    const doc = asn(state, id);
    if (doc.status !== "待收货") throw new Error("当前状态不能收货");
    const line = doc.lines[0];
    const got = Number(qty);
    if (!got || got <= 0) throw new Error("收货数量必须大于 0");
    const dim = asnDim(doc, line);
    const pending = state.inventory.find((r) => r.sku === line.sku && r.batch === "待收货-" + doc.id && r.status === "pending_putaway" && (!window.WMS_BIZ || WMS_BIZ.match(r, dim)));
    if (!pending) throw new Error("没有待收货库存");
    if (got > pending.qty) throw new Error("收货数量超过合格数量");
    state.seq += 1;
    const batch = doc.supplier + "-" + doc.eta.replaceAll("-", "") + "-" + String(state.seq).padStart(3, "0");
    removeStock(state, pending, got, "批次收货", doc.id);
    addStock(state, Object.assign({ wh: doc.wh, zone: pending.zone, cell: pending.cell, sku: line.sku, batch, status: "pending_putaway", qty: got }, dim), "批次收货", doc.id);
    doc.batch = batch;
    doc.receivedQty = got;
    doc.status = "待上架";
    doc.suggestCell = recommendCell(state, doc.wh, line.sku, dim.bizType);
    audit(state, "按批次收货", doc.id, "待收货", batch);
  }

  function putawayAsn(state, id, cell) {
    const doc = asn(state, id);
    if (doc.status !== "待上架") throw new Error("当前状态不能上架");
    const target = state.locations.find((l) => l.code === cell && l.wh === doc.wh);
    if (!target) throw new Error("库位不存在或不属于当前仓库");
    const line = doc.lines[0];
    const dim = asnDim(doc, line);
    if (window.WMS_BIZ) WMS_BIZ.assertOemLoc(state, target.code, dim.bizType);
    const row = state.inventory.find((r) => r.sku === line.sku && r.batch === doc.batch && r.status === "pending_putaway" && (!window.WMS_BIZ || WMS_BIZ.match(r, dim)));
    if (!row) throw new Error("没有待上架库存");
    removeStock(state, row, row.qty, "上架", doc.id);
    addStock(state, Object.assign({ wh: doc.wh, zone: target.zone, cell: target.code, sku: line.sku, batch: doc.batch, status: "available", qty: doc.receivedQty }, dim), "上架", doc.id);
    doc.putawayCell = target.code;
    doc.status = "已完成";
    audit(state, "上架确认", doc.id, "待上架", target.code);
  }

  function importOpening(state, text) {
    const lines = text.split(/\n/).map((s) => s.trim()).filter(Boolean);
    if (!lines.length) throw new Error("没有可导入的行");
    lines.forEach((line, idx) => {
      const [wh, cell, sku, batch, qty] = line.split(/[,\t]/).map((s) => s.trim());
      const location = state.locations.find((l) => l.code === cell && l.wh === wh);
      if (!location) throw new Error("第 " + (idx + 1) + " 行库位无效");
      if (!state.products.some((p) => p.sku === sku)) throw new Error("第 " + (idx + 1) + " 行SKU不存在");
      addStock(state, { wh, zone: location.zone, cell, sku, batch, status: "available", qty: Number(qty), bizType: "标准品", custCode: "CS" }, "期初", "OPEN-" + wh);
    });
    audit(state, "期初库存导入", "OPEN", "", String(lines.length) + " 行");
  }

  function createAdjust(state, form) {
    const qty = Number(form.qty);
    if (!qty) throw new Error("调整数量不能为 0");
    const id = "ADJ-" + String(state.adjustments.length + 1).padStart(4, "0");
    state.adjustments.unshift({ id, status: "待审批", ...form, qty, user: user(state).name, time: now() });
    audit(state, "提交库存调整", id, "", form.reason);
  }

  function approveAdjust(state, id, pass) {
    const doc = state.adjustments.find((a) => a.id === id);
    if (!doc || doc.status !== "待审批") throw new Error("调整单不可审批");
    if (user(state).role !== "主管") throw new Error("只有主管可以审批调整单");
    if (!pass) {
      doc.status = "已驳回";
      audit(state, "驳回库存调整", id, "待审批", "已驳回");
      return;
    }
    const location = state.locations.find((l) => l.code === doc.cell);
    if (!location) throw new Error("库位不存在");
    if (doc.qty > 0) {
      addStock(state, Object.assign({ wh: location.wh, zone: location.zone, cell: doc.cell, sku: doc.sku, batch: doc.batch, status: "available", qty: doc.qty }, window.WMS_BIZ ? WMS_BIZ.dims(doc) : {}), "库存调整", id);
    } else {
      removeStock(state, Object.assign({ wh: location.wh, cell: doc.cell, sku: doc.sku, batch: doc.batch, status: "available" }, window.WMS_BIZ ? WMS_BIZ.dims(doc) : {}), Math.abs(doc.qty), "库存调整", id);
    }
    doc.status = "已生效";
    audit(state, "审批库存调整", id, "待审批", "已生效");
  }

  function dims(item) { return [Number(item.l), Number(item.w), Number(item.h)].sort((a, b) => a - b); }
  function fits(product, box, buffer) {
    const need = dims({ l: product.l + buffer * 2, w: product.w + buffer * 2, h: product.h + buffer * 2 });
    const inner = dims(box);
    return need.every((v, i) => v <= inner[i]);
  }
  function volume(box) { return box.l * box.w * box.h; }

  function recommendScheme(state, sku) {
    const product = state.products.find((p) => p.sku === sku);
    if (!product) throw new Error("SKU不存在");
    const l1 = state.materials.filter((m) => m.level === "L1" && m.status !== "停用" && fits(product, m, 3)).sort((a, b) => volume(a) - volume(b))[0];
    if (!l1) throw new Error("没有能放下该电池的产品盒");
    const l2s = state.materials.filter((m) => m.level === "L2" && m.status !== "停用");
    let bestL2 = null;
    l2s.forEach((box) => {
      const n = Math.max(0, Math.floor((box.l / l1.l) ) * Math.floor(box.w / l1.w) * Math.floor(box.h / l1.h));
      const weight = n * (product.netG + l1.tareG) + box.tareG;
      if (n > 0 && weight <= box.loadKg * 1000 && (!bestL2 || n > bestL2.n)) bestL2 = { box, n };
    });
    if (!bestL2) throw new Error("没有合适的小包装盒");
    const l3s = state.materials.filter((m) => m.level === "L3" && m.status !== "停用");
    let bestL3 = null;
    l3s.forEach((box) => {
      let m = Math.floor(box.l / bestL2.box.l) * Math.floor(box.w / bestL2.box.w) * Math.floor(box.h / bestL2.box.h);
      const unit = bestL2.n * (product.netG + l1.tareG) + bestL2.box.tareG;
      while (m > 0 && m * unit + box.tareG > Math.min(box.loadKg, 25) * 1000) m -= 1;
      if (m > 0 && (!bestL3 || m * bestL2.n > bestL3.m * bestL2.n)) bestL3 = { box, m };
    });
    if (!bestL3) throw new Error("没有合适的外箱");
    const id = "SCH-" + sku;
    const scheme = { id, sku, channel: "默认", l1: l1.code, l2: bestL2.box.code, n: bestL2.n, l3: bestL3.box.code, m: bestL3.m, status: "待审核", version: 1 };
    state.schemes = state.schemes.filter((s) => s.id !== id);
    state.schemes.unshift(scheme);
    product.scheme = id;
    audit(state, "生成包装推荐", sku, "", id);
    return scheme;
  }

  function approveScheme(state, id) {
    const scheme = state.schemes.find((s) => s.id === id);
    if (!scheme) throw new Error("方案不存在");
    if (user(state).role !== "主管") throw new Error("只有主管可以审核包装方案");
    scheme.status = "已生效";
    scheme.version += 1;
    audit(state, "审核包装方案", id, "待审核", "已生效");
  }

  function schemeOf(state, sku) {
    const product = state.products.find((p) => p.sku === sku);
    if (!product || !product.scheme) return null;
    return state.schemes.find((s) => s.id === product.scheme && (s.status === "已生效" || s.status === "已审核")) || null;
  }

  function cartonPlan(scheme, qty) {
    const a = Number(scheme.qtyA || 1);
    const perBox = a * scheme.n * scheme.m;
    const full = Math.floor(qty / perBox);
    const tail = qty % perBox;
    const tailInner = Math.ceil(tail / (a * scheme.n));
    return { perBox, full, tail, tailInner, cartons: full + (tail ? 1 : 0) };
  }

  function stockSummary(state, wh) {
    const rows = state.inventory.filter((r) => !wh || r.wh === wh);
    const sum = (status) => rows.filter((r) => r.status === status).reduce((n, r) => n + r.qty, 0);
    const onHand = rows.filter((r) => r.status !== "in_transit").reduce((n, r) => n + r.qty, 0);
    return {
      onHand,
      available: sum("available"),
      locked: sum("locked"),
      frozen: sum("frozen"),
      qc: sum("qc_hold"),
      pending: sum("pending_putaway"),
      defective: sum("defective"),
      transit: sum("in_transit")
    };
  }

  window.WMS = {
    STATUS, load, save, reset, user, createAsn, signAsn, iqcAsn, receiveAsn, putawayAsn,
    importOpening, createAdjust, approveAdjust, recommendScheme, approveScheme,
    schemeOf, cartonPlan, stockSummary, recommendCell, addStock, removeStock, audit, now, loc
  };
})();
