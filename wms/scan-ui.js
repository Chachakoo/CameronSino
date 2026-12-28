(function () {
  const uiState = {
    q: "CS-18650-3000",
    qty: 300,
    view: "PC",
    modal: "",
    note: "",
    locked: false,
    packHref: "#/f/WMS-2301"
  };
  const CHIPS = ["CS-18650-3000", "CS-21700-5000", "CS0511", "B2B-CS0511-01", "FBA15DE1008", "CS18650-000104", "XX-未知SKU"];

  function ui() { return window.WMS_UI; }
  function state() { return ui().state(); }
  function kit() { return window.WMS_KIT; }
  function esc(v) { return ui().esc(v); }
  function product(sku) { return (state().products || []).find((p) => p.sku === sku); }
  function material(code) { return (state().materials || []).find((m) => m.code === code); }
  function schemeOf(sku) {
    return WMS.schemeOf(state(), sku)
      || (state().schemes || []).find((s) => s.sku === sku && (s.status === "已生效" || s.status === "已审核") && s.isDefault !== false)
      || (state().schemes || []).find((s) => s.sku === sku && (s.status === "已生效" || s.status === "已审核"));
  }
  function matStock(code) {
    return (state().materialStock || []).filter((r) => r.code === code && r.wh === state().currentWh).reduce((n, r) => n + Number(r.qty || 0), 0);
  }
  function dimText(mat) {
    if (!mat) return "—";
    return (mat.l) + "×" + (mat.w) + "×" + (mat.h) + " mm";
  }
  function orders() {
    return (state().b2b || []).map((d) => Object.assign({ type: "B2B", no: d.id }, d))
      .concat((state().b2d || []).map((d) => Object.assign({ type: "B2D", no: d.id }, d)))
      .concat((state().fba || []).map((d) => Object.assign({ type: "FBA", no: d.shipment || d.id, customer: d.fc, dest: d.fc, so: d.shipment }, d)));
  }
  function packHref(type) {
    return { B2B: "#/f/WMS-2301", B2D: "#/f/WMS-2302", FBA: "#/f/WMS-2303" }[type] || "#/f/WMS-2301";
  }
  function resolve(q) {
    const text = String(q || "").trim();
    if (!text) return { error: "请扫描或输入电池SKU、销售单号、出库单号或 DPP 码。" };
    const upper = text.toUpperCase();
    const dpp = (state().dppCodes || []).find((c) => String(c.code).toUpperCase() === upper);
    if (dpp) return { sku: dpp.sku, qty: uiState.qty, source: "DPP码 " + dpp.code, locked: false, type: "" };
    const order = orders().find((d) => [d.id, d.so, d.shipment, d.no].some((v) => String(v || "").toUpperCase() === upper));
    if (order) {
      const sku = order.sku || (order.lines && order.lines[0] && order.lines[0].sku);
      const qty = Number(order.qty || (order.lines && order.lines[0] && order.lines[0].qty) || 0);
      return {
        sku, qty, locked: true, type: order.type,
        source: order.type + " " + order.no,
        head: "单号 " + order.no + " · " + order.type + " · " + (order.customer || "—") + " · " + (order.dest || "—") + " · 数量 " + qty
      };
    }
    const hit = (state().products || []).find((p) => p.sku.toUpperCase() === upper)
      || (state().products || []).find((p) => p.sku.toUpperCase().indexOf(upper) >= 0 || String(p.name || "").toLowerCase().indexOf(text.toLowerCase()) >= 0);
    if (hit) return { sku: hit.sku, qty: uiState.qty, source: "SKU " + hit.sku, locked: false, type: "" };
    return { error: "未找到“" + text + "”的包装方案。请核对SKU、单号或 DPP 码。" };
  }
  function cartonGross(p, scheme, l1, l2, l3) {
    const a = Number(scheme.qtyA || 1);
    const cells = a * Number(scheme.n) * Number(scheme.m);
    const grams = cells * Number(p.netG || 0) + cells * Number(l1 && l1.tareG || 0) + Number(scheme.m) * Number(l2 && l2.tareG || 0) + Number(l3 && l3.tareG || 0);
    return grams / 1000;
  }
  function maxSideCm(box) {
    if (!box) return 0;
    return Math.max(Number(box.outL || box.l || 0), Number(box.outW || box.w || 0), Number(box.outH || box.h || 0)) / 10;
  }
  function dgInfo(p) {
    const dg = (state().dg || []).find((d) => d.sku === p.sku);
    const un = (dg && dg.un) || p.un || "";
    if (!un) return { text: "非危险品 · 普货", kind: "ok" };
    if (un === "UN3090") return { text: un + " · 空运 PI968 · 需锂电池标", kind: "warn" };
    if (Number(p.wh) > 100) return { text: un + " 第9类全管控 · 空运仅限货机 · 需 DGD", kind: "bad" };
    return { text: un + " · 空运 PI965 IB 仅限货机 SoC≤30% · 海运贴锂电池标", kind: "warn" };
  }
  function lookup() {
    const found = resolve(uiState.q);
    if (found.error) return found;
    const p = product(found.sku);
    const scheme = schemeOf(found.sku);
    if (!p) return { error: "没有找到产品档案：" + found.sku };
    if (!scheme) return { error: found.sku + " 没有已生效包装方案，发货前需要先补方案。" };
    const l1 = material(scheme.l1), l2 = material(scheme.l2), l3 = material(scheme.l3);
    if (!l1 || !l2 || !l3) return { error: "方案 " + scheme.id + " 的包材档案不完整。" };
    const qty = Number(found.locked ? found.qty : uiState.qty) || 0;
    const plan = WMS.cartonPlan(scheme, qty);
    const a = Number(scheme.qtyA || 1);
    const gross = cartonGross(p, scheme, l1, l2, l3);
    const side = maxSideCm(l3);
    return {
      p, scheme, l1, l2, l3, qty, plan, a, gross, side,
      smallNeed: Math.ceil(qty / (a * scheme.n)),
      dg: dgInfo(p),
      fbaOk: gross <= 23 && side <= 63.5,
      source: found.source,
      head: found.head || "",
      locked: !!found.locked,
      type: found.type || "",
      packHref: packHref(found.type)
    };
  }
  function nestSvg(hit) {
    const m = Math.min(Number(hit.scheme.m) || 0, 6);
    const n = Math.min(Number(hit.scheme.n) || 0, 10);
    const boxes = [];
    for (let i = 0; i < m; i++) {
      const x = 16 + (i % 3) * 112;
      const y = 34 + Math.floor(i / 3) * 64;
      let cells = "";
      for (let k = 0; k < n; k++) {
        cells += `<rect x="${22 + (i % 3) * 112 + (k % 5) * 19}" y="${50 + Math.floor(i / 3) * 64 + Math.floor(k / 5) * 18}" width="15" height="14" rx="2" fill="#DDF1E8" stroke="#8BD3B4"/>`;
      }
      boxes.push(`<rect x="${x}" y="${y}" width="104" height="56" rx="6" fill="#fff" stroke="#5FB894" stroke-width="1.5"/>${cells}<text x="${x + 6}" y="${y + 12}" font-size="9" fill="#3F7D5E">L2 ${esc(hit.scheme.l2)}×${esc(hit.scheme.n)}</text>`);
    }
    return `<svg class="scan-nest" viewBox="0 0 360 170" role="img" aria-label="三层包装示意">
      <rect x="4" y="4" width="352" height="162" rx="10" fill="#E6F4EE" stroke="#0B7A55" stroke-width="2"/>
      <text x="16" y="24" font-size="12" font-weight="700" fill="#0B7A55">L3 大外箱 ${esc(hit.scheme.l3)} · ${esc(hit.scheme.m)} 小盒</text>
      ${boxes.join("")}
    </svg>`;
  }
  function layerCard(lv, title, mat, meta, qty) {
    return `<article class="layer ${lv}">
      <div class="lv">${title}</div>
      <div class="code">${esc(mat.code)}</div>
      <div>${esc(mat.name)}</div>
      <div class="muted">${meta}</div>
      <div class="scan-need">${qty}</div>
    </article>`;
  }
  function resultHtml(hit) {
    const tailKind = hit.plan.tail ? "warn" : "ok";
    const tail = hit.plan.tail
      ? `尾箱：剩 ${hit.plan.tail} 块 = ${hit.plan.tailInner} 个小盒 → ${hit.plan.tailInner <= hit.scheme.m / 2 ? "可与同客户其他SKU混箱，或改用小号外箱" : "单独使用同规格外箱并加填充物"}`
      : "无尾箱，全部整箱";
    return `
      ${hit.head ? `<div class="scan-alert info">${esc(hit.head)}</div>` : ""}
      <section class="panel scan-result">
        <div class="scan-result-hd">
          <div class="scan-sku-row">
            <b class="mono scan-sku">${esc(hit.p.sku)}</b>
            <span class="tag">${esc(hit.p.oem ? "OEM" : "CS标品")}</span>
            <span class="tag">${esc(hit.p.chemistry)} · ${esc(hit.p.wh)} Wh</span>
            <span class="tag">${esc(hit.p.l)}×${esc(hit.p.w)}×${esc(hit.p.h)} mm · ${esc(hit.p.netG)} g</span>
          </div>
          <label class="scan-qty">订单数量（块）
            <input id="scanQty" type="number" min="1" value="${esc(hit.qty)}" ${hit.locked ? "readonly class=\"is-readonly\"" : ""} />
          </label>
        </div>
        <div class="pack-layers">
          ${layerCard("l1", "① 产品包装盒 · " + hit.a + " 块/盒", hit.l1, "内尺寸 " + dimText(hit.l1) + " · 库位 " + (hit.l1.cell || "—") + " · 库存 " + matStock(hit.l1.code), "需 " + hit.qty + " 个")}
          ${layerCard("l2", "② 小包装盒", hit.l2, "每盒装 <b>" + hit.scheme.n + "</b> 个产品盒 · 库位 " + (hit.l2.cell || "—") + " · 库存 " + matStock(hit.l2.code), "需 " + hit.smallNeed + " 个")}
          ${layerCard("l3", "③ 大外箱", hit.l3, "每箱 <b>" + hit.scheme.m + "</b> 小盒 = <b>" + hit.plan.perBox + "</b> 块 · 整箱毛重 " + hit.gross.toFixed(2) + " kg · 库位 " + (hit.l3.cell || "—"), "整箱 " + hit.plan.full + " 箱" + (hit.plan.tail ? " + 尾箱 1 箱" : ""))}
        </div>
        <div class="scan-split">
          <div>
            <div class="scan-alert ${tailKind}">${esc(tail)}</div>
            <div class="scan-alert ${hit.dg.kind === "ok" ? "ok" : hit.dg.kind === "bad" ? "bad" : "warn"}">DG：${esc(hit.dg.text)}</div>
            <div class="scan-alert ${hit.fbaOk ? "ok" : "bad"}">FBA 箱规：毛重 ${hit.gross.toFixed(2)} kg / 最长边 ${hit.side.toFixed(1)} cm → ${hit.fbaOk ? "合规" : "超限，需改用 FBA 专用方案"}</div>
            <div class="btn-row">
              <a class="btn" href="${esc(hit.packHref)}">确认 → 进入装箱</a>
              <a class="btn secondary" href="#/f/WMS-0103">打印箱唛</a>
              <a class="btn secondary" href="#/f/WMS-0609">领用包材</a>
              <button type="button" class="btn danger" id="scanFeedback">方案不合适？反馈</button>
            </div>
          </div>
          <div class="scan-nest-wrap">${nestSvg(hit)}</div>
        </div>
      </section>`;
  }
  function pdaPreview(hit) {
    const q = uiState.q || (hit && hit.p && hit.p.sku) || "";
    if (!hit || hit.error) {
      return `<div class="pda-stage scan-pda-stage"><div class="pda"><div class="pda-screen">
        <div class="pda-status"><span>${esc(state().currentWh)}</span><span>扫码即查</span></div>
        <div class="pda-head">扫码即查包装</div>
        <div class="pda-body"><div class="pda-alert warn">${esc((hit && hit.error) || "扫描后显示三层包装")}</div></div>
      </div></div></div>`;
    }
    return `<div class="pda-stage scan-pda-stage"><div class="pda"><div class="pda-screen">
      <div class="pda-status"><span>${esc(state().currentWh)}</span><span>${esc(hit.p.sku)}</span></div>
      <div class="pda-head">扫码即查包装<small>${esc(hit.scheme.id)}</small></div>
      <div class="pda-body">
        <div class="pda-scan"><input value="${esc(q)}" readonly /><button type="button">查</button></div>
        <div class="pda-card pda-layer l1"><span class="k">① 产品盒</span><div class="v">${esc(hit.l1.code)}</div><span class="k">${esc(hit.l1.name)} · ${esc(hit.l1.cell || "—")}</span></div>
        <div class="pda-card pda-layer l2"><span class="k">② 小盒 · 每盒 ${esc(hit.scheme.n)} 个</span><div class="v">${esc(hit.l2.code)}</div><span class="k">${esc(hit.l2.name)} · ${esc(hit.l2.cell || "—")}</span></div>
        <div class="pda-card pda-layer l3"><span class="k">③ 外箱 · 每箱 ${esc(hit.scheme.m)} 小盒 = ${esc(hit.plan.perBox)} 块</span><div class="v">${esc(hit.l3.code)}</div><span class="k">毛重 ${hit.gross.toFixed(1)} kg · ${esc(hit.l3.cell || "—")}</span></div>
        <div class="pda-alert ${hit.dg.kind === "ok" ? "ok" : "warn"}">${esc(hit.dg.text)}</div>
      </div>
      <div class="pda-foot"><a class="sec" href="#/f/WMS-0103">打印箱唛</a><a class="ok" href="#/pda/pack">打开手持 PDA</a></div>
    </div></div></div>`;
  }
  function modalHtml() {
    if (uiState.modal !== "feedback" || !kit()) return "";
    return kit().modal({
      maskId: "appModalMask", size: "form", kind: "form", title: "反馈包装方案",
      body: `<div class="form-grid"><label class="span-all"><span class="lbl">反馈说明<span class="req">*</span></span><textarea id="scanNote" rows="4">${esc(uiState.note)}</textarea></label></div>`,
      footer: `<button type="button" class="btn secondary" id="scanModalClose">取消</button><button type="button" class="btn" id="scanNoteSave">提交反馈</button>`
    });
  }
  function page() {
    const hit = uiState.q ? lookup() : null;
    if (hit && hit.packHref) uiState.packHref = hit.packHref;
    const body = uiState.view === "PDA" ? pdaPreview(hit) : `
      <section class="panel">
        <h2>扫描电池SKU / 销售单号 / 出库单号 / DPP 码</h2>
        <div class="toolbar big-scan">
          <input id="scanQ" value="${esc(uiState.q)}" placeholder="例如 CS-18650-3000 或 CS0511" aria-label="扫描内容" />
          <button type="button" class="btn" id="scanGo">查询包装</button>
        </div>
        <div class="scan-chips">试试：${CHIPS.map((x) => `<button type="button" data-scan-chip="${esc(x)}">${esc(x)}</button>`).join("")}</div>
      </section>
      ${!uiState.q ? `<section class="panel"><p class="muted">扫描后即显示产品包装盒、小包装盒及装数、大外箱及装数，并按订单数量自动计算整箱与尾箱。</p></section>` : ""}
      ${hit && hit.error ? `<div class="flash err">${esc(hit.error)}</div>` : ""}
      ${hit && !hit.error ? resultHtml(hit) : ""}`;
    return ui().layout("扫码即查包装", "", `
      <div class="scan-switch" role="tablist">
        <button type="button" class="${uiState.view === "PC" ? "active" : ""}" data-scan-view="PC">PC 端</button>
        <button type="button" class="${uiState.view === "PDA" ? "active" : ""}" data-scan-view="PDA">PDA 端</button>
      </div>
      <div class="scan-layout">
        <div class="scan-main">${body}</div>
      </div>
      ${modalHtml()}
    `);
  }
  function rerender() {
    if (window.WMS_SCAN_RENDER) window.WMS_SCAN_RENDER();
  }
  function runQuery(q) {
    uiState.q = String(q || "").trim();
    const found = resolve(uiState.q);
    if (!found.error && found.locked) uiState.qty = found.qty;
    else if (!found.error && uiState.locked) uiState.qty = 300;
    else if (!found.error && (!uiState.qty || uiState.qty < 1)) uiState.qty = 300;
    uiState.locked = !!(found && found.locked);
    rerender();
  }
  function bind() {
    const input = document.getElementById("scanQ");
    const go = document.getElementById("scanGo");
    if (go) go.onclick = () => runQuery(input ? input.value : uiState.q);
    if (input) {
      input.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); runQuery(input.value); } };
      if (!uiState.modal) input.focus();
    }
    document.querySelectorAll("[data-scan-chip]").forEach((btn) => {
      btn.onclick = () => { uiState.q = btn.dataset.scanChip; runQuery(uiState.q); };
    });
    document.querySelectorAll("[data-scan-view]").forEach((btn) => {
      btn.onclick = () => { uiState.view = btn.dataset.scanView; rerender(); };
    });
    const qty = document.getElementById("scanQty");
    if (qty && !qty.readOnly) qty.onchange = () => { uiState.qty = Math.max(1, Number(qty.value || 1)); rerender(); };
    const fb = document.getElementById("scanFeedback");
    if (fb) fb.onclick = () => { uiState.modal = "feedback"; rerender(); };
    const close = document.getElementById("scanModalClose");
    if (close) close.onclick = () => { uiState.modal = ""; rerender(); };
    const save = document.getElementById("scanNoteSave");
    if (save) save.onclick = () => {
      const note = (document.getElementById("scanNote") || {}).value || "";
      if (!note.trim()) { if (window.WMS_SCAN_FLASH) window.WMS_SCAN_FLASH("请填写反馈说明", true); return; }
      const rows = JSON.parse(localStorage.getItem("cs-wms-pack-feedback") || "[]");
      rows.unshift({ time: new Date().toISOString(), q: uiState.q, note: note.trim() });
      localStorage.setItem("cs-wms-pack-feedback", JSON.stringify(rows));
      uiState.modal = "";
      uiState.note = "";
      if (window.WMS_SCAN_FLASH) window.WMS_SCAN_FLASH("已记录包装方案反馈");
      else rerender();
    };
    if (kit() && kit().bindModal && uiState.modal) {
      kit().bindModal({ maskId: "appModalMask", kind: "form", onClose: () => { uiState.modal = ""; rerender(); }, onMask: () => { uiState.modal = ""; rerender(); } });
    }
    if (kit() && kit().syncOpen) kit().syncOpen();
    document.removeEventListener("keydown", onScanEsc);
    if (uiState.modal) document.addEventListener("keydown", onScanEsc);
  }
  function onScanEsc(ev) {
    if (ev.key !== "Escape" || uiState.modal !== "feedback") return;
    ev.preventDefault();
    uiState.modal = "";
    rerender();
  }
  function resetView(event) {
    let previousHash = "";
    try { previousHash = event && event.oldURL ? new URL(event.oldURL, location.href).hash : ""; } catch (err) { previousHash = ""; }
    if (previousHash.indexOf("#/pda") === 0) uiState.view = "PC";
    uiState.modal = "";
    document.removeEventListener("keydown", onScanEsc);
    if (kit() && kit().syncOpen) kit().syncOpen();
  }
  function isScan(hash) { return hash === "#/scan" || hash === "#/f/WMS-0405" || hash === "#/f/WMS-2705"; }

  window.WMS_SCAN = { page, bind, resetView, isScan, lookup, resolve };
})();
