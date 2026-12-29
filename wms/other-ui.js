(function () {
  const uiState = {
    cuQ: "", cuStatus: "", cuPage: 1, cuView: "",
    mkQ: "", mkCust: "", mkStatus: "", mkPage: 1, mkView: "", importText: "",
    pdQ: "", pdPage: 1, pdView: "",
    form: null, errors: {}, confirm: null, discardOpen: false, formSnap: "", formStash: null, modalScroll: 0
  };
  const PAGE = 8;

  function ui() { return window.WMS_UI; }
  function state() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function kit() { return window.WMS_KIT; }
  function feat(id) { return WMS_FEATURES.find((x) => x.id === id); }
  function head(id, body) { return ui().layout(window.WMS_TITLE ? window.WMS_TITLE(id) : feat(id).name, "", body); }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function statusTag(status) {
    return `<span class="tag ${status === "启用" ? "ok" : ""}">${esc(status || "—")}</span>`;
  }
  function enabledOn(status) { return status !== "停用" && status !== "已停用"; }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(kind, info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-opage="${kind}" data-dir="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-opage="${kind}" data-dir="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function field(id, label, value, req, extra) {
    return kit().field(id, label, value, req, extra, uiState.errors);
  }
  function select(id, label, value, options, req, extra) {
    return kit().select(id, label, value, options, req, extra);
  }
  function download(name, rows) {
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    a.click();
  }
  function importModal(kind, title, hint) {
    if (!(uiState.form && uiState.form.kind === kind)) return "";
    return kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title,
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">${hint}</p><button class="btn secondary" type="button" id="otTpl">下载模板</button></div>
        <div class="modal-section"><h3>文件上传</h3><input id="otFile" type="file" accept=".csv,.txt" /><textarea id="otImportText" class="full" rows="5">${esc(uiState.importText || "")}</textarea></div>
        <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>导入数据需要经过校验。</li><li>编码重复或必填缺失的行会提示失败原因。</li></ul></div>`,
      footer: `<button type="button" class="btn secondary" id="otCancel">取消</button><button type="button" class="btn" id="otImportGo">确认导入</button>`
    });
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
    uiState.cuView = ""; uiState.mkView = ""; uiState.pdView = "";
    uiState.form = null; uiState.errors = {}; uiState.confirm = null; uiState.discardOpen = false; uiState.formSnap = ""; uiState.formStash = null;
    document.body.classList.remove("modal-open");
  }
  function editableOpen() { return !!uiState.form; }
  function detailOpen() { return !!(uiState.cuView || uiState.mkView || uiState.pdView) && !uiState.form; }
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
  function usedCustomer(code) {
    const s = state();
    return (s.inventory || []).some((r) => r.custCode === code)
      || (s.customerMarks || []).some((m) => m.customerCode === code)
      || (s.rmas || []).some((r) => r.customerCode === code);
  }
  function usedMark(code) {
    return (state().inventory || []).some((r) => r.custMark === code);
  }

  function customerPage() {
    const s = state();
    WMS_BIZ.ensure(s);
    const list = (s.customers || []).filter((c) => {
      if (uiState.cuQ && !(c.code + c.name).toLowerCase().includes(uiState.cuQ.toLowerCase())) return false;
      if (uiState.cuStatus && c.status !== uiState.cuStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.cuPage);
    uiState.cuPage = info.page;
    const editing = uiState.form && uiState.form.kind === "cu" ? uiState.form : null;
    const view = uiState.cuView ? s.customers.find((c) => c.code === uiState.cuView) : null;
    const form = editing ? kit().modal({
      maskId: "appModalMask", size: "compact", kind: "form", title: editing.isNew ? "新增客户" : "编辑客户",
      body: `<div class="form-grid">${field("cuCode", "客户编号", editing.data.code, true, editing.isNew ? "" : "disabled")}${field("cuName", "客户名称", editing.data.name, true)}${kit().switchField("cuStatus", enabledOn(editing.data.status || "启用"))}${field("cuRemark", "备注", editing.data.remark)}</div>`,
      footer: `<button type="button" class="btn secondary" id="otCancel">取消</button><button type="button" class="btn" id="cuSave">保存</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "客户详情",
      body: `<div class="kv-grid">${kvItem("客户编号", esc(view.code))}${kvItem("客户名称", esc(view.name))}${kvItem("状态", statusTag(view.status))}${kvItem("备注", esc(view.remark))}${kvItem("客户标识数", String((s.customerMarks || []).filter((m) => m.customerCode === view.code).length))}</div>`,
      footer: `<button type="button" class="btn secondary" id="otClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((c) => `<tr>
      <td>${esc(c.code)}</td><td>${esc(c.name)}</td><td>${statusTag(c.status)}</td><td>${esc(c.remark || "—")}</td>
      <td class="num">${(s.customerMarks || []).filter((m) => m.customerCode === c.code).length}</td>
      <td>${kit().ops([linkBtn("详情", `data-cuview="${esc(c.code)}"`), linkBtn("编辑", `data-cuedit="${esc(c.code)}"`), linkBtn("删除", `data-ask-ot="cu:${esc(c.code)}"`, true)])}</td>
    </tr>`);
    return head("WMS-1601", `<div class="list-card">
      <div class="filters"><input id="cuQ" placeholder="客户编号、名称" value="${esc(uiState.cuQ)}" />
        <select id="cuStatusQ"><option value="">状态</option>${["启用", "停用"].map((t) => `<option ${uiState.cuStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button type="button" class="btn" id="cuFilter">查询</button><button type="button" class="btn secondary" id="cuReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn secondary" id="cuExport">导出</button><button type="button" class="btn secondary" id="cuImport">导入</button><button type="button" class="btn" id="cuNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["客户编号", "客户名称", "状态", "备注", "标识数", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="6">${ui().emptyHtml("没有客户", "调整筛选条件或新增客户。")}</td></tr>`}</tbody></table></div>
      ${pager("cu", info)}</div>${pageModals(form || importModal("cuImport", "导入客户", "客户导入模板，CSV 格式。列：客户编号、客户名称、状态、备注。") || detail)}`);
  }

  function markPage() {
    const s = state();
    WMS_BIZ.ensure(s);
    const list = (s.customerMarks || []).filter((m) => {
      if (uiState.mkQ && !(m.code + m.name + m.customerName).toLowerCase().includes(uiState.mkQ.toLowerCase())) return false;
      if (uiState.mkCust && m.customerCode !== uiState.mkCust) return false;
      if (uiState.mkStatus && m.status !== uiState.mkStatus) return false;
      return true;
    });
    const info = pageSlice(list, uiState.mkPage);
    uiState.mkPage = info.page;
    const editing = uiState.form && uiState.form.kind === "mk" ? uiState.form : null;
    const view = uiState.mkView ? s.customerMarks.find((m) => m.code === uiState.mkView) : null;
    const custOpts = (s.customers || []).map((c) => ({ value: c.code, label: c.code + " / " + c.name }));
    const form = editing ? kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: editing.isNew ? "新增客户标识" : "编辑客户标识",
      body: `<div class="form-grid">${field("mkCode", "客户标识编码", editing.data.code, true, editing.isNew ? "" : "disabled")}${field("mkName", "客户标识名称", editing.data.name, true, "span-2")}${select("mkCustCode", "客户", editing.data.customerCode, custOpts, true, "span-2")}${kit().switchField("mkStatus", enabledOn(editing.data.status || "启用"))}${field("mkRemark", "备注", editing.data.remark)}</div>`,
      footer: `<button type="button" class="btn secondary" id="otCancel">取消</button><button type="button" class="btn" id="mkSave">保存</button>`
    }) : "";
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "客户标识详情",
      body: `<div class="kv-grid">${kvItem("客户标识编码", esc(view.code))}${kvItem("客户编号", esc(view.customerCode))}${kvItem("客户名称", esc(view.customerName))}${kvItem("客户标识名称", esc(view.name))}${kvItem("状态", statusTag(view.status))}${kvItem("备注", esc(view.remark))}</div>`,
      footer: `<button type="button" class="btn secondary" id="otClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((m) => `<tr>
      <td>${esc(m.code)}</td><td>${esc(m.customerCode)}</td><td>${esc(m.customerName)}</td><td>${esc(m.name)}</td><td>${statusTag(m.status)}</td><td>${esc(m.remark || "—")}</td>
      <td>${kit().ops([linkBtn("详情", `data-mkview="${esc(m.code)}"`), linkBtn("编辑", `data-mkedit="${esc(m.code)}"`), linkBtn("删除", `data-ask-ot="mk:${esc(m.code)}"`, true)])}</td>
    </tr>`);
    return head("WMS-1602", `<div class="list-card">
      <div class="filters"><input id="mkQ" placeholder="标识编码、名称、客户" value="${esc(uiState.mkQ)}" />
        <select id="mkCustQ"><option value="">全部客户</option>${custOpts.map((c) => `<option value="${esc(c.value)}" ${uiState.mkCust === c.value ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select>
        <select id="mkStatusQ"><option value="">状态</option>${["启用", "停用"].map((t) => `<option ${uiState.mkStatus === t ? "selected" : ""}>${t}</option>`).join("")}</select>
        <button type="button" class="btn" id="mkFilter">查询</button><button type="button" class="btn secondary" id="mkReset">重置</button></div>
      <div class="toolbar list-actions"><button type="button" class="btn secondary" id="mkExport">导出</button><button type="button" class="btn secondary" id="mkImport">导入</button><button type="button" class="btn" id="mkNew">新增</button></div>
      <div class="table-wrap"><table><thead><tr>${["客户标识编码", "客户编号", "客户名称", "客户标识名称", "状态", "备注", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="7">${ui().emptyHtml("没有客户标识", "一个客户可以维护多个客户标识。")}</td></tr>`}</tbody></table></div>
      ${pager("mk", info)}</div>${pageModals(form || importModal("mkImport", "导入客户标识", "客户标识导入模板，CSV 格式。列：客户标识编码、客户编号、客户标识名称、状态、备注。") || detail)}`);
  }

  function productPage() {
    const s = state();
    const list = (s.products || []).filter((p) => !uiState.pdQ || (p.sku + p.name).toLowerCase().includes(uiState.pdQ.toLowerCase()));
    const info = pageSlice(list, uiState.pdPage);
    uiState.pdPage = info.page;
    const view = uiState.pdView ? s.products.find((p) => p.sku === uiState.pdView) : null;
    const detail = view ? kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: "商品档案详情",
      body: `<div class="modal-section"><h3>基础信息</h3><div class="kv-grid">
        ${kvItem("SKU", esc(view.sku))}${kvItem("商品名称", esc(view.name))}${kvItem("化学体系", esc(view.chemistry))}
        ${kvItem("电压", view.voltage == null ? "—" : String(view.voltage))}${kvItem("容量 mAh", view.mah == null ? "—" : String(view.mah))}
        ${kvItem("能量 Wh", view.wh == null ? "—" : String(view.wh))}${kvItem("尺寸 mm", `${view.l}×${view.w}×${view.h}`)}
        ${kvItem("净重 g", view.netG == null ? "—" : String(view.netG))}${kvItem("DPP", view.dpp ? "需要" : "不需要")}
        ${kvItem("默认方案", esc(view.scheme || "未配置"))}
      </div></div>`,
      footer: `<button type="button" class="btn secondary" id="otClose">关闭</button>`
    }) : "";
    const rows = info.rows.map((p) => `<tr>
      <td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${esc(p.chemistry)}</td><td class="num">${p.voltage}</td><td class="num">${p.mah}</td>
      <td>${p.l}×${p.w}×${p.h}</td><td class="num">${p.netG}</td><td>${p.dpp ? "需要" : "不需要"}</td><td>${esc(p.scheme || "未配置")}</td>
      <td>${kit().ops([linkBtn("详情", `data-pdview="${esc(p.sku)}"`)])}</td></tr>`);
    return head("WMS-1603", `<div class="list-card">
      <div class="filters"><input id="pdQ" placeholder="SKU、商品名称" value="${esc(uiState.pdQ)}" />
        <button type="button" class="btn" id="pdFilter">查询</button><button type="button" class="btn secondary" id="pdReset">重置</button></div>
      <div class="table-wrap"><table><thead><tr>${["SKU", "商品名称", "化学体系", "电压", "容量", "尺寸 mm", "净重 g", "DPP", "默认方案", "操作"].map((h) => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.join("") || `<tr><td colspan="10">${ui().emptyHtml("没有商品档案", "调整筛选条件后再查询。")}</td></tr>`}</tbody></table></div>
      ${pager("pd", info)}</div>${pageModals(detail)}`);
  }

  function bind(ctx) {
    if (!/^#\/f\/WMS-160[12]$/.test(location.hash || "")) return;
    const rerender = () => ctx.render();
    const click = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
    document.querySelectorAll("[data-opage]").forEach((btn) => {
      btn.onclick = () => {
        const kind = btn.dataset.opage;
        const dir = Number(btn.dataset.dir);
        if (kind === "cu") uiState.cuPage += dir;
        if (kind === "mk") uiState.mkPage += dir;
        if (kind === "pd") uiState.pdPage += dir;
        rerender();
      };
    });
    click("cuFilter", () => { uiState.cuQ = val("cuQ"); uiState.cuStatus = val("cuStatusQ"); uiState.cuPage = 1; rerender(); });
    click("cuReset", () => { uiState.cuQ = uiState.cuStatus = ""; uiState.cuPage = 1; rerender(); });
    click("cuNew", () => { rememberScroll(); closeForms(); uiState.form = { kind: "cu", isNew: true, data: { code: "", name: "", status: "启用", remark: "" } }; rerender(); });
    click("cuExport", () => download("客户资料.csv", [["客户编号", "客户名称", "状态", "备注"]].concat((state().customers || []).map((c) => [c.code, c.name, c.status, c.remark || ""]))));
    click("cuImport", () => { rememberScroll(); closeForms(); uiState.importText = ""; uiState.form = { kind: "cuImport" }; rerender(); });
    document.querySelectorAll("[data-cuview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.cuView = btn.dataset.cuview; rerender(); }; });
    document.querySelectorAll("[data-cuedit]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "cu", isNew: false, data: Object.assign({}, state().customers.find((c) => c.code === btn.dataset.cuedit)) }; rerender(); }; });
    click("cuSave", () => ctx.run(() => {
      const s = state();
      const code = (uiState.form.isNew ? val("cuCode") : uiState.form.data.code).trim();
      const name = val("cuName").trim();
      if (!code) throw new Error("请填写客户编号");
      if (!name) throw new Error("请填写客户名称");
      if (uiState.form.isNew && s.customers.some((c) => c.code === code)) throw new Error("客户编号已存在");
      const status = kit().switchOn("cuStatus") ? "启用" : "停用";
      if (uiState.form.isNew) s.customers.unshift({ code, name, status, remark: val("cuRemark") });
      else Object.assign(s.customers.find((c) => c.code === code), { name, status, remark: val("cuRemark") });
      (s.customerMarks || []).filter((m) => m.customerCode === code).forEach((m) => { m.customerName = name; });
      closeForms();
    }, "客户已保存"));

    click("mkFilter", () => { uiState.mkQ = val("mkQ"); uiState.mkCust = val("mkCustQ"); uiState.mkStatus = val("mkStatusQ"); uiState.mkPage = 1; rerender(); });
    click("mkReset", () => { uiState.mkQ = uiState.mkCust = uiState.mkStatus = ""; uiState.mkPage = 1; rerender(); });
    click("mkNew", () => { rememberScroll(); closeForms(); uiState.form = { kind: "mk", isNew: true, data: { code: "", customerCode: (state().customers[0] || {}).code || "", name: "", status: "启用", remark: "" } }; rerender(); });
    click("mkExport", () => download("客户标识.csv", [["客户标识编码", "客户编号", "客户名称", "客户标识名称", "状态", "备注"]].concat((state().customerMarks || []).map((m) => [m.code, m.customerCode, m.customerName, m.name, m.status, m.remark || ""]))));
    click("mkImport", () => { rememberScroll(); closeForms(); uiState.importText = ""; uiState.form = { kind: "mkImport" }; rerender(); });
    click("otTpl", () => {
      if (uiState.form && uiState.form.kind === "mkImport") download("客户标识导入模板.csv", [["客户标识编码", "客户编号", "客户标识名称", "状态", "备注"], ["MK-NEW", (state().customers[0] || {}).code || "CU001", "示例标识", "启用", ""]]);
      else download("客户导入模板.csv", [["客户编号", "客户名称", "状态", "备注"], ["CU-NEW", "示例客户", "启用", ""]]);
    });
    const otFile = document.getElementById("otFile");
    if (otFile) otFile.onchange = () => {
      const file = otFile.files && otFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { uiState.importText = String(reader.result || ""); rerender(); };
      reader.readAsText(file);
    };
    click("otImportGo", () => ctx.run(() => {
      const kind = uiState.form && uiState.form.kind;
      const lines = (val("otImportText") || uiState.importText || "").split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) throw new Error("导入文件没有数据行");
      const s = state();
      let ok = 0; const fails = [];
      lines.slice(1).forEach((line, i) => {
        const c = line.split(/,|\t/).map((x) => x.replace(/^"|"$/g, "").trim());
        try {
          if (kind === "cuImport") {
            if (!c[0] || !c[1]) throw new Error("客户编号和名称必填");
            if (s.customers.some((x) => x.code === c[0])) throw new Error("客户编号已存在");
            s.customers.unshift({ code: c[0], name: c[1], status: c[2] === "停用" ? "停用" : "启用", remark: c[3] || "" });
          } else {
            const cust = s.customers.find((x) => x.code === c[1]);
            if (!c[0] || !c[2]) throw new Error("标识编码和名称必填");
            if (!cust) throw new Error("客户编号不存在");
            if (s.customerMarks.some((x) => x.code === c[0])) throw new Error("客户标识编码已存在");
            s.customerMarks.unshift({ code: c[0], customerCode: cust.code, customerName: cust.name, name: c[2], status: c[3] === "停用" ? "停用" : "启用", remark: c[4] || "" });
          }
          ok += 1;
        } catch (err) { fails.push("第" + (i + 2) + "行 " + err.message); }
      });
      if (fails.length) throw new Error("成功 " + ok + "，失败 " + fails.length + "：" + fails.join("；"));
      closeForms();
    }, "导入完成"));
    document.querySelectorAll("[data-mkview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.mkView = btn.dataset.mkview; rerender(); }; });
    document.querySelectorAll("[data-mkedit]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.form = { kind: "mk", isNew: false, data: Object.assign({}, state().customerMarks.find((m) => m.code === btn.dataset.mkedit)) }; rerender(); }; });
    click("mkSave", () => ctx.run(() => {
      const s = state();
      const code = (uiState.form.isNew ? val("mkCode") : uiState.form.data.code).trim();
      const customerCode = val("mkCustCode");
      const name = val("mkName").trim();
      const cust = s.customers.find((c) => c.code === customerCode);
      if (!code) throw new Error("请填写客户标识编码");
      if (!cust) throw new Error("请选择客户");
      if (!name) throw new Error("请填写客户标识名称");
      if (uiState.form.isNew && s.customerMarks.some((m) => m.code === code)) throw new Error("客户标识编码已存在");
      const status = kit().switchOn("mkStatus") ? "启用" : "停用";
      const row = { code, customerCode, customerName: cust.name, name, status, remark: val("mkRemark") };
      if (uiState.form.isNew) s.customerMarks.unshift(row);
      else Object.assign(s.customerMarks.find((m) => m.code === code), row);
      closeForms();
    }, "客户标识已保存"));

    click("pdFilter", () => { uiState.pdQ = val("pdQ"); uiState.pdPage = 1; rerender(); });
    click("pdReset", () => { uiState.pdQ = ""; uiState.pdPage = 1; rerender(); });
    document.querySelectorAll("[data-pdview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.pdView = btn.dataset.pdview; rerender(); }; });
    click("otCancel", () => requestClose(rerender));
    click("otClose", () => { closeForms(); rerender(); restoreScroll(); });

    document.querySelectorAll("[data-ask-ot]").forEach((btn) => {
      btn.onclick = () => {
        rememberScroll();
        uiState.confirm = { title: "确认删除", message: "删除后不可恢复。若已被库存或标识使用，系统会阻止删除。确认删除吗？", okText: "删除", danger: true, key: btn.dataset.askOt };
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
        const s = state();
        if (job.key && job.key.indexOf("cu:") === 0) {
          const code = job.key.slice(3);
          if (usedCustomer(code)) throw new Error("客户已被库存、标识或售后单使用，不能删除");
          s.customers = s.customers.filter((c) => c.code !== code);
        }
        if (job.key && job.key.indexOf("mk:") === 0) {
          const code = job.key.slice(3);
          if (usedMark(code)) throw new Error("客户标识已被库存使用，不能删除");
          s.customerMarks = s.customerMarks.filter((m) => m.code !== code);
        }
        closeForms();
      }, "已删除");
      restoreScroll();
    };

    if (uiState.formStash) kit().restoreModal(uiState.formStash);
    kit().bindSwitches();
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
    if (uiState.form && !uiState.formSnap && !uiState.discardOpen) uiState.formSnap = kit().snapshot();
    if (document.querySelector(".modal-mask")) restoreScroll();
    window.WMS_OTHER_MODAL_RENDER = ctx.render;
    if (!window.WMS_OTHER_MODAL_ESC) {
      window.WMS_OTHER_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!/^#\/f\/WMS-160[12]$/.test(location.hash || "")) return;
        if (!document.querySelector(".modal-mask")) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false;
          uiState.confirm = null;
          if (window.WMS_OTHER_MODAL_RENDER) window.WMS_OTHER_MODAL_RENDER();
          return;
        }
        if (editableOpen() && formDirty()) uiState.formStash = kit().stashModal();
        if (detailOpen()) {
          closeForms();
          if (window.WMS_OTHER_MODAL_RENDER) window.WMS_OTHER_MODAL_RENDER();
          restoreScroll();
          return;
        }
        requestClose(() => { if (window.WMS_OTHER_MODAL_RENDER) window.WMS_OTHER_MODAL_RENDER(); });
      });
    }
  }

  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, {
    "#/f/WMS-1601": customerPage,
    "#/f/WMS-1602": markPage,
    "#/f/WMS-1603": productPage
  });
  window.WMS_OTHER_BIND = bind;
  window.WMS_OTHER_RESET = closeForms;
})();
