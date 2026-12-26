(function () {
  const PHOTO = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="8" fill="#5c6b65"/><text x="48" y="52" text-anchor="middle" fill="#fff" font-size="12" font-family="sans-serif">照片</text></svg>');

  function user(state) { return WMS.user(state); }
  function now() { return WMS.now(); }
  function ensure(state) {
    ["rmas", "rmaReceipts", "rmaCounts", "rmaInspects", "rmaScraps", "scrapBins", "scrapClears", "scrapSigns", "rmaFees", "receivables", "rmaLogs"].forEach((key) => {
      if (!Array.isArray(state[key])) state[key] = [];
    });
    state.rmaSeq = state.rmaSeq || 20;
  }
  function nextNo(state, prefix) {
    ensure(state);
    state.rmaSeq += 1;
    return prefix + "-261225-" + String(state.rmaSeq).padStart(2, "0");
  }
  function rmaOf(state, id) {
    const doc = (state.rmas || []).find((x) => x.id === id);
    if (!doc) throw new Error("RMA 主单不存在");
    return doc;
  }
  function log(state, rmaId, action, docType, docId, detail) {
    ensure(state);
    state.rmaLogs.unshift({ time: now(), user: user(state).name, rmaId, action, docType, docId, detail: detail || "" });
    WMS.audit(state, action, docId || rmaId, "", detail || rmaId);
  }
  function handleTypeOf(plan, type) {
    if (plan) return "退货";
    if (type === "换货" || type === "退货退款") return type;
    throw new Error("未参加 RMA 计划时，处理方式须为换货或退货退款");
  }
  function locOf(state, wh) {
    const rtn = (state.locations || []).find((l) => l.wh === wh && String(l.zone || "").endsWith("-RTN") && l.status !== "停用");
    if (rtn) return { zone: rtn.zone, cell: rtn.code };
    const rcv = (state.locations || []).find((l) => l.wh === wh && String(l.zone || "").endsWith("-RCV") && l.status !== "停用");
    if (rcv) return { zone: rcv.zone, cell: rcv.code };
    return { zone: wh + "-RCV", cell: wh + "-RCV-01" };
  }
  function skuLines(rma) {
    return (rma.lines || []).map((line) => line.sku);
  }
  function sumBySku(rows, sku, pick) {
    return (rows || []).reduce((n, row) => {
      if (row.sku && row.sku !== sku) return n;
      if (row.lines) return n + row.lines.filter((l) => l.sku === sku).reduce((m, l) => m + pick(l), 0);
      return n + (row.sku === sku ? pick(row) : 0);
    }, 0);
  }
  function summary(state, rma) {
    ensure(state);
    return (rma.lines || []).map((line) => {
      const sku = line.sku;
      const signed = sumBySku((state.rmaReceipts || []).filter((d) => d.rmaId === rma.id), sku, (l) => Number(l.recvQty || 0));
      const sealed = sumBySku((state.rmaCounts || []).filter((d) => d.rmaId === rma.id), sku, (l) => Number(l.sealedQty || 0));
      const opened = sumBySku((state.rmaCounts || []).filter((d) => d.rmaId === rma.id), sku, (l) => Number(l.openedQty || 0));
      const foreign = sumBySku((state.rmaCounts || []).filter((d) => d.rmaId === rma.id), sku, (l) => Number(l.foreignQty || 0));
      const counted = sealed + opened + foreign;
      const inspects = (state.rmaInspects || []).filter((d) => d.rmaId === rma.id && d.sku === sku && d.status === "已完成");
      const inspected = inspects.reduce((n, d) => n + Number(d.qty || 0), 0);
      const good = inspects.reduce((n, d) => n + Number(d.goodQty || 0), 0);
      const bad = inspects.reduce((n, d) => n + Number(d.badQty || 0), 0);
      const inboundQty = (state.returns || []).filter((d) => d.rmaId === rma.id && d.sku === sku && d.status === "已完成").reduce((n, d) => n + Number(d.qty || 0), 0);
      return {
        sku, applyQty: Number(line.applyQty || 0), signed, counted, remainCount: Math.max(0, signed - counted),
        sealed, opened, foreign, inspected, remainInspect: Math.max(0, opened - inspected),
        good, bad, inboundQty
      };
    });
  }
  function totals(rows) {
    return rows.reduce((acc, row) => {
      Object.keys(row).forEach((key) => {
        if (key === "sku") return;
        acc[key] = (acc[key] || 0) + Number(row[key] || 0);
      });
      return acc;
    }, { applyQty: 0, signed: 0, counted: 0, remainCount: 0, sealed: 0, opened: 0, foreign: 0, inspected: 0, remainInspect: 0, good: 0, bad: 0, inboundQty: 0 });
  }
  function inboundDone(state, rmaId) {
    return (state.returns || []).filter((d) => d.rmaId === rmaId).every((d) => d.status === "已完成");
  }
  function inspectDone(state, rmaId) {
    return (state.rmaInspects || []).filter((d) => d.rmaId === rmaId).every((d) => d.status === "已完成");
  }
  function scrapDone(state, rmaId) {
    const scraps = (state.rmaScraps || []).filter((d) => d.rmaId === rmaId);
    const iqcs = (state.defects || []).filter((d) => d.rmaId === rmaId);
    return scraps.every((d) => d.status === "已完成") && iqcs.every((d) => d.status !== "待处理");
  }
  function feeDone(state, rmaId) {
    return (state.rmaFees || []).filter((d) => d.rmaId === rmaId).every((d) => d.status === "已完成");
  }
  function binsDone(state, rmaId) {
    const binIds = [...new Set((state.rmaScraps || []).filter((d) => d.rmaId === rmaId).map((d) => d.binId).filter(Boolean))];
    return binIds.every((id) => {
      const bin = (state.scrapBins || []).find((b) => b.id === id);
      return bin && bin.status === "已关闭";
    });
  }
  function refresh(state, rmaId) {
    ensure(state);
    const rma = rmaOf(state, rmaId);
    const rows = summary(state, rma);
    const tot = totals(rows);
    const hasReceipt = (state.rmaReceipts || []).some((d) => d.rmaId === rmaId);
    rma.signedQty = tot.signed;
    rma.countedQty = tot.counted;
    rma.remainQty = tot.remainCount;
    rma.applyQty = tot.applyQty;
    if (!hasReceipt) {
      rma.status = "待签收";
      rma.stage = "签收";
    } else if (tot.remainCount > 0 || tot.signed === 0) {
      rma.status = "待清点";
      rma.stage = "清点";
    } else if (!(inboundDone(state, rmaId) && inspectDone(state, rmaId) && scrapDone(state, rmaId) && feeDone(state, rmaId) && binsDone(state, rmaId))) {
      rma.status = "处理中";
      rma.stage = "仓库处理";
    } else {
      rma.status = "已完成";
      rma.stage = "完成";
    }
    return rma;
  }
  function refreshAll(state) {
    ensure(state);
    (state.rmas || []).forEach((rma) => refresh(state, rma.id));
  }
  function stagingBin(state, wh) {
    ensure(state);
    let bin = (state.scrapBins || []).find((b) => b.wh === wh && b.status === "暂存中");
    if (!bin) {
      bin = { id: nextNo(state, "RMA-BX"), wh, status: "暂存中", qty: 0, rmaCount: 0, createdAt: now(), sealedAt: "", sealedBy: "" };
      state.scrapBins.unshift(bin);
    }
    return bin;
  }
  function recountBin(state, bin) {
    const scraps = (state.rmaScraps || []).filter((d) => d.binId === bin.id);
    bin.qty = scraps.reduce((n, d) => n + Number(d.qty || 0), 0);
    bin.rmaCount = new Set(scraps.map((d) => d.rmaId)).size;
  }
  function createInbound(state, payload) {
    const rma = rmaOf(state, payload.rmaId);
    const id = nextNo(state, "RK");
    state.returns = state.returns || [];
    const line = (rma.lines || []).find((l) => l.sku === payload.sku) || rma;
    state.returns.unshift({
      id, rmaId: rma.id, countId: payload.countId || "", inspectId: payload.inspectId || "",
      customer: rma.customer, customerCode: rma.customerCode || "", sku: payload.sku, qty: Number(payload.qty), dpp: "",
      bizType: line.bizType || rma.bizType || "标准品",
      custCode: (line.bizType || rma.bizType) === "OEM" ? (line.custCode || rma.customerCode || rma.custCode || "待指定") : "CS",
      custMark: line.custMark || rma.custMark || "",
      reason: "退货 " + rma.id, status: "待入库", result: "", wh: rma.wh, user: "", time: ""
    });
    log(state, rma.id, "生成退货入库", "退货入库", id, payload.sku + " × " + payload.qty);
    return id;
  }

  function pushCim(state, form) {
    ensure(state);
    const cimNo = String(form.cimNo || "").trim();
    const customer = String(form.customer || "").trim();
    const customerCode = String(form.customerCode || "").trim();
    const sku = String(form.sku || "").trim();
    const applyQty = Number(form.applyQty);
    const plan = !!form.rmaPlan;
    if (!cimNo) throw new Error("请填写 CIM 原始单号");
    if (!customer) throw new Error("请填写客户名称");
    if (!sku) throw new Error("请选择 SKU");
    if (!applyQty || applyQty <= 0) throw new Error("申请数量必须大于 0");
    if ((state.rmas || []).some((d) => d.cimNo === cimNo)) throw new Error("该 CIM 单号已接收");
    if (!(state.products || []).some((p) => p.sku === sku)) throw new Error("SKU不存在");
    const id = nextNo(state, "RMA");
    const rma = {
      id, cimNo, source: "CIM", customer, customerCode: customerCode || customer,
      wh: form.wh || state.currentWh, rmaPlan: plan, handleType: handleTypeOf(plan, form.handleType),
      lines: [{ sku, applyQty, bizType: form.bizType || "标准品", custCode: (form.bizType === "OEM" ? (form.custCode || customerCode || "待指定") : "CS"), custMark: form.custMark || "" }],
      bizType: form.bizType || "标准品", custCode: form.bizType === "OEM" ? (form.custCode || customerCode || "待指定") : "CS", custMark: form.custMark || "",
      status: "待签收", stage: "签收",
      signedQty: 0, countedQty: 0, remainQty: 0, applyQty, createdAt: now()
    };
    state.rmas.unshift(rma);
    log(state, id, "接收 CIM 推单", "RMA 主单", id, cimNo);
    refresh(state, id);
    return id;
  }

  function sign(state, form) {
    ensure(state);
    const rma = rmaOf(state, form.rmaId);
    if (rma.status === "已完成") throw new Error("RMA 已完成，不能再签收");
    const lines = (form.lines || []).map((line) => ({ sku: line.sku, recvQty: Number(line.recvQty) })).filter((line) => line.recvQty > 0);
    if (!lines.length) throw new Error("请填写实际签收数量");
    lines.forEach((line) => {
      if (!skuLines(rma).includes(line.sku)) throw new Error("签收 SKU 必须与 CIM 申请一致");
    });
    const id = nextNo(state, "RMA-QS");
    state.rmaReceipts.unshift({
      id, rmaId: rma.id, customer: rma.customer, wh: rma.wh, signedAt: now(),
      user: user(state).name, remark: String(form.remark || "").trim(), lines
    });
    log(state, rma.id, "仓库签收", "签收单", id, lines.map((l) => l.sku + " × " + l.recvQty).join("，"));
    refresh(state, rma.id);
    return id;
  }

  function count(state, form) {
    ensure(state);
    const rma = rmaOf(state, form.rmaId);
    if (!(state.rmaReceipts || []).some((d) => d.rmaId === rma.id)) throw new Error("请先完成签收");
    const rows = summary(state, rma);
    const lines = (form.lines || []).map((line) => ({
      sku: line.sku,
      sealedQty: Number(line.sealedQty || 0),
      openedQty: Number(line.openedQty || 0),
      foreignQty: Number(line.foreignQty || 0),
      foreignPhotos: line.foreignPhotos || [],
      remark: String(line.remark || "").trim()
    })).filter((line) => line.sealedQty + line.openedQty + line.foreignQty > 0);
    if (!lines.length) throw new Error("请至少清点一个 SKU");
    lines.forEach((line) => {
      const row = rows.find((x) => x.sku === line.sku);
      if (!row) throw new Error("清点 SKU 必须与 CIM 申请一致");
      if (line.sealedQty < 0 || line.openedQty < 0 || line.foreignQty < 0) throw new Error("清点数量不能为负数");
      const qty = line.sealedQty + line.openedQty + line.foreignQty;
      if (qty > row.remainCount) throw new Error(line.sku + " 清点数量不能超过剩余未清点 " + row.remainCount);
      if (line.foreignQty > 0 && !(line.foreignPhotos || []).length) throw new Error(line.sku + " 非公司产品必须上传照片");
    });
    const id = nextNo(state, "RMA-QD");
    state.rmaCounts.unshift({ id, rmaId: rma.id, countedAt: now(), user: user(state).name, remark: String(form.remark || "").trim(), lines });
    lines.forEach((line) => {
      if (line.sealedQty > 0) createInbound(state, { rmaId: rma.id, countId: id, sku: line.sku, qty: line.sealedQty });
      if (line.openedQty > 0) {
        const inspectId = nextNo(state, "RMA-JC");
        state.rmaInspects.unshift({
          id: inspectId, rmaId: rma.id, countId: id, sku: line.sku, qty: 0, pendingQty: line.openedQty,
          goodQty: 0, badQty: 0, badReason: "", badAction: "", user: "", inspectedAt: "", status: "待检测"
        });
        log(state, rma.id, "生成检测任务", "检测单", inspectId, line.sku + " × " + line.openedQty);
      }
      if (line.foreignQty > 0) {
        const feeId = nextNo(state, "RMA-FY");
        const recId = nextNo(state, "RMA-YS");
        state.rmaFees.unshift({
          id: feeId, rmaId: rma.id, countId: id, customer: rma.customer, skuOrDesc: line.sku,
          qty: line.foreignQty, amount: 0, voucher: "", payStatus: "待支付", paidAt: "",
          disposeType: "", result: "", receivableId: recId, outboundId: "", status: "待处理", photos: line.foreignPhotos
        });
        state.receivables.unshift({
          id: recId, feeId, rmaId: rma.id, customer: rma.customer, amount: 0, status: "待支付", paidAt: "", payments: []
        });
        log(state, rma.id, "生成费用账单", "费用账单", feeId, line.sku + " × " + line.foreignQty);
      }
    });
    log(state, rma.id, "分批清点", "清点单", id, lines.map((l) => l.sku).join("，"));
    refresh(state, rma.id);
    return id;
  }

  function inspect(state, form) {
    ensure(state);
    const doc = (state.rmaInspects || []).find((x) => x.id === form.id);
    if (!doc || doc.status !== "待检测") throw new Error("检测单不能提交");
    const rma = rmaOf(state, doc.rmaId);
    const qty = Number(form.qty);
    const goodQty = Number(form.goodQty || 0);
    const badQty = Number(form.badQty || 0);
    const row = summary(state, rma).find((x) => x.sku === doc.sku);
    if (!(qty > 0)) throw new Error("本次检测数量必须大于 0");
    if (qty > (doc.pendingQty || 0)) throw new Error("检测数量不能超过待检测数量 " + doc.pendingQty);
    if (row && qty > row.remainInspect) throw new Error("检测数量不能超过剩余待检测数量");
    if (goodQty + badQty !== qty) throw new Error("良品数量与不良品数量之和必须等于本次检测数量");
    if (badQty > 0 && !String(form.badReason || "").trim()) throw new Error("不良品必须填写不良原因");
    if (badQty > 0 && form.badAction !== "IQC" && form.badAction !== "报废") throw new Error("不良品请选择 IQC 或报废");
    doc.qty = qty;
    doc.goodQty = goodQty;
    doc.badQty = badQty;
    doc.badReason = String(form.badReason || "").trim();
    doc.badAction = badQty > 0 ? form.badAction : "";
    doc.user = user(state).name;
    doc.inspectedAt = now();
    doc.status = "已完成";
    if (goodQty > 0) createInbound(state, { rmaId: rma.id, countId: doc.countId, inspectId: doc.id, sku: doc.sku, qty: goodQty });
    if (badQty > 0 && form.badAction === "IQC") {
      const ngId = nextNo(state, "RMA-IQC");
      state.defects = state.defects || [];
      state.defects.unshift({ id: ngId, sku: doc.sku, batch: "RMA-" + rma.id, qty: badQty, type: "RMA检测不良", status: "待处理", rmaId: rma.id, inspectId: doc.id, reason: doc.badReason });
      log(state, rma.id, "不良转 IQC", "不良品", ngId, doc.sku + " × " + badQty);
    }
    if (badQty > 0 && form.badAction === "报废") {
      const bin = stagingBin(state, rma.wh);
      const scrapId = nextNo(state, "RMA-BF");
      state.rmaScraps.unshift({
        id: scrapId, rmaId: rma.id, inspectId: doc.id, sku: doc.sku, qty: badQty, reason: doc.badReason,
        wh: rma.wh, binId: bin.id, createdAt: now(), status: "已入箱"
      });
      recountBin(state, bin);
      log(state, rma.id, "不良入报废箱", "报废单", scrapId, bin.id);
    }
    const left = Number(doc.pendingQty || 0) - qty;
    if (left > 0) {
      state.rmaInspects.unshift({
        id: nextNo(state, "RMA-JC"), rmaId: rma.id, countId: doc.countId, sku: doc.sku, qty: 0, pendingQty: left,
        goodQty: 0, badQty: 0, badReason: "", badAction: "", user: "", inspectedAt: "", status: "待检测"
      });
    }
    log(state, rma.id, "商品检测", "检测单", doc.id, "良品 " + goodQty + " / 不良 " + badQty);
    refresh(state, rma.id);
    return doc.id;
  }

  function completeInbound(state, id) {
    const doc = (state.returns || []).find((x) => x.id === id);
    if (!doc || doc.status !== "待入库") throw new Error("退货入库单不能入库");
    const loc = locOf(state, doc.wh || state.currentWh);
    if (window.WMS_BIZ && (doc.bizType === "OEM")) {
      const oem = WMS_BIZ.oemCell(state, doc.wh || state.currentWh);
      if (oem) {
        const oemLoc = (state.locations || []).find((l) => l.code === oem);
        if (oemLoc) { loc.zone = oemLoc.zone; loc.cell = oemLoc.code; }
      }
    }
    WMS.addStock(state, {
      wh: doc.wh || state.currentWh, zone: loc.zone, cell: loc.cell, sku: doc.sku, batch: "RK-" + doc.id, status: "available", qty: doc.qty,
      bizType: doc.bizType || "标准品", custCode: doc.custCode || "CS", custMark: doc.custMark || ""
    }, "退货入库", doc.id);
    doc.status = "已完成";
    doc.result = "良品入库";
    doc.user = user(state).name;
    doc.time = now();
    if (doc.rmaId) {
      log(state, doc.rmaId, "退货入库完成", "退货入库", doc.id, doc.sku + " × " + doc.qty);
      refresh(state, doc.rmaId);
    } else {
      WMS.audit(state, "退货入库", doc.id, "待入库", "已完成");
    }
  }

  function sealBin(state, binId) {
    ensure(state);
    const bin = (state.scrapBins || []).find((b) => b.id === binId);
    if (!bin || bin.status !== "暂存中") throw new Error("只有暂存中的报废箱可以封箱");
    if (!bin.qty) throw new Error("空箱不能封箱");
    bin.status = "待清箱";
    bin.sealedAt = now();
    bin.sealedBy = user(state).name;
    (state.rmaScraps || []).filter((d) => d.binId === bin.id).forEach((d) => { d.status = "待清箱"; refresh(state, d.rmaId); });
    const clearId = nextNo(state, "RMA-QX");
    const scraps = (state.rmaScraps || []).filter((d) => d.binId === bin.id);
    state.scrapClears.unshift({
      id: clearId, binId: bin.id, wh: bin.wh, recycler: "", summary: scraps.map((d) => ({ rmaId: d.rmaId, sku: d.sku, qty: d.qty })),
      rmaIds: [...new Set(scraps.map((d) => d.rmaId))], clearedAt: "", status: "待清箱", user: user(state).name
    });
    scraps.forEach((d) => log(state, d.rmaId, "报废箱封箱", "报废箱", bin.id, clearId));
    return clearId;
  }

  function clearBin(state, form) {
    ensure(state);
    const doc = (state.scrapClears || []).find((x) => x.id === form.id);
    if (!doc || doc.status !== "待清箱") throw new Error("清箱单不能提交");
    const recycler = String(form.recycler || "").trim();
    if (!recycler) throw new Error("请填写回收公司");
    doc.recycler = recycler;
    doc.clearedAt = now();
    doc.status = "待回收签收";
    (doc.rmaIds || []).forEach((rmaId) => log(state, rmaId, "生成清箱单", "清箱单", doc.id, recycler));
    return doc.id;
  }

  function signRecycle(state, form) {
    ensure(state);
    const clear = (state.scrapClears || []).find((x) => x.id === form.clearId);
    if (!clear || clear.status !== "待回收签收") throw new Error("清箱单不能回收签收");
    const photos = form.photos || [];
    if (!photos.length) throw new Error("请上传回收签收照片");
    const id = nextNo(state, "RMA-HS");
    state.scrapSigns.unshift({ id, clearId: clear.id, binId: clear.binId, photos, signedAt: now(), user: user(state).name, status: "已完成" });
    clear.status = "已完成";
    const bin = (state.scrapBins || []).find((b) => b.id === clear.binId);
    if (bin) bin.status = "已关闭";
    (state.rmaScraps || []).filter((d) => d.binId === clear.binId).forEach((d) => {
      d.status = "已完成";
      log(state, d.rmaId, "回收签收", "回收签收", id, clear.binId);
      refresh(state, d.rmaId);
    });
    return id;
  }

  function saveFee(state, form) {
    const fee = (state.rmaFees || []).find((x) => x.id === form.id);
    if (!fee || fee.status === "已完成") throw new Error("费用账单不能维护");
    const amount = Number(form.amount);
    if (!(amount > 0)) throw new Error("请填写垃圾处理费用");
    if (!form.voucher) throw new Error("请上传费用凭证");
    fee.amount = amount;
    fee.voucher = form.voucher;
    const rec = (state.receivables || []).find((x) => x.id === fee.receivableId);
    if (rec) rec.amount = amount;
    log(state, fee.rmaId, "登记费用", "费用账单", fee.id, String(amount));
    refresh(state, fee.rmaId);
  }

  function payFee(state, form) {
    const fee = (state.rmaFees || []).find((x) => x.id === form.id);
    if (!fee) throw new Error("费用账单不存在");
    if (!(fee.amount > 0) || !fee.voucher) throw new Error("请先上传费用凭证并记录应收费用");
    if (fee.payStatus === "已支付") throw new Error("该账单已支付");
    fee.payStatus = "已支付";
    fee.paidAt = now();
    const rec = (state.receivables || []).find((x) => x.id === fee.receivableId);
    if (rec) {
      rec.status = "已支付";
      rec.paidAt = fee.paidAt;
      rec.payments = rec.payments || [];
      rec.payments.unshift({ time: fee.paidAt, amount: fee.amount, user: user(state).name });
    }
    log(state, fee.rmaId, "客户支付", "客户应收", fee.receivableId, String(fee.amount));
    refresh(state, fee.rmaId);
  }

  function disposeFee(state, form) {
    const fee = (state.rmaFees || []).find((x) => x.id === form.id);
    if (!fee) throw new Error("费用账单不存在");
    if (fee.payStatus !== "已支付") throw new Error("客户支付后才能选择处理方式");
    if (form.disposeType !== "丢弃" && form.disposeType !== "寄回客户") throw new Error("请选择丢弃或寄回客户");
    fee.disposeType = form.disposeType;
    if (form.disposeType === "寄回客户") {
      const outId = nextNo(state, "OO");
      state.otherOuts = state.otherOuts || [];
      state.otherOuts.unshift({
        id: outId, sku: fee.skuOrDesc, qty: fee.qty, reason: "RMA 寄回 " + fee.rmaId, status: "已出库",
        user: user(state).name, time: now(), wh: rmaOf(state, fee.rmaId).wh
      });
      fee.outboundId = outId;
      fee.result = "已寄回客户";
    } else {
      fee.result = "已丢弃";
    }
    fee.status = "已完成";
    log(state, fee.rmaId, "费用商品处理", "费用账单", fee.id, fee.result);
    refresh(state, fee.rmaId);
  }

  function onDefectHandled(state, defect) {
    if (defect && defect.rmaId) refresh(state, defect.rmaId);
  }

  function applySeed(state) {
    ensure(state);
    state.returns = [];
    state.rmas = [
      { id: "RMA-261223-01", cimNo: "CIM-RMA-1001", source: "CIM", customer: "Nordic Cell", customerCode: "C-NORDIC", wh: "WH755", rmaPlan: true, handleType: "退货", lines: [{ sku: "CS-18650-3000", applyQty: 2 }], status: "待签收", stage: "签收", signedQty: 0, countedQty: 0, remainQty: 0, applyQty: 2, createdAt: "2026-12-23T02:10:00Z" },
      { id: "RMA-261224-01", cimNo: "CIM-RMA-1002", source: "CIM", customer: "EU Shop", customerCode: "C-EUSHOP", wh: "WH049", rmaPlan: false, handleType: "退货退款", lines: [{ sku: "CS-18650-3000", applyQty: 6 }], status: "处理中", stage: "仓库处理", signedQty: 6, countedQty: 6, remainQty: 0, applyQty: 6, createdAt: "2026-12-24T03:00:00Z" },
      { id: "RMA-261220-01", cimNo: "CIM-RMA-1003", source: "CIM", customer: "陈先生", customerCode: "C-CHEN", wh: "WH755", rmaPlan: true, handleType: "退货", lines: [{ sku: "CS-21700-5000", applyQty: 4 }], status: "处理中", stage: "仓库处理", signedQty: 4, countedQty: 4, remainQty: 0, applyQty: 4, createdAt: "2026-12-20T01:00:00Z" },
      { id: "RMA-261220-02", cimNo: "CIM-RMA-1004", source: "CIM", customer: "香港零售", customerCode: "C-HK", wh: "WH755", rmaPlan: false, handleType: "换货", lines: [{ sku: "CS-18650-3000", applyQty: 2 }], status: "处理中", stage: "仓库处理", signedQty: 2, countedQty: 2, remainQty: 0, applyQty: 2, createdAt: "2026-12-20T02:00:00Z" }
    ];
    state.rmaReceipts = [
      { id: "RMA-QS-261224-01", rmaId: "RMA-261224-01", customer: "EU Shop", wh: "WH049", signedAt: "2026-12-24T04:00:00Z", user: "张敏", remark: "外箱完好", lines: [{ sku: "CS-18650-3000", recvQty: 6 }] },
      { id: "RMA-QS-261220-01", rmaId: "RMA-261220-01", customer: "陈先生", wh: "WH755", signedAt: "2026-12-20T03:00:00Z", user: "郑主管", remark: "", lines: [{ sku: "CS-21700-5000", recvQty: 4 }] },
      { id: "RMA-QS-261220-02", rmaId: "RMA-261220-02", customer: "香港零售", wh: "WH755", signedAt: "2026-12-20T03:20:00Z", user: "郑主管", remark: "", lines: [{ sku: "CS-18650-3000", recvQty: 2 }] }
    ];
    state.rmaCounts = [
      { id: "RMA-QD-261224-01", rmaId: "RMA-261224-01", countedAt: "2026-12-24T05:00:00Z", user: "张敏", remark: "首批清点", lines: [{ sku: "CS-18650-3000", sealedQty: 2, openedQty: 3, foreignQty: 1, foreignPhotos: [PHOTO], remark: "" }] },
      { id: "RMA-QD-261220-01", rmaId: "RMA-261220-01", countedAt: "2026-12-20T04:00:00Z", user: "郑主管", remark: "", lines: [{ sku: "CS-21700-5000", sealedQty: 1, openedQty: 3, foreignQty: 0, foreignPhotos: [], remark: "" }] },
      { id: "RMA-QD-261220-02", rmaId: "RMA-261220-02", countedAt: "2026-12-20T04:20:00Z", user: "郑主管", remark: "", lines: [{ sku: "CS-18650-3000", sealedQty: 0, openedQty: 2, foreignQty: 0, foreignPhotos: [], remark: "" }] }
    ];
    state.rmaInspects = [
      { id: "RMA-JC-261224-01", rmaId: "RMA-261224-01", countId: "RMA-QD-261224-01", sku: "CS-18650-3000", qty: 0, pendingQty: 3, goodQty: 0, badQty: 0, badReason: "", badAction: "", user: "", inspectedAt: "", status: "待检测" },
      { id: "RMA-JC-261220-01", rmaId: "RMA-261220-01", countId: "RMA-QD-261220-01", sku: "CS-21700-5000", qty: 3, pendingQty: 3, goodQty: 1, badQty: 2, badReason: "电压不足", badAction: "报废", user: "郑主管", inspectedAt: "2026-12-20T06:00:00Z", status: "已完成" },
      { id: "RMA-JC-261220-02", rmaId: "RMA-261220-02", countId: "RMA-QD-261220-02", sku: "CS-18650-3000", qty: 2, pendingQty: 2, goodQty: 0, badQty: 2, badReason: "外观破损", badAction: "报废", user: "郑主管", inspectedAt: "2026-12-20T06:20:00Z", status: "已完成" }
    ];
    state.returns = [
      { id: "RK-261224-01", rmaId: "RMA-261224-01", countId: "RMA-QD-261224-01", inspectId: "", customer: "EU Shop", sku: "CS-18650-3000", qty: 2, dpp: "", reason: "退货 RMA-261224-01", status: "待入库", result: "", wh: "WH049", user: "", time: "" },
      { id: "RK-261220-01", rmaId: "RMA-261220-01", countId: "RMA-QD-261220-01", inspectId: "", customer: "陈先生", sku: "CS-21700-5000", qty: 1, dpp: "", reason: "退货 RMA-261220-01", status: "已完成", result: "良品入库", wh: "WH755", user: "郑主管", time: "2026-12-20T05:00:00Z" },
      { id: "RK-261220-02", rmaId: "RMA-261220-01", countId: "RMA-QD-261220-01", inspectId: "RMA-JC-261220-01", customer: "陈先生", sku: "CS-21700-5000", qty: 1, dpp: "", reason: "退货 RMA-261220-01", status: "待入库", result: "", wh: "WH755", user: "", time: "" }
    ];
    state.scrapBins = [
      { id: "RMA-BX-261220-01", wh: "WH755", status: "暂存中", qty: 4, rmaCount: 2, createdAt: "2026-12-20T06:00:00Z", sealedAt: "", sealedBy: "" }
    ];
    state.rmaScraps = [
      { id: "RMA-BF-261220-01", rmaId: "RMA-261220-01", inspectId: "RMA-JC-261220-01", sku: "CS-21700-5000", qty: 2, reason: "电压不足", wh: "WH755", binId: "RMA-BX-261220-01", createdAt: "2026-12-20T06:00:00Z", status: "已入箱" },
      { id: "RMA-BF-261220-02", rmaId: "RMA-261220-02", inspectId: "RMA-JC-261220-02", sku: "CS-18650-3000", qty: 2, reason: "外观破损", wh: "WH755", binId: "RMA-BX-261220-01", createdAt: "2026-12-20T06:20:00Z", status: "已入箱" }
    ];
    state.scrapClears = [];
    state.scrapSigns = [];
    state.rmaFees = [
      { id: "RMA-FY-261224-01", rmaId: "RMA-261224-01", countId: "RMA-QD-261224-01", customer: "EU Shop", skuOrDesc: "CS-18650-3000", qty: 1, amount: 0, voucher: "", payStatus: "待支付", paidAt: "", disposeType: "", result: "", receivableId: "RMA-YS-261224-01", outboundId: "", status: "待处理", photos: [PHOTO] }
    ];
    state.receivables = [
      { id: "RMA-YS-261224-01", feeId: "RMA-FY-261224-01", rmaId: "RMA-261224-01", customer: "EU Shop", amount: 0, status: "待支付", paidAt: "", payments: [] }
    ];
    state.rmaLogs = [
      { time: "2026-12-23T02:10:00Z", user: "系统", rmaId: "RMA-261223-01", action: "接收 CIM 推单", docType: "RMA 主单", docId: "RMA-261223-01", detail: "CIM-RMA-1001" },
      { time: "2026-12-24T03:00:00Z", user: "系统", rmaId: "RMA-261224-01", action: "接收 CIM 推单", docType: "RMA 主单", docId: "RMA-261224-01", detail: "CIM-RMA-1002" }
    ];
    state.rmaSeq = 20;
    refreshAll(state);
  }

  const prevSeed = window.WMS_SEED;
  window.WMS_SEED = function seed() {
    const state = prevSeed();
    applySeed(state);
    return state;
  };

  window.WMS_RMA = {
    PHOTO, ensure, summary, totals, refresh, refreshAll, pushCim, sign, count, inspect,
    completeInbound, sealBin, clearBin, signRecycle, saveFee, payFee, disposeFee, onDefectHandled, stagingBin
  };
})();
