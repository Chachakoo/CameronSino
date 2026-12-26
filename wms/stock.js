(function () {
  const STATUS_NAME = {
    available: "可用", locked: "锁定", frozen: "冻结", qc_hold: "待检",
    pending_putaway: "待上架", defective: "不良", in_transit: "在途"
  };
  const STATUS_KEY = {
    可用: "available", 可用库存: "available", 锁定: "locked", 锁定库存: "locked",
    冻结: "frozen", 冻结库存: "frozen", 待检: "qc_hold", 待检库存: "qc_hold",
    待上架: "pending_putaway", 不良: "defective", 不良库存: "defective",
    在途: "in_transit", 在途库存: "in_transit"
  };
  const CHANGE_MAP = {
    到货签收: "入库增加", IQC: "其他业务变动", IQC不合格: "其他业务变动", IQC合格: "其他业务变动",
    批次收货: "其他业务变动", 上架: "其他业务变动", 期初: "入库增加", 库存调整: "库存调整",
    移库: "其他业务变动", 移库转出: "移库转出", 移库转入: "移库转入", 冻结: "冻结", 解冻: "解冻",
    盘盈: "盘盈", 盘亏: "盘亏", 拆箱: "拆箱", 贴标领料: "出库减少", 贴标成品入库: "入库增加",
    调拨在途: "其他业务变动", 调拨签收: "其他业务变动", 调拨上架: "入库增加",
    销售退货: "入库增加", 退货不良: "入库增加", 其他入库: "入库增加", 出库: "出库减少"
  };

  function now() { return WMS.now(); }
  function user(state) { return WMS.user(state); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function nextId(state, prefix) {
    state.seq = (state.seq || 1) + 1;
    return prefix + "-" + String(state.seq).padStart(4, "0");
  }
  function product(state, sku) { return (state.products || []).find((p) => p.sku === sku); }
  function material(state, code) { return (state.materials || []).find((m) => m.code === code); }
  function warehouse(state, code) { return (state.warehouses || []).find((w) => w.code === code); }
  function location(state, code) { return (state.locations || []).find((l) => l.code === code); }
  function zoneOf(state, code) { return (state.zones || []).find((z) => z.code === code); }
  function customerLabel(state, sku, row) {
    if (row && window.WMS_BIZ) return WMS_BIZ.label(row);
    if (window.WMS_BIZ && sku && typeof sku === "object") return WMS_BIZ.label(sku);
    return "CS";
  }
  function statusKey(value) {
    if (!value) return "available";
    if (STATUS_NAME[value]) return value;
    return STATUS_KEY[value] || value;
  }
  function onHandOf(row) {
    return (row.available || 0) + (row.locked || 0) + (row.frozen || 0) + (row.qc || 0) + (row.pending || 0) + (row.defective || 0);
  }
  function stamp(row) { row.updatedAt = now(); }

  function findInv(state, key) {
    return state.inventory.find((r) => r.wh === key.wh && r.cell === key.cell && r.sku === key.sku && r.batch === key.batch && r.status === key.status && (!window.WMS_BIZ || WMS_BIZ.match(r, key)));
  }
  function qtyAt(state, key) {
    const row = findInv(state, key);
    return row ? row.qty : 0;
  }
  function cellQty(state, cell) {
    return state.inventory.filter((r) => r.cell === cell && r.status !== "in_transit").reduce((n, r) => n + r.qty, 0);
  }
  function availableQty(state, sku, wh) {
    return state.inventory.filter((r) => r.sku === sku && (!wh || r.wh === wh) && r.status === "available").reduce((n, r) => n + r.qty, 0);
  }
  function currentQty(state, sku, wh) {
    return state.inventory.filter((r) => r.sku === sku && (!wh || r.wh === wh) && r.status !== "in_transit").reduce((n, r) => n + r.qty, 0);
  }

  function assertLoc(state, cell, wh) {
    const loc = location(state, cell);
    if (!loc) throw new Error("库位不存在：" + cell);
    if (wh && loc.wh !== wh) throw new Error("库位不属于仓库 " + wh);
    if (loc.status === "停用") throw new Error("库位已停用：" + cell);
    return loc;
  }
  function assertCapacity(state, loc, addQty) {
    const cur = cellQty(state, loc.code);
    if (!loc.capacity) return;
    if (cur > loc.capacity) return;
    if (cur + addQty > loc.capacity * (loc.unit === "箱" || loc.unit === "托盘" ? 50 : 1) && cur + addQty > loc.capacity) {
      if (loc.unit === "件" && cur + addQty > loc.capacity) throw new Error("目标库位超过容量限制");
    }
  }

  function detailRows(state) {
    const map = {};
    (state.inventory || []).forEach((r) => {
      const dim = window.WMS_BIZ ? WMS_BIZ.dims(r) : { bizType: r.bizType || "标准品", custCode: r.custCode || "CS", custMark: r.custMark || "" };
      const key = [r.wh, r.zone, r.cell, r.sku, r.batch, dim.bizType, dim.custCode].join("|");
      if (!map[key]) {
        map[key] = {
          key, wh: r.wh, zone: r.zone, cell: r.cell, sku: r.sku, batch: r.batch,
          name: (product(state, r.sku) || {}).name || r.sku,
          bizType: dim.bizType, custCode: dim.custCode, custMark: dim.custMark,
          label: dim.custCode,
          available: 0, locked: 0, frozen: 0, qc: 0, pending: 0, defective: 0, transit: 0,
          updatedAt: r.updatedAt || ""
        };
      }
      const row = map[key];
      if (r.status === "available") row.available += r.qty;
      else if (r.status === "locked") row.locked += r.qty;
      else if (r.status === "frozen") row.frozen += r.qty;
      else if (r.status === "qc_hold") row.qc += r.qty;
      else if (r.status === "pending_putaway") row.pending += r.qty;
      else if (r.status === "defective") row.defective += r.qty;
      else if (r.status === "in_transit") row.transit += r.qty;
      if ((r.updatedAt || "") > (row.updatedAt || "")) row.updatedAt = r.updatedAt;
    });
    return Object.keys(map).map((k) => {
      const row = map[k];
      row.onHand = onHandOf(row);
      return row;
    }).sort((a, b) => (a.sku + a.wh + a.cell + a.batch).localeCompare(b.sku + b.wh + b.cell + b.batch));
  }

  function safetyOf(state, sku, wh) {
    return (state.safety || []).find((s) => s.sku === sku && s.wh === wh);
  }
  function alertStatus(state, sku, wh) {
    const rule = safetyOf(state, sku, wh);
    const avail = availableQty(state, sku, wh);
    if (!rule) return avail <= 0 ? "无库存" : "正常";
    if (avail <= 0) return "无库存";
    if (avail < rule.min) return "低于安全库存";
    return "正常";
  }

  function parseCsv(text) {
    return String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean).map((line) => {
      const cols = [];
      let cur = "", q = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') { q = !q; continue; }
        if ((ch === "," || ch === "\t") && !q) { cols.push(cur.trim()); cur = ""; continue; }
        cur += ch;
      }
      cols.push(cur.trim());
      return cols;
    });
  }

  function previewOpening(state, text) {
    const rows = parseCsv(text);
    if (!rows.length) throw new Error("没有可导入的数据");
    const head = rows[0].join("");
    const body = /仓库|SKU|库位/.test(head) ? rows.slice(1) : rows;
    const ok = [];
    const errors = [];
    const seen = {};
    body.forEach((cols, idx) => {
      const lineNo = (/仓库|SKU|库位/.test(head) ? idx + 2 : idx + 1);
      const [wh, zone, cell, sku, batch, statusText, qtyText, carton, remark, bizTypeText, custCodeText, custMarkText] = cols;
      const qty = Number(qtyText);
      const fail = (msg) => errors.push({ line: lineNo, msg, raw: cols.join(",") });
      if (!warehouse(state, wh)) return fail("仓库不存在");
      const z = zoneOf(state, zone) || (state.zones || []).find((item) => item.wh === wh && (item.name === zone || item.type === zone || item.typeName === zone));
      if (!z || z.wh !== wh) return fail("库区不属于对应仓库");
      const loc = location(state, cell);
      if (!loc || loc.wh !== wh) return fail("库位不存在或不属于该仓库");
      if (loc.zone !== z.code) return fail("库位不属于对应库区");
      if (!product(state, sku)) return fail("SKU 不存在");
      if (!batch) return fail("批次不能为空");
      if (!Number.isFinite(qty) || qty < 0) return fail("库存数量不能为负数");
      if (qty === 0) return fail("库存数量必须大于 0");
      const status = statusKey(statusText || "可用");
      if (!STATUS_NAME[status]) return fail("库存状态无效");
      const dimInfo = window.WMS_BIZ ? WMS_BIZ.parseBiz({ bizType: bizTypeText || "标准品", custCode: custCodeText, custMark: custMarkText }) : { bizType: "标准品", custCode: "CS", custMark: "" };
      if (window.WMS_BIZ) {
        try { WMS_BIZ.assertForm(state, dimInfo, { inbound: true }); } catch (err) { return fail(err.message); }
        try { if (status === "available") WMS_BIZ.assertOemLoc(state, cell, dimInfo.bizType); } catch (err) { return fail(err.message); }
      }
      const dim = [wh, cell, sku, batch, status, dimInfo.bizType, dimInfo.custCode].join("|");
      if (seen[dim]) {
        seen[dim].qty += qty;
        seen[dim].merged = true;
        return;
      }
      const row = { line: lineNo, wh, zone: z.code, cell, sku, batch, status, qty, carton: carton || "", remark: remark || "", bizType: dimInfo.bizType, custCode: dimInfo.custCode, custMark: dimInfo.custMark, merged: false };
      seen[dim] = row;
      ok.push(row);
    });
    return { ok, errors, total: body.length };
  }

  function commitOpening(state, preview) {
    if (!preview || !preview.ok.length) throw new Error("没有可确认导入的数据");
    if (preview.errors.length) throw new Error("仍有校验错误，不能导入");
    const docNo = "OPEN-" + String(state.seq + 1).padStart(4, "0");
    preview.ok.forEach((row) => {
      WMS.addStock(state, {
        wh: row.wh, zone: row.zone, cell: row.cell, sku: row.sku, batch: row.batch,
        status: row.status, qty: row.qty, updatedAt: now(),
        bizType: row.bizType, custCode: row.custCode, custMark: row.custMark
      }, "期初", docNo);
      if (row.carton) {
        const exists = (state.cartons || []).some((c) => c.id === row.carton);
        if (!exists) {
          state.cartons.unshift({
            id: row.carton, wh: row.wh, zone: row.zone, cell: row.cell, sku: row.sku, qty: row.qty,
            batch: row.batch, scheme: "", schemeVer: 1, grossG: 0, size: "", dpp: "", packedAt: now(),
            status: "在库", bizType: row.bizType, custCode: row.custCode, custMark: row.custMark,
            lines: [{ sku: row.sku, batch: row.batch, qty: row.qty, bizType: row.bizType, custCode: row.custCode, custMark: row.custMark }]
          });
        }
      }
    });
    WMS.audit(state, "期初库存导入", docNo, "", preview.ok.length + " 行");
    return { docNo, count: preview.ok.length };
  }

  function createMove(state, form) {
    const kind = form.kind || "散件移库";
    const from = assertLoc(state, form.from);
    const to = assertLoc(state, form.to);
    if (from.wh !== to.wh) throw new Error("源库位与目标库位必须属于同一个仓库");
    if (from.code === to.code) throw new Error("源库位与目标库位不能相同");
    const qty = Number(form.qty || 0);
    let sku = form.sku;
    let batch = form.batch;
    let cartonId = form.carton || "";
    if (kind === "整箱移库") {
      const carton = (state.cartons || []).find((c) => c.id === cartonId);
      if (!carton || carton.status !== "在库") throw new Error("箱号不存在或不在库");
      if (carton.cell !== from.code) throw new Error("箱号不在源库位");
      sku = carton.sku;
      batch = carton.batch || (carton.lines && carton.lines[0] && carton.lines[0].batch) || "";
      form.bizType = carton.bizType; form.custCode = carton.custCode; form.custMark = carton.custMark;
    } else if (kind === "整库位移库") {
      const rows = state.inventory.filter((r) => r.cell === from.code && r.status === "available" && r.qty > 0);
      if (!rows.length) throw new Error("源库位没有可移动的可用库存");
      sku = rows[0].sku;
      batch = rows[0].batch;
      form.bizType = rows[0].bizType; form.custCode = rows[0].custCode; form.custMark = rows[0].custMark;
      form._src = rows[0];
    } else {
      if (!sku || !batch) throw new Error("请选择 SKU 和批次");
      if (!qty || qty <= 0) throw new Error("移库数量必须大于 0");
      const src = findInv(state, { wh: from.wh, cell: from.code, sku, batch, status: "available", bizType: form.bizType, custCode: form.custCode });
      if (!src) throw new Error("源库位没有对应 SKU 及批次库存");
      if (qty > src.qty) throw new Error("移库数量不能超过源库位可移动数量");
      form._src = src;
    }
    const srcDim = form._src || findInv(state, { wh: from.wh, cell: from.code, sku, batch, status: "available", bizType: form.bizType, custCode: form.custCode }) || {};
    if (window.WMS_BIZ && kind === "散件移库") WMS_BIZ.assertOemLoc(state, to.code, (srcDim.bizType || form.bizType || "标准品"));
    const id = nextId(state, "MV");
    const doc = {
      id, kind, wh: from.wh, fromZone: from.zone, from: from.code, toZone: to.zone, to: to.code,
      sku, batch, qty: kind === "散件移库" ? qty : 0, carton: cartonId,
      bizType: srcDim.bizType || form.bizType || "标准品", custCode: srcDim.custCode || form.custCode || "CS", custMark: srcDim.custMark || form.custMark || "",
      maker: user(state).name, user: "", createdAt: now(), finishedAt: "",
      status: "待确认", remark: form.remark || ""
    };
    state.moves.unshift(doc);
    WMS.audit(state, "创建移库单", id, "", kind);
    return id;
  }

  function movePiece(state, doc, sku, batch, qty, srcRow) {
    const src = srcRow || findInv(state, { wh: doc.wh, cell: doc.from, sku, batch, status: "available", bizType: doc.bizType, custCode: doc.custCode });
    if (!src || src.qty < qty) throw new Error("源库位可用库存不足");
    const target = assertLoc(state, doc.to, doc.wh);
    if (window.WMS_BIZ) WMS_BIZ.assertOemLoc(state, target.code, src.bizType || doc.bizType);
    assertCapacity(state, target, qty);
    WMS.removeStock(state, src, qty, "移库转出", doc.id);
    WMS.addStock(state, { wh: doc.wh, zone: target.zone, cell: target.code, sku, batch, status: "available", qty, bizType: src.bizType, custCode: src.custCode, custMark: src.custMark }, "移库转入", doc.id);
  }

  function confirmMove(state, id) {
    const doc = state.moves.find((m) => m.id === id);
    if (!doc || doc.status !== "待确认") throw new Error("移库单不能确认");
    assertLoc(state, doc.from, doc.wh);
    assertLoc(state, doc.to, doc.wh);
    if (doc.kind === "整箱移库") {
      const carton = state.cartons.find((c) => c.id === doc.carton);
      if (!carton || carton.status !== "在库") throw new Error("箱库存不可移库");
      (carton.lines && carton.lines.length ? carton.lines : [{ sku: carton.sku, batch: carton.batch, qty: carton.qty }]).forEach((line) => {
        movePiece(state, doc, line.sku, line.batch, line.qty);
      });
      carton.cell = doc.to;
      carton.zone = doc.toZone;
      carton.wh = doc.wh;
    } else if (doc.kind === "整库位移库") {
      const rows = state.inventory.filter((r) => r.cell === doc.from && r.status === "available" && r.qty > 0).map(clone);
      if (!rows.length) throw new Error("源库位没有可移动库存");
      rows.forEach((row) => movePiece(state, doc, row.sku, row.batch, row.qty, row));
      state.cartons.filter((c) => c.cell === doc.from && c.status === "在库").forEach((c) => { c.cell = doc.to; c.zone = doc.toZone; });
    } else {
      movePiece(state, doc, doc.sku, doc.batch, Number(doc.qty));
    }
    doc.status = "已完成";
    doc.user = user(state).name;
    doc.finishedAt = now();
    WMS.audit(state, "完成移库", id, "待确认", "已完成");
  }

  function freezableQty(state, form) {
    const rows = state.inventory.filter((r) => r.status === "available"
      && (!form.sku || r.sku === form.sku)
      && (!form.batch || r.batch === form.batch)
      && (!form.wh || r.wh === form.wh)
      && (!form.cell || r.cell === form.cell));
    return rows.reduce((n, r) => n + r.qty, 0);
  }

  function createFreeze(state, form) {
    const qty = Number(form.qty);
    if (!qty || qty <= 0) throw new Error("冻结数量必须大于 0");
    if (!form.reason) throw new Error("请填写冻结原因");
    let cell = form.cell;
    let sku = form.sku;
    let batch = form.batch;
    let wh = form.wh;
    if (form.carton) {
      const carton = state.cartons.find((c) => c.id === form.carton);
      if (!carton || carton.status !== "在库") throw new Error("箱号不存在或不在库");
      cell = carton.cell; sku = carton.sku; batch = carton.batch || (carton.lines[0] && carton.lines[0].batch); wh = carton.wh;
      form.bizType = carton.bizType; form.custCode = carton.custCode; form.custMark = carton.custMark;
    }
    const loc = assertLoc(state, cell, wh);
    const src = findInv(state, { wh: loc.wh, cell: loc.code, sku, batch, status: "available", bizType: form.bizType, custCode: form.custCode });
    if (!src) throw new Error("没有可冻结的可用库存");
    if (qty > src.qty) throw new Error("冻结数量不能超过可冻结库存");
    const locked = qtyAt(state, { wh: loc.wh, cell: loc.code, sku, batch, status: "locked", bizType: src.bizType, custCode: src.custCode });
    if (locked && qty > src.qty) throw new Error("已锁定的库存不能冻结");
    const id = nextId(state, "FZ");
    WMS.removeStock(state, src, qty, "冻结", id);
    WMS.addStock(state, { wh: loc.wh, zone: loc.zone, cell: loc.code, sku, batch, status: "frozen", qty, bizType: src.bizType, custCode: src.custCode, custMark: src.custMark }, "冻结", id);
    state.freezes.unshift({
      id, kind: form.kind || (form.carton ? "按箱号" : "按库位"), sku, batch, wh: loc.wh, zone: loc.zone, cell: loc.code,
      carton: form.carton || "", qty, remain: qty, reason: form.reason, applicant: user(state).name,
      bizType: src.bizType, custCode: src.custCode, custMark: src.custMark,
      frozenAt: now(), unfreezer: "", unfrozenAt: "", status: "已冻结", prevStatus: "available",
      logs: [{ time: now(), user: user(state).name, action: "冻结", qty, reason: form.reason }]
    });
    WMS.audit(state, "冻结库存", id, "", form.reason);
    return id;
  }

  function unfreeze(state, id, qty, reason) {
    const doc = state.freezes.find((f) => f.id === id);
    if (!doc || (doc.status !== "已冻结" && doc.status !== "部分解冻")) throw new Error("冻结单不可解冻");
    const n = Number(qty);
    if (!n || n <= 0) throw new Error("解冻数量必须大于 0");
    if (n > doc.remain) throw new Error("解冻数量不能超过剩余冻结数量");
    if (!reason) throw new Error("请填写解冻原因");
    const src = findInv(state, { wh: doc.wh, cell: doc.cell, sku: doc.sku, batch: doc.batch, status: "frozen", bizType: doc.bizType, custCode: doc.custCode });
    if (!src || src.qty < n) throw new Error("冻结库存不足");
    WMS.removeStock(state, src, n, "解冻", id);
    WMS.addStock(state, { wh: doc.wh, zone: doc.zone, cell: doc.cell, sku: doc.sku, batch: doc.batch, status: doc.prevStatus || "available", qty: n, bizType: doc.bizType, custCode: doc.custCode, custMark: doc.custMark }, "解冻", id);
    doc.remain -= n;
    doc.unfreezer = user(state).name;
    doc.unfrozenAt = now();
    doc.status = doc.remain === 0 ? "已解冻" : "部分解冻";
    doc.logs.push({ time: now(), user: user(state).name, action: "解冻", qty: n, reason });
    WMS.audit(state, "解冻库存", id, "", reason);
  }

  function cartonLines(carton) {
    return carton.lines && carton.lines.length ? carton.lines : [{ sku: carton.sku, batch: carton.batch, qty: carton.qty }];
  }

  function unpackCarton(state, cartonId) {
    const carton = state.cartons.find((c) => c.id === cartonId);
    if (!carton || carton.status !== "在库") throw new Error("箱库存不可拆");
    const lines = cartonLines(carton);
    const total = lines.reduce((n, l) => n + Number(l.qty || 0), 0);
    if (total !== Number(carton.qty) && carton.qty) {
      if (lines.length === 1) carton.qty = total;
      else throw new Error("箱内数量校验失败");
    }
    lines.forEach((line) => {
      const dim = { bizType: line.bizType || carton.bizType, custCode: line.custCode || carton.custCode, custMark: line.custMark || carton.custMark };
      const piece = qtyAt(state, { wh: carton.wh, cell: carton.cell, sku: line.sku, batch: line.batch, status: "available", ...dim })
        + qtyAt(state, { wh: carton.wh, cell: carton.cell, sku: line.sku, batch: line.batch, status: "locked", ...dim })
        + qtyAt(state, { wh: carton.wh, cell: carton.cell, sku: line.sku, batch: line.batch, status: "frozen", ...dim });
      if (piece < line.qty) {
        WMS.addStock(state, { wh: carton.wh, zone: carton.zone, cell: carton.cell, sku: line.sku, batch: line.batch, status: "available", qty: line.qty, ...dim }, "拆箱", carton.id);
      } else {
        state.ledger.unshift({
          id: "LDG-" + String((state.ledgerSeq = (state.ledgerSeq || 2000) + 1)),
          time: now(), docType: "拆箱", changeType: "拆箱", docNo: carton.id, sku: line.sku, batch: line.batch,
          wh: carton.wh, zone: carton.zone, cell: carton.cell, qty: 0, before: piece, after: piece,
          reason: "整箱拆为散件，数量保持一致", user: user(state).name, status: "available"
        });
      }
    });
    carton.status = "已拆箱";
    carton.unpackedAt = now();
    carton.unpackedBy = user(state).name;
    WMS.audit(state, "拆箱", carton.id, "在库", "已拆箱");
  }

  function reserveCarton(state, cartonId) {
    const carton = state.cartons.find((c) => c.id === cartonId);
    if (!carton || carton.status !== "在库") throw new Error("箱库存不可预留");
    cartonLines(carton).forEach((line) => {
      const dim = { bizType: line.bizType || carton.bizType, custCode: line.custCode || carton.custCode, custMark: line.custMark || carton.custMark };
      const src = findInv(state, { wh: carton.wh, cell: carton.cell, sku: line.sku, batch: line.batch, status: "available", ...dim });
      if (!src || src.qty < line.qty) throw new Error("箱内对应散件可用库存不足，不能预留");
      WMS.removeStock(state, src, line.qty, "冻结", "RSV-" + carton.id);
      WMS.addStock(state, { wh: carton.wh, zone: carton.zone, cell: carton.cell, sku: line.sku, batch: line.batch, status: "locked", qty: line.qty, ...dim }, "冻结", "RSV-" + carton.id);
    });
    carton.status = "已预留";
    carton.reservedAt = now();
    WMS.audit(state, "整箱预留", carton.id, "在库", "已预留");
  }

  function createCount(state, form) {
    const kind = form.kind || "全仓盘点";
    const wh = form.wh || state.currentWh;
    let rows = state.inventory.filter((r) => r.wh === wh && r.status !== "in_transit");
    if (kind === "按库区盘点") {
      if (!form.zone) throw new Error("请选择盘点库区");
      rows = rows.filter((r) => r.zone === form.zone);
    }
    if (kind === "按SKU盘点") {
      if (!form.sku) throw new Error("请选择盘点 SKU");
      rows = rows.filter((r) => r.sku === form.sku);
    }
    if (kind === "动碰盘点") {
      const recent = new Set((state.ledger || []).slice(0, 30).map((l) => l.cell + "|" + l.sku));
      rows = rows.filter((r) => recent.has(r.cell + "|" + r.sku));
    }
    if (kind === "循环盘点") rows = rows.slice(0, 6);
    if (!rows.length) throw new Error("盘点范围内没有库存");
    const id = nextId(state, "CNT");
    state.counts.unshift({
      id, kind, wh, scope: form.zone || form.sku || wh, startAt: now(), endAt: form.endAt || "",
      counter: form.counter || user(state).name, recountUser: "", status: "待盲盘", result: "",
      lines: rows.map((r) => ({
        sku: r.sku, batch: r.batch, zone: r.zone, cell: r.cell, status: r.status,
        bizType: r.bizType, custCode: r.custCode, custMark: r.custMark,
        system: r.qty, counted: null, recount: null, diff: null, reason: "", result: ""
      }))
    });
    WMS.audit(state, "创建盘点", id, "", kind);
    return id;
  }

  function submitCount(state, id, countedMap) {
    const doc = state.counts.find((c) => c.id === id);
    if (!doc || (doc.status !== "待盲盘" && doc.status !== "待复盘")) throw new Error("盘点单不能提交");
    const recounting = doc.status === "待复盘";
    doc.lines.forEach((line, idx) => {
      const key = line.cell + "|" + line.sku + "|" + line.batch + "|" + line.status + "|" + (line.bizType || "") + "|" + (line.custCode || "");
      const val = countedMap[key] != null ? countedMap[key] : countedMap[idx];
      const n = Number(val);
      if (!Number.isFinite(n) || n < 0) throw new Error("实盘数量无效：" + line.cell + " " + line.sku);
      if (recounting) line.recount = n;
      else line.counted = n;
      const actual = recounting ? line.recount : line.counted;
      line.diff = actual - line.system;
      line.result = line.diff === 0 ? "账实相符" : (line.diff > 0 ? "盘盈" : "盘亏");
    });
    const hasDiff = doc.lines.some((l) => l.diff);
    if (!recounting && hasDiff) doc.status = "待复盘";
    else if (hasDiff) doc.status = "待审批";
    else { doc.status = "已完成"; doc.result = "账实相符"; }
    doc.endAt = now();
    if (recounting) doc.recountUser = user(state).name;
    WMS.audit(state, recounting ? "提交复盘" : "提交盲盘", id, "", doc.status);
  }

  function approveCount(state, id, pass) {
    if (user(state).role !== "主管") throw new Error("只有主管可以审批盘点差异");
    const doc = state.counts.find((c) => c.id === id);
    if (!doc || doc.status !== "待审批") throw new Error("没有待审批差异");
    if (!pass) {
      doc.status = "待复盘";
      WMS.audit(state, "驳回盘点差异", id, "待审批", "待复盘");
      return;
    }
    const created = [];
    doc.lines.forEach((line) => {
      if (!line.diff) return;
      const adjId = createAdjust(state, {
        kind: line.diff > 0 ? "盘盈" : "盘亏",
        wh: doc.wh, zone: line.zone, cell: line.cell, sku: line.sku, batch: line.batch,
        qty: line.diff, reason: line.reason || ("盘点差异 " + doc.id), status: line.status, countId: doc.id,
        bizType: line.bizType, custCode: line.custCode, custMark: line.custMark
      });
      created.push(adjId);
    });
    doc.status = "已生成调整";
    doc.result = "差异已提交调整审批";
    doc.adjustIds = created;
    WMS.audit(state, "盘点差异审批", id, "待审批", created.join(","));
    return created;
  }

  function createAdjust(state, form) {
    const qty = Number(form.qty);
    if (!qty) throw new Error("调整数量不能为 0");
    const loc = assertLoc(state, form.cell, form.wh);
    const status = statusKey(form.status || "available");
    const dim = window.WMS_BIZ ? WMS_BIZ.assertForm(state, form, { inbound: true }) : { bizType: form.bizType || "标准品", custCode: form.custCode || "CS", custMark: form.custMark || "" };
    const before = qtyAt(state, { wh: loc.wh, cell: loc.code, sku: form.sku, batch: form.batch, status, bizType: dim.bizType, custCode: dim.custCode });
    if (before + qty < 0) throw new Error("调整后库存不能为负数");
    if (!form.reason) throw new Error("请填写调整原因");
    const id = nextId(state, "ADJ");
    state.adjustments.unshift({
      id, kind: form.kind || "其他调整", wh: loc.wh, zone: loc.zone, cell: loc.code,
      sku: form.sku, batch: form.batch, invStatus: status, before, qty, after: before + qty,
      bizType: dim.bizType, custCode: dim.custCode, custMark: dim.custMark,
      reason: form.reason, applicant: user(state).name, reviewer: "", reviewedAt: "",
      status: "待审批", countId: form.countId || "", time: now()
    });
    WMS.audit(state, "提交库存调整", id, "", form.reason);
    return id;
  }

  function approveAdjust(state, id, pass) {
    const doc = state.adjustments.find((a) => a.id === id);
    if (!doc || doc.status !== "待审批") throw new Error("调整单不可审批");
    if (user(state).role !== "主管") throw new Error("只有主管可以审批调整单");
    if (!pass) {
      doc.status = "已驳回";
      doc.reviewer = user(state).name;
      doc.reviewedAt = now();
      WMS.audit(state, "驳回库存调整", id, "待审批", "已驳回");
      return;
    }
    const st = STATUS_NAME[doc.invStatus] ? doc.invStatus : "available";
    if (doc.qty > 0) {
      WMS.addStock(state, { wh: doc.wh, zone: doc.zone, cell: doc.cell, sku: doc.sku, batch: doc.batch, status: st, qty: doc.qty, bizType: doc.bizType, custCode: doc.custCode, custMark: doc.custMark }, doc.kind === "盘盈" ? "盘盈" : "库存调整", id);
    } else {
      WMS.removeStock(state, { wh: doc.wh, cell: doc.cell, sku: doc.sku, batch: doc.batch, status: st, bizType: doc.bizType, custCode: doc.custCode }, Math.abs(doc.qty), doc.kind === "盘亏" ? "盘亏" : "库存调整", id);
    }
    doc.status = "已生效";
    doc.reviewer = user(state).name;
    doc.reviewedAt = now();
    if (doc.countId) {
      const count = state.counts.find((c) => c.id === doc.countId);
      if (count) {
        const pending = state.adjustments.some((a) => a.countId === doc.countId && a.status === "待审批");
        if (!pending) { count.status = "已完成"; count.result = "差异已调整"; }
      }
    }
    WMS.audit(state, "审批库存调整", id, "待审批", "已生效");
  }

  function setSafety(state, sku, wh, min) {
    if (!product(state, sku)) throw new Error("SKU 不存在");
    if (!warehouse(state, wh)) throw new Error("仓库不存在");
    const n = Number(min);
    if (!Number.isFinite(n) || n < 0) throw new Error("安全库存不能为负数");
    let row = safetyOf(state, sku, wh);
    if (!row) {
      row = { sku, wh, min: n, updatedAt: now() };
      state.safety.push(row);
    } else {
      row.min = n;
      row.updatedAt = now();
    }
    WMS.audit(state, "设置安全库存", sku + "/" + wh, "", String(n));
  }

  function setMaterialSafety(state, code, wh, cell, min) {
    const row = (state.materialStock || []).find((r) => r.code === code && r.wh === wh && (!cell || r.cell === cell));
    if (!row) throw new Error("物料库存不存在");
    const n = Number(min);
    if (!Number.isFinite(n) || n < 0) throw new Error("安全库存不能为负数");
    row.safety = n;
    row.updatedAt = now();
    WMS.audit(state, "设置物料安全库存", code, "", String(n));
  }

  function materialRows(state) {
    return (state.materialStock || []).map((r) => {
      const m = material(state, r.code) || {};
      return Object.assign({}, r, {
        name: m.name || r.code,
        type: m.category || r.type || "",
        available: r.available != null ? r.available : Math.max(0, (r.qty || 0) - (r.locked || 0)),
        locked: r.locked || 0,
        status: r.status || "available"
      });
    });
  }

  function applySeed(state) {
    const extraProducts = [
      { sku: "CS-18650-2200", name: "18650 2200mAh", chemistry: "锂离子", voltage: 3.6, mah: 2200, wh: 7.92, l: 18, w: 18, h: 65, netG: 43, un: "UN3480", dpp: true, oem: false, scheme: "SCH-18650" },
      { sku: "CS-18650-3500", name: "18650 3500mAh", chemistry: "锂离子", voltage: 3.6, mah: 3500, wh: 12.6, l: 18, w: 18, h: 65, netG: 48, un: "UN3480", dpp: true, oem: false, scheme: "SCH-18650" },
      { sku: "CS-21700-4500", name: "21700 4500mAh", chemistry: "锂离子", voltage: 3.6, mah: 4500, wh: 16.2, l: 21, w: 21, h: 70, netG: 69, un: "UN3480", dpp: true, oem: false, scheme: "SCH-21700" },
      { sku: "CS-9V-6LR61", name: "9V 碱性电池", chemistry: "碱性", voltage: 9, mah: 0, wh: 0, l: 26, w: 17, h: 48, netG: 45, un: "", dpp: false, oem: false, scheme: "" },
      { sku: "CS-CR2032", name: "CR2032 纽扣电池", chemistry: "锂锰", voltage: 3, mah: 220, wh: 0.66, l: 20, w: 20, h: 3.2, netG: 3, un: "UN3090", dpp: false, oem: false, scheme: "" },
      { sku: "CS-18650-OEM", name: "18650 3000mAh", chemistry: "锂离子", voltage: 3.6, mah: 3000, wh: 10.8, l: 18, w: 18, h: 65, netG: 46, un: "UN3480", dpp: true, oem: true, customer: "", scheme: "SCH-18650" },
      { sku: "CS-21700-OEM", name: "21700 5000mAh", chemistry: "锂离子", voltage: 3.6, mah: 5000, wh: 18, l: 21, w: 21, h: 70, netG: 70, un: "UN3480", dpp: true, oem: true, customer: "", scheme: "SCH-21700" },
      { sku: "CS-PACK-2S1P", name: "2S1P 电池组", chemistry: "锂离子", voltage: 7.4, mah: 3000, wh: 22.2, l: 70, w: 38, h: 20, netG: 110, un: "UN3480", dpp: true, oem: false, scheme: "" },
      { sku: "CS-AA-4PK", name: "AA 四粒装", chemistry: "碱性", voltage: 1.5, mah: 0, wh: 0, l: 60, w: 50, h: 15, netG: 92, un: "", dpp: false, oem: false, scheme: "SCH-AA" }
    ];
    extraProducts.forEach((p) => { if (!state.products.some((x) => x.sku === p.sku)) state.products.push(p); });
    [
      { code: "LBL-CS", name: "CS标签", category: "CS标签", level: "LB", l: 40, w: 20, h: 1, tareG: 1, loadKg: 0.1, cell: "WH755-01-A1" },
      { code: "LBL-OEM", name: "OEM标签", category: "OEM标签", level: "LB", l: 40, w: 20, h: 1, tareG: 1, loadKg: 0.1, cell: "WH755-01-A2", oem: true, customer: "EUFY" },
      { code: "LBL-DPP", name: "DPP二维码标签纸", category: "DPP二维码标签纸", level: "LB", l: 30, w: 30, h: 1, tareG: 1, loadKg: 0.1, cell: "WH755-01-B1" }
    ].forEach((m) => {
      if (!state.materials.some((x) => x.code === m.code)) {
        state.materials.push(Object.assign({
          spec: m.name, desc: m.name, status: "启用", remark: "", inL: m.l, inW: m.w, inH: m.h,
          outL: m.l, outW: m.w, outH: m.h, tareG: m.tareG, loadKg: m.loadKg, material: "纸质",
          recycle: true, ppwr: "可回收", oem: !!m.oem, customer: m.customer || "", price: 0.2, unit: "张",
          supplier: "示例标签供应商", image: "", history: []
        }, m));
      }
    });
    if (!state.matCategories.includes("CS标签")) state.matCategories.push("CS标签", "OEM标签", "DPP二维码标签纸");

    const t0 = "2026-12-01T09:00:00Z";
    function inv(wh, zone, cell, sku, batch, status, qty) {
      const oem = !!(state.products.find((p) => p.sku === sku) || {}).oem;
      return { wh, zone, cell, sku, batch, status, qty, updatedAt: t0, bizType: oem ? "OEM" : "标准品", custCode: oem ? "待指定" : "CS", custMark: "" };
    }
    state.inventory = [
      inv("WH755", "WH755-STO", "WH755-01-A1", "CS-18650-3000", "HL-20261201-001", "available", 480),
      inv("WH755", "WH755-PCK", "WH755-P-01-A1", "CS-18650-3000", "HL-20261201-001", "locked", 40),
      inv("WH755", "WH755-STO", "WH755-01-A1", "CS-18650-3000", "HL-20261115-008", "available", 120),
      inv("WH755", "WH755-STO", "WH755-160-F2", "CS-21700-5000", "DF-20261118-004", "available", 120),
      inv("WH755", "WH755-STO", "WH755-01-A2", "CS-EFT822SL", "YM-20261210-002", "available", 16),
      inv("WH755", "WH755-STO", "WH755-01-B1", "CS-AA-LR6", "AA-20261205-001", "available", 80),
      inv("WH755", "WH755-IQC", "WH755-IQC-01", "CS-18650-2600", "待检-ASN-OPEN", "qc_hold", 80),
      inv("WH755", "WH755-NG", "WH755-NG-01", "CS-T18V-5AH", "NG-20261208-001", "defective", 4),
      inv("WH755", "WH755-STO", "WH755-01-A2", "CS-21700-4000", "DF-20261202-003", "available", 48),
      inv("WH755", "WH755-STO", "WH755-01-B1", "CS-CR123A", "CR-20261120-002", "available", 96),
      inv("WH755", "WH755-PCK", "WH755-P-01-A2", "CS-14500", "LN-20261212-001", "available", 40),
      inv("WH755", "WH755-STO", "WH755-160-F2", "CS-26650", "ZX-20261201-001", "available", 24),
      inv("WH755", "WH755-STO", "WH755-01-A1", "CS-18650-OEM", "OEM-20261203-001", "available", 36),
      inv("WH756", "WH756-STO", "WH756-01-A1", "CS-18650-3000", "HL-20261208-011", "available", 192),
      inv("WH756", "WH756-STO", "WH756-01-A2", "CS-21700-5000", "DF-20261204-006", "available", 80),
      inv("WH756", "WH756-STO", "WH756-01-B1", "CS-AAA-LR03", "AAA-20261201-001", "available", 300),
      inv("WH756", "WH756-STO", "WH756-02-A1", "CS-18650-2200", "HL-20261210-003", "available", 64),
      inv("WH755", "WH755-STO", "WH755-02-A1", "CS-AA-LR6", "AA-20261101-003", "available", 50),
      inv("WH755", "WH755-STO", "WH755-01-A1", "CS-CR2032", "CR-20261201-001", "available", 40),
      inv("WH756", "WH756-STO", "WH756-01-A1", "CS-18650-3500", "HL-20261209-002", "available", 160),
      inv("WH756", "WH756-STO", "WH756-01-A2", "CS-21700-4500", "DF-20261206-001", "available", 72),
      inv("WH852", "WH852-STO", "WH852-01-A1", "CS-18650-3000", "HK-20261128-004", "available", 90),
      inv("WH852", "WH852-STO", "WH852-01-A2", "CS-PACK-2S1P", "PK-20261202-001", "available", 24),
      inv("WH852", "WH852-STO", "WH852-01-B1", "CS-21700-OEM", "OEM-20261207-002", "available", 30),
      inv("WH049", "WH049-STO", "WH049-01-A1", "CS-18650-3000", "HL-20261002-009", "available", 60),
      inv("WH049", "WH049-STO", "WH049-01-A2", "CS-21700-5000", "DF-20261015-002", "available", 48),
      inv("WH049", "WH049-RCV", "WH049-RCV-01", "CS-18650-3000", "TR-261220-01", "in_transit", 48),
      inv("WH001", "WH001-STO", "WH001-01-A1", "CS-21700-5000", "DF-20260912-003", "available", 36),
      inv("WH001", "WH001-STO", "WH001-01-A2", "CS-9V-6LR61", "US-20261120-001", "available", 18),
      inv("WH001", "WH001-STO", "WH001-01-B1", "CS-AA-4PK", "US-20261201-002", "available", 60)
    ];

    state.ledgerSeq = 1000;
    state.ledger = state.inventory.map((r, i) => ({
      id: "LDG-" + (1001 + i), time: t0, docType: "期初", changeType: "入库增加", docNo: "OPEN-" + r.wh,
      sku: r.sku, batch: r.batch, wh: r.wh, zone: r.zone, cell: r.cell, qty: r.qty, before: 0, after: r.qty,
      reason: "期初导入", user: "系统", status: r.status
    }));
    state.ledgerSeq = 1000 + state.inventory.length;

    state.cartons = [
      carton("CTN-WH755-0001", "WH755", "WH755-STO", "WH755-01-A1", "CS-18650-3000", 96, "HL-20261201-001", "SCH-18650", 1, 5240, "380×260×250", "CS18650-000104"),
      carton("CTN-WH755-0002", "WH755", "WH755-STO", "WH755-01-A1", "CS-18650-3000", 96, "HL-20261201-001", "SCH-18650", 1, 5240, "380×260×250", "CS18650-000201"),
      carton("CTN-WH755-0003", "WH755", "WH755-STO", "WH755-160-F2", "CS-21700-5000", 48, "DF-20261118-004", "SCH-21700", 1, 4860, "380×260×250", "CS21700-000011"),
      carton("CTN-WH755-0004", "WH755", "WH755-STO", "WH755-01-A2", "CS-21700-4000", 48, "DF-20261202-003", "SCH-21700-4000", 1, 4700, "380×260×250", ""),
      carton("CTN-WH756-0001", "WH756", "WH756-STO", "WH756-01-A1", "CS-18650-3000", 96, "HL-20261208-011", "SCH-18650", 1, 5240, "380×260×250", ""),
      carton("CTN-WH756-0002", "WH756", "WH756-STO", "WH756-01-A2", "CS-21700-5000", 48, "DF-20261204-006", "SCH-21700", 1, 4860, "380×260×250", ""),
      carton("CTN-WH049-0001", "WH049", "WH049-STO", "WH049-01-A1", "CS-18650-3000", 48, "HL-20261002-009", "SCH-18650", 1, 5240, "380×260×250", "CS18650-000101"),
      carton("CTN-WH001-0001", "WH001", "WH001-STO", "WH001-01-A1", "CS-21700-5000", 24, "DF-20260912-003", "SCH-21700", 1, 3200, "380×260×250", ""),
      carton("CTN-WH852-0001", "WH852", "WH852-STO", "WH852-01-A1", "CS-18650-3000", 48, "HK-20261128-004", "SCH-18650", 1, 5240, "380×260×250", ""),
      carton("CTN-WH756-0003", "WH756", "WH756-STO", "WH756-01-A1", "CS-18650-3500", 96, "HL-20261209-002", "SCH-18650", 1, 5300, "380×260×250", ""),
      {
        id: "CTN-WH755-0005", wh: "WH755", zone: "WH755-STO", cell: "WH755-01-B1", sku: "CS-CR123A", qty: 32,
        batch: "CR-20261120-002", scheme: "SCH-CR123", schemeVer: 1, grossG: 2100, size: "380×260×250",
        dpp: "", packedAt: "2026-12-18T03:00:00Z", status: "在库",
        lines: [{ sku: "CS-CR123A", batch: "CR-20261120-002", qty: 32 }]
      }
    ];

    state.moves = [];
    state.freezes = [];
    state.counts = [];
    state.adjustments = [];
    const prevUser = state.currentUserId;
    state.currentUserId = "u-mgr";

    const mv1 = createMove(state, { kind: "散件移库", from: "WH755-01-B1", to: "WH755-02-A1", sku: "CS-AA-LR6", batch: "AA-20261205-001", qty: 20, remark: "拣货补货", bizType: "标准品", custCode: "CS" });
    confirmMove(state, mv1);
    createMove(state, { kind: "整箱移库", from: "WH755-01-A1", to: "WH755-01-A2", carton: "CTN-WH755-0002", remark: "整箱移位待确认" });
    createMove(state, { kind: "散件移库", from: "WH756-01-A1", to: "WH756-01-B1", sku: "CS-18650-3000", batch: "HL-20261208-011", qty: 12, remark: "库位整理", bizType: "标准品", custCode: "CS" });

    createFreeze(state, { sku: "CS-EFT822SL", batch: "YM-20261210-002", wh: "WH755", cell: "WH755-01-A2", qty: 16, reason: "质量异常", bizType: "标准品", custCode: "CS" });
    createFreeze(state, { sku: "CS-21700-5000", batch: "DF-20261118-004", wh: "WH755", cell: "WH755-160-F2", qty: 20, reason: "DPP信息异常", bizType: "标准品", custCode: "CS" });
    const fz3 = createFreeze(state, { sku: "CS-18650-3000", batch: "HL-20261208-011", wh: "WH756", cell: "WH756-01-A1", qty: 10, reason: "客户投诉", bizType: "标准品", custCode: "CS" });
    unfreeze(state, fz3, 10, "投诉关闭，恢复可用");

    const adjOk = createAdjust(state, { kind: "错录修正", wh: "WH756", cell: "WH756-01-A1", sku: "CS-18650-3000", batch: "HL-20261208-011", qty: 8, reason: "期初少录 8 件", bizType: "标准品", custCode: "CS" });
    approveAdjust(state, adjOk, true);
    createAdjust(state, { kind: "报废", wh: "WH755", cell: "WH755-NG-01", sku: "CS-T18V-5AH", batch: "NG-20261208-001", qty: -1, reason: "外壳破损报废", status: "defective", bizType: "OEM", custCode: "待指定" });
    const adjNo = createAdjust(state, { kind: "其他调整", wh: "WH001", cell: "WH001-01-A1", sku: "CS-21700-5000", batch: "DF-20260912-003", qty: -2, reason: "抽检消耗", bizType: "标准品", custCode: "CS" });
    approveAdjust(state, adjNo, false);

    const cnt1 = createCount(state, { kind: "按SKU盘点", wh: "WH755", sku: "CS-21700-4000", counter: "刘拣货" });
    const c1 = state.counts.find((c) => c.id === cnt1);
    const map1 = {};
    c1.lines.forEach((l) => { map1[l.cell + "|" + l.sku + "|" + l.batch + "|" + l.status + "|" + (l.bizType || "") + "|" + (l.custCode || "")] = l.system - 2; });
    submitCount(state, cnt1, map1);
    submitCount(state, cnt1, map1);
    approveCount(state, cnt1, true);
    const cnt2 = createCount(state, { kind: "循环盘点", wh: "WH049", counter: "张敏" });
    state.counts.find((c) => c.id === cnt2).status = "待盲盘";

    state.safety = [
      { wh: "WH755", sku: "CS-18650-3000", min: 300, updatedAt: t0 },
      { wh: "WH049", sku: "CS-18650-3000", min: 80, updatedAt: t0 },
      { wh: "WH001", sku: "CS-21700-5000", min: 40, updatedAt: t0 },
      { wh: "WH001", sku: "CS-9V-6LR61", min: 30, updatedAt: t0 },
      { wh: "WH852", sku: "CS-PACK-2S1P", min: 20, updatedAt: t0 },
      { wh: "WH756", sku: "CS-18650-2200", min: 50, updatedAt: t0 }
    ];

    state.materialStock = [
      matRow("PB-C18", "WH755", "WH755-STO", "WH755-01-A1", "M-20261201", 860, 40, 200),
      matRow("SB-50", "WH755", "WH755-STO", "WH755-160-F2", "M-20261201", 140, 10, 80),
      matRow("CT-A", "WH755", "WH755-STO", "WH755-01-A2", "M-20261120", 36, 0, 20),
      matRow("LN-C18", "WH755", "WH755-STO", "WH755-01-B1", "M-20261205", 420, 0, 100),
      matRow("PB-C21", "WH755", "WH755-STO", "WH755-01-A1", "M-20261208", 210, 0, 80),
      matRow("CT-FBA", "WH755", "WH755-STO", "WH755-02-A1", "M-20261202", 18, 0, 12),
      matRow("LBL-CS", "WH755", "WH755-STO", "WH755-01-A1", "L-20261201", 500, 20, 120),
      matRow("LBL-OEM", "WH755", "WH755-STO", "WH755-01-A2", "L-20261203", 180, 0, 80),
      matRow("LBL-DPP", "WH755", "WH755-STO", "WH755-01-B1", "L-20261201", 90, 0, 120)
    ];
    state.materialIssues = [
      { id: "MI-0001", code: "PB-C18", name: "18650产品彩盒", wh: "WH755", cell: "WH755-01-A1", qty: 24, user: "孙贴标", time: "2026-12-22T03:10:00Z", ref: "MOCN-261223-01" },
      { id: "MI-0002", code: "LBL-CS", name: "CS标签", wh: "WH755", cell: "WH755-01-A1", qty: 24, user: "孙贴标", time: "2026-12-22T03:20:00Z", ref: "MOCN-261223-01" }
    ];
    state.materialReturns = [
      { id: "MR-0001", code: "SB-50", name: "小包装盒(中)", wh: "WH755", cell: "WH755-160-F2", qty: 4, user: "黄打包", time: "2026-12-21T06:00:00Z", reason: "工单取消退回" }
    ];
    state.fgIns = [
      { id: "FG-261223-01", sku: "CS-18650-3000", qty: 24, carton: "CTN-WH755-0001", cell: "WH755-01-A1", status: "已完成", source: "MOCN-261223-01", user: "孙贴标", time: "2026-12-22T08:00:00Z" },
      { id: "FG-261224-01", sku: "CS-21700-5000", qty: 8, carton: "", cell: "WH755-160-F2", status: "待入库", source: "MOCN-261223-02", user: "", time: "" }
    ];
    state.prodOuts = [
      { id: "PL-261223-01", kind: "成品领料", sku: "CS-18650-3000", code: "", qty: 24, wh: "WH755", dest: "贴标工单 MOCN-261223-01", status: "待出库", user: "", time: "" },
      { id: "PL-261223-02", kind: "包材领料", sku: "", code: "PB-C18", qty: 24, wh: "WH755", dest: "贴标工单 MOCN-261223-01", status: "已出库", user: "孙贴标", time: "2026-12-22T03:10:00Z" }
    ];
    state.otherOuts = [
      { id: "OO-261220-01", sku: "CS-AA-LR6", qty: 2, reason: "样品出库", status: "已出库", user: "郑主管", time: "2026-12-20T04:00:00Z", wh: "WH755" }
    ];
    state.currentUserId = prevUser;
    state.ledger.reverse();
    state.ledger.reverse();
  }

  function carton(id, wh, zone, cell, sku, qty, batch, scheme, ver, grossG, size, dpp) {
    return {
      id, wh, zone, cell, sku, qty, batch, scheme, schemeVer: ver, grossG, size, dpp,
      packedAt: "2026-12-18T03:00:00Z", status: "在库",
      bizType: "标准品", custCode: "CS", custMark: "",
      lines: [{ sku, batch, qty, bizType: "标准品", custCode: "CS", custMark: "" }]
    };
  }
  function matRow(code, wh, zone, cell, batch, qty, locked, safety) {
    return { code, wh, zone, cell, batch, qty, locked, available: qty - locked, safety, status: "available", updatedAt: "2026-12-20T02:00:00Z" };
  }

  const prevSeed = window.WMS_SEED;
  window.WMS_SEED = function seed() {
    const state = prevSeed();
    applySeed(state);
    return state;
  };

  window.WMS_STOCK = {
    STATUS_NAME, detailRows, customerLabel, alertStatus, availableQty, currentQty, safetyOf,
    previewOpening, commitOpening, createMove, confirmMove, createFreeze, unfreeze, freezableQty,
    unpackCarton, reserveCarton, createCount, submitCount, approveCount, createAdjust, approveAdjust,
    setSafety, setMaterialSafety, materialRows, parseCsv, CHANGE_MAP
  };
})();
