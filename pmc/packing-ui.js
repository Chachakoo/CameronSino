(function () {
  const DATA = () => window.PMC_PACKING_DATA;
  const PAGE_SIZE = 20;

  let store = null;
  let flash = null;
  let filters = { packingNumber: "", customerNo: "", start: "", end: "" };
  let tab = "All";
  let page = 1;
  let selected = {};
  let productSelected = {};
  let boxSelected = {};
  let cartonSelected = {};
  let detailTab = 1;
  let productQuery = "";
  let editingCell = null;
  let dialog = null;
  let confirmBox = null;
  let printBox = null;

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function ensure() {
    if (!store) store = DATA().load();
    return store;
  }
  function persist() { DATA().save(store); }
  function note(text, err) { flash = { text, err: !!err }; }
  function isPackingHash(hash) {
    return /^#\/pmc\/packing(-detail\/[^/?#]+)?$/.test(hash || "");
  }
  function detailIdOf(hash) {
    const m = String(hash || "").match(/^#\/pmc\/packing-detail\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  }
  function currentList(hash) {
    const id = detailIdOf(hash || location.hash);
    return (ensure().lists || []).find((row) => row.id === id) || null;
  }
  function packingSkuLines(list) {
    const remain = {};
    const total = {};
    const meta = {};
    (list.products || []).forEach((p) => {
      const sku = String(p.itemNo || "").trim();
      if (!sku) return;
      remain[sku] = (remain[sku] || 0) + Number(p.unPackingQuantity || 0);
      total[sku] = (total[sku] || 0) + Number(p.quantity || 0);
      if (!meta[sku]) meta[sku] = { weight: Number(p.weight) || 80, name: sku };
    });
    const useRemain = Object.keys(remain).some((sku) => remain[sku] > 0);
    return Object.keys(total).filter((sku) => total[sku] > 0).map((sku) => ({
      sku,
      qty: useRemain && remain[sku] > 0 ? remain[sku] : total[sku],
      weight: meta[sku].weight,
      name: meta[sku].name
    }));
  }
  function openPackAssist(list) {
    const lines = packingSkuLines(list);
    if (!lines.length) {
      note("当前订单没有SKU", true);
      return false;
    }
    try {
      sessionStorage.setItem("pmc-pack-assist", JSON.stringify({
        returnHash: location.hash,
        packingNumber: list.packingNumber,
        lines
      }));
    } catch (e) {}
    location.hash = lines.length === 1 ? "#/f/WMS-2703" : "#/f/WMS-2706";
    return true;
  }
  function customers() {
    const set = new Set();
    ensure().lists.forEach((row) => set.add(row.customerNo));
    ensure().orders.forEach((row) => set.add(row.customerNo));
    return Array.from(set);
  }
  function filteredLists() {
    return ensure().lists.filter((row) => {
      if (tab !== "All" && row.packingState !== tab) return false;
      const q = filters.packingNumber.trim();
      if (q) {
        const blob = [row.packingNumber, row.productionNumber, row.originalNumber].join(" ");
        if (blob.indexOf(q) < 0) return false;
      }
      if (filters.customerNo && row.customerNo !== filters.customerNo) return false;
      const day = String(row.createTime || "").slice(0, 10);
      if (filters.start && day < filters.start) return false;
      if (filters.end && day > filters.end) return false;
      return true;
    });
  }
  function paged(rows) {
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > pages) page = pages;
    const start = (page - 1) * PAGE_SIZE;
    return { rows: rows.slice(start, start + PAGE_SIZE), total, pages };
  }
  function selectedIds(map) {
    return Object.keys(map).filter((id) => map[id]);
  }
  function flashHtml() {
    if (!flash) return "";
    return `<div class="erp-flash ${flash.err ? "err" : ""}">${esc(flash.text)}</div>`;
  }
  function iconBtn(kind, title, attrs) {
    const color = kind === "del" ? "#f56c6c" : "var(--erp-primary)";
    const paths = {
      detail: "M4 5h16v2H4V5zm0 6h16v2H4v-2zm0 6h11v2H4v-2z",
      add: "M11 4h2v16h-2zM4 11h16v2H4z",
      completed: "M9 16.2 4.8 12 3.4 13.4 9 19l12-12-1.4-1.4z",
      del: "M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v8h-2V9zm4 0h2v8h-2V9zM7 9h2v8H7V9z"
    };
    return `<button class="erp-icon-btn" type="button" title="${esc(title)}" style="color:${color}" ${attrs}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="${paths[kind] || paths.detail}"/></svg></button>`;
  }
  function checkCell(id, map, allName) {
    return `<td class="erp-check"><input type="checkbox" data-check="${esc(allName)}" data-id="${esc(id)}" ${map[id] ? "checked" : ""} /></td>`;
  }
  function checkHead(map, ids, allName) {
    const on = ids.length && ids.every((id) => map[id]);
    const some = ids.some((id) => map[id]);
    return `<th class="erp-check"><input type="checkbox" data-check-all="${esc(allName)}" ${on ? "checked" : ""} ${some && !on ? "data-partial=1" : ""} /></th>`;
  }

  function listHtml() {
    const all = filteredLists();
    const view = paged(all);
    const ids = view.rows.map((row) => row.id);
    const tabs = [
      ["All", "全部"],
      ["待装箱", "待装箱"],
      ["装箱进行中", "装箱进行中"],
      ["全部已装箱", "全部已装箱"],
      ["已完结", "已完结"]
    ];
    return `
      ${flashHtml()}
      <div class="erp-filters pack-filters">
        <label>订单号<input id="pkNo" class="pk-no" placeholder="请输入装箱清单/生产单/正单单号" value="${esc(filters.packingNumber)}" /></label>
        <label>客户
          <select id="pkCustomer" class="pk-customer">
            <option value="">请选择客户</option>
            ${customers().map((c) => `<option value="${esc(c)}" ${filters.customerNo === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
          </select>
        </label>
        <label>日期
          <input id="pkStart" class="pk-date" type="date" value="${esc(filters.start)}" />
          <span>至</span>
          <input id="pkEnd" class="pk-date" type="date" value="${esc(filters.end)}" />
        </label>
        <button class="erp-btn primary" type="button" id="pkSearch">查询</button>
        <button class="erp-btn" type="button" id="pkReset">重置</button>
        <button class="erp-btn primary" type="button" id="pkCreate">创建装箱清单</button>
      </div>
      <div class="erp-tabs">
        ${tabs.map(([value, label]) => `<button class="erp-tab ${tab === value ? "active" : ""}" type="button" data-pack-tab="${value}">${label}</button>`).join("")}
      </div>
      <div class="erp-table-wrap">
        <table class="erp-table pack-table">
          <thead><tr>
            ${checkHead(selected, ids, "list")}
            <th>序号</th><th>装箱清单</th><th>客户</th><th>打包仓</th><th>发货仓</th>
            <th>产品数量(Pcs)</th><th>已装箱量(Pcs)</th><th>外箱数量(箱)</th><th>状态</th>
            <th>生产单号</th><th>正单单号</th><th class="pack-ops">操作</th>
          </tr></thead>
          <tbody>
            ${view.rows.map((row, i) => `<tr>
              ${checkCell(row.id, selected, "list")}
              <td>${(page - 1) * PAGE_SIZE + i + 1}</td>
              <td>${esc(row.packingNumber)}</td>
              <td>${esc(row.customerNo)}</td>
              <td>${esc(row.packFrom)}</td>
              <td>${esc(row.shipFrom)}</td>
              <td>${esc(row.quantity)}</td>
              <td>${esc(row.packingQuantity)}</td>
              <td>${esc(row.boxQuantity || 0)}</td>
              <td><span class="erp-status-tag ${statusClass(row.packingState)}">${esc(row.packingState)}</span></td>
              <td title="${esc(row.productionNumber)}">${esc(row.productionNumber)}</td>
              <td title="${esc(row.originalNumber)}">${esc(row.originalNumber)}</td>
              <td class="erp-ops pack-ops">
                ${iconBtn("detail", "详情", `data-open-detail="${esc(row.id)}"`)}
                ${row.addShow ? iconBtn("add", "添加", `data-add-order="${esc(row.id)}"`) : ""}
                ${row.endShow ? iconBtn("completed", "完结", `data-finish="${esc(row.id)}"`) : ""}
                ${row.delShow ? iconBtn("del", "删除", `data-del-list="${esc(row.id)}"`) : ""}
              </td>
            </tr>`).join("") || `<tr><td colspan="13">没有更多数据了！</td></tr>`}
          </tbody>
        </table>
      </div>
      <div class="erp-pager">
        共 ${view.total} 条记录
        <button class="erp-btn" type="button" data-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>‹</button>
        ${Array.from({ length: view.pages }, (_, i) => `<button class="erp-btn ${page === i + 1 ? "primary" : ""}" type="button" data-page="${i + 1}">${i + 1}</button>`).join("")}
        <button class="erp-btn" type="button" data-page="${page + 1}" ${page >= view.pages ? "disabled" : ""}>›</button>
      </div>
      ${dialogHtml()}
      ${confirmHtml()}
    `;
  }

  function statusClass(state) {
    if (state === "待装箱") return "wait";
    if (state === "装箱进行中") return "doing";
    if (state === "全部已装箱") return "packed";
    return "done";
  }

  function detailHtml(list) {
    if (!list) return `${flashHtml()}<div class="erp-detail"><h1>装箱清单不存在</h1><button class="erp-btn" type="button" data-back-list>返回</button></div>`;
    DATA().recalc(list);
    const products = list.products.filter((p) => {
      const q = productQuery.trim().toLowerCase();
      if (!q) return true;
      return [p.itemNo, p.customerSku].some((v) => String(v || "").toLowerCase().indexOf(q) >= 0);
    });
    return `
      ${flashHtml()}
      <div class="pack-detail">
        <div class="pack-detail-hd">
          <div class="pack-no">${esc(list.packingNumber)}</div>
          <div class="pack-detail-actions">
            ${list.endShow ? `<button class="erp-btn primary" type="button" data-finish="${esc(list.id)}">完结</button>` : ""}
            <button class="erp-btn primary" type="button" id="pkExport">导出</button>
            <button class="erp-btn primary" type="button" data-back-list>返回</button>
          </div>
        </div>
        <div class="pack-desc">
          <div><p>打包仓: <b>${esc(list.packFrom)}</b></p><p>发货仓: <b>${esc(list.shipFrom)}</b></p><p>待装箱量(Pcs): <b>${esc(list.unPackingQuantity)}</b></p></div>
          <div><p>产品总量(Pcs): <b>${esc(list.quantity)}</b></p><p>已装箱量(Pcs): <b>${esc(list.packingQuantity)}</b></p><p>创建时间: <b>${esc(list.createTime)}</b></p></div>
          <div><p>外箱数量(箱): <b>${esc(list.boxQuantity || "")}</b></p><p>生产单数量(张): <b>${esc(list.productionQuantity)}</b></p></div>
          <div><p>正单单号: <b>${esc(list.originalNumber)}</b></p><p>生产单号: <b>${esc(list.productionNumber)}</b></p></div>
        </div>
        <div class="pack-toolbar">
          <div class="erp-tabs pack-subtabs">
            ${[["1", "产品明细"], ["2", "Box"], ["3", "Carton"], ["4", "发货要求"]].map(([v, label]) => `<button class="erp-tab ${String(detailTab) === v ? "active" : ""}" type="button" data-detail-tab="${v}">${label}</button>`).join("")}
          </div>
          ${detailTab === 1 ? `<input id="pkProductQ" class="pack-search" placeholder="请输入搜索" value="${esc(productQuery)}" />` : ""}
          <div class="pack-toolbar-actions">
            ${(detailTab === 1 || detailTab === 2) && list.packingState !== "已完结" ? `<button class="erp-btn primary" type="button" id="pkPack">装箱</button>` : ""}
            ${(detailTab === 2 || detailTab === 3) ? `<button class="erp-btn primary" type="button" id="pkQcAll">质检全部</button>` : ""}
            ${(detailTab === 2 || detailTab === 3) ? `<button class="erp-btn primary" type="button" id="pkEditWeight" ${(detailTab === 2 ? selectedIds(boxSelected) : selectedIds(cartonSelected)).length ? "" : "disabled"}>编辑重量</button>` : ""}
            ${detailTab === 2 ? `<button class="erp-btn primary" type="button" id="pkPrintBox" ${selectedIds(boxSelected).length ? "" : "disabled"}>打印Box装箱清单</button>` : ""}
            ${detailTab === 3 ? `<button class="erp-btn primary" type="button" id="pkPrintCtnLabel" ${selectedIds(cartonSelected).length ? "" : "disabled"}>打印外箱标签</button>` : ""}
            ${detailTab === 3 ? `<button class="erp-btn primary" type="button" id="pkPrintCtn" ${selectedIds(cartonSelected).length ? "" : "disabled"}>打印装箱清单</button>` : ""}
          </div>
        </div>
        ${detailTab === 1 ? productTable(list, products) : ""}
        ${detailTab === 2 ? boxTable(list) : ""}
        ${detailTab === 3 ? cartonTable(list) : ""}
        ${detailTab === 4 ? shipHtml(list) : ""}
      </div>
      ${dialogHtml()}
      ${confirmHtml()}
      ${printHtml()}
    `;
  }

  function productTable(list, products) {
    const ids = products.map((p) => p.id);
    return `<div class="erp-table-wrap"><table class="erp-table pack-table">
      <thead><tr>
        ${checkHead(productSelected, ids, "product")}
        <th>序号</th><th>产品型号</th><th>后盖</th><th>客户产品型号</th><th>分类</th>
        <th>数量(Pcs)</th><th>已装箱(Pcs)</th><th>待装箱(Pcs)</th><th>生产单号</th>
        <th>Box set</th><th>Box Size Max Qty</th><th>内箱箱号</th><th>外箱箱号</th>
      </tr></thead>
      <tbody>
        ${products.map((p) => `<tr>
          ${checkCell(p.id, productSelected, "product")}
          <td>${esc(p.serialNumber)}</td>
          <td>${esc(p.itemNo)}</td>
          <td>${esc(p.backCover)}</td>
          <td>${esc(p.customerSku)}</td>
          <td>${esc(p.categoryName)}</td>
          <td>${esc(p.quantity)}</td>
          <td class="${p.quantity !== p.packingQuantity ? "qty-bad" : "qty-ok"}">${esc(p.packingQuantity)}</td>
          <td>${esc(p.unPackingQuantity)}</td>
          <td>${esc(p.productionNumber)}</td>
          <td>${editCell(list, p, "boxSet")}</td>
          <td>${editCell(list, p, "boxSizeMaxQty")}</td>
          <td>${(p.boxNumber || []).map((n) => `<button class="erp-link" type="button" data-open-box="${esc(n)}">${esc(n)}</button>`).join(", ")}</td>
          <td>${(p.cartonNumber || []).map((n) => `<button class="erp-link" type="button" data-open-ctn="${esc(n)}">${esc(n)}</button>`).join(", ")}</td>
        </tr>`).join("") || `<tr><td colspan="14">没有更多数据了！</td></tr>`}
      </tbody>
    </table></div>`;
  }

  function editCell(list, p, field) {
    const editing = editingCell && editingCell.id === p.id && editingCell.field === field;
    if (!editing || list.packingState === "已完结") {
      return `<button class="erp-link pack-edit-cell" type="button" data-edit-cell="${esc(p.id)}" data-field="${field}" ${list.packingState === "已完结" ? "disabled" : ""}>${esc(p[field] || "")}</button>`;
    }
    return `<div class="pack-inline">
      <input id="pkCellInput" value="${esc(editing.value)}" />
      <button class="erp-btn primary" type="button" data-save-cell>保存</button>
      <button class="erp-btn" type="button" data-cancel-cell>取消</button>
    </div>`;
  }

  function boxTable(list) {
    const rows = list.boxes || [];
    const ids = rows.map((r) => r.id);
    return `<div class="erp-table-wrap"><table class="erp-table pack-table">
      <thead><tr>
        ${checkHead(boxSelected, ids, "box")}
        <th>序号</th><th>箱号</th><th>尺寸</th><th>纸箱类型</th><th>产品数量(Pcs)</th><th>产品信息</th>
        <th>重量</th><th>创建时间</th><th>创建人</th><th>质检状态</th><th class="pack-ops">操作</th>
      </tr></thead>
      <tbody>
        ${rows.map((row, i) => `<tr>
          ${checkCell(row.id, boxSelected, "box")}
          <td>${i + 1}</td>
          <td>${esc(row.caseNumber)}</td>
          <td>${esc(row.cartonSize)}</td>
          <td>${esc(row.cartonType)}</td>
          <td>${esc(row.quantity)}</td>
          <td>${esc(row.itemInfo)}</td>
          <td>${esc(row.weight)}</td>
          <td>${esc(row.createTime)}</td>
          <td>${esc(row.creator)}</td>
          <td>${row.qcState ? "确认无误" : "待确认"}</td>
          <td class="erp-ops pack-ops">
            <button class="erp-link" type="button" data-open-box="${esc(row.caseNumber)}">详情</button>
            ${row.editShow ? `<button class="erp-link" type="button" data-edit-box="${esc(row.caseNumber)}">编辑</button>` : ""}
            ${row.delShow ? `<button class="erp-link bad" type="button" data-del-box="${esc(row.id)}">删除</button>` : ""}
            ${!row.qcState && list.packingState !== "已完结" ? `<button class="erp-link" type="button" data-qc-box="${esc(row.id)}">质检确认无误</button>` : ""}
          </td>
        </tr>`).join("") || `<tr><td colspan="12">没有更多数据了！</td></tr>`}
      </tbody>
    </table></div>`;
  }

  function cartonTable(list) {
    const rows = list.cartons || [];
    const ids = rows.map((r) => r.id);
    return `<div class="erp-table-wrap"><table class="erp-table pack-table">
      <thead><tr>
        ${checkHead(cartonSelected, ids, "carton")}
        <th>序号</th><th>箱号</th><th>尺寸</th><th>重量</th><th>备注</th><th>箱号备注</th>
        <th>订单备注</th><th>质检状态</th><th>装箱数量</th><th class="pack-ops">操作</th>
      </tr></thead>
      <tbody>
        ${rows.map((row, i) => `<tr>
          ${checkCell(row.id, cartonSelected, "carton")}
          <td>${i + 1}</td>
          <td>${esc(row.cartonNumber)}</td>
          <td>${esc(row.cartonSize)}</td>
          <td>${esc(row.weight)}</td>
          <td>${esc(row.remark || "")}</td>
          <td>${esc(row.boxRemark || "")}</td>
          <td>${esc(row.orderRemark || "")}</td>
          <td>${row.qcState ? "确认无误" : "待确认"}</td>
          <td>${esc(row.quantity)}</td>
          <td class="erp-ops pack-ops">
            <button class="erp-link" type="button" data-open-ctn="${esc(row.cartonNumber)}">详情</button>
            ${row.editShow ? `<button class="erp-link" type="button" data-edit-ctn="${esc(row.cartonNumber)}">编辑</button>` : ""}
            ${row.delShow ? `<button class="erp-link bad" type="button" data-del-ctn="${esc(row.id)}">删除</button>` : ""}
            ${!row.qcState && list.packingState !== "已完结" ? `<button class="erp-link" type="button" data-qc-ctn="${esc(row.id)}">质检确认无误</button>` : ""}
          </td>
        </tr>`).join("") || `<tr><td colspan="11">没有更多数据了！</td></tr>`}
      </tbody>
    </table></div>`;
  }

  function shipHtml(list) {
    return `<div class="pack-ship">
      <div class="pack-ship-top">
        <div>发货仓: <b>${esc(list.shipFrom)}</b></div>
        <div>运输方式: <b>${esc(list.shipmentType || "—")}</b></div>
        <div>物流公司: <b>${esc(list.shipment || "—")}</b></div>
      </div>
      <div class="pack-ship-grid">
        <div>
          <div class="pack-ship-title">收货地址:</div>
          <p>公司名称: <b>${esc(list.shippingCompany || "—")}</b></p>
          <p>收件人: <b>${esc(list.shippingContact || "—")}</b></p>
          <p>地址: <b>${esc(list.shippingAddress || "—")}</b></p>
          <p>电话: <b>${esc(list.shippingTel || "—")}</b></p>
          <p>邮箱: <b>${esc(list.shippingEmail || "—")}</b></p>
        </div>
        <div>
          <div class="pack-ship-title">发货说明:</div>
          <textarea id="pkShipRemark" rows="12" ${list.packingState === "已完结" ? "readonly" : ""}>${esc(list.shippingRemark || "")}</textarea>
        </div>
      </div>
    </div>`;
  }

  function dialogHtml() {
    if (!dialog) return "";
    if (dialog.kind === "create" || dialog.kind === "add") return orderDialogHtml();
    if (dialog.kind === "pack") return packDialogHtml();
    if (dialog.kind === "weight") return weightDialogHtml();
    return "";
  }

  function orderDialogHtml() {
    const isCreate = dialog.kind === "create";
    const list = dialog.listId ? ensure().lists.find((row) => row.id === dialog.listId) : null;
    const orders = dialog.orders || [];
    const picked = dialog.picked || {};
    return `<div class="erp-modal-mask" data-close-dialog>
      <div class="erp-modal pack-modal order" data-stop>
        <div class="erp-modal-hd"><b>${isCreate ? "创建装箱清单" : "增加订单"}</b><button class="erp-link" type="button" data-close-dialog>✕</button></div>
        <div class="erp-modal-bd">
          ${isCreate ? `<div class="pack-form-row">
            <label>客户:
              <select id="dlgCustomer">
                <option value="">请选择客户</option>
                ${customers().map((c) => `<option value="${esc(c)}" ${dialog.customerNo === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
              </select>
            </label>
            <label>扫码: <input id="dlgScan" placeholder="请扫描包装单条码" value="${esc(dialog.scan || "")}" /></label>
          </div>` : `<div class="pack-form-row">
            <span>装箱清单号: <b>${esc(list.packingNumber)}</b></span>
            <span>客户: <b>${esc(list.customerNo)}</b></span>
            <label>扫码: <input id="dlgScan" placeholder="请扫描包装单条码" value="${esc(dialog.scan || "")}" /></label>
          </div>
          <div class="pack-form-row muted">发货仓: ${esc(list.shipFrom)}　运输方式: ${esc(list.shipmentType || "—")}　物流公司: ${esc(list.shipment || "—")}</div>`}
          <div class="pack-form-row">选择要装箱的生产订单: <span class="pack-tip" title="发货要求一样的订单才能一起装箱!">?</span></div>
          <div class="erp-table-wrap"><table class="erp-table">
            <thead><tr><th class="erp-check"></th><th>生产单号</th><th>销售单号</th><th>发货仓</th><th>运输方式</th><th>物流公司</th></tr></thead>
            <tbody>
              ${orders.map((row) => `<tr>
                <td class="erp-check"><input type="checkbox" data-pick-order="${esc(row.productionNumber)}" ${picked[row.productionNumber] ? "checked" : ""} /></td>
                <td>${esc(row.productionNumber)}</td>
                <td>${esc(row.originalNumber)}</td>
                <td>${esc(row.shipFrom)}</td>
                <td>${esc(row.shipmentType)}</td>
                <td>${esc(row.shipment)}</td>
              </tr>`).join("") || `<tr><td colspan="6">没有更多数据了！</td></tr>`}
            </tbody>
          </table></div>
        </div>
        <div class="erp-modal-ft">
          <button class="erp-btn" type="button" data-close-dialog>取消</button>
          <button class="erp-btn primary" type="button" id="dlgOrderOk" ${isCreate && !selectedIds(picked).length ? "disabled" : ""}>${isCreate ? "确定" : "确 定"}</button>
        </div>
      </div>
    </div>`;
  }

  function packDialogHtml() {
    const d = dialog;
    const readonly = d.mode === "detail";
    const sizes = d.cartonType === "BOX" ? DATA().BOX_SIZES : DATA().CTN_SIZES;
    const sizeValue = d.cartonType === "BOX" ? d.boxSize : d.cartonSize;
    return `<div class="erp-modal-mask">
      <div class="erp-modal pack-modal wide" data-stop>
        <div class="erp-modal-hd"><b>${readonly ? "装箱详情" : "装箱"}</b><button class="erp-link" type="button" data-close-dialog>✕</button></div>
        <div class="erp-modal-bd">
          <div class="pack-box-form">
            <label>箱号<input id="boxNo" value="${esc(d.boxNo)}" disabled /></label>
            <label>纸箱类型
              <select id="boxType" ${readonly || d.mode !== "create" ? "disabled" : ""}>
                <option value="CTN" ${d.cartonType === "CTN" ? "selected" : ""}>CTN</option>
                <option value="BOX" ${d.cartonType === "BOX" ? "selected" : ""}>BOX</option>
              </select>
            </label>
            <label>箱号备注<input id="boxRemark" value="${esc(d.boxRemark || "")}" ${readonly ? "disabled" : ""} /></label>
            <label>订单号备注<input id="orderRemark" value="${esc(d.orderRemark || "")}" ${readonly ? "disabled" : ""} /></label>
            <label class="size">纸箱尺寸
              <select id="boxSize" ${readonly ? "disabled" : ""}>
                ${sizes.map((s) => `<option value="${esc(s.materialNo)}" ${sizeValue === s.materialNo ? "selected" : ""}>${esc(s.dimension)}　${esc(s.weight)}</option>`).join("")}
              </select>
            </label>
            <label>重量(kg)<input id="boxWeight" value="${esc(d.weight || "")}" ${readonly ? "disabled" : ""} /></label>
          </div>
          ${readonly ? "" : `<div class="pack-form-row">
            <label>扫码: <input id="boxScan" placeholder="请扫描产品型号/Box条码" value="${esc(d.scan || "")}" /></label>
            <button class="erp-btn primary" type="button" id="boxDelRows" ${selectedIds(d.rowPicked || {}).length ? "" : "disabled"}>删除勾选产品</button>
            <button class="erp-btn primary" type="button" id="boxAddRows">添加10行</button>
          </div>`}
          <div class="erp-table-wrap"><table class="erp-table">
            <thead><tr>
              ${readonly ? "" : `<th class="erp-check"></th>`}
              <th>序号</th><th>产品型号</th><th>备注</th><th>客户产品型号</th><th>数量</th><th>重量(g)</th>
              <th class="pack-print-th">打印型号${readonly ? "" : `<button class="pack-gear" type="button" id="printSet" title="批量设置">⚙</button>${d.printOpen ? `<div class="pack-pop" data-stop>
                <b>打印型号</b>
                <label><input type="radio" name="printAll" value="CS型号" ${d.printChoice !== "客户型号" ? "checked" : ""} /> 全部CS型号</label>
                <label><input type="radio" name="printAll" value="客户型号" ${d.printChoice === "客户型号" ? "checked" : ""} /> 全部客户型号</label>
                <div class="pack-pop-ft">
                  <button class="erp-btn" type="button" id="printCancel">取消</button>
                  <button class="erp-btn primary" type="button" id="printOk">确定</button>
                </div>
              </div>` : ""}`}</th>${readonly ? "" : "<th>操作</th>"}
            </tr></thead>
            <tbody>
              ${(d.rows || []).map((row, i) => `<tr>
                ${readonly ? "" : `<td class="erp-check"><input type="checkbox" data-pack-row="${i}" ${d.rowPicked && d.rowPicked[i] ? "checked" : ""} /></td>`}
                <td>${i + 1}</td>
                <td>${readonly ? esc(row.itemNo) : `<input data-row-item="${i}" list="packItems" value="${esc(row.itemNo)}" placeholder="请输入产品型号" />`}</td>
                <td>${readonly ? esc(row.remark || "") : `<input data-row-remark="${i}" value="${esc(row.remark || "")}" />`}</td>
                <td>${esc(row.customerSku || "")}</td>
                <td>${readonly ? esc(row.quantity) : `<input data-row-qty="${i}" type="number" min="0" max="${esc(rowMaxQty(row))}" value="${esc(row.quantity || 0)}" />`}</td>
                <td>${esc(row.weight || "")}</td>
                <td>${readonly ? esc(row.printType || "") : `<select data-row-print="${i}"><option value="" ${!row.printType ? "selected" : ""}>请选择</option><option value="CS型号" ${row.printType === "CS型号" ? "selected" : ""}>CS型号</option><option value="客户型号" ${row.printType === "客户型号" ? "selected" : ""}>客户型号</option></select>`}</td>
                ${readonly ? "" : `<td><button class="erp-link bad" type="button" data-remove-row="${i}">－</button></td>`}
              </tr>`).join("")}
            </tbody>
          </table></div>
          <datalist id="packItems">${(d.suggest || []).map((item) => `<option value="${esc(item.itemNo)}">${esc(item.itemNo)}　${esc(item.unPackingQuantity)}</option>`).join("")}</datalist>
          ${d.cartonType === "CTN" ? `<div class="pack-form-row">箱号:</div>
            <div class="erp-table-wrap"><table class="erp-table">
              <thead><tr>${readonly ? "" : `<th class="erp-check"></th>`}<th>序号</th><th>箱号</th><th>产品数量</th><th>重量(kg)</th><th>尺寸</th></tr></thead>
              <tbody>
                ${(d.innerBoxes || []).map((box, i) => `<tr>
                  ${readonly ? "" : `<td class="erp-check"><input type="checkbox" data-inner-box="${esc(box.caseNumber)}" ${d.innerPicked && d.innerPicked[box.caseNumber] ? "checked" : ""} /></td>`}
                  <td>${i + 1}</td>
                  <td>${esc(box.caseNumber)}</td>
                  <td>${esc(box.quantity)}</td>
                  <td>${esc(box.weight)}</td>
                  <td>${esc(box.cartonSize)}</td>
                </tr>`).join("") || `<tr><td colspan="6">没有更多数据了！</td></tr>`}
              </tbody>
            </table></div>` : ""}
        </div>
        <div class="erp-modal-ft pack-box-ft">
          ${d.mode === "create" ? `<label class="pack-auto"><input type="checkbox" id="boxAuto" ${d.auto ? "checked" : ""} /> 自动生成</label>
            <input id="boxAutoN" type="number" min="1" max="999" value="${esc(d.autoN || 1)}" ${d.auto ? "" : "disabled"} />` : `<span></span>`}
          <div>
            <button class="erp-btn" type="button" data-close-dialog>关闭</button>
            ${readonly ? "" : `<button class="erp-btn primary" type="button" id="boxSave">确 定</button>`}
          </div>
        </div>
      </div>
    </div>`;
  }

  function weightDialogHtml() {
    return `<div class="erp-modal-mask">
      <div class="erp-modal pack-modal" data-stop>
        <div class="erp-modal-hd"><b>编辑重量</b><button class="erp-link" type="button" data-close-dialog>✕</button></div>
        <div class="erp-modal-bd">
          <div class="erp-table-wrap"><table class="erp-table">
            <thead><tr><th>序号</th><th>箱号</th><th>重量(kg)</th></tr></thead>
            <tbody>
              ${(dialog.rows || []).map((row, i) => `<tr>
                <td>${i + 1}</td><td>${esc(row.boxNumber)}</td>
                <td><input data-weight-row="${i}" value="${esc(row.weight || "")}" /></td>
              </tr>`).join("")}
            </tbody>
          </table></div>
        </div>
        <div class="erp-modal-ft">
          <button class="erp-btn" type="button" data-close-dialog>取消</button>
          <button class="erp-btn primary" type="button" id="weightSave">确认</button>
        </div>
      </div>
    </div>`;
  }

  function confirmHtml() {
    if (!confirmBox) return "";
    return `<div class="erp-modal-mask">
      <div class="erp-modal pack-confirm" data-stop>
        <div class="erp-modal-hd"><b>${esc(confirmBox.title)}</b></div>
        <div class="erp-modal-bd">${esc(confirmBox.text)}</div>
        <div class="erp-modal-ft">
          <button class="erp-btn" type="button" data-confirm-no>取消</button>
          <button class="erp-btn primary" type="button" data-confirm-yes>确定</button>
        </div>
      </div>
    </div>`;
  }

  function printHtml() {
    if (!printBox) return "";
    return `<div class="erp-modal-mask">
      <div class="erp-modal pack-modal wide" data-stop>
        <div class="erp-modal-hd"><b>${esc(printBox.title)}</b><button class="erp-link" type="button" data-close-print>✕</button></div>
        <div class="erp-modal-bd pack-print">${printBox.html}</div>
        <div class="erp-modal-ft">
          <button class="erp-btn" type="button" data-close-print>关闭</button>
          <button class="erp-btn primary" type="button" id="pkDoPrint">打印</button>
        </div>
      </div>
    </div>`;
  }

  function contentHtml(hash) {
    ensure();
    const id = detailIdOf(hash);
    return id ? detailHtml(currentList(hash)) : listHtml();
  }

  function ordersForCustomer(customerNo) {
    return ensure().orders.filter((row) => row.customerNo === customerNo);
  }
  function parseScan(text) {
    const parts = String(text || "").trim().split("/");
    if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) return null;
    return { salesOrderNo: text.trim(), customerNo: parts[1] };
  }

  function openCreate() {
    dialog = { kind: "create", customerNo: "", scan: "", orders: [], picked: {} };
  }
  function openAdd(listId) {
    const list = ensure().lists.find((row) => row.id === listId);
    dialog = { kind: "add", listId, scan: "", orders: ordersForCustomer(list.customerNo), picked: {} };
  }
  function applyCustomer(customerNo) {
    dialog.customerNo = customerNo;
    dialog.orders = ordersForCustomer(customerNo);
    dialog.picked = {};
  }
  function handleScan(text) {
    const parsed = parseScan(text);
    if (!parsed) { note("扫描结果异常", true); return; }
    if (dialog.kind === "create") applyCustomer(parsed.customerNo);
    else {
      const list = ensure().lists.find((row) => row.id === dialog.listId);
      if (list && String(list.customerNo) !== String(parsed.customerNo)) {
        note("扫码客户与当前装箱清单客户不一致", true);
        return;
      }
    }
    if (!dialog.orders.length) { note("未查询到对应生产订单", true); return; }
    const hits = dialog.orders.filter((row) => String(row.originalNumber || "").split(",").map((s) => s.trim()).some((n) => n === parsed.salesOrderNo || n.indexOf(parsed.salesOrderNo) >= 0));
    if (!hits.length) { note("未匹配到对应销售单", true); return; }
    hits.forEach((row) => { dialog.picked[row.productionNumber] = true; });
  }

  function createOrAdd() {
    const picked = (dialog.orders || []).filter((row) => dialog.picked[row.productionNumber]);
    if (!picked.length) { note("请选择要装箱的生产订单", true); return; }
    const shipKey = (row) => [row.shipFrom, row.shipmentType, row.shipment].join("|");
    if (picked.some((row) => shipKey(row) !== shipKey(picked[0]))) {
      note("发货要求一样的订单才能一起装箱!", true);
      return;
    }
    if (dialog.kind === "create") {
      const first = picked[0];
      const products = [];
      picked.forEach((order) => {
        order.products.forEach((p, idx) => {
          products.push(Object.assign(DATA().clone(p), { serialNumber: products.length + 1, packingQuantity: 0, boxNumber: [], cartonNumber: [] }));
        });
      });
      const list = {
        id: "PL-" + Date.now(),
        packingNumber: DATA().nextPackingNumber(store, first.customerNo),
        customerNo: first.customerNo,
        packFrom: first.packFrom,
        shipFrom: first.shipFrom,
        packingState: "待装箱",
        originalNumber: picked.map((row) => row.originalNumber).join(","),
        createTime: DATA().nowText(),
        shipmentType: first.shipmentType,
        shipment: first.shipment,
        shippingCompany: first.shippingCompany,
        shippingContact: first.shippingContact,
        shippingAddress: first.shippingAddress,
        shippingTel: first.shippingTel,
        shippingEmail: first.shippingEmail,
        shippingRemark: first.shippingRemark || "",
        products,
        boxes: [],
        cartons: []
      };
      DATA().recalc(list);
      store.lists.unshift(list);
      store.orders = store.orders.filter((row) => !dialog.picked[row.productionNumber]);
      persist();
      dialog = null;
      note("操作成功");
      location.hash = "#/pmc/packing";
      return;
    }
    const list = store.lists.find((row) => row.id === dialog.listId);
    if ([list.shipFrom, list.shipmentType, list.shipment].join("|") !== shipKey(picked[0])) {
      note("发货要求一样的订单才能一起装箱!", true);
      return;
    }
    picked.forEach((order) => {
      order.products.forEach((p) => {
        list.products.push(Object.assign(DATA().clone(p), { serialNumber: list.products.length + 1, packingQuantity: 0, boxNumber: [], cartonNumber: [] }));
      });
      if (list.originalNumber.indexOf(order.originalNumber) < 0) list.originalNumber += "," + order.originalNumber;
    });
    store.orders = store.orders.filter((row) => !dialog.picked[row.productionNumber]);
    DATA().recalc(list);
    persist();
    dialog = null;
    note("操作成功");
  }

  function finishList(id) {
    const list = store.lists.find((row) => row.id === id);
    if (!list) return;
    list.packingState = "已完结";
    DATA().recalc(list);
    persist();
    note("操作成功");
  }
  function deleteList(id) {
    store.lists = store.lists.filter((row) => row.id !== id);
    persist();
    note("删除成功!");
  }

  function openPack(list, mode, type, number) {
    const cartonType = type || "CTN";
    const sizes = cartonType === "BOX" ? DATA().BOX_SIZES : DATA().CTN_SIZES;
    const draft = {
      kind: "pack",
      mode: mode || "create",
      listId: list.id,
      cartonType,
      boxNo: DATA().nextCaseNumber(list, cartonType),
      boxRemark: "",
      orderRemark: "",
      boxSize: DATA().BOX_SIZES[0].materialNo,
      cartonSize: DATA().CTN_SIZES[0].materialNo,
      weight: "0",
      scan: "",
      auto: false,
      autoN: 1,
      printOpen: false,
      printChoice: "CS型号",
      rows: [],
      rowPicked: {},
      innerPicked: {},
      innerBoxes: (list.boxes || []).filter((box) => !(list.cartons || []).some((ctn) => (ctn.boxes || []).indexOf(box.caseNumber) >= 0)),
      suggest: list.products.filter((p) => p.unPackingQuantity > 0)
    };
    if (mode === "create") {
      const checked = list.products.filter((p) => productSelected[p.id] && p.unPackingQuantity > 0);
      draft.rows = checked.map((p) => ({
        itemNo: p.itemNo, remark: "", customerSku: p.customerSku, quantity: p.unPackingQuantity,
        weight: p.weight, printType: p.customerSku ? "客户型号" : "CS型号", schedulingDetailId: p.id, unPackingQuantity: p.unPackingQuantity
      }));
      draft.rows.push({ itemNo: "", remark: "", customerSku: "", quantity: 0, weight: "", printType: "", schedulingDetailId: "" });
    } else {
      const row = cartonType === "BOX"
        ? list.boxes.find((box) => box.caseNumber === number)
        : list.cartons.find((ctn) => ctn.cartonNumber === number);
      if (!row) return;
      draft.id = row.id;
      draft.boxNo = cartonType === "BOX" ? row.caseNumber : row.cartonNumber;
      draft.boxRemark = row.boxRemark || "";
      draft.orderRemark = row.orderRemark || "";
      draft.weight = row.weight || "";
      draft.boxSize = row.materialNo || draft.boxSize;
      draft.cartonSize = row.materialNo || draft.cartonSize;
      draft.rows = DATA().clone(row.items || []);
      if (cartonType === "CTN") {
        draft.innerBoxes = (list.boxes || []).filter((box) => (row.boxes || []).indexOf(box.caseNumber) >= 0 || !(list.cartons || []).some((ctn) => ctn.id !== row.id && (ctn.boxes || []).indexOf(box.caseNumber) >= 0));
        (row.boxes || []).forEach((n) => { draft.innerPicked[n] = true; });
      }
      if (mode === "edit") draft.rows.push({ itemNo: "", remark: "", customerSku: "", quantity: 0, weight: "", printType: "", schedulingDetailId: "" });
    }
    dialog = draft;
  }

  function rowMaxQty(row) {
    const list = currentList();
    const product = list && list.products.find((p) => p.id === row.schedulingDetailId);
    if (!product) return row.unPackingQuantity || 0;
    let extra = 0;
    if (dialog && dialog.mode === "edit" && dialog.id) {
      const current = dialog.cartonType === "BOX"
        ? (list.boxes || []).find((box) => box.id === dialog.id)
        : (list.cartons || []).find((ctn) => ctn.id === dialog.id);
      extra = ((current && current.items) || []).filter((item) => item.schedulingDetailId === product.id).reduce((n, item) => n + Number(item.quantity || 0), 0);
    }
    return Math.max(0, Number(product.unPackingQuantity || 0) + extra);
  }

  function fillRowByItem(itemNo, index) {
    const list = currentList();
    const used = new Set((dialog.rows || []).map((row, i) => i === index ? "" : row.schedulingDetailId).filter(Boolean));
    const hit = list.products.find((p) => p.itemNo === itemNo && !used.has(p.id) && (p.unPackingQuantity > 0 || dialog.mode === "edit"));
    if (!hit) {
      dialog.rows[index] = { itemNo: "", remark: "", customerSku: "", quantity: 0, weight: "", printType: "", schedulingDetailId: "" };
      return;
    }
    dialog.rows[index] = {
      itemNo: hit.itemNo,
      remark: "",
      customerSku: hit.customerSku,
      quantity: dialog.mode === "edit" ? (dialog.rows[index].quantity || hit.unPackingQuantity) : hit.unPackingQuantity,
      weight: hit.weight,
      printType: hit.customerSku ? "客户型号" : "CS型号",
      schedulingDetailId: hit.id,
      unPackingQuantity: hit.unPackingQuantity
    };
  }

  function scanProduct(text) {
    const list = currentList();
    const code = String(text || "").trim();
    if (!code) return;
    if (dialog.cartonType === "CTN") {
      const box = (dialog.innerBoxes || []).find((row) => row.caseNumber === code || (list.packingNumber + row.caseNumber) === code);
      if (box) {
        dialog.innerPicked[box.caseNumber] = true;
        note("已勾选箱号：" + box.caseNumber);
        dialog.scan = "";
        return;
      }
    }
    let itemNo = code;
    let hit = list.products.find((p) => p.itemNo.toUpperCase() === code.toUpperCase() && p.unPackingQuantity > 0);
    if (!hit) hit = list.products.find((p) => String(p.customerBarcode || "").toUpperCase() === code.toUpperCase() && p.unPackingQuantity > 0);
    if (!hit) { note("扫描结果异常", true); return; }
    let idx = dialog.rows.findIndex((row) => !row.itemNo);
    if (idx < 0) {
      dialog.rows.push({ itemNo: "", remark: "", customerSku: "", quantity: 0 });
      idx = dialog.rows.length - 1;
    }
    fillRowByItem(hit.itemNo, idx);
    dialog.scan = "";
  }

  function applyPackedQty(list) {
    const packed = {};
    const boxMap = {};
    const ctnMap = {};
    (list.boxes || []).forEach((box) => {
      (box.items || []).forEach((item) => {
        packed[item.schedulingDetailId] = (packed[item.schedulingDetailId] || 0) + Number(item.quantity || 0);
        boxMap[item.schedulingDetailId] = boxMap[item.schedulingDetailId] || [];
        if (boxMap[item.schedulingDetailId].indexOf(box.caseNumber) < 0) boxMap[item.schedulingDetailId].push(box.caseNumber);
      });
    });
    (list.cartons || []).forEach((ctn) => {
      (ctn.items || []).forEach((item) => {
        packed[item.schedulingDetailId] = (packed[item.schedulingDetailId] || 0) + Number(item.quantity || 0);
        ctnMap[item.schedulingDetailId] = ctnMap[item.schedulingDetailId] || [];
        if (ctnMap[item.schedulingDetailId].indexOf(ctn.cartonNumber) < 0) ctnMap[item.schedulingDetailId].push(ctn.cartonNumber);
      });
      (ctn.boxes || []).forEach((caseNumber) => {
        const box = (list.boxes || []).find((row) => row.caseNumber === caseNumber);
        (box && box.items || []).forEach((item) => {
          ctnMap[item.schedulingDetailId] = ctnMap[item.schedulingDetailId] || [];
          if (ctnMap[item.schedulingDetailId].indexOf(ctn.cartonNumber) < 0) ctnMap[item.schedulingDetailId].push(ctn.cartonNumber);
        });
      });
    });
    list.products.forEach((p) => {
      const inBox = (boxMap[p.id] || []).length > 0;
      p.packingQuantity = inBox
        ? (list.boxes || []).reduce((n, box) => n + (box.items || []).filter((item) => item.schedulingDetailId === p.id).reduce((m, item) => m + Number(item.quantity || 0), 0), 0)
        : (packed[p.id] || 0);
      if (!inBox) {
        p.packingQuantity = (list.cartons || []).reduce((n, ctn) => n + (ctn.items || []).filter((item) => item.schedulingDetailId === p.id).reduce((m, item) => m + Number(item.quantity || 0), 0), 0);
      } else {
        const boxed = p.packingQuantity;
        const loose = (list.cartons || []).reduce((n, ctn) => n + (ctn.items || []).filter((item) => item.schedulingDetailId === p.id).reduce((m, item) => m + Number(item.quantity || 0), 0), 0);
        p.packingQuantity = boxed + loose;
      }
      p.boxNumber = boxMap[p.id] || [];
      p.cartonNumber = ctnMap[p.id] || [];
    });
    DATA().recalc(list);
  }

  function savePack() {
    const list = currentList();
    const d = dialog;
    if (!String(d.weight || "").trim()) { note("请输入重量", true); return; }
    const items = (d.rows || []).filter((row) => row.itemNo && Number(row.quantity) !== 0).map((row) => ({
      schedulingDetailId: row.schedulingDetailId,
      itemNo: row.itemNo,
      remark: row.remark || "",
      customerSku: row.customerSku || "",
      quantity: Number(row.quantity || 0),
      printType: row.printType || "CS型号"
    }));
    const timesCheck = d.mode === "create" && d.auto ? Math.max(1, Number(d.autoN || 1)) : 1;
    const usedQty = {};
    items.forEach((row) => { usedQty[row.schedulingDetailId] = (usedQty[row.schedulingDetailId] || 0) + Number(row.quantity || 0) * timesCheck; });
    for (const id of Object.keys(usedQty)) {
      const product = list.products.find((p) => p.id === id);
      const max = rowMaxQty({ schedulingDetailId: id, unPackingQuantity: product ? product.unPackingQuantity : 0 });
      if (!product || usedQty[id] > max) { note("装箱数量不能超过待装箱数量", true); return; }
    }
    const inner = selectedIds(d.innerPicked || {});
    if (!items.length && !inner.length) { note("请至少装入一款产品或内箱!", true); return; }
    const sizes = d.cartonType === "BOX" ? DATA().BOX_SIZES : DATA().CTN_SIZES;
    const materialNo = d.cartonType === "BOX" ? d.boxSize : d.cartonSize;
    const size = sizes.find((s) => s.materialNo === materialNo) || sizes[0];
    const qty = items.reduce((n, row) => n + Number(row.quantity || 0), 0) + inner.reduce((n, caseNumber) => {
      const box = list.boxes.find((row) => row.caseNumber === caseNumber);
      return n + Number(box ? box.quantity : 0);
    }, 0);
    const info = items.map((row) => `${row.itemNo} x${row.quantity}`).join(", ") || inner.join(", ");
    const times = d.mode === "create" && d.auto ? Math.max(1, Number(d.autoN || 1)) : 1;
    if (d.mode === "create") {
      for (let i = 0; i < times; i++) {
        const no = i === 0 ? d.boxNo : DATA().nextCaseNumber(list, d.cartonType);
        if (d.cartonType === "BOX") {
          list.boxes.push({
            id: "BOX-" + Date.now() + "-" + i, caseNumber: no, cartonSize: size.dimension, cartonType: "BOX",
            quantity: qty, itemInfo: info, weight: d.weight, createTime: DATA().nowText(), creator: "演示账号",
            qcState: false, boxRemark: d.boxRemark, orderRemark: d.orderRemark, materialNo: size.materialNo, items: DATA().clone(items)
          });
        } else {
          list.cartons.push({
            id: "CTN-" + Date.now() + "-" + i, cartonNumber: no, cartonSize: size.dimension, weight: d.weight,
            remark: "", boxRemark: d.boxRemark, orderRemark: d.orderRemark, qcState: false, quantity: qty,
            materialNo: size.materialNo, items: DATA().clone(items), boxes: inner.slice()
          });
        }
        if (i < times - 1) DATA().recalc(list);
      }
      applyPackedQty(list);
      persist();
      dialog = null;
      note("装箱成功!");
      return;
    }
    if (d.cartonType === "BOX") {
      const box = list.boxes.find((row) => row.id === d.id);
      Object.assign(box, { cartonSize: size.dimension, quantity: qty, itemInfo: info, weight: d.weight, boxRemark: d.boxRemark, orderRemark: d.orderRemark, materialNo: size.materialNo, items });
    } else {
      const ctn = list.cartons.find((row) => row.id === d.id);
      Object.assign(ctn, { cartonSize: size.dimension, weight: d.weight, boxRemark: d.boxRemark, orderRemark: d.orderRemark, quantity: qty, materialNo: size.materialNo, items, boxes: inner });
    }
    applyPackedQty(list);
    persist();
    dialog = null;
    note("修改装箱成功!");
  }

  function download(name, rows) {
    const csv = rows.map((line) => line.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function bind(ctx) {
    const rerender = () => ctx.render();
    const list = currentList();

    const search = document.getElementById("pkSearch");
    if (search) search.onclick = () => {
      filters.packingNumber = (document.getElementById("pkNo") || {}).value || "";
      filters.customerNo = (document.getElementById("pkCustomer") || {}).value || "";
      filters.start = (document.getElementById("pkStart") || {}).value || "";
      filters.end = (document.getElementById("pkEnd") || {}).value || "";
      page = 1;
      rerender();
    };
    const reset = document.getElementById("pkReset");
    if (reset) reset.onclick = () => {
      filters = { packingNumber: "", customerNo: "", start: "", end: "" };
      tab = "All";
      page = 1;
      selected = {};
      rerender();
    };
    const create = document.getElementById("pkCreate");
    if (create) create.onclick = () => { openCreate(); rerender(); };
    document.querySelectorAll("[data-pack-tab]").forEach((btn) => {
      btn.onclick = () => { tab = btn.dataset.packTab; page = 1; rerender(); };
    });
    document.querySelectorAll("[data-page]").forEach((btn) => {
      btn.onclick = () => { page = Number(btn.dataset.page); rerender(); };
    });
    document.querySelectorAll("[data-open-detail]").forEach((btn) => {
      btn.onclick = () => { location.hash = "#/pmc/packing-detail/" + btn.dataset.openDetail; };
    });
    document.querySelectorAll("[data-add-order]").forEach((btn) => {
      btn.onclick = () => { openAdd(btn.dataset.addOrder); rerender(); };
    });
    document.querySelectorAll("[data-finish]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "提示", text: "是否确认完结?", action: "finish", id: btn.dataset.finish }; rerender(); };
    });
    document.querySelectorAll("[data-del-list]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "删除", text: "是否确认删除?", action: "del-list", id: btn.dataset.delList }; rerender(); };
    });
    document.querySelectorAll("[data-back-list]").forEach((btn) => {
      btn.onclick = () => { location.hash = "#/pmc/packing"; };
    });
    document.querySelectorAll("[data-detail-tab]").forEach((btn) => {
      btn.onclick = () => { detailTab = Number(btn.dataset.detailTab); editingCell = null; rerender(); };
    });
    const pq = document.getElementById("pkProductQ");
    if (pq) pq.oninput = () => {
      productQuery = pq.value;
      const pos = pq.selectionStart;
      rerender();
      const next = document.getElementById("pkProductQ");
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    };
    document.querySelectorAll("[data-edit-cell]").forEach((btn) => {
      btn.onclick = () => {
        const p = list.products.find((row) => row.id === btn.dataset.editCell);
        editingCell = { id: p.id, field: btn.dataset.field, value: p[btn.dataset.field] || "" };
        rerender();
      };
    });
    const saveCell = document.querySelector("[data-save-cell]");
    if (saveCell) saveCell.onclick = () => {
      const p = list.products.find((row) => row.id === editingCell.id);
      p[editingCell.field] = (document.getElementById("pkCellInput") || {}).value || "";
      persist();
      editingCell = null;
      note("保存成功!");
      rerender();
    };
    const cancelCell = document.querySelector("[data-cancel-cell]");
    if (cancelCell) cancelCell.onclick = () => { editingCell = null; rerender(); };

    document.querySelectorAll("[data-check]").forEach((box) => {
      box.onchange = () => {
        const map = { list: selected, product: productSelected, box: boxSelected, carton: cartonSelected }[box.dataset.check];
        map[box.dataset.id] = box.checked;
        rerender();
      };
    });
    document.querySelectorAll("[data-check-all]").forEach((box) => {
      box.onchange = () => {
        const name = box.dataset.checkAll;
        const map = { list: selected, product: productSelected, box: boxSelected, carton: cartonSelected }[name];
        const ids = name === "list" ? paged(filteredLists()).rows.map((r) => r.id)
          : name === "product" ? list.products.map((r) => r.id)
          : name === "box" ? list.boxes.map((r) => r.id)
          : list.cartons.map((r) => r.id);
        ids.forEach((id) => { map[id] = box.checked; });
        rerender();
      };
      if (box.dataset.partial) box.indeterminate = true;
    });

    const packBtn = document.getElementById("pkPack");
    if (packBtn) packBtn.onclick = () => { if (!openPackAssist(list)) rerender(); };
    document.querySelectorAll("[data-open-box]").forEach((btn) => { btn.onclick = () => { openPack(list, "detail", "BOX", btn.dataset.openBox); rerender(); }; });
    document.querySelectorAll("[data-open-ctn]").forEach((btn) => { btn.onclick = () => { openPack(list, "detail", "CTN", btn.dataset.openCtn); rerender(); }; });
    document.querySelectorAll("[data-edit-box]").forEach((btn) => { btn.onclick = () => { openPack(list, "edit", "BOX", btn.dataset.editBox); rerender(); }; });
    document.querySelectorAll("[data-edit-ctn]").forEach((btn) => { btn.onclick = () => { openPack(list, "edit", "CTN", btn.dataset.editCtn); rerender(); }; });
    document.querySelectorAll("[data-del-box]").forEach((btn) => { btn.onclick = () => { confirmBox = { title: "删除", text: "是否确认删除?", action: "del-box", id: btn.dataset.delBox }; rerender(); }; });
    document.querySelectorAll("[data-del-ctn]").forEach((btn) => { btn.onclick = () => { confirmBox = { title: "删除", text: "是否确认删除?", action: "del-ctn", id: btn.dataset.delCtn }; rerender(); }; });
    document.querySelectorAll("[data-qc-box]").forEach((btn) => {
      btn.onclick = () => {
        const row = list.boxes.find((item) => item.id === btn.dataset.qcBox);
        row.qcState = true;
        DATA().recalc(list);
        persist();
        note("质检完成!");
        rerender();
      };
    });
    document.querySelectorAll("[data-qc-ctn]").forEach((btn) => {
      btn.onclick = () => {
        const row = list.cartons.find((item) => item.id === btn.dataset.qcCtn);
        row.qcState = true;
        DATA().recalc(list);
        persist();
        note("质检完成!");
        rerender();
      };
    });
    const qcAll = document.getElementById("pkQcAll");
    if (qcAll) qcAll.onclick = () => { confirmBox = { title: "提示", text: "确认质检全部箱子吗？", action: "qc-all" }; rerender(); };
    const editWeight = document.getElementById("pkEditWeight");
    if (editWeight) editWeight.onclick = () => {
      const rows = detailTab === 2
        ? list.boxes.filter((row) => boxSelected[row.id])
        : list.cartons.filter((row) => cartonSelected[row.id]);
      if (rows.some((row) => row.qcState)) { note("不能修改已质检完毕的箱子的重量！", true); rerender(); return; }
      dialog = { kind: "weight", rows: rows.map((row) => ({ id: row.id, boxNumber: row.caseNumber || row.cartonNumber, weight: row.weight })) };
      rerender();
    };
    const exportBtn = document.getElementById("pkExport");
    if (exportBtn) exportBtn.onclick = () => {
      download(list.packingNumber + ".csv", [["装箱清单", list.packingNumber], ["客户", list.customerNo], ["产品型号", "数量", "已装箱", "待装箱"]].concat(list.products.map((p) => [p.itemNo, p.quantity, p.packingQuantity, p.unPackingQuantity])));
      note("导出成功");
      rerender();
    };
    const shipRemark = document.getElementById("pkShipRemark");
    if (shipRemark) shipRemark.onchange = () => { list.shippingRemark = shipRemark.value; persist(); note("保存成功!"); rerender(); };

    function openPrint(title, html) { printBox = { title, html }; rerender(); }
    const printBoxBtn = document.getElementById("pkPrintBox");
    if (printBoxBtn) printBoxBtn.onclick = () => {
      const rows = list.boxes.filter((row) => boxSelected[row.id]);
      openPrint("打印Box装箱清单", rows.map((row) => `<section><h3>${esc(row.caseNumber)}</h3><p>装箱清单 ${esc(list.packingNumber)}　客户 ${esc(list.customerNo)}　正单 ${esc(list.originalNumber)}</p><ul>${(row.items || []).map((item) => `<li>${esc(item.itemNo)} × ${esc(item.quantity)}</li>`).join("")}</ul></section>`).join(""));
    };
    const printCtnLabel = document.getElementById("pkPrintCtnLabel");
    if (printCtnLabel) printCtnLabel.onclick = () => {
      const rows = list.cartons.filter((row) => cartonSelected[row.id]);
      openPrint("打印外箱标签", rows.map((row) => `<section class="pack-label"><h3>${esc(row.cartonNumber)}${esc(row.boxRemark || "")}</h3><p>${esc(list.originalNumber)}</p><p>${esc(row.orderRemark || "")}</p></section>`).join(""));
    };
    const printCtn = document.getElementById("pkPrintCtn");
    if (printCtn) printCtn.onclick = () => {
      const rows = list.cartons.filter((row) => cartonSelected[row.id]);
      openPrint("打印装箱清单", rows.map((row) => `<section><h3>${esc(row.cartonNumber)}</h3><p>装箱清单 ${esc(list.packingNumber)}　客户 ${esc(list.customerNo)}</p><ul>${(row.items || []).map((item) => `<li>${esc(item.itemNo)} × ${esc(item.quantity)}</li>`).join("")}${(row.boxes || []).map((n) => `<li>内箱 ${esc(n)}</li>`).join("")}</ul></section>`).join(""));
    };

    document.querySelectorAll("[data-close-dialog]").forEach((el) => {
      el.onclick = (ev) => { if (ev.target === el || el.dataset.closeDialog !== undefined) { dialog = null; rerender(); } };
    });
    document.querySelectorAll("[data-stop]").forEach((el) => { el.onclick = (ev) => ev.stopPropagation(); });
    const dlgCustomer = document.getElementById("dlgCustomer");
    if (dlgCustomer) dlgCustomer.onchange = () => { applyCustomer(dlgCustomer.value); rerender(); };
    const dlgScan = document.getElementById("dlgScan");
    if (dlgScan) dlgScan.onkeydown = (ev) => {
      if (ev.key === "Enter") { dialog.scan = dlgScan.value; handleScan(dlgScan.value); rerender(); }
    };
    document.querySelectorAll("[data-pick-order]").forEach((box) => {
      box.onchange = () => { dialog.picked[box.dataset.pickOrder] = box.checked; rerender(); };
    });
    const dlgOrderOk = document.getElementById("dlgOrderOk");
    if (dlgOrderOk) dlgOrderOk.onclick = () => { createOrAdd(); rerender(); };

    const boxType = document.getElementById("boxType");
    if (boxType) boxType.onchange = () => {
      syncPackForm();
      dialog.cartonType = boxType.value;
      dialog.boxNo = DATA().nextCaseNumber(list, dialog.cartonType);
      dialog.boxSize = DATA().BOX_SIZES[0].materialNo;
      dialog.cartonSize = DATA().CTN_SIZES[0].materialNo;
      rerender();
    };
    ["boxRemark", "orderRemark", "boxWeight", "boxScan"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.onchange = () => {
        if (id === "boxRemark") dialog.boxRemark = el.value;
        if (id === "orderRemark") dialog.orderRemark = el.value;
        if (id === "boxWeight") dialog.weight = el.value;
        if (id === "boxScan") dialog.scan = el.value;
      };
    });
    const boxSize = document.getElementById("boxSize");
    if (boxSize) boxSize.onchange = () => {
      if (dialog.cartonType === "BOX") dialog.boxSize = boxSize.value;
      else dialog.cartonSize = boxSize.value;
    };
    const boxScan = document.getElementById("boxScan");
    if (boxScan) boxScan.onkeydown = (ev) => { if (ev.key === "Enter") { scanProduct(boxScan.value); rerender(); } };
    const boxAddRows = document.getElementById("boxAddRows");
    if (boxAddRows) boxAddRows.onclick = () => {
      syncPackForm();
      for (let i = 0; i < 10; i++) dialog.rows.push({ itemNo: "", remark: "", customerSku: "", quantity: 0, weight: "", printType: "", schedulingDetailId: "" });
      rerender();
    };
    document.querySelectorAll("[data-row-item]").forEach((el) => {
      el.onchange = () => { fillRowByItem(el.value, Number(el.dataset.rowItem)); rerender(); };
    });
    document.querySelectorAll("[data-row-remark]").forEach((el) => { el.onchange = () => { dialog.rows[Number(el.dataset.rowRemark)].remark = el.value; }; });
    document.querySelectorAll("[data-row-qty]").forEach((el) => { el.onchange = () => { dialog.rows[Number(el.dataset.rowQty)].quantity = Number(el.value || 0); }; });
    document.querySelectorAll("[data-row-print]").forEach((el) => { el.onchange = () => { dialog.rows[Number(el.dataset.rowPrint)].printType = el.value; }; });
    document.querySelectorAll("[data-pack-row]").forEach((el) => { el.onchange = () => { syncPackForm(); dialog.rowPicked[el.dataset.packRow] = el.checked; rerender(); }; });
    document.querySelectorAll("[data-remove-row]").forEach((el) => { el.onclick = () => { syncPackForm(); dialog.rows.splice(Number(el.dataset.removeRow), 1); rerender(); }; });
    const boxDelRows = document.getElementById("boxDelRows");
    if (boxDelRows) boxDelRows.onclick = () => {
      syncPackForm();
      dialog.rows = dialog.rows.filter((_, i) => !dialog.rowPicked[i]);
      dialog.rowPicked = {};
      rerender();
    };
    document.querySelectorAll("[data-inner-box]").forEach((el) => { el.onchange = () => { dialog.innerPicked[el.dataset.innerBox] = el.checked; }; });
    const boxAuto = document.getElementById("boxAuto");
    if (boxAuto) boxAuto.onchange = () => { syncPackForm(); dialog.auto = boxAuto.checked; rerender(); };
    const boxAutoN = document.getElementById("boxAutoN");
    if (boxAutoN) boxAutoN.onchange = () => { dialog.autoN = Number(boxAutoN.value || 1); };
    const boxSave = document.getElementById("boxSave");
    if (boxSave) boxSave.onclick = () => {
      syncPackForm();
      savePack();
      rerender();
    };
    document.querySelectorAll("[data-weight-row]").forEach((el) => { el.onchange = () => { dialog.rows[Number(el.dataset.weightRow)].weight = el.value; }; });
    const weightSave = document.getElementById("weightSave");
    if (weightSave) weightSave.onclick = () => {
      dialog.rows.forEach((row) => {
        const target = (list.boxes || []).find((item) => item.id === row.id) || (list.cartons || []).find((item) => item.id === row.id);
        if (target) target.weight = row.weight;
      });
      persist();
      dialog = null;
      note("保存成功!");
      rerender();
    };

    const yes = document.querySelector("[data-confirm-yes]");
    if (yes) yes.onclick = () => {
      const act = confirmBox;
      confirmBox = null;
      if (act.action === "finish") finishList(act.id);
      if (act.action === "del-list") deleteList(act.id);
      if (act.action === "del-box") {
        list.boxes = list.boxes.filter((row) => row.id !== act.id);
        applyPackedQty(list);
        persist();
        note("删除成功!");
      }
      if (act.action === "del-ctn") {
        list.cartons = list.cartons.filter((row) => row.id !== act.id);
        applyPackedQty(list);
        persist();
        note("删除成功!");
      }
      if (act.action === "qc-all") {
        const rows = detailTab === 2 ? list.boxes : list.cartons;
        const pending = rows.filter((row) => !row.qcState);
        if (!pending.length) note("已全部质检完毕！", true);
        else {
          pending.forEach((row) => { row.qcState = true; });
          DATA().recalc(list);
          persist();
          note("质检全部完成!");
        }
      }
      rerender();
    };
    const no = document.querySelector("[data-confirm-no]");
    if (no) no.onclick = () => { confirmBox = null; rerender(); };
    document.querySelectorAll("[data-close-print]").forEach((el) => { el.onclick = () => { printBox = null; rerender(); }; });
    const doPrint = document.getElementById("pkDoPrint");
    if (doPrint) doPrint.onclick = () => window.print();

    const printSet = document.getElementById("printSet");
    if (printSet) printSet.onclick = () => { syncPackForm(); dialog.printOpen = !dialog.printOpen; rerender(); };
    document.querySelectorAll("[name=printAll]").forEach((el) => { el.onchange = () => { dialog.printChoice = el.value; }; });
    const printCancel = document.getElementById("printCancel");
    if (printCancel) printCancel.onclick = () => { dialog.printOpen = false; rerender(); };
    const printOk = document.getElementById("printOk");
    if (printOk) printOk.onclick = () => {
      syncPackForm();
      const choice = (document.querySelector("[name=printAll]:checked") || {}).value || dialog.printChoice || "CS型号";
      dialog.rows.forEach((row) => { if (row.itemNo) row.printType = choice; });
      dialog.printOpen = false;
      rerender();
    };

    document.removeEventListener("keydown", onPackKey);
    document.addEventListener("keydown", onPackKey);
  }

  function syncPackForm() {
    if (!dialog || dialog.kind !== "pack") return;
    const remark = document.getElementById("boxRemark");
    const orderRemark = document.getElementById("orderRemark");
    const weight = document.getElementById("boxWeight");
    const scan = document.getElementById("boxScan");
    const size = document.getElementById("boxSize");
    if (remark) dialog.boxRemark = remark.value;
    if (orderRemark) dialog.orderRemark = orderRemark.value;
    if (weight) dialog.weight = weight.value;
    if (scan) dialog.scan = scan.value;
    if (size) {
      if (dialog.cartonType === "BOX") dialog.boxSize = size.value;
      else dialog.cartonSize = size.value;
    }
    document.querySelectorAll("[data-row-item]").forEach((el) => {
      const row = dialog.rows[Number(el.dataset.rowItem)];
      if (row) row.itemNo = el.value;
    });
    document.querySelectorAll("[data-row-remark]").forEach((el) => {
      const row = dialog.rows[Number(el.dataset.rowRemark)];
      if (row) row.remark = el.value;
    });
    document.querySelectorAll("[data-row-qty]").forEach((el) => {
      const row = dialog.rows[Number(el.dataset.rowQty)];
      if (row) row.quantity = Number(el.value || 0);
    });
    document.querySelectorAll("[data-row-print]").forEach((el) => {
      const row = dialog.rows[Number(el.dataset.rowPrint)];
      if (row) row.printType = el.value;
    });
  }

  function onPackKey(ev) {
    if (ev.key !== "Escape" || (!dialog && !confirmBox && !printBox)) return;
    dialog = null;
    confirmBox = null;
    printBox = null;
    location.hash = location.hash;
  }

  function resetView() {
    flash = null;
    dialog = null;
    confirmBox = null;
    printBox = null;
    editingCell = null;
    productQuery = "";
    productSelected = {};
    boxSelected = {};
    cartonSelected = {};
  }

  window.PMC_PACKING = {
    isPackingHash,
    contentHtml,
    bind,
    resetView,
    titleOf(hash) { return detailIdOf(hash) ? "装箱详情" : "装箱清单列表"; }
  };
})();
