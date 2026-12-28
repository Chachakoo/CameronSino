(function () {
  const uiState = {
    qSku: "", qLabel: "", qBiz: "", qWh: "", qZone: "", qCell: "", qBatch: "", qCarton: "", qStatus: "", qAlert: "", qPage: 1, qView: "", qDim: "明细", qAssign: null, asCust: "",
    trWh: "", trSku: "", trPage: 1,
    openPanel: false, openText: "", openPreview: null,
    cQ: "", cSku: "", cWh: "", cCell: "", cBatch: "", cPage: 1, cView: "",
    lSku: "", lBatch: "", lWh: "", lDoc: "", lUser: "", lFrom: "", lTo: "", lPage: 1,
    mPage: 1, mView: "", mForm: false,
    fPage: 1, fView: "", fForm: false, fUnfreeze: "",
    nPage: 1, nView: "", nForm: false,
    aPage: 1, aView: "", aForm: false,
    sWh: "", sSku: "", sPage: 1, sForm: false, sBatch: false,
    tCode: "", tType: "", tWh: "", tCell: "", tPage: 1, tView: "", tTab: "stock",
    form: {}, errors: {}, confirm: null, discardOpen: false, formSnap: "", modalScroll: 0, formStash: null
  };
  const PAGE = 8;

  function ui() { return window.WMS_UI; }
  function S() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function kit() { return window.WMS_KIT; }
  function feat(id) { return WMS_FEATURES.find((x) => x.id === id); }
  function head(id, body) { return ui().layout(window.WMS_TITLE ? window.WMS_TITLE(id) : feat(id).name, "", body); }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function whName(code) { const w = S().warehouses.find((x) => x.code === code); return w ? w.name : code; }
  function zoneName(code) { const z = S().zones.find((x) => x.code === code); return z ? z.name : code; }
  function fmt(t) { return t ? String(t).replace("T", " ").slice(0, 19) : "—"; }
  function tag(text, kind) { return `<span class="tag ${kind || ""}">${esc(text)}</span>`; }
  function statusTag(status) {
    const map = { 已完成: "ok", 已生效: "ok", 已解冻: "ok", 在库: "ok", 已冻结: "warn", 部分解冻: "warn", 待确认: "warn", 待盲盘: "warn", 待复盘: "warn", 待审批: "warn", 已生成调整: "info", 已驳回: "bad", 已拆箱: "", 已预留: "info", 正常: "ok", 低于安全库存: "warn", 无库存: "bad" };
    return tag(status, map[status] || "");
  }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(kind, info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-spage="${kind}" data-dir="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-spage="${kind}" data-dir="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function field(id, label, value, req, extra) {
    return kit().field(id, label, value, req, extra);
  }
  function select(id, label, value, options, req) {
    return kit().select(id, label, value, options, req);
  }
  function download(name, rows) {
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    a.click();
  }
  function readFile(input, cb) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsText(file);
  }
  function optsWh(all) {
    return (all ? [{ value: "", label: "全部仓库" }] : []).concat(S().warehouses.map((w) => ({ value: w.code, label: w.name })));
  }
  function optsSku(all) {
    return (all ? [{ value: "", label: "全部 SKU" }] : []).concat(S().products.map((p) => ({ value: p.sku, label: p.sku })));
  }
  function kvItem(label, value) {
    return `<div><span>${esc(label)}</span><b>${value == null || value === "" ? "—" : value}</b></div>`;
  }
  function linkBtn(label, attrs, bad) {
    return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` };
  }
  function rememberScroll() { uiState.modalScroll = window.WMS_UI && WMS_UI.pageScrollY ? WMS_UI.pageScrollY() : (window.scrollY || 0); }
  function restoreScroll() { const y = uiState.modalScroll || 0; if (window.WMS_UI && WMS_UI.pageScrollTo) WMS_UI.pageScrollTo(y); else window.scrollTo(0, y); }
  function pageModals(extra) {
    return `${extra || ""}${uiState.discardOpen ? kit().confirmModal({ title: "放弃未保存内容", message: "当前填写内容尚未保存。关闭后这些修改将丢失，且无法恢复。", okText: "放弃修改", danger: true }) : ""}${uiState.confirm ? kit().confirmModal(uiState.confirm) : ""}`;
  }
  function filteredDetails() {
    return WMS_STOCK.detailRows(S()).filter((r) => {
      if (uiState.qWh && r.wh !== uiState.qWh) return false;
      if (uiState.qSku && !(r.sku || "").toLowerCase().includes(uiState.qSku.toLowerCase())) return false;
      if (uiState.qBiz && r.bizType !== uiState.qBiz) return false;
      if (uiState.qLabel && r.label !== uiState.qLabel) return false;
      if (uiState.qZone && r.zone !== uiState.qZone && zoneName(r.zone) !== uiState.qZone) return false;
      if (uiState.qCell && !r.cell.toLowerCase().includes(uiState.qCell.toLowerCase())) return false;
      if (uiState.qBatch && !r.batch.toLowerCase().includes(uiState.qBatch.toLowerCase())) return false;
      if (uiState.qCarton) {
        const hit = (S().cartons || []).some((c) => c.id.toLowerCase().includes(uiState.qCarton.toLowerCase()) && c.wh === r.wh && c.cell === r.cell && (c.sku === r.sku || (c.lines || []).some((l) => l.sku === r.sku)));
        if (!hit) return false;
      }
      if (uiState.qStatus) {
        const map = { available: r.available, locked: r.locked, frozen: r.frozen, qc_hold: r.qc, pending_putaway: r.pending, defective: r.defective, in_transit: r.transit };
        if (!map[uiState.qStatus]) return false;
      }
      if (uiState.qAlert && WMS_STOCK.alertStatus(S(), r.sku, r.wh) !== uiState.qAlert) return false;
      return true;
    });
  }
  function groupRows(list) {
    if (uiState.qDim === "明细") return list;
    const keyFn = {
      SKU: (r) => r.sku,
      仓库: (r) => r.wh,
      库位: (r) => r.cell,
      批次: (r) => r.batch,
      状态: (r) => r.sku + "|" + r.wh,
      客户标: (r) => r.label
    }[uiState.qDim] || ((r) => r.key);
    const map = {};
    list.forEach((r) => {
      const k = keyFn(r);
      if (!map[k]) map[k] = Object.assign({}, r, { cell: uiState.qDim === "库位" ? r.cell : "多库位", batch: uiState.qDim === "批次" ? r.batch : "多批次", zone: r.zone, onHand: 0, available: 0, locked: 0, frozen: 0, qc: 0, pending: 0, defective: 0, transit: 0 });
      ["onHand", "available", "locked", "frozen", "qc", "pending", "defective", "transit"].forEach((f) => { map[k][f] += r[f]; });
    });
    return Object.keys(map).map((k) => map[k]);
  }

  const Q_HASH = {
    "WMS-2501": { dim: "仓库" },
    "WMS-2502": { dim: "SKU" },
    "WMS-2503": { dim: "批次" },
    "WMS-2509": { dim: "明细", open: true }
  };
  let lastStockHash = "";
  function applyStockHash() {
    const hash = location.hash || "";
    if (hash === lastStockHash) return;
    lastStockHash = hash;
    const id = hash.indexOf("#/f/") === 0 ? hash.slice(4) : "";
    const preset = Q_HASH[id];
    if (!preset) {
      if (id === "WMS-0601") { uiState.qDim = "明细"; uiState.qStatus = ""; }
      return;
    }
    uiState.qDim = preset.dim || "明细";
    uiState.qStatus = preset.status || "";
    uiState.qPage = 1;
    if (preset.open) {
      uiState.openPanel = true;
      uiState.openText = uiState.openText || "仓库,库区,库位,SKU,批次,库存状态,库存数量,箱号,备注,商品类型,客户标\nWH001,WH001-STO,WH001-01-A2,CS-18650-3000,US-OPEN-001,可用,24,,期初补录,标准品,CS";
    }
  }
  function queryPage() {
    applyStockHash();
    if (!window.WMS_STOCK || typeof WMS_STOCK.detailRows !== "function") {
      return head("WMS-0601", `<div class="flash err">库存数据未能加载，请刷新页面后重试。</div>`);
    }
    const s = S();
    const details = filteredDetails();
    const list = groupRows(details);
    const info = pageSlice(list, uiState.qPage);
    uiState.qPage = info.page;
    const labels = [...new Set(WMS_STOCK.detailRows(s).map((r) => r.label))];
    const zones = s.zones.filter((z) => !uiState.qWh || z.wh === uiState.qWh);
    const view = uiState.qView ? details.find((r) => r.key === uiState.qView) || WMS_STOCK.detailRows(s).find((r) => r.key === uiState.qView) : null;
    const tabs = `<div class="list-card wh-switch"><div class="tabs" role="tablist">
      <button type="button" class="tab ${!uiState.qWh ? "active" : ""}" data-qwh="">全部仓库</button>
      ${s.warehouses.map((w) => `<button type="button" class="tab ${uiState.qWh === w.code ? "active" : ""}" data-qwh="${w.code}">${esc(w.name)}</button>`).join("")}
    </div></div>`;
    const rows = info.rows.map((r) => `<tr>
      <td>${esc(r.sku)}</td><td>${esc(r.name)}</td><td>${esc(r.bizType || "标准品")}</td><td>${esc(r.label)}</td><td>${esc(whName(r.wh))}</td><td>${esc(zoneName(r.zone))}</td><td>${esc(r.cell)}</td><td>${esc(r.batch)}</td>
      <td class="num"><button type="button" class="linkish" data-qview="${esc(r.key || "")}" data-qsku="${esc(r.sku)}">${r.onHand}</button></td>
      <td class="num">${r.available}</td><td class="num">${r.locked}</td><td class="num">${r.frozen}</td><td class="num">${r.qc}</td><td class="num">${r.defective}</td><td class="num">${r.transit}</td>
      <td>${esc(fmt(r.updatedAt))}</td>
      <td>${kit().ops([
        linkBtn("详情", `data-qview="${esc(r.key || "")}" data-qsku="${esc(r.sku)}"`),
        linkBtn("流水", `data-qledger="${esc(r.sku)}"`),
        linkBtn("批次", `data-qbatch="${esc(r.batch)}"`),
        linkBtn("安全库存", `data-qsafety="${esc(r.sku)}" data-wh="${esc(r.wh)}"`),
        linkBtn("箱库存", `data-qcarton="${esc(r.sku)}"`)
      ].concat(r.bizType === "OEM" && r.label === "待指定" && r.available > 0 ? [linkBtn("指定客户", `data-qassign="${esc(r.key)}"`)] : []))}</td></tr>`);
    const viewHtml = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "库存详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("SKU", esc(view.sku))}${kvItem("商品名称", esc(view.name))}${kvItem("商品类型", esc(view.bizType || "标准品"))}${kvItem("客户标", esc(view.label))}
        ${kvItem("仓库", esc(whName(view.wh)))}${kvItem("库区", esc(zoneName(view.zone)))}${kvItem("库位", esc(view.cell))}
        ${kvItem("批次", esc(view.batch))}
      </div></div>
      <div class="modal-section"><h3>数量信息</h3><div class="kv-grid">
        ${kvItem("在库", String(view.onHand))}${kvItem("可用", String(view.available))}${kvItem("锁定", String(view.locked))}
        ${kvItem("冻结", String(view.frozen))}${kvItem("待检", String(view.qc))}${kvItem("不良", String(view.defective))}${kvItem("在途", String(view.transit))}
      </div></div>`,
      footer: `<button type="button" class="btn secondary" id="qViewClose">关闭</button>`
    }) : "";
    const safetyForm = uiState.sForm && uiState.form.kind === "qsafety" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "设置安全库存",
      body: `<div class="form-grid">${field("sfSku", "SKU", uiState.form.sku, true, "disabled")}${field("sfWh", "仓库", uiState.form.wh, true, "disabled")}${field("sfMin", "安全库存", uiState.form.min, true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="sfCancel">取消</button><button type="button" class="btn" id="sfSave">保存</button>`
    }) : "";
    const assignRow = uiState.qAssign ? WMS_STOCK.detailRows(s).find((r) => r.key === uiState.qAssign) : null;
    const assignCusts = (s.customers || []).filter((c) => c.status !== "停用");
    const assignCust = uiState.asCust || (assignCusts[0] || {}).code || "";
    const assignMarks = (s.customerMarks || []).filter((m) => m.status !== "停用" && m.customerCode === assignCust);
    const assignHtml = assignRow ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "指定客户",
      body: `<div class="form-grid">${field("asSku", "SKU", assignRow.sku, true, "disabled")}${field("asCell", "库位", assignRow.cell, true, "disabled")}${field("asBatch", "批次", assignRow.batch, true, "disabled")}${field("asQty", "数量", String(assignRow.available), true)}${select("asCust", "客户编号", assignCust, assignCusts.map((c) => ({ value: c.code, label: c.code + " / " + c.name })), true)}${select("asMark", "客户标识", (assignMarks[0] || {}).code || "", [{ value: "", label: "请选择" }].concat(assignMarks.map((m) => ({ value: m.code, label: m.code + " / " + m.name }))), true)}</div><p class="muted">销售订单确认客户后，把待指定 OEM 库存转为对应客户编号。</p>`,
      footer: `<button type="button" class="btn secondary" id="asCancel">取消</button><button type="button" class="btn" id="asSave">确认指定</button>`
    }) : "";
    const openHtml = uiState.openPanel ? kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "期初库存导入",
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">期初库存导入模板，CSV 格式。</p><button type="button" class="btn secondary" id="openTpl">下载模板</button></div>
      <div class="modal-section"><h3>文件上传</h3><input id="openFile" type="file" accept=".csv,text/csv" /><textarea id="openText" class="full" rows="6">${esc(uiState.openText)}</textarea></div>
      <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入前需要先完成数据校验。</li><li>相同仓库、库位、SKU、批次会合并数量。</li><li>校验失败的行不会写入库存。</li></ul></div>
      ${uiState.openPreview ? `<p class="muted">通过 ${uiState.openPreview.ok.length} 行，错误 ${uiState.openPreview.errors.length} 行${uiState.openPreview.ok.some((r) => r.merged) ? "，已合并重复维度" : ""}。</p>
        ${ui().table(["行号", "仓库", "库位", "SKU", "批次", "状态", "数量"], uiState.openPreview.ok.map((r) => `<tr><td>${r.line}</td><td>${esc(r.wh)}</td><td>${esc(r.cell)}</td><td>${esc(r.sku)}</td><td>${esc(r.batch)}</td><td>${esc(WMS.STATUS[r.status])}</td><td class="num">${r.qty}</td></tr>`))}
        ${uiState.openPreview.errors.length ? `<div class="toolbar list-actions block-gap"><button type="button" class="btn secondary" id="openErr">下载错误明细</button></div>${ui().table(["行号", "原因", "原文"], uiState.openPreview.errors.map((e) => `<tr><td>${e.line}</td><td>${esc(e.msg)}</td><td>${esc(e.raw)}</td></tr>`))}` : ""}` : ""}`,
      footer: `<button type="button" class="btn secondary" id="openCancel">取消</button><button type="button" class="btn secondary" id="openCheck">数据校验</button>${uiState.openPreview && !uiState.openPreview.errors.length ? `<button type="button" class="btn" id="openCommit">确认导入</button>` : ""}`
    }) : "";
    return head("WMS-0601", `${tabs}
      <div class="list-card block-gap">
        <div class="filters">
          <input id="qSku" placeholder="SKU" value="${esc(uiState.qSku)}" />
          <select id="qBiz"><option value="">全部商品类型</option>${["标准品", "OEM"].map((x) => `<option ${uiState.qBiz === x ? "selected" : ""}>${x}</option>`).join("")}</select>
          <select id="qLabel"><option value="">全部客户标</option>${labels.map((l) => `<option ${uiState.qLabel === l ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
          <select id="qZone"><option value="">全部库区</option>${zones.map((z) => `<option value="${z.code}" ${uiState.qZone === z.code ? "selected" : ""}>${esc(z.name)}</option>`).join("")}</select>
          <input id="qCell" placeholder="库位" value="${esc(uiState.qCell)}" />
          <input id="qBatch" placeholder="批次号" value="${esc(uiState.qBatch)}" />
          <input id="qCarton" placeholder="箱号" value="${esc(uiState.qCarton)}" />
          <select id="qStatus"><option value="">全部状态</option>${Object.entries(WMS.STATUS).map(([k, v]) => `<option value="${k}" ${uiState.qStatus === k ? "selected" : ""}>${v}</option>`).join("")}</select>
          <select id="qAlert"><option value="">预警状态</option>${["正常", "低于安全库存", "无库存"].map((x) => `<option ${uiState.qAlert === x ? "selected" : ""}>${x}</option>`).join("")}</select>
          <select id="qDim">${["明细", "SKU", "仓库", "库位", "批次", "状态", "客户标"].map((x) => `<option ${uiState.qDim === x ? "selected" : ""}>按${x}查看</option>`).join("")}</select>
          <button type="button" class="btn" id="qSearch">查询</button>
          <button type="button" class="btn secondary" id="qReset">重置</button>
        </div>
        <div class="toolbar list-actions">
          <button type="button" class="btn secondary" id="qExport">导出</button>
          <button type="button" class="btn" id="qOpen">期初导入</button>
        </div>
        <div class="table-wrap"><table><thead><tr>${["SKU", "商品名称", "商品类型", "客户标", "仓库", "库区", "库位", "批次号", "在库数量", "可用数量", "锁定数量", "冻结数量", "待检数量", "不良数量", "在途数量", "更新时间", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.join("") || `<tr><td colspan="17">${ui().emptyHtml("没有库存记录", "调整筛选条件后再查询。")}</td></tr>`}</tbody></table></div>
        ${pager("q", info)}
      </div>${pageModals(viewHtml || safetyForm || openHtml || assignHtml)}`);
  }

  function cartonPage() {
    const s = S();
    const list = (s.cartons || []).filter((c) => {
      if (uiState.cQ && !c.id.toLowerCase().includes(uiState.cQ.toLowerCase())) return false;
      if (uiState.cSku && !(c.sku + (c.lines || []).map((l) => l.sku).join("")).includes(uiState.cSku)) return false;
      if (uiState.cWh && c.wh !== uiState.cWh) return false;
      if (uiState.cCell && !(c.cell || "").includes(uiState.cCell)) return false;
      if (uiState.cBatch && !((c.batch || "") + (c.lines || []).map((l) => l.batch).join("")).includes(uiState.cBatch)) return false;
      return true;
    });
    const info = pageSlice(list, uiState.cPage);
    uiState.cPage = info.page;
    const view = uiState.cView ? s.cartons.find((c) => c.id === uiState.cView) : null;
    const moveForm = uiState.form.kind === "cmove" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "整箱移库",
      body: `<div class="form-grid">
      ${field("cmCarton", "箱号", uiState.form.carton, true, "disabled")}
      ${field("cmFrom", "源库位", uiState.form.from, true, "disabled")}
      ${select("cmTo", "目标库位", uiState.form.to, s.locations.filter((l) => l.wh === uiState.form.wh && l.status !== "停用").map((l) => l.code), true)}
    </div>`,
      footer: `<button type="button" class="btn secondary" id="cmCancel">取消</button><button type="button" class="btn" id="cmSave">提交移库任务</button>`
    }) : "";
    const rows = info.rows.map((c) => {
      const actions = [linkBtn("详情", `data-cview="${esc(c.id)}"`)];
      if (c.status === "在库") {
        actions.push(linkBtn("整箱移库", `data-cmove="${esc(c.id)}"`));
        actions.push(linkBtn("整箱预留", `data-cresv="${esc(c.id)}"`));
        actions.push(linkBtn("拆箱", `data-cunpack="${esc(c.id)}"`, true));
      }
      return `<tr>
      <td>${esc(c.id)}</td><td>${esc(whName(c.wh))}</td><td>${esc(zoneName(c.zone))}</td><td>${esc(c.cell)}</td><td>${esc(c.sku)}</td><td>${esc(c.bizType || "标准品")}</td><td>${esc(c.custCode || "CS")}</td>
      <td class="num">${c.qty}</td><td>${esc(c.batch || "")}</td><td>${esc(c.scheme || "")}</td><td>${esc(c.schemeVer || "")}</td>
      <td class="num">${c.grossG || "—"}</td><td>${esc(c.size || "—")}</td><td>${esc(c.dpp || "—")}</td><td>${esc(fmt(c.packedAt))}</td><td>${statusTag(c.status)}</td>
      <td>${kit().ops(actions)}</td></tr>`;
    });
    const viewHtml = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "箱库存详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("箱号", esc(view.id))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("库位", esc(view.cell))}
        ${kvItem("方案", `${esc(view.scheme)} v${esc(view.schemeVer)}`)}${kvItem("DPP / 序列号", esc(view.dpp))}${kvItem("状态", statusTag(view.status))}
      </div></div>
      <div class="modal-section"><h3>箱内明细</h3>${ui().table(["SKU", "批次", "数量"], (view.lines || [{ sku: view.sku, batch: view.batch, qty: view.qty }]).map((l) => `<tr><td>${esc(l.sku)}</td><td>${esc(l.batch)}</td><td class="num">${l.qty}</td></tr>`))}</div>`,
      footer: `<button type="button" class="btn secondary" id="cViewClose">关闭</button>`
    }) : "";
    return head("WMS-0602", `<div class="list-card">
      <div class="filters">
        <input id="cQ" placeholder="箱号" value="${esc(uiState.cQ)}" />
        <input id="cSku" placeholder="SKU" value="${esc(uiState.cSku)}" />
        <select id="cWh">${optsWh(true).map((o) => `<option value="${o.value}" ${uiState.cWh === o.value ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>
        <input id="cCell" placeholder="库位" value="${esc(uiState.cCell)}" />
        <input id="cBatch" placeholder="批次" value="${esc(uiState.cBatch)}" />
        <button type="button" class="btn" id="cSearch">查询</button>
        <button type="button" class="btn secondary" id="cReset">重置</button>
      </div>
      <div class="toolbar list-actions"><button type="button" class="btn secondary" id="cExport">导出</button></div>
      <div class="table-wrap"><table><thead><tr>${["箱号", "仓库", "库区", "库位", "SKU", "商品类型", "客户标", "箱内数量", "批次号", "包装方案", "版本", "毛重g", "尺寸", "DPP/序列号", "入箱时间", "箱状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="17">${ui().emptyHtml("没有箱库存", "调整筛选条件后再查询。")}</td></tr>`}</tbody></table></div>
      ${pager("c", info)}</div>${pageModals(viewHtml || moveForm)}`);
  }

  function ledgerPage() {
    const s = S();
    const list = (s.ledger || []).filter((r) => {
      if (uiState.lSku && !(r.sku || "").includes(uiState.lSku)) return false;
      if (uiState.lBatch && !(r.batch || "").includes(uiState.lBatch)) return false;
      if (uiState.lWh && r.wh !== uiState.lWh) return false;
      if (uiState.lDoc && !(r.docNo || "").includes(uiState.lDoc)) return false;
      if (uiState.lUser && !(r.user || "").includes(uiState.lUser)) return false;
      const day = (r.time || "").slice(0, 10);
      if (uiState.lFrom && day < uiState.lFrom) return false;
      if (uiState.lTo && day > uiState.lTo) return false;
      return true;
    });
    const info = pageSlice(list, uiState.lPage);
    uiState.lPage = info.page;
    const rows = info.rows.map((r) => `<tr>
      <td>${esc(r.id || "—")}</td><td>${esc(r.docType)}</td><td>${esc(r.docNo)}</td><td>${esc(r.sku)}</td><td>${esc(r.bizType || "标准品")}</td><td>${esc(r.custCode || "CS")}</td><td>${esc(r.batch)}</td>
      <td>${esc(whName(r.wh))}</td><td>${esc(r.cell)}</td><td class="num">${r.before}</td><td class="num">${r.qty}</td><td class="num">${r.after}</td>
      <td>${esc(r.changeType || WMS_STOCK.CHANGE_MAP[r.docType] || r.docType)}</td><td>${esc(r.reason || r.docType)}</td><td>${esc(r.user)}</td><td>${esc(fmt(r.time))}</td></tr>`);
    return head("WMS-0603", `<div class="list-card">
      <div class="filters">
        <input id="lSku" placeholder="SKU" value="${esc(uiState.lSku)}" />
        <input id="lBatch" placeholder="批次" value="${esc(uiState.lBatch)}" />
        <select id="lWh">${optsWh(true).map((o) => `<option value="${o.value}" ${uiState.lWh === o.value ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>
        <input id="lDoc" placeholder="单据编号" value="${esc(uiState.lDoc)}" />
        <input id="lUser" placeholder="操作人" value="${esc(uiState.lUser)}" />
        <input id="lFrom" type="date" value="${esc(uiState.lFrom)}" />
        <input id="lTo" type="date" value="${esc(uiState.lTo)}" />
        <button type="button" class="btn" id="lSearch">查询</button>
        <button type="button" class="btn secondary" id="lReset">重置</button>
      </div>
      <div class="toolbar list-actions"><button type="button" class="btn secondary" id="lExport">导出</button></div>
      <div class="table-wrap"><table><thead><tr>${["流水编号", "单据类型", "单据编号", "SKU", "商品类型", "客户标", "批次号", "仓库", "库位", "变动前", "变动数量", "变动后", "变动类型", "变动原因", "操作人", "操作时间"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="16">${ui().emptyHtml("没有流水", "库存业务操作后会在这里留下记录。")}</td></tr>`}</tbody></table></div>
      ${pager("l", info)}</div>`);
  }

  function movePage() {
    const s = S();
    const info = pageSlice(s.moves || [], uiState.mPage);
    uiState.mPage = info.page;
    const form = uiState.mForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增移库单",
      body: `<div class="form-grid">
      ${select("mvKind", "移库类型", uiState.form.kind || "散件移库", ["散件移库", "整箱移库", "整库位移库"], true)}
      ${select("mvWh", "所属仓库", uiState.form.wh || s.currentWh, s.warehouses.map((w) => ({ value: w.code, label: w.name })), true)}
      ${select("mvFrom", "源库位", uiState.form.from || "", s.locations.filter((l) => l.wh === (uiState.form.wh || s.currentWh)).map((l) => l.code), true)}
      ${select("mvTo", "目标库位", uiState.form.to || "", s.locations.filter((l) => l.wh === (uiState.form.wh || s.currentWh)).map((l) => l.code), true)}
      ${select("mvSku", "SKU", uiState.form.sku || "CS-18650-3000", optsSku(false), false)}
      ${field("mvBatch", "批次", uiState.form.batch || "HL-20261201-001", false)}
      ${select("mvBiz", "商品类型", uiState.form.bizType || "标准品", ["标准品", "OEM"], true)}
      ${field("mvCust", "客户标", uiState.form.custCode || "CS", false)}
      ${field("mvQty", "移库数量", uiState.form.qty || "10", false)}
      ${field("mvCarton", "箱号", uiState.form.carton || "", false)}
      ${field("mvRemark", "备注", uiState.form.remark || "", false)}
    </div>`,
      footer: `<button type="button" class="btn secondary" id="mvCancel">取消</button><button type="button" class="btn" id="mvSave">提交移库任务</button>`
    }) : "";
    const view = uiState.mView ? (s.moves || []).find((m) => m.id === uiState.mView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "移库单详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("移库单号", esc(view.id))}${kvItem("类型", esc(view.kind))}${kvItem("仓库", esc(whName(view.wh)))}
        ${kvItem("源库位", esc(view.from))}${kvItem("目标库位", esc(view.to))}${kvItem("SKU", esc(view.sku))}
        ${kvItem("批次", esc(view.batch))}${kvItem("数量", String(view.qty || "—"))}${kvItem("箱号", esc(view.carton))}
        ${kvItem("制单人", esc(view.maker))}${kvItem("操作人", esc(view.user))}${kvItem("状态", statusTag(view.status))}
        ${kvItem("创建时间", esc(fmt(view.createdAt)))}${kvItem("完成时间", esc(fmt(view.finishedAt)))}${kvItem("备注", esc(view.remark))}
      </div></div>`,
      footer: `<button type="button" class="btn secondary" id="mViewClose">关闭</button>${view.status === "待确认" ? `<button type="button" class="btn" data-mconfirm="${esc(view.id)}">扫描确认</button>` : ""}`
    }) : "";
    const rows = info.rows.map((m) => `<tr>
      <td>${esc(m.id)}</td><td>${esc(m.kind)}</td><td>${esc(whName(m.wh))}</td><td>${esc(m.from)}</td><td>${esc(m.to)}</td>
      <td>${esc(m.sku)}</td><td>${esc(m.bizType || "标准品")}</td><td>${esc(m.custCode || "CS")}</td><td>${esc(m.batch)}</td><td class="num">${m.qty || "—"}</td><td>${esc(m.carton || "—")}</td>
      <td>${esc(m.maker)}</td><td>${esc(m.user || "—")}</td><td>${esc(fmt(m.createdAt))}</td><td>${esc(fmt(m.finishedAt))}</td><td>${statusTag(m.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-mview="${esc(m.id)}"`)].concat(m.status === "待确认" ? [linkBtn("扫描确认", `data-mconfirm="${esc(m.id)}"`)] : []))}</td></tr>`);
    return head("WMS-0604", `<div class="list-card">
      <div class="toolbar list-actions"><button type="button" class="btn" id="mvNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["移库单号", "类型", "仓库", "源库位", "目标库位", "SKU", "商品类型", "客户标", "批次", "数量", "箱号", "制单人", "操作人", "创建时间", "完成时间", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="17">${ui().emptyHtml("还没有移库单", "点击新增创建库内移库任务。")}</td></tr>`}</tbody></table></div>
      ${pager("m", info)}</div>${pageModals(form || detail)}`);
  }

  function freezePage() {
    const s = S();
    const info = pageSlice(s.freezes || [], uiState.fPage);
    uiState.fPage = info.page;
    const form = uiState.fForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增冻结单",
      body: `<div class="form-grid">
      ${select("fzSku", "SKU", "CS-21700-5000", optsSku(false), true)}
      ${field("fzBatch", "批次", "DF-20261118-004", true)}
      ${select("fzBiz", "商品类型", "标准品", ["标准品", "OEM"], true)}
      ${field("fzCust", "客户标", "CS", true)}
      ${select("fzWh", "仓库", "WH755", s.warehouses.map((w) => ({ value: w.code, label: w.name })), true)}
      ${field("fzCell", "库位", "WH755-160-F2", true)}
      ${field("fzCarton", "箱号", "", false)}
      ${field("fzQty", "冻结数量", "8", true)}
      ${select("fzReason", "冻结原因", "质量异常", ["质量异常", "DPP信息异常", "客户投诉", "批次召回", "库存盘点异常", "其他原因"], true)}
    </div>`,
      footer: `<button type="button" class="btn secondary" id="fzCancel">取消</button><button type="button" class="btn" id="fzSave">确认冻结</button>`
    }) : "";
    const un = uiState.fUnfreeze ? (s.freezes || []).find((f) => f.id === uiState.fUnfreeze) : null;
    const unForm = un ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "解冻库存",
      body: `<div class="form-grid">${field("ufQty", "解冻数量", String(un.remain), true)}${field("ufReason", "解冻原因", "异常已关闭", true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="ufCancel">取消</button><button type="button" class="btn" id="ufSave">确认解冻</button>`
    }) : "";
    const view = uiState.fView ? (s.freezes || []).find((f) => f.id === uiState.fView) : null;
    const rows = info.rows.map((f) => `<tr>
      <td>${esc(f.id)}</td><td>${esc(f.kind)}</td><td>${esc(f.sku)}</td><td>${esc(f.bizType || "标准品")}</td><td>${esc(f.custCode || "CS")}</td><td>${esc(f.batch)}</td><td>${esc(whName(f.wh))}</td><td>${esc(f.cell)}</td>
      <td>${esc(f.carton || "—")}</td><td class="num">${f.qty}</td><td class="num">${f.remain}</td><td>${esc(f.reason)}</td>
      <td>${esc(f.applicant)}</td><td>${esc(fmt(f.frozenAt))}</td><td>${esc(f.unfreezer || "—")}</td><td>${esc(fmt(f.unfrozenAt))}</td><td>${statusTag(f.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-fview="${esc(f.id)}"`)].concat(f.remain > 0 ? [linkBtn("解冻", `data-funfreeze="${esc(f.id)}"`)] : []))}</td></tr>`);
    const viewHtml = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "冻结详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("冻结单号", esc(view.id))}${kvItem("SKU", esc(view.sku))}${kvItem("批次", esc(view.batch))}
        ${kvItem("仓库", esc(whName(view.wh)))}${kvItem("库位", esc(view.cell))}${kvItem("状态", statusTag(view.status))}
        ${kvItem("冻结数量", String(view.qty))}${kvItem("剩余冻结", String(view.remain))}${kvItem("原因", esc(view.reason))}
      </div></div>
      <div class="modal-section"><h3>操作记录</h3>${ui().table(["时间", "操作人", "动作", "数量", "原因"], (view.logs || []).map((l) => `<tr><td>${esc(fmt(l.time))}</td><td>${esc(l.user)}</td><td>${esc(l.action)}</td><td class="num">${l.qty}</td><td>${esc(l.reason)}</td></tr>`))}</div>`,
      footer: `<button type="button" class="btn secondary" id="fViewClose">关闭</button>`
    }) : "";
    return head("WMS-0605", `<div class="list-card">
      <div class="toolbar list-actions"><button type="button" class="btn" id="fzNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["冻结单号", "类型", "SKU", "商品类型", "客户标", "批次", "仓库", "库位", "箱号", "冻结数量", "剩余冻结", "原因", "申请人", "冻结时间", "解冻人", "解冻时间", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="18">${ui().emptyHtml("还没有冻结单", "选择库存后创建冻结单。")}</td></tr>`}</tbody></table></div>
      ${pager("f", info)}</div>${pageModals(form || unForm || viewHtml)}`);
  }

  function countPage() {
    const s = S();
    const info = pageSlice(s.counts || [], uiState.nPage);
    uiState.nPage = info.page;
    const form = uiState.nForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增盘点计划",
      body: `<div class="form-grid">
      ${select("cnKind", "盘点类型", "按SKU盘点", ["全仓盘点", "按库区盘点", "按SKU盘点", "动碰盘点", "循环盘点"], true)}
      ${select("cnWh", "仓库", s.currentWh, s.warehouses.map((w) => ({ value: w.code, label: w.name })), true)}
      ${select("cnZone", "库区", "", [{ value: "", label: "全部" }].concat(s.zones.filter((z) => z.wh === s.currentWh).map((z) => ({ value: z.code, label: z.name }))), false)}
      ${select("cnSku", "SKU", "CS-18650-3000", optsSku(true), false)}
      ${field("cnUser", "盘点人员", WMS.user(s).name, true)}
    </div>`,
      footer: `<button type="button" class="btn secondary" id="cnCancel">取消</button><button type="button" class="btn" id="cnSave">生成盘点任务</button>`
    }) : "";
    const view = uiState.nView ? (s.counts || []).find((c) => c.id === uiState.nView) : null;
    const rows = info.rows.map((c) => `<tr>
      <td>${esc(c.id)}</td><td>${esc(c.kind)}</td><td>${esc(whName(c.wh))}</td><td>${esc(c.scope)}</td>
      <td>${esc(fmt(c.startAt))}</td><td>${esc(fmt(c.endAt))}</td><td>${esc(c.counter)}</td><td>${esc(c.recountUser || "—")}</td>
      <td>${statusTag(c.status)}</td><td>${esc(c.result || "—")}</td>
      <td>${kit().ops([linkBtn("详情", `data-nview="${esc(c.id)}"`)])}</td></tr>`);
    let viewHtml = "";
    if (view) {
      const blind = view.status === "待盲盘";
      const recount = view.status === "待复盘";
      const lineRows = view.lines.map((l, idx) => `<tr>
        <td>${esc(l.sku)}</td><td>${esc(l.bizType || "标准品")}</td><td>${esc(l.custCode || "CS")}</td><td>${esc(l.batch)}</td><td>${esc(l.zone)}</td><td>${esc(l.cell)}</td>
        <td class="num">${blind ? "—" : l.system}</td>
        <td>${blind || recount ? `<input data-cnt="${idx}" value="${recount ? (l.recount ?? l.counted ?? "") : (l.counted ?? "")}" />` : `<span class="num">${l.recount ?? l.counted ?? "—"}</span>`}</td>
        <td class="num">${blind ? "—" : (l.diff ?? "—")}</td><td>${esc(l.reason || "—")}</td><td>${esc(l.result || "—")}</td></tr>`);
      viewHtml = kit().modal({
        maskId: "appModalMask", size: "wide", kind: blind || recount || view.status === "待审批" ? "form" : "detail", title: "盘点详情",
        body: `${blind ? `<p class="muted">盲盘不显示系统库存。请按库位、SKU 录入实际数量。</p>` : ""}
        <div class="table-wrap"><table><thead><tr>${["SKU", "商品类型", "客户标", "批次", "库区", "库位", "系统库存", "实际盘点数量", "盘点差异", "差异原因", "盘点结果"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${lineRows.join("")}</tbody></table></div>`,
        footer: `<button type="button" class="btn secondary" id="nViewClose">关闭</button>${blind || recount ? `<button type="button" class="btn" id="nSubmit" data-id="${esc(view.id)}">${recount ? "提交复盘结果" : "提交盘点结果"}</button>` : ""}${view.status === "待审批" ? `<button type="button" class="btn" id="nApprove" data-id="${esc(view.id)}">差异审批</button>` : ""}`
      });
    }
    return head("WMS-0606", `<div class="list-card">
      <div class="toolbar list-actions"><button type="button" class="btn" id="cnNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["盘点单号", "类型", "仓库", "范围", "开始时间", "截止时间", "盘点人员", "复盘人员", "状态", "结果", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("还没有盘点单", "创建盘点计划后开始盲盘。")}</td></tr>`}</tbody></table></div>
      ${pager("n", info)}</div>${pageModals(form || viewHtml)}`);
  }

  function alertPage() {
    const s = S();
    const list = (s.safety || []).filter((r) => (!uiState.sWh || r.wh === uiState.sWh) && (!uiState.sSku || r.sku.includes(uiState.sSku))).map((r) => {
      const current = WMS_STOCK.currentQty(s, r.sku, r.wh);
      const avail = WMS_STOCK.availableQty(s, r.sku, r.wh);
      const status = WMS_STOCK.alertStatus(s, r.sku, r.wh);
      return { ...r, current, avail, warn: Math.max(0, r.min - avail), status };
    });
    const info = pageSlice(list, uiState.sPage);
    uiState.sPage = info.page;
    const form = uiState.sForm && uiState.form.kind !== "qsafety" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: uiState.sBatch ? "批量设置安全库存" : "设置安全库存",
      body: `<div class="form-grid">
      ${uiState.sBatch ? `<label><span class="lbl">SKU 列表，每行一个<span class="req">*</span></span><textarea id="sfBatchSku">CS-18650-3000\nCS-21700-5000</textarea></label>` : select("sfSku2", "SKU", uiState.form.sku || "CS-18650-3000", optsSku(false), true)}
      ${select("sfWh2", "仓库", uiState.form.wh || s.currentWh, s.warehouses.map((w) => ({ value: w.code, label: w.name })), true)}
      ${field("sfMin2", "安全库存", uiState.form.min || "50", true)}
    </div>`,
      footer: `<button type="button" class="btn secondary" id="sfCancel2">取消</button><button type="button" class="btn" id="sfSave2">保存</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td>${esc(r.sku)}</td><td>${esc(whName(r.wh))}</td><td class="num">${r.min}</td><td class="num">${r.current}</td><td class="num">${r.avail}</td>
      <td class="num">${r.warn}</td><td>${statusTag(r.status)}</td><td>${esc(fmt(r.updatedAt))}</td>
      <td>${kit().ops([linkBtn("设置", `data-ssafe="${esc(r.sku)}" data-wh="${esc(r.wh)}" data-min="${r.min}"`)])}</td></tr>`);
    return head("WMS-0607", `<div class="list-card">
      <div class="filters">
        <select id="sWh">${optsWh(true).map((o) => `<option value="${o.value}" ${uiState.sWh === o.value ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>
        <input id="sSku" placeholder="SKU" value="${esc(uiState.sSku)}" />
        <button type="button" class="btn" id="sSearch">查询</button>
        <button type="button" class="btn secondary" id="sReset">重置</button>
      </div>
      <div class="toolbar list-actions">
        <button type="button" class="btn secondary" id="sExport">导出</button>
        <button type="button" class="btn secondary" id="sBatch">批量设置</button>
        <button type="button" class="btn" id="sNew">设置安全库存</button>
      </div>
      <div class="table-wrap"><table><thead><tr>${["SKU", "仓库", "安全库存", "当前库存", "可用库存", "预警数量", "预警状态", "最近更新时间", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="9">${ui().emptyHtml("还没有安全库存", "先设置 SKU 的安全库存。")}</td></tr>`}</tbody></table></div>
      ${pager("s", info)}</div>${pageModals(form)}`);
  }

  function adjustPage() {
    const s = S();
    const info = pageSlice(s.adjustments || [], uiState.aPage);
    uiState.aPage = info.page;
    const form = uiState.aForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增调整单",
      body: `<div class="form-grid">
      ${select("ajKind", "调整类型", "错录修正", ["盘盈", "盘亏", "错录修正", "报废", "其他调整"], true)}
      ${select("ajWh", "仓库", "WH755", s.warehouses.map((w) => ({ value: w.code, label: w.name })), true)}
      ${field("ajCell", "库位", "WH755-01-A1", true)}
      ${select("ajSku", "SKU", "CS-18650-3000", optsSku(false), true)}
      ${field("ajBatch", "批次", "HL-20261201-001", true)}
      ${select("ajBiz", "商品类型", "标准品", ["标准品", "OEM"], true)}
      ${field("ajCust", "客户标", "CS", true)}
      ${field("ajQty", "调整数量，负数为减少", "-2", true)}
      ${field("ajReason", "调整原因", "错录修正", true)}
    </div>`,
      footer: `<button type="button" class="btn secondary" id="ajCancel">取消</button><button type="button" class="btn" id="ajSave">提交审核</button>`
    }) : "";
    const view = uiState.aView ? (s.adjustments || []).find((a) => a.id === uiState.aView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "调整单详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("调整单号", esc(view.id))}${kvItem("类型", esc(view.kind || "库存调整"))}${kvItem("仓库", esc(whName(view.wh)))}
        ${kvItem("库位", esc(view.cell))}${kvItem("SKU", esc(view.sku))}${kvItem("批次", esc(view.batch))}
        ${kvItem("调整前", String(view.before ?? "—"))}${kvItem("调整数量", String(view.qty))}${kvItem("调整后", String(view.after ?? "—"))}
        ${kvItem("原因", esc(view.reason))}${kvItem("申请人", esc(view.applicant || view.user))}${kvItem("状态", statusTag(view.status))}
        ${kvItem("审核人", esc(view.reviewer))}${kvItem("审核时间", esc(fmt(view.reviewedAt)))}
      </div></div>`,
      footer: `<button type="button" class="btn secondary" id="aViewClose">关闭</button>${view.status === "待审批" ? `<button type="button" class="btn secondary" data-ano="${esc(view.id)}">驳回</button><button type="button" class="btn" data-aok="${esc(view.id)}">通过</button>` : ""}`
    }) : "";
    const rows = info.rows.map((a) => `<tr>
      <td>${esc(a.id)}</td><td>${esc(a.kind || "库存调整")}</td><td>${esc(whName(a.wh))}</td><td>${esc(a.cell)}</td><td>${esc(a.sku)}</td><td>${esc(a.bizType || "标准品")}</td><td>${esc(a.custCode || "CS")}</td><td>${esc(a.batch)}</td>
      <td class="num">${a.before ?? "—"}</td><td class="num">${a.qty}</td><td class="num">${a.after ?? "—"}</td><td>${esc(a.reason)}</td>
      <td>${esc(a.applicant || a.user || "—")}</td><td>${esc(a.reviewer || "—")}</td><td>${esc(fmt(a.reviewedAt))}</td><td>${statusTag(a.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-aview="${esc(a.id)}"`)].concat(a.status === "待审批" ? [linkBtn("通过", `data-aok="${esc(a.id)}"`), linkBtn("驳回", `data-ano="${esc(a.id)}"`, true)] : []))}</td></tr>`);
    return head("WMS-0608", `<div class="list-card">
      <div class="toolbar list-actions"><button type="button" class="btn" id="ajNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["调整单号", "类型", "仓库", "库位", "SKU", "商品类型", "客户标", "批次", "调整前", "调整数量", "调整后", "原因", "申请人", "审核人", "审核时间", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="17">${ui().emptyHtml("还没有调整单", "库存修正必须通过调整单。")}</td></tr>`}</tbody></table></div>
      ${pager("a", info)}</div>${pageModals(form || detail)}`);
  }

  function materialInner() {
    const s = S();
    if (!window.WMS_STOCK || typeof WMS_STOCK.materialRows !== "function") {
      return `<div class="flash err">包材库存未能加载，请刷新页面后重试。</div>`;
    }
    const list = WMS_STOCK.materialRows(s).filter((r) => {
      if (uiState.tCode && !((r.code || "") + (r.name || "")).toLowerCase().includes(uiState.tCode.toLowerCase())) return false;
      if (uiState.tType && r.type !== uiState.tType) return false;
      if (uiState.tWh && r.wh !== uiState.tWh) return false;
      if (uiState.tCell && !(r.cell || "").includes(uiState.tCell)) return false;
      return true;
    });
    const info = pageSlice(list, uiState.tPage);
    uiState.tPage = info.page;
    const types = [...new Set(WMS_STOCK.materialRows(s).map((r) => r.type).filter(Boolean))];
    const rows = info.rows.map((r) => `<tr>
        <td>${esc(r.code)}</td><td>${esc(r.name)}</td><td>${esc(r.type)}</td><td>${esc(whName(r.wh))}</td><td>${esc(zoneName(r.zone))}</td><td>${esc(r.cell)}</td>
        <td>${esc(r.batch)}</td><td class="num">${r.qty}</td><td class="num">${r.available}</td><td class="num">${r.locked}</td><td class="num">${r.safety}</td>
        <td>${esc(WMS.STATUS[r.status] || r.status)}</td>
        <td>${kit().ops([
          linkBtn("详情", `data-tview="${esc(r.code)}" data-wh="${esc(r.wh)}" data-cell="${esc(r.cell)}"`),
          linkBtn("安全库存", `data-tsafe="${esc(r.code)}" data-wh="${esc(r.wh)}" data-cell="${esc(r.cell)}" data-min="${r.safety}"`),
          linkBtn("流水", `data-tledger="${esc(r.code)}"`)
        ])}</td></tr>`);
    const body = `<div class="filters">
        <input id="tCode" placeholder="物料编码 / 名称" value="${esc(uiState.tCode)}" />
        <select id="tType"><option value="">全部类型</option>${types.map((t) => `<option ${uiState.tType === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select>
        <select id="tWh">${optsWh(true).map((o) => `<option value="${o.value}" ${uiState.tWh === o.value ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>
        <input id="tCell" placeholder="库位" value="${esc(uiState.tCell)}" />
        <button type="button" class="btn" id="tSearch">查询</button>
        <button type="button" class="btn secondary" id="tReset">重置</button>
      </div>
      <div class="table-wrap"><table><thead><tr>${["物料编码", "物料名称", "物料类型", "仓库", "库区", "库位", "批次", "在库数量", "可用数量", "锁定数量", "安全库存", "库存状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="13">${ui().emptyHtml("没有物料库存", "物料库存来自包材档案关联的实际存量。")}</td></tr>`}</tbody></table></div>${pager("t", info)}`;
    const view = uiState.tView ? WMS_STOCK.materialRows(s).find((r) => r.code === uiState.tView.code && r.wh === uiState.tView.wh && r.cell === uiState.tView.cell) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "物料库存详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("物料编码", esc(view.code))}${kvItem("物料名称", esc(view.name))}${kvItem("类型", esc(view.type))}
        ${kvItem("仓库", esc(whName(view.wh)))}${kvItem("库区", esc(zoneName(view.zone)))}${kvItem("库位", esc(view.cell))}
        ${kvItem("批次", esc(view.batch))}${kvItem("在库", String(view.qty))}${kvItem("可用", String(view.available))}
        ${kvItem("锁定", String(view.locked))}${kvItem("安全库存", String(view.safety))}${kvItem("状态", esc(WMS.STATUS[view.status] || view.status))}
      </div></div>`,
      footer: `<button type="button" class="btn secondary" id="tViewClose">关闭</button><button type="button" class="btn" data-tsafe="${esc(view.code)}" data-wh="${esc(view.wh)}" data-cell="${esc(view.cell)}" data-min="${view.safety}">设置安全库存</button>`
    }) : "";
    const form = uiState.form.kind === "tsafe" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "设置物料安全库存",
      body: `<div class="form-grid">${field("tsCode", "物料编码", uiState.form.code, true, "disabled")}${field("tsMin", "安全库存", uiState.form.min, true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="tsCancel">取消</button><button type="button" class="btn" id="tsSave">保存</button>`
    }) : "";
    return `<div class="list-card">${body}</div>${pageModals(detail || form)}`;
  }
  function materialPage() { return head("WMS-0609", materialInner()); }

  function transitPage() {
    const s = S();
    const list = (s.inventory || []).filter((r) => r.status === "in_transit").filter((r) => {
      if (uiState.trWh && r.wh !== uiState.trWh) return false;
      if (uiState.trSku && !(r.sku || "").includes(uiState.trSku)) return false;
      return true;
    });
    const info = pageSlice(list, uiState.trPage);
    uiState.trPage = info.page;
    const rows = info.rows.map((r) => {
      const doc = (s.transfers || []).find((t) => r.batch === "TR-" + t.id || (r.batch || "").indexOf(t.id) >= 0);
      return `<tr><td>${esc(whName(r.wh))}</td><td>${esc(r.sku)}</td><td>${esc(r.bizType || "标准品")}</td><td>${esc(r.custCode || "CS")}</td><td>${esc(r.batch)}</td><td class="num">${r.qty}</td><td>${esc(r.cell)}</td><td>${esc(doc ? doc.id : "—")}</td><td>${esc(doc ? doc.node : "—")}</td><td>${esc(doc ? doc.from + " → " + doc.to : "—")}</td></tr>`;
    });
    return head("WMS-0610", `<div class="list-card">
      <div class="filters">
        <select id="trWhQ">${optsWh(true).map((o) => `<option value="${o.value}" ${uiState.trWh === o.value ? "selected" : ""}>${esc(o.label)}</option>`).join("")}</select>
        <input id="trSkuQ" placeholder="SKU" value="${esc(uiState.trSku)}" />
        <button type="button" class="btn" id="trSearch">查询</button>
        <button type="button" class="btn secondary" id="trReset">重置</button>
      </div>
      <div class="table-wrap"><table><thead><tr>${["仓库", "SKU", "商品类型", "客户标", "批次", "在途数量", "库位", "调拨单", "节点", "路线"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有在途库存", "调拨出库后会在目的仓记入在途。")}</td></tr>`}</tbody></table></div>
      ${pager("tr", info)}</div>`);
  }

  function closeForms() {
    lastStockHash = "";
    uiState.openPanel = false; uiState.openPreview = null; uiState.qView = ""; uiState.qAssign = null; uiState.asCust = ""; uiState.cView = "";
    uiState.mForm = false; uiState.mView = ""; uiState.fForm = false; uiState.fUnfreeze = ""; uiState.fView = "";
    uiState.nForm = false; uiState.nView = ""; uiState.aForm = false; uiState.aView = ""; uiState.sForm = false; uiState.sBatch = false;
    uiState.tView = ""; uiState.form = {}; uiState.confirm = null; uiState.discardOpen = false; uiState.formSnap = ""; uiState.formStash = null;
    document.body.classList.remove("modal-open");
  }
  function editableOpen() {
    return !!(uiState.openPanel || uiState.qAssign || uiState.mForm || uiState.fForm || uiState.fUnfreeze || uiState.nForm || uiState.aForm || uiState.sForm || (uiState.form && uiState.form.kind) || (uiState.nView && (() => { const d = (S().counts || []).find((c) => c.id === uiState.nView); return d && (d.status === "待盲盘" || d.status === "待复盘" || d.status === "待审批"); })()));
  }
  function detailOpen() {
    return !!(uiState.qView || uiState.cView || uiState.mView || uiState.fView || uiState.aView || uiState.tView || (uiState.nView && !editableOpen()));
  }
  function formDirty() {
    if (!uiState.formSnap || !editableOpen()) return false;
    return kit().snapshot() !== uiState.formSnap;
  }
  function requestClose(rerender) {
    if (uiState.discardOpen) { uiState.discardOpen = false; rerender(); return; }
    if (uiState.confirm) { uiState.confirm = null; rerender(); return; }
    if (formDirty()) { uiState.formStash = kit().stashModal(); uiState.discardOpen = true; rerender(); return; }
    closeForms();
    rerender();
    restoreScroll();
  }

  function bind(ctx) {
    if (!/^#\/f\/WMS-06|^#\/f\/WMS-25/.test(location.hash || "")) return;
    const rerender = () => ctx.render();
    const click = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    document.querySelectorAll("[data-spage]").forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.spage;
        const key = { q: "qPage", c: "cPage", l: "lPage", m: "mPage", f: "fPage", n: "nPage", a: "aPage", s: "sPage", t: "tPage", tr: "trPage" }[k];
        uiState[key] += Number(btn.dataset.dir);
        rerender();
      };
    });
    document.querySelectorAll("[data-qwh]").forEach((btn) => { btn.onclick = () => { uiState.qWh = btn.dataset.qwh; uiState.qPage = 1; rerender(); }; });
    click("qSearch", () => {
      uiState.qSku = val("qSku"); uiState.qBiz = val("qBiz"); uiState.qLabel = val("qLabel"); uiState.qZone = val("qZone"); uiState.qCell = val("qCell");
      uiState.qBatch = val("qBatch"); uiState.qCarton = val("qCarton"); uiState.qStatus = val("qStatus"); uiState.qAlert = val("qAlert");
      uiState.qDim = val("qDim").replace("按", "").replace("查看", ""); uiState.qPage = 1; rerender();
    });
    click("qReset", () => { uiState.qSku = uiState.qBiz = uiState.qLabel = uiState.qZone = uiState.qCell = uiState.qBatch = uiState.qCarton = uiState.qStatus = uiState.qAlert = ""; uiState.qDim = "明细"; uiState.qPage = 1; rerender(); });
    click("trSearch", () => { uiState.trWh = val("trWhQ"); uiState.trSku = val("trSkuQ"); uiState.trPage = 1; rerender(); });
    click("trReset", () => { uiState.trWh = uiState.trSku = ""; uiState.trPage = 1; rerender(); });
    click("qExport", () => download("库存查询.csv", [["SKU", "商品名称", "商品类型", "客户标", "仓库", "库区", "库位", "批次", "在库", "可用", "锁定", "冻结", "待检", "不良", "在途"]].concat(filteredDetails().map((r) => [r.sku, r.name, r.bizType, r.label, r.wh, r.zone, r.cell, r.batch, r.onHand, r.available, r.locked, r.frozen, r.qc, r.defective, r.transit]))));
    click("qOpen", () => { rememberScroll(); closeForms(); uiState.openPanel = true; uiState.openText = "仓库,库区,库位,SKU,批次,库存状态,库存数量,箱号,备注,商品类型,客户标\nWH001,WH001-STO,WH001-01-A2,CS-18650-3000,US-OPEN-001,可用,24,,期初补录,标准品,CS"; rerender(); });
    click("openCancel", () => requestClose(rerender));
    click("openTpl", () => download("期初库存导入模板.csv", [["仓库", "库区", "库位", "SKU", "批次", "库存状态", "库存数量", "箱号", "备注", "商品类型", "客户标"], ["WH001", "WH001-STO", "WH001-01-A2", "CS-18650-3000", "US-OPEN-001", "可用", "24", "", "", "标准品", "CS"]]));
    const openFile = document.getElementById("openFile");
    if (openFile) openFile.onchange = () => readFile(openFile, (text) => { uiState.openText = text; rerender(); });
    click("openCheck", () => { try { uiState.openText = val("openText"); uiState.openPreview = WMS_STOCK.previewOpening(S(), uiState.openText); rerender(); } catch (err) { ctx.fail(err.message); } });
    click("openErr", () => download("期初导入错误明细.csv", [["行号", "原因", "原文"]].concat((uiState.openPreview.errors || []).map((e) => [e.line, e.msg, e.raw]))));
    click("openCommit", () => ctx.run(() => { const r = WMS_STOCK.commitOpening(S(), uiState.openPreview); closeForms(); return r; }, "期初库存已导入并生成流水"));
    document.querySelectorAll("[data-qview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.qView = btn.dataset.qview || WMS_STOCK.detailRows(S()).find((r) => r.sku === btn.dataset.qsku).key; rerender(); }; });
    click("qViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-qledger]").forEach((btn) => { btn.onclick = () => { uiState.lSku = btn.dataset.qledger; location.hash = "#/f/WMS-0603"; }; });
    document.querySelectorAll("[data-qbatch]").forEach((btn) => { btn.onclick = () => { uiState.qBatch = btn.dataset.qbatch; uiState.qDim = "明细"; rerender(); }; });
    document.querySelectorAll("[data-qcarton]").forEach((btn) => { btn.onclick = () => { uiState.cSku = btn.dataset.qcarton; location.hash = "#/f/WMS-0602"; }; });
    document.querySelectorAll("[data-qsafety]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); const rule = WMS_STOCK.safetyOf(S(), btn.dataset.qsafety, btn.dataset.wh); uiState.sForm = true; uiState.form = { kind: "qsafety", sku: btn.dataset.qsafety, wh: btn.dataset.wh, min: rule ? rule.min : 0 }; rerender(); }; });
    document.querySelectorAll("[data-qassign]").forEach((btn) => { btn.onclick = () => {
      rememberScroll(); closeForms(); uiState.qAssign = btn.dataset.qassign;
      const marked = (S().customers || []).find((c) => c.status !== "停用" && (S().customerMarks || []).some((m) => m.customerCode === c.code && m.status !== "停用"));
      uiState.asCust = (marked || (S().customers || [])[0] || {}).code || "";
      rerender();
    }; });
    const asCustEl = document.getElementById("asCust");
    if (asCustEl) asCustEl.onchange = () => { uiState.asCust = asCustEl.value; rerender(); };
    click("asCancel", () => requestClose(rerender));
    click("asSave", () => ctx.run(() => {
      const row = WMS_STOCK.detailRows(S()).find((r) => r.key === uiState.qAssign);
      if (!row) throw new Error("库存行不存在");
      WMS_BIZ.assignCustomer(S(), { wh: row.wh, cell: row.cell, sku: row.sku, batch: row.batch, qty: val("asQty"), custCode: val("asCust"), custMark: val("asMark") });
      closeForms();
    }, "已指定客户"));
    click("sfCancel", () => requestClose(rerender));
    click("sfSave", () => ctx.run(() => { WMS_STOCK.setSafety(S(), val("sfSku"), val("sfWh"), val("sfMin")); closeForms(); }, "安全库存已保存"));

    click("cSearch", () => { uiState.cQ = val("cQ"); uiState.cSku = val("cSku"); uiState.cWh = val("cWh"); uiState.cCell = val("cCell"); uiState.cBatch = val("cBatch"); uiState.cPage = 1; rerender(); });
    click("cReset", () => { uiState.cQ = uiState.cSku = uiState.cWh = uiState.cCell = uiState.cBatch = ""; uiState.cPage = 1; rerender(); });
    click("cExport", () => download("箱库存.csv", [["箱号", "仓库", "库位", "SKU", "数量", "批次", "方案", "状态"]].concat((S().cartons || []).map((c) => [c.id, c.wh, c.cell, c.sku, c.qty, c.batch, c.scheme, c.status]))));
    document.querySelectorAll("[data-cview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.cView = btn.dataset.cview; rerender(); }; });
    click("cViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-cmove]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); const c = S().cartons.find((x) => x.id === btn.dataset.cmove); uiState.form = { kind: "cmove", carton: c.id, from: c.cell, wh: c.wh, to: "" }; rerender(); }; });
    click("cmCancel", () => requestClose(rerender));
    click("cmSave", () => ctx.run(() => { WMS_STOCK.createMove(S(), { kind: "整箱移库", from: val("cmFrom"), to: val("cmTo"), carton: val("cmCarton") }); closeForms(); }, "整箱移库任务已提交"));
    document.querySelectorAll("[data-cunpack]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认拆箱", message: "拆箱后该箱会变为已拆箱，散件库存数量保持一致，且不可撤销。确认拆箱吗？", okText: "拆箱", danger: true, action: "unpack", id: btn.dataset.cunpack }; rerender(); }; });
    document.querySelectorAll("[data-cresv]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认预留", message: "整箱预留后该箱状态会变为已预留。确认预留吗？", okText: "预留", action: "reserve", id: btn.dataset.cresv }; rerender(); }; });

    click("lSearch", () => { uiState.lSku = val("lSku"); uiState.lBatch = val("lBatch"); uiState.lWh = val("lWh"); uiState.lDoc = val("lDoc"); uiState.lUser = val("lUser"); uiState.lFrom = val("lFrom"); uiState.lTo = val("lTo"); uiState.lPage = 1; rerender(); });
    click("lReset", () => { uiState.lSku = uiState.lBatch = uiState.lWh = uiState.lDoc = uiState.lUser = uiState.lFrom = uiState.lTo = ""; uiState.lPage = 1; rerender(); });
    click("lExport", () => download("库存流水.csv", [["流水编号", "单据类型", "单号", "SKU", "批次", "仓库", "库位", "变动前", "变动", "变动后", "类型", "原因", "操作人", "时间"]].concat((S().ledger || []).map((r) => [r.id, r.docType, r.docNo, r.sku, r.batch, r.wh, r.cell, r.before, r.qty, r.after, r.changeType, r.reason, r.user, r.time]))));

    click("mvNew", () => { rememberScroll(); closeForms(); uiState.mForm = true; uiState.form = { wh: S().currentWh, kind: "散件移库" }; rerender(); });
    click("mvCancel", () => requestClose(rerender));
    click("mvSave", () => ctx.run(() => {
      WMS_STOCK.createMove(S(), { kind: val("mvKind"), from: val("mvFrom"), to: val("mvTo"), sku: val("mvSku"), batch: val("mvBatch"), qty: val("mvQty"), carton: val("mvCarton"), remark: val("mvRemark"), bizType: val("mvBiz"), custCode: val("mvCust") });
      closeForms();
    }, "移库任务已提交，等待扫描确认"));
    document.querySelectorAll("[data-mview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.mView = btn.dataset.mview; rerender(); }; });
    click("mViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-mconfirm]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认移库", message: "扫描确认后会更新库存和流水，且不可撤销。确认完成该移库任务吗？", okText: "确认", action: "move", id: btn.dataset.mconfirm }; rerender(); }; });

    click("fzNew", () => { rememberScroll(); closeForms(); uiState.fForm = true; rerender(); });
    click("fzCancel", () => requestClose(rerender));
    click("fzSave", () => ctx.run(() => {
      WMS_STOCK.createFreeze(S(), { sku: val("fzSku"), batch: val("fzBatch"), wh: val("fzWh"), cell: val("fzCell"), carton: val("fzCarton"), qty: val("fzQty"), reason: val("fzReason"), bizType: val("fzBiz"), custCode: val("fzCust") });
      closeForms();
    }, "库存已冻结"));
    document.querySelectorAll("[data-funfreeze]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.fUnfreeze = btn.dataset.funfreeze; rerender(); }; });
    click("ufCancel", () => requestClose(rerender));
    click("ufSave", () => ctx.run(() => { WMS_STOCK.unfreeze(S(), uiState.fUnfreeze, val("ufQty"), val("ufReason")); closeForms(); }, "库存已解冻"));
    document.querySelectorAll("[data-fview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.fView = btn.dataset.fview; rerender(); }; });
    click("fViewClose", () => { closeForms(); rerender(); restoreScroll(); });

    click("cnNew", () => { rememberScroll(); closeForms(); uiState.nForm = true; rerender(); });
    click("cnCancel", () => requestClose(rerender));
    click("cnSave", () => ctx.run(() => { WMS_STOCK.createCount(S(), { kind: val("cnKind"), wh: val("cnWh"), zone: val("cnZone"), sku: val("cnSku"), counter: val("cnUser") }); closeForms(); }, "盘点任务已生成"));
    document.querySelectorAll("[data-nview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.nView = btn.dataset.nview; rerender(); }; });
    click("nViewClose", () => requestClose(rerender));
    click("nSubmit", () => ctx.run(() => {
      const doc = S().counts.find((c) => c.id === document.getElementById("nSubmit").dataset.id);
      const map = {};
      doc.lines.forEach((l, idx) => { map[idx] = document.querySelector(`[data-cnt="${idx}"]`).value; });
      WMS_STOCK.submitCount(S(), doc.id, map);
    }, "盘点结果已提交"));
    click("nApprove", () => { uiState.confirm = { title: "确认差异审批", message: "审批通过后会生成库存调整单，调整单审批后才会改库存。确认审批吗？", okText: "审批", action: "count", id: document.getElementById("nApprove").dataset.id }; rerender(); });

    click("sSearch", () => { uiState.sWh = val("sWh"); uiState.sSku = val("sSku"); uiState.sPage = 1; rerender(); });
    click("sReset", () => { uiState.sWh = uiState.sSku = ""; uiState.sPage = 1; rerender(); });
    click("sNew", () => { rememberScroll(); closeForms(); uiState.sForm = true; uiState.sBatch = false; uiState.form = { kind: "safety" }; rerender(); });
    click("sBatch", () => { rememberScroll(); closeForms(); uiState.sForm = true; uiState.sBatch = true; uiState.form = { kind: "safety" }; rerender(); });
    click("sfCancel2", () => requestClose(rerender));
    click("sfSave2", () => ctx.run(() => {
      if (uiState.sBatch) val("sfBatchSku").split(/\n/).map((s) => s.trim()).filter(Boolean).forEach((sku) => WMS_STOCK.setSafety(S(), sku, val("sfWh2"), val("sfMin2")));
      else WMS_STOCK.setSafety(S(), val("sfSku2"), val("sfWh2"), val("sfMin2"));
      closeForms();
    }, "安全库存已保存"));
    document.querySelectorAll("[data-ssafe]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.sForm = true; uiState.sBatch = false; uiState.form = { kind: "safety", sku: btn.dataset.ssafe, wh: btn.dataset.wh, min: btn.dataset.min }; rerender(); }; });
    click("sExport", () => download("库存预警.csv", [["SKU", "仓库", "安全库存", "可用"]].concat((S().safety || []).map((r) => [r.sku, r.wh, r.min, WMS_STOCK.availableQty(S(), r.sku, r.wh)]))));

    click("ajNew", () => { rememberScroll(); closeForms(); uiState.aForm = true; rerender(); });
    click("ajCancel", () => requestClose(rerender));
    click("ajSave", () => ctx.run(() => {
      WMS_STOCK.createAdjust(S(), { kind: val("ajKind"), wh: val("ajWh"), cell: val("ajCell"), sku: val("ajSku"), batch: val("ajBatch"), qty: val("ajQty"), reason: val("ajReason"), bizType: val("ajBiz"), custCode: val("ajCust") });
      closeForms();
    }, "调整单已提交，等待主管审批"));
    document.querySelectorAll("[data-aview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.aView = btn.dataset.aview; rerender(); }; });
    click("aViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-aok]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认通过调整", message: "通过后会立即改写库存并生成流水，且不可撤销。确认通过该调整单吗？", okText: "通过", action: "adjok", id: btn.dataset.aok }; rerender(); }; });
    document.querySelectorAll("[data-ano]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认驳回调整", message: "驳回后库存保持不变。确认驳回该调整单吗？", okText: "驳回", danger: true, action: "adjno", id: btn.dataset.ano }; rerender(); }; });

    click("tSearch", () => { uiState.tCode = val("tCode"); uiState.tType = val("tType"); uiState.tWh = val("tWh"); uiState.tCell = val("tCell"); uiState.tPage = 1; rerender(); });
    click("tReset", () => { uiState.tCode = uiState.tType = uiState.tWh = uiState.tCell = ""; uiState.tPage = 1; rerender(); });
    document.querySelectorAll("[data-tview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.tView = { code: btn.dataset.tview, wh: btn.dataset.wh, cell: btn.dataset.cell }; rerender(); }; });
    click("tViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-tsafe]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "tsafe", code: btn.dataset.tsafe, wh: btn.dataset.wh, cell: btn.dataset.cell, min: btn.dataset.min }; rerender(); }; });
    click("tsCancel", () => requestClose(rerender));
    click("tsSave", () => ctx.run(() => { WMS_STOCK.setMaterialSafety(S(), uiState.form.code, uiState.form.wh, uiState.form.cell, val("tsMin")); closeForms(); }, "物料安全库存已保存"));
    document.querySelectorAll("[data-tledger]").forEach((btn) => { btn.onclick = () => { uiState.lSku = btn.dataset.tledger; location.hash = "#/f/WMS-0603"; }; });

    const confirmNo = document.querySelector("[data-confirm-no]");
    const confirmYes = document.querySelector("[data-confirm-yes]");
    if (confirmNo) confirmNo.onclick = () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); };
    if (confirmYes) confirmYes.onclick = () => {
      if (uiState.discardOpen) { closeForms(); rerender(); restoreScroll(); return; }
      const job = uiState.confirm;
      uiState.confirm = null;
      if (!job) { rerender(); return; }
      ctx.run(() => {
        if (job.action === "unpack") WMS_STOCK.unpackCarton(S(), job.id);
        if (job.action === "reserve") WMS_STOCK.reserveCarton(S(), job.id);
        if (job.action === "move") WMS_STOCK.confirmMove(S(), job.id);
        if (job.action === "count") WMS_STOCK.approveCount(S(), job.id, true);
        if (job.action === "adjok") WMS_STOCK.approveAdjust(S(), job.id, true);
        if (job.action === "adjno") WMS_STOCK.approveAdjust(S(), job.id, false);
        closeForms();
      }, job.action === "unpack" ? "已拆箱，散件库存数量保持一致" : job.action === "reserve" ? "整箱库存已预留" : job.action === "move" ? "移库完成，库存流水已更新" : job.action === "count" ? "已生成库存调整单，待审批后才会改库存" : job.action === "adjok" ? "调整已生效并生成流水" : "调整已驳回，库存未变化");
    };

    if (uiState.formStash) kit().restoreModal(uiState.formStash);
    kit().bindOpsMore();
    kit().bindModal({
      maskId: "appModalMask",
      kind: detailOpen() ? "detail" : "form",
      onClose: () => { if (detailOpen()) { closeForms(); rerender(); restoreScroll(); } else requestClose(rerender); },
      onMask: () => requestClose(rerender)
    });
    kit().bindModal({
      maskId: "confirmModalMask",
      kind: "confirm",
      onClose: () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); }
    });
    kit().syncOpen();
    if (editableOpen() && !uiState.formSnap && !uiState.discardOpen) uiState.formSnap = kit().snapshot();
    if (document.querySelector(".modal-mask")) restoreScroll();
    window.WMS_STOCK_MODAL_RENDER = ctx.render;
    if (!window.WMS_STOCK_MODAL_ESC) {
      window.WMS_STOCK_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!/^#\/f\/WMS-06|^#\/f\/WMS-25/.test(location.hash || "")) return;
        if (!document.querySelector(".modal-mask")) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false;
          uiState.confirm = null;
          if (window.WMS_STOCK_MODAL_RENDER) window.WMS_STOCK_MODAL_RENDER();
          return;
        }
        if (editableOpen() && formDirty()) uiState.formStash = kit().stashModal();
        if (detailOpen()) {
          closeForms();
          if (window.WMS_STOCK_MODAL_RENDER) window.WMS_STOCK_MODAL_RENDER();
          restoreScroll();
          return;
        }
        requestClose(() => { if (window.WMS_STOCK_MODAL_RENDER) window.WMS_STOCK_MODAL_RENDER(); });
      });
    }
  }

  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, {
    "#/f/WMS-0601": queryPage,
    "#/f/WMS-0602": cartonPage,
    "#/f/WMS-0603": ledgerPage,
    "#/f/WMS-0604": movePage,
    "#/f/WMS-0605": freezePage,
    "#/f/WMS-0606": countPage,
    "#/f/WMS-0607": alertPage,
    "#/f/WMS-0608": adjustPage,
    "#/f/WMS-0609": materialPage,
    "#/f/WMS-0610": transitPage,
    "#/f/WMS-2501": queryPage,
    "#/f/WMS-2502": queryPage,
    "#/f/WMS-2503": queryPage,
    "#/f/WMS-2504": movePage,
    "#/f/WMS-2505": countPage,
    "#/f/WMS-2506": countPage,
    "#/f/WMS-2507": countPage,
    "#/f/WMS-2509": queryPage
  });
  window.WMS_STOCK_BIND = bind;
  window.WMS_STOCK_RESET = closeForms;
})();
