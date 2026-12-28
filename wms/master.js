(function () {
  function user(state) { return WMS.user(state); }
  function now() { return WMS.now(); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function enabled(row) { return !row || row.status !== "停用"; }
  function warehouse(state, code) {
    const row = state.warehouses.find((w) => w.code === code);
    if (!row) throw new Error("仓库不存在");
    return row;
  }
  function zone(state, code) {
    const row = state.zones.find((z) => z.code === code);
    if (!row) throw new Error("库区不存在");
    return row;
  }
  function locationOf(state, code) {
    const row = state.locations.find((l) => l.code === code);
    if (!row) throw new Error("库位不存在");
    return row;
  }
  function material(state, code) {
    const row = state.materials.find((m) => m.code === code);
    if (!row) throw new Error("包材不存在：" + code);
    return row;
  }
  function product(state, sku) {
    const row = state.products.find((p) => p.sku === sku);
    if (!row) throw new Error("SKU不存在：" + sku);
    return row;
  }
  function schemeOfId(state, id) {
    const row = state.schemes.find((s) => s.id === id);
    if (!row) throw new Error("包装方案不存在");
    return row;
  }
  function stockAtWh(state, wh) {
    return state.inventory.filter((r) => r.wh === wh && r.qty > 0).reduce((n, r) => n + r.qty, 0);
  }
  function stockAtZone(state, zoneCode) {
    return state.inventory.filter((r) => r.zone === zoneCode && r.qty > 0).reduce((n, r) => n + r.qty, 0);
  }
  function stockAtCell(state, cell) {
    return state.inventory.filter((r) => r.cell === cell && r.qty > 0).reduce((n, r) => n + r.qty, 0);
  }
  function openDocs(state, wh) {
    const asn = (state.asns || []).some((d) => d.wh === wh && d.status !== "已完成");
    const b2b = (state.b2b || []).some((d) => d.wh === wh && d.status !== "已出库");
    const b2d = (state.b2d || []).some((d) => d.wh === wh && d.status !== "已出库" && d.status !== "已取消");
    const fba = (state.fba || []).some((d) => d.wh === wh && d.status !== "已出库");
    const tr = (state.transfers || []).some((d) => (d.from === wh || d.to === wh) && d.status !== "已完成");
    return asn || b2b || b2d || fba || tr;
  }
  function assertWhActive(state, code) {
    const wh = warehouse(state, code);
    if (wh.status === "停用") throw new Error(wh.name + " 已停用，不能创建新的入库、出库或调拨业务");
    return wh;
  }
  function schemesUsing(state, code) {
    return state.schemes.filter((s) => [s.liner, s.l1, s.l2, s.l3].includes(code));
  }
  function logMaster(state, action, target, before, after) {
    WMS.audit(state, action, target, before, after);
  }
  function stamp(row, action) {
    row.updatedAt = now();
    row.updatedBy = user(stateRef).name;
    row.lastAction = action;
  }
  let stateRef = null;
  function bindState(state) { stateRef = state; }

  function saveWarehouse(state, payload, isNew) {
    bindState(state);
    const code = String(payload.code || "").trim();
    const name = String(payload.name || "").trim();
    if (!code) throw new Error("请填写仓库编码");
    if (!name) throw new Error("请填写仓库名称");
    if (!payload.country) throw new Error("请填写国家");
    if (!payload.tz) throw new Error("请填写时区");
    if (!String(payload.shipAddress || payload.address || "").trim()) throw new Error("请填写默认发货地址");
    if (isNew && state.warehouses.some((w) => w.code === code)) throw new Error("仓库编码已存在");
    const modules = Array.isArray(payload.modules)
      ? payload.modules.filter(Boolean).join("/")
      : String(payload.modules || "").trim();
    if (!modules) throw new Error("请至少启用一个模块");
    if (payload.defaultShip) {
      state.warehouses.forEach((w) => {
        if (w.attr === payload.attr && w.code !== code) w.defaultShip = false;
      });
    }
    const patch = {
      name, type: payload.type, country: payload.country, province: payload.province, city: payload.city,
      address: payload.address, zip: payload.zip, contact: payload.contact, phone: payload.phone, tz: payload.tz,
      attr: payload.attr, pmc: !!payload.pmc, defaultShip: !!payload.defaultShip, status: payload.status || "启用",
      remark: payload.remark || "", eu: payload.eu === true || payload.eu === "是",
      shipAddress: String(payload.shipAddress || payload.address || "").trim(),
      modules
    };
    if (isNew) {
      state.warehouses.push(Object.assign({ code }, patch));
      logMaster(state, "新增仓库", code, "", name);
    } else {
      const row = warehouse(state, code);
      Object.assign(row, patch);
      logMaster(state, "编辑仓库", code, "", name);
    }
  }
  function setWarehouseStatus(state, code, status) {
    bindState(state);
    const row = warehouse(state, code);
    if (status === "停用" && state.warehouses.filter((w) => w.status !== "停用").length <= 1) throw new Error("至少保留一个启用仓库");
    row.status = status;
    row.statusBy = user(state).name;
    row.statusAt = now();
    logMaster(state, status === "停用" ? "停用仓库" : "启用仓库", code, "", status);
  }
  function deleteWarehouse(state, code) {
    bindState(state);
    if (state.warehouses.length <= 1) throw new Error("至少保留一个仓库");
    if (stockAtWh(state, code) > 0) throw new Error("仓库还有库存，不能删除");
    if (openDocs(state, code)) throw new Error("仓库还有未完成业务单据，不能删除");
    if (state.zones.some((z) => z.wh === code) || state.locations.some((l) => l.wh === code)) throw new Error("仓库下还有库区或库位，请先处理后再删除");
    state.warehouses = state.warehouses.filter((w) => w.code !== code);
    if (state.currentWh === code) state.currentWh = state.warehouses[0].code;
    logMaster(state, "删除仓库", code, "", "已删除");
  }

  function saveZone(state, payload, isNew) {
    bindState(state);
    const code = String(payload.code || "").trim();
    const name = String(payload.name || "").trim();
    if (!payload.wh) throw new Error("请选择所属仓库");
    warehouse(state, payload.wh);
    if (!code) throw new Error("请填写库区编码");
    if (!name) throw new Error("请填写库区名称");
    const full = code.indexOf(payload.wh + "-") === 0 ? code : payload.wh + "-" + code;
    if (isNew && state.zones.some((z) => z.wh === payload.wh && z.code === full)) throw new Error("同一仓库内库区编码必须唯一");
    const typeName = payload.type;
    const typeCode = { 收货区: "RCV", 待检区: "IQC", 存储区: "STO", 拣货区: "PCK", 贴标区: "LBL", 包装区: "PKG", 发货暂存区: "SHP", 不良品区: "NG", 退货区: "RTN", 危险品隔离区: "DG" }[typeName] || typeName;
    const patch = {
      name, type: typeCode, typeName, desc: payload.desc || "", mixSku: !!payload.mixSku, mixBatch: !!payload.mixBatch,
      temp: payload.temp || "", humidity: payload.humidity || "", status: payload.status || "启用", remark: payload.remark || ""
    };
    if (isNew) {
      state.zones.push(Object.assign({ code: full, wh: payload.wh }, patch));
      logMaster(state, "新增库区", full, "", payload.wh);
      return full;
    }
    const row = zone(state, payload.origin || full);
    if (row.wh !== payload.wh) throw new Error("库区创建后不能修改所属仓库");
    Object.assign(row, patch);
    logMaster(state, "编辑库区", row.code, "", name);
    return row.code;
  }
  function setZoneStatus(state, code, status) {
    bindState(state);
    const row = zone(state, code);
    if (status === "停用") {
      if (stockAtZone(state, code) > 0) throw new Error("库区还有库存，不能停用");
      if (state.locations.some((l) => l.zone === code && l.status !== "停用" && stockAtCell(state, l.code) > 0)) throw new Error("库区下仍有占用库位，不能停用");
    }
    row.status = status;
    row.statusBy = user(state).name;
    row.statusAt = now();
    logMaster(state, status === "停用" ? "停用库区" : "启用库区", code, "", status);
  }
  function deleteZone(state, code) {
    bindState(state);
    if (stockAtZone(state, code) > 0) throw new Error("库区还有库存，不能删除");
    if (state.locations.some((l) => l.zone === code)) throw new Error("库区下还有库位，不能删除");
    state.zones = state.zones.filter((z) => z.code !== code);
    logMaster(state, "删除库区", code, "", "已删除");
  }

  function locCode(wh, shelf, level, bin) {
    return [wh, shelf, String(level) + String(bin)].join("-");
  }
  function saveLocation(state, payload, isNew) {
    bindState(state);
    if (!payload.zone) throw new Error("请选择所属库区");
    const z = zone(state, payload.zone);
    const code = String(payload.code || "").trim();
    if (!code) throw new Error("请填写库位编码");
    if (isNew && state.locations.some((l) => l.wh === z.wh && l.code === code)) throw new Error("同一仓库内库位编码必须唯一");
    const patch = {
      name: payload.name || code, zone: z.code, wh: z.wh, type: payload.type || "整箱位",
      shelf: payload.shelf || "", level: payload.level || "", bin: payload.bin || "",
      capacity: Number(payload.capacity || 0), unit: payload.unit || "件", maxKg: Number(payload.maxKg || 0),
      pickSeq: Number(payload.pickSeq || 0), mixSku: !!payload.mixSku, mixBatch: !!payload.mixBatch,
      status: payload.status || "启用", locType: payload.type || "整箱位"
    };
    if (isNew) {
      state.locations.push(Object.assign({ code }, patch));
      logMaster(state, "新增库位", code, "", z.code);
    } else {
      const row = locationOf(state, payload.origin || code);
      Object.assign(row, patch);
      logMaster(state, "编辑库位", row.code, "", row.name);
    }
  }
  function setLocationStatus(state, code, status) {
    bindState(state);
    const row = locationOf(state, code);
    if (status === "停用" && stockAtCell(state, code) > 0) throw new Error("库位还有库存，不能停用");
    row.status = status;
    row.disabled = status === "停用";
    row.statusBy = user(state).name;
    row.statusAt = now();
    logMaster(state, status === "停用" ? "停用库位" : "启用库位", code, "", status);
  }
  function deleteLocation(state, code) {
    bindState(state);
    if (stockAtCell(state, code) > 0) throw new Error("库位还有库存，不能删除");
    if ((state.ledger || []).some((r) => r.cell === code) || (state.cartons || []).some((c) => c.cell === code)) throw new Error("库位已有历史业务记录，不能删除");
    state.locations = state.locations.filter((l) => l.code !== code);
    logMaster(state, "删除库位", code, "", "已删除");
  }
  function previewBatch(state, payload) {
    const z = zone(state, payload.zone);
    const shelves = range(payload.shelfFrom, payload.shelfTo);
    const levels = range(payload.levelFrom, payload.levelTo);
    const bins = range(payload.binFrom, payload.binTo);
    if (!shelves.length || !levels.length || !bins.length) throw new Error("请完整填写货架、层、格的起止范围");
    const rows = [];
    shelves.forEach((shelf) => levels.forEach((level) => bins.forEach((bin) => {
      const code = locCode(z.wh, shelf, level, bin);
      const exists = state.locations.some((l) => l.code === code);
      rows.push({ code, shelf, level, bin, exists, zone: z.code, wh: z.wh });
    })));
    return rows;
  }
  function range(from, to) {
    const a = String(from || "").trim();
    const b = String(to || "").trim();
    if (!a || !b) return [];
    if (/^\d+$/.test(a) && /^\d+$/.test(b)) {
      const start = Number(a), end = Number(b);
      if (end < start) throw new Error("结束编号不能小于起始编号");
      const width = Math.max(a.length, b.length);
      const out = [];
      for (let i = start; i <= end; i += 1) out.push(String(i).padStart(width, "0"));
      return out;
    }
    if (a.length === 1 && b.length === 1) {
      const start = a.toUpperCase().charCodeAt(0), end = b.toUpperCase().charCodeAt(0);
      if (end < start) throw new Error("结束编号不能小于起始编号");
      const out = [];
      for (let i = start; i <= end; i += 1) out.push(String.fromCharCode(i));
      return out;
    }
    if (a === b) return [a];
    throw new Error("货架、层、格请使用数字或单个字母范围");
  }
  function createBatch(state, payload) {
    bindState(state);
    const preview = previewBatch(state, payload);
    let ok = 0;
    const fails = [];
    preview.forEach((row, idx) => {
      if (row.exists) {
        fails.push({ code: row.code, reason: "编码已存在，已跳过" });
        return;
      }
      state.locations.push({
        code: row.code, name: row.code, wh: row.wh, zone: row.zone, type: payload.type || "整箱位",
        shelf: row.shelf, level: row.level, bin: row.bin, capacity: Number(payload.capacity || 20),
        unit: payload.unit || "件", maxKg: Number(payload.maxKg || 500), pickSeq: Number(payload.pickSeq || 10) + idx,
        mixSku: !!payload.mixSku, mixBatch: !!payload.mixBatch, status: "启用", locType: payload.type || "整箱位"
      });
      ok += 1;
    });
    logMaster(state, "批量生成库位", payload.zone, "", "成功 " + ok);
    return { ok, fail: fails.length, fails, preview };
  }
  function importLocations(state, text) {
    bindState(state);
    const lines = String(text || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error("导入文件没有数据行");
    let ok = 0;
    const fails = [];
    lines.slice(1).forEach((line, i) => {
      const cols = line.split(/,|\t/).map((s) => s.replace(/^"|"$/g, "").trim());
      try {
        saveLocation(state, {
          code: cols[0], name: cols[1] || cols[0], zone: cols[2], type: cols[3] || "整箱位",
          shelf: cols[4], level: cols[5], bin: cols[6], capacity: cols[7], unit: cols[8] || "件",
          maxKg: cols[9], pickSeq: cols[10], mixSku: cols[11] !== "否", mixBatch: cols[12] !== "否"
        }, true);
        ok += 1;
      } catch (err) {
        fails.push({ row: i + 2, reason: err.message });
      }
    });
    return { ok, fail: fails.length, fails };
  }

  function dims(item, inner) {
    const l = Number(inner ? (item.inL || item.l) : (item.outL || item.l));
    const w = Number(inner ? (item.inW || item.w) : (item.outW || item.w));
    const h = Number(inner ? (item.inH || item.h) : (item.outH || item.h));
    return [l, w, h].sort((a, b) => a - b);
  }
  function fits(innerItem, outerMat, buffer) {
    const need = dims(innerItem, false).map((v) => v + (buffer || 0) * 2);
    need.sort((a, b) => a - b);
    const box = dims(outerMat, true);
    return need.every((v, i) => v <= box[i]);
  }
  function saveMaterial(state, payload, isNew) {
    bindState(state);
    const code = String(payload.code || "").trim();
    const name = String(payload.name || "").trim();
    if (!code) throw new Error("请填写包材编码");
    if (!name) throw new Error("请填写包材名称");
    if (!payload.category) throw new Error("请选择包材分类");
    if (isNew && state.materials.some((m) => m.code === code)) throw new Error("包材编码已存在");
    if (payload.oem && !payload.customer) throw new Error("OEM 专用包材需要填写适用客户");
    const level = { "内衬/胶盘": "L0", "产品包装盒": "L1", "小包装盒": "L2", "大外箱": "L3" }[payload.category] || payload.level || "L1";
    const patch = {
      name, category: payload.category, level, spec: payload.spec || name, desc: payload.desc || "",
      status: payload.status || "启用", remark: payload.remark || "",
      inL: Number(payload.inL), inW: Number(payload.inW), inH: Number(payload.inH),
      outL: Number(payload.outL), outW: Number(payload.outW), outH: Number(payload.outH),
      l: Number(payload.inL), w: Number(payload.inW), h: Number(payload.inH),
      tareG: Number(payload.tareG), loadKg: Number(payload.loadKg), material: payload.material || "",
      recycle: !!payload.recycle, ppwr: payload.ppwr || "", oem: !!payload.oem, customer: payload.customer || "",
      price: Number(payload.price || 0), unit: payload.unit || "个", supplier: payload.supplier || "",
      image: payload.image || "", cell: payload.cell || ""
    };
    if ([patch.inL, patch.inW, patch.inH, patch.tareG].some((n) => !(n > 0))) throw new Error("请填写有效的内部尺寸和自重");
    if (isNew) {
      state.materials.push(Object.assign({ code, history: [{ time: now(), user: user(state).name, action: "新增", note: name }] }, patch));
      logMaster(state, "新增包材", code, "", name);
    } else {
      const row = material(state, code);
      Object.assign(row, patch);
      row.history = row.history || [];
      row.history.unshift({ time: now(), user: user(state).name, action: "编辑", note: name });
      logMaster(state, "编辑包材", code, "", name);
    }
  }
  function setMaterialStatus(state, code, status) {
    bindState(state);
    const row = material(state, code);
    const used = schemesUsing(state, code);
    if (status === "停用" && used.length) {
      const ids = used.map((s) => s.id).join("、");
      row._disableWarn = ids;
    }
    row.status = status;
    row.statusBy = user(state).name;
    row.statusAt = now();
    row.history = row.history || [];
    row.history.unshift({ time: now(), user: user(state).name, action: status, note: used.length ? "关联方案 " + used.map((s) => s.id).join("、") : status });
    logMaster(state, status === "停用" ? "停用包材" : "启用包材", code, "", status);
    return used;
  }
  function deleteMaterial(state, code) {
    bindState(state);
    const used = schemesUsing(state, code);
    if (used.length) throw new Error("包材已被包装方案引用：" + used.map((s) => s.id).join("、"));
    state.materials = state.materials.filter((m) => m.code !== code);
    logMaster(state, "删除包材", code, "", "已删除");
  }

  function schemeCalc(state, scheme) {
    const p = product(state, scheme.sku);
    const liner = scheme.liner ? material(state, scheme.liner) : null;
    const l1 = material(state, scheme.l1);
    const l2 = material(state, scheme.l2);
    const l3 = material(state, scheme.l3);
    const a = Number(scheme.qtyA || 1);
    const b = Number(scheme.n);
    const c = Number(scheme.m);
    const perBox = a * b * c;
    const netG = p.netG * perBox;
    const packG = (liner ? liner.tareG * b * c : 0) + l1.tareG * b * c + l2.tareG * c + l3.tareG;
    const grossG = netG + packG;
    const vol = (l3.outL || l3.l) * (l3.outW || l3.w) * (l3.outH || l3.h);
    return {
      a, b, c, perBox, netG, packG, grossG, volCm3: vol / 1000, vol,
      size: [l3.outL || l3.l, l3.outW || l3.w, l3.outH || l3.h].join("×"),
      wh: Number((p.wh * perBox).toFixed(2)),
      liner, l1, l2, l3, product: p
    };
  }
  function validateScheme(state, scheme, forActive) {
    const p = product(state, scheme.sku);
    ["qtyA", "n", "m"].forEach((k) => {
      if (!Number.isInteger(Number(scheme[k])) || Number(scheme[k]) <= 0) throw new Error("各级装箱数量必须为正整数");
    });
    const mats = [scheme.l1, scheme.l2, scheme.l3].map((code) => material(state, code));
    if (scheme.liner) mats.unshift(material(state, scheme.liner));
    if (forActive) mats.forEach((m) => { if (m.status === "停用") throw new Error(m.code + " 已停用，不能用于生效方案"); });
    const l1 = material(state, scheme.l1);
    const l2 = material(state, scheme.l2);
    const l3 = material(state, scheme.l3);
    if (l1.category !== "产品包装盒" && l1.level !== "L1") throw new Error("产品包装盒分类不匹配");
    if (l2.category !== "小包装盒" && l2.level !== "L2") throw new Error("小包装盒分类不匹配");
    if (l3.category !== "大外箱" && l3.level !== "L3") throw new Error("大外箱分类不匹配");
    if (!fits({ l: p.l, w: p.w, h: p.h, outL: p.l, outW: p.w, outH: p.h }, l1, 1)) throw new Error("产品尺寸无法放入所选产品包装盒");
    if (!fits(l1, l2, 0)) throw new Error("产品包装盒无法放入所选小包装盒");
    if (!fits(l2, l3, 0)) throw new Error("小包装盒无法放入所选大外箱");
    const calc = schemeCalc(state, scheme);
    if (calc.grossG > l3.loadKg * 1000) throw new Error("整箱毛重超过外箱最大承重");
    return calc;
  }
  function snapshotScheme(scheme) {
    return clone({
      id: scheme.id, name: scheme.name, sku: scheme.sku, customer: scheme.customer, channel: scheme.channel,
      type: scheme.type, version: scheme.version, isDefault: scheme.isDefault, status: scheme.status,
      liner: scheme.liner, l1: scheme.l1, l2: scheme.l2, l3: scheme.l3, qtyA: scheme.qtyA, n: scheme.n, m: scheme.m
    });
  }
  function saveScheme(state, payload, isNew) {
    bindState(state);
    const id = String(payload.id || "").trim();
    if (!id) throw new Error("请填写方案编码");
    if (!payload.sku) throw new Error("请选择产品 SKU");
    product(state, payload.sku);
    if (isNew && state.schemes.some((s) => s.id === id)) throw new Error("方案编码已存在");
    const draft = {
      id, name: payload.name || id, sku: payload.sku, customer: payload.customer || "通用",
      channel: payload.channel || "默认", type: payload.type || "标准包装",
      isDefault: !!payload.isDefault, remark: payload.remark || "", liner: payload.liner || "",
      l1: payload.l1, l2: payload.l2, l3: payload.l3, qtyA: Number(payload.qtyA), n: Number(payload.n), m: Number(payload.m)
    };
    validateScheme(state, draft, false);
    if (isNew) {
      const row = Object.assign(draft, {
        version: 1, status: "草稿", submitter: "", submitTime: "", reviewer: "", reviewTime: "", reviewResult: "", reviewNote: "",
        versions: [{ version: 1, time: now(), user: user(state).name, note: "新建草稿", snapshot: snapshotScheme(draft) }]
      });
      state.schemes.unshift(row);
      logMaster(state, "新增包装方案", id, "", payload.sku);
      return row;
    }
    const row = schemeOfId(state, id);
    if (row.status === "已生效" || row.status === "已审核") {
      const next = Object.assign({}, row, draft, {
        version: row.version + 1, status: "草稿", submitter: "", submitTime: "", reviewer: "", reviewTime: "", reviewResult: "", reviewNote: "由已生效方案修改生成新版本"
      });
      next.versions = (row.versions || []).concat([{ version: next.version, time: now(), user: user(state).name, note: "修改生成新版本", snapshot: snapshotScheme(next) }]);
      const idx = state.schemes.findIndex((s) => s.id === id);
      state.schemes[idx] = next;
      logMaster(state, "包装方案升版", id, String(row.version), String(next.version));
      return next;
    }
    Object.assign(row, draft);
    row.versions = row.versions || [];
    row.versions.push({ version: row.version, time: now(), user: user(state).name, note: "保存草稿", snapshot: snapshotScheme(row) });
    logMaster(state, "编辑包装方案", id, "", payload.sku);
    return row;
  }
  function submitScheme(state, id) {
    bindState(state);
    const row = schemeOfId(state, id);
    if (row.status !== "草稿" && row.status !== "已驳回") throw new Error("只有草稿可以提交审核");
    validateScheme(state, row, true);
    row.status = "待审核";
    row.submitter = user(state).name;
    row.submitTime = now();
    logMaster(state, "提交包装方案", id, "草稿", "待审核");
  }
  function reviewScheme(state, id, pass, note) {
    bindState(state);
    if (user(state).role !== "主管") throw new Error("只有主管可以审核包装方案");
    const row = schemeOfId(state, id);
    if (row.status !== "待审核") throw new Error("当前方案不是待审核状态");
    row.reviewer = user(state).name;
    row.reviewTime = now();
    row.reviewNote = note || "";
    if (pass) {
      validateScheme(state, row, true);
      if (row.isDefault) {
        state.schemes.forEach((s) => {
          if (s.id !== row.id && s.sku === row.sku && s.customer === row.customer && s.channel === row.channel) s.isDefault = false;
        });
        const p = product(state, row.sku);
        if (row.customer === "通用" && (row.channel === "默认" || !row.channel)) p.scheme = row.id;
      }
      row.status = "已生效";
      row.reviewResult = "通过";
      logMaster(state, "审核包装方案", id, "待审核", "已生效");
    } else {
      row.status = "草稿";
      row.reviewResult = "驳回";
      logMaster(state, "驳回包装方案", id, "待审核", "草稿");
    }
  }
  function setSchemeStatus(state, id, status) {
    bindState(state);
    const row = schemeOfId(state, id);
    if (status === "已停用" && row.status !== "已生效" && row.status !== "已审核") throw new Error("只有已生效方案可以停用");
    if (status === "已生效") validateScheme(state, row, true);
    row.status = status;
    row.statusBy = user(state).name;
    row.statusAt = now();
    logMaster(state, status === "已停用" ? "停用包装方案" : "启用包装方案", id, "", status);
  }
  function copyScheme(state, id) {
    bindState(state);
    const row = schemeOfId(state, id);
    const copy = clone(row);
    copy.id = row.id + "-COPY";
    let n = 1;
    while (state.schemes.some((s) => s.id === copy.id)) { n += 1; copy.id = row.id + "-COPY" + n; }
    copy.name = (row.name || row.id) + " 副本";
    copy.status = "草稿";
    copy.isDefault = false;
    copy.version = 1;
    copy.reviewResult = "";
    copy.reviewNote = "";
    copy.versions = [{ version: 1, time: now(), user: user(state).name, note: "复制自 " + row.id, snapshot: snapshotScheme(copy) }];
    state.schemes.unshift(copy);
    logMaster(state, "复制包装方案", copy.id, row.id, copy.id);
    return copy;
  }
  function recommend(state, sku) {
    const p = product(state, sku);
    const enabledMats = state.materials.filter((m) => m.status !== "停用");
    const l1 = enabledMats.filter((m) => (m.category === "产品包装盒" || m.level === "L1") && fits({ outL: p.l, outW: p.w, outH: p.h, l: p.l, w: p.w, h: p.h }, m, 1))
      .sort((a, b) => (a.inL * a.inW * a.inH) - (b.inL * b.inW * b.inH))[0];
    if (!l1) throw new Error("没有能放下该产品的启用产品包装盒");
    let bestL2 = null;
    enabledMats.filter((m) => m.category === "小包装盒" || m.level === "L2").forEach((box) => {
      const n = Math.max(0, Math.floor(box.inL / l1.outL) * Math.floor(box.inW / l1.outW) * Math.floor(box.inH / l1.outH));
      const weight = n * (p.netG + l1.tareG) + box.tareG;
      if (n > 0 && weight <= box.loadKg * 1000 && (!bestL2 || n > bestL2.n)) bestL2 = { box, n };
    });
    if (!bestL2) throw new Error("没有合适的启用小包装盒");
    let bestL3 = null;
    enabledMats.filter((m) => m.category === "大外箱" || m.level === "L3").forEach((box) => {
      let m = Math.floor(box.inL / bestL2.box.outL) * Math.floor(box.inW / bestL2.box.outW) * Math.floor(box.inH / bestL2.box.outH);
      const unit = bestL2.n * (p.netG + l1.tareG) + bestL2.box.tareG;
      while (m > 0 && m * unit + box.tareG > box.loadKg * 1000) m -= 1;
      if (m > 0 && (!bestL3 || m > bestL3.m)) bestL3 = { box, m };
    });
    if (!bestL3) throw new Error("没有合适的启用大外箱");
    const liner = enabledMats.find((m) => (m.category === "内衬/胶盘" || m.level === "L0") && fits({ outL: p.l, outW: p.w, outH: p.h, l: p.l, w: p.w, h: p.h }, l1, 0));
    const draft = {
      sku, liner: liner ? liner.code : "", l1: l1.code, l2: bestL2.box.code, l3: bestL3.box.code,
      qtyA: 1, n: bestL2.n, m: bestL3.m
    };
    const calc = schemeCalc(state, draft);
    return {
      draft, calc,
      note: "按产品尺寸和包材内部尺寸推荐最小可用组合，确认后保存为草稿。",
      risk: calc.grossG > bestL3.box.loadKg * 800 ? "整箱重量接近承重上限，请人工复核。" : "尺寸和承重校验通过。"
    };
  }
  function queryPack(state, sku, qty, orderNo) {
    const p = product(state, sku);
    const scheme = state.schemes.find((s) => s.id === p.scheme && (s.status === "已生效" || s.status === "已审核"))
      || state.schemes.find((s) => s.sku === sku && (s.status === "已生效" || s.status === "已审核") && s.isDefault);
    if (!scheme) throw new Error(sku + " 没有已生效包装方案");
    const calc = schemeCalc(state, scheme);
    const q = Number(qty || 0);
    const full = q ? Math.floor(q / calc.perBox) : 0;
    const tail = q ? q % calc.perBox : 0;
    const tailInner = tail ? Math.ceil(tail / (calc.a * calc.b)) : 0;
    return { product: p, scheme, calc, qty: q, orderNo: orderNo || "", full, tail, tailInner, cartons: full + (tail ? 1 : 0), smallBoxes: full * calc.c + tailInner };
  }
  function mixedPack(state, lines) {
    const parsed = lines.map((line) => {
      const p = product(state, line.sku);
      const scheme = state.schemes.find((s) => s.sku === line.sku && (s.status === "已生效" || s.status === "已审核"));
      return { sku: line.sku, qty: Number(line.qty), product: p, scheme };
    });
    let weight = 0, volume = 0, wh = 0;
    parsed.forEach((line) => {
      weight += line.product.netG * line.qty;
      volume += line.product.l * line.product.w * line.product.h * line.qty;
      wh += line.product.wh * line.qty;
    });
    const box = state.materials.find((m) => m.code === "CT-A" && m.status !== "停用") || state.materials.find((m) => m.level === "L3");
    const boxVol = (box.inL || box.l) * (box.inW || box.w) * (box.inH || box.h) * 0.7;
    const cartons = Math.max(1, Math.ceil(weight / (box.loadKg * 1000)), Math.ceil(volume / boxVol));
    return {
      lines: parsed, weight, volume, wh: Number(wh.toFixed(2)), cartons, box,
      util: Math.min(100, Math.round(volume / (boxVol * cartons) * 100)),
      note: "混装结果仅作为包装建议，不修改已生效标准方案。锂电池同箱需关注重量和 DG 限制。"
    };
  }
  function schemePayloadError(state, payload, seenKeys, seenIds) {
    const id = String(payload.id || "").trim();
    if (!id) return "请填写方案编码";
    if (seenIds[id]) return "文件内方案编码与第 " + seenIds[id] + " 行重复";
    if (state.schemes.some((s) => s.id === id)) return "方案编码已存在";
    seenIds[id] = payload._row;
    if (!payload.sku) return "请填写 SKU";
    if (!state.products.some((p) => p.sku === payload.sku)) return "SKU 不存在：" + payload.sku;
    if (!payload.l1 || !payload.l2 || !payload.l3) return "包装层级不完整，需要产品包装盒、小包装盒和大外箱";
    const levels = [
      [payload.liner, "内衬/胶盘", "L0", false],
      [payload.l1, "产品包装盒", "L1", true],
      [payload.l2, "小包装盒", "L2", true],
      [payload.l3, "大外箱", "L3", true]
    ];
    for (let i = 0; i < levels.length; i += 1) {
      const code = levels[i][0];
      if (!code) continue;
      const mat = state.materials.find((m) => m.code === code);
      if (!mat) return "包材编码不存在：" + code;
      if (mat.status === "停用") return code + " 已停用";
      if (mat.category !== levels[i][1] && mat.level !== levels[i][2]) return code + " 的分类不符合" + levels[i][1];
    }
    const customer = payload.customer || "通用";
    const channel = payload.channel || "默认";
    const key = payload.sku + "|" + customer + "|" + channel;
    if (seenKeys[key]) return "文件内与第 " + seenKeys[key] + " 行的 SKU、客户、渠道重复";
    const dup = state.schemes.find((s) => s.sku === payload.sku && (s.customer || "通用") === customer && (s.channel || "默认") === channel && s.status !== "已停用");
    if (dup) return "同一 SKU、客户、渠道已存在方案 " + dup.id;
    seenKeys[key] = payload._row;
    try {
      validateScheme(state, Object.assign({}, payload, { customer, channel, qtyA: Number(payload.qtyA), n: Number(payload.n), m: Number(payload.m) }), false);
    } catch (err) {
      return err.message;
    }
    return "";
  }
  function previewSchemeImport(state, payloads) {
    bindState(state);
    const seenKeys = {};
    const seenIds = {};
    const rows = (payloads || []).map((payload) => {
      const reason = schemePayloadError(state, payload, seenKeys, seenIds);
      return { row: payload._row, ok: !reason, reason, payload };
    });
    const ok = rows.filter((r) => r.ok).length;
    return { total: rows.length, ok, fail: rows.length - ok, rows };
  }
  function commitSchemeImport(state, payloads) {
    bindState(state);
    let ok = 0;
    const fails = [];
    (payloads || []).forEach((payload) => {
      try {
        saveScheme(state, payload, true);
        ok += 1;
      } catch (err) {
        fails.push({ row: payload._row, reason: err.message });
      }
    });
    return { ok, fail: fails.length, fails, total: (payloads || []).length };
  }
  function importSchemes(state, text) {
    const lines = String(text || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (lines.length < 2) throw new Error("导入文件没有数据行");
    const payloads = lines.slice(1).map((line, i) => {
      const c = line.split(/,|\t/).map((s) => s.replace(/^"|"$/g, "").trim());
      return {
        _row: i + 2, id: c[0], name: c[1] || c[0], sku: c[2], customer: c[3] || "通用", channel: c[4] || "默认",
        liner: c[5] || "", l1: c[6], qtyA: c[7], l2: c[8], n: c[9], l3: c[10], m: c[11], isDefault: c[12] === "是", remark: c[13] || ""
      };
    });
    const preview = previewSchemeImport(state, payloads);
    const committed = commitSchemeImport(state, preview.rows.filter((r) => r.ok).map((r) => r.payload));
    const fails = preview.rows.filter((r) => !r.ok).map((r) => ({ row: r.row, reason: r.reason })).concat(committed.fails);
    return { ok: committed.ok, fail: fails.length, fails };
  }

  window.WMS_MASTER = {
    warehouse, zone, locationOf, material, product, schemeOfId, enabled,
    stockAtWh, stockAtZone, stockAtCell, openDocs, assertWhActive, schemesUsing,
    saveWarehouse, setWarehouseStatus, deleteWarehouse,
    saveZone, setZoneStatus, deleteZone,
    saveLocation, setLocationStatus, deleteLocation, previewBatch, createBatch, importLocations,
    saveMaterial, setMaterialStatus, deleteMaterial,
    schemeCalc, validateScheme, saveScheme, submitScheme, reviewScheme, setSchemeStatus, copyScheme,
    recommend, queryPack, mixedPack, importSchemes, previewSchemeImport, commitSchemeImport, fits
  };
})();
