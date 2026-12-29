(function () {
  const STD = "标准品";
  const OEM = "OEM";
  const CS = "CS";
  const PENDING = "待指定";

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function now() { return (window.WMS && WMS.now) ? WMS.now() : new Date().toISOString(); }
  function user(state) { return (window.WMS && WMS.user) ? WMS.user(state) : { name: "系统" }; }

  function dims(row) {
    const src = row || {};
    const bizType = src.bizType === OEM ? OEM : STD;
    let custCode = src.custCode;
    if (bizType === STD) custCode = CS;
    else if (!custCode || custCode === CS) custCode = PENDING;
    return { bizType, custCode, custMark: bizType === OEM ? (src.custMark || "") : "" };
  }
  function label(row) { return dims(row).custCode; }
  function match(a, b) {
    const da = dims(a);
    const db = dims(b);
    return da.bizType === db.bizType && da.custCode === db.custCode;
  }
  function stamp(row, src) {
    const d = dims(src || row);
    row.bizType = d.bizType;
    row.custCode = d.custCode;
    row.custMark = d.custMark;
    return row;
  }
  function payload(base, src) {
    return stamp(Object.assign({}, base), src || base);
  }
  function sameInv(a, b) {
    return a.wh === b.wh && a.cell === b.cell && a.sku === b.sku && a.batch === b.batch && a.status === b.status && match(a, b);
  }
  function findInv(state, key) {
    const k = stamp(Object.assign({}, key), key);
    return (state.inventory || []).find((r) => sameInv(r, k)) || null;
  }

  function oemSku(state, sku) {
    const p = (state.products || []).find((x) => x.sku === sku);
    return !!(p && p.oem);
  }
  function seedDims(state, sku, extra) {
    if (extra && extra.bizType) return dims(extra);
    if (oemSku(state, sku)) return { bizType: OEM, custCode: PENDING, custMark: "" };
    return { bizType: STD, custCode: CS, custMark: "" };
  }

  function customer(state, code) {
    return (state.customers || []).find((c) => c.code === code);
  }
  function marksOf(state, custCode) {
    return (state.customerMarks || []).filter((m) => m.customerCode === custCode && m.status !== "停用");
  }
  function enabledCustomers(state) {
    return (state.customers || []).filter((c) => c.status !== "停用");
  }

  function isOemZone(zone) {
    return !!(zone && (zone.type === "OEM" || String(zone.code || "").endsWith("-OEM") || zone.name === "OEM存储区"));
  }
  function oemLocs(state, wh) {
    return (state.locations || []).filter((l) => l.wh === wh && l.status !== "停用" && String(l.zone || "").endsWith("-OEM"));
  }
  function oemCell(state, wh) {
    const locs = oemLocs(state, wh);
    const occupied = new Set((state.inventory || []).filter((r) => r.wh === wh).map((r) => r.cell));
    const empty = locs.find((l) => !occupied.has(l.code));
    return (empty || locs[0] || {}).code || "";
  }
  function locType(state, cell) {
    const loc = (state.locations || []).find((l) => l.code === cell);
    return loc ? loc.zone : "";
  }
  function assertOemLoc(state, cell, bizType) {
    const zone = locType(state, cell);
    const oem = String(zone).endsWith("-OEM");
    if (bizType === OEM && zone && !oem && !/-(IQC|RCV|NG|DG|RTN|SHP|LBL|PKG)$/.test(zone)) {
      throw new Error("OEM 库存应上架到 OEM 库位");
    }
    if (bizType !== OEM && oem) throw new Error("标准品不能放到 OEM 库位");
  }

  function ensureZones(state) {
    state.zoneTypes = state.zoneTypes || [];
    if (!state.zoneTypes.includes("OEM存储区")) state.zoneTypes.push("OEM存储区");
    (state.warehouses || []).forEach((wh) => {
      const code = wh.code + "-OEM";
      if (!(state.zones || []).some((z) => z.code === code)) {
        state.zones.push({
          code, name: "OEM存储区", wh: wh.code, type: "OEM", typeName: "OEM存储区",
          desc: "OEM 商品存储区，归属" + wh.name, mixSku: true, mixBatch: true,
          temp: "15-25℃", humidity: "40-60%", status: "启用", remark: "客户待指定或已指定的 OEM 库存"
        });
      }
      [1, 2, 3].forEach((n) => {
        const locCode = wh.code + "-OEM-0" + n;
        if (!(state.locations || []).some((l) => l.code === locCode)) {
          state.locations.push({
            code: locCode, name: "OEM" + n, wh: wh.code, zone: code,
            type: "整箱位", shelf: "OEM", level: "0", bin: String(n),
            capacity: 200, unit: "件", maxKg: 1000, pickSeq: 90 + n,
            mixSku: true, mixBatch: true, status: "启用", locType: "整箱位", usage: "存储库位"
          });
        }
      });
    });
  }

  function ensureMaster(state) {
    state.customers = state.customers || [];
    state.customerMarks = state.customerMarks || [];
    const seedCustomers = [
      { code: "C-EUFY", name: "EUFY", status: "启用", remark: "OEM 客户" },
      { code: "C-ANKER", name: "Anker", status: "启用", remark: "OEM 客户" },
      { code: "C-NORDIC", name: "Nordic Cell", status: "启用", remark: "B2B 客户" },
      { code: "C-EUSHOP", name: "EU Shop", status: "启用", remark: "电商客户" },
      { code: "C-CHEN", name: "陈先生", status: "启用", remark: "" },
      { code: "C-HK", name: "香港零售", status: "启用", remark: "" }
    ];
    seedCustomers.forEach((row) => {
      if (!state.customers.some((c) => c.code === row.code)) state.customers.push(clone(row));
    });
    const seedMarks = [
      { code: "MK-EUFY", customerCode: "C-EUFY", customerName: "EUFY", name: "EUFY 客户标", status: "启用", remark: "" },
      { code: "MK-ANKER", customerCode: "C-ANKER", customerName: "Anker", name: "Anker 客户标", status: "启用", remark: "" },
      { code: "MK-NORDIC", customerCode: "C-NORDIC", customerName: "Nordic Cell", name: "Nordic 客户标", status: "启用", remark: "" }
    ];
    seedMarks.forEach((row) => {
      if (!state.customerMarks.some((m) => m.code === row.code)) state.customerMarks.push(clone(row));
    });
  }

  function migrateRow(state, row) {
    if (!row.bizType) {
      const d = seedDims(state, row.sku);
      row.bizType = d.bizType;
      row.custCode = row.custCode || d.custCode;
      row.custMark = row.custMark || d.custMark;
    }
    stamp(row, row);
    if (row.bizType === OEM && (row.status === "available" || row.status === "frozen" || row.status === "locked")) {
      const zone = row.zone || "";
      if (String(zone).endsWith("-STO") || String(zone).endsWith("-PCK")) {
        const cell = oemCell(state, row.wh) || (row.wh + "-OEM-01");
        const loc = (state.locations || []).find((l) => l.code === cell);
        if (loc) {
          row.zone = loc.zone;
          row.cell = loc.code;
        }
      }
    }
    return row;
  }

  function migrateDocs(state) {
    const lists = [
      "asns", "fgIns", "returns", "prodOuts", "otherOuts", "transfers", "b2b", "b2d", "fba",
      "defects", "supplierReturns", "cartons", "moves", "freezes", "adjustments", "labelOrders", "ledger"
    ];
    lists.forEach((key) => {
      (state[key] || []).forEach((row) => {
        if (!row) return;
        if (key === "asns") {
          (row.lines || []).forEach((line) => stamp(line, line.bizType ? line : seedDims(state, line.sku)));
          stamp(row, row.lines[0] || row);
          return;
        }
        if (row.sku) stamp(row, row.bizType ? row : seedDims(state, row.sku));
        else if (!row.bizType) stamp(row, { bizType: STD, custCode: CS });
      });
    });
    (state.counts || []).forEach((doc) => {
      (doc.lines || []).forEach((line) => stamp(line, line.bizType ? line : seedDims(state, line.sku)));
    });
    (state.rmas || []).forEach((doc) => {
      (doc.lines || []).forEach((line) => stamp(line, line.bizType ? line : seedDims(state, line.sku)));
      if (!doc.bizType) stamp(doc, doc.lines[0] || { bizType: STD, custCode: CS });
    });
  }

  function seedExamples(state) {
    if (!(state.asns || []).some((a) => a.id === "ASN-20261225-OEM")) {
      state.asns.unshift({
        id: "ASN-20261225-OEM", po: "PO-OEM-261225", supplier: "HL", wh: "WH755", eta: "2026-12-26",
        status: "待到货", cartons: 2, bizType: OEM, custCode: PENDING, custMark: "",
        lines: [{ sku: "CS-18650-OEM", qty: 48, bizType: OEM, custCode: PENDING, custMark: "" }],
        sign: null, iqc: null, batch: null
      });
    }
    const labeled = (state.inventory || []).find((r) => r.sku === "CS-18650-OEM" && r.custCode === "C-EUFY");
    if (!labeled) {
      state.inventory.push({
        wh: "WH755", zone: "WH755-OEM", cell: "WH755-OEM-02", sku: "CS-18650-OEM",
        batch: "OEM-20261218-008", status: "available", qty: 12,
        bizType: OEM, custCode: "C-EUFY", custMark: "MK-EUFY",
        updatedAt: "2026-12-18T02:00:00Z"
      });
    }
    const oemSo = (state.b2b || []).some((o) => o.id === "B2B-OEM-01");
    if (!oemSo) {
      state.b2b.push({
        id: "B2B-OEM-01", so: "SO-OEM-1001", customer: "EUFY", customerCode: "C-EUFY", dest: "DE",
        wh: "WH755", sku: "CS-18650-OEM", qty: 6, status: "待拣货", needLabel: true, eu: true,
        bizType: OEM, custCode: "C-EUFY", custMark: "MK-EUFY"
      });
    }
    (state.labelOrders || []).forEach((o) => {
      if (o.id === "MOCN-261223-02") {
        o.sourceSku = "CS-18650-OEM";
        o.targetSku = "CS-18650-OEM";
        o.bizType = OEM;
        o.custCode = "C-EUFY";
        o.custMark = "MK-EUFY";
        o.customer = "EUFY";
      } else stamp(o, { bizType: STD, custCode: CS });
    });
  }

  function ensure(state) {
    if (!state) return state;
    ensureMaster(state);
    ensureZones(state);
    (state.inventory || []).forEach((row) => migrateRow(state, row));
    migrateDocs(state);
    if (!state.bizReady) {
      seedExamples(state);
      (state.inventory || []).forEach((row) => stamp(row, row));
      migrateDocs(state);
      state.bizReady = true;
    }
    return state;
  }

  function parseBiz(form) {
    const bizType = (form && form.bizType) === OEM ? OEM : STD;
    let custCode = String((form && form.custCode) || "").trim();
    let custMark = String((form && form.custMark) || "").trim();
    if (bizType === STD) {
      custCode = CS;
      custMark = "";
    } else {
      if (!custCode) custCode = PENDING;
    }
    return { bizType, custCode, custMark };
  }

  function assertForm(state, form, opts) {
    const d = parseBiz(form || {});
    const inbound = !!(opts && opts.inbound);
    if (d.bizType === STD) return d;
    if (d.custCode === PENDING) {
      if (!inbound) throw new Error("OEM 出库必须先指定客户");
      return d;
    }
    const cust = customer(state, d.custCode);
    if (!cust) throw new Error("客户不存在");
    if (cust.status === "停用") throw new Error("客户已停用，不能用于新业务");
    if (!d.custMark) throw new Error("OEM 且已指定客户时必须选择客户标识");
    const mark = (state.customerMarks || []).find((m) => m.code === d.custMark);
    if (!mark || mark.customerCode !== d.custCode) throw new Error("客户标识必须属于所选客户");
    if (mark.status === "停用") throw new Error("客户标识已停用");
    return d;
  }

  function assignCustomer(state, form) {
    const qty = Number(form.qty);
    if (!qty || qty <= 0) throw new Error("指定数量必须大于 0");
    const srcKey = stamp({
      wh: form.wh, cell: form.cell, sku: form.sku, batch: form.batch, status: "available"
    }, { bizType: OEM, custCode: PENDING });
    const src = findInv(state, srcKey);
    if (!src || src.qty < qty) throw new Error("没有足够的待指定 OEM 可用库存");
    const d = assertForm(state, { bizType: OEM, custCode: form.custCode, custMark: form.custMark }, { inbound: false });
    WMS.removeStock(state, src, qty, "指定客户", form.sku);
    WMS.addStock(state, payload({
      wh: src.wh, zone: src.zone, cell: src.cell, sku: src.sku, batch: src.batch, status: "available", qty
    }, d), "指定客户", form.sku);
    if (window.WMS && WMS.audit) WMS.audit(state, "指定 OEM 客户", form.sku, PENDING, d.custCode);
    return d;
  }

  function formFields(prefix, value, opts) {
    const d = dims(value || {});
    const inbound = !!(opts && opts.inbound);
    const htmlEsc = (window.WMS_UI && WMS_UI.esc) ? WMS_UI.esc : (v) => String(v ?? "");
    const fieldSelect = (id, labelText, current, options, req) =>
      `<label><span class="lbl">${labelText}${req ? '<span class="req">*</span>' : ""}</span><select id="${id}">${options.map((o) => {
        const val = typeof o === "string" ? o : o.value;
        const text = typeof o === "string" ? o : o.label;
        return `<option value="${htmlEsc(val)}" ${String(current) === String(val) ? "selected" : ""}>${htmlEsc(text)}</option>`;
      }).join("")}</select></label>`;
    let html = fieldSelect(prefix + "Biz", "商品类型", d.bizType, [STD, OEM], true);
    if (d.bizType === OEM) {
      const s = window.WMS_UI ? WMS_UI.state() : { customers: [], customerMarks: [] };
      const custOpts = (inbound ? [{ value: PENDING, label: PENDING }] : []).concat(
        enabledCustomers(s).map((c) => ({ value: c.code, label: c.code + " / " + c.name }))
      );
      html += fieldSelect(prefix + "Cust", "客户编号", d.custCode || (inbound ? PENDING : ""), custOpts, true);
      if (d.custCode && d.custCode !== PENDING) {
        const marks = marksOf(s, d.custCode).map((m) => ({ value: m.code, label: m.code + " / " + m.name }));
        html += fieldSelect(prefix + "Mark", "客户标识", d.custMark || (marks[0] && marks[0].value) || "", [{ value: "", label: "请选择" }].concat(marks), true);
      }
    }
    return html;
  }

  function readForm(prefix) {
    const el = (id) => document.getElementById(id);
    return {
      bizType: el(prefix + "Biz") ? el(prefix + "Biz").value : STD,
      custCode: el(prefix + "Cust") ? el(prefix + "Cust").value : "",
      custMark: el(prefix + "Mark") ? el(prefix + "Mark").value : ""
    };
  }

  const prevSeed = window.WMS_SEED;
  window.WMS_SEED = function seed() {
    const state = prevSeed();
    state.bizReady = false;
    return ensure(state);
  };

  window.WMS_BIZ = {
    STD, OEM, CS, PENDING,
    dims, label, match, stamp, payload, sameInv, findInv, parseBiz, assertForm,
    ensure, assignCustomer, formFields, readForm, oemCell, assertOemLoc, oemSku,
    customer, marksOf, enabledCustomers, isOemZone
  };
})();
