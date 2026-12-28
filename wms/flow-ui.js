(function () {
  const uiState = {
    fgQ: "", fgStatus: "", fgPage: 1, fgView: "", fgForm: false,
    poQ: "", poStatus: "", poPage: 1, poView: "", poForm: false, poAct: null,
    rtQ: "", rtStatus: "", rtPage: 1, rtView: "",
    soType: "", soStatus: "", soQ: "", soPage: 1, soView: "", soAct: null,
    plQ: "", plStatus: "", plPage: 1, plForm: false, plView: "", plTab: "docs",
    ooQ: "", ooPage: 1, ooForm: false,
    trQ: "", trStatus: "", trPage: 1, trForm: false, trView: "", trRecv: null,
    ngQ: "", ngStatus: "", ngPage: 1, ngView: "",
    vrQ: "", vrStatus: "", vrPage: 1, vrView: "",
    form: {}, confirm: null, discardOpen: false, formSnap: "", formStash: null, modalScroll: 0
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
  function fmt(t) { return t ? String(t).replace("T", " ").slice(0, 19) : "—"; }
  function tag(text, kind) { return `<span class="tag ${kind || ""}">${esc(text)}</span>`; }
  function statusTag(status) {
    const map = { 已完成: "ok", 已出库: "ok", 已签收: "ok", 待到货: "warn", 待IQC: "warn", 待收货: "warn", 待上架: "warn", 待入库: "warn", 待出库: "warn", 待拣货: "warn", 待复核: "warn", 待出库确认: "warn", 待交接: "warn", 待签收: "warn", 在途: "info", 待处理: "warn", 已关闭: "bad" };
    return tag(status, map[status] || "");
  }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(kind, info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-fpage="${kind}" data-dir="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-fpage="${kind}" data-dir="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function field(id, label, value, req, extra) {
    return kit().field(id, label, value, req, extra);
  }
  function select(id, label, value, options, req) {
    return kit().select(id, label, value, options, req);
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
  function closeForms() {
    lastFlowHash = "";
    uiState.fgForm = false; uiState.fgView = ""; uiState.poForm = false; uiState.poView = ""; uiState.poAct = null;
    uiState.rtView = ""; uiState.soView = ""; uiState.soAct = null; uiState.plForm = false; uiState.plView = "";
    uiState.ooForm = false; uiState.trForm = false; uiState.trView = ""; uiState.trRecv = null;
    uiState.ngView = ""; uiState.vrView = ""; uiState.form = {}; uiState.confirm = null;
    uiState.discardOpen = false; uiState.formSnap = ""; uiState.formStash = null;
    document.body.classList.remove("modal-open");
  }
  function editableOpen() {
    return !!(uiState.fgForm || uiState.poForm || uiState.poAct || uiState.soAct || uiState.plForm || uiState.ooForm || uiState.trForm || uiState.trRecv);
  }
  function detailOpen() {
    return !!(uiState.fgView || uiState.poView || uiState.rtView || uiState.soView || uiState.plView || uiState.trView || uiState.ngView || uiState.vrView);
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
  function skuOpts(all) {
    return (all ? [{ value: "", label: "全部SKU" }] : []).concat(S().products.map((p) => ({ value: p.sku, label: p.sku })));
  }
  function locOpts(wh) {
    return S().locations.filter((l) => l.wh === (wh || S().currentWh) && l.status !== "停用").map((l) => l.code);
  }
  function dimText(row) {
    const d = window.WMS_BIZ ? WMS_BIZ.dims(row || {}) : { bizType: (row && row.bizType) || "标准品", custCode: (row && row.custCode) || "CS" };
    return { bizType: d.bizType, custCode: d.custCode };
  }
  function dimFields(prefix, inbound, draft) {
    return window.WMS_BIZ ? WMS_BIZ.formFields(prefix, draft || { bizType: "标准品" }, { inbound: !!inbound }) : "";
  }
  function dimForm(prefix) {
    return window.WMS_BIZ ? WMS_BIZ.readForm(prefix) : { bizType: "标准品", custCode: "CS", custMark: "" };
  }
  function salesList() {
    const s = S();
    const b2b = (s.b2b || []).map((o) => Object.assign({}, o, { type: "B2B", no: o.id, step: WMS_OPS.salesStep(o.status) }));
    const b2d = (s.b2d || []).map((o) => Object.assign({}, o, { type: "B2D", no: o.id, step: WMS_OPS.salesStep(o.status) }));
    const fba = (s.fba || []).map((o) => Object.assign({}, o, { type: "FBA", no: o.shipment || o.id, customer: o.fc, dest: o.fc, so: o.shipment, step: WMS_OPS.salesStep(o.status) }));
    return b2b.concat(b2d, fba);
  }

  function fgPage() {
    const s = S();
    const list = (s.fgIns || []).filter((r) => {
      if (uiState.fgQ && !(r.id + r.sku + (r.source || "")).includes(uiState.fgQ)) return false;
      if (uiState.fgStatus && r.status !== uiState.fgStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.fgPage);
    uiState.fgPage = info.page;
    const view = uiState.fgView ? (s.fgIns || []).find((r) => r.id === uiState.fgView) : null;
    const form = uiState.fgForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增成品入库",
      body: `<div class="form-grid">${select("fgSku", "SKU", S().products[0].sku, S().products.map((p) => p.sku), true)}${field("fgQty", "数量", "8", true)}${select("fgCell", "库位", "WH755-01-A1", locOpts("WH755"), true)}${field("fgCarton", "箱号", "")}${field("fgSource", "来源单号", "成品入库")}${dimFields("fg", true, uiState.form)}</div>`,
      footer: `<button type="button" class="btn secondary" id="fgCancel">取消</button><button type="button" class="btn" id="fgSave">保存</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "成品入库详情",
      body: `<div class="kv-grid">${kvItem("入库单", esc(view.id))}${kvItem("SKU", esc(view.sku))}${kvItem("商品类型", esc(dimText(view).bizType))}${kvItem("客户标", esc(dimText(view).custCode))}${kvItem("数量", String(view.qty))}${kvItem("库位", esc(view.cell))}${kvItem("箱号", esc(view.carton))}${kvItem("来源", esc(view.source))}${kvItem("状态", statusTag(view.status))}${kvItem("操作人", esc(view.user))}${kvItem("时间", esc(fmt(view.time)))}</div>`,
      footer: `<button type="button" class="btn secondary" id="fgViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td>${esc(r.id)}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${esc(r.cell)}</td><td>${esc(r.carton || "—")}</td><td>${esc(r.source || "—")}</td><td>${statusTag(r.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-fgview="${esc(r.id)}"`)].concat(r.status === "待入库" ? [linkBtn("确认入库", `data-fgok="${esc(r.id)}"`)] : []))}</td></tr>`);
    return head("WMS-0506", `<div class="list-card">
      <div class="filters"><input id="fgQ" placeholder="入库单 / SKU / 来源" value="${esc(uiState.fgQ)}" /><select id="fgStatus"><option value="">全部状态</option>${["待入库", "已完成"].map((x) => `<option ${uiState.fgStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="fgSearch">查询</button><button type="button" class="btn secondary" id="fgReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="fgNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["入库单", "SKU", "商品类型", "客户标", "数量", "库位", "箱号", "来源", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有成品入库单", "贴标完工或手工新增后在此确认入库。")}</td></tr>`}</tbody></table></div>
      ${pager("fg", info)}</div>${pageModals(form || detail)}`);
  }

  const PO_HASH = { "WMS-2201": "待到货", "WMS-2202": "待到货", "WMS-2203": "待收货", "WMS-2204": "待IQC", "WMS-2205": "待上架" };
  const SO_HASH = { "WMS-2301": "B2B", "WMS-2302": "B2D", "WMS-2303": "FBA" };
  const PL_HASH = { "WMS-2304": { tab: "docs", status: "待出库" }, "WMS-2305": { tab: "docs", status: "待出库" }, "WMS-2306": { tab: "docs", status: "已出库" } };
  let lastFlowHash = "";
  function applyFlowHash() {
    const hash = location.hash || "";
    if (hash === lastFlowHash) return;
    lastFlowHash = hash;
    const id = hash.indexOf("#/f/") === 0 ? hash.slice(4) : "";
    if (PO_HASH[id]) { uiState.poStatus = PO_HASH[id]; uiState.poPage = 1; }
    else if (id === "WMS-0501") { uiState.poStatus = ""; }
    if (SO_HASH[id]) { uiState.soType = SO_HASH[id]; uiState.soPage = 1; }
    else if (id === "WMS-0820") { uiState.soType = ""; }
    if (PL_HASH[id]) { uiState.plTab = PL_HASH[id].tab; uiState.plStatus = PL_HASH[id].status; uiState.plPage = 1; }
    else if (id === "WMS-0821") { uiState.plTab = "docs"; uiState.plStatus = ""; }
  }
  function purchasePage() {
    applyFlowHash();
    const s = S();
    const list = (s.asns || []).filter((r) => {
      if (uiState.poQ && !(r.id + r.po + r.supplier).toLowerCase().includes(uiState.poQ.toLowerCase())) return false;
      if (uiState.poStatus && r.status !== uiState.poStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.poPage);
    uiState.poPage = info.page;
    const view = uiState.poView ? s.asns.find((r) => r.id === uiState.poView) : null;
    const form = uiState.poForm ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: "新增采购入库",
      body: `<div class="form-grid">${field("poNo", "采购单号", "PO-261225-01", true)}${field("poSupplier", "供应商", "HL", true)}${select("poWh", "仓库", s.currentWh, s.warehouses.map((w) => ({ value: w.code, label: w.name })), true)}${select("poSku", "SKU", "CS-18650-3000", s.products.map((p) => p.sku), true)}${field("poQty", "预报数量", "40", true)}${field("poCartons", "箱数", "2", true)}${field("poEta", "预计到货", "2026-12-26", true)}${dimFields("po", true, uiState.form)}</div>`,
      footer: `<button type="button" class="btn secondary" id="poCancel">取消</button><button type="button" class="btn" id="poSave">保存</button>`
    }) : "";
    const act = uiState.poAct;
    const actDoc = act ? s.asns.find((r) => r.id === act.id) : null;
    const actModal = actDoc ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: act.kind === "sign" ? "到仓签收" : act.kind === "iqc" ? "IQC 判定" : act.kind === "recv" ? "按批次收货" : "上架确认",
      body: act.kind === "sign" ? `<div class="form-grid">${field("poCartonIn", "实到箱数", String(actDoc.cartons || 1), true)}${field("poDamage", "破损情况", "无")}</div>`
        : act.kind === "iqc" ? `<div class="form-grid">${select("poIqc", "判定", "合格", ["合格", "不合格"], true)}${field("poDefectQty", "不良数量", "0")}${field("poDefectType", "不良类型", "")}</div><p class="muted">IQC 是采购入库单据内步骤，合格后进入收货，不合格数量进入不良。</p>`
        : act.kind === "recv" ? `<div class="form-grid">${field("poRecvQty", "收货数量", String((actDoc.lines[0] && actDoc.lines[0].qty) || 0), true)}</div>`
        : `<div class="form-grid">${select("poCell", "上架库位", actDoc.suggestCell || ((dimText(actDoc).bizType === "OEM" && window.WMS_BIZ) ? WMS_BIZ.oemCell(S(), actDoc.wh) : locOpts(actDoc.wh)[0]), locOpts(actDoc.wh), true)}</div><p class="muted">${dimText(actDoc).bizType === "OEM" ? "OEM 商品上架到 OEM 库位，客户标在未指定客户前为待指定。" : "上架是采购入库单据内步骤，上架后库存转为可用。"}</p>`,
      footer: `<button type="button" class="btn secondary" id="poActCancel">取消</button><button type="button" class="btn" id="poActSave">确认</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "采购入库详情",
      body: `<div class="modal-section"><h3>单据信息</h3><div class="kv-grid">${kvItem("入库单", esc(view.id))}${kvItem("采购单", esc(view.po))}${kvItem("供应商", esc(view.supplier))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("商品类型", esc(dimText(view).bizType))}${kvItem("客户标", esc(dimText(view).custCode))}${kvItem("状态", statusTag(view.status))}${kvItem("批次", esc(view.batch))}${kvItem("上架库位", esc(view.putawayCell))}</div></div>
        <div class="modal-section"><h3>明细</h3>${ui().table(["SKU", "商品类型", "客户标", "数量"], (view.lines || []).map((l) => `<tr><td>${esc(l.sku)}</td><td>${esc(dimText(l).bizType)}</td><td>${esc(dimText(l).custCode)}</td><td class="num">${l.qty}</td></tr>`))}</div>
        <div class="modal-section"><h3>单据内步骤</h3><p class="muted">签收 → IQC → 收货 → 上架。IQC 与上架保留在本单内处理。</p></div>`,
      footer: `<button type="button" class="btn secondary" id="poViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => {
      const actions = [linkBtn("详情", `data-poview="${esc(r.id)}"`)];
      if (r.status === "待到货") actions.push(linkBtn("签收", `data-posign="${esc(r.id)}"`));
      if (r.status === "待IQC") actions.push(linkBtn("IQC", `data-poiqc="${esc(r.id)}"`));
      if (r.status === "待收货") actions.push(linkBtn("收货", `data-porecv="${esc(r.id)}"`));
      if (r.status === "待上架") actions.push(linkBtn("上架", `data-poput="${esc(r.id)}"`));
      const line = (r.lines && r.lines[0]) || {};
      return `<tr><td>${esc(r.id)}</td><td>${esc(r.po)}</td><td>${esc(r.supplier)}</td><td>${esc(whName(r.wh))}</td><td>${esc(line.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${line.qty}</td><td>${statusTag(r.status)}</td><td>${kit().ops(actions)}</td></tr>`;
    });
    return head("WMS-0501", `<div class="list-card">
      <div class="filters"><input id="poQ" placeholder="入库单 / 采购单 / 供应商" value="${esc(uiState.poQ)}" /><select id="poStatus"><option value="">全部状态</option>${["待到货", "待IQC", "待收货", "待上架", "已完成", "已关闭"].map((x) => `<option ${uiState.poStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="poSearch">查询</button><button type="button" class="btn secondary" id="poReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="poNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["入库单", "采购单", "供应商", "仓库", "SKU", "商品类型", "客户标", "数量", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有采购入库单", "新增采购入库后，按签收、IQC、收货、上架处理。")}</td></tr>`}</tbody></table></div>
      ${pager("po", info)}</div>${pageModals(form || actModal || detail)}`);
  }

  function returnPage() {
    const s = S();
    const list = (s.returns || []).filter((r) => {
      if (uiState.rtQ && !(r.id + (r.rmaId || "") + r.customer + r.sku).includes(uiState.rtQ)) return false;
      if (uiState.rtStatus && r.status !== uiState.rtStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.rtPage);
    uiState.rtPage = info.page;
    const view = uiState.rtView ? s.returns.find((r) => r.id === uiState.rtView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "退货入库详情",
      body: `<div class="kv-grid">${kvItem("入库单号", esc(view.id))}${kvItem("RMA 单号", esc(view.rmaId))}${kvItem("来源清点单", esc(view.countId))}${kvItem("来源检测单", esc(view.inspectId))}${kvItem("客户", esc(view.customer))}${kvItem("SKU", esc(view.sku))}${kvItem("商品类型", esc(dimText(view).bizType))}${kvItem("客户标", esc(dimText(view).custCode))}${kvItem("数量", String(view.qty))}${kvItem("入库原因", esc(view.reason))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("状态", statusTag(view.status))}</div>`,
      footer: `<button type="button" class="btn secondary" id="rtViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.rmaId || "—")}</td><td>${esc(r.customer)}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${esc(r.reason || "—")}</td><td>${statusTag(r.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-rtview="${esc(r.id)}"`)].concat(r.status === "待入库" ? [linkBtn("确认入库", `data-rtok="${esc(r.id)}"`)] : []))}</td></tr>`);
    return head("WMS-0507", `<div class="list-card">
      <div class="filters"><input id="rtQ" placeholder="入库单 / RMA / 客户 / SKU" value="${esc(uiState.rtQ)}" /><select id="rtStatus"><option value="">全部状态</option>${["待入库", "已完成"].map((x) => `<option ${uiState.rtStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="rtSearch">查询</button><button type="button" class="btn secondary" id="rtReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["入库单号", "RMA 单号", "客户", "SKU", "商品类型", "客户标", "数量", "入库原因", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有退货入库单", "RMA 清点未拆封或检测良品后会生成 RK 入库单。")}</td></tr>`}</tbody></table></div>
      ${pager("rt", info)}</div>${pageModals(detail)}`);
  }

  function salesPage() {
    applyFlowHash();
    const list = salesList().filter((r) => {
      if (uiState.soType && r.type !== uiState.soType) return false;
      if (uiState.soStatus && r.step !== uiState.soStatus) return false;
      if (uiState.soQ && !(r.no + r.sku + (r.customer || "")).includes(uiState.soQ)) return false;
      return true;
    });
    const info = pageSlice(list, uiState.soPage);
    uiState.soPage = info.page;
    const view = uiState.soView ? salesList().find((r) => r.type + ":" + r.id === uiState.soView) : null;
    const act = uiState.soAct;
    const actDoc = act ? salesList().find((r) => r.type === act.type && r.id === act.id) : null;
    const actModal = actDoc ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: act.step === "待复核" ? "出库复核" : act.step === "待出库确认" ? "出库确认" : act.step === "待交接" ? "出库交接" : "拣货确认",
      body: act.step === "待复核"
        ? `<div class="form-grid">${field("soScan", "扫描商品 / DPP / FNSKU", actDoc.type === "FBA" ? actDoc.fnsku : (actDoc.dest === "DE" || actDoc.wh === "WH049" ? "CS18650-000104" : actDoc.sku), true)}</div>
           <p class="muted">复核时做 DG 资料校验；欧盟仓或发往欧盟必须扫描已绑定 DPP 码。QC、称重、装箱和 FNSKU 核对并入本步骤及后续确认。</p>
           <div class="kv-grid">${kvItem("DG 校验", esc((WMS_OPS.dgCheck(S(), actDoc.sku).note)))}${kvItem("DPP 要求", WMS_OPS.euNeedsCode(S(), actDoc.wh, actDoc.dest) ? "必须扫已绑定码" : "本单不强制")}</div>`
        : act.step === "待出库确认"
          ? `<div class="form-grid">${actDoc.type === "B2D" ? field("soWeight", "称重克数", "", false) : ""}</div><p class="muted">${actDoc.type === "B2D" ? "称重差异超过 5% 会拦截。" : "确认装箱方案、整箱尾箱和箱规后进入交接。"}</p>`
          : `<p class="muted">确认后${act.step === "待交接" ? "扣减已锁定库存并完成交接" : "锁定可用库存并进入出库复核"}。</p>`,
      footer: `<button type="button" class="btn secondary" id="soActCancel">取消</button><button type="button" class="btn" id="soActSave">确认</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "销售出库详情",
      body: `<div class="kv-grid">${kvItem("出库单", esc(view.no))}${kvItem("类型", esc(view.type))}${kvItem("客户/去向", esc(view.customer || view.dest))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("SKU", esc(view.sku))}${kvItem("商品类型", esc(dimText(view).bizType))}${kvItem("客户标", esc(dimText(view).custCode))}${kvItem("数量", String(view.qty))}${kvItem("状态", statusTag(view.step))}${kvItem("复核扫码", esc(view.scanned))}</div>
        <p class="muted">流程：出库单 → 拣货 → 出库复核 → 出库确认 → 出库交接。</p>`,
      footer: `<button type="button" class="btn secondary" id="soViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => {
      const actions = [linkBtn("详情", `data-soview="${esc(r.type + ":" + r.id)}"`)];
      if (r.step === "待拣货") actions.push(linkBtn("拣货", `data-soadv="${esc(r.type)}" data-id="${esc(r.id)}" data-step="待拣货"`));
      if (r.step === "待复核") actions.push(linkBtn("出库复核", `data-soadv="${esc(r.type)}" data-id="${esc(r.id)}" data-step="待复核"`));
      if (r.step === "待出库确认") actions.push(linkBtn("出库确认", `data-soadv="${esc(r.type)}" data-id="${esc(r.id)}" data-step="待出库确认"`));
      if (r.step === "待交接") actions.push(linkBtn("出库交接", `data-soadv="${esc(r.type)}" data-id="${esc(r.id)}" data-step="待交接"`));
      return `<tr><td>${esc(r.no)}</td><td>${esc(r.type)}</td><td>${esc(r.customer || "—")}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.dest || "—")}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${statusTag(r.step)}</td><td>${kit().ops(actions)}</td></tr>`;
    });
    const soTabs = `<div class="tabs" role="tablist">${[["", "全部"], ["B2B", "B2B出库"], ["B2D", "B2D出库"], ["FBA", "FBA出库"]].map(([k, n]) => `<button type="button" class="tab ${uiState.soType === k ? "active" : ""}" data-sotab="${k}">${n}</button>`).join("")}</div>`;
    return head("WMS-0820", `<p class="note">仓库按拣货、复核、确认、交接完成销售出库。拣货时锁定可用库存，交接后扣减锁定库存。</p><div class="list-card">${soTabs}
      <div class="filters"><input id="soQ" placeholder="出库单 / 客户 / SKU" value="${esc(uiState.soQ)}" />
        <select id="soType"><option value="">全部类型</option>${["B2B", "B2D", "FBA"].map((x) => `<option ${uiState.soType === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <select id="soStatus"><option value="">全部状态</option>${["待拣货", "待复核", "待出库确认", "待交接", "已出库"].map((x) => `<option ${uiState.soStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="soSearch">查询</button><button type="button" class="btn secondary" id="soReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["出库单", "类型", "客户", "仓库", "目的", "SKU", "商品类型", "客户标", "数量", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有销售出库单", "B2B、B2D、FBA 按类型在本页处理。")}</td></tr>`}</tbody></table></div>
      ${pager("so", info)}</div>${pageModals(actModal || detail)}`);
  }

  function prodPage() {
    applyFlowHash();
    const s = S();
    const tabs = `<div class="tabs" role="tablist">
      <button type="button" class="tab ${uiState.plTab !== "issue" && uiState.plTab !== "return" ? "active" : ""}" data-pltab="docs">领料单</button>
      <button type="button" class="tab ${uiState.plTab === "issue" ? "active" : ""}" data-pltab="issue">包材领用</button>
      <button type="button" class="tab ${uiState.plTab === "return" ? "active" : ""}" data-pltab="return">包材退回</button>
    </div>`;
    if (uiState.plTab === "issue") {
      const issues = (s.materialIssues || []).filter((r) => !uiState.plQ || ((r.id || "") + (r.code || "") + (r.ref || "")).includes(uiState.plQ));
      const info = pageSlice(issues, uiState.plPage);
      uiState.plPage = info.page;
      const rows = info.rows.map((r) => `<tr><td>${esc(r.id || "—")}</td><td>${esc(r.code)}</td><td>${esc(whName(r.wh) || r.wh || "—")}</td><td>${esc(r.cell || "—")}</td><td class="num">${r.qty}</td><td>${esc(r.ref || "—")}</td><td>${esc(r.user)}</td><td>${esc(fmt(r.time))}</td></tr>`);
      return head("WMS-0821", `<div class="list-card">${tabs}
        <div class="filters"><input id="plQ" placeholder="单号 / 包材 / 关联单据" value="${esc(uiState.plQ)}" />
          <button type="button" class="btn" id="plSearch">查询</button><button type="button" class="btn secondary" id="plReset">重置</button></div>
        <div class="table-wrap"><table><thead><tr>${["单号", "包材", "仓库", "库位", "数量", "关联单据", "操作人", "时间"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.join("") || `<tr><td colspan="8">${ui().emptyHtml("没有包材领用记录", "生产领料出库确认后会写入领用记录。")}</td></tr>`}</tbody></table></div>
        ${pager("pl", info)}</div>`);
    }
    if (uiState.plTab === "return") {
      const backs = (s.materialReturns || []).filter((r) => !uiState.plQ || ((r.id || "") + (r.code || "") + (r.reason || "")).includes(uiState.plQ));
      const info = pageSlice(backs, uiState.plPage);
      uiState.plPage = info.page;
      const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.code)}</td><td>${esc(whName(r.wh) || r.wh || "—")}</td><td>${esc(r.cell || "—")}</td><td class="num">${r.qty}</td><td>${esc(r.reason)}</td><td>${esc(r.user)}</td><td>${esc(fmt(r.time))}</td></tr>`);
      return head("WMS-0821", `<div class="list-card">${tabs}
        <div class="filters"><input id="plQ" placeholder="单号 / 包材 / 原因" value="${esc(uiState.plQ)}" />
          <button type="button" class="btn" id="plSearch">查询</button><button type="button" class="btn secondary" id="plReset">重置</button></div>
        <div class="table-wrap"><table><thead><tr>${["单号", "包材", "仓库", "库位", "数量", "原因", "操作人", "时间"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.join("") || `<tr><td colspan="8">${ui().emptyHtml("没有包材退回记录", "工单取消或退料后会写入退回记录。")}</td></tr>`}</tbody></table></div>
        ${pager("pl", info)}</div>`);
    }
    const list = (s.prodOuts || []).filter((r) => {
      if (uiState.plQ && !(r.id + (r.sku || "") + (r.code || "")).includes(uiState.plQ)) return false;
      if (uiState.plStatus && r.status !== uiState.plStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.plPage);
    uiState.plPage = info.page;
    const form = uiState.plForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增生产领料出库",
      body: `<div class="form-grid">${select("plKind", "领料类型", "成品领料", ["成品领料", "包材领料"], true)}${select("plSku", "SKU", "CS-18650-3000", s.products.map((p) => p.sku))}${select("plCode", "包材", "PB-C18", s.materials.map((m) => m.code))}${field("plQty", "数量", "8", true)}${field("plDest", "去向", "生产领料", true)}${dimFields("pl", false, uiState.form)}</div>`,
      footer: `<button type="button" class="btn secondary" id="plCancel">取消</button><button type="button" class="btn" id="plSave">保存</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.kind)}</td><td>${esc(r.sku || r.code)}</td><td>${esc(r.kind === "包材领料" ? "—" : dimText(r).bizType)}</td><td>${esc(r.kind === "包材领料" ? "—" : dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.dest)}</td><td>${statusTag(r.status)}</td>
      <td>${kit().ops(r.status === "待出库" ? [linkBtn("确认出库", `data-plok="${esc(r.id)}"`)] : [])}</td></tr>`);
    return head("WMS-0821", `<div class="list-card">${tabs}
      <div class="filters"><input id="plQ" placeholder="领料单 / SKU / 包材" value="${esc(uiState.plQ)}" /><select id="plStatus"><option value="">全部状态</option>${["待出库", "已出库"].map((x) => `<option ${uiState.plStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="plSearch">查询</button><button type="button" class="btn secondary" id="plReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="plNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["领料单", "类型", "对象", "商品类型", "客户标", "数量", "仓库", "去向", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有生产领料单", "新增后确认出库。")}</td></tr>`}</tbody></table></div>
      ${pager("pl", info)}</div>${pageModals(form)}`);
  }

  function otherOutPage() {
    const s = S();
    const list = (s.otherOuts || []).filter((r) => !uiState.ooQ || (r.id + r.sku + r.reason).includes(uiState.ooQ));
    const info = pageSlice(list, uiState.ooPage);
    uiState.ooPage = info.page;
    const form = uiState.ooForm ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增其他出库",
      body: `<div class="form-grid">${select("ooSku", "SKU", "CS-AA-LR6", s.products.map((p) => p.sku), true)}${field("ooQty", "数量", "1", true)}${field("ooReason", "原因", "样品出库", true)}${dimFields("oo", false, uiState.form)}</div>`,
      footer: `<button type="button" class="btn secondary" id="ooCancel">取消</button><button type="button" class="btn" id="ooSave">确认出库</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${esc(r.reason)}</td><td>${esc(whName(r.wh))}</td><td>${statusTag(r.status)}</td><td>${esc(r.user)}</td><td>${esc(fmt(r.time))}</td></tr>`);
    return head("WMS-0822", `<div class="list-card">
      <div class="filters"><input id="ooQ" placeholder="出库单 / SKU / 原因" value="${esc(uiState.ooQ)}" />
        <button type="button" class="btn" id="ooSearch">查询</button><button type="button" class="btn secondary" id="ooReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="ooNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["出库单", "SKU", "商品类型", "客户标", "数量", "原因", "仓库", "状态", "操作人", "时间"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有其他出库单", "新增后立即出库并扣减可用库存。")}</td></tr>`}</tbody></table></div>
      ${pager("oo", info)}</div>${pageModals(form)}`);
  }

  function transferDocs(filterStatus) {
    return (S().transfers || []).filter((t) => {
      if (filterStatus && !filterStatus.includes(t.status)) return false;
      if (uiState.trQ && !(t.id + t.sku + t.from + t.to).includes(uiState.trQ)) return false;
      if (uiState.trStatus && t.status !== uiState.trStatus) return false;
      return true;
    });
  }
  function transferTable(list, extraOps) {
    const info = pageSlice(list, uiState.trPage);
    uiState.trPage = info.page;
    const rows = info.rows.map((t) => `<tr><td>${esc(t.id)}</td><td>${esc(whName(t.from))}</td><td>${esc(whName(t.to))}</td><td>${esc(t.sku)}</td><td>${esc(dimText(t).bizType)}</td><td>${esc(dimText(t).custCode)}</td><td class="num">${t.qty}</td><td>${statusTag(t.status)}</td><td>${esc(t.node || "—")}</td><td>${esc((t.cartons || []).join(",") || "—")}</td><td>${kit().ops(extraOps(t))}</td></tr>`);
    return { info, rows };
  }

  function transferListPage() {
    const list = transferDocs();
    const pack = transferTable(list, (t) => [linkBtn("详情", `data-trview="${esc(t.id)}"`)]);
    const view = uiState.trView ? S().transfers.find((t) => t.id === uiState.trView) : null;
    const form = uiState.trForm ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: "新增调拨单",
      body: `<div class="form-grid">${select("trTo", "目的仓", "WH001", S().warehouses.filter((w) => w.code !== "WH755").map((w) => ({ value: w.code, label: w.name })), true)}${select("trSku", "SKU", "CS-18650-3000", S().products.map((p) => p.sku), true)}${field("trQty", "数量", "12", true)}${dimFields("tr", false, uiState.form)}</div>`,
      footer: `<button type="button" class="btn secondary" id="trCancel">取消</button><button type="button" class="btn" id="trSave">保存</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "调拨单详情",
      body: `<div class="kv-grid">${kvItem("调拨单", esc(view.id))}${kvItem("调出仓", esc(whName(view.from)))}${kvItem("调入仓", esc(whName(view.to)))}${kvItem("SKU", esc(view.sku))}${kvItem("商品类型", esc(dimText(view).bizType))}${kvItem("客户标", esc(dimText(view).custCode))}${kvItem("计划数量", String(view.qty))}${kvItem("签收数量", view.received == null ? "—" : String(view.received))}${kvItem("状态", statusTag(view.status))}${kvItem("节点", esc(view.node))}</div>`,
      footer: `<button type="button" class="btn secondary" id="trViewClose">关闭</button>`
    }) : "";
    return head("WMS-0901", `<div class="list-card">
      <div class="filters"><input id="trQ" placeholder="调拨单 / SKU" value="${esc(uiState.trQ)}" /><select id="trStatus"><option value="">全部状态</option>${["待出库", "在途", "待签收", "已完成"].map((x) => `<option ${uiState.trStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="trSearch">查询</button><button type="button" class="btn secondary" id="trReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="trNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["调拨单", "调出仓", "调入仓", "SKU", "商品类型", "客户标", "数量", "状态", "节点", "箱号", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${pack.rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有调拨单", "从深圳1仓创建调往海外仓的调拨计划。")}</td></tr>`}</tbody></table></div>
      ${pager("tr", pack.info)}</div>${pageModals(form || detail)}`);
  }

  function transferOutPage() {
    const list = transferDocs(["待出库"]);
    const pack = transferTable(list, (t) => [linkBtn("调拨出库", `data-trout="${esc(t.id)}"`)]);
    return head("WMS-0902", `<div class="list-card">
      <div class="filters"><input id="trQ" placeholder="调拨单 / SKU" value="${esc(uiState.trQ)}" />
        <button type="button" class="btn" id="trSearch">查询</button><button type="button" class="btn secondary" id="trReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["调拨单", "调出仓", "调入仓", "SKU", "商品类型", "客户标", "数量", "状态", "节点", "箱号", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${pack.rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有待出库调拨单", "调拨单审批后在此出库，库存转入目的仓在途。")}</td></tr>`}</tbody></table></div>
      ${pager("tr", pack.info)}</div>${pageModals()}`);
  }

  function transferTransitPage() {
    const list = transferDocs(["在途", "待签收"]);
    const pack = transferTable(list, (t) => t.status === "在途" ? [linkBtn("推进轨迹", `data-trnode="${esc(t.id)}"`)] : [linkBtn("详情", `data-trview="${esc(t.id)}"`)]);
    const view = uiState.trView ? S().transfers.find((t) => t.id === uiState.trView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "调拨在途详情",
      body: `<div class="kv-grid">${kvItem("调拨单", esc(view.id))}${kvItem("节点", esc(view.node))}${kvItem("箱号", esc((view.cartons || []).join(",")))}${kvItem("状态", statusTag(view.status))}</div>`,
      footer: `<button type="button" class="btn secondary" id="trViewClose">关闭</button>`
    }) : "";
    return head("WMS-0903", `<div class="list-card">
      <div class="filters"><input id="trQ" placeholder="调拨单 / SKU" value="${esc(uiState.trQ)}" />
        <button type="button" class="btn" id="trSearch">查询</button><button type="button" class="btn secondary" id="trReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["调拨单", "调出仓", "调入仓", "SKU", "商品类型", "客户标", "数量", "状态", "节点", "箱号", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${pack.rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有在途调拨单", "调拨出库后在此跟踪到仓。")}</td></tr>`}</tbody></table></div>
      ${pager("tr", pack.info)}</div>${pageModals(detail)}`);
  }

  function transferInPage() {
    const list = transferDocs(["待签收", "已完成"]);
    const pack = transferTable(list, (t) => {
      const actions = [linkBtn("详情", `data-trview="${esc(t.id)}"`)];
      if (t.status === "待签收") actions.push(linkBtn("签收入库", `data-trin="${esc(t.id)}"`));
      return actions;
    });
    const view = uiState.trView ? S().transfers.find((t) => t.id === uiState.trView) : null;
    const recv = uiState.trRecv ? S().transfers.find((t) => t.id === uiState.trRecv) : null;
    const recvModal = recv ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "调拨入库签收",
      body: `<div class="form-grid">${field("trCarton", "签收箱号", (recv.cartons || [])[0] || "", true)}${field("trRecvQty", "签收数量", String(recv.qty), true)}</div><p class="muted">签收数量与计划不一致时，差异记入本单对账。</p>`,
      footer: `<button type="button" class="btn secondary" id="trRecvCancel">取消</button><button type="button" class="btn" id="trRecvSave">确认入库</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "调拨入库详情",
      body: `<div class="kv-grid">${kvItem("调拨单", esc(view.id))}${kvItem("计划", String(view.qty))}${kvItem("签收", view.received == null ? "—" : String(view.received))}${kvItem("状态", statusTag(view.status))}</div>
        <div class="modal-section"><h3>差异对账</h3>${ui().table(["调拨单", "计划", "签收", "差异", "状态"], (S().transferDiffs || []).filter((d) => d.id === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td class="num">${d.plan}</td><td class="num">${d.received}</td><td class="num">${d.diff}</td><td>${esc(d.status)}</td></tr>`))}</div>`,
      footer: `<button type="button" class="btn secondary" id="trViewClose">关闭</button>`
    }) : "";
    return head("WMS-0904", `<div class="list-card">
      <div class="filters"><input id="trQ" placeholder="调拨单 / SKU" value="${esc(uiState.trQ)}" />
        <button type="button" class="btn" id="trSearch">查询</button><button type="button" class="btn secondary" id="trReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["调拨单", "调出仓", "调入仓", "SKU", "商品类型", "客户标", "数量", "状态", "节点", "箱号", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${pack.rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有待入库调拨单", "到仓后按箱签收，差异在本页对账。")}</td></tr>`}</tbody></table></div>
      ${pager("tr", pack.info)}
      <div class="block-gap"><h2>差异对账</h2>${ui().table(["调拨单", "计划", "签收", "差异", "状态"], (S().transferDiffs || []).map((d) => `<tr><td>${esc(d.id)}</td><td class="num">${d.plan}</td><td class="num">${d.received}</td><td class="num">${d.diff}</td><td>${esc(d.status)}</td></tr>`))}</div>
      </div>${pageModals(recvModal || detail)}`);
  }

  function defectPage() {
    const list = (S().defects || []).filter((r) => {
      if (uiState.ngQ && !(r.id + r.sku + r.batch).includes(uiState.ngQ)) return false;
      if (uiState.ngStatus && r.status !== uiState.ngStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.ngPage);
    uiState.ngPage = info.page;
    const view = uiState.ngView ? S().defects.find((d) => d.id === uiState.ngView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "不良品详情",
      body: `<div class="kv-grid">${kvItem("单号", esc(view.id))}${kvItem("SKU", esc(view.sku))}${kvItem("商品类型", esc(dimText(view).bizType))}${kvItem("客户标", esc(dimText(view).custCode))}${kvItem("批次", esc(view.batch))}${kvItem("数量", String(view.qty))}${kvItem("类型", esc(view.type))}${kvItem("状态", statusTag(view.status))}</div>`,
      footer: `<button type="button" class="btn secondary" id="ngViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td>${esc(r.batch)}</td><td class="num">${r.qty}</td><td>${esc(r.type)}</td><td>${statusTag(r.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-ngview="${esc(r.id)}"`)].concat(r.status === "待处理" ? [linkBtn("退供应商", `data-ngrtv="${esc(r.id)}"`), linkBtn("报废", `data-ngscrap="${esc(r.id)}"`, true)] : []))}</td></tr>`);
    return head("WMS-1003", `<div class="list-card">
      <div class="filters"><input id="ngQ" placeholder="单号 / SKU / 批次" value="${esc(uiState.ngQ)}" /><select id="ngStatus"><option value="">全部状态</option>${["待处理", "退供应商", "报废"].map((x) => `<option ${uiState.ngStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="ngSearch">查询</button><button type="button" class="btn secondary" id="ngReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["单号", "SKU", "商品类型", "客户标", "批次", "数量", "类型", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="9">${ui().emptyHtml("没有不良品记录", "IQC 或退货判定不良后会出现在这里。")}</td></tr>`}</tbody></table></div>
      ${pager("ng", info)}</div>${pageModals(detail)}`);
  }

  function supplierPage() {
    const list = (S().supplierReturns || []).filter((r) => {
      if (uiState.vrQ && !(r.id + r.sku).includes(uiState.vrQ)) return false;
      if (uiState.vrStatus && r.status !== uiState.vrStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.vrPage);
    uiState.vrPage = info.page;
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${statusTag(r.status)}</td>
      <td>${kit().ops(r.status === "待出库" ? [linkBtn("退货出库", `data-vrok="${esc(r.id)}"`)] : [])}</td></tr>`);
    return head("WMS-1004", `<div class="list-card">
      <div class="filters"><input id="vrQ" placeholder="退货单 / SKU" value="${esc(uiState.vrQ)}" /><select id="vrStatus"><option value="">全部状态</option>${["待出库", "已出库"].map((x) => `<option ${uiState.vrStatus === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="vrSearch">查询</button><button type="button" class="btn secondary" id="vrReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["退货单", "SKU", "商品类型", "客户标", "数量", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="7">${ui().emptyHtml("还没有供应商退货单", "先在不良品管理里选择退供应商。")}</td></tr>`}</tbody></table></div>
      ${pager("vr", info)}</div>${pageModals()}`);
  }

  function reportPage(id) {
    const s = S();
    if (id === "WMS-1301") {
      const rows = WMS_STOCK.detailRows(s).map((r) => `<tr><td>${esc(whName(r.wh))}</td><td>${esc(r.sku)}</td><td>${esc(r.bizType || "标准品")}</td><td>${esc(r.label)}</td><td>${esc(r.cell)}</td><td>${esc(r.batch)}</td><td class="num">${r.onHand}</td><td class="num">${r.available}</td><td class="num">${r.locked}</td><td class="num">${r.transit}</td></tr>`);
      return head(id, `<div class="list-card"><div class="table-wrap"><table><thead><tr>${["仓库", "SKU", "商品类型", "客户标", "库位", "批次", "在库", "可用", "锁定", "在途"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div></div>`);
    }
    if (id === "WMS-1302") {
      const rows = (s.asns || []).map((a) => `<tr><td>${esc(a.id)}</td><td>${esc(a.po)}</td><td>${esc(whName(a.wh))}</td><td>${esc((a.lines[0] || {}).sku)}</td><td>${esc(dimText(a).bizType)}</td><td>${esc(dimText(a).custCode)}</td><td class="num">${(a.lines[0] || {}).qty}</td><td>${statusTag(a.status)}</td></tr>`);
      return head(id, `<div class="list-card"><div class="table-wrap"><table><thead><tr>${["入库单", "采购单", "仓库", "SKU", "商品类型", "客户标", "数量", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div></div>`);
    }
    if (id === "WMS-1303") {
      const rows = salesList().map((r) => `<tr><td>${esc(r.no)}</td><td>${esc(r.type)}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.sku)}</td><td>${esc(dimText(r).bizType)}</td><td>${esc(dimText(r).custCode)}</td><td class="num">${r.qty}</td><td>${statusTag(r.step)}</td></tr>`);
      return head(id, `<div class="list-card"><div class="table-wrap"><table><thead><tr>${["出库单", "类型", "仓库", "SKU", "商品类型", "客户标", "数量", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div></div>`);
    }
    if (id === "WMS-1304") {
      const rows = (s.ledger || []).slice(0, 40).map((r) => `<tr><td>${esc(fmt(r.time))}</td><td>${esc(r.docType)}</td><td>${esc(r.docNo)}</td><td>${esc(r.sku)}</td><td>${esc(r.bizType || "标准品")}</td><td>${esc(r.custCode || "CS")}</td><td class="num">${r.qty}</td><td>${esc(r.user)}</td></tr>`);
      return head(id, `<div class="list-card"><div class="table-wrap"><table><thead><tr>${["时间", "单据", "单号", "SKU", "商品类型", "客户标", "变动", "操作人"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div></div>`);
    }
    const byUser = {};
    (s.audit || []).forEach((a) => { byUser[a.user] = (byUser[a.user] || 0) + 1; });
    return head(id, `<div class="list-card"><div class="table-wrap"><table><thead><tr>${["操作人", "作业次数"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${Object.keys(byUser).map((name) => `<tr><td>${esc(name)}</td><td class="num">${byUser[name]}</td></tr>`).join("")}</tbody></table></div></div>`);
  }

  function bind(ctx) {
    const hash = location.hash || "";
    if (!/^#\/f\/WMS-05|^#\/f\/WMS-082|^#\/f\/WMS-09|^#\/f\/WMS-100[34]|^#\/f\/WMS-13|^#\/f\/WMS-22|^#\/f\/WMS-23|^#\/f\/WMS-24|^#\/f\/WMS-2601/.test(hash)) return;
    const rerender = () => ctx.render();
    const click = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    document.querySelectorAll("[data-fpage]").forEach((btn) => {
      btn.onclick = () => {
        const key = { fg: "fgPage", po: "poPage", rt: "rtPage", so: "soPage", pl: "plPage", oo: "ooPage", tr: "trPage", ng: "ngPage", vr: "vrPage" }[btn.dataset.fpage];
        uiState[key] += Number(btn.dataset.dir);
        rerender();
      };
    });

    click("fgSearch", () => { uiState.fgQ = val("fgQ"); uiState.fgStatus = val("fgStatus"); uiState.fgPage = 1; rerender(); });
    click("fgReset", () => { uiState.fgQ = uiState.fgStatus = ""; uiState.fgPage = 1; rerender(); });
    click("fgNew", () => { rememberScroll(); closeForms(); uiState.fgForm = true; uiState.form = { bizType: "标准品" }; rerender(); });
    click("fgCancel", () => requestClose(rerender));
    click("fgSave", () => ctx.run(() => { WMS_OPS.createFgIn(S(), Object.assign({ sku: val("fgSku"), qty: val("fgQty"), cell: val("fgCell"), carton: val("fgCarton"), source: val("fgSource") }, dimForm("fg"))); closeForms(); }, "成品入库单已保存"));
    click("fgViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-fgview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.fgView = btn.dataset.fgview; rerender(); }; });
    document.querySelectorAll("[data-fgok]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认成品入库", message: "确认后会增加可用库存并可能生成箱号。确认入库吗？", okText: "确认入库", action: "fgok", id: btn.dataset.fgok }; rerender(); }; });

    click("poSearch", () => { uiState.poQ = val("poQ"); uiState.poStatus = val("poStatus"); uiState.poPage = 1; rerender(); });
    click("poReset", () => { uiState.poQ = uiState.poStatus = ""; uiState.poPage = 1; rerender(); });
    click("poNew", () => { rememberScroll(); closeForms(); uiState.poForm = true; uiState.form = { bizType: "标准品" }; rerender(); });
    click("poCancel", () => requestClose(rerender));
    click("poSave", () => ctx.run(() => { WMS.createAsn(S(), Object.assign({ po: val("poNo"), supplier: val("poSupplier"), wh: val("poWh"), sku: val("poSku"), qty: val("poQty"), cartons: val("poCartons"), eta: val("poEta") }, dimForm("po"))); closeForms(); }, "采购入库单已创建"));
    click("poViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    click("poActCancel", () => requestClose(rerender));
    click("poActSave", () => ctx.run(() => {
      const act = uiState.poAct;
      if (act.kind === "sign") WMS.signAsn(S(), act.id, val("poCartonIn"), val("poDamage"));
      if (act.kind === "iqc") WMS.iqcAsn(S(), act.id, val("poIqc") === "合格", val("poDefectQty"), val("poDefectType"));
      if (act.kind === "recv") WMS.receiveAsn(S(), act.id, val("poRecvQty"));
      if (act.kind === "put") WMS.putawayAsn(S(), act.id, val("poCell"));
      closeForms();
    }, "采购入库步骤已完成"));
    document.querySelectorAll("[data-poview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.poView = btn.dataset.poview; rerender(); }; });
    document.querySelectorAll("[data-posign]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.poAct = { id: btn.dataset.posign, kind: "sign" }; rerender(); }; });
    document.querySelectorAll("[data-poiqc]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.poAct = { id: btn.dataset.poiqc, kind: "iqc" }; rerender(); }; });
    document.querySelectorAll("[data-porecv]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.poAct = { id: btn.dataset.porecv, kind: "recv" }; rerender(); }; });
    document.querySelectorAll("[data-poput]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.poAct = { id: btn.dataset.poput, kind: "put" }; rerender(); }; });

    click("rtSearch", () => { uiState.rtQ = val("rtQ"); uiState.rtStatus = val("rtStatus"); uiState.rtPage = 1; rerender(); });
    click("rtReset", () => { uiState.rtQ = uiState.rtStatus = ""; uiState.rtPage = 1; rerender(); });
    click("rtViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-rtview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.rtView = btn.dataset.rtview; rerender(); }; });
    document.querySelectorAll("[data-rtok]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认退货入库", message: "确认后库存进入可用，并回写 RMA 进度。确认入库吗？", okText: "确认入库", action: "rtok", id: btn.dataset.rtok }; rerender(); }; });

    click("soSearch", () => { uiState.soQ = val("soQ"); uiState.soType = val("soType"); uiState.soStatus = val("soStatus"); uiState.soPage = 1; rerender(); });
    click("soReset", () => { uiState.soQ = uiState.soType = uiState.soStatus = ""; uiState.soPage = 1; rerender(); });
    document.querySelectorAll("[data-sotab]").forEach((btn) => {
      btn.onclick = () => {
        const type = btn.dataset.sotab;
        const route = { B2B: "#/f/WMS-2301", B2D: "#/f/WMS-2302", FBA: "#/f/WMS-2303" }[type];
        if (route && /WMS-23/.test(location.hash || "")) location.hash = route;
        else { uiState.soType = type; uiState.soPage = 1; rerender(); }
      };
    });
    click("soViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    click("soActCancel", () => requestClose(rerender));
    click("soActSave", () => ctx.run(() => {
      const act = uiState.soAct;
      WMS_OPS.salesAdvance(S(), act.type, act.id, { scanned: val("soScan"), weight: val("soWeight") });
      closeForms();
    }, "销售出库状态已更新"));
    document.querySelectorAll("[data-soview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.soView = btn.dataset.soview; rerender(); }; });
    document.querySelectorAll("[data-soadv]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.soAct = { type: btn.dataset.soadv, id: btn.dataset.id, step: btn.dataset.step }; rerender(); }; });

    document.querySelectorAll("[data-pltab]").forEach((btn) => { btn.onclick = () => { uiState.plTab = btn.dataset.pltab; uiState.plPage = 1; rerender(); }; });
    click("plSearch", () => { uiState.plQ = val("plQ"); uiState.plStatus = val("plStatus"); uiState.plPage = 1; rerender(); });
    click("plReset", () => { uiState.plQ = uiState.plStatus = ""; uiState.plPage = 1; rerender(); });
    click("plNew", () => { rememberScroll(); closeForms(); uiState.plForm = true; uiState.form = { bizType: "标准品" }; rerender(); });
    click("plCancel", () => requestClose(rerender));
    click("plSave", () => ctx.run(() => { WMS_OPS.createProdOut(S(), Object.assign({ kind: val("plKind"), sku: val("plSku"), code: val("plCode"), qty: val("plQty"), dest: val("plDest") }, dimForm("pl"))); closeForms(); }, "生产领料单已保存"));
    document.querySelectorAll("[data-plok]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认生产领料出库", message: "确认后会扣减库存，且不可撤销。确认出库吗？", okText: "出库", danger: true, action: "plok", id: btn.dataset.plok }; rerender(); }; });

    click("ooSearch", () => { uiState.ooQ = val("ooQ"); uiState.ooPage = 1; rerender(); });
    click("ooReset", () => { uiState.ooQ = ""; uiState.ooPage = 1; rerender(); });
    click("ooNew", () => { rememberScroll(); closeForms(); uiState.ooForm = true; uiState.form = { bizType: "标准品" }; rerender(); });
    click("ooCancel", () => requestClose(rerender));
    click("ooSave", () => ctx.run(() => { WMS_OPS.createOtherOut(S(), Object.assign({ sku: val("ooSku"), qty: val("ooQty"), reason: val("ooReason") }, dimForm("oo"))); closeForms(); }, "其他出库已完成"));

    click("trSearch", () => { uiState.trQ = val("trQ"); uiState.trStatus = val("trStatus") || ""; uiState.trPage = 1; rerender(); });
    click("trReset", () => { uiState.trQ = uiState.trStatus = ""; uiState.trPage = 1; rerender(); });
    click("trNew", () => { rememberScroll(); closeForms(); uiState.trForm = true; uiState.form = { bizType: "标准品" }; rerender(); });
    click("trCancel", () => requestClose(rerender));
    click("trSave", () => ctx.run(() => { WMS_OPS.createTransfer(S(), val("trTo"), val("trSku"), val("trQty"), dimForm("tr")); closeForms(); }, "调拨单已创建"));
    click("trViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    click("trRecvCancel", () => requestClose(rerender));
    click("trRecvSave", () => ctx.run(() => { WMS_OPS.transferAdvance(S(), uiState.trRecv, val("trCarton"), val("trRecvQty")); closeForms(); }, "调拨入库已完成"));
    document.querySelectorAll("[data-trview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.trView = btn.dataset.trview; rerender(); }; });
    document.querySelectorAll("[data-trout]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认调拨出库", message: "出库后调出仓库存减少，目的仓记入在途。确认出库吗？", okText: "出库", danger: true, action: "trout", id: btn.dataset.trout }; rerender(); }; });
    document.querySelectorAll("[data-trnode]").forEach((btn) => { btn.onclick = () => ctx.run(() => WMS_OPS.transferAdvance(S(), btn.dataset.trnode), "在途节点已更新"); });
    document.querySelectorAll("[data-trin]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.trRecv = btn.dataset.trin; rerender(); }; });

    click("ngSearch", () => { uiState.ngQ = val("ngQ"); uiState.ngStatus = val("ngStatus"); uiState.ngPage = 1; rerender(); });
    click("ngReset", () => { uiState.ngQ = uiState.ngStatus = ""; uiState.ngPage = 1; rerender(); });
    click("ngViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-ngview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.ngView = btn.dataset.ngview; rerender(); }; });
    document.querySelectorAll("[data-ngrtv]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认退供应商", message: "确认后生成供应商退货出库单。确认吗？", okText: "退供应商", action: "ngrtv", id: btn.dataset.ngrtv }; rerender(); }; });
    document.querySelectorAll("[data-ngscrap]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认报废", message: "报废后不可撤销。确认报废吗？", okText: "报废", danger: true, action: "ngscrap", id: btn.dataset.ngscrap }; rerender(); }; });

    click("vrSearch", () => { uiState.vrQ = val("vrQ"); uiState.vrStatus = val("vrStatus"); uiState.vrPage = 1; rerender(); });
    click("vrReset", () => { uiState.vrQ = uiState.vrStatus = ""; uiState.vrPage = 1; rerender(); });
    document.querySelectorAll("[data-vrok]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认供应商退货出库", message: "确认后该退货单完成出库。确认吗？", okText: "出库", danger: true, action: "vrok", id: btn.dataset.vrok }; rerender(); }; });

    const confirmNo = document.querySelector("[data-confirm-no]");
    const confirmYes = document.querySelector("[data-confirm-yes]");
    if (confirmNo) confirmNo.onclick = () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); };
    if (confirmYes) confirmYes.onclick = () => {
      if (uiState.discardOpen) { closeForms(); rerender(); restoreScroll(); return; }
      const job = uiState.confirm;
      uiState.confirm = null;
      if (!job) { rerender(); return; }
      ctx.run(() => {
        if (job.action === "fgok") WMS_OPS.confirmFgIn(S(), job.id);
        if (job.action === "rtok") WMS_RMA.completeInbound(S(), job.id);
        if (job.action === "plok") WMS_OPS.shipProdOut(S(), job.id);
        if (job.action === "trout") WMS_OPS.transferAdvance(S(), job.id);
        if (job.action === "ngrtv") WMS_OPS.handleDefect(S(), job.id, "退供应商");
        if (job.action === "ngscrap") WMS_OPS.handleDefect(S(), job.id, "报废");
        if (job.action === "vrok") WMS_OPS.shipSupplierReturn(S(), job.id);
        closeForms();
      }, "操作已完成");
    };

    ["fg", "po", "pl", "oo", "tr"].forEach((prefix) => {
      const biz = document.getElementById(prefix + "Biz");
      const cust = document.getElementById(prefix + "Cust");
      const sync = () => { uiState.form = dimForm(prefix); rerender(); };
      if (biz) biz.onchange = sync;
      if (cust) cust.onchange = sync;
    });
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
    window.WMS_FLOW_MODAL_RENDER = ctx.render;
    if (!window.WMS_FLOW_MODAL_ESC) {
      window.WMS_FLOW_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!/^#\/f\/WMS-05|^#\/f\/WMS-082|^#\/f\/WMS-09|^#\/f\/WMS-100[34]|^#\/f\/WMS-13|^#\/f\/WMS-22|^#\/f\/WMS-23|^#\/f\/WMS-24|^#\/f\/WMS-2601/.test(location.hash || "")) return;
        if (!document.querySelector(".modal-mask")) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false;
          uiState.confirm = null;
          if (window.WMS_FLOW_MODAL_RENDER) window.WMS_FLOW_MODAL_RENDER();
          return;
        }
        if (editableOpen() && formDirty()) uiState.formStash = kit().stashModal();
        if (detailOpen()) {
          closeForms();
          if (window.WMS_FLOW_MODAL_RENDER) window.WMS_FLOW_MODAL_RENDER();
          restoreScroll();
          return;
        }
        requestClose(() => { if (window.WMS_FLOW_MODAL_RENDER) window.WMS_FLOW_MODAL_RENDER(); });
      });
    }
  }

  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, {
    "#/f/WMS-0501": purchasePage,
    "#/f/WMS-0506": fgPage,
    "#/f/WMS-0507": returnPage,
    "#/f/WMS-0820": salesPage,
    "#/f/WMS-0821": prodPage,
    "#/f/WMS-0822": otherOutPage,
    "#/f/WMS-0901": transferListPage,
    "#/f/WMS-0902": transferOutPage,
    "#/f/WMS-0903": transferTransitPage,
    "#/f/WMS-0904": transferInPage,
    "#/f/WMS-1003": defectPage,
    "#/f/WMS-2601": defectPage,
    "#/f/WMS-1004": supplierPage,
    "#/f/WMS-2201": purchasePage,
    "#/f/WMS-2202": purchasePage,
    "#/f/WMS-2203": purchasePage,
    "#/f/WMS-2204": purchasePage,
    "#/f/WMS-2205": purchasePage,
    "#/f/WMS-2301": salesPage,
    "#/f/WMS-2302": salesPage,
    "#/f/WMS-2303": salesPage,
    "#/f/WMS-2304": prodPage,
    "#/f/WMS-2305": prodPage,
    "#/f/WMS-2306": prodPage,
    "#/f/WMS-1301": () => reportPage("WMS-1301"),
    "#/f/WMS-1302": () => reportPage("WMS-1302"),
    "#/f/WMS-1303": () => reportPage("WMS-1303"),
    "#/f/WMS-1304": () => reportPage("WMS-1304"),
    "#/f/WMS-1305": () => reportPage("WMS-1305")
  });
  window.WMS_FLOW_BIND = bind;
  window.WMS_FLOW_RESET = closeForms;
})();
