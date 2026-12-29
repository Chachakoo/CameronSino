(function () {
  const DATA = () => window.OPS_DATA;
  const PAGE_SIZE = 20;
  const LIST_HASHES = [
    "#/b2b-processing", "#/b2b-transfer", "#/b2b-local-ship", "#/b2b-forward-ship", "#/b2b-forward-list",
    "#/b2d-orders", "#/b2d-delivery", "#/b2d-fee", "#/b2d-cancel", "#/b2d-return", "#/b2d-invoice",
    "#/express-company", "#/express-country", "#/zipcode"
  ];

  let store = null;
  let flash = null;
  let pendingFlash = null;
  let ctxRef = null;
  let page = 1;
  let selected = {};
  let dialog = null;
  let confirmBox = null;
  let detailTab = "产品明细";
  let editingQty = false;
  let qtyDraft = {};
  let transferDraft = { reason: "", lines: [], picked: {} };
  let returnDraft = null;
  let filters = {};
  let tab = "";
  let region = "HK";
  let chip = "全部";
  let warehouseTab = "全部";

  function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function dash(v) { return v === 0 || v ? String(v) : "—"; }
  function ensure() {
    if (!store) store = DATA().load();
    return store;
  }
  function persist() { DATA().save(store); }
  function note(text, err) { flash = { text, err: !!err }; }
  function rerender() { if (ctxRef) ctxRef.render(); }
  function localHash(hash) {
    const h = hash || location.hash || "";
    if (h.indexOf("#/ops") === 0) {
      const rest = h.slice(5);
      return rest ? "#" + rest : "#/b2b-processing";
    }
    return h;
  }
  function isOpsHash(hash) {
    return /^#\/ops(\/|$)/.test(hash || "");
  }
  function parseHash(hash) {
    const local = localHash(hash);
    const parts = local.replace(/^#\//, "").split("/");
    return { page: "#/" + (parts[0] || "b2b-processing"), id: parts[1] ? decodeURIComponent(parts.slice(1).join("/")) : "" };
  }
  function parentOf(page) {
    if (page.indexOf("#/b2b-processing") === 0) return "#/b2b-processing";
    if (page.indexOf("#/b2b-transfer") === 0) return "#/b2b-transfer";
    if (page.indexOf("#/b2b-local-ship") === 0) return "#/b2b-local-ship";
    if (page.indexOf("#/b2b-forward-ship") === 0) return "#/b2b-forward-ship";
    if (page.indexOf("#/b2b-forward-list") === 0) return "#/b2b-forward-list";
    if (page.indexOf("#/b2d-return") === 0) return "#/b2d-return";
    return page;
  }
  function go(hash) {
    pendingFlash = flash;
    location.hash = "#/ops" + String(hash).replace(/^#/, "");
  }
  function encodeId(id) { return encodeURIComponent(id); }
  function flashHtml() {
    if (!flash) return "";
    return `<div class="erp-flash ${flash.err ? "err" : ""}">${esc(flash.text)}</div>`;
  }
  function iconBtn(kind, title, attrs) {
    const color = kind === "del" ? "#f56c6c" : "var(--erp-primary)";
    const paths = {
      detail: "M4 5h16v2H4V5zm0 6h16v2H4v-2zm0 6h11v2H4v-2z",
      edit: "M4 17.2V20h2.8L17.7 9.1l-2.8-2.8L4 17.2zM19.7 7.1a1 1 0 0 0 0-1.4l-1.4-1.4a1 1 0 0 0-1.4 0l-1.1 1.1 2.8 2.8 1.1-1.1z",
      copy: "M8 8h10v12H8V8zm-2 2H4v12h12v-2H6V10z",
      del: "M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v8h-2V9zm4 0h2v8h-2V9zM7 9h2v8H7V9z",
      ship: "M3 7h11v8H3V7zm11 2h4l3 3v3h-7V9zM6.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"
    };
    return `<button class="erp-icon-btn" type="button" title="${esc(title)}" style="color:${color}" ${attrs}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="${paths[kind] || paths.detail}"/></svg></button>`;
  }
  function checkCell(id) {
    return `<td class="erp-check"><input type="checkbox" data-check="${esc(id)}" ${selected[id] ? "checked" : ""} /></td>`;
  }
  function checkHead(ids) {
    const on = ids.length && ids.every((id) => selected[id]);
    const some = ids.some((id) => selected[id]);
    return `<th class="erp-check"><input type="checkbox" data-check-all ${on ? "checked" : ""} ${some && !on ? "data-partial=1" : ""} /></th>`;
  }
  function selectedIds() { return Object.keys(selected).filter((id) => selected[id]); }
  function paged(rows) {
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > pages) page = pages;
    const start = (page - 1) * PAGE_SIZE;
    return { rows: rows.slice(start, start + PAGE_SIZE), total, pages };
  }
  function pagerHtml(view) {
    return `<div class="erp-pager">共 ${view.total} 条记录　<button class="erp-link" type="button" data-page="${Math.max(1, page - 1)}">‹</button>　${page} / ${view.pages}　<button class="erp-link" type="button" data-page="${Math.min(view.pages, page + 1)}">›</button></div>`;
  }
  function regionHtml(list) {
    if (!list || !list.length) return "";
    return `<div class="erp-tabs ops-region">${list.map((item) => `<button class="erp-tab ${region === item ? "active" : ""}" type="button" data-region="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
  }
  function tabsHtml(list) {
    if (!list || !list.length) return "";
    return `<div class="erp-tabs">${list.map((item) => `<button class="erp-tab ${tab === item ? "active" : ""}" type="button" data-tab="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
  }
  function detailTabsHtml(list) {
    if (!list || !list.length) return "";
    return `<div class="erp-tabs">${list.map((item) => `<button class="erp-tab ${detailTab === item ? "active" : ""}" type="button" data-detail-tab="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
  }
  function warehouseTabsHtml() {
    return `<div class="erp-tabs ops-region">${["全部", "WH852", "WH001", "WH049"].map((item) => `<button class="erp-tab ${warehouseTab === item ? "active" : ""}" type="button" data-wh-tab="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
  }
  function chipsHtml(list) {
    if (!list || !list.length) return "";
    return `<div class="erp-tabs ops-chips">${list.map((item) => `<button class="erp-tab ${chip === item ? "active" : ""}" type="button" data-chip="${esc(item)}">${esc(item)}</button>`).join("")}</div>`;
  }
  function field(id, label, placeholder, value, type) {
    return `<label>${esc(label)}<input id="${esc(id)}" type="${type || "text"}" placeholder="${esc(placeholder || "")}" value="${esc(value || "")}" /></label>`;
  }
  function selectField(id, label, options, value, placeholder) {
    return `<label>${esc(label)}<select id="${esc(id)}"><option value="">${esc(placeholder || "请选择")}</option>${options.map((opt) => `<option value="${esc(opt)}" ${value === opt ? "selected" : ""}>${esc(opt)}</option>`).join("")}</select></label>`;
  }
  function kv(pairs) {
    return `<div class="erp-kv">${pairs.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(dash(v))}</b></div>`).join("")}</div>`;
  }
  function table(cols, body, checkIds) {
    return `<div class="erp-table-wrap"><table class="erp-table">
      <thead><tr>${checkIds ? checkHead(checkIds) : ""}${cols.map((col) => `<th>${esc(col)}</th>`).join("")}</tr></thead>
      <tbody>${body || `<tr><td colspan="${cols.length + (checkIds ? 1 : 0)}">暂无数据</td></tr>`}</tbody>
    </table></div>`;
  }
  function modal(title, body, foot, wide) {
    return `<div class="erp-modal-mask" data-close-dialog>
      <div class="erp-modal ${wide ? "wide" : ""}" data-stop>
        <div class="erp-modal-hd"><b>${esc(title)}</b><button class="erp-link" type="button" data-close-dialog>✕</button></div>
        <div class="erp-modal-bd">${body}</div>
        <div class="erp-modal-ft">${foot}</div>
      </div>
    </div>`;
  }
  function confirmHtml() {
    if (!confirmBox) return "";
    return modal(confirmBox.title || "确认", `<p>${esc(confirmBox.text)}</p>`,
      `<button class="erp-btn" type="button" data-confirm-no>取消</button><button class="erp-btn primary" type="button" data-confirm-yes>确定</button>`);
  }
  function uniq(list, key) {
    return Array.from(new Set(list.map((row) => row[key]).filter(Boolean)));
  }
  function matchText(row, keys, q) {
    if (!q) return true;
    return keys.some((key) => String(row[key] || "").toLowerCase().indexOf(q.toLowerCase()) >= 0);
  }
  function inDate(value, start, end) {
    const day = String(value || "").slice(0, 10);
    if (start && day < start) return false;
    if (end && day > end) return false;
    return true;
  }
  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value : "";
  }

  function currentPage() { return parseHash(location.hash); }

  function titleOf(hash) {
    const { page, id } = parseHash(hash);
    const titles = {
      "#/b2b-processing": id ? "订单详情" : "订单处理",
      "#/b2b-processing-detail": "订单详情",
      "#/b2b-transfer": "调货列表",
      "#/b2b-transfer-add": "新增调货单",
      "#/b2b-transfer-detail": "调货单详情",
      "#/b2b-local-ship": id ? "订单详情" : "本地发货",
      "#/b2b-local-ship-detail": "订单详情",
      "#/b2b-forward-ship": id ? "发货详情" : "转发订单发货",
      "#/b2b-forward-ship-detail": "发货详情",
      "#/b2b-forward-list": id ? "转发清单详情" : "转发清单",
      "#/b2b-forward-list-detail": "转发清单详情",
      "#/b2d-orders": "B2D订单",
      "#/b2d-delivery": "发货订单管理",
      "#/b2d-fee": "追加费用",
      "#/b2d-cancel": "取消订单管理",
      "#/b2d-return": "退货退款管理",
      "#/b2d-return-add": "新增退货单",
      "#/b2d-return-detail": "退货单详情",
      "#/b2d-invoice": "发票列表",
      "#/express-company": "快递公司配置",
      "#/express-country": "快递可发国家配置",
      "#/zipcode": "邮编"
    };
    return titles[page] || "OPS";
  }

  function b2bListHtml() {
    const data = ensure();
    if (!tab) tab = "待处理";
    const q = filters.q || "";
    const rows = data.b2bOrders.filter((row) => {
      if (row.region !== region) return false;
      if (tab === "待处理" && row.tab !== "待处理") return false;
      if (tab === "已处理" && row.tab !== "已处理") return false;
      if (!matchText(row, ["id", "customer"], q)) return false;
      if (filters.customer && row.customer !== filters.customer) return false;
      if (filters.wh && row.packWh !== filters.wh && row.shipWh !== filters.wh) return false;
      if (filters.transfer === "是" && !(row.lines || []).some((line) => Number(line.shortage) > 0)) return false;
      if (filters.transfer === "否" && (row.lines || []).some((line) => Number(line.shortage) > 0)) return false;
      return inDate(row.submitTime, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td>
      <td>${esc(row.id)} ${iconBtn("copy", "复制", `data-copy="${esc(row.id)}"`)}</td>
      <td>${esc(row.customer)}</td>
      <td>${esc(row.qty)} / ${esc(row.shipped)}</td>
      <td>${esc(row.shippable)}</td>
      <td>${esc(row.status)}</td>
      <td>${esc(row.amount)}</td>
      <td>${esc(row.payFee)}</td>
      <td>${esc(row.packWh)}</td>
      <td>${esc(row.submitTime)}</td>
      <td>${esc(row.paid)}</td>
      <td class="erp-ops">${iconBtn("detail", "处理", `data-go="#/b2b-processing-detail/${encodeId(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}${tabsHtml(["待处理", "已处理"])}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        ${field("fQ", "单号", "请输入单号", filters.q)}
        ${selectField("fCustomer", "客户", uniq(data.b2bOrders, "customer"), filters.customer, "请选择客户")}
        ${selectField("fWh", "处理仓", ["WH852", "WH755", "WH001", "WH049"], filters.wh, "请选择处理仓")}
        ${selectField("fTransfer", "调货", ["全部", "是", "否"], filters.transfer === "全部" ? "" : filters.transfer, "全部")}
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${table(["序号", "销售单号", "客户", "数量/已发货", "可发数量", "处理状态", "总金额", "支付费用", "打包仓", "提交时间", "付款状态", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function b2bDetailHtml(id) {
    const row = ensure().b2bOrders.find((item) => item.id === id);
    if (!row) return `<div class="erp-detail"><h1>订单不存在</h1><button class="erp-btn" type="button" data-back="#/b2b-processing">返回</button></div>`;
    const tabs = ["产品明细", "包装发货说明", "收货地址", "备注"];
    let pane = "";
    if (detailTab === "产品明细") {
      const body = (row.lines || []).map((line, i) => `<tr>
        <td>${i + 1}</td><td>${esc(line.sku)}</td><td>${esc(dash(line.category))}</td><td>${esc(dash(line.customerSku))}</td>
        <td>${esc(dash(line.barcode))}</td><td>${esc(dash(line.customerNote))}</td><td>${esc(dash(line.loc))}</td>
        <td>${esc(dash(line.pack))}</td><td>${esc(dash(line.label))}</td><td>${esc(line.qty)}</td><td>${esc(line.stock)}</td>
        <td>${editingQty ? `<input class="ops-qty" data-qty="${i}" value="${esc(qtyDraft[i] ?? line.shippable)}" />` : esc(line.shippable)}</td>
        <td>${esc(line.shipped)}</td><td>${esc(line.shortage)}</td><td>${esc(line.unitWeight)}</td><td>${esc(line.totalWeight)}</td>
      </tr>`).join("");
      pane = table(["序号", "产品型号", "分类", "客户产品型号", "客户产品条码", "客户备注", "仓库位置", "包装", "标签", "总数量", "可用库存", "可发数量", "已发数量", "欠货数量", "单重(g)", "总重(kg)"], body);
    } else if (detailTab === "包装发货说明") pane = `<div class="ops-pane">${esc(row.packNote || "—")}</div>`;
    else if (detailTab === "收货地址") pane = `<div class="ops-pane">${esc(row.address || "—")}</div>`;
    else pane = `<div class="ops-pane">${esc(row.remark || "—")}</div>`;
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions"><button class="erp-btn" type="button" data-back="#/b2b-processing">返回</button></div>
      <h1>订单详情</h1>
      ${kv([
        ["订单编号", row.id], ["订单状态", row.status], ["账单号", row.billNo], ["客户编号", row.customer],
        ["客户类型", row.customerType], ["交易模式", row.tradeMode], ["业务员", row.salesman], ["国家", row.country],
        ["公司", row.company], ["客户单号", row.customerPo], ["发货仓库", row.shipWh], ["打包仓库", row.packWh],
        ["发货数量", row.shipped], ["支付方式", row.payMethod], ["运费支付", row.freightPay], ["运费", row.freight],
        ["物流公司", row.express], ["出货方式", row.shipMode], ["快递AC", row.expressAc], ["VAT", row.vat],
        ["结算总金额", row.settleAmount], ["支付费用", row.paymentFee], ["银行手续费", row.bankFee], ["附加费", row.extraFee],
        ["现金券", row.coupon], ["现金券编号", row.couponNo], ["折扣", row.discount], ["折扣编号", row.discountNo],
        ["退货凭证", row.returnVoucher], ["体积重", row.volumeWeight], ["毛重", row.grossWeight], ["总数量", row.qty],
        ["产品总价", row.productAmount], ["总金额", row.totalAmount]
      ])}
      ${detailTabsHtml(tabs)}
      <div class="erp-actions">
        ${editingQty
          ? `<button class="erp-btn primary" type="button" data-save-qty>保存</button><button class="erp-btn" type="button" data-cancel-qty>取消</button>`
          : `<button class="erp-btn" type="button" data-export-short>导出欠货</button>
             <button class="erp-btn" type="button" data-pack-e>包装单(E)</button>
             <button class="erp-btn primary" type="button" data-make-ship>生成待发货单</button>
             <button class="erp-btn" type="button" data-edit-qty>修改可发数量</button>
             <button class="erp-btn" type="button" data-all-short>整单欠货</button>`}
      </div>
      ${pane}
    </div>`;
  }

  function transferListHtml() {
    const data = ensure();
    const rows = data.transfers.filter((row) => {
      if (row.region !== region) return false;
      if (!matchText(row, ["id", "so"], filters.q || "")) return false;
      if (filters.wh && row.fromWh !== filters.wh) return false;
      if (filters.status && String(row.status).indexOf(filters.status) < 0) return false;
      return inDate(row.createdAt, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.id)}</td><td>${esc(row.so)}</td><td>${esc(row.kinds)}</td>
      <td>${esc(row.qty)}</td><td>${esc(dash(row.shipMode))}</td><td>${esc(row.creator)}</td><td>${esc(row.createdAt)}</td>
      <td>${esc(dash(row.remark))}</td><td>${esc(row.status)}</td><td>${esc(dash(row.inboundDate))}</td><td>(${esc(row.files)})</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-go="#/b2b-transfer-detail/${encodeId(row.id)}"`)}${iconBtn("del", "删除", `data-del-transfer="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        ${field("fQ", "单号", "请输入调货单号", filters.q)}
        ${selectField("fWh", "发货仓", ["WH852", "WH755", "WH001", "WH049"], filters.wh, "请选择发货仓")}
        ${selectField("fStatus", "订单状态", ["待财务确认", "待生产", "待签收", "待入库"], filters.status, "请选择订单状态")}
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
        <button class="erp-btn primary" type="button" data-go="#/b2b-transfer-add">新增调货单</button>
      </div>
      ${table(["序号", "调货单号", "销售单号", "产品种类", "调货数量", "出货方式", "创建人", "创建时间", "备注", "订单状态", "入库日期", "文件", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function transferAddHtml() {
    const lines = transferDraft.lines || [];
    const picked = transferDraft.picked || {};
    const ids = lines.map((_, i) => String(i));
    const body = lines.map((line, i) => `<tr>
      ${checkCell(String(i))}
      <td>${i + 1}</td><td>${esc(dash(line.so))}</td><td>${esc(line.sku)}</td><td>${esc(dash(line.category))}</td>
      <td>${esc(line.orderQty)}</td><td>${esc(line.shortage || 0)}</td><td>${esc(line.stock)}</td><td>${esc(line.maxSafe || 0)}</td>
      <td><input class="ops-qty" data-tr-qty="${i}" value="${esc(line.qty)}" /></td>
      <td><input data-tr-remark="${i}" value="${esc(line.remark || "")}" /></td>
      <td class="erp-ops">${iconBtn("del", "删除", `data-del-tr-line="${i}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions">
        <button class="erp-btn primary" type="button" data-save-transfer>确认</button>
        <button class="erp-btn" type="button" data-back="#/b2b-transfer">返回</button>
      </div>
      <h1>新增调货单</h1>
      <div class="ops-inline">调货人：梁文婷　数量${lines.reduce((n, line) => n + Number(line.qty || 0), 0)}</div>
      <label class="ops-block">调货理由<textarea id="trReason">${esc(transferDraft.reason || "")}</textarea></label>
      <div class="erp-actions">
        <button class="erp-btn" type="button" data-batch-del-tr>批量删除(${selectedIds().length})</button>
        <button class="erp-btn" type="button" data-batch-add-tr>批量添加</button>
        <button class="erp-btn" type="button" data-add-by-sku>按产品添加</button>
        <button class="erp-btn" type="button" data-add-by-so>按订单添加</button>
      </div>
      ${table(["序号", "销售单号", "产品型号", "分类", "订单数量", "欠货数量", "可用库存", "最大安全库存", "调货数量", "备注", "操作"], body || "", ids)}
    </div>`;
  }

  function transferDetailHtml(id) {
    const row = ensure().transfers.find((item) => item.id === id);
    if (!row) return `<div class="erp-detail"><h1>调货单不存在</h1></div>`;
    const body = (row.lines || []).map((line, i) => `<tr>
      <td>${i + 1}</td><td>${esc(dash(line.so))}</td><td>${esc(line.sku)}</td><td>${esc(dash(line.category))}</td>
      <td>${esc(line.orderQty)}</td><td>${esc(line.maxSafe || 0)}</td><td>${esc(line.stock)}</td><td>${esc(line.qty)}</td><td>${esc(dash(line.remark))}</td>
    </tr>`).join("");
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions"><button class="erp-btn" type="button" data-back="#/b2b-transfer">返回</button></div>
      <h1>调货单详情</h1>
      <div class="ops-inline">调货人：${esc(row.creator)}　数量：${esc(row.qty)}　调货时间：${esc(row.createdAt)}　出货方式：${esc(dash(row.shipMode))}　调货理由：${esc(dash(row.reason))}</div>
      ${table(["序号", "销售单号", "产品型号", "分类", "订单数量", "最大安全库存", "可用库存", "调货数量", "备注"], body)}
    </div>`;
  }

  function shipDetailHtml(row, back, extraBtns) {
    if (!row) return `<div class="erp-detail"><h1>发货单不存在</h1></div>`;
    const tabs = ["产品明细", "包装发货说明", "收货地址", "备注"];
    let pane = "";
    if (detailTab === "产品明细") {
      const body = (row.lines || []).map((line, i) => `<tr>
        <td>${i + 1}</td><td>${esc(line.sku)}</td><td>${esc(dash(line.customerSku))}</td><td>${esc(dash(line.barcode))}</td>
        <td>${esc(dash(line.customerNote))}</td><td>${esc(dash(line.loc))}</td><td>${esc(dash(line.pack))}</td><td>${esc(dash(line.label))}</td><td>${esc(line.qty)}</td>
      </tr>`).join("");
      pane = table(["序号", "产品型号", "客户产品型号", "客户产品条码", "客户备注", "仓库位置", "包装", "标签", "数量(Pcs)"], body);
    } else if (detailTab === "包装发货说明") pane = `<div class="ops-pane">${esc(row.packNote || "—")}</div>`;
    else if (detailTab === "收货地址") pane = `<div class="ops-pane">${esc(row.address || "—")}</div>`;
    else pane = `<div class="ops-pane">${esc(row.remark || "—")}</div>`;
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions">${extraBtns}<button class="erp-btn" type="button" data-back="${esc(back)}">返回</button></div>
      <h1>订单详情</h1>
      <div class="ops-inline">发货单号：${esc(row.id)}　销售单号：${esc(row.so)}　地址：${esc(row.address)}</div>
      ${kv([
        ["打包仓", row.packWh], ["运费支付方式", row.freightPay], ["司机信息", row.driver], ["公司名称", row.company],
        ["发货仓", row.fromWh], ["快递A/C", row.expressAc], ["车辆信息", row.vehicle], ["收件人", row.receiver],
        ["运输方式", row.shipMode], ["发货数量(Pcs)", row.qty], ["创建时间", row.createdAt], ["电话", row.phone],
        ["快递公司", row.express], ["物流单号", row.tracking], ["发货时间", row.shipTime], ["邮箱", row.email],
        ["发货总金额", row.shipAmount], ["产品总金额", row.productAmount], ["折扣单抵扣金额", row.discount], ["运费", row.freight],
        ["附加费", row.extra], ["产品数量", row.qty]
      ])}
      ${detailTabsHtml(tabs)}
      ${pane}
    </div>`;
  }

  function localShipHtml() {
    const data = ensure();
    if (!tab) tab = "待发货";
    const rows = data.localShips.filter((row) => {
      if (row.region !== region) return false;
      if (row.tab !== tab) return false;
      if (!matchText(row, ["id", "so", "customer"], filters.q || "")) return false;
      if (filters.customer && row.customer !== filters.customer) return false;
      if (filters.paid && row.paid !== filters.paid) return false;
      return inDate(row.createdAt, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.id)}</td><td>${esc(row.so)}</td><td>${esc(row.customer)}</td>
      <td>${esc(row.qty)}</td><td>${esc(row.fromWh)}</td><td>${esc(dash(row.freightPay))}</td><td>${esc(dash(row.shipMode))}</td>
      <td>${esc(dash(row.express))}</td><td>${esc(dash(row.tracking))}</td><td>${esc(row.confirmed)}</td><td>${esc(dash(row.shipTime))}</td>
      <td>${esc(row.paid)}</td><td>(${esc(row.photos)})</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-go="#/b2b-local-ship-detail/${encodeId(row.id)}"`)}${row.tab === "待发货" ? iconBtn("ship", "确认发货", `data-confirm-local="${esc(row.id)}"`) : ""}</td>
    </tr>`).join("");
    return `${flashHtml()}${tabsHtml(["待发货", "已发货"])}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        ${field("fQ", "单号", "请输入单号", filters.q)}
        ${selectField("fCustomer", "客户", uniq(data.localShips, "customer"), filters.customer, "请选择客户")}
        ${selectField("fPaid", "是否付款", ["是", "否"], filters.paid, "请选择是否付款")}
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${table(["序号", "发货单号", "销售单号", "客户", "发货数量", "发出仓", "运费支付方式", "运输方式", "快递公司", "物流单号", "确认发货", "发货时间", "是否付款", "发货照片", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function forwardShipHtml() {
    const data = ensure();
    const rows = data.forwardShips.filter((row) => {
      if (!matchText(row, ["id", "so", "tracking"], filters.q || "")) return false;
      if (filters.customer && row.customer !== filters.customer) return false;
      if (filters.status && row.status !== filters.status) return false;
      if (filters.wh && row.fromWh !== filters.wh) return false;
      if (filters.shipMode && row.shipMode !== filters.shipMode) return false;
      if (filters.express && row.express !== filters.express) return false;
      if (filters.paid && row.paid !== filters.paid) return false;
      return inDate(row.createdAt, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.id)}</td><td>${esc(row.customer)}</td><td>${esc(row.fromWh)}</td>
      <td>${esc(row.qty)}</td><td>${esc(row.shipMode)}</td><td>${esc(row.express)}</td><td>${esc(dash(row.tracking))}</td>
      <td>(${esc(row.photos)})</td><td>${esc(row.status)}</td><td>${esc(row.so)}</td><td>${esc(dash(row.shipTime))}</td>
      <td>${esc(row.freightPay)}</td><td>${esc(row.paid)}</td><td>${esc(row.confirmed)}</td><td>${esc(row.flow)}</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-go="#/b2b-forward-ship-detail/${encodeId(row.id)}"`)}${iconBtn("edit", "编辑", `data-edit-forward="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}
      <div class="erp-filters">
        ${field("fQ", "发货单号", "请输入发货/物流单号/装箱清单/销售单号", filters.q)}
        ${selectField("fCustomer", "客户", uniq(data.forwardShips, "customer"), filters.customer, "请选择客户")}
        ${selectField("fStatus", "订单状态", uniq(data.forwardShips, "status"), filters.status, "请选择订单状态")}
        ${selectField("fWh", "发货仓", ["WH852", "WH755", "WH001", "WH049"], filters.wh, "请选择发货仓")}
        ${selectField("fShipMode", "运输方式", ["Sea", "Air", "By Land"], filters.shipMode, "请选择运输方式")}
        ${selectField("fExpress", "物流公司", uniq(data.forwardShips, "express"), filters.express, "请选择物流公司")}
        ${selectField("fPaid", "是否付款", ["是", "否"], filters.paid, "请选择是否付款")}
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${table(["序号", "发货单号", "客户", "发出仓", "发货数量", "运输方式", "物流公司", "物流单号", "发货照片", "订单状态", "销售单号", "发货时间", "运费支付方式", "是否付款", "确认发货", "转发流程", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function forwardListHtml() {
    const data = ensure();
    const rows = data.forwardLists.filter((row) => {
      if (!matchText(row, ["id", "fromWh", "toWh"], filters.q || "") && !(row.dns || []).some((dn) => dn.indexOf(filters.q || "") >= 0) && filters.q) return false;
      return inDate(row.receiveDate, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.receiveDate)}</td><td>${esc(row.fromWh)}</td><td>${esc(row.toWh)}</td>
      <td>${esc(row.orderCount)}</td><td>${esc(row.cartonCount)}</td><td>${esc(row.weight)}</td><td>${esc(row.status)}</td>
      <td>${esc(row.shipped)}</td><td>${esc(row.pending)}</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-go="#/b2b-forward-list-detail/${encodeId(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}
      <div class="erp-filters">
        ${field("fQ", "单号", "请输入发货/物流单号/装箱清单/销售单号", filters.q)}
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${table(["序号", "接收日期", "发出仓", "接收仓", "订单数量", "外箱数量", "总重量", "订单状态", "已发数量", "待签收", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function forwardListDetailHtml(id) {
    const row = ensure().forwardLists.find((item) => item.id === id);
    if (!row) return `<div class="erp-detail"><h1>转发清单不存在</h1></div>`;
    if (!tab || (row.dns || []).indexOf(tab) < 0) tab = (row.dns || [])[0] || "";
    const carton = (row.cartons || [])[0] || { lines: [] };
    const body = (carton.lines || []).map((line, i) => `<tr>
      <td>${i + 1}</td><td>${esc(line.sku)}</td><td>${esc(dash(line.customerSku))}</td><td>${esc(dash(line.barcode))}</td>
      <td>${esc(dash(line.customerNote))}</td><td>${esc(dash(line.loc))}</td><td>${esc(dash(line.pack))}</td><td>${esc(dash(line.label))}</td><td>${esc(line.qty)}</td>
    </tr>`).join("");
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions"><button class="erp-btn" type="button" data-back="#/b2b-forward-list">返回</button></div>
      <h1>转发清单详情</h1>
      <div class="ops-inline">${esc(row.receiveDate)}</div>
      ${kv([["发出仓", row.fromWh], ["装箱清单(张)", row.packingCount], ["总重量(KG)", row.weight], ["接收日期", row.receiveAt || row.receiveDate], ["接收仓", row.toWh], ["外箱数量(箱)", row.cartonCount], ["接收人", row.receiver]])}
      ${tabsHtml(row.dns || [])}
      <div class="ops-inline">装箱明细　箱号：${esc(carton.no || "—")}　产品数量(Pcs)：${esc(carton.qty || "—")}　箱尺寸：${esc(carton.size || "—")}　重量(kg)：${esc(carton.weight || "—")}</div>
      ${table(["序号", "产品型号", "客户产品型号", "客户产品条码", "客户备注", "仓库位置", "包装", "标签", "数量(Pcs)"], body)}
    </div>`;
  }

  function b2dListHtml() {
    const data = ensure();
    if (!chip) chip = "全部";
    const rows = data.b2dOrders.filter((row) => {
      if (row.region !== region) return false;
      if (chip !== "全部" && row.chip !== chip) return false;
      if (filters.fromNo && row.id < filters.fromNo) return false;
      if (filters.toNo && row.id > filters.toNo) return false;
      if (filters.customer && row.customer !== filters.customer) return false;
      if (filters.tracking && String(row.tracking).indexOf(filters.tracking) < 0) return false;
      if (filters.customerPo && String(row.customerPo).indexOf(filters.customerPo) < 0) return false;
      if (filters.express && row.express !== filters.express) return false;
      if (filters.myib && row.myib !== filters.myib) return false;
      if (filters.insurance && row.insurance !== filters.insurance) return false;
      return inDate(row.orderDate, filters.start, filters.end);
    });
    const view = paged(rows);
    const ids = view.rows.map((row) => row.id);
    const newCount = Object.values(data.pendingNew || {}).reduce((n, v) => n + Number(v || 0), 0);
    const body = view.rows.map((row, i) => `<tr>
      ${checkCell(row.id)}
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td>
      <td>${esc(row.id)} ${iconBtn("copy", "复制", `data-copy="${esc(row.id)}"`)}${row.isNew ? ' <span class="erp-status-tag wait">新</span>' : ""}</td>
      <td>${esc(row.customer)}</td><td>${esc(row.products)}</td><td>${esc(row.receiver)}</td><td>${esc(row.express)}</td>
      <td>${esc(dash(row.tracking))}</td><td>${esc(dash(row.customerPo))}</td><td>${esc(dash(row.invoiceNo))}</td>
      <td>${esc(row.status)}</td><td>${esc(row.insurance)}</td><td>${esc(row.myib)}</td><td>${esc(row.orderDate)}</td><td>${esc(row.processDate)}</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-b2d-detail="${esc(row.id)}"`)}${iconBtn("edit", "编辑", `data-b2d-edit="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        <label>订单编号<input id="fFromNo" placeholder="起始订单编号" value="${esc(filters.fromNo || "")}" /><span>至</span><input id="fToNo" placeholder="终止订单编号" value="${esc(filters.toNo || "")}" /></label>
        <label>订单日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        ${selectField("fCustomer", "客户", uniq(data.b2dOrders, "customer"), filters.customer, "请选择")}
        ${field("fTracking", "物流单号", "请输入", filters.tracking)}
        ${field("fCustomerPo", "客户单号", "请输入", filters.customerPo)}
        ${selectField("fExpress", "物流公司", uniq(data.b2dOrders, "express"), filters.express, "请选择")}
        ${selectField("fMyib", "MyIB/Contin 状态", ["Already Uploaded", "Not Uploaded"], filters.myib, "请选择")}
        ${selectField("fInsurance", "是否有保险", ["Yes", "No"], filters.insurance, "请选择")}
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
        <button class="erp-btn" type="button" data-batch-query>批量查询</button>
      </div>
      ${chipsHtml(["立即处理订单", "生产中", "欠货", "全部"])}
      <div class="erp-actions">
        <button class="erp-btn primary" type="button" data-new-orders>新订单(${newCount})</button>
        <button class="erp-btn" type="button" data-export>导出列表</button>
        <button class="erp-btn" type="button" data-need-select="欠货转生产">欠货转生产</button>
        <button class="erp-btn" type="button" data-need-select="打印出仓单">打印出仓单</button>
        <button class="erp-btn" type="button" data-need-select="生成贴纸">生成贴纸</button>
        <button class="erp-btn" type="button" data-export>导出</button>
        <button class="erp-btn" type="button" data-need-select="打印物流面单">打印物流面单</button>
        <button class="erp-btn" type="button" data-need-select="批量取消订单">批量取消订单</button>
        <button class="erp-btn" type="button" data-need-select="预发货">预发货</button>
        <button class="erp-btn" type="button" data-export>导出物流单号</button>
      </div>
      ${table(["序号", "订单编号", "客户", "产品", "收件人", "物流", "物流单号", "客户单号", "发票号", "订单状态", "Insurance", "MyIB/Contin 状态", "下单日期", "处理日期", "操作"], body, ids)}
      ${pagerHtml(view)}`;
  }

  function deliveryHtml() {
    const data = ensure();
    if (!tab) tab = "待发货";
    const rows = data.deliveryOrders.filter((row) => {
      if (row.region !== region) return false;
      if (row.tab !== tab) return false;
      if (filters.express && row.express !== filters.express) return false;
      if (filters.tracking && String(row.tracking).indexOf(filters.tracking) < 0) return false;
      return inDate(row.orderDate, filters.start, filters.end);
    });
    const view = paged(rows);
    const ids = view.rows.map((row) => row.id);
    const body = view.rows.map((row, i) => `<tr>
      ${checkCell(row.id)}
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.id)} ${iconBtn("copy", "复制", `data-copy="${esc(row.id)}"`)}</td>
      <td>${esc(row.customer)}</td><td>${esc(dash(row.tracking))}</td><td>${esc(row.express)}</td><td>${esc(dash(row.products))}</td>
      <td>${esc(row.country)}</td><td>${esc(row.orderDate)}</td><td>${esc(dash(row.shipDate))}</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-delivery-detail="${esc(row.id)}"`)}${iconBtn("edit", "编辑", `data-delivery-edit="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        ${selectField("fExpress", "物流公司", uniq(data.deliveryOrders, "express"), filters.express, "请选择物流公司")}
        ${field("fTracking", "物流单号", "请输入", filters.tracking)}
        <label>从<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
        <button class="erp-btn" type="button" data-batch-query>批量查询</button>
      </div>
      ${tabsHtml(["待发货", "已发货", "异常订单"])}
      <div class="erp-actions">
        ${tab === "待发货" ? `<button class="erp-btn" type="button" data-need-select="标识异常订单">标识异常订单</button>` : ""}
        ${tab === "异常订单" ? `<button class="erp-btn" type="button" data-need-select="处理异常订单">处理异常订单</button>` : ""}
        <button class="erp-btn" type="button" data-batch-tracking>批量修改物流单号</button>
        <button class="erp-btn primary" type="button" data-one-ship>一键发货</button>
        <button class="erp-btn" type="button" data-scan-ship>扫码/手动批量待发货</button>
      </div>
      ${table(["序号", "订单编号", "客户", "物流单号", "物流", "产品", "国家", "下单日期", "出货日期", "操作"], body, ids)}
      ${pagerHtml(view)}`;
  }

  function feeHtml() {
    const data = ensure();
    const rows = data.fees.filter((row) => {
      if (row.region !== region) return false;
      if (filters.q && String(row.orderNo).indexOf(filters.q) < 0 && String(row.feeOrder).indexOf(filters.q) < 0) return false;
      if (filters.type && row.type !== filters.type) return false;
      return inDate(row.date, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.orderNo)}</td><td>${esc(row.customer)}</td><td>${esc(row.type)}</td>
      <td>${esc(row.amount)}</td><td>${esc(row.remark)}</td><td>${esc(row.feeOrder)}</td><td>${esc(row.date)}</td>
      <td class="erp-ops">${iconBtn("del", "删除", `data-del-fee="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        ${field("fQ", "订单编号", "请输入订单编号", filters.q)}
        ${selectField("fType", "费用类型", ["Reshipment Fee", "Return Fee"], filters.type, "请选择费用类型")}
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
        <button class="erp-btn" type="button" data-batch-query>批量查询</button>
        <button class="erp-btn primary" type="button" data-add-fee>新增费用</button>
      </div>
      ${table(["序号", "原订单编号", "客户", "费用类型", "金额", "备注", "追加费用订单号", "处理日期", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function cancelHtml() {
    const data = ensure();
    const rows = data.cancels.filter((row) => {
      if (row.region !== region) return false;
      if (filters.reason && row.reason !== filters.reason) return false;
      if (filters.status && row.status !== filters.status) return false;
      if (filters.express && row.express !== filters.express) return false;
      return inDate(row.date, filters.start, filters.end);
    });
    const view = paged(rows);
    const ids = view.rows.map((row) => row.id);
    const body = view.rows.map((row, i) => `<tr>
      ${checkCell(row.id)}
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.id)}</td><td>${esc(row.customer)}</td><td>${esc(row.products)}</td>
      <td>${esc(row.express)}</td><td>${esc(row.receiver)}</td><td>${esc(dash(row.reason))}</td><td>${esc(row.status)}</td><td>${esc(row.date)}</td>
      <td class="erp-ops">${row.status === "Pending" ? `<button class="erp-link" type="button" data-cancel-ok="${esc(row.id)}">确认</button> <button class="erp-link bad" type="button" data-cancel-no="${esc(row.id)}">拒绝</button>` : "—"}</td>
    </tr>`).join("");
    return `${flashHtml()}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        <label>从<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        ${selectField("fReason", "理由", ["客户取消", "缺货", "地址错误"], filters.reason, "请选择")}
        ${selectField("fStatus", "状态", ["Pending", "Confirm", "Reject"], filters.status, "请选择")}
        ${selectField("fExpress", "物流公司", uniq(data.cancels, "express"), filters.express, "请选择物流公司")}
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      <div class="erp-actions">
        <button class="erp-btn primary" type="button" data-input-cancel>输入取消订单</button>
        <button class="erp-btn" type="button" data-batch-cancel-ok>批量确认</button>
        <button class="erp-btn" type="button" data-batch-cancel-no>批量拒绝</button>
        <button class="erp-btn" type="button" data-export>导出Excel</button>
      </div>
      ${table(["序号", "订单编号", "客户", "产品", "物流", "收件人", "原因", "状态", "取消日期", "操作"], body, ids)}
      ${pagerHtml(view)}`;
  }

  function returnHtml() {
    const data = ensure();
    const rows = data.returns.filter((row) => {
      if (filters.sales && row.customer !== filters.sales) return false;
      if (filters.type && row.type !== filters.type) return false;
      if (filters.wh && row.warehouse !== filters.wh) return false;
      if (filters.q && String(row.orderNo).indexOf(filters.q) < 0 && String(row.customer).indexOf(filters.q) < 0 && String(row.id).indexOf(filters.q) < 0) return false;
      return inDate(row.orderTime, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.pi)} ${iconBtn("copy", "复制", `data-copy="${esc(row.pi)}"`)}</td>
      <td>${esc(row.type)}</td><td>${esc(row.qty)}</td><td>${esc(row.amount)}</td><td>${esc(row.orderTime)}</td>
      <td>${esc(row.orderNo)}</td><td>${esc(row.source)}</td><td>${esc(row.warehouse)}</td><td>(${esc(row.files)})</td><td>${esc(row.flow)}</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-go="#/b2d-return-detail/${encodeId(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}
      <div class="erp-filters">
        <label>日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        ${selectField("fSales", "业务员", uniq(data.returns, "customer"), filters.sales, "请选择业务员")}
        ${selectField("fType", "退款类型", ["Return&Refund", "Refund"], filters.type, "请选择退款类型")}
        ${selectField("fWh", "退回仓", ["WH852", "WH049", "WH001"], filters.wh, "请选择退回仓")}
        ${field("fQ", "", "搜索订单编号/客户编号", filters.q)}
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
        <button class="erp-btn primary" type="button" data-go="#/b2d-return-add">新增订单</button>
      </div>
      ${table(["序号", "PI编号", "退款类型", "数量", "总金额", "下单时间", "订单编号", "来源", "退回仓", "文件", "流程状态", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function returnAddHtml() {
    if (!returnDraft) {
      returnDraft = { orderNo: "", warehouse: "", type: "", customer: "", backWh: "", amount: "", freight: "", extra: "", qty: 0, refund: "0.00", remark: "", lines: [] };
    }
    const body = (returnDraft.lines || []).map((line, i) => `<tr>
      <td>${i + 1}</td><td>${esc(line.sku)}</td><td>${esc(line.qty)}</td><td>${esc(line.price)}</td>
      <td><input class="ops-qty" data-ret-qty="${i}" value="${esc(line.returnQty || 0)}" /></td>
      <td class="erp-ops">${iconBtn("del", "删除", `data-del-ret-line="${i}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions">
        <button class="erp-btn" type="button" data-back="#/b2d-return">返回</button>
        <button class="erp-btn primary" type="button" data-save-return>确定</button>
      </div>
      <h1>新增退货单</h1>
      <div class="ops-form-grid">
        <label>订单编号：*<input id="retOrder" value="${esc(returnDraft.orderNo)}" /></label>
        <label>发货仓：<input id="retWh" value="${esc(returnDraft.warehouse)}" /></label>
        <label>退款类型：*<select id="retType"><option value="">请选择</option>${["Return&Refund", "Refund"].map((item) => `<option ${returnDraft.type === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
        <label>客户编号：<input id="retCustomer" value="${esc(returnDraft.customer)}" /></label>
        <label>退回仓：*<select id="retBackWh"><option value="">请选择</option>${["WH852", "WH049", "WH001"].map((item) => `<option ${returnDraft.backWh === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
        <label>总金额：<input id="retAmount" value="${esc(returnDraft.amount)}" /></label>
        <label>运费：<input id="retFreight" value="${esc(returnDraft.freight)}" /></label>
        <label>其他费用：<input id="retExtra" value="${esc(returnDraft.extra)}" /></label>
        <label>退货数量：<b>${esc(returnDraft.qty)}</b></label>
        <label>退货总金额：<b>${esc(returnDraft.refund)}</b></label>
        <label class="ops-span">备注：<textarea id="retRemark">${esc(returnDraft.remark)}</textarea></label>
      </div>
      <div class="erp-actions"><button class="erp-btn" type="button" data-add-ret-product>添加产品</button></div>
      ${table(["序号", "产品型号", "数量", "单价", "退货数量", "操作"], body)}
      <div class="ops-upload">文件上传（可复制粘贴）<div class="ops-drop">将文件拖到此处或 点击上传<br/>格式为 pdf/jpg/png/doc/docx/xls/xlsx/txt 的文件,大小不超过 10MB</div></div>
    </div>`;
  }

  function returnDetailHtml(id) {
    const row = ensure().returns.find((item) => item.id === id);
    if (!row) return `<div class="erp-detail"><h1>退货单不存在</h1></div>`;
    const body = (row.lines || []).map((line, i) => `<tr><td>${i + 1}</td><td>${esc(line.sku)}</td><td>${esc(line.price)}</td><td>${esc(line.qty)}</td></tr>`).join("");
    return `${flashHtml()}<div class="erp-detail">
      <div class="erp-actions">
        <button class="erp-btn" type="button" data-credit-note>CreditNote(PDF)</button>
        <button class="erp-btn" type="button" data-back="#/b2d-return">返回</button>
      </div>
      <h1>退货详情</h1>
      ${kv([["订单编号", row.id], ["退款类型", row.type], ["客户编号", row.customer], ["退回仓", row.warehouse], ["退货数量", row.qty], ["退货总金额", row.amount], ["备注", row.remark]])}
      ${table(["序号", "产品型号", "单价", "退货数量"], body)}
    </div>`;
  }

  function invoiceHtml() {
    const data = ensure();
    const rows = data.invoices.filter((row) => {
      if (row.region !== region) return false;
      if (filters.sales && row.customer !== filters.sales) return false;
      return inDate(row.date, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td>
      <td>${esc(row.id)} ${iconBtn("copy", "复制", `data-copy="${esc(row.id)}"`)}</td>
      <td>${esc(row.customer)}</td><td>${esc(row.orders)}</td><td>${esc(row.qty)}</td><td>${esc(row.freight)}</td>
      <td>${esc(row.amount)}</td><td>${esc(row.weight)}</td><td>${esc(row.date)}</td>
      <td class="erp-ops">${iconBtn("detail", "详情", `data-invoice-detail="${esc(row.id)}"`)}${iconBtn("edit", "下载", `data-invoice-pdf="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}${regionHtml(["HK", "US", "DE"])}
      <div class="erp-filters">
        ${selectField("fSales", "业务员", uniq(data.invoices, "customer"), filters.sales, "请选择业务员")}
        <label>从<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
        <button class="erp-btn" type="button" data-export>导出Excel</button>
        <button class="erp-btn" type="button" data-export>批量下载发票(PDF)</button>
      </div>
      ${table(["序号", "发票编号", "客户", "订单编号", "数量", "运费", "总金额", "总重", "发票日期", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function expressHtml() {
    const data = ensure();
    const rows = data.expressCompanies.filter((row) => {
      if (warehouseTab !== "全部" && row.warehouse !== warehouseTab) return false;
      if (filters.q && String(row.name).toLowerCase().indexOf(filters.q.toLowerCase()) < 0) return false;
      if (filters.status && row.paused !== filters.status) return false;
      return true;
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.name)}</td><td>${esc(row.warehouse)}</td><td>${esc(row.paused)}</td>
      <td>${esc(dash(row.pauseReason))}</td><td>${esc(dash(row.remark))}</td><td>${esc(row.operator)}</td><td>${esc(row.createdAt)}</td>
      <td class="erp-ops">${iconBtn("edit", "编辑", `data-edit-express="${esc(row.id)}"`)}${iconBtn("del", "删除", `data-del-express="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}
      <div class="erp-filters">
        ${field("fQ", "快递公司名称", "请输入快递公司名称", filters.q)}
        ${selectField("fStatus", "状态", ["Yes", "No"], filters.status, "请选择状态")}
        ${selectField("fCountry", "派送国家", uniq(data.expressCountries, "country"), filters.country, "请选择派送国家")}
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${warehouseTabsHtml()}
      <div class="erp-actions"><button class="erp-btn primary" type="button" data-add-express>新增快递公司</button></div>
      ${table(["序号", "快递公司名称", "发货仓", "是否暂停", "暂停原因", "备注", "操作人", "创建时间", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function countryHtml() {
    const data = ensure();
    const rows = data.expressCountries.filter((row) => {
      if (warehouseTab !== "全部" && row.warehouse !== warehouseTab) return false;
      if (filters.express && row.name !== filters.express) return false;
      if (filters.country && row.country !== filters.country) return false;
      return inDate(row.createdAt, filters.start, filters.end);
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.name)}</td><td>${esc(row.warehouse)}</td><td>${esc(row.country)}</td>
      <td>${esc(row.battery)}</td><td>${esc(dash(row.remark))}</td><td>${esc(row.operator)}</td><td>${esc(row.createdAt)}</td>
      <td class="erp-ops">${iconBtn("edit", "编辑", `data-edit-country="${esc(row.id)}"`)}${iconBtn("del", "删除", `data-del-country="${esc(row.id)}"`)}</td>
    </tr>`).join("");
    return `${flashHtml()}
      <div class="erp-filters">
        ${selectField("fExpress", "快递", uniq(data.expressCountries, "name"), filters.express, "请选择快递")}
        ${selectField("fCountry", "国家", uniq(data.expressCountries, "country"), filters.country, "请选择国家")}
        <label>创建日期<input id="fStart" type="date" value="${esc(filters.start || "")}" /><span>至</span><input id="fEnd" type="date" value="${esc(filters.end || "")}" /></label>
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${warehouseTabsHtml()}
      <div class="erp-actions">
        <button class="erp-btn primary" type="button" data-add-country>新增</button>
        <button class="erp-btn" type="button" data-export>导出Excel</button>
      </div>
      ${table(["序号", "快递公司名称", "发货仓", "可到达国家", "是否支持电池运输", "备注", "操作人", "创建时间", "操作"], body)}
      ${pagerHtml(view)}`;
  }

  function zipHtml() {
    const data = ensure();
    const rows = data.zipcodes.filter((row) => {
      if (filters.q && String(row.prefix).indexOf(filters.q) < 0) return false;
      if (filters.express && row.express !== filters.express) return false;
      if (filters.country && row.country !== filters.country) return false;
      if (filters.area && row.area !== filters.area) return false;
      return true;
    });
    const view = paged(rows);
    const body = view.rows.map((row, i) => `<tr>
      <td>${(page - 1) * PAGE_SIZE + i + 1}</td><td>${esc(row.prefix)}</td><td>${esc(row.area)}</td><td>${esc(row.country)}</td><td>${esc(row.express)}</td>
    </tr>`).join("");
    return `${flashHtml()}
      <div class="erp-filters">
        ${field("fQ", "邮编", "请输入邮编", filters.q)}
        ${selectField("fExpress", "快递", uniq(data.zipcodes, "express"), filters.express, "请选择")}
        ${selectField("fCountry", "国家", uniq(data.zipcodes, "country"), filters.country, "请选择")}
        ${selectField("fArea", "区域", uniq(data.zipcodes, "area"), filters.area, "请选择")}
        <button class="erp-btn primary" type="button" data-search>查询</button>
        <button class="erp-btn" type="button" data-reset>重置</button>
      </div>
      ${table(["序号", "邮编前三位", "对应区域", "收货国家", "快递名称"], body)}
      ${pagerHtml(view)}`;
  }

  function dialogHtml() {
    if (!dialog) return "";
    if (dialog.kind === "b2d") {
      const row = dialog.row;
      const lines = (row.lines || []).map((line) => `<tr><td>${esc(line.sku)}</td><td>${esc(line.qty)}</td><td>${esc(dash(line.pid))}</td></tr>`).join("");
      return modal("详情", `
        <h3>订单明细</h3>
        ${kv([["订单编号", row.id], ["客户编号", row.customer], ["下单时间", row.orderDate], ["物流费用", row.freight], ["客户名称", row.customerName], ["订单金额", row.amount], ["增值税", row.vat], ["订单关税", row.duty], ["客户单号", row.customerPo], ["描述", row.desc], ["备注", row.remark], ["产品", row.products]])}
        <h3>收货信息</h3>
        ${kv([["收件人", row.receiver], ["公司名称", row.company], ["国家", row.country], ["Email", row.email], ["联系电话", row.phone], ["省/州", row.state], ["城市", row.city], ["收货邮编", row.zip], ["地址", row.address], ["地址2", row.address2]])}
        <h3>发货信息</h3>
        ${kv([["发货仓库", row.shipWh], ["物流公司", row.express], ["处理状态", row.status], ["物流单号", row.tracking], ["处理时间", row.processDate]])}
        <h3>产品信息</h3>
        ${table(["产品", "数量", "PID"], lines)}
      `, `<button class="erp-btn" type="button" data-close-dialog>关闭</button>`, true);
    }
    if (dialog.kind === "delivery") {
      const row = dialog.row;
      return modal("详情", `
        <h3>订单明细</h3>
        ${kv([["订单编号", row.id], ["下单时间", row.orderDate], ["客户编号", row.customer], ["快递费用", row.freight], ["商品数量", row.qty], ["订单总价", row.amount], ["增值税", row.vat], ["订单关税", row.duty], ["客户单号", row.customerPo], ["描述", row.desc], ["备注", row.remark]])}
        <h3>收货信息</h3>
        ${kv([["收件人", row.receiver], ["公司名称", row.company], ["国家", row.country], ["Email", row.email], ["联系电话", row.phone], ["省/州", row.state], ["城市", row.city], ["收货邮编", row.zip], ["地址", row.address]])}
        <h3>发货信息</h3>
        ${kv([["发货仓库", row.shipWh], ["快递", row.express], ["处理状态", row.status], ["物流单号", row.tracking], ["货物信息", row.products], ["处理时间", row.processDate], ["是否含有工具", row.hasTool]])}
        <h3>发票信息</h3>
        ${kv([["发票编号", row.invoiceNo], ["公司名称", row.company], ["国家", row.country], ["客户编号", row.customer], ["查询号", row.queryNo]])}
      `, `<button class="erp-btn" type="button" data-close-dialog>关闭</button>`, true);
    }
    if (dialog.kind === "invoice") {
      const row = dialog.row;
      const lines = (row.lines || []).map((line, i) => `<tr><td>${i + 1}</td><td>${esc(line.orderNo)}</td><td>${esc(line.sku)}</td><td>${esc(line.qty)}</td><td>${esc(dash(line.pid))}</td><td>${esc(line.price)}</td><td>${esc(line.freight)}</td><td>${esc(line.amount)}</td><td>${esc(line.weight)}</td><td>${esc(dash(line.queryNo))}</td></tr>`).join("");
      return modal("发票详情", `
        <h3>发票信息</h3>
        ${kv([["发票编号", row.id], ["物流运费", row.freight], ["客户编号", row.customer], ["总重", row.weight], ["国家", row.country], ["总数量", row.qty], ["公司名称", row.company], ["产品总价", row.productAmount], ["发票日期", row.date], ["总金额", row.amount + "USD"]])}
        <h3>产品信息</h3>
        ${table(["序号", "订单编号", "产品", "数量", "PID", "价格", "运费", "总金额", "总重", "查询号"], lines)}
      `, `<button class="erp-btn" type="button" data-export>导出发票</button><button class="erp-btn" type="button" data-close-dialog>关闭</button>`, true);
    }
    if (dialog.kind === "new-orders") {
      const pending = ensure().pendingNew || {};
      return modal("新订单", `<p>您确定要从网上下载新的未处理处理订单?</p>
        <p>立即处理订单：${pending["立即处理订单"] || 0}条</p>
        <p>生产中：${pending["生产中"] || 0}条</p>
        <p>欠货：${pending["欠货"] || 0}条</p>`,
        `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-download-orders>确定</button>`);
    }
    if (dialog.kind === "fee") {
      return modal("新增费用", `
        <h3>客户信息</h3>
        <div class="ops-form-grid">
          <label>客户编号<select id="feeCustomer"><option value="">请选择</option>${uniq(ensure().b2dOrders.concat(ensure().fees), "customer").map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
          <label>客户名称<input id="feeCustomerName" /></label>
        </div>
        <h3>订单信息</h3>
        <div class="ops-form-grid">
          <label>订单编号<select id="feeOrder"><option value="">请选择</option>${ensure().b2dOrders.map((row) => `<option value="${esc(row.id)}">${esc(row.id)}</option>`).join("")}</select></label>
          <label>下单时间<input id="feeOrderDate" /></label>
          <label>出货日期<input id="feeShipDate" /></label>
        </div>
        <h3>费用信息</h3>
        <div class="ops-form-grid">
          <label>费用类型<select id="feeType"><option value="">请选择</option><option>Reshipment Fee</option><option>Return Fee</option></select></label>
          <label>费用金额<input id="feeAmount" /> USD</label>
          <label class="ops-span">备注：<textarea id="feeRemark"></textarea></label>
        </div>
      `, `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-save-fee>确定</button>`);
    }
    if (dialog.kind === "cancel-input") {
      const rows = dialog.rows || [];
      const body = rows.map((row, i) => `<tr><td>${i + 1}</td><td>${esc(row.id)}</td><td>${esc(row.products)}</td><td>${esc(row.customer)}</td><td>${esc(row.receiver)}</td><td>${esc(row.amount)}</td><td>${esc(row.freight)}</td><td>${esc(row.currency)}</td></tr>`).join("");
      return modal("输入取消订单", `
        <div class="ops-form-grid">
          <label>货物接收仓<select id="cancelWh"><option value="">请选择</option><option>WH852</option><option>WH049</option><option>WH001</option></select></label>
          <label>订单编号*<input id="cancelNo" value="${esc(dialog.orderNo || "")}" /></label>
          <label class="ops-span">备注<textarea id="cancelRemark">${esc(dialog.remark || "")}</textarea></label>
        </div>
        <div class="erp-actions"><button class="erp-btn" type="button" data-lookup-cancel>查询</button></div>
        ${table(["序号", "订单编号", "产品", "客户", "收件人", "总金额", "运费", "货币"], body)}
      `, `<button class="erp-btn" type="button" data-close-dialog>关闭</button><button class="erp-btn" type="button" data-clear-cancel>清空</button><button class="erp-btn primary" type="button" data-cancel-full>取消订单(退全款)</button><button class="erp-btn" type="button" data-cancel-goods>取消订单(退货款)</button>`, true);
    }
    if (dialog.kind === "express") {
      const row = dialog.row || { warehouse: "WH852", name: "", paused: "No", remark: "" };
      return modal(dialog.row ? "编辑" : "新增", `
        <div class="ops-form-grid">
          <label>发货仓<select id="exWh">${["WH852", "WH001", "WH049"].map((item) => `<option ${row.warehouse === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
          <label>快递公司名称<input id="exName" value="${esc(row.name)}" /></label>
          <label>是否暂停：<select id="exPaused"><option ${row.paused === "Yes" ? "selected" : ""}>Yes</option><option ${row.paused === "No" ? "selected" : ""}>No</option></select></label>
          <label class="ops-span">备注<textarea id="exRemark">${esc(row.remark || "")}</textarea></label>
        </div>
      `, `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-save-express>确定</button>`);
    }
    if (dialog.kind === "country") {
      const row = dialog.row || { warehouse: "WH852", name: "", country: "", battery: "Yes", remark: "" };
      const rates = dialog.rates || [{ weight: "", a1: "", a2: "", a3: "", a4: "", a5: "", a6: "", a7: "", a8: "", a9: "" }];
      const body = rates.map((line, i) => `<tr>
        <td>${i + 1}</td>
        ${["weight", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9"].map((key) => `<td><input class="ops-qty" data-rate="${i}" data-key="${key}" value="${esc(line[key] || "")}" /></td>`).join("")}
        <td class="erp-ops">${iconBtn("del", "删除", `data-del-rate="${i}"`)}</td>
      </tr>`).join("");
      return modal(dialog.row ? "编辑" : "新增", `
        <div class="ops-form-grid">
          <label>发货仓：<select id="ctWh">${["WH852", "WH001", "WH049"].map((item) => `<option ${row.warehouse === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
          <label>快递公司名称<input id="ctName" value="${esc(row.name)}" /></label>
          <label>国家<select id="ctCountry"><option value="">请选择</option>${["Japan", "USA", "Russia", "Kazakhstan", "Germany", "Canada"].map((item) => `<option ${row.country === item ? "selected" : ""}>${item}</option>`).join("")}</select></label>
          <label>是否支持电池运输：<select id="ctBattery"><option ${row.battery === "Yes" ? "selected" : ""}>Yes</option><option ${row.battery === "No" ? "selected" : ""}>No</option></select></label>
          <label class="ops-span">备注<textarea id="ctRemark">${esc(row.remark || "")}</textarea></label>
        </div>
        <div class="erp-actions">
          <button class="erp-btn" type="button" data-export>上传国家模板</button>
          <button class="erp-btn" type="button" data-export>下载国家模板</button>
          <button class="erp-btn" type="button" data-export>上传重量&运费模板</button>
          <button class="erp-btn" type="button" data-add-rate="1">新增1行</button>
          <button class="erp-btn" type="button" data-add-rate="5">新增5行</button>
        </div>
        ${table(["序号", "重量g", "区域一", "区域二", "区域三", "区域四", "区域五", "区域六", "区域七", "区域八", "区域九", "操作"], body)}
      `, `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-save-country>确定</button>`, true);
    }
    if (dialog.kind === "batch-query") {
      return modal("批量查询", `<label class="ops-block">订单编号<textarea id="batchNos" placeholder="每行一个订单编号">${esc(dialog.text || "")}</textarea></label>`,
        `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-apply-batch>确定</button>`);
    }
    if (dialog.kind === "tracking") {
      return modal("批量修改物流单号", `<label class="ops-block">物流单号<input id="batchTracking" /></label>`,
        `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-save-tracking>确定</button>`);
    }
    if (dialog.kind === "add-sku") {
      return modal(dialog.mode === "so" ? "按订单添加" : "按产品添加", `
        <div class="ops-form-grid">
          ${dialog.mode === "so" ? `<label>销售单号<input id="addSo" placeholder="CS0988/2001/0431" /></label>` : `<label>产品型号<input id="addSku" placeholder="CS-NK5CHL" /></label>`}
          <label>调货数量<input id="addQty" value="1" /></label>
        </div>
      `, `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-apply-add-line>确定</button>`);
    }
    if (dialog.kind === "add-ret-product") {
      return modal("添加产品", `<div class="ops-form-grid"><label>产品型号<input id="retSku" /></label><label>数量<input id="retQty" value="1" /></label><label>单价<input id="retPrice" value="0.00" /></label></div>`,
        `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-apply-ret-product>确定</button>`);
    }
    if (dialog.kind === "forward-edit") {
      const row = dialog.row;
      return modal("编辑发货", `<div class="ops-form-grid"><label>物流单号<input id="fwTracking" value="${esc(row.tracking || "")}" /></label><label>物流公司<input id="fwExpress" value="${esc(row.express || "")}" /></label></div>`,
        `<button class="erp-btn" type="button" data-close-dialog>取消</button><button class="erp-btn primary" type="button" data-save-forward>确定</button>`);
    }
    return "";
  }

  function contentHtml(hash) {
    ensure();
    const { page: pageKey, id } = parseHash(hash);
    let html = "";
    if (pageKey === "#/b2b-processing") html = b2bListHtml();
    else if (pageKey === "#/b2b-processing-detail") html = b2bDetailHtml(id);
    else if (pageKey === "#/b2b-transfer") html = transferListHtml();
    else if (pageKey === "#/b2b-transfer-add") html = transferAddHtml();
    else if (pageKey === "#/b2b-transfer-detail") html = transferDetailHtml(id);
    else if (pageKey === "#/b2b-local-ship") html = localShipHtml();
    else if (pageKey === "#/b2b-local-ship-detail") html = shipDetailHtml(ensure().localShips.find((row) => row.id === id), "#/b2b-local-ship", `<button class="erp-btn" type="button" data-export>导出</button><button class="erp-btn" type="button" data-export>包装单</button>`);
    else if (pageKey === "#/b2b-forward-ship") html = forwardShipHtml();
    else if (pageKey === "#/b2b-forward-ship-detail") html = shipDetailHtml(ensure().forwardShips.find((row) => row.id === id), "#/b2b-forward-ship", `<button class="erp-btn" type="button" data-export>导出</button><button class="erp-btn" type="button" data-export>导出装箱清单</button>`);
    else if (pageKey === "#/b2b-forward-list") html = forwardListHtml();
    else if (pageKey === "#/b2b-forward-list-detail") html = forwardListDetailHtml(id);
    else if (pageKey === "#/b2d-orders") html = b2dListHtml();
    else if (pageKey === "#/b2d-delivery") html = deliveryHtml();
    else if (pageKey === "#/b2d-fee") html = feeHtml();
    else if (pageKey === "#/b2d-cancel") html = cancelHtml();
    else if (pageKey === "#/b2d-return") html = returnHtml();
    else if (pageKey === "#/b2d-return-add") html = returnAddHtml();
    else if (pageKey === "#/b2d-return-detail") html = returnDetailHtml(id);
    else if (pageKey === "#/b2d-invoice") html = invoiceHtml();
    else if (pageKey === "#/express-company") html = expressHtml();
    else if (pageKey === "#/express-country") html = countryHtml();
    else if (pageKey === "#/zipcode") html = zipHtml();
    else html = `<div class="erp-detail"><h1>页面不存在</h1></div>`;
    return html + dialogHtml() + confirmHtml();
  }

  function readFilters() {
    filters = {
      q: val("fQ"),
      customer: val("fCustomer"),
      wh: val("fWh"),
      transfer: val("fTransfer") || "全部",
      start: val("fStart"),
      end: val("fEnd"),
      status: val("fStatus"),
      paid: val("fPaid"),
      shipMode: val("fShipMode"),
      express: val("fExpress"),
      fromNo: val("fFromNo"),
      toNo: val("fToNo"),
      tracking: val("fTracking"),
      customerPo: val("fCustomerPo"),
      myib: val("fMyib"),
      insurance: val("fInsurance"),
      type: val("fType"),
      reason: val("fReason"),
      sales: val("fSales"),
      country: val("fCountry"),
      area: val("fArea")
    };
  }

  function bind(ctx) {
    ctxRef = ctx;
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.onclick = () => { tab = btn.dataset.tab; page = 1; selected = {}; rerender(); };
    });
    document.querySelectorAll("[data-detail-tab]").forEach((btn) => {
      btn.onclick = () => { detailTab = btn.dataset.detailTab; rerender(); };
    });
    document.querySelectorAll("[data-region]").forEach((btn) => {
      btn.onclick = () => { region = btn.dataset.region; page = 1; selected = {}; rerender(); };
    });
    document.querySelectorAll("[data-wh-tab]").forEach((btn) => {
      btn.onclick = () => { warehouseTab = btn.dataset.whTab; page = 1; rerender(); };
    });
    document.querySelectorAll("[data-chip]").forEach((btn) => {
      btn.onclick = () => { chip = btn.dataset.chip; page = 1; selected = {}; rerender(); };
    });
    document.querySelectorAll("[data-page]").forEach((btn) => {
      btn.onclick = () => { page = Number(btn.dataset.page) || 1; rerender(); };
    });
    const search = document.querySelector("[data-search]");
    if (search) search.onclick = () => { readFilters(); page = 1; rerender(); };
    const reset = document.querySelector("[data-reset]");
    if (reset) reset.onclick = () => { filters = {}; page = 1; rerender(); };
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.onclick = () => { flash = null; detailTab = "产品明细"; tab = ""; go(btn.dataset.go); };
    });
    document.querySelectorAll("[data-back]").forEach((btn) => {
      btn.onclick = () => { flash = null; editingQty = false; detailTab = "产品明细"; tab = ""; go(btn.dataset.back); };
    });
    document.querySelectorAll("[data-copy]").forEach((btn) => {
      btn.onclick = async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copy); note("复制成功"); }
        catch (err) { note("已复制 " + btn.dataset.copy); }
        rerender();
      };
    });
    document.querySelectorAll("[data-check]").forEach((el) => {
      el.onchange = () => { selected[el.dataset.check] = el.checked; rerender(); };
    });
    const checkAll = document.querySelector("[data-check-all]");
    if (checkAll) checkAll.onchange = () => {
      document.querySelectorAll("[data-check]").forEach((el) => { selected[el.dataset.check] = checkAll.checked; });
      rerender();
    };
    document.querySelectorAll("[data-export]").forEach((btn) => {
      btn.onclick = () => { note("导出成功!"); rerender(); };
    });
    document.querySelectorAll("[data-need-select]").forEach((btn) => {
      btn.onclick = () => {
        if (!selectedIds().length) { note("请先选择订单", true); rerender(); return; }
        note(btn.dataset.needSelect + "成功!");
        rerender();
      };
    });
    const batchQuery = document.querySelector("[data-batch-query]");
    if (batchQuery) batchQuery.onclick = () => { dialog = { kind: "batch-query", text: "" }; rerender(); };
    const applyBatch = document.querySelector("[data-apply-batch]");
    if (applyBatch) applyBatch.onclick = () => {
      const text = val("batchNos");
      filters.q = text.split(/\s+/).filter(Boolean)[0] || "";
      dialog = null;
      note("批量查询完成");
      rerender();
    };

    const editQty = document.querySelector("[data-edit-qty]");
    if (editQty) editQty.onclick = () => {
      const row = ensure().b2bOrders.find((item) => item.id === currentPage().id);
      qtyDraft = {};
      (row.lines || []).forEach((line, i) => { qtyDraft[i] = line.shippable; });
      editingQty = true;
      rerender();
    };
    const cancelQty = document.querySelector("[data-cancel-qty]");
    if (cancelQty) cancelQty.onclick = () => { editingQty = false; rerender(); };
    const saveQty = document.querySelector("[data-save-qty]");
    if (saveQty) saveQty.onclick = () => {
      const row = ensure().b2bOrders.find((item) => item.id === currentPage().id);
      document.querySelectorAll("[data-qty]").forEach((el) => { qtyDraft[el.dataset.qty] = el.value; });
      (row.lines || []).forEach((line, i) => {
        const next = Math.max(0, Number(qtyDraft[i] || 0));
        line.shippable = next;
        line.shortage = Math.max(0, Number(line.qty) - Number(line.shipped) - next);
      });
      row.shippable = (row.lines || []).reduce((n, line) => n + Number(line.shippable || 0), 0);
      persist();
      editingQty = false;
      note("保存成功!");
      rerender();
    };
    const allShort = document.querySelector("[data-all-short]");
    if (allShort) allShort.onclick = () => {
      confirmBox = { title: "整单欠货", text: "确认将当前订单整单标记为欠货？", action: "all-short" };
      rerender();
    };
    const makeShip = document.querySelector("[data-make-ship]");
    if (makeShip) makeShip.onclick = () => {
      const row = ensure().b2bOrders.find((item) => item.id === currentPage().id);
      if (!row.shippable) { note("可发数量为 0，不能生成待发货单", true); rerender(); return; }
      ensure().seq.ship += 1;
      const id = "DH" + String(DATA().today()).replace(/-/g, "").slice(2) + String(ensure().seq.ship);
      ensure().localShips.unshift({
        id, region: row.region, tab: "待发货", so: row.id, customer: row.customer, qty: row.shippable,
        fromWh: row.shipWh, packWh: row.packWh, freightPay: row.freightPay, shipMode: row.shipMode, express: row.express,
        tracking: "", confirmed: "否", shipTime: "", paid: row.paid, photos: 0, address: row.address, company: row.company,
        receiver: "", phone: "", email: "", createdAt: DATA().nowText(), expressAc: row.expressAc, driver: "", vehicle: "",
        shipAmount: row.totalAmount, productAmount: row.productAmount, discount: "0.00", freight: row.freight, extra: "0.00",
        packNote: row.packNote, remark: row.remark,
        lines: (row.lines || []).filter((line) => Number(line.shippable) > 0).map((line) => ({ sku: line.sku, customerSku: line.customerSku, barcode: line.barcode, customerNote: line.customerNote, loc: line.loc, pack: line.pack, label: line.label, qty: line.shippable }))
      });
      persist();
      note("生成待发货单成功!");
      rerender();
    };
    const exportShort = document.querySelector("[data-export-short]");
    if (exportShort) exportShort.onclick = () => { note("导出欠货成功!"); rerender(); };
    const packE = document.querySelector("[data-pack-e]");
    if (packE) packE.onclick = () => { note("包装单(E)已生成"); rerender(); };

    document.querySelectorAll("[data-del-transfer]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "删除调货单", text: "确认删除该调货单？", action: "del-transfer", id: btn.dataset.delTransfer }; rerender(); };
    });
    const saveTransfer = document.querySelector("[data-save-transfer]");
    if (saveTransfer) saveTransfer.onclick = () => {
      document.querySelectorAll("[data-tr-qty]").forEach((el) => { transferDraft.lines[Number(el.dataset.trQty)].qty = Number(el.value || 0); });
      document.querySelectorAll("[data-tr-remark]").forEach((el) => { transferDraft.lines[Number(el.dataset.trRemark)].remark = el.value; });
      transferDraft.reason = val("trReason");
      if (!transferDraft.lines.length) { note("请先添加调货产品", true); rerender(); return; }
      ensure().seq.transfer += 1;
      const id = "DH" + String(DATA().today()).replace(/-/g, "").slice(2) + String(ensure().seq.transfer);
      const qty = transferDraft.lines.reduce((n, line) => n + Number(line.qty || 0), 0);
      ensure().transfers.unshift({
        id, region, so: transferDraft.lines[0].so || "", kinds: transferDraft.lines.length, qty,
        shipMode: "Sea", creator: "梁文婷", createdAt: DATA().nowText(), remark: transferDraft.reason,
        status: "待财务确认 待生产 待签收 待入库", inboundDate: "", files: 0, fromWh: "WH852", reason: transferDraft.reason,
        lines: DATA().clone(transferDraft.lines)
      });
      persist();
      transferDraft = { reason: "", lines: [], picked: {} };
      note("新增调货单成功!");
      go("#/b2b-transfer");
    };
    const addBySku = document.querySelector("[data-add-by-sku]");
    if (addBySku) addBySku.onclick = () => { dialog = { kind: "add-sku", mode: "sku" }; rerender(); };
    const addBySo = document.querySelector("[data-add-by-so]");
    if (addBySo) addBySo.onclick = () => { dialog = { kind: "add-sku", mode: "so" }; rerender(); };
    const batchAdd = document.querySelector("[data-batch-add-tr]");
    if (batchAdd) batchAdd.onclick = () => { dialog = { kind: "add-sku", mode: "sku" }; rerender(); };
    const applyAdd = document.querySelector("[data-apply-add-line]");
    if (applyAdd) applyAdd.onclick = () => {
      const qty = Number(val("addQty") || 1);
      if (dialog.mode === "so") {
        const so = val("addSo").trim();
        const order = ensure().b2bOrders.find((row) => row.id === so);
        if (!order) { note("未找到销售单号", true); rerender(); return; }
        (order.lines || []).forEach((line) => {
          transferDraft.lines.push({ so, sku: line.sku, category: line.category, orderQty: line.qty, shortage: line.shortage, stock: line.stock, maxSafe: 0, qty: Math.min(qty, line.qty), remark: "" });
        });
      } else {
        const sku = val("addSku").trim();
        if (!sku) { note("请输入产品型号", true); rerender(); return; }
        transferDraft.lines.push({ so: "", sku, category: "", orderQty: qty, shortage: 0, stock: 0, maxSafe: 0, qty, remark: "" });
      }
      dialog = null;
      rerender();
    };
    document.querySelectorAll("[data-del-tr-line]").forEach((btn) => {
      btn.onclick = () => { transferDraft.lines.splice(Number(btn.dataset.delTrLine), 1); rerender(); };
    });
    const batchDelTr = document.querySelector("[data-batch-del-tr]");
    if (batchDelTr) batchDelTr.onclick = () => {
      const ids = selectedIds().map(Number).sort((a, b) => b - a);
      ids.forEach((i) => transferDraft.lines.splice(i, 1));
      selected = {};
      rerender();
    };

    document.querySelectorAll("[data-confirm-local]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "确认发货", text: "确认将该发货单标记为已发货？", action: "confirm-local", id: btn.dataset.confirmLocal }; rerender(); };
    });
    document.querySelectorAll("[data-edit-forward]").forEach((btn) => {
      btn.onclick = () => {
        const row = ensure().forwardShips.find((item) => item.id === btn.dataset.editForward);
        dialog = { kind: "forward-edit", row };
        rerender();
      };
    });
    const saveForward = document.querySelector("[data-save-forward]");
    if (saveForward) saveForward.onclick = () => {
      dialog.row.tracking = val("fwTracking");
      dialog.row.express = val("fwExpress");
      persist();
      dialog = null;
      note("保存成功!");
      rerender();
    };

    document.querySelectorAll("[data-b2d-detail]").forEach((btn) => {
      btn.onclick = () => { dialog = { kind: "b2d", row: ensure().b2dOrders.find((row) => row.id === btn.dataset.b2dDetail) }; rerender(); };
    });
    document.querySelectorAll("[data-b2d-edit]").forEach((btn) => {
      btn.onclick = () => { dialog = { kind: "b2d", row: ensure().b2dOrders.find((row) => row.id === btn.dataset.b2dEdit) }; rerender(); };
    });
    const newOrders = document.querySelector("[data-new-orders]");
    if (newOrders) newOrders.onclick = () => { dialog = { kind: "new-orders" }; rerender(); };
    const downloadOrders = document.querySelector("[data-download-orders]");
    if (downloadOrders) downloadOrders.onclick = () => {
      ensure().pendingNew = { 立即处理订单: 0, 生产中: 0, 欠货: 0 };
      persist();
      dialog = null;
      note("新订单下载成功!");
      rerender();
    };

    document.querySelectorAll("[data-delivery-detail], [data-delivery-edit]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.deliveryDetail || btn.dataset.deliveryEdit;
        dialog = { kind: "delivery", row: ensure().deliveryOrders.find((row) => row.id === id) };
        rerender();
      };
    });
    const batchTracking = document.querySelector("[data-batch-tracking]");
    if (batchTracking) batchTracking.onclick = () => {
      if (!selectedIds().length) { note("请先选择订单", true); rerender(); return; }
      dialog = { kind: "tracking" };
      rerender();
    };
    const saveTracking = document.querySelector("[data-save-tracking]");
    if (saveTracking) saveTracking.onclick = () => {
      const tracking = val("batchTracking");
      ensure().deliveryOrders.forEach((row) => { if (selected[row.id]) row.tracking = tracking; });
      persist();
      dialog = null;
      note("批量修改物流单号成功!");
      rerender();
    };
    const oneShip = document.querySelector("[data-one-ship]");
    if (oneShip) oneShip.onclick = () => {
      if (!selectedIds().length) { note("请先选择订单", true); rerender(); return; }
      confirmBox = { title: "一键发货", text: "确认将已选订单标记为已发货？", action: "one-ship" };
      rerender();
    };
    const scanShip = document.querySelector("[data-scan-ship]");
    if (scanShip) scanShip.onclick = () => { dialog = { kind: "batch-query", text: "" }; rerender(); };

    const addFee = document.querySelector("[data-add-fee]");
    if (addFee) addFee.onclick = () => { dialog = { kind: "fee" }; rerender(); };
    const saveFee = document.querySelector("[data-save-fee]");
    if (saveFee) saveFee.onclick = () => {
      const customer = val("feeCustomer");
      const orderNo = val("feeOrder");
      const type = val("feeType");
      const amount = val("feeAmount");
      if (!customer || !orderNo || !type || !amount) { note("请完整填写费用信息", true); rerender(); return; }
      ensure().seq.fee += 1;
      const id = "AF2026" + String(ensure().seq.fee).padStart(5, "0");
      ensure().fees.unshift({ id, region, orderNo, customer, type, amount, remark: val("feeRemark"), feeOrder: id, date: DATA().nowText() });
      persist();
      dialog = null;
      note("新增费用成功!");
      rerender();
    };
    document.querySelectorAll("[data-del-fee]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "删除费用", text: "确认删除该追加费用？", action: "del-fee", id: btn.dataset.delFee }; rerender(); };
    });

    const inputCancel = document.querySelector("[data-input-cancel]");
    if (inputCancel) inputCancel.onclick = () => { dialog = { kind: "cancel-input", rows: [], orderNo: "", remark: "" }; rerender(); };
    const lookupCancel = document.querySelector("[data-lookup-cancel]");
    if (lookupCancel) lookupCancel.onclick = () => {
      const no = val("cancelNo").trim();
      const order = ensure().b2dOrders.find((row) => row.id === no);
      dialog.orderNo = no;
      dialog.remark = val("cancelRemark");
      dialog.rows = order ? [{ id: order.id, products: order.products, customer: order.customer, receiver: order.receiver, amount: String(order.amount).replace(/[A-Z]/g, ""), freight: order.freight, currency: "USD" }] : [];
      if (!order) note("未找到订单", true);
      rerender();
    };
    const clearCancel = document.querySelector("[data-clear-cancel]");
    if (clearCancel) clearCancel.onclick = () => { dialog = { kind: "cancel-input", rows: [], orderNo: "", remark: "" }; rerender(); };
    function submitCancel(full) {
      if (!(dialog.rows || []).length) { note("请先查询订单编号", true); rerender(); return; }
      dialog.rows.forEach((row) => {
        if (!ensure().cancels.some((item) => item.id === row.id && item.status === "Pending")) {
          ensure().cancels.unshift({ id: row.id, region, customer: row.customer, products: row.products, express: "CS - USPS", receiver: row.receiver, reason: full ? "退全款" : "退货款", status: "Pending", date: DATA().nowText(), amount: row.amount, freight: row.freight, currency: row.currency });
        }
      });
      persist();
      dialog = null;
      note("取消订单已提交");
      rerender();
    }
    const cancelFull = document.querySelector("[data-cancel-full]");
    if (cancelFull) cancelFull.onclick = () => submitCancel(true);
    const cancelGoods = document.querySelector("[data-cancel-goods]");
    if (cancelGoods) cancelGoods.onclick = () => submitCancel(false);
    document.querySelectorAll("[data-cancel-ok]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "确认取消", text: "确认通过该取消申请？", action: "cancel-ok", id: btn.dataset.cancelOk }; rerender(); };
    });
    document.querySelectorAll("[data-cancel-no]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "拒绝取消", text: "确认拒绝该取消申请？", action: "cancel-no", id: btn.dataset.cancelNo }; rerender(); };
    });
    const batchCancelOk = document.querySelector("[data-batch-cancel-ok]");
    if (batchCancelOk) batchCancelOk.onclick = () => {
      if (!selectedIds().length) { note("请先选择订单", true); rerender(); return; }
      confirmBox = { title: "批量确认", text: "确认批量通过已选取消申请？", action: "batch-cancel-ok" };
      rerender();
    };
    const batchCancelNo = document.querySelector("[data-batch-cancel-no]");
    if (batchCancelNo) batchCancelNo.onclick = () => {
      if (!selectedIds().length) { note("请先选择订单", true); rerender(); return; }
      confirmBox = { title: "批量拒绝", text: "确认批量拒绝已选取消申请？", action: "batch-cancel-no" };
      rerender();
    };

    const addRetProduct = document.querySelector("[data-add-ret-product]");
    if (addRetProduct) addRetProduct.onclick = () => { syncReturnDraft(); dialog = { kind: "add-ret-product" }; rerender(); };
    const applyRet = document.querySelector("[data-apply-ret-product]");
    if (applyRet) applyRet.onclick = () => {
      const sku = val("retSku").trim();
      if (!sku) { note("请输入产品型号", true); rerender(); return; }
      returnDraft.lines.push({ sku, qty: Number(val("retQty") || 1), price: val("retPrice") || "0.00", returnQty: Number(val("retQty") || 1) });
      recalcReturn();
      dialog = null;
      rerender();
    };
    document.querySelectorAll("[data-del-ret-line]").forEach((btn) => {
      btn.onclick = () => { syncReturnDraft(); returnDraft.lines.splice(Number(btn.dataset.delRetLine), 1); recalcReturn(); rerender(); };
    });
    const saveReturn = document.querySelector("[data-save-return]");
    if (saveReturn) saveReturn.onclick = () => {
      syncReturnDraft();
      if (!returnDraft.orderNo || !returnDraft.type || !returnDraft.backWh) { note("请填写必填项", true); rerender(); return; }
      ensure().seq.returnNo += 1;
      const id = `CS0167/${returnDraft.customer || "0000"}/${String(ensure().seq.returnNo).padStart(4, "0")}CR`;
      ensure().returns.unshift({
        id, pi: id, type: returnDraft.type, qty: returnDraft.qty, amount: returnDraft.refund + " USD",
        orderTime: DATA().nowText(), orderNo: returnDraft.orderNo, source: "零售退货退款", warehouse: returnDraft.backWh,
        files: 0, flow: "业务员", customer: returnDraft.customer, remark: returnDraft.remark,
        lines: returnDraft.lines.map((line) => ({ sku: line.sku, price: line.price, qty: line.returnQty }))
      });
      persist();
      returnDraft = null;
      note("新增退货单成功!");
      go("#/b2d-return");
    };
    const credit = document.querySelector("[data-credit-note]");
    if (credit) credit.onclick = () => { note("CreditNote(PDF) 已生成"); rerender(); };

    document.querySelectorAll("[data-invoice-detail]").forEach((btn) => {
      btn.onclick = () => { dialog = { kind: "invoice", row: ensure().invoices.find((row) => row.id === btn.dataset.invoiceDetail) }; rerender(); };
    });
    document.querySelectorAll("[data-invoice-pdf]").forEach((btn) => {
      btn.onclick = () => { note("发票 PDF 已下载"); rerender(); };
    });

    const addExpress = document.querySelector("[data-add-express]");
    if (addExpress) addExpress.onclick = () => { dialog = { kind: "express" }; rerender(); };
    document.querySelectorAll("[data-edit-express]").forEach((btn) => {
      btn.onclick = () => { dialog = { kind: "express", row: ensure().expressCompanies.find((row) => row.id === btn.dataset.editExpress) }; rerender(); };
    });
    const saveExpress = document.querySelector("[data-save-express]");
    if (saveExpress) saveExpress.onclick = () => {
      const name = val("exName").trim();
      if (!name) { note("请输入快递公司名称", true); rerender(); return; }
      if (dialog.row) {
        dialog.row.warehouse = val("exWh");
        dialog.row.name = name;
        dialog.row.paused = val("exPaused");
        dialog.row.remark = val("exRemark");
      } else {
        ensure().expressCompanies.unshift({ id: "EX-" + Date.now(), name, warehouse: val("exWh"), paused: val("exPaused"), pauseReason: val("exPaused") === "Yes" ? "暂停" : "", remark: val("exRemark"), operator: "梁文婷", createdAt: DATA().nowText() });
      }
      persist();
      dialog = null;
      note("保存成功!");
      rerender();
    };
    document.querySelectorAll("[data-del-express]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "删除快递公司", text: "确认删除该快递公司？", action: "del-express", id: btn.dataset.delExpress }; rerender(); };
    });

    const addCountry = document.querySelector("[data-add-country]");
    if (addCountry) addCountry.onclick = () => { dialog = { kind: "country", rates: [{ weight: "", a1: "", a2: "", a3: "", a4: "", a5: "", a6: "", a7: "", a8: "", a9: "" }] }; rerender(); };
    document.querySelectorAll("[data-edit-country]").forEach((btn) => {
      btn.onclick = () => { dialog = { kind: "country", row: ensure().expressCountries.find((row) => row.id === btn.dataset.editCountry), rates: [{ weight: "100", a1: "1.00", a2: "1.20", a3: "1.40", a4: "1.60", a5: "1.80", a6: "2.00", a7: "2.20", a8: "2.40", a9: "2.60" }] }; rerender(); };
    });
    document.querySelectorAll("[data-add-rate]").forEach((btn) => {
      btn.onclick = () => {
        syncRates();
        const n = Number(btn.dataset.addRate) || 1;
        for (let i = 0; i < n; i += 1) dialog.rates.push({ weight: "", a1: "", a2: "", a3: "", a4: "", a5: "", a6: "", a7: "", a8: "", a9: "" });
        rerender();
      };
    });
    document.querySelectorAll("[data-del-rate]").forEach((btn) => {
      btn.onclick = () => { syncRates(); dialog.rates.splice(Number(btn.dataset.delRate), 1); rerender(); };
    });
    const saveCountry = document.querySelector("[data-save-country]");
    if (saveCountry) saveCountry.onclick = () => {
      const name = val("ctName").trim();
      const country = val("ctCountry");
      if (!name || !country) { note("请填写快递公司和国家", true); rerender(); return; }
      if (dialog.row) {
        dialog.row.warehouse = val("ctWh");
        dialog.row.name = name;
        dialog.row.country = country;
        dialog.row.battery = val("ctBattery");
        dialog.row.remark = val("ctRemark");
      } else {
        ensure().expressCountries.unshift({ id: "EC-" + Date.now(), name, warehouse: val("ctWh"), country, battery: val("ctBattery"), remark: val("ctRemark"), operator: "梁文婷", createdAt: DATA().nowText() });
      }
      persist();
      dialog = null;
      note("保存成功!");
      rerender();
    };
    document.querySelectorAll("[data-del-country]").forEach((btn) => {
      btn.onclick = () => { confirmBox = { title: "删除配置", text: "确认删除该可发国家配置？", action: "del-country", id: btn.dataset.delCountry }; rerender(); };
    });

    document.querySelectorAll("[data-close-dialog]").forEach((el) => {
      el.onclick = (ev) => { if (ev.target === el || el.dataset.closeDialog !== undefined && ev.currentTarget === el) { dialog = null; rerender(); } };
    });
    const stop = document.querySelector("[data-stop]");
    if (stop) stop.onclick = (ev) => ev.stopPropagation();

    const yes = document.querySelector("[data-confirm-yes]");
    if (yes) yes.onclick = () => {
      const act = confirmBox;
      confirmBox = null;
      if (act.action === "all-short") {
        const row = ensure().b2bOrders.find((item) => item.id === currentPage().id);
        (row.lines || []).forEach((line) => { line.shippable = 0; line.shortage = Math.max(0, Number(line.qty) - Number(line.shipped)); });
        row.shippable = 0;
        persist();
        note("整单欠货已处理");
      }
      if (act.action === "del-transfer") {
        ensure().transfers = ensure().transfers.filter((row) => row.id !== act.id);
        persist();
        note("删除成功!");
      }
      if (act.action === "confirm-local") {
        const row = ensure().localShips.find((item) => item.id === act.id);
        row.tab = "已发货";
        row.confirmed = "是";
        row.shipTime = DATA().nowText();
        persist();
        note("确认发货成功!");
      }
      if (act.action === "one-ship") {
        ensure().deliveryOrders.forEach((row) => {
          if (selected[row.id]) { row.tab = "已发货"; row.shipDate = DATA().nowText(); row.status = "Shipped"; }
        });
        persist();
        selected = {};
        note("一键发货成功!");
      }
      if (act.action === "del-fee") {
        ensure().fees = ensure().fees.filter((row) => row.id !== act.id);
        persist();
        note("删除成功!");
      }
      if (act.action === "cancel-ok" || act.action === "cancel-no") {
        const row = ensure().cancels.find((item) => item.id === act.id);
        if (row) row.status = act.action === "cancel-ok" ? "Confirm" : "Reject";
        persist();
        note(act.action === "cancel-ok" ? "已确认" : "已拒绝");
      }
      if (act.action === "batch-cancel-ok" || act.action === "batch-cancel-no") {
        ensure().cancels.forEach((row) => {
          if (selected[row.id]) row.status = act.action === "batch-cancel-ok" ? "Confirm" : "Reject";
        });
        persist();
        selected = {};
        note(act.action === "batch-cancel-ok" ? "批量确认成功!" : "批量拒绝成功!");
      }
      if (act.action === "del-express") {
        ensure().expressCompanies = ensure().expressCompanies.filter((row) => row.id !== act.id);
        persist();
        note("删除成功!");
      }
      if (act.action === "del-country") {
        ensure().expressCountries = ensure().expressCountries.filter((row) => row.id !== act.id);
        persist();
        note("删除成功!");
      }
      rerender();
    };
    const no = document.querySelector("[data-confirm-no]");
    if (no) no.onclick = () => { confirmBox = null; rerender(); };

    document.addEventListener("keydown", onKey);
  }

  function onKey(ev) {
    if (ev.key !== "Escape") return;
    if (dialog || confirmBox) {
      dialog = null;
      confirmBox = null;
      rerender();
    }
  }

  function syncReturnDraft() {
    if (!returnDraft) return;
    returnDraft.orderNo = val("retOrder") || returnDraft.orderNo;
    returnDraft.warehouse = val("retWh") || returnDraft.warehouse;
    returnDraft.type = val("retType") || returnDraft.type;
    returnDraft.customer = val("retCustomer") || returnDraft.customer;
    returnDraft.backWh = val("retBackWh") || returnDraft.backWh;
    returnDraft.amount = val("retAmount") || returnDraft.amount;
    returnDraft.freight = val("retFreight") || returnDraft.freight;
    returnDraft.extra = val("retExtra") || returnDraft.extra;
    returnDraft.remark = val("retRemark") || returnDraft.remark;
    document.querySelectorAll("[data-ret-qty]").forEach((el) => {
      if (returnDraft.lines[Number(el.dataset.retQty)]) returnDraft.lines[Number(el.dataset.retQty)].returnQty = Number(el.value || 0);
    });
    recalcReturn();
  }
  function recalcReturn() {
    if (!returnDraft) return;
    returnDraft.qty = (returnDraft.lines || []).reduce((n, line) => n + Number(line.returnQty || 0), 0);
    returnDraft.refund = (returnDraft.lines || []).reduce((n, line) => n + Number(line.returnQty || 0) * Number(line.price || 0), 0).toFixed(2);
  }
  function syncRates() {
    if (!dialog || dialog.kind !== "country") return;
    document.querySelectorAll("[data-rate]").forEach((el) => {
      const row = dialog.rates[Number(el.dataset.rate)];
      if (row) row[el.dataset.key] = el.value;
    });
    if (dialog.row) {
      dialog.row.warehouse = val("ctWh") || dialog.row.warehouse;
      dialog.row.name = val("ctName") || dialog.row.name;
      dialog.row.country = val("ctCountry") || dialog.row.country;
      dialog.row.battery = val("ctBattery") || dialog.row.battery;
      dialog.row.remark = val("ctRemark") || dialog.row.remark;
    }
  }

  function resetView() {
    flash = pendingFlash;
    pendingFlash = null;
    page = 1;
    selected = {};
    dialog = null;
    confirmBox = null;
    detailTab = "产品明细";
    editingQty = false;
    qtyDraft = {};
    filters = {};
    tab = "";
    chip = "全部";
    document.removeEventListener("keydown", onKey);
  }

  function listParent(hash) {
    return parentOf(parseHash(hash).page);
  }

  window.OPS_UI = {
    isOpsHash,
    contentHtml,
    bind,
    resetView,
    titleOf,
    listParent,
    LIST_HASHES
  };
})();
