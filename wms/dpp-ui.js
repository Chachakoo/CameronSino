(function () {
  const uiState = {
    q: "", status: "", page: 1, view: "", form: null, confirm: null, discardOpen: false,
    formSnap: "", formStash: null, modalScroll: 0, pick: [], sim: null, checkResult: ""
  };
  const PAGE = 8;
  const HASH = {
    "WMS-1201": "pool",
    "WMS-1202": "block",
    "WMS-1203": "bind",
    "WMS-1204": "event",
    "WMS-1205": "task"
  };

  function ui() { return window.WMS_UI; }
  function S() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function kit() { return window.WMS_KIT; }
  function feat(id) { return (window.WMS_FEATURES || []).find((x) => x.id === id); }
  function head(id, body) { return ui().layout(window.WMS_TITLE ? window.WMS_TITLE(id) : feat(id).name, "", body); }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function currentId() {
    const hash = location.hash || "";
    return hash.indexOf("#/f/") === 0 ? hash.slice(4) : "";
  }
  function ensure() {
    const s = S();
    if (window.WMS_OPS && WMS_OPS.ensureDpp) WMS_OPS.ensureDpp(s);
    return s;
  }
  function whName(code) {
    const w = S().warehouses.find((x) => x.code === code);
    return w ? w.name : (code || "—");
  }
  function tag(text, kind) { return `<span class="tag ${kind || ""}">${esc(text)}</span>`; }
  function statusTag(status) {
    const map = { 已完成: "ok", 已绑定: "ok", 已出库: "ok", 已通过: "ok", 已回写: "ok", 已打印: "info", 进行中: "warn", 待打印: "warn", 待绑定: "warn", 待处理: "warn", 待重试: "warn", 未使用: "", 已拦截: "bad", 作废: "bad", 报废: "bad", 退回: "warn" };
    return tag(status || "—", map[status] || "");
  }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-dpage="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-dpage="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function kvItem(label, value) {
    return `<div><span>${esc(label)}</span><b>${value == null || value === "" ? "—" : value}</b></div>`;
  }
  function linkBtn(label, attrs, bad) {
    return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` };
  }
  function rememberScroll() { uiState.modalScroll = window.WMS_UI && WMS_UI.pageScrollY ? WMS_UI.pageScrollY() : 0; }
  function restoreScroll() { const y = uiState.modalScroll || 0; if (window.WMS_UI && WMS_UI.pageScrollTo) WMS_UI.pageScrollTo(y); }
  function download(name, rows) {
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    a.click();
  }
  function closeForms() {
    uiState.view = ""; uiState.form = null; uiState.confirm = null; uiState.discardOpen = false;
    uiState.formSnap = ""; uiState.formStash = null; uiState.sim = null; uiState.checkResult = "";
    document.body.classList.remove("modal-open");
  }
  function editableOpen() { return !!uiState.form || !!uiState.sim; }
  function detailOpen() { return !!uiState.view && !editableOpen(); }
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
  function pageModals(extra) {
    return `${extra || ""}${uiState.discardOpen ? kit().confirmModal({ title: "放弃未保存内容", message: "当前填写内容尚未保存。关闭后这些修改将丢失，且无法恢复。", okText: "放弃修改", danger: true }) : ""}${uiState.confirm ? kit().confirmModal(uiState.confirm) : ""}`;
  }
  function skuOpts() { return S().products.map((p) => ({ value: p.sku, label: p.sku })); }
  function euWh() { return S().warehouses.filter((w) => w.eu); }
  function applicableNote(kind) {
    const s = S();
    const wh = s.warehouses.find((w) => w.code === s.currentWh);
    if (kind === "block" && !(wh && wh.eu)) return `<div class="note">当前仓库「${esc(wh ? wh.name : s.currentWh)}」不适用此功能（适用：波兰仓/德国仓+发EU订单），以下为演示数据。</div>`;
    if (kind === "task" && !(wh && wh.eu)) return `<div class="note">当前仓库「${esc(wh ? wh.name : s.currentWh)}」不适用此功能（适用：波兰仓/德国仓），以下为演示数据。</div>`;
    return "";
  }
  function logsOf(page) {
    return (ensure().dppLogs || []).filter((r) => r.page === page);
  }
  function logTable(page) {
    const rows = logsOf(page).slice(0, 8).map((r) => `<tr><td>${esc(r.time)}</td><td>${esc(r.event)}</td><td class="mono">${esc(r.doc)}</td><td>${statusTag(String(r.result).indexOf("失败") === 0 ? "待重试" : "已通过")}</td><td>${esc(r.result)}</td><td class="num">${esc(r.cost)}</td></tr>`);
    return `<div class="list-card section"><div class="toolbar list-actions"><span class="muted">调用日志</span><button type="button" class="btn secondary" id="dppExportLog">导出</button>${logsOf(page).some((r) => String(r.result).indexOf("失败") === 0) ? `<button type="button" class="btn secondary" id="dppRetry">失败重试</button>` : ""}</div>
      <div class="table-wrap"><table><thead><tr>${["时间", "事件", "关联单号", "状态", "结果", "耗时"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="6">${ui().emptyHtml("还没有调用日志", "申请码段、拦截或回写后会在此记录。")}</td></tr>`}</tbody></table></div></div>`;
  }
  function kpis(items) {
    return `<div class="grid kpis">${items.map((x) => `<div class="kpi"><div class="k">${esc(x[0])}</div><div class="v">${esc(x[1])}</div></div>`).join("")}</div>`;
  }

  function poolPage() {
    const s = ensure();
    const list = (s.dppSegments || []).filter((r) => {
      const text = (r.id + r.sku + r.start + r.end + r.applicant).toLowerCase();
      if (uiState.q && !text.includes(uiState.q.toLowerCase())) return false;
      if (uiState.status && r.status !== uiState.status) return false;
      return true;
    });
    const info = pageSlice(list, uiState.page);
    uiState.page = info.page;
    const unused = s.dppCodes.filter((c) => c.status === "未使用").length;
    const printed = s.dppCodes.filter((c) => c.status === "已打印").length;
    const bound = s.dppCodes.filter((c) => c.status === "已绑定").length;
    const shipped = s.dppCodes.filter((c) => c.status === "已出库").length;
    const view = uiState.view ? s.dppSegments.find((r) => r.id === uiState.view) : null;
    const form = uiState.form === "apply" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "申请码段",
      body: `<div class="form-grid">${kit().select("dppSku", "SKU", "CS-18650-3000", skuOpts(), true)}${kit().field("dppQty", "数量", "20", true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppCancel">取消</button><button type="button" class="btn" id="dppApplyGo">保存</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "码段详情",
      body: `<div class="kv-grid">${kvItem("码段号", `<span class="mono">${esc(view.id)}</span>`)}${kvItem("SKU", esc(view.sku))}${kvItem("起止序列号", `<span class="mono">${esc(view.start)} ~ ${esc(view.end)}</span>`)}${kvItem("数量", String(view.qty))}${kvItem("状态", statusTag(view.status))}${kvItem("申请人", esc(view.applicant))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("申请时间", esc(view.time))}</div>
        <div class="table-wrap"><table><thead><tr><th>DPP码</th><th>状态</th><th>单据</th></tr></thead><tbody>${s.dppCodes.filter((c) => c.segment === view.id).map((c) => `<tr><td class="mono">${esc(c.code)}</td><td>${statusTag(c.status)}</td><td>${esc(c.order || "—")}</td></tr>`).join("") || `<tr><td colspan="3">—</td></tr>`}</tbody></table></div>`,
      footer: `<button type="button" class="btn secondary" id="dppViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td class="mono">${esc(r.id)}</td><td>${esc(r.sku)}</td><td class="mono">${esc(r.start)} ~ ${esc(r.end)}</td><td class="num">${r.qty}</td><td>${statusTag(r.status)}</td><td>${esc(r.applicant)}</td>
      <td class="col-ops">${kit().ops([linkBtn("详情", `data-dview="${esc(r.id)}"`)].concat(r.status === "未使用" || r.status === "进行中" ? [linkBtn("打印", `data-dprint="${esc(r.id)}"`)] : []))}</td></tr>`);
    return head("WMS-1201", `${kpis([["码段", s.dppSegments.length], ["未使用", unused], ["已打印", printed], ["已绑定", bound], ["已出库", shipped], ["作废", s.dppCodes.filter((c) => c.status === "作废").length]])}
      <div class="list-card"><div class="filters"><input id="dppQ" class="filter-key" placeholder="码段号 / SKU / 序列号" value="${esc(uiState.q)}" /><select id="dppStatus"><option value="">全部状态</option>${["未使用", "进行中", "已打印", "已绑定", "已出库"].map((x) => `<option ${uiState.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="dppSearch">查询</button><button type="button" class="btn secondary" id="dppReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="dppApply">申请码段</button><button type="button" class="btn secondary" id="dppExport">导出</button></div>
      <div class="table-wrap"><table><thead><tr>${["码段号", "SKU", "起止序列号", "数量", "状态", "申请人"].map((h) => `<th>${h}</th>`).join("")}<th class="col-ops">操作</th></tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="7">${ui().emptyHtml("没有码段", "向 DPP 系统申请码段后在此分配和打印。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>${logTable("WMS-1201")}${pageModals(form || detail)}`);
  }

  function blockPage() {
    const s = ensure();
    const list = (s.dppIntercepts || []).filter((r) => {
      if (uiState.q && !(r.id + r.order + r.dest).toLowerCase().includes(uiState.q.toLowerCase())) return false;
      if (uiState.status && r.status !== uiState.status) return false;
      return true;
    });
    const info = pageSlice(list, uiState.page);
    uiState.page = info.page;
    const sim = uiState.sim ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "模拟校验",
      body: `<div class="form-grid">${kit().select("simWh", "发货仓", "WH049", euWh().map((w) => ({ value: w.code, label: w.name })), true)}${kit().field("simOrder", "出库单号", "B2D-3973454", true)}${kit().field("simDest", "目的国", "PL", true)}${kit().field("simNeed", "应扫DPP码数", "5", true)}${kit().field("simScan", "已扫且已绑定", "3", true)}</div>${uiState.checkResult ? `<div class="note">${esc(uiState.checkResult)}</div>` : ""}`,
      footer: `<button type="button" class="btn secondary" id="dppCancel">取消</button><button type="button" class="btn" id="dppSimGo">校验</button>`
    }) : "";
    const view = uiState.view ? s.dppIntercepts.find((r) => r.id === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "拦截记录详情",
      body: `<div class="kv-grid">${kvItem("记录号", esc(view.id))}${kvItem("出库单号", esc(view.order))}${kvItem("目的国", esc(view.dest))}${kvItem("是否EU", view.eu ? "是" : "否")}${kvItem("应扫码数", String(view.need))}${kvItem("已扫码数", String(view.scanned))}${kvItem("拦截状态", statusTag(view.status))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("时间", esc(view.time))}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td>${esc(r.order)}</td><td>${esc(r.dest)}</td><td>${r.eu ? "是" : "否"}</td><td class="num">${r.need}</td><td class="num">${r.scanned}</td><td>${statusTag(r.status)}</td>
      <td class="col-ops">${kit().ops([linkBtn("详情", `data-dview="${esc(r.id)}"`)])}</td></tr>`);
    return head("WMS-1202", `${applicableNote("block")}
      <div class="panel"><div class="kv-grid">${kvItem("规则生效日期", "2027-02-18")}${kvItem("适用仓库", "波兰仓 WH048、德国仓 WH049")}${kvItem("适用目的国", "EU 27国 + EEA")}${kvItem("拦截节点", "出库复核")}${kvItem("豁免", "无")}</div></div>
      <div class="list-card section"><div class="filters"><input id="dppQ" class="filter-key" placeholder="出库单号 / 目的国" value="${esc(uiState.q)}" /><select id="dppStatus"><option value="">全部状态</option>${["待处理", "已通过", "已拦截"].map((x) => `<option ${uiState.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="dppSearch">查询</button><button type="button" class="btn secondary" id="dppReset">重置</button></div>
      <div class="toolbar list-actions"><a class="btn" href="#/f/WMS-0810">去出库复核</a><button type="button" class="btn secondary" id="dppSim">模拟校验</button><button type="button" class="btn secondary" id="dppExport">导出</button></div>
      <div class="table-wrap"><table><thead><tr>${["出库单号", "目的国", "是否EU", "应扫码数", "已扫码数", "拦截状态"].map((h) => `<th>${h}</th>`).join("")}<th class="col-ops">操作</th></tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="7">${ui().emptyHtml("没有拦截记录", "EU 出库复核未扫到已绑定 DPP 码时会在此拦截。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>${logTable("WMS-1202")}${pageModals(sim || detail)}`);
  }

  function bindPage() {
    const s = ensure();
    const list = (s.dppBinds || []).filter((r) => {
      if (uiState.q && !(r.code + r.order + r.customer + r.dest).toLowerCase().includes(uiState.q.toLowerCase())) return false;
      return true;
    });
    const info = pageSlice(list, uiState.page);
    uiState.page = info.page;
    const form = uiState.form === "bind" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "扫码绑定",
      body: `<div class="form-grid">${kit().field("bindOrder", "出库单号", "B2D-3973454", true, "span-2")}${kit().field("bindCode", "DPP码", "CS18650-000103", true, "span-2")}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppCancel">取消</button><button type="button" class="btn" id="dppBindGo">确认绑定</button>`
    }) : "";
    const view = uiState.view ? s.dppBinds.find((r) => r.code === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "绑定详情",
      body: `<div class="kv-grid">${kvItem("DPP码", `<span class="mono">${esc(view.code)}</span>`)}${kvItem("出库单号", esc(view.order))}${kvItem("客户", esc(view.customer))}${kvItem("目的国", esc(view.dest))}${kvItem("出库时间", esc(view.time))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("SKU", esc(view.sku))}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td class="mono">${esc(r.code)}</td><td>${esc(r.order)}</td><td>${esc(r.customer)}</td><td>${esc(r.dest)}</td><td>${esc(r.time)}</td>
      <td class="col-ops">${kit().ops([linkBtn("详情", `data-dview="${esc(r.code)}"`)])}</td></tr>`);
    return head("WMS-1203", `<div class="note">出库复核扫描 DPP 码后，绑定出库单、客户、目的国和出库时间，并回传 DPP。现场作业可到 PDA 出库绑码。</div>
      <div class="list-card"><div class="filters"><input id="dppQ" class="filter-key" placeholder="DPP码 / 出库单 / 客户" value="${esc(uiState.q)}" />
        <button type="button" class="btn" id="dppSearch">查询</button><button type="button" class="btn secondary" id="dppReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="dppBind">扫码绑定</button><a class="btn secondary" href="#/pda/job/dppout">PDA作业</a><button type="button" class="btn secondary" id="dppExport">导出</button></div>
      <div class="table-wrap"><table><thead><tr>${["DPP码", "出库单号", "客户", "目的国", "出库时间"].map((h) => `<th>${h}</th>`).join("")}<th class="col-ops">操作</th></tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="6">${ui().emptyHtml("还没有出库绑定", "复核扫码绑定后，流通信息会出现在这里。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>${pageModals(form || detail)}`);
  }

  function eventPage() {
    const s = ensure();
    const list = (s.dppEvents || []).filter((r) => {
      if (uiState.q && !(r.code + r.event + r.wh).toLowerCase().includes(uiState.q.toLowerCase())) return false;
      if (uiState.status && r.status !== uiState.status) return false;
      return true;
    });
    const info = pageSlice(list, uiState.page);
    uiState.page = info.page;
    const form = uiState.form === "event" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "回写码状态",
      body: `<div class="form-grid">${kit().field("evCode", "DPP码", "CS18650-000104", true, "span-2")}${kit().select("evType", "事件类型", "退货", ["退货", "报废", "作废", "供应商退货"], true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppCancel">取消</button><button type="button" class="btn" id="dppEventGo">确认回写</button>`
    }) : "";
    const view = uiState.view ? s.dppEvents.find((r) => r.code + r.time === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "回写详情",
      body: `<div class="kv-grid">${kvItem("DPP码", `<span class="mono">${esc(view.code)}</span>`)}${kvItem("事件类型", esc(view.event))}${kvItem("码状态", statusTag(view.status))}${kvItem("时间", esc(view.time))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("回写结果", statusTag(view.synced))}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr>
      <td class="mono">${esc(r.code)}</td><td>${esc(r.event)}</td><td>${statusTag(r.status)}</td><td>${esc(r.time)}</td><td>${esc(whName(r.wh))}</td><td>${statusTag(r.synced)}</td>
      <td class="col-ops">${kit().ops([linkBtn("详情", `data-dview="${esc(r.code + r.time)}"`)])}</td></tr>`);
    return head("WMS-1204", `${kpis([["回写记录", s.dppEvents.length], ["已回写", s.dppEvents.filter((e) => e.synced === "已回写").length], ["待重试", s.dppEvents.filter((e) => e.synced === "待重试").length], ["退回", s.dppEvents.filter((e) => e.status === "退回").length]])}
      <div class="list-card"><div class="filters"><input id="dppQ" class="filter-key" placeholder="DPP码 / 事件 / 仓库" value="${esc(uiState.q)}" /><select id="dppStatus"><option value="">全部状态</option>${["退回", "报废", "作废"].map((x) => `<option ${uiState.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="dppSearch">查询</button><button type="button" class="btn secondary" id="dppReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn" id="dppEvent">回写状态</button><button type="button" class="btn secondary" id="dppExport">导出</button></div>
      <div class="table-wrap"><table><thead><tr>${["DPP码", "事件类型", "码状态", "时间", "仓库", "回写结果"].map((h) => `<th>${h}</th>`).join("")}<th class="col-ops">操作</th></tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="7">${ui().emptyHtml("还没有回写记录", "退货、报废或作废后在此回写 DPP 状态。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>${logTable("WMS-1204")}${pageModals(form || detail)}`);
  }

  function progressText(row) {
    if (!row.stock) return "—";
    return Math.min(100, Math.round((row.done / row.stock) * 100)) + "%";
  }
  function taskPage() {
    const s = ensure();
    const list = (s.dppTasks || []).filter((r) => {
      if (uiState.q && !(r.id + r.sku + r.wh).toLowerCase().includes(uiState.q.toLowerCase())) return false;
      if (uiState.status && r.status !== uiState.status) return false;
      return true;
    });
    const info = pageSlice(list, uiState.page);
    uiState.page = info.page;
    const allPage = info.rows.length && info.rows.every((r) => uiState.pick.includes(r.id));
    const form = uiState.form === "task" ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "新增补码任务",
      body: `<div class="form-grid">${kit().select("taskWh", "仓库", "WH049", euWh().map((w) => ({ value: w.code, label: w.name })), true)}${kit().select("taskSku", "SKU", "CS-18650-3000", skuOpts(), true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppCancel">取消</button><button type="button" class="btn" id="dppTaskGo">保存</button>`
    }) : "";
    const bindForm = uiState.form && uiState.form.kind === "bindTask" ? kit().modal({
      maskId: "appModalMask", size: "compact", kind: "form", title: "补码绑定",
      body: `<div class="form-grid">${kit().field("rpTask", "补码任务号", uiState.form.id, true, "readonly")}${kit().field("rpCode", "DPP码", "", true)}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppCancel">取消</button><button type="button" class="btn" id="dppRpBindGo">确认绑定</button>`
    }) : "";
    const view = uiState.view ? s.dppTasks.find((r) => r.id === uiState.view) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "补码任务详情",
      body: `<div class="kv-grid">${kvItem("补码任务号", esc(view.id))}${kvItem("仓库", esc(whName(view.wh)))}${kvItem("SKU", esc(view.sku))}${kvItem("存量", String(view.stock))}${kvItem("已补码数", String(view.done))}${kvItem("进度", progressText(view))}${kvItem("状态", statusTag(view.status))}${kvItem("创建时间", esc(view.time))}</div>`,
      footer: `<button type="button" class="btn secondary" id="dppViewClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((r) => `<tr class="${uiState.pick.includes(r.id) ? "is-selected" : ""}">
      <td class="col-check">${kit().check({ checked: uiState.pick.includes(r.id), label: "选择 " + r.id, attrs: `data-dpick="${esc(r.id)}"` })}</td>
      <td>${esc(r.id)}</td><td>${esc(whName(r.wh))}</td><td>${esc(r.sku)}</td><td class="num">${r.stock}</td><td class="num">${r.done}</td><td>${progressText(r)}</td><td>${statusTag(r.status)}</td>
      <td class="col-ops">${kit().ops([linkBtn("详情", `data-dview="${esc(r.id)}"`)].concat(r.status === "待打印" ? [linkBtn("打印", `data-dprinttask="${esc(r.id)}"`)] : []).concat(r.status === "待绑定" || r.status === "进行中" ? [linkBtn("绑定", `data-dbindtask="${esc(r.id)}"`)] : []))}</td></tr>`);
    return head("WMS-1205", `${applicableNote("task")}
      <div class="list-card"><div class="filters"><input id="dppQ" class="filter-key" placeholder="补码任务号 / SKU / 仓库" value="${esc(uiState.q)}" /><select id="dppStatus"><option value="">全部状态</option>${["待打印", "待绑定", "进行中", "已完成"].map((x) => `<option ${uiState.status === x ? "selected" : ""}>${x}</option>`).join("")}</select>
        <button type="button" class="btn" id="dppSearch">查询</button><button type="button" class="btn secondary" id="dppReset">重置</button></div>
      <div class="toolbar list-actions">${uiState.pick.length ? `<span class="muted">已选 ${uiState.pick.length} 条</span><button type="button" class="btn secondary" id="dppPrintPick">打印</button>` : ""}<button type="button" class="btn" id="dppTask">生成任务</button><button type="button" class="btn secondary" id="dppExport">导出</button><a class="btn secondary" href="#/pda/job/recode">PDA作业</a></div>
      <div class="table-wrap"><table><thead><tr><th class="col-check">${kit().check({ id: "dppPickAll", checked: allPage, label: "全选当前页" })}</th>${["补码任务号", "仓库", "SKU", "存量", "已补码数", "进度", "状态"].map((h) => `<th>${h}</th>`).join("")}<th class="col-ops">操作</th></tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="9">${ui().emptyHtml("没有补码任务", "对波兰仓/德国仓存量电池建立补码任务后，在此打印和绑定。")}</td></tr>`}</tbody></table></div>
      ${pager(info)}</div>${pageModals(form || bindForm || detail)}`);
  }

  function page() {
    const id = currentId();
    if (!HASH[id]) return head(id, `<div class="panel">页面不存在</div>`);
    if (HASH[id] === "pool") return poolPage();
    if (HASH[id] === "block") return blockPage();
    if (HASH[id] === "bind") return bindPage();
    if (HASH[id] === "event") return eventPage();
    return taskPage();
  }

  function bind(ctx) {
    const rerender = ctx.render;
    const click = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    click("dppSearch", () => { uiState.q = val("dppQ"); uiState.status = val("dppStatus"); uiState.page = 1; rerender(); });
    click("dppReset", () => { uiState.q = ""; uiState.status = ""; uiState.page = 1; uiState.pick = []; rerender(); });
    document.querySelectorAll("[data-dpage]").forEach((btn) => { btn.onclick = () => { uiState.page += Number(btn.dataset.dpage); rerender(); }; });
    document.querySelectorAll("[data-dview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.view = btn.dataset.dview; rerender(); }; });
    click("dppViewClose", () => { closeForms(); rerender(); restoreScroll(); });
    click("dppCancel", () => requestClose(rerender));
    click("dppApply", () => { rememberScroll(); closeForms(); uiState.form = "apply"; rerender(); });
    click("dppApplyGo", () => ctx.run(() => { WMS_OPS.applySegment(S(), val("dppSku"), val("dppQty")); closeForms(); }, "码段已申请"));
    document.querySelectorAll("[data-dprint]").forEach((btn) => { btn.onclick = () => ctx.run(() => WMS_OPS.printSegment(S(), btn.dataset.dprint), "码段已打印"); });
    click("dppSim", () => { rememberScroll(); closeForms(); uiState.sim = true; rerender(); });
    click("dppSimGo", () => {
      try {
        const row = WMS_OPS.simulateIntercept(S(), { wh: val("simWh"), order: val("simOrder"), dest: val("simDest"), need: val("simNeed"), scanned: val("simScan"), eu: true });
        WMS.save(S());
        uiState.checkResult = row.status === "已通过" ? "通过：已扫码数满足应扫数量。" : "拦截：还差 " + (row.need - row.scanned) + " 个DPP码，已进入异常中心。";
        rerender();
      } catch (err) { ctx.fail(err.message); }
    });
    click("dppBind", () => { rememberScroll(); closeForms(); uiState.form = "bind"; rerender(); });
    click("dppBindGo", () => ctx.run(() => { WMS_OPS.bindOutbound(S(), val("bindOrder").trim(), val("bindCode").trim()); closeForms(); }, "出库绑定已回传"));
    click("dppEvent", () => { rememberScroll(); closeForms(); uiState.form = "event"; rerender(); });
    click("dppEventGo", () => {
      const type = val("evType");
      if (type === "作废" || type === "报废") {
        uiState.confirm = { title: "确认回写" + type, message: "回写后该 DPP 码状态变为" + (type === "作废" ? "作废" : "报废") + "，且会同步到 DPP。确认吗？", okText: "确认回写", danger: true, action: "event", code: val("evCode").trim(), type };
        rerender();
        return;
      }
      ctx.run(() => { WMS_OPS.writebackStatus(S(), val("evCode").trim(), type); closeForms(); }, "状态已回写");
    });
    click("dppTask", () => { rememberScroll(); closeForms(); uiState.form = "task"; rerender(); });
    click("dppTaskGo", () => ctx.run(() => { WMS_OPS.createReplenishTask(S(), val("taskSku"), val("taskWh")); closeForms(); }, "补码任务已生成"));
    document.querySelectorAll("[data-dprinttask]").forEach((btn) => { btn.onclick = () => ctx.run(() => WMS_OPS.printReplenish(S(), btn.dataset.dprinttask), "补码已打印"); });
    document.querySelectorAll("[data-dbindtask]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "bindTask", id: btn.dataset.dbindtask }; rerender(); }; });
    click("dppRpBindGo", () => ctx.run(() => { WMS_OPS.bindReplenish(S(), val("rpTask").trim(), val("rpCode").trim()); closeForms(); }, "补码已绑定"));
    click("dppRetry", () => ctx.run(() => WMS_OPS.retryDpp(S(), currentId()), "失败记录已重试"));
    click("dppExport", () => {
      const id = currentId();
      if (id === "WMS-1201") download("dpp-segments.csv", [["码段号", "SKU", "起始", "结束", "数量", "状态", "申请人"]].concat(ensure().dppSegments.map((r) => [r.id, r.sku, r.start, r.end, r.qty, r.status, r.applicant])));
      if (id === "WMS-1202") download("dpp-intercepts.csv", [["出库单号", "目的国", "是否EU", "应扫", "已扫", "状态"]].concat(ensure().dppIntercepts.map((r) => [r.order, r.dest, r.eu ? "是" : "否", r.need, r.scanned, r.status])));
      if (id === "WMS-1203") download("dpp-binds.csv", [["DPP码", "出库单号", "客户", "目的国", "出库时间"]].concat(ensure().dppBinds.map((r) => [r.code, r.order, r.customer, r.dest, r.time])));
      if (id === "WMS-1204") download("dpp-events.csv", [["DPP码", "事件", "状态", "时间", "仓库"]].concat(ensure().dppEvents.map((r) => [r.code, r.event, r.status, r.time, r.wh])));
      if (id === "WMS-1205") download("dpp-tasks.csv", [["任务号", "仓库", "SKU", "存量", "已补", "状态"]].concat(ensure().dppTasks.map((r) => [r.id, r.wh, r.sku, r.stock, r.done, r.status])));
    });
    click("dppExportLog", () => download("dpp-logs.csv", [["时间", "事件", "关联单号", "结果", "耗时"]].concat(logsOf(currentId()).map((r) => [r.time, r.event, r.doc, r.result, r.cost]))));
    click("dppPrintPick", () => ctx.run(() => { uiState.pick.forEach((id) => { const row = S().dppTasks.find((t) => t.id === id); if (row && row.status === "待打印") WMS_OPS.printReplenish(S(), id); }); uiState.pick = []; }, "已打印所选待打印任务"));
    const pickAll = document.getElementById("dppPickAll");
    if (pickAll) pickAll.onchange = () => {
      const ids = [...document.querySelectorAll("[data-dpick]")].map((el) => el.dataset.dpick);
      uiState.pick = pickAll.checked ? Array.from(new Set(uiState.pick.concat(ids))) : uiState.pick.filter((id) => !ids.includes(id));
      rerender();
    };
    document.querySelectorAll("[data-dpick]").forEach((el) => {
      el.onchange = () => {
        const id = el.dataset.dpick;
        uiState.pick = el.checked ? uiState.pick.concat(id) : uiState.pick.filter((x) => x !== id);
        rerender();
      };
    });
    const confirmNo = document.querySelector("[data-confirm-no]");
    const confirmYes = document.querySelector("[data-confirm-yes]");
    if (confirmNo) confirmNo.onclick = () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); };
    if (confirmYes) confirmYes.onclick = () => {
      if (uiState.discardOpen) { closeForms(); rerender(); restoreScroll(); return; }
      const job = uiState.confirm;
      uiState.confirm = null;
      if (!job) { rerender(); return; }
      ctx.run(() => {
        if (job.action === "event") WMS_OPS.writebackStatus(S(), job.code, job.type);
        closeForms();
      }, "状态已回写");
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
    window.WMS_DPP_MODAL_RENDER = ctx.render;
    if (!window.WMS_DPP_MODAL_ESC) {
      window.WMS_DPP_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!/^#\/f\/WMS-120[1-5]$/.test(location.hash || "")) return;
        if (!document.querySelector(".modal-mask")) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false;
          uiState.confirm = null;
          if (window.WMS_DPP_MODAL_RENDER) window.WMS_DPP_MODAL_RENDER();
          return;
        }
        if (editableOpen() && formDirty()) uiState.formStash = kit().stashModal();
        if (detailOpen()) {
          closeForms();
          if (window.WMS_DPP_MODAL_RENDER) window.WMS_DPP_MODAL_RENDER();
          restoreScroll();
          return;
        }
        requestClose(() => { if (window.WMS_DPP_MODAL_RENDER) window.WMS_DPP_MODAL_RENDER(); });
      });
    }
  }

  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, {
    "#/f/WMS-1201": page,
    "#/f/WMS-1202": page,
    "#/f/WMS-1203": page,
    "#/f/WMS-1204": page,
    "#/f/WMS-1205": page
  });
  window.WMS_DPP_BIND = bind;
  window.WMS_DPP_RESET = function () { uiState.q = ""; uiState.status = ""; uiState.page = 1; uiState.pick = []; closeForms(); };
  window.WMS_DPP_READY = true;
})();
