(function () {
  const uiState = {
    whQ: "", whType: "", whCountry: "", whStatus: "", whPage: 1, whView: "",
    zoneQ: "", zoneWh: "", zoneType: "", zoneStatus: "", zonePage: 1, zoneView: "", zoneEdit: null,
    locQ: "", locWh: "", locZone: "", locType: "", locStatus: "", locPage: 1, locView: "", locEdit: null,
    locBatch: false, locPreview: null, locImport: "", locPrint: [], locPrintPreview: false,
    matQ: "", matCat: "", matStatus: "", matPage: 1, matView: "", matEdit: null, matImage: "",
    schQ: "", schSku: "", schStatus: "", schPage: 1, schView: "", schEdit: null, schTool: "",
    bomQ: "", bomLabel: "", bomChannel: "", bomStatus: "", bomPage: 1, bomSel: "",
    stWh: "", stZone: "",
    recSku: "CS-18650-3000", recResult: null, recError: "", querySku: "CS-18650-3000", queryQty: "1000", queryOrder: "", queryResult: null,
    mixText: "CS-18650-3000,20\nCS-21700-5000,6", mixResult: null, mixError: "", importText: "", importResult: null,
    schReturn: "", schFromPack: "",
    schImportOpen: false, schImportStep: "upload", schFile: null, schPreview: null, schImports: [], schBusy: false, schScroll: 0,
    form: null, errors: {}, whScroll: 0, modalScroll: 0, formSnap: "", discardOpen: false,
    confirm: null, formStash: null
  };
  const PAGE = 8;

  function ui() { return window.WMS_UI; }
  function state() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function feat(id) { return WMS_FEATURES.find((x) => x.id === id); }
  function head(id, body) {
    return ui().layout(window.WMS_TITLE ? window.WMS_TITLE(id) : feat(id).name, "", body);
  }
  function statusTag(status) {
    const map = { 启用: "ok", 已生效: "ok", 已审核: "ok", 停用: "", 已停用: "", 待审核: "warn", 草稿: "", 已驳回: "bad" };
    return `<span class="tag ${map[status] || ""}">${esc(status || "—")}</span>`;
  }
  function kit() { return window.WMS_KIT; }
  function rememberScroll() { uiState.modalScroll = window.WMS_UI && WMS_UI.pageScrollY ? WMS_UI.pageScrollY() : (window.scrollY || 0); uiState.whScroll = uiState.modalScroll; }
  function restoreScroll() { const y = uiState.modalScroll || uiState.whScroll || 0; if (window.WMS_UI && WMS_UI.pageScrollTo) WMS_UI.pageScrollTo(y); else window.scrollTo(0, y); }
  function linkBtn(label, attrs, bad) {
    return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` };
  }
  function enabledOn(status) { return status !== "停用" && status !== "已停用"; }
  function yn(v) { return v ? "是" : "否"; }
  function moduleList(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    return String(value || "").split(/[\/,，]/).map((s) => s.trim()).filter(Boolean);
  }
  function moduleText(value) {
    const list = moduleList(value);
    return list.length ? list.join("、") : "—";
  }
  function shipAddressOf(row) { return (row && (row.shipAddress || row.address)) || ""; }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(kind, info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-page="${kind}" data-dir="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-page="${kind}" data-dir="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function field(id, label, value, req, extra) {
    return kit().field(id, label, value, req, extra, uiState.errors);
  }
  function select(id, label, value, options, req, extra) {
    return kit().select(id, label, value, options, req, extra);
  }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function checked(id) { const el = document.getElementById(id); return !!(el && (el.type === "checkbox" ? el.checked : el.value === "是" || el.value === "true")); }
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

  function kvItem(label, value) {
    return `<div><span>${esc(label)}</span><b>${value == null || value === "" ? "—" : value}</b></div>`;
  }
  function warehouseModalOpen() {
    return !!((uiState.form && uiState.form.kind === "wh") || uiState.whView);
  }
  function rememberWhScroll() { uiState.whScroll = window.WMS_UI && WMS_UI.pageScrollY ? WMS_UI.pageScrollY() : (window.scrollY || 0); }
  function captureWhDraft() {
    if (!uiState.form || uiState.form.kind !== "wh" || !document.getElementById("whName")) return;
    uiState.form.data = {
      code: val("whCode") || uiState.form.data.code,
      name: val("whName"),
      type: val("whType"),
      country: val("whCountry"),
      province: val("whProvince"),
      city: val("whCity"),
      address: val("whAddress"),
      zip: val("whZip"),
      contact: val("whContact"),
      phone: val("whPhone"),
      tz: val("whTz"),
      attr: val("whAttr"),
      eu: val("whEu") === "是",
      pmc: val("whPmc") === "是",
      defaultShip: val("whDefault") === "是",
      shipAddress: val("whShipAddress"),
      modules: (state().whModules || ["收货", "IQC", "上架", "存储", "贴标", "拣货", "出库", "调拨", "退货", "盘点"]).filter((name) => {
        const el = document.getElementById("whMod-" + name);
        return !!(el && el.checked);
      }),
      status: kit().switchOn("whStatus") ? "启用" : "停用",
      remark: val("whRemark")
    };
  }
  function warehouseFormModal(s, editing) {
    const formWh = editing.data;
    return kit().modal({
      maskId: "appModalMask",
      size: "wide",
      kind: "form",
      title: editing.isNew ? "新增仓库" : "编辑仓库",
      body: `<div class="form-grid">
          <div class="section-title">基础信息</div>
          ${field("whCode", "仓库编码", formWh.code, true, editing.isNew ? "" : "disabled")}
          ${field("whName", "仓库名称", formWh.name, true, "span-2")}
          ${select("whType", "仓库类型", formWh.type, s.whTypes || ["成品仓"], true)}
          ${select("whAttr", "仓库属性", formWh.attr, ["国内仓", "海外仓"], true)}
          ${field("whCountry", "国家", formWh.country, true)}
          ${field("whTz", "时区", formWh.tz, true)}
          <div class="section-title">地址信息</div>
          ${field("whProvince", "省/州", formWh.province)}
          ${field("whCity", "城市", formWh.city)}
          ${field("whAddress", "详细地址", formWh.address, false, "span-all")}
          ${field("whShipAddress", "默认发货地址", shipAddressOf(formWh), true, "span-all")}
          ${field("whZip", "邮政编码", formWh.zip)}
          <div class="section-title">联系人信息</div>
          ${field("whContact", "联系人", formWh.contact)}
          ${field("whPhone", "联系电话", formWh.phone)}
          <div class="section-title">仓库配置</div>
          ${select("whEu", "是否EU（DPP强校验）", formWh.eu ? "是" : "否", ["是", "否"], true)}
          ${select("whPmc", "是否有PMC贴标能力", formWh.pmc ? "是" : "否", ["是", "否"], true)}
          ${select("whDefault", "默认发货仓", formWh.defaultShip ? "是" : "否", ["是", "否"])}
          ${kit().switchField("whStatus", enabledOn(formWh.status || "启用"))}
          <div class="span-all"><span class="lbl">启用模块<span class="req">*</span></span>
            <div class="mod-picks">${(s.whModules || ["收货", "IQC", "上架", "存储", "贴标", "拣货", "出库", "调拨", "退货", "盘点"]).map((name) => `<span class="mod-pick" data-mod-pick="whMod-${esc(name)}">${kit().check({ id: "whMod-" + name, checked: moduleList(formWh.modules).includes(name), label: name })}<span>${esc(name)}</span></span>`).join("")}</div>
          </div>
          ${field("whRemark", "备注", formWh.remark, false, "span-all")}
        </div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="whSave">保存</button>`
    });
  }
  function warehouseDetailModal(s, view) {
    return kit().modal({
      maskId: "appModalMask",
      size: "detail",
      kind: "detail",
      title: "仓库详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
            ${kvItem("仓库编码", esc(view.code))}${kvItem("仓库名称", esc(view.name))}${kvItem("仓库类型", esc(view.type))}
            ${kvItem("仓库属性", esc(view.attr))}${kvItem("国家", esc(view.country))}${kvItem("时区", esc(view.tz))}
            ${kvItem("状态", statusTag(view.status || "启用"))}
          </div></div>
          <div class="modal-section"><h3>地址信息</h3><div class="kv-grid">
            ${kvItem("省州", esc(view.province))}${kvItem("城市", esc(view.city))}
            ${kvItem("详细地址", esc(view.address))}${kvItem("默认发货地址", esc(shipAddressOf(view)))}${kvItem("邮政编码", esc(view.zip))}
          </div></div>
          <div class="modal-section"><h3>联系人信息</h3><div class="kv-grid">
            ${kvItem("联系人", esc(view.contact))}${kvItem("联系电话", esc(view.phone))}
          </div></div>
          <div class="modal-section"><h3>仓库配置</h3><div class="kv-grid">
            ${kvItem("是否EU（DPP强校验）", yn(view.eu))}${kvItem("是否有PMC贴标能力", yn(view.pmc))}${kvItem("默认发货仓", yn(view.defaultShip))}
            ${kvItem("启用模块", esc(moduleText(view.modules)))}
          </div></div>
          <div class="modal-section"><h3>仓库统计</h3><div class="kv-grid">
            ${kvItem("所属库区数量", String(s.zones.filter((z) => z.wh === view.code).length))}
            ${kvItem("库位数量", String(s.locations.filter((l) => l.wh === view.code).length))}
          </div></div>
          <div class="modal-section"><h3>备注信息</h3><div class="kv-grid">${kvItem("备注", esc(view.remark))}</div></div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="whDetailEdit">编辑</button>`
    });
  }
  function pageModals(extra) {
    return `${extra || ""}${uiState.discardOpen ? kit().confirmModal({ title: "放弃未保存内容", message: "当前填写内容尚未保存。关闭后这些修改将丢失，且无法恢复。", okText: "放弃修改", danger: true }) : ""}${uiState.confirm ? kit().confirmModal(uiState.confirm) : ""}`;
  }

  function warehousePage() {
    const s = state();
    const list = s.warehouses.filter((w) => {
      if (uiState.whQ && !(w.code + w.name).toLowerCase().includes(uiState.whQ.toLowerCase())) return false;
      if (uiState.whType && w.type !== uiState.whType) return false;
      if (uiState.whCountry && w.country !== uiState.whCountry) return false;
      if (uiState.whStatus && w.status !== uiState.whStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.whPage);
    uiState.whPage = info.page;
    const countries = [...new Set(s.warehouses.map((w) => w.country))];
    const view = uiState.whView ? s.warehouses.find((w) => w.code === uiState.whView) : null;
    const editing = uiState.form && uiState.form.kind === "wh" ? uiState.form : null;
    const importer = uiState.form && uiState.form.kind === "whImport" ? kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "导入仓库",
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">仓库导入模板，CSV 格式。列：仓库编码、名称、类型、国家、时区、是否EU、PMC贴标、默认发货地址、启用模块。</p><button class="btn secondary" type="button" id="whTpl">下载模板</button></div>
      <div class="modal-section"><h3>文件上传</h3><input id="whFile" type="file" accept=".csv,.txt" /><textarea id="whImportText" class="full" rows="5">${esc(uiState.importText)}</textarea></div>
      <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入数据需要经过校验。</li><li>仓库编码必须唯一。</li></ul></div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="whImportGo">确认导入</button>`
    }) : "";
    const modal = editing ? warehouseFormModal(s, editing) : (importer || (view ? warehouseDetailModal(s, view) : ""));
    const rows = info.rows.map((w) => `<tr>
      <td class="col-code">${esc(w.code)}</td><td class="col-name">${esc(w.name)}</td><td>${esc(w.type)}</td><td>${esc(w.country)}</td><td>${esc(w.tz || "")}</td>
      <td>${yn(w.eu)}</td><td>${yn(w.pmc)}</td><td class="col-note" title="${esc(shipAddressOf(w))}">${esc(shipAddressOf(w) || "—")}</td>
      <td class="col-note" title="${esc(moduleText(w.modules))}">${esc(moduleText(w.modules))}</td>
      <td>${statusTag(w.status || "启用")}</td>
      <td class="col-ops">${kit().ops([linkBtn("详情", `data-wh-view="${esc(w.code)}"`), linkBtn("编辑", `data-wh-edit="${esc(w.code)}"`), linkBtn("删除", `data-ask-confirm="wh:${esc(w.code)}"`, true)])}</td>
    </tr>`);
    return head("WMS-0301", `<div class="list-card"><div class="toolbar">
        <input id="whQ" placeholder="仓库编码、名称" value="${esc(uiState.whQ)}" />
        <select id="whTypeQ"><option value="">仓库类型</option>${(s.whTypes || []).map((t) => `<option ${uiState.whType === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="whCountryQ"><option value="">国家</option>${countries.map((t) => `<option ${uiState.whCountry === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="whStatusQ"><option value="">状态</option>${["启用", "停用"].map((t) => `<option ${uiState.whStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button class="btn" type="button" id="whFilter">查询</button>
        <button class="btn secondary" type="button" id="whReset">重置</button>
      </div>
      <div class="toolbar list-actions"><button class="btn secondary" type="button" id="whExport">导出</button><button class="btn secondary" type="button" id="whImport">导入</button><button class="btn" type="button" id="whNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr><th class="col-code">仓库编码</th><th class="col-name">名称</th><th>类型</th><th>国家</th><th>时区</th><th>是否EU</th><th>PMC贴标</th><th class="col-note">默认发货地址</th><th class="col-note">启用模块</th><th>状态</th><th class="col-ops">操作</th></tr></thead><tbody>${rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有仓库", "调整筛选条件或新增仓库。")}</td></tr>`}</tbody></table></div>
      ${pager("wh", info)}</div>${pageModals(modal)}`);
  }

  function zoneFormModal() {
    const s = state();
    const editing = uiState.form && uiState.form.kind === "zone" ? uiState.form : null;
    if (!editing) return "";
    const z = editing.data;
    return kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: editing.isNew ? "新增库区" : "编辑库区",
      body: `<div class="form-grid">
      <div class="section-title">基础信息</div>
      ${select("znWh", "所属仓库", z.wh, s.warehouses.map((w) => ({ value: w.code, label: w.name + " " + w.code })), true, "span-2")}
      ${field("znCode", "库区编码", z.code, true, editing.isNew ? "" : "disabled")}
      ${field("znName", "库区名称", z.name, true, "span-2")}
      ${select("znType", "库区类型", z.typeName || z.type, s.zoneTypes || [], true)}
      ${field("znDesc", "库区描述", z.desc, false, "span-all")}
      <div class="section-title">存放规则</div>
      ${select("znMixSku", "允许混放SKU", z.mixSku ? "是" : "否", ["是", "否"])}
      ${select("znMixBatch", "允许混放批次", z.mixBatch ? "是" : "否", ["是", "否"])}
      ${field("znTemp", "温度要求", z.temp)}
      ${field("znHum", "湿度要求", z.humidity)}
      ${kit().switchField("znStatus", enabledOn(z.status || "启用"))}
      ${field("znRemark", "备注", z.remark)}
    </div><p class="muted" id="znWhHint">${z.wh ? "已关联仓库：" + esc((s.warehouses.find((w) => w.code === z.wh) || {}).name || z.wh) : "选择仓库后自动关联仓库信息。"}</p>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="znSave">保存</button>`
    });
  }
  function canManageZone() {
    const user = window.WMS && WMS.user ? WMS.user(state()) : null;
    return !!(user && user.role === "主管");
  }

  function zonePage() {
    const s = state();
    const list = s.zones.filter((z) => {
      if (uiState.zoneQ && !(z.code + z.name).toLowerCase().includes(uiState.zoneQ.toLowerCase())) return false;
      if (uiState.zoneWh && z.wh !== uiState.zoneWh) return false;
      if (uiState.zoneType && (z.typeName || z.type) !== uiState.zoneType) return false;
      if (uiState.zoneStatus && z.status !== uiState.zoneStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.zonePage);
    uiState.zonePage = info.page;
    const form = zoneFormModal();
    const importer = uiState.form && uiState.form.kind === "znImport" ? kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "导入库区",
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">库区导入模板，CSV 格式。列：库区编码、名称、仓库编码、类型、混放SKU、混放批次。</p><button class="btn secondary" type="button" id="znTpl">下载模板</button></div>
      <div class="modal-section"><h3>文件上传</h3><input id="znFile" type="file" accept=".csv,.txt" /><textarea id="znImportText" class="full" rows="5">${esc(uiState.importText)}</textarea></div>
      <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入数据需要经过校验。</li><li>同一仓库内库区编码必须唯一。</li></ul></div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="znImportGo">确认导入</button>`
    }) : "";
    const view = uiState.zoneView ? s.zones.find((x) => x.code === uiState.zoneView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "库区详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("库区编码", esc(view.code))}${kvItem("库区名称", esc(view.name))}${kvItem("所属仓库", esc(view.wh))}
        ${kvItem("类型", esc(view.typeName || view.type))}${kvItem("状态", statusTag(view.status || "启用"))}
        ${kvItem("混放 SKU", yn(view.mixSku))}${kvItem("混放批次", yn(view.mixBatch))}
        ${kvItem("温度要求", esc(view.temp))}${kvItem("湿度要求", esc(view.humidity))}${kvItem("备注", esc(view.remark))}
      </div></div>
      <div class="modal-section"><h3>库位明细</h3>${ui().table(["库位编码", "类型", "容量", "状态"], s.locations.filter((l) => l.zone === view.code).map((l) => `<tr><td>${esc(l.code)}</td><td>${esc(l.type)}</td><td class="num">${l.capacity}</td><td>${statusTag(l.status || "启用")}</td></tr>`))}</div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="znDetailEdit">编辑</button>`
    }) : "";
    const rows = info.rows.map((row) => `<tr>
      <td>${esc(row.code)}</td><td>${esc(row.name)}</td><td>${esc(row.wh)}</td><td>${esc(row.typeName || row.type)}</td>
      <td>${yn(row.mixSku)}</td><td>${statusTag(row.status || "启用")}</td>
      <td class="num">${s.locations.filter((l) => l.zone === row.code).length}</td>
      <td>${kit().ops([linkBtn("详情", `data-zn-view="${esc(row.code)}"`), linkBtn("编辑", `data-zn-edit="${esc(row.code)}"`), linkBtn("删除", `data-ask-confirm="zn:${esc(row.code)}"`, true)])}</td>
    </tr>`);
    return head("WMS-0302", `<div class="list-card"><div class="toolbar">
      <input id="znQ" placeholder="库区编码、名称" value="${esc(uiState.zoneQ)}" />
      <select id="znWhQ"><option value="">所属仓库</option>${s.warehouses.map((w) => `<option value="${w.code}" ${uiState.zoneWh === w.code ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>
      <select id="znTypeQ"><option value="">库区类型</option>${(s.zoneTypes || []).map((t) => `<option ${uiState.zoneType === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <select id="znStatusQ"><option value="">状态</option>${["启用", "停用"].map((t) => `<option ${uiState.zoneStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <button class="btn" type="button" id="znFilter">查询</button><button class="btn secondary" type="button" id="znReset">重置</button>
    </div><div class="toolbar list-actions"><button class="btn secondary" type="button" id="znExport">导出</button><button class="btn secondary" type="button" id="znImport">导入</button><button class="btn" type="button" id="znNew">新增</button></div>
    <div class="table-wrap"><table><thead><tr>${["库区编码", "名称", "仓库", "类型", "混放SKU", "状态", "库位数", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="8">${ui().emptyHtml("没有库区", "调整筛选或新增库区。")}</td></tr>`}</tbody></table></div>
    ${pager("zone", info)}</div>${pageModals(form || importer || detail)}`);
  }

  function locationPage() {
    const s = state();
    const list = s.locations.filter((l) => {
      if (uiState.locQ && !(l.code + (l.name || "")).toLowerCase().includes(uiState.locQ.toLowerCase())) return false;
      if (uiState.locWh && l.wh !== uiState.locWh) return false;
      if (uiState.locZone && l.zone !== uiState.locZone) return false;
      if (uiState.locType && l.type !== uiState.locType) return false;
      if (uiState.locStatus && (l.status || "启用") !== uiState.locStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.locPage);
    uiState.locPage = info.page;
    const editing = uiState.form && uiState.form.kind === "loc" ? uiState.form : null;
    const loc = editing ? editing.data : null;
    const zones = s.zones.filter((z) => !loc || !loc.wh || z.wh === loc.wh);
    const form = loc ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: editing.isNew ? "新增库位" : "编辑库位",
      body: `<div class="form-grid">
      <div class="section-title">基础信息</div>
      ${select("lcZone", "所属库区", loc.zone, s.zones.map((z) => ({ value: z.code, label: z.code + " " + z.name })), true, "span-2")}
      ${field("lcWh", "所属仓库", loc.wh, true, "disabled")}
      ${field("lcCode", "库位编码", loc.code, true, editing.isNew ? "" : "disabled")}
      ${field("lcName", "库位名称", loc.name, false, "span-2")}
      ${select("lcType", "库位类型", loc.type, s.locTypes || [], true)}
      ${field("lcShelf", "货架编号", loc.shelf)}
      <div class="section-title">位置与容量</div>
      ${field("lcLevel", "层号", loc.level)}${field("lcBin", "格号", loc.bin)}${field("lcCap", "最大容量", loc.capacity)}
      ${field("lcUnit", "容量单位", loc.unit || "件")}${field("lcKg", "最大承重", loc.maxKg)}${field("lcSeq", "拣货顺序", loc.pickSeq)}
      <div class="section-title">存放规则</div>
      ${select("lcMixSku", "允许混放SKU", loc.mixSku ? "是" : "否", ["是", "否"])}
      ${select("lcMixBatch", "允许混放批次", loc.mixBatch ? "是" : "否", ["是", "否"])}
      ${kit().switchField("lcStatus", enabledOn(loc.status || "启用"))}
    </div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="lcSave">保存</button>`
    }) : "";
    const batch = uiState.locBatch ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: "批量生成库位",
      body: `<div class="form-grid">
      ${select("btZone", "所属库区", uiState.locZone || (s.zones[0] && s.zones[0].code), s.zones.map((z) => ({ value: z.code, label: z.code + " " + z.name })), true)}
      ${field("btShelfFrom", "货架起始", "03", true)}${field("btShelfTo", "货架结束", "03", true)}
      ${field("btLevelFrom", "层起始", "A", true)}${field("btLevelTo", "层结束", "B", true)}
      ${field("btBinFrom", "格起始", "1", true)}${field("btBinTo", "格结束", "2", true)}
      ${select("btType", "库位类型", "整箱位", s.locTypes || [])}${field("btCap", "容量", "20")}${field("btSeq", "拣货顺序起始", "10")}
    </div>
    ${uiState.locPreview ? ui().table(["库位编码", "货架", "层", "格", "结果"], uiState.locPreview.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.shelf)}</td><td>${esc(r.level)}</td><td>${esc(r.bin)}</td><td>${r.exists ? "已存在" : "可创建"}</td></tr>`)) : ""}`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn secondary" type="button" id="btPreview">预览编码</button><button class="btn" type="button" id="btCreate">确认生成</button>`
    }) : "";
    const importer = uiState.form && uiState.form.kind === "locImport" ? kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "导入库位",
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">库位导入模板，CSV 格式。列：库位编码、名称、库区编码、类型、货架、层、格、容量、单位、承重、拣货顺序、混放SKU、混放批次。</p><button class="btn secondary" type="button" id="lcTpl">下载模板</button></div>
      <div class="modal-section"><h3>文件上传</h3><input id="lcFile" type="file" accept=".csv,.txt,.xls" /><textarea id="lcImportText" class="full" rows="5">${esc(uiState.locImport)}</textarea></div>
      <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入数据需要经过校验。</li><li>同一仓库内库位编码必须唯一。</li><li>失败行会提示原因，不影响已成功写入的数据。</li></ul></div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="lcImportGo">确认导入</button>`
    }) : "";
    const printBox = uiState.locPrintPreview ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "detail", title: "库位标签预览",
      body: `<div class="label-grid" id="printBox">${uiState.locPrint.map((code) => {
      const l = s.locations.find((x) => x.code === code);
      return `<article class="loc-label"><div>${esc(l.wh)}</div><div>${esc(l.zone)}</div><b>${esc(l.code)}</b><div class="barcode">${esc(l.code)}</div></article>`;
    }).join("")}</div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="lcPrintGo">打印</button>`
    }) : "";
    const view = uiState.locView ? s.locations.find((l) => l.code === uiState.locView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "库位详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("库位编码", esc(view.code))}${kvItem("库位名称", esc(view.name || view.code))}${kvItem("所属仓库", esc(view.wh))}
        ${kvItem("所属库区", esc(view.zone))}${kvItem("类型", esc(view.type))}${kvItem("状态", statusTag(view.status || "启用"))}
        ${kvItem("容量", view.capacity + " " + (view.unit || ""))}${kvItem("当前占用", String(WMS_MASTER.stockAtCell(s, view.code)))}
        ${kvItem("拣货顺序", String(view.pickSeq || "—"))}${kvItem("最大承重", String(view.maxKg || "—"))}
      </div></div>
      <div class="modal-section"><h3>库存明细</h3>${ui().table(["SKU", "批次", "数量", "状态"], s.inventory.filter((r) => r.cell === view.code).map((r) => `<tr><td>${esc(r.sku)}</td><td>${esc(r.batch)}</td><td class="num">${r.qty}</td><td>${esc(r.status)}</td></tr>`))}</div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="lcDetailEdit">编辑</button>`
    }) : "";
    const validCodes = new Set(list.map((l) => l.code));
    uiState.locPrint = uiState.locPrint.filter((code) => validCodes.has(code));
    const pageCodes = info.rows.map((l) => l.code);
    const pageSelected = pageCodes.filter((code) => uiState.locPrint.includes(code)).length;
    const allPage = pageCodes.length > 0 && pageSelected === pageCodes.length;
    const rows = info.rows.map((l) => `<tr class="${uiState.locPrint.includes(l.code) ? "is-selected" : ""}">
      <td class="col-check">${kit().check({ checked: uiState.locPrint.includes(l.code), label: "选择 " + l.code, attrs: `data-loc-pick="${esc(l.code)}"` })}</td>
      <td>${esc(l.code)}</td><td>${esc(l.name || l.code)}</td><td>${esc(l.wh)}</td><td>${esc(l.zone)}</td><td>${esc(l.type)}</td>
      <td class="num">${l.capacity}</td><td class="num">${l.pickSeq}</td><td>${statusTag(l.status || "启用")}</td>
      <td>${kit().ops([linkBtn("详情", `data-lc-view="${esc(l.code)}"`), linkBtn("编辑", `data-lc-edit="${esc(l.code)}"`), linkBtn("删除", `data-ask-confirm="lc:${esc(l.code)}"`, true)])}</td>
    </tr>`);
    const batchHint = uiState.locPrint.length ? `<span class="muted">已选 ${uiState.locPrint.length} 条</span><button class="btn secondary" type="button" id="lcClearPick">取消选择</button>` : "";
    return head("WMS-0303", `<div class="list-card"><div class="toolbar">
      <input id="lcQ" placeholder="库位编码、名称" value="${esc(uiState.locQ)}" />
      <select id="lcWhQ"><option value="">仓库</option>${s.warehouses.map((w) => `<option value="${w.code}" ${uiState.locWh === w.code ? "selected" : ""}>${esc(w.name)}</option>`).join("")}</select>
      <select id="lcZoneQ"><option value="">库区</option>${s.zones.filter((z) => !uiState.locWh || z.wh === uiState.locWh).map((z) => `<option value="${z.code}" ${uiState.locZone === z.code ? "selected" : ""}>${esc(z.code)}</option>`).join("")}</select>
      <select id="lcTypeQ"><option value="">库位类型</option>${(s.locTypes || []).map((t) => `<option ${uiState.locType === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <select id="lcStatusQ"><option value="">状态</option>${["启用", "停用"].map((t) => `<option ${uiState.locStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <button class="btn" type="button" id="lcFilter">查询</button><button class="btn secondary" type="button" id="lcReset">重置</button>
    </div>
    <div class="toolbar list-actions">${batchHint}<button class="btn secondary" type="button" id="lcPrint">打印</button><button class="btn secondary" type="button" id="lcExport">导出</button><button class="btn secondary" type="button" id="lcImport">导入</button><button class="btn secondary" type="button" id="lcBatch">批量生成</button><button class="btn" type="button" id="lcNew">新增</button></div>
    <div class="table-wrap"><table><thead><tr><th class="col-check">${kit().check({ id: "lcPickAll", checked: allPage, label: "全选当前页" })}</th>${["库位编码", "名称", "仓库", "库区", "类型", "容量", "拣货顺序", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有库位", "调整筛选或新增库位。")}</td></tr>`}</tbody></table></div>
    ${pager("loc", info)}</div>${pageModals(form || batch || importer || printBox || detail)}`);
  }

  function locModalHtml() {
    const s = state();
    const editing = uiState.form && uiState.form.kind === "loc" ? uiState.form : null;
    const loc = editing ? editing.data : null;
    const form = loc ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: editing.isNew ? "新增库位" : "编辑库位",
      body: `<div class="form-grid">
      <div class="section-title">基础信息</div>
      ${select("lcZone", "所属库区", loc.zone, s.zones.map((z) => ({ value: z.code, label: z.code + " " + z.name })), true, "span-2")}
      ${field("lcWh", "所属仓库", loc.wh, true, "disabled")}
      ${field("lcCode", "库位编码", loc.code, true, editing.isNew ? "" : "disabled")}
      ${field("lcName", "库位名称", loc.name, false, "span-2")}
      ${select("lcType", "库位类型", loc.type, s.locTypes || [], true)}
      ${field("lcShelf", "货架编号", loc.shelf)}
      <div class="section-title">位置与容量</div>
      ${field("lcLevel", "层号", loc.level)}${field("lcBin", "格号", loc.bin)}${field("lcCap", "最大容量", loc.capacity)}
      ${field("lcUnit", "容量单位", loc.unit || "件")}${field("lcKg", "最大承重", loc.maxKg)}${field("lcSeq", "拣货顺序", loc.pickSeq)}
      <div class="section-title">存放规则</div>
      ${select("lcMixSku", "允许混放SKU", loc.mixSku ? "是" : "否", ["是", "否"])}
      ${select("lcMixBatch", "允许混放批次", loc.mixBatch ? "是" : "否", ["是", "否"])}
      ${kit().switchField("lcStatus", enabledOn(loc.status || "启用"))}
    </div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="lcSave">保存</button>`
    }) : "";
    const batch = uiState.locBatch ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: "批量生成库位",
      body: `<div class="form-grid">
      ${select("btZone", "所属库区", uiState.locZone || uiState.stZone || (s.zones[0] && s.zones[0].code), s.zones.map((z) => ({ value: z.code, label: z.code + " " + z.name })), true)}
      ${field("btShelfFrom", "货架起始", "03", true)}${field("btShelfTo", "货架结束", "03", true)}
      ${field("btLevelFrom", "层起始", "A", true)}${field("btLevelTo", "层结束", "B", true)}
      ${field("btBinFrom", "格起始", "1", true)}${field("btBinTo", "格结束", "2", true)}
      ${select("btType", "库位类型", "整箱位", s.locTypes || [])}${field("btCap", "容量", "20")}${field("btSeq", "拣货顺序起始", "10")}
    </div>
    ${uiState.locPreview ? ui().table(["库位编码", "货架", "层", "格", "结果"], uiState.locPreview.map((r) => `<tr><td>${esc(r.code)}</td><td>${esc(r.shelf)}</td><td>${esc(r.level)}</td><td>${esc(r.bin)}</td><td>${r.exists ? "已存在" : "可创建"}</td></tr>`)) : ""}`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn secondary" type="button" id="btPreview">预览编码</button><button class="btn" type="button" id="btCreate">确认生成</button>`
    }) : "";
    const importer = uiState.form && uiState.form.kind === "locImport" ? kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "导入库位",
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">库位导入模板，CSV 格式。列：库位编码、名称、库区编码、类型、货架、层、格、容量、单位、承重、拣货顺序、混放SKU、混放批次。</p><button class="btn secondary" type="button" id="lcTpl">下载模板</button></div>
      <div class="modal-section"><h3>文件上传</h3><input id="lcFile" type="file" accept=".csv,.txt,.xls" /><textarea id="lcImportText" class="full" rows="5">${esc(uiState.locImport)}</textarea></div>
      <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入数据需要经过校验。</li><li>同一仓库内库位编码必须唯一。</li><li>失败行会提示原因，不影响已成功写入的数据。</li></ul></div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="lcImportGo">确认导入</button>`
    }) : "";
    const printBox = uiState.locPrintPreview ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "detail", title: "库位标签预览",
      body: `<div class="label-grid" id="printBox">${uiState.locPrint.map((code) => {
      const l = s.locations.find((x) => x.code === code);
      return `<article class="loc-label"><div>${esc(l.wh)}</div><div>${esc(l.zone)}</div><b>${esc(l.code)}</b><div class="barcode">${esc(l.code)}</div></article>`;
    }).join("")}</div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="lcPrintGo">打印</button>`
    }) : "";
    const view = uiState.locView ? s.locations.find((l) => l.code === uiState.locView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "库位详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("库位编码", esc(view.code))}${kvItem("库位名称", esc(view.name || view.code))}${kvItem("所属仓库", esc(view.wh))}
        ${kvItem("所属库区", esc(view.zone))}${kvItem("类型", esc(view.type))}${kvItem("状态", statusTag(view.status || "启用"))}
        ${kvItem("容量", view.capacity + " " + (view.unit || ""))}${kvItem("当前占用", String(WMS_MASTER.stockAtCell(s, view.code)))}
        ${kvItem("拣货顺序", String(view.pickSeq || "—"))}${kvItem("最大承重", String(view.maxKg || "—"))}
      </div></div>
      <div class="modal-section"><h3>库存明细</h3>${ui().table(["SKU", "批次", "数量", "状态"], s.inventory.filter((r) => r.cell === view.code).map((r) => `<tr><td>${esc(r.sku)}</td><td>${esc(r.batch)}</td><td class="num">${r.qty}</td><td>${esc(r.status)}</td></tr>`))}</div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="lcDetailEdit">编辑</button>`
    }) : "";
    return form || batch || importer || printBox || detail;
  }

  function structPage() {
    const s = state();
    const wh = uiState.stWh || (s.warehouses[0] && s.warehouses[0].code) || "";
    const zones = s.zones.filter((z) => z.wh === wh);
    const zone = uiState.stZone || (zones[0] && zones[0].code) || "";
    const zoneRow = zones.find((z) => z.code === zone) || null;
    const zoneOff = !!(zoneRow && zoneRow.status === "停用");
    const locs = s.locations.filter((l) => l.wh === wh && (!zone || l.zone === zone));
    const validCodes = new Set(locs.map((l) => l.code));
    uiState.locPrint = uiState.locPrint.filter((code) => validCodes.has(code));
    const pageSelected = locs.filter((l) => uiState.locPrint.includes(l.code)).length;
    const allPage = locs.length > 0 && pageSelected === locs.length;
    const cards = zones.map((z) => {
      const st = z.status || "启用";
      const purpose = String(z.desc || "").replace(/，归属.+$/, "").trim() || z.typeName || z.type || "";
      const meta = [z.code, purpose].filter(Boolean).join(" · ");
      return `<button type="button" class="struct-zone${zone === z.code ? " active" : ""}${st === "停用" ? " is-off" : ""}" data-stzone="${esc(z.code)}" title="${esc(z.name)}" aria-pressed="${zone === z.code ? "true" : "false"}">
        <span class="struct-zone-top"><b class="struct-zone-name">${esc(z.name)}</b>${statusTag(st)}</span>
        <span class="struct-zone-meta" title="${esc(meta)}">${esc(meta)}</span>
      </button>`;
    }).join("");
    const batchHint = uiState.locPrint.length ? `<span class="muted">已选 ${uiState.locPrint.length} 条</span><button class="btn secondary" type="button" id="lcClearPick">取消选择</button>` : "";
    const writeActions = zoneOff ? "" : `<button class="btn secondary" type="button" id="lcImport">导入</button><button class="btn secondary" type="button" id="lcBatch">批量生成</button><button class="btn" type="button" id="lcNew">新增</button>`;
    return head("WMS-0303", `
      <div class="list-card"><div class="tabs">${s.warehouses.map((w) => `<button type="button" class="tab ${wh === w.code ? "active" : ""}" data-stwh="${esc(w.code)}">${esc(w.name)}</button>`).join("")}</div></div>
      <div class="struct-grid block-gap">
        <section class="struct-side">
          <div class="struct-side-hd">
            <div class="struct-side-title"><h2>库区</h2><span>${zones.length}个</span></div>
            ${canManageZone() ? `<button class="btn" type="button" id="stZnNew">新增</button>` : ""}
          </div>
          <div class="struct-zone-list">${cards || ui().emptyHtml("没有库区", "请先在库区管理中维护。")}</div>
        </section>
        <section class="list-card struct-main">
          <div class="struct-side-hd">
            <div class="struct-side-title"><h2>库位</h2><span>${locs.length}个</span></div>
            <div class="struct-main-actions">${batchHint}<button class="btn secondary" type="button" id="lcPrint">打印</button><button class="btn secondary" type="button" id="lcExport">导出</button>${writeActions}</div>
          </div>
          ${zoneOff ? `<p class="struct-off-note">该库区已停用，仅可查看库位信息。</p>` : ""}
          <div class="table-wrap"><table><thead><tr><th class="col-check">${kit().check({ id: "lcPickAll", checked: allPage, label: "全选当前库区" })}</th>${["库位编码", "名称", "类型", "容量", "拣货顺序", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
          <tbody>${locs.map((l) => `<tr class="${uiState.locPrint.includes(l.code) ? "is-selected" : ""}"><td class="col-check">${kit().check({ checked: uiState.locPrint.includes(l.code), label: "选择 " + l.code, attrs: `data-loc-pick="${esc(l.code)}"` })}</td><td>${esc(l.code)}</td><td>${esc(l.name || l.code)}</td><td>${esc(l.type || l.locType || "—")}</td><td class="num">${l.capacity || "—"}</td><td class="num">${l.pickSeq || "—"}</td><td>${statusTag(l.status || "启用")}</td><td>${kit().ops([linkBtn("详情", `data-lc-view="${esc(l.code)}"`), linkBtn("编辑", `data-lc-edit="${esc(l.code)}"`), linkBtn("删除", `data-ask-confirm="lc:${esc(l.code)}"`, true)])}</td></tr>`).join("") || `<tr><td colspan="8">${ui().emptyHtml("没有库位", "当前库区还没有库位。")}</td></tr>`}</tbody></table></div>
        </section>
      </div>${pageModals(zoneFormModal() || locModalHtml())}`);
  }

  function materialPage() {
    const s = state();
    const list = s.materials.filter((m) => {
      if (uiState.matQ && !(m.code + m.name + (m.spec || "")).toLowerCase().includes(uiState.matQ.toLowerCase())) return false;
      if (uiState.matCat && m.category !== uiState.matCat) return false;
      if (uiState.matStatus && m.status !== uiState.matStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.matPage);
    uiState.matPage = info.page;
    const editing = uiState.form && uiState.form.kind === "mat" ? uiState.form : null;
    const m = editing ? editing.data : null;
    const form = m ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: editing.isNew ? "新增包材" : "编辑包材",
      body: `<div class="form-grid">
      <div class="section-title">基础信息</div>
      ${field("mtCode", "包材编码", m.code, true, editing.isNew ? "" : "disabled")}${field("mtName", "包材名称", m.name, true, "span-2")}
      ${select("mtCat", "包材分类", m.category, s.matCategories || [], true)}${field("mtSpec", "包材规格", m.spec)}${kit().switchField("mtStatus", enabledOn(m.status || "启用"))}
      ${field("mtDesc", "包材描述", m.desc)}
      <div class="section-title">尺寸与重量</div>
      ${field("mtInL", "内部长度mm", m.inL, true)}${field("mtInW", "内部宽度mm", m.inW, true)}${field("mtInH", "内部高度mm", m.inH, true)}
      ${field("mtOutL", "外部长度mm", m.outL)}${field("mtOutW", "外部宽度mm", m.outW)}${field("mtOutH", "外部高度mm", m.outH)}
      ${field("mtTare", "包材自重g", m.tareG, true)}${field("mtLoad", "最大承重kg", m.loadKg, true)}${field("mtMat", "包材材质", m.material)}
      <div class="section-title">属性与采购</div>
      ${select("mtRecycle", "是否可回收", m.recycle ? "是" : "否", ["是", "否"])}${field("mtPpwr", "PPWR属性", m.ppwr)}${select("mtOem", "OEM专用", m.oem ? "是" : "否", ["是", "否"])}
      ${field("mtCustomer", "适用客户", m.customer)}${field("mtPrice", "参考采购单价", m.price)}${field("mtUnit", "计量单位", m.unit || "个")}
      ${field("mtSupplier", "供应商", m.supplier)}
      ${field("mtRemark", "备注", m.remark)}
      <label class="stack span-all"><span class="lbl">包材图片</span><input id="mtFile" type="file" accept="image/*" />${(uiState.matImage || m.image) ? `<img class="mat-thumb" alt="包材图片" src="${esc(uiState.matImage || m.image)}" />` : ""}</label>
    </div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="mtSave">保存</button>`
    }) : "";
    const importer = uiState.form && uiState.form.kind === "matImport" ? kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "导入包材",
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">包材导入模板，CSV 格式。列：编码、名称、分类、内长、内宽、内高、自重g、承重kg。</p><button class="btn secondary" type="button" id="mtTpl">下载模板</button></div>
      <div class="modal-section"><h3>文件上传</h3><input id="mtImportFile" type="file" accept=".csv,.txt" /><textarea id="mtImportText" class="full" rows="5">${esc(uiState.importText)}</textarea></div>
      <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入成功后生成启用状态的包材档案。</li><li>导入数据需要经过校验。</li><li>编码重复或尺寸无效的行会提示失败原因。</li></ul></div>`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="mtImportGo">确认导入</button>`
    }) : "";
    const view = uiState.matView ? s.materials.find((x) => x.code === uiState.matView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "包材详情",
      body: `${view.image ? `<img class="mat-thumb lg" alt="${esc(view.name)}" src="${esc(view.image)}" />` : ""}
      <div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("包材编码", esc(view.code))}${kvItem("包材名称", esc(view.name))}${kvItem("分类", esc(view.category))}
        ${kvItem("规格", esc(view.spec))}${kvItem("状态", statusTag(view.status))}${kvItem("描述", esc(view.desc))}
      </div></div>
      <div class="modal-section"><h3>尺寸与重量</h3><div class="kv-grid">
        ${kvItem("内部尺寸", `${view.inL}×${view.inW}×${view.inH}`)}${kvItem("外部尺寸", `${view.outL}×${view.outW}×${view.outH}`)}
        ${kvItem("自重", view.tareG + " g")}${kvItem("承重", view.loadKg + " kg")}
      </div></div>
      <div class="modal-section"><h3>材质信息</h3><div class="kv-grid">
        ${kvItem("材质", esc(view.material))}${kvItem("可回收", yn(view.recycle))}${kvItem("PPWR", esc(view.ppwr))}
        ${kvItem("OEM 专用", yn(view.oem))}${kvItem("适用客户", esc(view.customer))}${kvItem("备注", esc(view.remark))}
      </div></div>
      <div class="modal-section"><h3>关联包装方案</h3>${ui().table(["方案", "SKU", "状态"], WMS_MASTER.schemesUsing(s, view.code).map((sch) => `<tr><td>${esc(sch.id)}</td><td>${esc(sch.sku)}</td><td>${statusTag(sch.status)}</td></tr>`))}</div>
      <div class="modal-section"><h3>历史变更记录</h3>${ui().table(["时间", "操作人", "动作", "说明"], (view.history || []).map((h) => `<tr><td>${esc((h.time || "").replace("T", " ").slice(0, 19))}</td><td>${esc(h.user)}</td><td>${esc(h.action)}</td><td>${esc(h.note)}</td></tr>`))}</div>`,
      footer: `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="mtDetailEdit">编辑</button>`
    }) : "";
    const rows = info.rows.map((row) => `<tr>
      <td>${row.image ? `<img class="mat-thumb" alt="" src="${esc(row.image)}" />` : "—"}</td>
      <td>${esc(row.code)}</td><td>${esc(row.name)}</td><td>${esc(row.category)}</td>
      <td>${esc(row.spec || "—")}</td>
      <td>${row.inL}×${row.inW}×${row.inH}</td><td>${row.outL}×${row.outW}×${row.outH}</td><td class="num">${row.tareG}</td><td>${statusTag(row.status)}</td>
      <td>${kit().ops([linkBtn("详情", `data-mt-view="${esc(row.code)}"`), linkBtn("编辑", `data-mt-edit="${esc(row.code)}"`), linkBtn("删除", `data-ask-confirm="mt:${esc(row.code)}"`, true)])}</td>
    </tr>`);
    return head("WMS-0401", `<div class="list-card"><div class="toolbar">
      <input id="mtQ" placeholder="包材编码、名称、规格" value="${esc(uiState.matQ)}" />
      <select id="mtCatQ"><option value="">包材分类</option>${(s.matCategories || []).map((t) => `<option ${uiState.matCat === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <select id="mtStatusQ"><option value="">状态</option>${["启用", "停用"].map((t) => `<option ${uiState.matStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
      <button class="btn" type="button" id="mtFilter">查询</button><button class="btn secondary" type="button" id="mtReset">重置</button>
    </div>
    <div class="toolbar list-actions"><button class="btn secondary" type="button" id="mtExport">导出</button><button class="btn secondary" type="button" id="mtImport">导入</button><button class="btn" type="button" id="mtNew">新增</button></div>
    <div class="table-wrap"><table><thead><tr>${["图片", "编码", "名称", "分类", "规格", "内尺寸", "外尺寸", "自重g", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有包材", "调整筛选或新增包材。")}</td></tr>`}</tbody></table></div>
    ${pager("mat", info)}</div>${pageModals(form || importer || detail)}`);
  }

  const SCH_HEADERS = ["方案编码", "方案名称", "SKU", "适用客户", "适用渠道", "内衬/胶盘编码", "产品包装盒编码", "产品包装盒装箱数量", "小包装盒编码", "小包装盒装箱数量", "大外箱编码", "大外箱装箱数量", "默认方案", "备注"];
  const SCH_HEADER_MAP = {
    "方案编码": "id", "方案名称": "name", "SKU": "sku", "适用客户": "customer", "客户": "customer",
    "适用渠道": "channel", "渠道": "channel", "内衬/胶盘编码": "liner", "内衬": "liner",
    "产品包装盒编码": "l1", "产品盒": "l1", "产品包装盒装箱数量": "qtyA", "每盒电池数": "qtyA",
    "小包装盒编码": "l2", "小盒": "l2", "小包装盒装箱数量": "n", "小盒装数": "n",
    "大外箱编码": "l3", "外箱": "l3", "大外箱装箱数量": "m", "外箱装数": "m",
    "默认方案": "isDefault", "默认": "isDefault", "备注": "remark"
  };
  function fileSize(n) {
    const size = Number(n || 0);
    if (size < 1024) return size + " B";
    if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
    return (size / 1024 / 1024).toFixed(1) + " MB";
  }
  function parseCsv(text) {
    const src = String(text || "").replace(/^\uFEFF/, "");
    const rows = [];
    let row = [];
    let cur = "";
    let quoted = false;
    for (let i = 0; i < src.length; i += 1) {
      const ch = src[i];
      if (quoted) {
        if (ch === '"') {
          if (src[i + 1] === '"') { cur += '"'; i += 1; }
          else quoted = false;
        } else cur += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === "," || ch === "\t") { row.push(cur.trim()); cur = ""; }
      else if (ch === "\n") { row.push(cur.trim()); rows.push(row); row = []; cur = ""; }
      else if (ch !== "\r") cur += ch;
    }
    if (cur || row.length) { row.push(cur.trim()); rows.push(row); }
    return rows.filter((r) => r.some((c) => c));
  }
  function rowsToPayloads(matrix) {
    if (!matrix || matrix.length < 2) throw new Error("导入文件没有数据行");
    const heads = matrix[0].map((h) => String(h || "").trim());
    return matrix.slice(1).map((cols, i) => {
      const payload = { _row: i + 2, id: "", name: "", sku: "", customer: "通用", channel: "默认", liner: "", l1: "", qtyA: "", l2: "", n: "", l3: "", m: "", isDefault: false, remark: "" };
      heads.forEach((head, idx) => {
        const key = SCH_HEADER_MAP[head];
        if (!key) return;
        const value = cols[idx] == null ? "" : String(cols[idx]).trim();
        payload[key] = key === "isDefault" ? value === "是" : value;
      });
      if (!payload.name) payload.name = payload.id;
      return payload;
    }).filter((p) => Object.keys(p).some((k) => k !== "_row" && k !== "customer" && k !== "channel" && k !== "isDefault" && p[k]));
  }
  function decodeXml(text) {
    return String(text || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
  }
  function colIndex(ref) {
    let n = 0;
    String(ref || "").replace(/[A-Z]/g, (ch) => { n = n * 26 + ch.charCodeAt(0) - 64; });
    return Math.max(0, n - 1);
  }
  async function unzipXml(buf) {
    const u8 = new Uint8Array(buf);
    const view = new DataView(buf);
    const out = {};
    let p = 0;
    while (p + 30 < u8.length && view.getUint32(p, true) === 0x04034b50) {
      const method = view.getUint16(p + 8, true);
      const compSize = view.getUint32(p + 18, true);
      const nameLen = view.getUint16(p + 26, true);
      const extraLen = view.getUint16(p + 28, true);
      const name = new TextDecoder().decode(u8.slice(p + 30, p + 30 + nameLen));
      const start = p + 30 + nameLen + extraLen;
      if (!compSize) throw new Error("这个 Excel 文件使用了流式压缩，请另存为 CSV 后再导入");
      let bytes = u8.slice(start, start + compSize);
      if (method === 8) {
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      } else if (method !== 0) throw new Error("无法解析该 Excel 的压缩方式");
      if (name.endsWith(".xml")) out[name] = new TextDecoder().decode(bytes);
      p = start + compSize;
    }
    return out;
  }
  async function parseXlsx(buf) {
    const files = await unzipXml(buf);
    const shared = [];
    String(files["xl/sharedStrings.xml"] || "").replace(/<si\b[^>]*>([\s\S]*?)<\/si>/g, (_, si) => {
      const parts = [];
      si.replace(/<t\b[^>]*>([\s\S]*?)<\/t>/g, (__, t) => { parts.push(decodeXml(t)); });
      shared.push(parts.join(""));
    });
    const sheet = files["xl/worksheets/sheet1.xml"];
    if (!sheet) throw new Error("工作簿中没有第一张工作表");
    const rows = [];
    sheet.replace(/<row\b[^>]*>([\s\S]*?)<\/row>/g, (_, rowXml) => {
      const cells = [];
      rowXml.replace(/<c\b([^>]*)>([\s\S]*?)<\/c>/g, (__, attrs, inner) => {
        const ref = (attrs.match(/\br="([A-Z]+)/) || [])[1] || "";
        const type = (attrs.match(/\bt="([^"]+)"/) || [])[1] || "";
        let value = "";
        if (type === "s") value = shared[Number((inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || 0)] || "";
        else if (type === "inlineStr") value = decodeXml((inner.match(/<t\b[^>]*>([\s\S]*?)<\/t>/) || [])[1] || "");
        else value = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1] || "";
        cells[colIndex(ref)] = value;
      });
      rows.push(Array.from({ length: Math.max(cells.length, 1) }, (_, i) => cells[i] || ""));
    });
    return rows;
  }
  async function parseSchemeFile(file) {
    const name = (file && file.name || "").toLowerCase();
    const buf = await file.arrayBuffer();
    const head = new Uint8Array(buf.slice(0, 4));
    if (head[0] === 0xD0 && head[1] === 0xCF) throw new Error("暂不支持旧版二进制 .xls，请另存为 .xlsx 或 .csv");
    if (name.endsWith(".xlsx") || (head[0] === 0x50 && head[1] === 0x4B)) return rowsToPayloads(await parseXlsx(buf));
    const text = new TextDecoder().decode(buf);
    return rowsToPayloads(parseCsv(text));
  }
  const SCH_HASH = { "WMS-2703": "recommend", "WMS-2704": "import", "WMS-2706": "mix" };
  let lastSchHash = "";
  function readPackAssist() {
    try {
      const raw = sessionStorage.getItem("pmc-pack-assist");
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }
  function clearPackAssist() {
    try { sessionStorage.removeItem("pmc-pack-assist"); } catch (e) {}
  }
  function ensureAssistSkus(lines) {
    const s = state();
    let changed = false;
    (lines || []).forEach((line) => {
      const sku = String(line.sku || "").trim();
      if (!sku || s.products.some((p) => p.sku === sku)) return;
      s.products.push({
        sku,
        name: line.name || sku,
        chemistry: "",
        voltage: 0,
        mah: 0,
        wh: 0,
        l: 65,
        w: 37,
        h: 19,
        netG: Number(line.weight) || 80,
        un: "",
        dpp: false,
        oem: false,
        scheme: ""
      });
      changed = true;
    });
    if (changed && window.WMS && WMS.save) WMS.save(s);
  }
  function applyPackAssist(tool) {
    const assist = readPackAssist();
    uiState.schReturn = "";
    uiState.schFromPack = "";
    uiState.recError = "";
    uiState.mixError = "";
    if (!assist || !assist.lines || !assist.lines.length) return;
    uiState.schReturn = assist.returnHash || "";
    uiState.schFromPack = assist.packingNumber || "";
    ensureAssistSkus(assist.lines);
    if (tool === "recommend") {
      uiState.recSku = assist.lines[0].sku;
      uiState.recResult = null;
      try { uiState.recResult = WMS_MASTER.recommend(state(), uiState.recSku); }
      catch (err) { uiState.recError = err.message; }
      return;
    }
    if (tool === "mix") {
      uiState.mixText = assist.lines.map((line) => line.sku + "," + line.qty).join("\n");
      uiState.mixResult = null;
      try { uiState.mixResult = WMS_MASTER.mixedPack(state(), assist.lines.map((line) => ({ sku: line.sku, qty: line.qty }))); }
      catch (err) { uiState.mixError = err.message; }
    }
  }
  function applySchemeHash() {
    const hash = location.hash || "";
    if (hash === lastSchHash) return;
    lastSchHash = hash;
    const id = hash.indexOf("#/f/") === 0 ? hash.slice(4) : "";
    const tool = SCH_HASH[id];
    if (!tool) {
      clearPackAssist();
      return;
    }
    uiState.form = null;
    uiState.schView = "";
    if (tool === "import") {
      uiState.schTool = "";
      uiState.schImportOpen = true;
      uiState.schImportStep = "upload";
      uiState.schFile = null;
      uiState.schPreview = null;
      uiState.schBusy = false;
      return;
    }
    uiState.schImportOpen = false;
    uiState.schTool = tool;
    applyPackAssist(tool);
  }
  function schemeToolModal() {
    if (!uiState.schTool) return "";
    const s = state();
    if (uiState.schTool === "recommend") {
      const r = uiState.recResult;
      return kit().modal({
        maskId: "appModalMask", size: "wide", kind: "form", title: "智能推荐",
        body: `${uiState.schFromPack ? `<p class="note">来自装箱清单 ${esc(uiState.schFromPack)}，已带入当前订单 SKU。</p>` : ""}<div class="form-grid"><label class="span-2"><span class="lbl">SKU</span><select id="recSku">${s.products.map((p) => `<option ${uiState.recSku === p.sku ? "selected" : ""}>${esc(p.sku)}</option>`).join("")}</select></label></div>
          ${r ? `<div class="kv-grid"><div><span>产品包装盒</span><b>${esc(r.draft.l1)}</b></div><div><span>小包装盒</span><b>${esc(r.draft.l2)} × ${r.draft.n}</b></div><div><span>大外箱</span><b>${esc(r.draft.l3)} × ${r.draft.m}</b></div><div><span>整箱毛重</span><b>${r.calc.grossG} g</b></div><div><span>整箱尺寸</span><b>${esc(r.calc.size)}</b></div><div><span>说明</span><b>${esc(r.note)}</b></div></div><p class="note">${esc(r.risk)}</p>` : `<p class="muted">${esc(uiState.recError || "根据 SKU 尺寸、重量和启用包材推荐包装组合。")}</p>`}`,
        footer: `<button class="btn secondary" type="button" id="mdCancel">关闭</button>${r ? `<button class="btn secondary" type="button" id="recGo">重新生成</button><button class="btn" type="button" id="recSave">保存为草稿</button>` : `<button class="btn" type="button" id="recGo">生成推荐</button>`}`
      });
    }
    const r = uiState.mixResult;
    return kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: "混装计算",
      body: `${uiState.schFromPack ? `<p class="note">来自装箱清单 ${esc(uiState.schFromPack)}，已带入当前订单 SKU 与数量。</p>` : ""}<label class="stack"><span class="lbl">SKU与数量，每行一个</span><textarea id="mixText" class="full" rows="4">${esc(uiState.mixText)}</textarea></label>
        ${r ? `<div class="kv-grid"><div><span>建议外箱</span><b>${r.cartons}</b></div><div><span>总重量</span><b>${r.weight} g</b></div><div><span>总 Wh</span><b>${r.wh}</b></div><div><span>利用率</span><b>${r.util}%</b></div><div><span>外箱尺寸</span><b>${r.box.outL}×${r.box.outW}×${r.box.outH}</b></div></div><p class="note">${esc(r.note)}</p>${ui().table(["SKU", "数量", "方案"], r.lines.map((l) => `<tr><td>${esc(l.sku)}</td><td class="num">${l.qty}</td><td>${esc(l.scheme ? l.scheme.id : "无生效方案")}</td></tr>`))}` : `<p class="muted">${esc(uiState.mixError || "按多SKU数量计算建议外箱数和装箱明细。")}</p>`}`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">关闭</button><button class="btn" type="button" id="mixGo">计算混装</button>`
    });
  }
  function schemeImportModal() {
    if (!uiState.schImportOpen) return "";
    const file = uiState.schFile;
    const preview = uiState.schPreview;
    const busy = uiState.schBusy ? " disabled" : "";
    const busyText = uiState.schBusy ? "处理中…" : (uiState.schImportStep === "preview" ? "确认导入" : "开始导入");
    let body = "";
    if (uiState.schImportStep === "done" && preview) {
      body = `<div class="kv-grid"><div><span>文件名称</span><b>${esc(file ? file.name : "—")}</b></div><div><span>总数据行数</span><b>${preview.total}</b></div><div><span>生成草稿</span><b>${preview.committed || 0}</b></div><div><span>未导入</span><b>${preview.fail}</b></div></div><p class="note">校验通过的数据已生成为包装方案草稿，提交审核后才能生效。</p>`;
    } else if (uiState.schImportStep === "preview" && preview) {
      const fails = preview.rows.filter((r) => !r.ok);
      body = `<div class="kv-grid"><div><span>文件名称</span><b>${esc(file ? file.name : "—")}</b></div><div><span>总数据行数</span><b>${preview.total}</b></div><div><span>校验成功</span><b>${preview.ok}</b></div><div><span>校验失败</span><b>${preview.fail}</b></div></div>
        ${fails.length ? `<div class="btn-row"><button class="btn secondary" type="button" id="schErrDown">下载错误明细</button></div>${ui().table(["行号", "错误原因"], fails.map((f) => `<tr><td class="num">${f.row}</td><td>${esc(f.reason)}</td></tr>`))}` : `<p class="note">全部数据校验通过，确认后将生成草稿。</p>`}`;
    } else {
      body = `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">包装方案导入模板，CSV 格式，可用 Excel 打开。字段覆盖方案编码、SKU、客户渠道和三级包装数量。</p><button class="btn secondary" type="button" id="schTpl">下载模板</button></div>
        <div class="modal-section"><h3>文件上传</h3><div class="dropzone" id="schDrop"><input id="schFile" type="file" accept=".csv,.xlsx,.xls,.txt" hidden /><button class="btn secondary" type="button" id="schPick">选择文件</button><p>或将文件拖到此处，支持 XLSX、XLS、CSV</p>
          ${file ? `<div class="file-chip"><div><b>${esc(file.name)}</b><span>${fileSize(file.size)}</span></div><div><button class="btn secondary" type="button" id="schReplace">更换文件</button> <button class="btn secondary" type="button" id="schRemove">移除文件</button></div></div>` : ""}</div></div>
        <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入成功后生成包装方案草稿。</li><li>导入数据需要经过校验。</li><li>导入的包装方案需要提交审核后才能生效。</li><li>已存在的方案编码，以及相同 SKU、客户、渠道组合会按重复规则拦截。</li></ul></div>`;
    }
    const primary = uiState.schImportStep === "done"
      ? `<button class="btn" type="button" id="schImportClose">关闭</button>`
      : `<button class="btn secondary" type="button" id="schImportClose">取消</button><button class="btn" type="button" id="schImportGo"${busy}${uiState.schImportStep !== "preview" && !file ? " disabled" : ""}${uiState.schImportStep === "preview" && !(preview && preview.ok) ? " disabled" : ""}>${busyText}</button>`;
    return kit().modal({
      maskId: "schModalMask", size: "import", kind: "import", title: "导入包装方案",
      body, footer: primary
    });
  }

  function schemeModals() {
    const s = state();
    const editing = uiState.form && uiState.form.kind === "sch" ? uiState.form : null;
    const sch = editing ? editing.data : null;
    const mats = (cat, level) => s.materials.filter((m) => m.category === cat || m.level === level);
    let live = "";
    if (sch && sch.sku && sch.l1 && sch.l2 && sch.l3) {
      try { const calc = WMS_MASTER.schemeCalc(s, sch); live = `<p class="note">每箱 ${calc.a}×${calc.b}×${calc.c}=${calc.perBox} 块，净重 ${calc.netG} g，包材 ${calc.packG} g，毛重 ${calc.grossG} g，体积 ${calc.size}，Wh ${calc.wh}。</p>`; }
      catch (err) { live = `<p class="note">${esc(err.message)}</p>`; }
    }
    const canToggle = sch && (sch.status === "已生效" || sch.status === "已审核" || sch.status === "已停用");
    const form = sch ? kit().modal({
      maskId: "appModalMask", size: "wide", kind: "form", title: editing.isNew ? "新增包装方案" : "编辑包装方案",
      body: `<div class="form-grid">
      <div class="section-title">基础信息</div>
      ${field("scId", "方案编码", sch.id, true, editing.isNew ? "" : "disabled")}${field("scName", "方案名称", sch.name, true, "span-2")}
      ${select("scSku", "关联SKU", sch.sku, s.products.map((p) => ({ value: p.sku, label: p.sku + " " + p.name })), true, "span-2")}
      ${select("scType", "方案类型", sch.type, ["标准包装", "OEM包装"])}
      ${field("scCustomer", "适用客户", sch.customer)}${select("scChannel", "适用渠道", sch.channel, ["默认", "B2B", "B2D", "FBA"])}${select("scDefault", "默认方案", sch.isDefault ? "是" : "否", ["是", "否"])}
      <div class="section-title">包装层级</div>
      ${select("scLiner", "内衬/胶盘", sch.liner || "", [{ value: "", label: "不使用" }].concat(mats("内衬/胶盘", "L0").map((m) => ({ value: m.code, label: m.code + " " + m.name }))), false, "span-2")}
      ${select("scL1", "产品包装盒", sch.l1, mats("产品包装盒", "L1").map((m) => ({ value: m.code, label: m.code + " " + m.name + (m.status === "停用" ? "（停用）" : "") })), true, "span-2")}
      ${field("scA", "产品盒装电池数", sch.qtyA, true)}
      ${select("scL2", "小包装盒", sch.l2, mats("小包装盒", "L2").map((m) => ({ value: m.code, label: m.code + " " + m.name })), true, "span-2")}
      ${field("scB", "小盒装产品盒数", sch.n, true)}
      ${select("scL3", "大外箱", sch.l3, mats("大外箱", "L3").map((m) => ({ value: m.code, label: m.code + " " + m.name })), true, "span-2")}
      ${field("scC", "外箱装小盒数", sch.m, true)}
      ${field("scRemark", "备注", sch.remark)}
      ${canToggle ? kit().switchField("scStatus", sch.status !== "已停用") : `<div><span class="lbl">状态</span><div>${statusTag(sch.status || "草稿")}</div></div>`}
    </div>${live}`,
      footer: `<button class="btn secondary" type="button" id="mdCancel">取消</button><button class="btn" type="button" id="scSave">保存</button>`
    }) : "";
    const view = uiState.schView ? s.schemes.find((x) => x.id === uiState.schView) : null;
    let detail = "";
    if (view) {
      let calc = null;
      try { calc = WMS_MASTER.schemeCalc(s, view); } catch (err) { calc = { perBox: "—", grossG: "—", size: err.message, wh: "—" }; }
      detail = kit().modal({
        maskId: "appModalMask", size: "wide", kind: "detail", title: "包装方案详情",
        body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
          ${kvItem("方案编码", esc(view.id))}${kvItem("方案名称", esc(view.name || view.id))}${kvItem("SKU", esc(view.sku))}
          ${kvItem("适用客户", esc(view.customer))}${kvItem("适用渠道", esc(view.channel))}${kvItem("状态", statusTag(view.status))}
          ${kvItem("版本", "v" + view.version)}${kvItem("每箱数量", String(calc.perBox))}${kvItem("毛重 / 尺寸 / Wh", `${calc.grossG} g · ${esc(calc.size)} · ${calc.wh}`)}
        </div></div>
        <div class="pack-layers"><article class="layer l1"><div class="lv">产品包装盒</div><div class="code">${esc(view.l1)}</div><div>${view.qtyA} 块/盒</div></article><article class="layer l2"><div class="lv">小包装盒</div><div class="code">${esc(view.l2)}</div><div>${view.n} 盒/小盒</div></article><article class="layer l3"><div class="lv">大外箱</div><div class="code">${esc(view.l3)}</div><div>${view.m} 小盒/箱</div></article></div>
        <div class="modal-section"><h3>审核信息</h3><div class="kv-grid">${kvItem("提交人", esc(view.submitter))}${kvItem("审核人", esc(view.reviewer))}${kvItem("结果", esc(view.reviewResult))}${kvItem("意见", esc(view.reviewNote))}</div>
        ${view.status === "待审核" ? `<div class="form-grid"><label>审核意见<input id="scNote" /></label></div>` : ""}</div>
        <div class="modal-section"><h3>历史版本</h3>${ui().table(["版本", "时间", "操作人", "说明"], (view.versions || []).map((v) => `<tr><td class="num">${v.version}</td><td>${esc((v.time || "").replace("T", " ").slice(0, 19))}</td><td>${esc(v.user)}</td><td>${esc(v.note)}</td></tr>`))}</div>`,
        footer: `${view.status === "待审核" ? `<button class="btn secondary" type="button" data-sc-reject="${esc(view.id)}">审核驳回</button><button class="btn" type="button" data-sc-pass="${esc(view.id)}">审核通过</button>` : `<button class="btn secondary" type="button" id="mdCloseView">关闭</button><button class="btn" type="button" id="scDetailEdit">编辑</button>`}`
      });
    }
    return (form || detail) + schemeImportModal() + schemeToolModal();
  }

  function schemePage() {
    applySchemeHash();
    const s = state();
    const list = s.schemes.filter((row) => {
      if (uiState.schQ && !(row.id + row.sku + (row.name || "")).toLowerCase().includes(uiState.schQ.toLowerCase())) return false;
      if (uiState.schSku && row.sku !== uiState.schSku) return false;
      if (uiState.schStatus && row.status !== uiState.schStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.schPage);
    uiState.schPage = info.page;
    const rows = info.rows.map((row) => {
      let per = "—";
      try { per = WMS_MASTER.schemeCalc(s, row).perBox; } catch (e) {}
      const actions = [linkBtn("详情", `data-sc-view="${esc(row.id)}"`), linkBtn("编辑", `data-sc-edit="${esc(row.id)}"`), linkBtn("复制", `data-sc-copy="${esc(row.id)}"`)];
      if (row.status === "草稿") actions.push(linkBtn("提交审核", `data-sc-submit="${esc(row.id)}"`));
      actions.push(linkBtn("删除", `data-ask-confirm="sc:${esc(row.id)}"`, true));
      return `<tr><td>${esc(row.id)}</td><td>${esc(row.sku)}</td><td>${esc(row.customer)}</td><td>${esc(row.channel)}</td><td class="num">${per}</td><td class="num">${row.version}</td><td>${statusTag(row.status)}</td>
        <td>${kit().ops(actions)}</td></tr>`;
    });
    const listHtml = `<div class="list-card"><div class="toolbar">
        <input id="scQ" placeholder="方案编码、SKU" value="${esc(uiState.schQ)}" />
        <select id="scSkuQ"><option value="">SKU</option>${s.products.map((p) => `<option ${uiState.schSku === p.sku ? "selected" : ""}>${p.sku}</option>`).join("")}</select>
        <select id="scStatusQ"><option value="">状态</option>${["草稿", "待审核", "已生效", "已停用"].map((t) => `<option ${uiState.schStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button class="btn" type="button" id="scFilter">查询</button><button class="btn secondary" type="button" id="scReset">重置</button>
      </div>
      <div class="toolbar list-actions"><button class="btn secondary" type="button" id="scExport">导出</button><button class="btn secondary" type="button" id="schImportOpen">导入</button><button class="btn secondary" type="button" id="scRecommend">智能推荐</button><button class="btn secondary" type="button" id="scQuery">包装查询</button><button class="btn secondary" type="button" id="scMix">混装计算</button><button class="btn" type="button" id="scNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["方案", "SKU", "客户", "渠道", "每箱数量", "版本", "状态", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="8">${ui().emptyHtml("没有包装方案", "调整筛选或新增方案。")}</td></tr>`}</tbody></table></div>
      ${pager("sch", info)}</div>`;
    return head("WMS-0402", `<p class="note">包装结构按产品包装、外包装、运输箱三级维护。方案与 SKU 关联，匹配时同时考虑发货数量和包装规格。</p>${listHtml}${pageModals(schemeModals())}`);
  }

  function bomLabelOf(product, scheme) {
    if (scheme && scheme.customer && scheme.customer !== "通用") return "OEM·" + scheme.customer;
    return product && product.oem ? "OEM" : "CS标品";
  }
  function bomMat(s, code) {
    return (s.materials || []).find((m) => m.code === code) || { code: code || "—", name: "—", ppwr: "—", l: 0, w: 0, h: 0 };
  }
  function bomNest(sch) {
    const n = Math.min(Number(sch.n) || 0, 10);
    const m = Math.min(Number(sch.m) || 0, 6);
    const boxes = [];
    for (let i = 0; i < m; i++) {
      const x = 16 + (i % 3) * 112;
      const y = 34 + Math.floor(i / 3) * 64;
      let cells = "";
      for (let k = 0; k < n; k++) {
        cells += `<rect x="${22 + (i % 3) * 112 + (k % 5) * 19}" y="${50 + Math.floor(i / 3) * 64 + Math.floor(k / 5) * 18}" width="15" height="14" rx="2" fill="var(--brand-hl)" stroke="var(--layer-1)"/>`;
      }
      boxes.push(`<rect x="${x}" y="${y}" width="104" height="56" rx="6" fill="var(--surface)" stroke="var(--layer-2)" stroke-width="1.5"/>${cells}<text x="${x + 6}" y="${y + 12}" font-size="9" fill="var(--brand)">L2 ${esc(sch.l2)}×${esc(sch.n)}</text>`);
    }
    return `<svg class="scan-nest bom-nest" viewBox="0 0 360 170" role="img" aria-label="三层包装示意">
      <rect x="4" y="4" width="352" height="162" rx="10" fill="var(--brand-hl)" stroke="var(--brand)" stroke-width="2"/>
      <text x="16" y="24" font-size="12" font-weight="700" fill="var(--brand)">L3 大外箱 ${esc(sch.l3)} · ${esc(sch.m)} 小盒</text>
      ${boxes.join("")}
    </svg>`;
  }
  function bomDgText(s, sku) {
    const p = (s.products || []).find((x) => x.sku === sku);
    if (!p || !p.un) return "非危险品 · 普货";
    try { return WMS_OPS.dgCheck(s, sku).note; } catch (err) { return err.message; }
  }
  function bomFiltered(s) {
    return (s.schemes || []).filter((row) => {
      const p = (s.products || []).find((x) => x.sku === row.sku);
      const label = bomLabelOf(p, row);
      if (uiState.bomQ && !(row.sku + row.id + (row.name || "")).toLowerCase().includes(uiState.bomQ.toLowerCase())) return false;
      if (uiState.bomLabel === "CS标品" && label !== "CS标品") return false;
      if (uiState.bomLabel === "OEM" && label.indexOf("OEM") !== 0) return false;
      if (uiState.bomChannel && row.channel !== uiState.bomChannel) return false;
      if (uiState.bomStatus && row.status !== uiState.bomStatus) return false;
      return true;
    });
  }
  function bomPanel(s, row) {
    if (!row) return `<div class="list-card block-gap"><div class="bom-empty">${ui().emptyHtml("请选择一条包装方案", "点击上方列表中的SKU，查看三层包装BOM。")}</div></div>`;
    const p = (s.products || []).find((x) => x.sku === row.sku);
    const l1 = bomMat(s, row.l1);
    const l2 = bomMat(s, row.l2);
    const l3 = bomMat(s, row.l3);
    let calc = { perBox: "—", grossG: "—", size: "—", wh: "—" };
    try { calc = WMS_MASTER.schemeCalc(s, row); } catch (err) { calc.size = err.message; }
    const grossKg = calc.grossG === "—" ? "—" : (Number(calc.grossG) / 1000).toFixed(2);
    return `<div class="list-card block-gap bom-card">
      <div class="bom-hd">
        <h2>编辑方案 · <span class="mono">${esc(row.sku)}</span>（${esc(bomLabelOf(p, row))}）</h2>
        <div class="bom-hd-actions">
          <button class="btn secondary" type="button" data-sc-view="${esc(row.id)}">详情</button>
          ${row.status === "草稿" ? `<button class="btn secondary" type="button" data-sc-submit="${esc(row.id)}">提交审核</button>` : ""}
          <button class="btn secondary" type="button" id="bomQuery">包装查询</button>
          <button class="btn" type="button" data-sc-edit="${esc(row.id)}">编辑</button>
        </div>
      </div>
      <div class="bom-grid">
        <div class="bom-layers">
          <article class="bom-layer">
            <div class="lv">① 产品包装盒（${esc(row.qtyA || 1)}块/盒）</div>
            <div class="code mono">${esc(row.l1)}</div>
            <div>${esc(l1.name)}</div>
            <div class="muted">${esc([l1.inL || l1.l, l1.inW || l1.w, l1.inH || l1.h].join("×"))} mm${row.liner ? " · 内衬 " + esc(row.liner) : ""}</div>
          </article>
          <article class="bom-layer">
            <div class="lv">② 小包装盒 · 每盒产品盒数 N</div>
            <div class="bom-layer-row"><div><div class="code mono">${esc(row.l2)}</div><div>${esc(l2.name)}</div></div><b class="num">${esc(row.n)}</b></div>
            <div class="muted">${esc([l2.inL || l2.l, l2.inW || l2.w, l2.inH || l2.h].join("×"))} mm · 每小盒 ${esc(row.n)} 个产品盒</div>
          </article>
          <article class="bom-layer">
            <div class="lv">③ 大外箱 · 每箱小盒数 M</div>
            <div class="bom-layer-row"><div><div class="code mono">${esc(row.l3)}</div><div>${esc(l3.name)}</div></div><b class="num">${esc(row.m)}</b></div>
            <div class="muted">${esc(calc.size)} mm · 适用渠道 ${esc(row.channel || "默认")}</div>
          </article>
        </div>
        <div class="bom-side">
          ${bomNest(row)}
          <div class="kv-grid">
            ${kvItem("每箱电池数", calc.perBox + " 块")}
            ${kvItem("整箱毛重", grossKg + " kg")}
            ${kvItem("外箱尺寸", esc(calc.size) + " mm")}
            ${kvItem("整箱 Wh", String(calc.wh))}
            ${kvItem("DG判定", esc(bomDgText(s, row.sku)))}
            ${kvItem("PPWR包材", esc(l3.ppwr || l3.material || "可回收纸包装"))}
          </div>
        </div>
      </div>
    </div>`;
  }
  function bomPage() {
    const s = state();
    const list = bomFiltered(s);
    const info = pageSlice(list, uiState.bomPage);
    uiState.bomPage = info.page;
    if (!list.some((row) => row.id === uiState.bomSel)) uiState.bomSel = (list[0] && list[0].id) || "";
    const selected = list.find((row) => row.id === uiState.bomSel) || null;
    const covered = (s.products || []).filter((p) => (s.schemes || []).some((sch) => sch.sku === p.sku && (sch.status === "已生效" || sch.status === "已审核"))).length;
    const total = (s.products || []).length;
    const rate = total ? ((covered / total) * 100).toFixed(1) : "0.0";
    const rows = info.rows.map((row) => {
      const p = (s.products || []).find((x) => x.sku === row.sku);
      let per = "—";
      let gross = "—";
      try {
        const calc = WMS_MASTER.schemeCalc(s, row);
        per = calc.perBox;
        gross = (calc.grossG / 1000).toFixed(2);
      } catch (e) {}
      const actions = [linkBtn("详情", `data-sc-view="${esc(row.id)}"`), linkBtn("编辑", `data-sc-edit="${esc(row.id)}"`)];
      if (row.status === "草稿") actions.push(linkBtn("提交审核", `data-sc-submit="${esc(row.id)}"`));
      actions.push(linkBtn("删除", `data-ask-confirm="sc:${esc(row.id)}"`, true));
      return `<tr class="${row.id === uiState.bomSel ? "is-selected" : ""}" data-bom="${esc(row.id)}">
        <td class="mono">${esc(row.sku)}</td><td>${esc(bomLabelOf(p, row))}</td><td>${esc(row.channel || "默认")}</td>
        <td class="mono">${esc(row.l1)}</td><td class="mono">${esc(row.l2)}×${esc(row.n)}</td><td class="mono">${esc(row.l3)}×${esc(row.m)}</td>
        <td class="num">${per}</td><td class="num">${gross}</td><td>${statusTag(row.status)}</td><td class="num">v${esc(row.version)}</td>
        <td>${kit().ops(actions)}</td></tr>`;
    });
    return head("WMS-0409", `<div class="list-card">
      <div class="toolbar">
        <input id="bomQ" class="filter-key" placeholder="SKU/系列" value="${esc(uiState.bomQ)}" />
        <select id="bomLabelQ"><option value="">客户标</option>${["CS标品", "OEM"].map((t) => `<option ${uiState.bomLabel === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="bomChannelQ"><option value="">渠道</option>${["默认", "B2B", "B2D", "FBA"].map((t) => `<option ${uiState.bomChannel === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <select id="bomStatusQ"><option value="">方案状态</option>${["草稿", "待审核", "已生效", "已停用"].map((t) => `<option ${uiState.bomStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button class="btn" type="button" id="bomFilter">查询</button><button class="btn secondary" type="button" id="bomReset">重置</button>
      </div>
      <div class="toolbar list-actions"><span class="muted">覆盖率 ${covered} / ${total} = ${rate}%</span><button class="btn secondary" type="button" id="scExport">导出</button><button class="btn secondary" type="button" id="schImportOpen">导入/审核</button><button class="btn secondary" type="button" id="scNew">新增</button><button class="btn" type="button" id="scRecommend">批量智能推荐</button></div>
      <div class="table-wrap"><table><thead><tr>${["SKU", "客户标", "渠道", "产品盒", "小盒×N", "外箱×M", "每箱块数", "毛重kg", "状态", "版本", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows.join("") || `<tr><td colspan="11">${ui().emptyHtml("没有包装方案", "调整筛选或新增方案。")}</td></tr>`}</tbody></table></div>
      ${pager("bom", info)}</div>
      ${bomPanel(s, selected)}
      ${pageModals(schemeModals())}`);
  }

  function closeForms() {
    uiState.form = null;
    uiState.errors = {};
    uiState.whView = "";
    document.body.classList.remove("modal-open");
    uiState.zoneView = "";
    uiState.locView = "";
    uiState.matView = "";
    uiState.schView = "";
    uiState.schTool = "";
    uiState.schReturn = "";
    uiState.schFromPack = "";
    uiState.recError = "";
    uiState.mixError = "";
    uiState.schImportOpen = false;
    uiState.schBusy = false;
    uiState.schImportStep = "upload";
    uiState.schFile = null;
    uiState.schPreview = null;
    uiState.locBatch = false;
    uiState.locPreview = null;
    uiState.locPrintPreview = false;
    uiState.matImage = "";
    uiState.confirm = null;
    uiState.discardOpen = false;
    uiState.formSnap = "";
    uiState.formStash = null;
  }

  function modalKind() {
    if (uiState.confirm || uiState.discardOpen) return "confirm";
    if (uiState.whView || uiState.zoneView || uiState.locView || uiState.matView || uiState.schView || uiState.locPrintPreview) return "detail";
    if (uiState.form || uiState.locBatch || uiState.schImportOpen || uiState.schTool) return "form";
    return "";
  }
  function anyModalOpen() { return !!modalKind(); }
  function formDirty() {
    if (!uiState.formSnap) return false;
    if (!(uiState.form || uiState.locBatch || uiState.schImportOpen)) return false;
    return kit().snapshot() !== uiState.formSnap;
  }
  function requestClose(rerender) {
    if (uiState.discardOpen) { uiState.discardOpen = false; rerender(); return; }
    if (uiState.confirm) { uiState.confirm = null; rerender(); return; }
    if (formDirty() || (uiState.schImportOpen && (uiState.schFile || uiState.schImportStep === "preview"))) {
      uiState.formStash = kit().stashModal();
      uiState.discardOpen = true;
      rerender();
      return;
    }
    const back = uiState.schReturn;
    const fromPackTool = back && (uiState.schTool === "recommend" || uiState.schTool === "mix");
    if (fromPackTool) clearPackAssist();
    closeForms();
    if (fromPackTool) {
      location.hash = back;
      return;
    }
    rerender();
    restoreScroll();
  }
  function applyStatus(setter, code, next, prev) {
    if (next === prev) return;
    setter(state(), code, next);
  }

  function bind(ctx) {
    if (!/^#\/f\/WMS-03|^#\/f\/WMS-040|^#\/f\/WMS-27/.test(location.hash || "")) return;
    const rerender = () => ctx.render();
    document.querySelectorAll("[data-page]").forEach((btn) => {
      btn.onclick = () => {
        const kind = btn.dataset.page;
        const dir = Number(btn.dataset.dir);
        if (kind === "wh") uiState.whPage += dir;
        if (kind === "zone") uiState.zonePage += dir;
        if (kind === "loc") uiState.locPage += dir;
        if (kind === "mat") uiState.matPage += dir;
        if (kind === "sch") uiState.schPage += dir;
        if (kind === "bom") uiState.bomPage += dir;
        rerender();
      };
    });
    const click = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    const openNew = (fn) => { rememberScroll(); closeForms(); fn(); rerender(); };
    click("mdCancel", () => requestClose(rerender));
    click("mdCloseView", () => { closeForms(); rerender(); restoreScroll(); });

    click("whFilter", () => { uiState.whQ = val("whQ"); uiState.whType = val("whTypeQ"); uiState.whCountry = val("whCountryQ"); uiState.whStatus = val("whStatusQ"); uiState.whPage = 1; rerender(); });
    click("whReset", () => { uiState.whQ = uiState.whType = uiState.whCountry = uiState.whStatus = ""; uiState.whPage = 1; rerender(); });
    click("whNew", () => openNew(() => { uiState.form = { kind: "wh", isNew: true, data: { code: "", name: "", type: "成品仓", country: "CN", province: "", city: "", address: "", zip: "", contact: "", phone: "", tz: "Asia/Shanghai", attr: "国内仓", eu: false, pmc: false, defaultShip: false, shipAddress: "", modules: ["存储", "出库"], status: "启用", remark: "" } }; }));
    click("whExport", () => download("仓库档案.csv", [["仓库编码", "名称", "类型", "国家", "时区", "是否EU", "PMC贴标", "默认发货地址", "启用模块", "状态"]].concat(state().warehouses.map((w) => [w.code, w.name, w.type, w.country, w.tz, yn(w.eu), yn(w.pmc), shipAddressOf(w), moduleText(w.modules), w.status || "启用"]))));
    click("whImport", () => openNew(() => { uiState.importText = ""; uiState.form = { kind: "whImport" }; }));
    click("whTpl", () => download("仓库导入模板.csv", [["仓库编码", "名称", "类型", "国家", "时区", "是否EU", "PMC贴标", "默认发货地址", "启用模块"], ["WH999", "示例仓", "成品仓", "CN", "Asia/Shanghai", "否", "否", "示例发货地址", "存储/出库"]]));
    const whFile = document.getElementById("whFile");
    if (whFile) whFile.onchange = () => readFile(whFile, (text) => { uiState.importText = text; rerender(); });
    click("whImportGo", () => ctx.run(() => {
      const lines = (val("whImportText") || uiState.importText).split(/\r?\n/).filter(Boolean);
      let ok = 0; const fails = [];
      lines.slice(1).forEach((line, i) => {
        const c = line.split(/,|\t/).map((s) => s.replace(/^"|"$/g, "").trim());
        try { WMS_MASTER.saveWarehouse(state(), { code: c[0], name: c[1], type: c[2] || "成品仓", country: c[3] || "CN", tz: c[4] || "Asia/Shanghai", eu: c[5] === "是", pmc: c[6] === "是", shipAddress: c[7] || "", address: c[7] || "", modules: c[8] || "存储/出库", attr: (c[3] === "CN" ? "国内仓" : "海外仓"), status: "启用" }, true); ok += 1; }
        catch (err) { fails.push("第" + (i + 2) + "行 " + err.message); }
      });
      if (fails.length) throw new Error("成功 " + ok + "，失败 " + fails.length + "：" + fails.join("；"));
      closeForms();
    }, "仓库导入完成"));
    document.querySelectorAll("[data-wh-edit]").forEach((btn) => { btn.onclick = () => openNew(() => { uiState.form = { kind: "wh", isNew: false, data: Object.assign({}, state().warehouses.find((w) => w.code === btn.dataset.whEdit)) }; }); });
    document.querySelectorAll("[data-wh-view]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.whView = btn.dataset.whView; rerender(); }; });
    click("whDetailEdit", () => {
      const row = state().warehouses.find((w) => w.code === uiState.whView);
      closeForms();
      uiState.form = { kind: "wh", isNew: false, data: Object.assign({}, row) };
      rerender();
    });
    document.querySelectorAll("[data-mod-pick]").forEach((box) => {
      box.onclick = (ev) => {
        if (ev.target.closest(".check")) return;
        const input = document.getElementById(box.dataset.modPick);
        if (input) input.checked = !input.checked;
      };
    });
    click("whSave", () => {
      captureWhDraft();
      ctx.run(() => {
        const isNew = uiState.form.isNew;
        const next = uiState.form.data.status || "启用";
        const prev = isNew ? "启用" : ((state().warehouses.find((w) => w.code === uiState.form.data.code) || {}).status || "启用");
        const payload = Object.assign({}, uiState.form.data, { status: isNew ? next : prev });
        WMS_MASTER.saveWarehouse(state(), payload, isNew);
        if (!isNew) applyStatus(WMS_MASTER.setWarehouseStatus, payload.code, next, prev);
        closeForms();
      }, "仓库已保存");
      restoreScroll();
    });

    click("znFilter", () => { uiState.zoneQ = val("znQ"); uiState.zoneWh = val("znWhQ"); uiState.zoneType = val("znTypeQ"); uiState.zoneStatus = val("znStatusQ"); uiState.zonePage = 1; rerender(); });
    click("znReset", () => { uiState.zoneQ = uiState.zoneWh = uiState.zoneType = uiState.zoneStatus = ""; uiState.zonePage = 1; rerender(); });
    click("znNew", () => openNew(() => { uiState.form = { kind: "zone", isNew: true, data: { code: "", name: "", wh: state().currentWh, type: "存储区", desc: "", mixSku: true, mixBatch: true, temp: "常温", humidity: "常规", status: "启用", remark: "" } }; }));
    click("znExport", () => download("库区档案.csv", [["库区编码", "名称", "仓库", "类型", "混放SKU", "混放批次", "状态"]].concat(state().zones.map((z) => [z.code, z.name, z.wh, z.typeName || z.type, z.mixSku ? "是" : "否", z.mixBatch ? "是" : "否", z.status || "启用"]))));
    click("znImport", () => openNew(() => { uiState.importText = ""; uiState.form = { kind: "znImport" }; }));
    click("znTpl", () => download("库区导入模板.csv", [["库区编码", "名称", "仓库编码", "类型", "混放SKU", "混放批次"], ["TMP", "临时区", "WH755", "存储区", "是", "是"]]));
    const znFile = document.getElementById("znFile");
    if (znFile) znFile.onchange = () => readFile(znFile, (text) => { uiState.importText = text; rerender(); });
    click("znImportGo", () => ctx.run(() => {
      const lines = (val("znImportText") || uiState.importText).split(/\r?\n/).filter(Boolean);
      let ok = 0; const fails = [];
      lines.slice(1).forEach((line, i) => {
        const c = line.split(/,|\t/).map((s) => s.replace(/^"|"$/g, "").trim());
        try { WMS_MASTER.saveZone(state(), { code: c[0], name: c[1], wh: c[2], type: c[3] || "存储区", mixSku: c[4] !== "否", mixBatch: c[5] !== "否", status: "启用" }, true); ok += 1; }
        catch (err) { fails.push("第" + (i + 2) + "行 " + err.message); }
      });
      if (fails.length) throw new Error("成功 " + ok + "，失败 " + fails.length + "：" + fails.join("；"));
      closeForms();
    }, "库区导入完成"));
    document.querySelectorAll("[data-zn-edit]").forEach((btn) => { btn.onclick = () => openNew(() => { const row = state().zones.find((z) => z.code === btn.dataset.znEdit); uiState.form = { kind: "zone", isNew: false, data: Object.assign({}, row) }; }); });
    document.querySelectorAll("[data-zn-view]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.zoneView = btn.dataset.znView; rerender(); }; });
    click("znDetailEdit", () => {
      const row = state().zones.find((z) => z.code === uiState.zoneView);
      closeForms();
      uiState.form = { kind: "zone", isNew: false, data: Object.assign({}, row) };
      rerender();
    });
    click("znSave", () => ctx.run(() => {
      const isNew = uiState.form.isNew;
      const next = kit().switchOn("znStatus") ? "启用" : "停用";
      const origin = uiState.form.data.code;
      const prev = isNew ? "启用" : ((state().zones.find((z) => z.code === origin) || {}).status || "启用");
      const saved = WMS_MASTER.saveZone(state(), { origin, code: val("znCode") || origin, name: val("znName"), wh: val("znWh"), type: val("znType"), desc: val("znDesc"), mixSku: val("znMixSku") === "是", mixBatch: val("znMixBatch") === "是", temp: val("znTemp"), humidity: val("znHum"), status: isNew ? next : prev, remark: val("znRemark") }, isNew);
      if (!isNew) applyStatus(WMS_MASTER.setZoneStatus, saved || origin, next, prev);
      if ((location.hash || "").indexOf("WMS-0303") >= 0 && saved) {
        const row = state().zones.find((z) => z.code === saved);
        if (row) { uiState.stWh = row.wh; uiState.stZone = row.code; }
      }
      closeForms();
    }, "库区已保存"));
    const znWh = document.getElementById("znWh");
    if (znWh) znWh.onchange = () => { uiState.form.data.wh = znWh.value; rerender(); };

    click("lcFilter", () => { uiState.locQ = val("lcQ"); uiState.locWh = val("lcWhQ"); uiState.locZone = val("lcZoneQ"); uiState.locType = val("lcTypeQ"); uiState.locStatus = val("lcStatusQ"); uiState.locPage = 1; rerender(); });
    click("lcReset", () => { uiState.locQ = uiState.locWh = uiState.locZone = uiState.locType = uiState.locStatus = ""; uiState.locPage = 1; rerender(); });
    document.querySelectorAll("[data-stwh]").forEach((btn) => { btn.onclick = () => { uiState.stWh = btn.dataset.stwh; uiState.stZone = ""; rerender(); }; });
    document.querySelectorAll("[data-stzone]").forEach((btn) => { btn.onclick = () => { uiState.stZone = btn.dataset.stzone; rerender(); }; });
    click("stZnNew", () => openNew(() => {
      const wh = uiState.stWh || (state().warehouses[0] && state().warehouses[0].code) || state().currentWh;
      uiState.form = { kind: "zone", isNew: true, data: { code: "", name: "", wh, type: "存储区", desc: "", mixSku: true, mixBatch: true, temp: "常温", humidity: "常规", status: "启用", remark: "" } };
    }));
    click("lcNew", () => openNew(() => {
      const s = state();
      const z = s.zones.find((x) => x.code === uiState.stZone) || s.zones.find((x) => x.wh === (uiState.stWh || s.currentWh)) || s.zones[0];
      uiState.form = { kind: "loc", isNew: true, data: { code: "", name: "", wh: z.wh, zone: z.code, type: "整箱位", shelf: "", level: "", bin: "", capacity: 20, unit: "件", maxKg: 500, pickSeq: 10, mixSku: true, mixBatch: true, status: "启用" } };
    }));
    document.querySelectorAll("[data-lc-edit]").forEach((btn) => { btn.onclick = () => openNew(() => { uiState.form = { kind: "loc", isNew: false, data: Object.assign({}, state().locations.find((l) => l.code === btn.dataset.lcEdit)) }; }); });
    document.querySelectorAll("[data-lc-view]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.locView = btn.dataset.lcView; rerender(); }; });
    click("lcDetailEdit", () => {
      const row = state().locations.find((l) => l.code === uiState.locView);
      closeForms();
      uiState.form = { kind: "loc", isNew: false, data: Object.assign({}, row) };
      rerender();
    });
    click("lcSave", () => ctx.run(() => {
      const z = WMS_MASTER.zone(state(), val("lcZone"));
      const isNew = uiState.form.isNew;
      const next = kit().switchOn("lcStatus") ? "启用" : "停用";
      const origin = uiState.form.data.code;
      const prev = isNew ? "启用" : ((state().locations.find((l) => l.code === origin) || {}).status || "启用");
      WMS_MASTER.saveLocation(state(), { origin, code: val("lcCode") || origin, name: val("lcName"), zone: z.code, type: val("lcType"), shelf: val("lcShelf"), level: val("lcLevel"), bin: val("lcBin"), capacity: val("lcCap"), unit: val("lcUnit"), maxKg: val("lcKg"), pickSeq: val("lcSeq"), mixSku: val("lcMixSku") === "是", mixBatch: val("lcMixBatch") === "是", status: isNew ? next : prev }, isNew);
      if (!isNew) applyStatus(WMS_MASTER.setLocationStatus, val("lcCode") || origin, next, prev);
      if ((location.hash || "").indexOf("WMS-0303") >= 0) {
        uiState.stWh = z.wh;
        uiState.stZone = z.code;
      }
      closeForms();
    }, "库位已保存"));
    const lcZone = document.getElementById("lcZone");
    if (lcZone) lcZone.onchange = () => { const z = state().zones.find((x) => x.code === lcZone.value); uiState.form.data.zone = z.code; uiState.form.data.wh = z.wh; rerender(); };
    click("lcBatch", () => openNew(() => { uiState.locZone = uiState.stZone || uiState.locZone; uiState.locBatch = true; }));
    click("btPreview", () => { try { uiState.locPreview = WMS_MASTER.previewBatch(state(), { zone: val("btZone"), shelfFrom: val("btShelfFrom"), shelfTo: val("btShelfTo"), levelFrom: val("btLevelFrom"), levelTo: val("btLevelTo"), binFrom: val("btBinFrom"), binTo: val("btBinTo") }); rerender(); } catch (err) { ctx.fail(err.message); } });
    click("btCreate", () => ctx.run(() => {
      const result = WMS_MASTER.createBatch(state(), { zone: val("btZone"), shelfFrom: val("btShelfFrom"), shelfTo: val("btShelfTo"), levelFrom: val("btLevelFrom"), levelTo: val("btLevelTo"), binFrom: val("btBinFrom"), binTo: val("btBinTo"), type: val("btType"), capacity: val("btCap"), pickSeq: val("btSeq"), mixSku: true, mixBatch: true });
      uiState.locPreview = result.preview;
      if (result.fail) throw new Error("成功 " + result.ok + " 个，失败 " + result.fail + " 个：" + result.fails.map((f) => f.code + f.reason).join("；"));
      closeForms();
    }, "库位已批量生成"));
    click("lcImport", () => openNew(() => { uiState.form = { kind: "locImport" }; }));
    click("lcTpl", () => download("库位导入模板.csv", [["库位编码", "名称", "库区编码", "类型", "货架", "层", "格", "容量", "单位", "承重", "拣货顺序", "混放SKU", "混放批次"], ["WH755-03-A1", "03-A1", "WH755-STO", "整箱位", "03", "A", "1", "20", "件", "500", "10", "是", "是"]]));
    const lcFile = document.getElementById("lcFile");
    if (lcFile) lcFile.onchange = () => readFile(lcFile, (text) => { uiState.locImport = text; rerender(); });
    click("lcImportGo", () => ctx.run(() => {
      const result = WMS_MASTER.importLocations(state(), val("lcImportText") || uiState.locImport);
      if (result.fail) throw new Error("成功 " + result.ok + "，失败 " + result.fail + "：" + result.fails.map((f) => "第" + f.row + "行 " + f.reason).join("；"));
      closeForms();
    }, "库位导入完成"));
    click("lcExport", () => download("库位档案.csv", [["库位编码", "名称", "仓库", "库区", "类型", "容量", "状态"]].concat(state().locations.map((l) => [l.code, l.name, l.wh, l.zone, l.type, l.capacity, l.status || "启用"]))));
    const pickAll = document.getElementById("lcPickAll");
    const locBoxes = [...document.querySelectorAll("[data-loc-pick]")];
    if (pickAll) {
      const picked = locBoxes.filter((box) => box.checked).length;
      pickAll.indeterminate = picked > 0 && picked < locBoxes.length;
      pickAll.onchange = () => {
        const codes = locBoxes.map((box) => box.dataset.locPick);
        if (pickAll.checked) codes.forEach((code) => { if (!uiState.locPrint.includes(code)) uiState.locPrint.push(code); });
        else uiState.locPrint = uiState.locPrint.filter((code) => !codes.includes(code));
        rerender();
      };
    }
    locBoxes.forEach((box) => { box.onchange = () => { const code = box.dataset.locPick; if (box.checked) { if (!uiState.locPrint.includes(code)) uiState.locPrint.push(code); } else uiState.locPrint = uiState.locPrint.filter((c) => c !== code); rerender(); }; });
    click("lcClearPick", () => { uiState.locPrint = []; rerender(); });
    click("lcPrint", () => { if (!uiState.locPrint.length) { ctx.fail("请先勾选要打印的库位"); return; } rememberScroll(); uiState.locPrintPreview = true; rerender(); });
    click("lcPrintGo", () => window.print());

    click("mtFilter", () => { uiState.matQ = val("mtQ"); uiState.matCat = val("mtCatQ"); uiState.matStatus = val("mtStatusQ"); uiState.matPage = 1; rerender(); });
    click("mtReset", () => { uiState.matQ = uiState.matCat = uiState.matStatus = ""; uiState.matPage = 1; rerender(); });
    click("mtNew", () => openNew(() => { uiState.form = { kind: "mat", isNew: true, data: { code: "", name: "", category: "产品包装盒", spec: "", desc: "", status: "启用", inL: 20, inW: 20, inH: 40, outL: 24, outW: 24, outH: 44, tareG: 8, loadKg: 1, material: "纸质", recycle: true, ppwr: "", oem: false, customer: "", price: 1, unit: "个", supplier: "", remark: "", image: "" } }; }));
    document.querySelectorAll("[data-mt-edit]").forEach((btn) => { btn.onclick = () => openNew(() => { uiState.form = { kind: "mat", isNew: false, data: Object.assign({}, state().materials.find((m) => m.code === btn.dataset.mtEdit)) }; uiState.matImage = uiState.form.data.image; }); });
    document.querySelectorAll("[data-mt-view]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.matView = btn.dataset.mtView; rerender(); }; });
    click("mtDetailEdit", () => {
      const row = state().materials.find((m) => m.code === uiState.matView);
      closeForms();
      uiState.form = { kind: "mat", isNew: false, data: Object.assign({}, row) };
      uiState.matImage = row.image || "";
      rerender();
    });
    click("mtSave", () => ctx.run(() => {
      const isNew = uiState.form.isNew;
      const next = kit().switchOn("mtStatus") ? "启用" : "停用";
      const code = val("mtCode") || uiState.form.data.code;
      const prev = isNew ? "启用" : ((state().materials.find((m) => m.code === code) || {}).status || "启用");
      WMS_MASTER.saveMaterial(state(), { code, name: val("mtName"), category: val("mtCat"), spec: val("mtSpec"), desc: val("mtDesc"), status: isNew ? next : prev, inL: val("mtInL"), inW: val("mtInW"), inH: val("mtInH"), outL: val("mtOutL"), outW: val("mtOutW"), outH: val("mtOutH"), tareG: val("mtTare"), loadKg: val("mtLoad"), material: val("mtMat"), recycle: val("mtRecycle") === "是", ppwr: val("mtPpwr"), oem: val("mtOem") === "是", customer: val("mtCustomer"), price: val("mtPrice"), unit: val("mtUnit"), supplier: val("mtSupplier"), remark: val("mtRemark"), image: uiState.matImage || uiState.form.data.image }, isNew);
      if (!isNew && next !== prev) {
        const used = WMS_MASTER.setMaterialStatus(state(), code, next);
        closeForms();
        if (next === "停用" && used.length) throw new Error("SAVE_WARN:包材已停用。仍被这些方案引用：" + used.map((s) => s.id).join("、") + "。新方案不能再使用该包材。");
        return;
      }
      closeForms();
    }, "包材已保存"));
    const mtFile = document.getElementById("mtFile");
    if (mtFile) mtFile.onchange = () => {
      const file = mtFile.files && mtFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { uiState.matImage = String(reader.result || ""); rerender(); };
      reader.readAsDataURL(file);
    };
    click("mtImport", () => openNew(() => { uiState.form = { kind: "matImport" }; }));
    click("mtTpl", () => download("包材导入模板.csv", [["编码", "名称", "分类", "内长", "内宽", "内高", "自重g", "承重kg"], ["PB-NEW", "示例产品盒", "产品包装盒", "30", "30", "70", "10", "1"]]));
    const mtImportFile = document.getElementById("mtImportFile");
    if (mtImportFile) mtImportFile.onchange = () => readFile(mtImportFile, (text) => { uiState.importText = text; rerender(); });
    click("mtImportGo", () => ctx.run(() => {
      const lines = (val("mtImportText") || uiState.importText).split(/\r?\n/).filter(Boolean);
      let ok = 0; const fails = [];
      lines.slice(1).forEach((line, i) => {
        const c = line.split(/,|\t/).map((s) => s.replace(/^"|"$/g, "").trim());
        try { WMS_MASTER.saveMaterial(state(), { code: c[0], name: c[1], category: c[2], inL: c[3], inW: c[4], inH: c[5], outL: Number(c[3]) + 4, outW: Number(c[4]) + 4, outH: Number(c[5]) + 4, tareG: c[6], loadKg: c[7], status: "启用" }, true); ok += 1; }
        catch (err) { fails.push("第" + (i + 2) + "行 " + err.message); }
      });
      if (fails.length) throw new Error("成功 " + ok + "，失败 " + fails.length + "：" + fails.join("；"));
      closeForms();
    }, "包材导入完成"));
    click("mtExport", () => download("包材档案.csv", [["编码", "名称", "分类", "规格", "内尺寸", "外尺寸", "自重", "状态"]].concat(state().materials.map((m) => [m.code, m.name, m.category, m.spec || "", [m.inL, m.inW, m.inH].join("x"), [m.outL, m.outW, m.outH].join("x"), m.tareG, m.status]))));

    click("bomFilter", () => { uiState.bomQ = val("bomQ"); uiState.bomLabel = val("bomLabelQ"); uiState.bomChannel = val("bomChannelQ"); uiState.bomStatus = val("bomStatusQ"); uiState.bomPage = 1; rerender(); });
    click("bomReset", () => { uiState.bomQ = uiState.bomLabel = uiState.bomChannel = uiState.bomStatus = ""; uiState.bomPage = 1; rerender(); });
    click("bomQuery", () => { location.hash = "#/f/WMS-0405"; });
    document.querySelectorAll("[data-bom]").forEach((row) => {
      row.onclick = (ev) => {
        if (ev.target.closest("button, a")) return;
        uiState.bomSel = row.dataset.bom;
        rerender();
      };
    });
    click("scFilter", () => { uiState.schQ = val("scQ"); uiState.schSku = val("scSkuQ"); uiState.schStatus = val("scStatusQ"); uiState.schPage = 1; rerender(); });
    click("scReset", () => { uiState.schQ = uiState.schSku = uiState.schStatus = ""; uiState.schPage = 1; rerender(); });
    click("scNew", () => openNew(() => { uiState.form = { kind: "sch", isNew: true, data: { id: "", name: "", sku: state().products[0].sku, customer: "通用", channel: "默认", type: "标准包装", isDefault: false, liner: "", l1: "PB-C18", l2: "SB-50", l3: "CT-A", qtyA: 1, n: 12, m: 8, remark: "", status: "草稿" } }; }));
    click("scRecommend", () => openNew(() => { clearPackAssist(); uiState.schTool = "recommend"; uiState.schReturn = ""; uiState.schFromPack = ""; uiState.recError = ""; }));
    click("scQuery", () => { location.hash = "#/f/WMS-0405"; });
    click("scMix", () => openNew(() => { clearPackAssist(); uiState.schTool = "mix"; uiState.schReturn = ""; uiState.schFromPack = ""; uiState.mixError = ""; }));
    document.querySelectorAll("[data-sc-edit]").forEach((btn) => { btn.onclick = () => openNew(() => { uiState.form = { kind: "sch", isNew: false, data: Object.assign({}, state().schemes.find((s) => s.id === btn.dataset.scEdit)) }; }); });
    document.querySelectorAll("[data-sc-view]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.schView = btn.dataset.scView; rerender(); }; });
    click("scDetailEdit", () => {
      const row = state().schemes.find((s) => s.id === uiState.schView);
      closeForms();
      uiState.form = { kind: "sch", isNew: false, data: Object.assign({}, row) };
      rerender();
    });
    document.querySelectorAll("[data-sc-copy]").forEach((btn) => { btn.onclick = () => ctx.run(() => WMS_MASTER.copyScheme(state(), btn.dataset.scCopy), "方案已复制为草稿"); });
    document.querySelectorAll("[data-sc-submit]").forEach((btn) => { btn.onclick = () => ctx.run(() => WMS_MASTER.submitScheme(state(), btn.dataset.scSubmit), "方案已提交审核"); });
    document.querySelectorAll("[data-sc-pass]").forEach((btn) => { btn.onclick = () => ctx.run(() => { WMS_MASTER.reviewScheme(state(), btn.dataset.scPass, true, val("scNote")); closeForms(); }, "方案已生效"); });
    document.querySelectorAll("[data-sc-reject]").forEach((btn) => { btn.onclick = () => ctx.run(() => { WMS_MASTER.reviewScheme(state(), btn.dataset.scReject, false, val("scNote") || "驳回"); closeForms(); }, "方案已驳回为草稿"); });
    click("scSave", () => ctx.run(() => {
      const isNew = uiState.form.isNew;
      const id = val("scId") || uiState.form.data.id;
      const prev = (state().schemes.find((s) => s.id === (uiState.form.data.id || id)) || {}).status;
      const canToggle = prev === "已生效" || prev === "已审核" || prev === "已停用";
      const wantOn = document.getElementById("scStatus") ? kit().switchOn("scStatus") : true;
      if (!isNew && canToggle && (prev === "已生效" || prev === "已审核") && !wantOn) {
        WMS_MASTER.setSchemeStatus(state(), prev && id ? (uiState.form.data.id || id) : id, "已停用");
        closeForms();
        return;
      }
      WMS_MASTER.saveScheme(state(), { id, name: val("scName"), sku: val("scSku"), customer: val("scCustomer"), channel: val("scChannel"), type: val("scType"), isDefault: val("scDefault") === "是", liner: val("scLiner"), l1: val("scL1"), l2: val("scL2"), l3: val("scL3"), qtyA: val("scA"), n: val("scB"), m: val("scC"), remark: val("scRemark") }, isNew);
      if (!isNew && canToggle && prev === "已停用" && wantOn) WMS_MASTER.setSchemeStatus(state(), id, "已生效");
      closeForms();
    }, "包装方案已保存"));
    ["scSku", "scL1", "scL2", "scL3", "scA", "scB", "scC", "scLiner"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.onchange = () => {
        Object.assign(uiState.form.data, { sku: val("scSku"), l1: val("scL1"), l2: val("scL2"), l3: val("scL3"), qtyA: val("scA"), n: val("scB"), m: val("scC"), liner: val("scLiner"), name: val("scName"), id: val("scId") || uiState.form.data.id });
        rerender();
      };
    });
    click("scExport", () => download("包装方案.csv", [["方案", "SKU", "客户", "渠道", "状态", "版本"]].concat(state().schemes.map((s) => [s.id, s.sku, s.customer, s.channel, s.status, s.version]))));
    const openSchemeImport = () => {
      rememberScroll();
      uiState.schScroll = uiState.modalScroll;
      uiState.form = null;
      uiState.schView = "";
      uiState.schTool = "";
      uiState.schImportOpen = true;
      uiState.schImportStep = "upload";
      uiState.schFile = null;
      uiState.schPreview = null;
      uiState.schBusy = false;
      uiState.formSnap = "";
      rerender();
    };
    document.querySelectorAll("#schImportOpen").forEach((btn) => { btn.onclick = openSchemeImport; });
    const closeSchemeImport = () => requestClose(rerender);
    click("schImportClose", closeSchemeImport);
    click("schTpl", () => download("包装方案导入模板.csv", [SCH_HEADERS, ["SCH-NEW", "示例方案", "CS-18650-3000", "测试客户", "B2B", "LN-C18", "PB-C18", "1", "SB-50", "12", "CT-A", "8", "否", "导入示例"]]));
    const takeSchemeFile = (file) => {
      if (!file) return;
      uiState.schFile = file;
      uiState.schPreview = null;
      uiState.schImportStep = "upload";
      rerender();
    };
    const schFile = document.getElementById("schFile");
    if (schFile) schFile.onchange = () => takeSchemeFile(schFile.files && schFile.files[0]);
    click("schPick", () => { const input = document.getElementById("schFile"); if (input) input.click(); });
    click("schReplace", () => { const input = document.getElementById("schFile"); if (input) input.click(); });
    click("schRemove", () => { uiState.schFile = null; uiState.schPreview = null; uiState.schImportStep = "upload"; rerender(); });
    const drop = document.getElementById("schDrop");
    if (drop) {
      ["dragenter", "dragover"].forEach((name) => { drop.addEventListener(name, (ev) => { ev.preventDefault(); drop.classList.add("over"); }); });
      ["dragleave", "drop"].forEach((name) => { drop.addEventListener(name, (ev) => { ev.preventDefault(); drop.classList.remove("over"); }); });
      drop.addEventListener("drop", (ev) => { const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]; takeSchemeFile(file); });
    }
    click("schErrDown", () => {
      const fails = (uiState.schPreview && uiState.schPreview.rows || []).filter((r) => !r.ok);
      download("包装方案导入错误明细.csv", [["行号", "错误原因"]].concat(fails.map((f) => [f.row, f.reason])));
    });
    click("schImportGo", async () => {
      if (uiState.schBusy) return;
      if (uiState.schImportStep !== "preview") {
        if (!uiState.schFile) return ctx.fail("请先选择导入文件");
        uiState.schBusy = true;
        rerender();
        try {
          const payloads = await parseSchemeFile(uiState.schFile);
          uiState.schPreview = WMS_MASTER.previewSchemeImport(state(), payloads);
          uiState.schImportStep = "preview";
          uiState.schBusy = false;
          rerender();
        } catch (err) {
          uiState.schBusy = false;
          ctx.fail(err.message);
        }
        return;
      }
      const okRows = (uiState.schPreview.rows || []).filter((r) => r.ok).map((r) => r.payload);
      if (!okRows.length) return ctx.fail("没有校验通过的数据");
      uiState.schBusy = true;
      rerender();
      ctx.run(() => {
        const result = WMS_MASTER.commitSchemeImport(state(), okRows);
        uiState.schPreview.committed = result.ok;
        uiState.schImports.unshift({ time: new Date().toISOString().replace("T", " ").slice(0, 19), file: uiState.schFile ? uiState.schFile.name : "导入文件", total: uiState.schPreview.total, ok: result.ok, fail: uiState.schPreview.fail + result.fail });
        uiState.importResult = result;
        uiState.schImportStep = "done";
        uiState.schBusy = false;
      }, "导入完成：成功 " + okRows.length + " 条草稿");
    });
    click("recGo", () => { try { uiState.recSku = val("recSku"); uiState.recError = ""; uiState.recResult = WMS_MASTER.recommend(state(), uiState.recSku); rerender(); } catch (err) { uiState.recError = err.message; ctx.fail(err.message); } });
    click("recSave", () => ctx.run(() => {
      const d = uiState.recResult.draft;
      WMS_MASTER.saveScheme(state(), Object.assign({ id: "REC-" + d.sku, name: d.sku + " 推荐方案", customer: "通用", channel: "默认", type: "标准包装", isDefault: false }, d), true);
      closeForms();
    }, "推荐方案已保存为草稿"));
    click("mixGo", () => { try { uiState.mixText = val("mixText"); uiState.mixError = ""; const lines = uiState.mixText.split(/\n/).map((s) => s.trim()).filter(Boolean).map((line) => { const [sku, qty] = line.split(/[,\t]/); return { sku: sku.trim(), qty: qty }; }); uiState.mixResult = WMS_MASTER.mixedPack(state(), lines); rerender(); } catch (err) { uiState.mixError = err.message; ctx.fail(err.message); } });

    document.querySelectorAll("[data-ask-confirm]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.askConfirm;
        try {
          let message = "";
          if (key.indexOf("wh:") === 0) {
            const code = key.slice(3);
            if (state().warehouses.length <= 1) throw new Error("至少保留一个仓库");
            if (WMS_MASTER.stockAtWh(state(), code) > 0) throw new Error("仓库还有库存，不能删除");
            if (WMS_MASTER.openDocs(state(), code)) throw new Error("仓库还有未完成业务单据，不能删除");
            if (state().zones.some((z) => z.wh === code)) throw new Error("仓库下还有库区，不能删除");
            message = "删除仓库 " + code + " 后不可恢复。确认删除该仓库吗？";
          }
          if (key.indexOf("zn:") === 0) {
            const code = key.slice(3);
            if (WMS_MASTER.stockAtZone(state(), code) > 0) throw new Error("库区还有库存，不能删除");
            if (state().locations.some((l) => l.zone === code)) throw new Error("库区下还有库位，不能删除");
            message = "删除库区 " + code + " 后不可恢复。确认删除该库区吗？";
          }
          if (key.indexOf("lc:") === 0) {
            const code = key.slice(3);
            if (WMS_MASTER.stockAtCell(state(), code) > 0) throw new Error("库位还有库存，不能删除");
            message = "删除库位 " + code + " 后不可恢复。确认删除该库位吗？";
          }
          if (key.indexOf("mt:") === 0) {
            const code = key.slice(3);
            const used = WMS_MASTER.schemesUsing(state(), code);
            if (used.length) throw new Error("包材已被包装方案引用：" + used.map((s) => s.id).join("、"));
            message = "删除包材 " + code + " 后不可恢复。确认删除该包材吗？";
          }
          if (key.indexOf("sc:") === 0) {
            const id = key.slice(3);
            if ((state().products || []).some((p) => p.scheme === id)) throw new Error("该方案仍是产品默认方案，不能删除");
            message = "删除包装方案 " + id + " 后不可恢复。确认删除该方案吗？";
          }
          rememberScroll();
          uiState.confirm = { title: "确认删除", message, okText: "删除", danger: true, key };
          rerender();
        } catch (err) { ctx.fail(err.message); }
      };
    });
    const confirmYes = document.querySelector("[data-confirm-yes]");
    const confirmNo = document.querySelector("[data-confirm-no]");
    if (confirmNo) confirmNo.onclick = () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); };
    if (confirmYes) confirmYes.onclick = () => {
      if (uiState.discardOpen) {
        closeForms();
        rerender();
        restoreScroll();
        return;
      }
      const key = uiState.confirm && uiState.confirm.key;
      uiState.confirm = null;
      if (!key) { rerender(); return; }
      ctx.run(() => {
        if (key.indexOf("wh:") === 0) WMS_MASTER.deleteWarehouse(state(), key.slice(3));
        if (key.indexOf("zn:") === 0) WMS_MASTER.deleteZone(state(), key.slice(3));
        if (key.indexOf("lc:") === 0) WMS_MASTER.deleteLocation(state(), key.slice(3));
        if (key.indexOf("mt:") === 0) WMS_MASTER.deleteMaterial(state(), key.slice(3));
        if (key.indexOf("sc:") === 0) state().schemes = state().schemes.filter((row) => row.id !== key.slice(3));
      }, "已删除");
      restoreScroll();
    };

    if (uiState.formStash) kit().restoreModal(uiState.formStash);
    kit().bindSwitches();
    if (uiState.formStash) kit().restoreModal(uiState.formStash);
    kit().bindOpsMore();
    kit().bindModal({
      maskId: "appModalMask",
      kind: modalKind() === "detail" ? "detail" : "form",
      onClose: () => { if (modalKind() === "detail") { closeForms(); rerender(); restoreScroll(); } else requestClose(rerender); },
      onMask: () => requestClose(rerender)
    });
    kit().bindModal({
      maskId: "schModalMask",
      kind: "import",
      onClose: () => requestClose(rerender),
      onMask: () => requestClose(rerender)
    });
    kit().bindModal({
      maskId: "confirmModalMask",
      kind: "confirm",
      onClose: () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); }
    });
    kit().syncOpen();
    if ((uiState.form || uiState.locBatch || uiState.schImportOpen) && !uiState.formSnap && !uiState.discardOpen) {
      uiState.formSnap = kit().snapshot();
    }
    if (anyModalOpen()) restoreScroll();
    window.WMS_WH_MODAL_RENDER = ctx.render;
    if (!window.WMS_MASTER_MODAL_ESC) {
      window.WMS_MASTER_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!document.querySelector(".modal-mask")) return;
        const hash = location.hash || "";
        if (!/^#\/f\/WMS-03|^#\/f\/WMS-040|^#\/f\/WMS-27/.test(hash)) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false;
          uiState.confirm = null;
          if (window.WMS_WH_MODAL_RENDER) window.WMS_WH_MODAL_RENDER();
          return;
        }
        if ((uiState.form || uiState.locBatch || uiState.schImportOpen) && formDirty()) {
          uiState.formStash = kit().stashModal();
        }
        if (modalKind() === "detail") {
          closeForms();
          if (window.WMS_WH_MODAL_RENDER) window.WMS_WH_MODAL_RENDER();
          restoreScroll();
          return;
        }
        requestClose(() => { if (window.WMS_WH_MODAL_RENDER) window.WMS_WH_MODAL_RENDER(); });
      });
    }
  }

  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, {
    "#/f/WMS-0301": warehousePage,
    "#/f/WMS-0302": zonePage,
    "#/f/WMS-0303": structPage,
    "#/f/WMS-0311": structPage,
    "#/f/WMS-0401": materialPage,
    "#/f/WMS-0402": schemePage,
    "#/f/WMS-0409": bomPage,
    "#/f/WMS-2102": materialPage,
    "#/f/WMS-2701": materialPage,
    "#/f/WMS-2702": schemePage,
    "#/f/WMS-2703": schemePage,
    "#/f/WMS-2704": schemePage,
    "#/f/WMS-2706": schemePage
  });
  window.WMS_MASTER_BIND = bind;
  window.WMS_MASTER_RESET = () => {
    lastSchHash = "";
    closeForms();
    const hash = location.hash || "";
    if (hash !== "#/f/WMS-2703" && hash !== "#/f/WMS-2706") clearPackAssist();
  };
})();
