(function () {
  const uiState = {
    q: "", status: "", page: 1, view: "", form: null, tab: "scrap",
    qs: "", qst: "", qp: 1,
    cs: "", cst: "", cp: 1,
    is: "", ist: "", ip: 1,
    ss: "", sst: "", sp: 1,
    fs: "", fst: "", fp: 1, feeTab: "fee",
    confirm: null, discardOpen: false, formSnap: "", modalScroll: 0, formStash: null
  };
  const PAGE = 8;

  function ui() { return window.WMS_UI; }
  function S() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function kit() { return window.WMS_KIT; }
  function feat(id) { return WMS_FEATURES.find((x) => x.id === id); }
  function head(id, body) { return ui().layout(feat(id).name, "", body); }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function whName(code) { const w = S().warehouses.find((x) => x.code === code); return w ? w.name : code; }
  function fmt(t) { return t ? String(t).replace("T", " ").slice(0, 19) : "—"; }
  function tag(text, kind) { return `<span class="tag ${kind || ""}">${esc(text)}</span>`; }
  function statusTag(status) {
    const map = { 已完成: "ok", 已支付: "ok", 已关闭: "ok", 已入箱: "info", 暂存中: "info", 待签收: "warn", 待清点: "warn", 处理中: "info", 待检测: "warn", 待入库: "warn", 待清箱: "warn", 待回收签收: "warn", 待处理: "warn", 待支付: "warn" };
    return tag(status || "—", map[status] || "");
  }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(kind, info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-rpage="${kind}" data-dir="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-rpage="${kind}" data-dir="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function field(id, label, value, req, extra) {
    return `<label><span class="lbl">${label}${req ? '<span class="req">*</span>' : ""}</span><input id="${id}" value="${esc(value ?? "")}" ${extra || ""} /></label>`;
  }
  function select(id, label, value, options, req) {
    return `<label><span class="lbl">${label}${req ? '<span class="req">*</span>' : ""}</span><select id="${id}">${options.map((o) => {
      const v = typeof o === "string" ? o : o.value;
      const t = typeof o === "string" ? o : o.label;
      return `<option value="${esc(v)}" ${String(value) === String(v) ? "selected" : ""}>${esc(t)}</option>`;
    }).join("")}</select></label>`;
  }
  function kvItem(label, value) {
    return `<div><span>${esc(label)}</span><b>${value == null || value === "" ? "—" : value}</b></div>`;
  }
  function linkBtn(label, attrs, bad) {
    return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` };
  }
  function rememberScroll() { uiState.modalScroll = window.scrollY || 0; }
  function restoreScroll() { window.scrollTo(0, uiState.modalScroll || 0); }
  function pageModals(extra) {
    return `${extra || ""}${uiState.discardOpen ? kit().confirmModal({ title: "放弃未保存内容", message: "当前填写内容尚未保存。关闭后这些修改将丢失，且无法恢复。", okText: "放弃修改", danger: true }) : ""}${uiState.confirm ? kit().confirmModal(uiState.confirm) : ""}`;
  }
  function closeForms() {
    uiState.view = ""; uiState.form = null; uiState.confirm = null; uiState.discardOpen = false; uiState.formSnap = ""; uiState.formStash = null;
    document.body.classList.remove("modal-open");
  }
  function editableOpen() { return !!uiState.form; }
  function detailOpen() { return !!uiState.view && !uiState.form; }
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
  function rmaOpts() {
    return (S().rmas || []).map((r) => ({ value: r.id, label: r.id + " / " + r.customer }));
  }
  function readPhoto(input, cb) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsDataURL(file);
  }
  function steps(stage) {
    return `<div class="rma-steps">${["签收", "清点", "仓库处理", "完成"].map((name) => `<span class="${stage === name ? "on" : ""}">${name}</span>`).join("")}</div>`;
  }
  function relatedTable(title, headers, rows) {
    return `<div class="modal-section"><h3>${title}</h3>${rows.length ? ui().table(headers, rows) : `<p class="muted">暂无${title}</p>`}</div>`;
  }

  function rmaPage() {
    const s = S();
    WMS_RMA.ensure(s);
    WMS_RMA.refreshAll(s);
    const list = (s.rmas || []).filter((r) => {
      if (uiState.q && !(r.id + r.cimNo + r.customer).includes(uiState.q)) return false;
      if (uiState.status && r.status !== uiState.status) return false;
      return true;
    });
    const info = pageSlice(list, uiState.page);
    uiState.page = info.page;
    const view = uiState.view ? (s.rmas || []).find((r) => r.id === uiState.view) : null;
    const rowsSum = view ? WMS_RMA.summary(s, view) : [];
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "detail", title: "RMA 主单详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("RMA 单号", esc(view.id))}${kvItem("CIM 原始单号", esc(view.cimNo))}${kvItem("客户", esc(view.customer))}
        ${kvItem("客户编码", esc(view.customerCode))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("RMA 计划", view.rmaPlan ? "是" : "否")}
        ${kvItem("处理方式", esc(view.handleType))}${kvItem("状态", statusTag(view.status))}${kvItem("创建时间", esc(fmt(view.createdAt)))}
      </div></div>
      <div class="modal-section"><h3>业务进度</h3>${steps(view.stage)}</div>
      <div class="modal-section"><h3>SKU 申请明细</h3>${ui().table(["SKU", "申请", "实收", "已清点", "待清点", "未拆封", "拆封", "非公司", "已检测", "良品", "不良", "已入库"], rowsSum.map((r) => `<tr><td>${esc(r.sku)}</td><td class="num">${r.applyQty}</td><td class="num">${r.signed}</td><td class="num">${r.counted}</td><td class="num">${r.remainCount}</td><td class="num">${r.sealed}</td><td class="num">${r.opened}</td><td class="num">${r.foreign}</td><td class="num">${r.inspected}</td><td class="num">${r.good}</td><td class="num">${r.bad}</td><td class="num">${r.inboundQty}</td></tr>`))}</div>
      ${relatedTable("签收单", ["单号", "签收时间", "人员", "数量"], (s.rmaReceipts || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(fmt(d.signedAt))}</td><td>${esc(d.user)}</td><td>${esc((d.lines || []).map((l) => l.sku + "×" + l.recvQty).join("，"))}</td></tr>`))}
      ${relatedTable("清点单", ["单号", "时间", "人员"], (s.rmaCounts || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(fmt(d.countedAt))}</td><td>${esc(d.user)}</td></tr>`))}
      ${relatedTable("检测单", ["单号", "SKU", "状态"], (s.rmaInspects || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.sku)}</td><td>${statusTag(d.status)}</td></tr>`))}
      ${relatedTable("退货入库单", ["单号", "SKU", "商品类型", "客户标", "数量", "状态"], (s.returns || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.sku)}</td><td>${esc(d.bizType || "标准品")}</td><td>${esc(d.custCode || "CS")}</td><td class="num">${d.qty}</td><td>${statusTag(d.status)}</td></tr>`))}
      ${relatedTable("报废单", ["单号", "SKU", "数量", "报废箱", "状态"], (s.rmaScraps || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.sku)}</td><td class="num">${d.qty}</td><td>${esc(d.binId)}</td><td>${statusTag(d.status)}</td></tr>`))}
      ${relatedTable("清箱单", ["单号", "报废箱", "状态"], (s.scrapClears || []).filter((d) => (d.rmaIds || []).includes(view.id)).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.binId)}</td><td>${statusTag(d.status)}</td></tr>`))}
      ${relatedTable("回收签收", ["单号", "报废箱", "时间"], (s.scrapSigns || []).filter((d) => (s.scrapClears || []).some((c) => c.id === d.clearId && (c.rmaIds || []).includes(view.id))).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.binId)}</td><td>${esc(fmt(d.signedAt))}</td></tr>`))}
      ${relatedTable("费用账单", ["单号", "金额", "支付", "状态"], (s.rmaFees || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(d.id)}</td><td class="num">${d.amount || 0}</td><td>${statusTag(d.payStatus)}</td><td>${statusTag(d.status)}</td></tr>`))}
      ${relatedTable("操作记录", ["时间", "人员", "动作", "单据"], (s.rmaLogs || []).filter((d) => d.rmaId === view.id).map((d) => `<tr><td>${esc(fmt(d.time))}</td><td>${esc(d.user)}</td><td>${esc(d.action)}</td><td>${esc(d.docId)}</td></tr>`))}`,
      footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>`
    }) : "";
    const form = uiState.form && uiState.form.kind === "cim" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "接收 CIM 推单",
      body: `<div class="form-grid">${field("cimNo", "CIM 原始单号", "CIM-RMA-1005", true)}${field("cimCust", "客户名称", "Nordic Cell", true)}${field("cimCode", "客户编码", "C-NORDIC", true)}
        ${select("cimWh", "所属仓库", S().currentWh, S().warehouses.map((w) => ({ value: w.code, label: w.name })), true)}
        ${select("cimPlan", "是否参加 RMA 计划", "是", ["是", "否"], true)}${select("cimType", "处理方式", "退货退款", ["退货", "换货", "退货退款"], true)}
        ${select("cimSku", "申请 SKU", "CS-18650-3000", S().products.map((p) => p.sku), true)}${field("cimQty", "申请数量", "2", true)}${select("cimBiz", "商品类型", "标准品", ["标准品", "OEM"], true)}</div>
        <p class="muted">参加计划时处理方式记为退货；未参加计划时按 CIM 记录换货或退货退款。SKU 和申请数量与 CIM 保持一致。</p>`,
      footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="cimSave">保存</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td>${esc(r.id)}</td><td>${esc(r.cimNo)}</td><td>${esc(r.customer)}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.handleType)}</td>
      <td class="num">${r.applyQty}</td><td class="num">${r.signedQty || 0}</td><td class="num">${r.countedQty || 0}</td><td class="num">${r.remainQty || 0}</td>
      <td>${esc(r.stage)}</td><td>${statusTag(r.status)}</td><td>${esc(fmt(r.createdAt))}</td>
      <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)])}</td></tr>`);
    return head("WMS-1501", `<div class="list-card">
      <div class="filters"><input id="rmaQ" placeholder="RMA / CIM / 客户" value="${esc(uiState.q)}" />
        <select id="rmaStatus"><option value="">全部状态</option>${["待签收", "待清点", "处理中", "已完成"].map((x) => `<option ${uiState.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="rmaSearch">查询</button><button type="button" class="btn secondary" id="rmaReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="cimNew">接收 CIM 推单</button></div>
      <div class="table-wrap"><table><thead><tr>${["RMA 单号", "CIM 单号", "客户", "仓库", "处理方式", "申请", "实收", "已清点", "待清点", "进度", "状态", "创建时间", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="13">${ui().emptyHtml("还没有 RMA 主单", "接收 CIM 推单后在此查看进度。")}</td></tr>`}</tbody></table></div>
      ${pager("rma", info)}</div>${pageModals(form || detail)}`);
  }

  function receiptPage() {
    const s = S();
    const list = (s.rmaReceipts || []).filter((r) => !uiState.qs || (r.id + r.rmaId + r.customer).includes(uiState.qs));
    const info = pageSlice(list, uiState.qp);
    uiState.qp = info.page;
    const view = uiState.view ? (s.rmaReceipts || []).find((r) => r.id === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "签收单详情",
      body: `<div class="kv-grid">${kvItem("签收单号", esc(view.id))}${kvItem("RMA 单号", esc(view.rmaId))}${kvItem("客户", esc(view.customer))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("签收时间", esc(fmt(view.signedAt)))}${kvItem("签收人员", esc(view.user))}${kvItem("备注", esc(view.remark))}</div>
        ${ui().table(["SKU", "实际签收数量"], (view.lines || []).map((l) => `<tr><td>${esc(l.sku)}</td><td class="num">${l.recvQty}</td></tr>`))}`,
      footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>`
    }) : "";
    const pending = (s.rmas || []).filter((r) => r.status !== "已完成");
    const formRma = uiState.form && uiState.form.kind === "sign" ? (s.rmas || []).find((r) => r.id === (uiState.form.rmaId || (pending[0] && pending[0].id))) : null;
    const form = formRma ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "仓库签收",
      body: `<div class="form-grid">${select("qsRma", "RMA 单号", formRma.id, pending.map((r) => ({ value: r.id, label: r.id + " / " + r.customer })), true)}${field("qsRemark", "备注", "", false)}</div>
        <div class="modal-section"><h3>实际签收数量</h3>${ui().table(["SKU", "申请数量", "本次签收"], (formRma.lines || []).map((l) => `<tr><td>${esc(l.sku)}</td><td class="num">${l.applyQty}</td><td><input id="qsQty-${esc(l.sku)}" value="${l.applyQty}" /></td></tr>`))}</div>`,
      footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="qsSave">保存</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.rmaId)}</td><td>${esc(r.customer)}</td><td>${esc(whName(r.wh))}</td><td>${esc((r.lines || []).map((l) => l.sku + "×" + l.recvQty).join("，"))}</td><td>${esc(fmt(r.signedAt))}</td><td>${esc(r.user)}</td>
      <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)])}</td></tr>`);
    return head("WMS-1502", `<div class="list-card">
      <div class="filters"><input id="qsQ" placeholder="签收单 / RMA / 客户" value="${esc(uiState.qs)}" /><button type="button" class="btn" id="qsSearch">查询</button><button type="button" class="btn secondary" id="qsReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="qsNew">新增签收</button></div>
      <div class="table-wrap"><table><thead><tr>${["签收单号", "RMA 单号", "客户", "仓库", "实际签收", "签收时间", "签收人员", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="8">${ui().emptyHtml("还没有签收单", "货物到仓后按 SKU 填写实际签收数量。")}</td></tr>`}</tbody></table></div>
      ${pager("qs", info)}</div>${pageModals(form || detail)}`);
  }

  function countPage() {
    const s = S();
    const list = (s.rmaCounts || []).filter((r) => !uiState.cs || (r.id + r.rmaId).includes(uiState.cs));
    const info = pageSlice(list, uiState.cp);
    uiState.cp = info.page;
    const view = uiState.view ? (s.rmaCounts || []).find((r) => r.id === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "清点单详情",
      body: `<div class="kv-grid">${kvItem("清点单号", esc(view.id))}${kvItem("RMA 单号", esc(view.rmaId))}${kvItem("清点时间", esc(fmt(view.countedAt)))}${kvItem("清点人员", esc(view.user))}${kvItem("备注", esc(view.remark))}</div>
        ${ui().table(["SKU", "未拆封", "拆封", "非公司产品", "照片"], (view.lines || []).map((l) => `<tr><td>${esc(l.sku)}</td><td class="num">${l.sealedQty}</td><td class="num">${l.openedQty}</td><td class="num">${l.foreignQty}</td><td>${(l.foreignPhotos || []).length ? "已上传" : "—"}</td></tr>`))}`,
      footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>`
    }) : "";
    const ready = (s.rmas || []).filter((r) => (r.remainQty || 0) > 0);
    const formRma = uiState.form && uiState.form.kind === "count" ? (s.rmas || []).find((r) => r.id === (uiState.form.rmaId || (ready[0] && ready[0].id))) : null;
    const sum = formRma ? WMS_RMA.summary(s, formRma) : [];
    const form = formRma ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: "分批清点",
      body: `<div class="form-grid">${select("qdRma", "RMA 单号", formRma.id, ready.map((r) => ({ value: r.id, label: r.id })), true)}${field("qdRemark", "清点备注", "", false)}</div>
        <div class="modal-section"><h3>按 SKU 清点</h3>${ui().table(["SKU", "剩余可清点", "未拆封", "拆封", "非公司产品"], sum.map((r) => `<tr><td>${esc(r.sku)}</td><td class="num">${r.remainCount}</td><td><input id="qdSealed-${esc(r.sku)}" value="0" /></td><td><input id="qdOpened-${esc(r.sku)}" value="0" /></td><td><input id="qdForeign-${esc(r.sku)}" value="0" /></td></tr>`))}
        <label class="stack block-gap"><span class="lbl">非公司产品照片<span class="req">*</span></span><input id="qdPhoto" type="file" accept="image/*" /></label>
        <p class="muted">三类数量合计不能超过该 SKU 剩余未清点数量。非公司产品必须上传照片。</p></div>`,
      footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="qdSave">提交清点</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.rmaId)}</td><td>${esc(fmt(r.countedAt))}</td><td>${esc(r.user)}</td><td>${esc((r.lines || []).map((l) => l.sku).join("，"))}</td>
      <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)])}</td></tr>`);
    return head("WMS-1503", `<div class="list-card">
      <div class="filters"><input id="qdQ" placeholder="清点单 / RMA" value="${esc(uiState.cs)}" /><button type="button" class="btn" id="qdSearch">查询</button><button type="button" class="btn secondary" id="qdReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="qdNew">新增清点</button></div>
      <div class="table-wrap"><table><thead><tr>${["清点单号", "RMA 单号", "清点时间", "清点人员", "SKU", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="6">${ui().emptyHtml("还没有清点单", "签收后按 SKU 分批清点。")}</td></tr>`}</tbody></table></div>
      ${pager("qd", info)}</div>${pageModals(form || detail)}`);
  }

  function inspectPage() {
    const s = S();
    const list = (s.rmaInspects || []).filter((r) => {
      if (uiState.is && !(r.id + r.rmaId + r.sku).includes(uiState.is)) return false;
      if (uiState.ist && r.status !== uiState.ist) return false;
      return true;
    });
    const info = pageSlice(list, uiState.ip);
    uiState.ip = info.page;
    const view = uiState.view ? (s.rmaInspects || []).find((r) => r.id === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "检测单详情",
      body: `<div class="kv-grid">${kvItem("检测单号", esc(view.id))}${kvItem("RMA 单号", esc(view.rmaId))}${kvItem("来源清点单", esc(view.countId))}${kvItem("SKU", esc(view.sku))}
        ${kvItem("待检测", String(view.pendingQty || 0))}${kvItem("本次检测", String(view.qty || 0))}${kvItem("良品", String(view.goodQty || 0))}${kvItem("不良", String(view.badQty || 0))}
        ${kvItem("不良原因", esc(view.badReason))}${kvItem("不良处理", esc(view.badAction))}${kvItem("检测人员", esc(view.user))}${kvItem("检测时间", esc(fmt(view.inspectedAt)))}${kvItem("状态", statusTag(view.status))}</div>`,
      footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>`
    }) : "";
    const act = uiState.form && uiState.form.kind === "inspect" ? (s.rmaInspects || []).find((r) => r.id === uiState.form.id) : null;
    const form = act ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "商品检测",
      body: `<div class="form-grid">${field("jcQty", "本次检测数量", String(act.pendingQty || 0), true)}${field("jcGood", "良品数量", String(act.pendingQty || 0), true)}${field("jcBad", "不良品数量", "0", true)}
        ${field("jcReason", "不良原因", "", false)}${select("jcAction", "不良处理", "报废", ["报废", "IQC"], true)}</div>
        <p class="muted">良品数量 + 不良品数量 = 本次检测数量。不良可选择报废入箱，或转入 IQC 不良品管理。</p>`,
      footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="jcSave">提交检测</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.rmaId)}</td><td>${esc(r.countId)}</td><td>${esc(r.sku)}</td><td class="num">${r.pendingQty || 0}</td><td>${statusTag(r.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)].concat(r.status === "待检测" ? [linkBtn("检测", `data-jc="${esc(r.id)}"`)] : []))}</td></tr>`);
    return head("WMS-1504", `<div class="list-card">
      <div class="filters"><input id="jcQ" placeholder="检测单 / RMA / SKU" value="${esc(uiState.is)}" /><select id="jcStatus"><option value="">全部状态</option>${["待检测", "已完成"].map((x) => `<option ${uiState.ist === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="jcSearch">查询</button><button type="button" class="btn secondary" id="jcReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["检测单号", "RMA 单号", "来源清点单", "SKU", "待检测", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="7">${ui().emptyHtml("还没有检测单", "清点出拆封商品后会生成检测任务。")}</td></tr>`}</tbody></table></div>
      ${pager("jc", info)}</div>${pageModals(form || detail)}`);
  }

  function scrapPage() {
    const s = S();
    const tabs = `<div class="list-card"><div class="tabs">
      <button type="button" class="tab ${uiState.tab === "scrap" ? "active" : ""}" data-stab="scrap">报废单</button>
      <button type="button" class="tab ${uiState.tab === "bin" ? "active" : ""}" data-stab="bin">报废箱</button>
      <button type="button" class="tab ${uiState.tab === "clear" ? "active" : ""}" data-stab="clear">清箱单</button>
      <button type="button" class="tab ${uiState.tab === "sign" ? "active" : ""}" data-stab="sign">回收签收</button>
    </div></div>`;
    let body = "";
    if (uiState.tab === "scrap") {
      const list = (s.rmaScraps || []).filter((r) => !uiState.ss || (r.id + r.rmaId + r.sku).includes(uiState.ss));
      const info = pageSlice(list, uiState.sp); uiState.sp = info.page;
      body = `<div class="filters"><input id="bfQ" placeholder="报废单 / RMA / SKU" value="${esc(uiState.ss)}" /><button type="button" class="btn" id="bfSearch">查询</button><button type="button" class="btn secondary" id="bfReset">重置</button></div>
        <div class="table-wrap"><table><thead><tr>${["报废单号", "RMA 单号", "来源检测单", "SKU", "数量", "不良原因", "仓库", "报废箱", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.rmaId)}</td><td>${esc(r.inspectId)}</td><td>${esc(r.sku)}</td><td class="num">${r.qty}</td><td>${esc(r.reason)}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.binId)}</td><td>${statusTag(r.status)}</td><td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)])}</td></tr>`).join("") || `<tr><td colspan="10">${ui().emptyHtml("还没有报废单", "检测不良选择报废后生成。")}</td></tr>`}</tbody></table></div>${pager("bf", info)}`;
    } else if (uiState.tab === "bin") {
      const list = s.scrapBins || [];
      const info = pageSlice(list, uiState.sp); uiState.sp = info.page;
      body = `<div class="table-wrap"><table><thead><tr>${["报废箱号", "仓库", "状态", "箱内数量", "关联 RMA", "创建时间", "封箱时间", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(whName(r.wh))}</td><td>${statusTag(r.status)}</td><td class="num">${r.qty}</td><td class="num">${r.rmaCount}</td><td>${esc(fmt(r.createdAt))}</td><td>${esc(fmt(r.sealedAt))}</td>
          <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)].concat(r.status === "暂存中" ? [linkBtn("封箱", `data-binseal="${esc(r.id)}"`)] : []))}</td></tr>`).join("") || `<tr><td colspan="8">${ui().emptyHtml("还没有报废箱", "不良品选择报废后进入当前仓暂存箱。")}</td></tr>`}</tbody></table></div>${pager("bin", info)}`;
    } else if (uiState.tab === "clear") {
      const list = s.scrapClears || [];
      const info = pageSlice(list, uiState.sp); uiState.sp = info.page;
      body = `<div class="table-wrap"><table><thead><tr>${["清箱单号", "报废箱", "仓库", "回收公司", "关联 RMA", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.binId)}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.recycler || "—")}</td><td>${esc((r.rmaIds || []).join("，"))}</td><td>${statusTag(r.status)}</td>
          <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)].concat(r.status === "待清箱" ? [linkBtn("登记回收公司", `data-clear="${esc(r.id)}"`)] : r.status === "待回收签收" ? [linkBtn("回收签收", `data-rsign="${esc(r.id)}"`)] : []))}</td></tr>`).join("") || `<tr><td colspan="7">${ui().emptyHtml("还没有清箱单", "报废箱封箱后生成清箱任务。")}</td></tr>`}</tbody></table></div>${pager("qx", info)}`;
    } else {
      const list = s.scrapSigns || [];
      const info = pageSlice(list, uiState.sp); uiState.sp = info.page;
      body = `<div class="table-wrap"><table><thead><tr>${["签收单号", "清箱单", "报废箱", "签收时间", "人员", "状态"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.clearId)}</td><td>${esc(r.binId)}</td><td>${esc(fmt(r.signedAt))}</td><td>${esc(r.user)}</td><td>${statusTag(r.status)}</td></tr>`).join("") || `<tr><td colspan="6">${ui().emptyHtml("还没有回收签收", "回收公司接收后上传签收照片。")}</td></tr>`}</tbody></table></div>${pager("hs", info)}`;
    }
    const viewId = uiState.view;
    let detail = "";
    if (viewId) {
      const scrap = (s.rmaScraps || []).find((x) => x.id === viewId);
      const bin = (s.scrapBins || []).find((x) => x.id === viewId);
      const clear = (s.scrapClears || []).find((x) => x.id === viewId);
      if (scrap) detail = kit().modal({ maskId: "appModalMask", size: "detail", kind: "detail", title: "报废单详情", body: `<div class="kv-grid">${kvItem("报废单号", esc(scrap.id))}${kvItem("RMA 单号", esc(scrap.rmaId))}${kvItem("检测单", esc(scrap.inspectId))}${kvItem("SKU", esc(scrap.sku))}${kvItem("数量", String(scrap.qty))}${kvItem("原因", esc(scrap.reason))}${kvItem("报废箱", esc(scrap.binId))}${kvItem("状态", statusTag(scrap.status))}</div>`, footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>` });
      if (bin) detail = kit().modal({ maskId: "appModalMask", size: "detail", kind: "detail", title: "报废箱详情", body: `<div class="kv-grid">${kvItem("报废箱号", esc(bin.id))}${kvItem("仓库", esc(whName(bin.wh)))}${kvItem("状态", statusTag(bin.status))}${kvItem("数量", String(bin.qty))}${kvItem("关联 RMA", String(bin.rmaCount))}</div>${ui().table(["报废单", "RMA", "SKU", "数量"], (s.rmaScraps || []).filter((d) => d.binId === bin.id).map((d) => `<tr><td>${esc(d.id)}</td><td>${esc(d.rmaId)}</td><td>${esc(d.sku)}</td><td class="num">${d.qty}</td></tr>`))}`, footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>` });
      if (clear) detail = kit().modal({ maskId: "appModalMask", size: "detail", kind: "detail", title: "清箱单详情", body: `<div class="kv-grid">${kvItem("清箱单号", esc(clear.id))}${kvItem("报废箱", esc(clear.binId))}${kvItem("回收公司", esc(clear.recycler))}${kvItem("状态", statusTag(clear.status))}</div>${ui().table(["RMA", "SKU", "数量"], (clear.summary || []).map((d) => `<tr><td>${esc(d.rmaId)}</td><td>${esc(d.sku)}</td><td class="num">${d.qty}</td></tr>`))}`, footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>` });
    }
    const clearForm = uiState.form && uiState.form.kind === "clear" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "登记回收公司",
      body: `<div class="form-grid">${field("qxRecycler", "回收公司", "绿源回收", true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="qxSave">保存</button>`
    }) : "";
    const signForm = uiState.form && uiState.form.kind === "rsign" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "回收签收",
      body: `<label class="stack"><span class="lbl">签收照片<span class="req">*</span></span><input id="hsPhoto" type="file" accept="image/*" /></label>`,
      footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="hsSave">确认签收</button>`
    }) : "";
    return head("WMS-1505", `${tabs}<div class="list-card block-gap">${body}</div>${pageModals(clearForm || signForm || detail)}`);
  }

  function feePage() {
    const s = S();
    const tabs = `<div class="list-card"><div class="tabs">
      <button type="button" class="tab ${uiState.feeTab === "fee" ? "active" : ""}" data-ftab="fee">费用账单</button>
      <button type="button" class="tab ${uiState.feeTab === "ar" ? "active" : ""}" data-ftab="ar">客户应收</button>
    </div></div>`;
    let body = "";
    if (uiState.feeTab === "fee") {
      const list = (s.rmaFees || []).filter((r) => !uiState.fs || (r.id + r.rmaId + r.customer).includes(uiState.fs));
      const info = pageSlice(list, uiState.fp); uiState.fp = info.page;
      body = `<div class="filters"><input id="fyQ" placeholder="费用单 / RMA / 客户" value="${esc(uiState.fs)}" /><button type="button" class="btn" id="fySearch">查询</button><button type="button" class="btn secondary" id="fyReset">重置</button></div>
        <div class="table-wrap"><table><thead><tr>${["费用单号", "RMA 单号", "客户", "商品", "数量", "费用", "支付状态", "处理结果", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.rmaId)}</td><td>${esc(r.customer)}</td><td>${esc(r.skuOrDesc)}</td><td class="num">${r.qty}</td><td class="num">${r.amount || 0}</td><td>${statusTag(r.payStatus)}</td><td>${esc(r.result || "—")}</td><td>${statusTag(r.status)}</td>
          <td>${kit().ops([linkBtn("详情", `data-rmaview="${esc(r.id)}"`)].concat(r.status !== "已完成" ? [linkBtn(!r.voucher ? "登记费用" : r.payStatus !== "已支付" ? "登记支付" : "选择处理", `data-fee="${esc(r.id)}"`)] : []))}</td></tr>`).join("") || `<tr><td colspan="10">${ui().emptyHtml("还没有费用账单", "清点出非公司产品后生成。")}</td></tr>`}</tbody></table></div>${pager("fy", info)}`;
    } else {
      const list = s.receivables || [];
      const info = pageSlice(list, uiState.fp); uiState.fp = info.page;
      body = `<div class="table-wrap"><table><thead><tr>${["应收单号", "费用单号", "RMA 单号", "客户", "金额", "状态", "支付时间"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${info.rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.feeId)}</td><td>${esc(r.rmaId)}</td><td>${esc(r.customer)}</td><td class="num">${r.amount || 0}</td><td>${statusTag(r.status)}</td><td>${esc(fmt(r.paidAt))}</td></tr>`).join("") || `<tr><td colspan="7">${ui().emptyHtml("还没有客户应收", "费用账单生成后同步应收。")}</td></tr>`}</tbody></table></div>${pager("ys", info)}`;
    }
    const view = uiState.view ? (s.rmaFees || []).find((x) => x.id === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "费用账单详情",
      body: `<div class="kv-grid">${kvItem("费用单号", esc(view.id))}${kvItem("RMA 单号", esc(view.rmaId))}${kvItem("来源清点单", esc(view.countId))}${kvItem("客户", esc(view.customer))}${kvItem("商品", esc(view.skuOrDesc))}${kvItem("数量", String(view.qty))}${kvItem("费用", String(view.amount || 0))}${kvItem("支付状态", statusTag(view.payStatus))}${kvItem("处理方式", esc(view.disposeType))}${kvItem("处理结果", esc(view.result))}${kvItem("应收单", esc(view.receivableId))}</div>`,
      footer: `<button type="button" class="btn secondary" id="rmaViewClose">关闭</button>`
    }) : "";
    const fee = uiState.form && uiState.form.kind === "fee" ? (s.rmaFees || []).find((x) => x.id === uiState.form.id) : null;
    let form = "";
    if (fee && !fee.voucher) {
      form = kit().modal({ maskId: "appModalMask", size: "form", kind: "form", title: "登记费用", body: `<div class="form-grid">${field("fyAmt", "垃圾处理费用", "30", true)}</div><label class="stack"><span class="lbl">费用凭证<span class="req">*</span></span><input id="fyFile" type="file" accept="image/*" /></label>`, footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="fySave">保存</button>` });
    } else if (fee && fee.payStatus !== "已支付") {
      form = kit().modal({ maskId: "appModalMask", size: "form", kind: "form", title: "登记客户支付", body: `<p>确认客户已支付 ${esc(fee.amount)} 后，应收状态变为已支付。</p>`, footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="fyPay">确认支付</button>` });
    } else if (fee) {
      form = kit().modal({ maskId: "appModalMask", size: "form", kind: "form", title: "选择商品处理方式", body: `<div class="form-grid">${select("fyDisp", "后续处理方式", "丢弃", ["丢弃", "寄回客户"], true)}</div><p class="muted">寄回客户时复用现有出库能力生成出库任务。</p>`, footer: `<button type="button" class="btn secondary" id="rmaFormCancel">取消</button><button type="button" class="btn" id="fyDispSave">确认处理</button>` });
    }
    return head("WMS-1506", `${tabs}<div class="list-card block-gap">${body}</div>${pageModals(form || detail)}`);
  }

  function bind(ctx) {
    if (!/^#\/f\/WMS-15/.test(location.hash || "")) return;
    const rerender = () => ctx.render();
    const click = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    document.querySelectorAll("[data-rpage]").forEach((btn) => {
      btn.onclick = () => {
        const map = { rma: "page", qs: "qp", qd: "cp", jc: "ip", bf: "sp", bin: "sp", qx: "sp", hs: "sp", fy: "fp", ys: "fp" };
        uiState[map[btn.dataset.rpage]] += Number(btn.dataset.dir);
        rerender();
      };
    });
    click("rmaSearch", () => { uiState.q = val("rmaQ"); uiState.status = val("rmaStatus"); uiState.page = 1; rerender(); });
    click("rmaReset", () => { uiState.q = uiState.status = ""; uiState.page = 1; rerender(); });
    click("cimNew", () => { rememberScroll(); closeForms(); uiState.form = { kind: "cim" }; rerender(); });
    click("cimSave", () => ctx.run(() => { WMS_RMA.pushCim(S(), { cimNo: val("cimNo"), customer: val("cimCust"), customerCode: val("cimCode"), wh: val("cimWh"), rmaPlan: val("cimPlan") === "是", handleType: val("cimType"), sku: val("cimSku"), applyQty: val("cimQty"), bizType: val("cimBiz"), custCode: val("cimBiz") === "OEM" ? val("cimCode") : "CS" }); closeForms(); }, "CIM 推单已接收"));
    click("qsSearch", () => { uiState.qs = val("qsQ"); uiState.qp = 1; rerender(); });
    click("qsReset", () => { uiState.qs = ""; uiState.qp = 1; rerender(); });
    click("qsNew", () => { rememberScroll(); closeForms(); uiState.form = { kind: "sign" }; rerender(); });
    const qsRma = document.getElementById("qsRma");
    if (qsRma) qsRma.onchange = () => { uiState.form = { kind: "sign", rmaId: qsRma.value }; rerender(); };
    click("qsSave", () => ctx.run(() => {
      const rma = (S().rmas || []).find((r) => r.id === val("qsRma"));
      WMS_RMA.sign(S(), { rmaId: rma.id, remark: val("qsRemark"), lines: (rma.lines || []).map((l) => ({ sku: l.sku, recvQty: val("qsQty-" + l.sku) })) });
      closeForms();
    }, "签收单已生成"));
    click("qdSearch", () => { uiState.cs = val("qdQ"); uiState.cp = 1; rerender(); });
    click("qdReset", () => { uiState.cs = ""; uiState.cp = 1; rerender(); });
    click("qdNew", () => { rememberScroll(); closeForms(); uiState.form = { kind: "count", photo: "" }; rerender(); });
    const qdRma = document.getElementById("qdRma");
    if (qdRma) qdRma.onchange = () => { uiState.form = { kind: "count", rmaId: qdRma.value, photo: uiState.form && uiState.form.photo }; rerender(); };
    const qdPhoto = document.getElementById("qdPhoto");
    if (qdPhoto) qdPhoto.onchange = () => readPhoto(qdPhoto, (photo) => { uiState.form.photo = photo; });
    click("qdSave", () => ctx.run(() => {
      const rma = (S().rmas || []).find((r) => r.id === val("qdRma"));
      const photo = (uiState.form && uiState.form.photo) || "";
      const file = document.getElementById("qdPhoto");
      const shot = photo || (file && file.files && file.files[0] ? WMS_RMA.PHOTO : "");
      WMS_RMA.count(S(), { rmaId: rma.id, remark: val("qdRemark"), lines: (rma.lines || []).map((l) => ({ sku: l.sku, sealedQty: val("qdSealed-" + l.sku), openedQty: val("qdOpened-" + l.sku), foreignQty: val("qdForeign-" + l.sku), foreignPhotos: Number(val("qdForeign-" + l.sku)) > 0 ? (shot ? [shot] : []) : [] })) });
      closeForms();
    }, "清点单已提交"));
    click("jcSearch", () => { uiState.is = val("jcQ"); uiState.ist = val("jcStatus"); uiState.ip = 1; rerender(); });
    click("jcReset", () => { uiState.is = uiState.ist = ""; uiState.ip = 1; rerender(); });
    click("jcSave", () => ctx.run(() => { WMS_RMA.inspect(S(), { id: uiState.form.id, qty: val("jcQty"), goodQty: val("jcGood"), badQty: val("jcBad"), badReason: val("jcReason"), badAction: val("jcAction") }); closeForms(); }, "检测结果已提交"));
    document.querySelectorAll("[data-jc]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "inspect", id: btn.dataset.jc }; rerender(); }; });
    document.querySelectorAll("[data-stab]").forEach((btn) => { btn.onclick = () => { uiState.tab = btn.dataset.stab; uiState.sp = 1; rerender(); }; });
    click("bfSearch", () => { uiState.ss = val("bfQ"); uiState.sp = 1; rerender(); });
    click("bfReset", () => { uiState.ss = ""; uiState.sp = 1; rerender(); });
    document.querySelectorAll("[data-binseal]").forEach((btn) => { btn.onclick = () => { rememberScroll(); uiState.confirm = { title: "确认封箱", message: "封箱后该报废箱停止接收新的不良品，并生成清箱任务。确认封箱吗？", okText: "封箱", action: "binseal", id: btn.dataset.binseal }; rerender(); }; });
    document.querySelectorAll("[data-clear]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "clear", id: btn.dataset.clear }; rerender(); }; });
    click("qxSave", () => ctx.run(() => { WMS_RMA.clearBin(S(), { id: uiState.form.id, recycler: val("qxRecycler") }); closeForms(); }, "清箱单已更新"));
    document.querySelectorAll("[data-rsign]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "rsign", id: btn.dataset.rsign, photo: "" }; rerender(); }; });
    const hsPhoto = document.getElementById("hsPhoto");
    if (hsPhoto) hsPhoto.onchange = () => readPhoto(hsPhoto, (photo) => { uiState.form.photo = photo; });
    click("hsSave", () => ctx.run(() => {
      const file = document.getElementById("hsPhoto");
      const photo = uiState.form.photo || (file && file.files && file.files[0] ? WMS_RMA.PHOTO : "");
      WMS_RMA.signRecycle(S(), { clearId: uiState.form.id, photos: photo ? [photo] : [] });
      closeForms();
    }, "回收签收已完成"));
    document.querySelectorAll("[data-ftab]").forEach((btn) => { btn.onclick = () => { uiState.feeTab = btn.dataset.ftab; uiState.fp = 1; rerender(); }; });
    click("fySearch", () => { uiState.fs = val("fyQ"); uiState.fp = 1; rerender(); });
    click("fyReset", () => { uiState.fs = ""; uiState.fp = 1; rerender(); });
    document.querySelectorAll("[data-fee]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "fee", id: btn.dataset.fee, voucher: "" }; rerender(); }; });
    const fyFile = document.getElementById("fyFile");
    if (fyFile) fyFile.onchange = () => readPhoto(fyFile, (voucher) => { uiState.form.voucher = voucher; });
    click("fySave", () => ctx.run(() => {
      const file = document.getElementById("fyFile");
      const voucher = uiState.form.voucher || (file && file.files && file.files[0] ? WMS_RMA.PHOTO : "");
      WMS_RMA.saveFee(S(), { id: uiState.form.id, amount: val("fyAmt"), voucher });
      closeForms();
    }, "费用已登记"));
    click("fyPay", () => ctx.run(() => { WMS_RMA.payFee(S(), { id: uiState.form.id }); closeForms(); }, "客户支付已登记"));
    click("fyDispSave", () => ctx.run(() => { WMS_RMA.disposeFee(S(), { id: uiState.form.id, disposeType: val("fyDisp") }); closeForms(); }, "费用商品已处理"));
    click("rmaFormCancel", () => requestClose(rerender));
    click("rmaViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    document.querySelectorAll("[data-rmaview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.view = btn.dataset.rmaview; rerender(); }; });
    const confirmNo = document.querySelector("[data-confirm-no]");
    const confirmYes = document.querySelector("[data-confirm-yes]");
    if (confirmNo) confirmNo.onclick = () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); };
    if (confirmYes) confirmYes.onclick = () => {
      if (uiState.discardOpen) { closeForms(); rerender(); restoreScroll(); return; }
      const job = uiState.confirm;
      uiState.confirm = null;
      if (!job) { rerender(); return; }
      ctx.run(() => { if (job.action === "binseal") WMS_RMA.sealBin(S(), job.id); closeForms(); }, "报废箱已封箱");
    };
    if (uiState.formStash) kit().restoreModal(uiState.formStash);
    kit().bindOpsMore();
    kit().bindModal({
      maskId: "appModalMask",
      kind: detailOpen() ? "detail" : "form",
      onClose: () => { if (detailOpen()) { closeForms(); rerender(); restoreScroll(); } else requestClose(rerender); },
      onMask: () => requestClose(rerender)
    });
    kit().bindModal({ maskId: "confirmModalMask", kind: "confirm", onClose: () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); } });
    kit().syncOpen();
    if (editableOpen() && !uiState.formSnap && !uiState.discardOpen) uiState.formSnap = kit().snapshot();
    if (document.querySelector(".modal-mask")) restoreScroll();
    window.WMS_RMA_MODAL_RENDER = ctx.render;
    if (!window.WMS_RMA_MODAL_ESC) {
      window.WMS_RMA_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!/^#\/f\/WMS-15/.test(location.hash || "")) return;
        if (!document.querySelector(".modal-mask")) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false; uiState.confirm = null;
          if (window.WMS_RMA_MODAL_RENDER) window.WMS_RMA_MODAL_RENDER();
          return;
        }
        if (editableOpen() && formDirty()) uiState.formStash = kit().stashModal();
        if (detailOpen()) { closeForms(); if (window.WMS_RMA_MODAL_RENDER) window.WMS_RMA_MODAL_RENDER(); restoreScroll(); return; }
        requestClose(() => { if (window.WMS_RMA_MODAL_RENDER) window.WMS_RMA_MODAL_RENDER(); });
      });
    }
  }

  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, {
    "#/f/WMS-1501": rmaPage,
    "#/f/WMS-1502": receiptPage,
    "#/f/WMS-1503": countPage,
    "#/f/WMS-1504": inspectPage,
    "#/f/WMS-1505": scrapPage,
    "#/f/WMS-1506": feePage
  });
  window.WMS_RMA_BIND = bind;
  window.WMS_RMA_RESET = closeForms;
})();
