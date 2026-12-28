(function () {
  const PAGE = 8;
  const uiState = {
    q: {}, extra: {}, page: {}, view: "", form: null, errors: {}, confirm: null,
    discardOpen: false, formSnap: "", formStash: null, modalScroll: 0,
    importText: "", importPreview: null
  };

  function ui() { return window.WMS_UI; }
  function state() { return ui().state(); }
  function esc(v) { return ui().esc(v); }
  function kit() { return window.WMS_KIT; }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }
  function titleOf(id) { return (window.WMS_TITLE && window.WMS_TITLE(id)) || id; }
  function statusTag(status) {
    return `<span class="tag ${status === "启用" || status === "已生效" ? "ok" : ""}">${esc(status || "—")}</span>`;
  }
  function pageSlice(list, page) {
    const pages = Math.max(1, Math.ceil(list.length / PAGE));
    const cur = Math.min(Math.max(1, page || 1), pages);
    return { rows: list.slice((cur - 1) * PAGE, cur * PAGE), page: cur, pages, total: list.length };
  }
  function pager(info) {
    return `<div class="pager"><span class="muted">共 ${info.total} 条</span><button type="button" class="btn secondary" data-bpage="-1" ${info.page <= 1 ? "disabled" : ""}>上一页</button><span>${info.page} / ${info.pages}</span><button type="button" class="btn secondary" data-bpage="1" ${info.page >= info.pages ? "disabled" : ""}>下一页</button></div>`;
  }
  function linkBtn(label, attrs, bad) {
    return { html: `<button type="button" class="linkish${bad ? " bad" : ""}" ${attrs}>${label}</button>` };
  }
  function kvItem(label, value) {
    return `<div><span>${esc(label)}</span><b>${value == null || value === "" ? "—" : value}</b></div>`;
  }
  function rememberScroll() { uiState.modalScroll = window.WMS_UI && WMS_UI.pageScrollY ? WMS_UI.pageScrollY() : (window.scrollY || 0); }
  function restoreScroll() { const y = uiState.modalScroll || 0; if (window.WMS_UI && WMS_UI.pageScrollTo) WMS_UI.pageScrollTo(y); else window.scrollTo(0, y); }
  function pageModals(extra) {
    return `${extra || ""}${uiState.discardOpen ? kit().confirmModal({ title: "放弃未保存内容", message: "当前填写内容尚未保存。关闭后这些修改将丢失，且无法恢复。", okText: "放弃修改", danger: true }) : ""}${uiState.confirm ? kit().confirmModal(uiState.confirm) : ""}`;
  }
  function closeForms() {
    uiState.view = ""; uiState.form = null; uiState.errors = {}; uiState.confirm = null;
    uiState.discardOpen = false; uiState.formSnap = ""; uiState.formStash = null;
    uiState.importText = ""; uiState.importPreview = null;
    document.body.classList.remove("modal-open");
  }
  function editableOpen() { return !!(uiState.form && uiState.form.kind !== "import"); }
  function detailOpen() { return !!uiState.view && !uiState.form; }
  function formDirty() {
    if (!uiState.formSnap || !(editableOpen() || (uiState.form && uiState.form.kind === "import"))) return false;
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
  function download(name, rows) {
    const csv = "\uFEFF" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    a.click();
  }
  function parseCsv(text) {
    return String(text || "").replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim()).map((line) => {
      const cells = [];
      let cur = "";
      let quoted = false;
      for (let i = 0; i < line.length; i += 1) {
        const ch = line[i];
        if (ch === '"') {
          if (quoted && line[i + 1] === '"') { cur += '"'; i += 1; }
          else quoted = !quoted;
        } else if ((ch === "," || ch === "\t") && !quoted) {
          cells.push(cur.trim());
          cur = "";
        } else cur += ch;
      }
      cells.push(cur.trim());
      return cells;
    });
  }
  function readFile(input, cb) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => cb(String(reader.result || ""));
    reader.readAsText(file);
  }
  function skuOpts(s) {
    return (s.products || []).map((p) => ({ value: p.sku, label: p.sku + " " + p.name }));
  }
  function whOpts(s) {
    return (s.warehouses || []).map((w) => ({ value: w.code, label: w.name + " " + w.code }));
  }
  function custOpts(s) {
    return (s.customers || []).map((c) => ({ value: c.code, label: c.code + " / " + c.name }));
  }
  function yn(v) { return v ? "是" : "否"; }
  function usedSku(s, sku) {
    return (s.inventory || []).some((r) => r.sku === sku) || (s.schemes || []).some((r) => r.sku === sku);
  }

  function ensure(s) {
    if (!s.barcodes) {
      s.barcodes = (s.products || []).map((p) => ({ sku: p.sku, name: p.name, barcode: "CS-" + p.sku, rule: "产品条码", status: "启用" }));
    }
    if (!s.matCategoryRows) {
      s.matCategoryRows = (s.matCategories || []).map((name, i) => ({
        code: "MC" + String(i + 1).padStart(2, "0"),
        name,
        status: "启用",
        remark: ""
      }));
    }
    if (!s.specialAttrs) {
      s.specialAttrs = (s.products || []).map((p) => {
        const dg = (s.dg || []).find((d) => d.sku === p.sku);
        return { sku: p.sku, name: p.name, dpp: p.dpp ? "需要" : "不需要", dg: dg && dg.un ? dg.un : "常规", attr: p.dpp ? "出库需校验" : "常规存储", mix: "允许", temp: "常温", status: "启用", remark: "" };
      });
    }
    (s.devices || []).forEach((d) => { if (!d.status) d.status = "启用"; });
    if (!(s.devices || []).some((d) => d.code === "CART-755-01")) {
      s.devices = (s.devices || []).concat([
        { code: "CART-755-01", kind: "拣货车", spec: "三层周转车", wh: "WH755", status: "启用" },
        { code: "CART-755-02", kind: "拣货车", spec: "笼车", wh: "WH755", status: "启用" },
        { code: "SCALE-049-01", kind: "电子秤", spec: "30kg", wh: "WH049", status: "启用" },
        { code: "PACK-001-01", kind: "打包台", spec: "标准打包台", wh: "WH001", status: "启用" }
      ]);
    }
    (s.combos || []).forEach((c) => { if (!c.status) c.status = "启用"; if (c.split == null) c.split = true; });
    (s.oemRules || []).forEach((r, i) => {
      if (!r.id) r.id = "OEM-" + String(i + 1).padStart(2, "0");
      if (!r.status) r.status = "启用";
    });
    (s.dg || []).forEach((d) => { if (!d.status) d.status = "启用"; });
    (s.products || []).forEach((p) => { if (!p.status) p.status = "启用"; });
    return s;
  }

  function specRows(s) {
    return (s.products || []).map((p) => {
      const m = (s.measurements || []).find((x) => x.sku === p.sku);
      return {
        sku: p.sku, name: p.name,
        l: m ? m.l : p.l, w: m ? m.w : p.w, h: m ? m.h : p.h, netG: m ? m.netG : p.netG,
        erpL: p.l, erpW: p.w, erpH: p.h, erpG: p.netG,
        over: m ? !!m.over : false, status: p.status || "启用"
      };
    });
  }

  const DEFS = {
    "WMS-1603": {
      object: "产品档案",
      placeholder: "SKU、商品名称",
      key: (r) => r.sku,
      search: (r) => r.sku + r.name + (r.chemistry || ""),
      rows: (s) => s.products || [],
      cols: [
        ["SKU", (r) => r.sku, "mono"], ["商品名称", (r) => r.name], ["化学体系", (r) => r.chemistry],
        ["电压", (r) => r.voltage, "num"], ["容量", (r) => r.mah, "num"], ["尺寸 mm", (r) => `${r.l}×${r.w}×${r.h}`],
        ["净重 g", (r) => r.netG, "num"], ["DPP", (r) => r.dpp ? "需要" : "不需要"], ["默认方案", (r) => r.scheme || "未配置"],
        ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "基础信息", fields: [
          { id: "sku", label: "SKU", req: true, lock: true, span: 2 },
          { id: "name", label: "商品名称", req: true, span: 2 },
          { id: "chemistry", label: "化学体系", type: "select", options: ["锂离子", "锂聚合物", "锂锰", "碱性", "镍氢"], req: true },
          { id: "oem", label: "CS标品/OEM", type: "select", options: ["CS标品", "OEM"] },
          { id: "dpp", label: "DPP", type: "select", options: ["需要", "不需要"] },
          { id: "scheme", label: "默认方案" }
        ] },
        { title: "电池参数", fields: [
          { id: "voltage", label: "电压", req: true }, { id: "mah", label: "容量 mAh", req: true }, { id: "wh", label: "能量 Wh" }
        ] },
        { title: "尺寸与重量", fields: [
          { id: "l", label: "长 mm", req: true }, { id: "w", label: "宽 mm", req: true }, { id: "h", label: "高 mm", req: true },
          { id: "netG", label: "净重 g", req: true }
        ] },
        { title: "其他", fields: [{ id: "status", label: "状态", type: "switch" }, { id: "remark", label: "备注", span: "all" }] }
      ],
      blank: () => ({ sku: "", name: "", chemistry: "锂离子", voltage: "", mah: "", wh: "", l: "", w: "", h: "", netG: "", dpp: true, oem: false, scheme: "", status: "启用", remark: "" }),
      toForm: (r) => Object.assign({}, r, { oem: r.oem ? "OEM" : "CS标品", dpp: r.dpp ? "需要" : "不需要", status: r.status || "启用" }),
      fromForm: (v, prev) => Object.assign({}, prev || {}, {
        sku: v.sku, name: v.name, chemistry: v.chemistry, voltage: Number(v.voltage), mah: Number(v.mah),
        wh: v.wh === "" ? Number(v.voltage) * Number(v.mah) / 1000 : Number(v.wh),
        l: Number(v.l), w: Number(v.w), h: Number(v.h), netG: Number(v.netG),
        dpp: v.dpp === "需要", oem: v.oem === "OEM", scheme: v.scheme, status: v.status, remark: v.remark
      }),
      save: (s, row, isNew) => {
        if (isNew && s.products.some((p) => p.sku === row.sku)) throw new Error("SKU 已存在");
        if (isNew) s.products.unshift(row);
        else Object.assign(s.products.find((p) => p.sku === row.sku), row);
      },
      blockRemove: (s, key) => {
        if (usedSku(s, key)) throw new Error("该产品已被库存或包装方案使用，不能删除");
      },
      remove: (s, key) => {
        s.products = s.products.filter((p) => p.sku !== key);
      },
      importHeaders: ["SKU", "商品名称", "化学体系", "电压", "容量mAh", "长", "宽", "高", "净重g", "DPP"],
      importSample: ["CS-NEW", "示例电池", "锂离子", "3.6", "3000", "18", "18", "65", "46", "需要"],
      importRow: (c) => ({ sku: c[0], name: c[1], chemistry: c[2] || "锂离子", voltage: Number(c[3]), mah: Number(c[4]), l: Number(c[5]), w: Number(c[6]), h: Number(c[7]), netG: Number(c[8]), dpp: c[9] !== "不需要", oem: false, scheme: "", status: "启用", wh: Number(c[3]) * Number(c[4]) / 1000 }),
      exportHeaders: ["SKU", "商品名称", "化学体系", "电压", "容量", "Wh", "长", "宽", "高", "净重", "DPP", "默认方案", "状态"],
      exportRow: (r) => [r.sku, r.name, r.chemistry, r.voltage, r.mah, r.wh, r.l, r.w, r.h, r.netG, r.dpp ? "需要" : "不需要", r.scheme || "", r.status || "启用"]
    },
    "WMS-0305": {
      object: "产品规格",
      placeholder: "SKU、商品名称",
      key: (r) => r.sku,
      search: (r) => r.sku + r.name,
      rows: specRows,
      cols: [
        ["SKU", (r) => r.sku, "mono"], ["商品名称", (r) => r.name],
        ["长 mm", (r) => r.l, "num"], ["宽 mm", (r) => r.w, "num"], ["高 mm", (r) => r.h, "num"],
        ["净重 g", (r) => r.netG, "num"], ["超差", (r) => r.over ? "是" : "否"], ["状态", (r) => r.status, "status"]
      ],
      sections: [
        { title: "产品", fields: [{ id: "sku", label: "SKU", type: "select", options: skuOpts, req: true, lock: true, span: 2 }, { id: "name", label: "商品名称", lock: true, span: 2 }] },
        { title: "实测尺寸与重量", fields: [
          { id: "l", label: "长 mm", req: true }, { id: "w", label: "宽 mm", req: true }, { id: "h", label: "高 mm", req: true }, { id: "netG", label: "净重 g", req: true }
        ] }
      ],
      blank: (s) => ({ sku: (s.products[0] || {}).sku || "", name: (s.products[0] || {}).name || "", l: "", w: "", h: "", netG: "" }),
      toForm: (r) => r,
      fromForm: (v, prev, s) => {
        const p = s.products.find((x) => x.sku === v.sku);
        if (!p) throw new Error("请选择已有产品");
        const l = Number(v.l), w = Number(v.w), h = Number(v.h), netG = Number(v.netG);
        if (!(l > 0 && w > 0 && h > 0 && netG > 0)) throw new Error("请填写有效的长宽高和净重");
        const over = [Math.abs(l - p.l) / p.l, Math.abs(w - p.w) / p.w, Math.abs(h - p.h) / p.h, Math.abs(netG - p.netG) / p.netG].some((d) => d > 0.05);
        return { sku: p.sku, name: p.name, l, w, h, netG, over, status: p.status || "启用" };
      },
      save: (s, row, isNew) => {
        const p = s.products.find((x) => x.sku === row.sku);
        Object.assign(p, { l: row.l, w: row.w, h: row.h, netG: row.netG });
        s.measurements = (s.measurements || []).filter((m) => m.sku !== row.sku);
        s.measurements.unshift({ sku: row.sku, l: row.l, w: row.w, h: row.h, netG: row.netG, over: row.over });
      },
      remove: (s, key) => {
        s.measurements = (s.measurements || []).filter((m) => m.sku !== key);
      },
      importHeaders: ["SKU", "长", "宽", "高", "净重g"],
      importSample: ["CS-18650-3000", "18.2", "18.1", "65.2", "46.5"],
      importRow: (c, s) => {
        const p = s.products.find((x) => x.sku === c[0]);
        if (!p) throw new Error("SKU 不存在");
        return DEFS["WMS-0305"].fromForm({ sku: c[0], l: c[1], w: c[2], h: c[3], netG: c[4] }, null, s);
      },
      exportHeaders: ["SKU", "商品名称", "长", "宽", "高", "净重", "超差"],
      exportRow: (r) => [r.sku, r.name, r.l, r.w, r.h, r.netG, r.over ? "是" : "否"]
    },
    "WMS-0307": {
      object: "组合品",
      placeholder: "组合编码、名称",
      key: (r) => r.id,
      search: (r) => r.id + r.name + (r.lines || []).map((l) => l.sku).join(""),
      rows: (s) => s.combos || [],
      cols: [
        ["组合编码", (r) => r.id, "mono"], ["名称", (r) => r.name],
        ["子件", (r) => (r.lines || []).map((l) => l.sku + "×" + l.qty).join("，")],
        ["拆解出库", (r) => yn(r.split !== false)], ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "基础信息", fields: [
          { id: "id", label: "组合编码", req: true, lock: true }, { id: "name", label: "组合名称", req: true, span: 2 },
          { id: "split", label: "拆解出库", type: "select", options: ["是", "否"] }, { id: "status", label: "状态", type: "switch" }
        ] },
        { title: "子件明细", fields: [
          { id: "sku1", label: "子件1 SKU", type: "select", options: skuOpts, req: true, span: 2 }, { id: "qty1", label: "子件1数量", req: true },
          { id: "sku2", label: "子件2 SKU", type: "select", options: (s) => [{ value: "", label: "不使用" }].concat(skuOpts(s)), span: 2 }, { id: "qty2", label: "子件2数量" }
        ] },
        { title: "其他", fields: [{ id: "remark", label: "备注", span: "all" }] }
      ],
      blank: (s) => ({ id: "", name: "", split: "是", status: "启用", sku1: (s.products[0] || {}).sku || "", qty1: "1", sku2: "", qty2: "", remark: "" }),
      toForm: (r) => ({
        id: r.id, name: r.name, split: r.split === false ? "否" : "是", status: r.status || "启用",
        sku1: (r.lines[0] || {}).sku || "", qty1: (r.lines[0] || {}).qty || "",
        sku2: (r.lines[1] || {}).sku || "", qty2: (r.lines[1] || {}).qty || "", remark: r.remark || ""
      }),
      fromForm: (v) => {
        const lines = [{ sku: v.sku1, qty: Number(v.qty1) }];
        if (v.sku2) lines.push({ sku: v.sku2, qty: Number(v.qty2 || 1) });
        if (!v.id) throw new Error("请填写组合编码");
        if (!v.name) throw new Error("请填写组合名称");
        if (!(lines[0].qty > 0)) throw new Error("请填写子件数量");
        return { id: v.id, name: v.name, lines, split: v.split !== "否", status: v.status, remark: v.remark };
      },
      save: (s, row, isNew) => {
        if (isNew && s.combos.some((c) => c.id === row.id)) throw new Error("组合编码已存在");
        if (isNew) s.combos.unshift(row);
        else Object.assign(s.combos.find((c) => c.id === row.id), row);
      },
      remove: (s, key) => { s.combos = s.combos.filter((c) => c.id !== key); },
      importHeaders: ["组合编码", "名称", "子件1", "数量1", "子件2", "数量2", "拆解出库"],
      importSample: ["KIT-NEW", "示例套装", "CS-18650-3000", "2", "", "", "是"],
      importRow: (c) => DEFS["WMS-0307"].fromForm({ id: c[0], name: c[1], sku1: c[2], qty1: c[3], sku2: c[4], qty2: c[5], split: c[6] || "是", status: "启用" }),
      exportHeaders: ["组合编码", "名称", "子件", "拆解出库", "状态"],
      exportRow: (r) => [r.id, r.name, (r.lines || []).map((l) => l.sku + "x" + l.qty).join(";"), yn(r.split !== false), r.status || "启用"]
    },
    "WMS-0308": {
      object: "产品条码",
      placeholder: "SKU、条码",
      key: (r) => r.sku,
      search: (r) => r.sku + r.name + r.barcode,
      rows: (s) => s.barcodes || [],
      cols: [
        ["SKU", (r) => r.sku, "mono"], ["产品名称", (r) => r.name], ["产品条码", (r) => r.barcode, "mono"],
        ["规则", (r) => r.rule], ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "条码信息", fields: [
          { id: "sku", label: "SKU", type: "select", options: skuOpts, req: true, lock: true, span: 2 },
          { id: "name", label: "产品名称", lock: true, span: 2 },
          { id: "barcode", label: "产品条码", req: true, span: 2 },
          { id: "rule", label: "规则", type: "select", options: ["产品条码", "客户条码", "箱码"] },
          { id: "status", label: "状态", type: "switch" }
        ] }
      ],
      blank: (s) => ({ sku: (s.products[0] || {}).sku || "", name: (s.products[0] || {}).name || "", barcode: "", rule: "产品条码", status: "启用" }),
      toForm: (r) => r,
      fromForm: (v, prev, s) => {
        const p = s.products.find((x) => x.sku === v.sku);
        if (!p) throw new Error("请选择产品");
        if (!v.barcode) throw new Error("请填写产品条码");
        return { sku: p.sku, name: p.name, barcode: v.barcode, rule: v.rule || "产品条码", status: v.status || "启用" };
      },
      save: (s, row, isNew) => {
        if (isNew && s.barcodes.some((b) => b.sku === row.sku)) throw new Error("该 SKU 已维护条码");
        if (s.barcodes.some((b) => b.barcode === row.barcode && b.sku !== row.sku)) throw new Error("产品条码已存在");
        if (isNew) s.barcodes.unshift(row);
        else Object.assign(s.barcodes.find((b) => b.sku === row.sku), row);
      },
      remove: (s, key) => { s.barcodes = s.barcodes.filter((b) => b.sku !== key); },
      importHeaders: ["SKU", "产品条码", "规则"],
      importSample: ["CS-18650-3000", "CS-18650-3000", "产品条码"],
      importRow: (c, s) => DEFS["WMS-0308"].fromForm({ sku: c[0], barcode: c[1], rule: c[2] || "产品条码", status: "启用" }, null, s),
      exportHeaders: ["SKU", "产品名称", "产品条码", "规则", "状态"],
      exportRow: (r) => [r.sku, r.name, r.barcode, r.rule, r.status || "启用"]
    },
    "WMS-2101": {
      object: "包材分类",
      placeholder: "分类编码、名称",
      key: (r) => r.code,
      search: (r) => r.code + r.name,
      rows: (s) => (s.matCategoryRows || []).map((r) => Object.assign({}, r, { count: (s.materials || []).filter((m) => m.category === r.name).length })),
      cols: [
        ["分类编码", (r) => r.code, "mono"], ["分类名称", (r) => r.name], ["包材数量", (r) => r.count, "num"],
        ["状态", (r) => r.status || "启用", "status"], ["备注", (r) => r.remark || "—"]
      ],
      sections: [
        { title: "分类信息", fields: [
          { id: "code", label: "分类编码", req: true, lock: true }, { id: "name", label: "分类名称", req: true, span: 2 },
          { id: "status", label: "状态", type: "switch" }, { id: "remark", label: "备注", span: "all" }
        ] }
      ],
      blank: () => ({ code: "", name: "", status: "启用", remark: "" }),
      toForm: (r) => r,
      fromForm: (v) => {
        if (!v.code) throw new Error("请填写分类编码");
        if (!v.name) throw new Error("请填写分类名称");
        return { code: v.code, name: v.name, status: v.status || "启用", remark: v.remark || "" };
      },
      save: (s, row, isNew, prev) => {
        if (isNew && s.matCategoryRows.some((c) => c.code === row.code)) throw new Error("分类编码已存在");
        if (s.matCategoryRows.some((c) => c.name === row.name && c.code !== row.code)) throw new Error("分类名称已存在");
        if (isNew) s.matCategoryRows.unshift(row);
        else {
          const cur = s.matCategoryRows.find((c) => c.code === row.code);
          if (prev && prev.name !== row.name) (s.materials || []).forEach((m) => { if (m.category === prev.name) m.category = row.name; });
          Object.assign(cur, row);
        }
        s.matCategories = s.matCategoryRows.filter((c) => c.status !== "停用").map((c) => c.name);
      },
      blockRemove: (s, key) => {
        const row = s.matCategoryRows.find((c) => c.code === key);
        if (row && (s.materials || []).some((m) => m.category === row.name)) throw new Error("分类下还有包材，不能删除");
      },
      remove: (s, key) => {
        s.matCategoryRows = s.matCategoryRows.filter((c) => c.code !== key);
        s.matCategories = s.matCategoryRows.filter((c) => c.status !== "停用").map((c) => c.name);
      },
      importHeaders: ["分类编码", "分类名称", "备注"],
      importSample: ["MC99", "示例分类", "导入示例"],
      importRow: (c) => DEFS["WMS-2101"].fromForm({ code: c[0], name: c[1], remark: c[2], status: "启用" }),
      exportHeaders: ["分类编码", "分类名称", "包材数量", "状态", "备注"],
      exportRow: (r) => [r.code, r.name, r.count, r.status || "启用", r.remark || ""]
    },
    "WMS-0306": {
      object: "贴标规则",
      placeholder: "客户、SKU、模板",
      key: (r) => r.id,
      search: (r) => (r.id || "") + r.customer + r.sku + r.template,
      rows: (s) => s.oemRules || [],
      cols: [
        ["规则编码", (r) => r.id, "mono"], ["客户", (r) => r.customer], ["SKU", (r) => r.sku, "mono"],
        ["标签模板", (r) => r.template], ["条码", (r) => r.barcode], ["允许 CS 露出", (r) => yn(r.showCs)],
        ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "适用对象", fields: [
          { id: "id", label: "规则编码", req: true, lock: true },
          { id: "customer", label: "客户", type: "select", options: (s) => [...new Set((s.customers || []).map((c) => c.name).concat((s.oemRules || []).map((r) => r.customer)))], req: true },
          { id: "sku", label: "SKU", type: "select", options: skuOpts, req: true, span: 2 }
        ] },
        { title: "贴标要求", fields: [
          { id: "template", label: "标签模板", req: true, span: 2 }, { id: "barcode", label: "条码规则", req: true },
          { id: "showCs", label: "允许 CS 品牌露出", type: "select", options: ["是", "否"] },
          { id: "packReq", label: "包装要求" }, { id: "status", label: "状态", type: "switch" }
        ] }
      ],
      blank: (s) => ({ id: "", customer: ((s.customers || [])[0] || {}).name || "EUFY", sku: (s.products[0] || {}).sku || "", template: "", barcode: "客户条码", showCs: "否", packReq: "", status: "启用" }),
      toForm: (r) => Object.assign({}, r, { showCs: r.showCs ? "是" : "否", status: r.status || "启用" }),
      fromForm: (v) => {
        if (!v.id) throw new Error("请填写规则编码");
        if (!v.template) throw new Error("请填写标签模板");
        return { id: v.id, customer: v.customer, sku: v.sku, template: v.template, barcode: v.barcode, showCs: v.showCs === "是", packReq: v.packReq || "", status: v.status || "启用" };
      },
      save: (s, row, isNew) => {
        if (isNew && s.oemRules.some((r) => r.id === row.id)) throw new Error("规则编码已存在");
        if (isNew) s.oemRules.unshift(row);
        else Object.assign(s.oemRules.find((r) => r.id === row.id), row);
      },
      remove: (s, key) => { s.oemRules = s.oemRules.filter((r) => r.id !== key); },
      importHeaders: ["规则编码", "客户", "SKU", "标签模板", "条码规则", "允许CS露出"],
      importSample: ["OEM-NEW", "EUFY", "CS-EFT822SL", "EUFY客户标", "客户条码", "否"],
      importRow: (c) => DEFS["WMS-0306"].fromForm({ id: c[0], customer: c[1], sku: c[2], template: c[3], barcode: c[4], showCs: c[5] || "否", status: "启用" }),
      exportHeaders: ["规则编码", "客户", "SKU", "标签模板", "条码", "允许CS露出", "状态"],
      exportRow: (r) => [r.id, r.customer, r.sku, r.template, r.barcode, yn(r.showCs), r.status || "启用"]
    },
    "WMS-0309": {
      object: "DG属性",
      placeholder: "SKU、UN号",
      key: (r) => r.sku,
      search: (r) => r.sku + (r.un || "") + (r.pi || ""),
      rows: (s) => s.dg || [],
      cols: [
        ["SKU", (r) => r.sku, "mono"], ["UN", (r) => r.un || "—"], ["包装说明", (r) => r.pi || "—"], ["Section", (r) => r.section || "—"],
        ["UN38.3", (r) => r.un383 || "—"], ["有效期", (r) => r.un383Exp || "—"], ["MSDS", (r) => r.msds || "—"],
        ["标签", (r) => r.label], ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "产品与分类", fields: [
          { id: "sku", label: "SKU", type: "select", options: skuOpts, req: true, lock: true, span: 2 },
          { id: "un", label: "UN号", type: "select", options: ["", "UN3480", "UN3481", "UN3090", "UN3091", "UN3496"] },
          { id: "pi", label: "包装说明" }, { id: "section", label: "Section", type: "select", options: ["", "IA", "IB", "II"] }
        ] },
        { title: "证书与标签", fields: [
          { id: "un383", label: "UN38.3编号" }, { id: "un383Exp", label: "有效期" },
          { id: "msds", label: "MSDS版本", span: 2 },
          { id: "label", label: "标签要求", type: "select", options: ["锂电池标", "第9类", "无"] },
          { id: "status", label: "状态", type: "switch" }
        ] }
      ],
      blank: (s) => ({ sku: (s.products[0] || {}).sku || "", un: "UN3480", pi: "PI965", section: "II", un383: "", un383Exp: "", msds: "", label: "锂电池标", status: "启用" }),
      toForm: (r) => r,
      fromForm: (v) => {
        if (!v.sku) throw new Error("请选择 SKU");
        return { sku: v.sku, un: v.un, pi: v.pi, section: v.section, un383: v.un383, un383Exp: v.un383Exp, msds: v.msds, label: v.label || "锂电池标", status: v.status || "启用" };
      },
      save: (s, row, isNew) => {
        if (isNew && s.dg.some((d) => d.sku === row.sku)) throw new Error("该SKU已维护 DG 属性");
        if (isNew) s.dg.unshift(row);
        else Object.assign(s.dg.find((d) => d.sku === row.sku), row);
      },
      remove: (s, key) => { s.dg = s.dg.filter((d) => d.sku !== key); },
      importHeaders: ["SKU", "UN号", "包装说明", "Section", "UN38.3", "有效期", "MSDS", "标签"],
      importSample: ["CS-18650-3000", "UN3480", "PI965", "IB", "UN38.3-NEW", "2027-12-31", "MSDS-NEW", "锂电池标"],
      importRow: (c) => DEFS["WMS-0309"].fromForm({ sku: c[0], un: c[1], pi: c[2], section: c[3], un383: c[4], un383Exp: c[5], msds: c[6], label: c[7], status: "启用" }),
      exportHeaders: ["SKU", "UN", "PI", "Section", "UN38.3", "有效期", "MSDS", "标签", "状态"],
      exportRow: (r) => [r.sku, r.un, r.pi, r.section, r.un383, r.un383Exp, r.msds, r.label, r.status || "启用"]
    },
    "WMS-2103": {
      object: "特殊仓储属性",
      placeholder: "SKU、名称",
      key: (r) => r.sku,
      search: (r) => r.sku + r.name + (r.attr || ""),
      rows: (s) => s.specialAttrs || [],
      cols: [
        ["SKU", (r) => r.sku, "mono"], ["名称", (r) => r.name], ["DPP", (r) => r.dpp], ["DG", (r) => r.dg],
        ["仓储属性", (r) => r.attr], ["混放", (r) => r.mix], ["温度", (r) => r.temp], ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "产品", fields: [
          { id: "sku", label: "SKU", type: "select", options: skuOpts, req: true, lock: true, span: 2 },
          { id: "name", label: "名称", lock: true, span: 2 }
        ] },
        { title: "仓储约束", fields: [
          { id: "dpp", label: "DPP", type: "select", options: ["需要", "不需要"] },
          { id: "dg", label: "DG属性" },
          { id: "attr", label: "默认仓属性", type: "select", options: ["常规存储", "出库需校验", "危险品隔离"] },
          { id: "mix", label: "混放", type: "select", options: ["允许", "禁止"] },
          { id: "temp", label: "温度要求" },
          { id: "status", label: "状态", type: "switch" },
          { id: "remark", label: "备注", span: "all" }
        ] }
      ],
      blank: (s) => ({ sku: (s.products[0] || {}).sku || "", name: (s.products[0] || {}).name || "", dpp: "需要", dg: "常规", attr: "常规存储", mix: "允许", temp: "常温", status: "启用", remark: "" }),
      toForm: (r) => r,
      fromForm: (v, prev, s) => {
        const p = s.products.find((x) => x.sku === v.sku);
        if (!p) throw new Error("请选择产品");
        return { sku: p.sku, name: p.name, dpp: v.dpp, dg: v.dg, attr: v.attr, mix: v.mix, temp: v.temp, status: v.status || "启用", remark: v.remark || "" };
      },
      save: (s, row, isNew) => {
        if (isNew && s.specialAttrs.some((r) => r.sku === row.sku)) throw new Error("该产品已维护特殊仓储属性");
        if (isNew) s.specialAttrs.unshift(row);
        else Object.assign(s.specialAttrs.find((r) => r.sku === row.sku), row);
      },
      remove: (s, key) => { s.specialAttrs = s.specialAttrs.filter((r) => r.sku !== key); },
      importHeaders: ["SKU", "DPP", "DG", "仓储属性", "混放", "温度"],
      importSample: ["CS-18650-3000", "需要", "UN3480", "出库需校验", "禁止", "常温"],
      importRow: (c, s) => DEFS["WMS-2103"].fromForm({ sku: c[0], dpp: c[1], dg: c[2], attr: c[3], mix: c[4], temp: c[5], status: "启用" }, null, s),
      exportHeaders: ["SKU", "名称", "DPP", "DG", "仓储属性", "混放", "温度", "状态"],
      exportRow: (r) => [r.sku, r.name, r.dpp, r.dg, r.attr, r.mix, r.temp, r.status || "启用"]
    },
    "WMS-0310": {
      object: "PDA设备",
      placeholder: "设备编码、规格",
      key: (r) => r.code,
      search: (r) => r.code + r.spec + (r.printer || "") + r.wh,
      extra: (s) => [...new Set((s.warehouses || []).map((w) => w.code))],
      extraLabel: "全部仓库",
      extraVal: (r) => r.wh,
      rows: (s) => (s.devices || []).filter((d) => d.kind === "PDA" || /PDA/.test(d.kind || "")),
      cols: [
        ["设备编码", (r) => r.code, "mono"], ["类型", (r) => r.kind], ["规格", (r) => r.spec],
        ["仓库", (r) => r.wh], ["打印机", (r) => r.printer || "—"], ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "设备信息", fields: [
          { id: "code", label: "设备编码", req: true, lock: true }, { id: "kind", label: "类型", type: "select", options: ["PDA"] },
          { id: "spec", label: "规格", req: true }, { id: "wh", label: "仓库", type: "select", options: whOpts, req: true },
          { id: "printer", label: "打印机" }, { id: "status", label: "状态", type: "switch" }
        ] }
      ],
      blank: (s) => ({ code: "", kind: "PDA", spec: "", wh: s.currentWh, printer: "", status: "启用" }),
      toForm: (r) => r,
      fromForm: (v) => {
        if (!v.code) throw new Error("请填写设备编码");
        if (!v.spec) throw new Error("请填写规格");
        return { code: v.code, kind: "PDA", spec: v.spec, wh: v.wh, printer: v.printer || "", status: v.status || "启用" };
      },
      save: (s, row, isNew) => {
        if (isNew && s.devices.some((d) => d.code === row.code)) throw new Error("设备编码已存在");
        if (isNew) s.devices.unshift(row);
        else Object.assign(s.devices.find((d) => d.code === row.code), row);
      },
      remove: (s, key) => { s.devices = s.devices.filter((d) => d.code !== key); },
      importHeaders: ["设备编码", "规格", "仓库", "打印机"],
      importSample: ["PDA-NEW", "斑马", "WH755", "PRN-LBL-01"],
      importRow: (c) => DEFS["WMS-0310"].fromForm({ code: c[0], spec: c[1], wh: c[2], printer: c[3], status: "启用" }),
      exportHeaders: ["设备编码", "类型", "规格", "仓库", "打印机", "状态"],
      exportRow: (r) => [r.code, r.kind, r.spec, r.wh, r.printer || "", r.status || "启用"]
    },
    "WMS-2104": {
      object: "作业设备",
      placeholder: "设备编码、类型",
      key: (r) => r.code,
      search: (r) => r.code + r.kind + r.spec,
      extra: (s) => [...new Set((s.warehouses || []).map((w) => w.code))],
      extraLabel: "全部仓库",
      extraVal: (r) => r.wh,
      rows: (s) => (s.devices || []).filter((d) => !(d.kind === "PDA" || /PDA/.test(d.kind || ""))),
      cols: [
        ["设备编码", (r) => r.code, "mono"], ["类型", (r) => r.kind], ["规格", (r) => r.spec],
        ["仓库", (r) => r.wh], ["状态", (r) => r.status || "启用", "status"]
      ],
      sections: [
        { title: "设备信息", fields: [
          { id: "code", label: "设备编码", req: true, lock: true },
          { id: "kind", label: "类型", type: "select", options: ["拣货车", "播种墙", "电子秤", "打包台"], req: true },
          { id: "spec", label: "规格", req: true },
          { id: "wh", label: "仓库", type: "select", options: whOpts, req: true },
          { id: "status", label: "状态", type: "switch" }
        ] }
      ],
      blank: (s) => ({ code: "", kind: "拣货车", spec: "", wh: s.currentWh, status: "启用" }),
      toForm: (r) => r,
      fromForm: (v) => {
        if (!v.code) throw new Error("请填写设备编码");
        if (!v.spec) throw new Error("请填写规格");
        return { code: v.code, kind: v.kind, spec: v.spec, wh: v.wh, status: v.status || "启用" };
      },
      save: (s, row, isNew) => {
        if (isNew && s.devices.some((d) => d.code === row.code)) throw new Error("设备编码已存在");
        if (isNew) s.devices.unshift(row);
        else Object.assign(s.devices.find((d) => d.code === row.code), row);
      },
      remove: (s, key) => { s.devices = s.devices.filter((d) => d.code !== key); },
      importHeaders: ["设备编码", "类型", "规格", "仓库"],
      importSample: ["CART-NEW", "拣货车", "12格", "WH755"],
      importRow: (c) => DEFS["WMS-2104"].fromForm({ code: c[0], kind: c[1], spec: c[2], wh: c[3], status: "启用" }),
      exportHeaders: ["设备编码", "类型", "规格", "仓库", "状态"],
      exportRow: (r) => [r.code, r.kind, r.spec, r.wh, r.status || "启用"]
    }
  };

  function hashId() {
    const h = location.hash || "";
    return h.indexOf("#/f/") === 0 ? h.slice(4) : "";
  }
  function defOf(id) { return DEFS[id]; }
  function fieldCount(def) {
    return (def.sections || []).reduce((n, sec) => n + (sec.fields || []).filter((f) => f.type !== "switch").length, 0);
  }
  function modalSize(def) {
    return kit().formSize ? kit().formSize(fieldCount(def)) : "form";
  }
  function optionsOf(field, s) {
    return typeof field.options === "function" ? field.options(s) : (field.options || []);
  }
  function readForm(def) {
    const data = {};
    (def.sections || []).forEach((sec) => {
      (sec.fields || []).forEach((f) => {
        data[f.id] = f.type === "switch" ? (kit().switchOn("bf_" + f.id) ? "启用" : "停用") : val("bf_" + f.id);
      });
    });
    return data;
  }
  function renderField(f, data, isNew, s) {
    const id = "bf_" + f.id;
    const extra = [f.lock && !isNew ? "disabled" : "", f.span === 2 ? "span-2" : "", f.span === "all" ? "span-all" : ""].filter(Boolean).join(" ");
    if (f.type === "switch") return kit().switchField(id, (data[f.id] || "启用") !== "停用");
    if (f.type === "select") return kit().select(id, f.label, data[f.id], optionsOf(f, s), f.req, extra);
    return kit().field(id, f.label, data[f.id], f.req, extra, uiState.errors);
  }
  function formModal(def, s) {
    const editing = uiState.form && uiState.form.kind === "form" ? uiState.form : null;
    if (!editing) return "";
    const body = `<div class="form-grid">${def.sections.map((sec) => `<div class="section-title">${esc(sec.title)}</div>${sec.fields.map((f) => renderField(f, editing.data, editing.isNew, s)).join("")}`).join("")}</div>`;
    return kit().modal({
      maskId: "appModalMask", size: modalSize(def), kind: "form",
      title: (editing.isNew ? "新增" : "编辑") + def.object,
      body,
      footer: `<button type="button" class="btn secondary" id="baseCancel">取消</button><button type="button" class="btn" id="baseSave">保存</button>`
    });
  }
  function detailModal(def, row) {
    if (!row) return "";
    return kit().modal({
      maskId: "appModalMask", size: "detail", kind: "detail", title: def.object + "详情",
      body: `<div class="kv-grid">${def.cols.map((col) => kvItem(col[0], col[2] === "status" ? statusTag(col[1](row)) : esc(col[1](row)))).join("")}</div>`,
      footer: `<button type="button" class="btn secondary" id="baseClose">关闭</button><button type="button" class="btn" id="baseDetailEdit">编辑</button>`
    });
  }
  function importModal(def) {
    if (!(uiState.form && uiState.form.kind === "import")) return "";
    const preview = uiState.importPreview;
    const previewHtml = preview ? `<div class="kv-grid"><div><span>总行数</span><b>${preview.total}</b></div><div><span>可导入</span><b>${preview.ok}</b></div><div><span>失败</span><b>${preview.fail}</b></div></div>
      ${preview.fails.length ? `<div class="table-wrap"><table><thead><tr><th>行号</th><th>原因</th></tr></thead><tbody>${preview.fails.map((f) => `<tr><td class="num">${f.row}</td><td>${esc(f.reason)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">校验通过，确认后写入。</p>`}` : "";
    return kit().modal({
      maskId: "appModalMask", size: "import", kind: "import", title: "导入" + def.object,
      body: `<div class="modal-section"><h3>下载导入模板</h3><p class="muted">列为：${esc(def.importHeaders.join("、"))}。</p><button class="btn secondary" type="button" id="baseTpl">下载模板</button></div>
        <div class="modal-section"><h3>文件上传</h3><input id="baseFile" type="file" accept=".csv,.txt" /><textarea id="baseImportText" class="full" rows="5">${esc(uiState.importText)}</textarea></div>
        <div class="modal-section"><h3>校验预览</h3>${previewHtml || `<p class="muted">上传或粘贴 CSV 后先校验，确认后再导入。</p>`}</div>
        <div class="modal-section"><h3>导入规则</h3><ul class="muted"><li>先校验再写入。</li><li>编码重复或必填缺失的行会提示原因。</li><li>失败行不影响其他已通过的数据。</li></ul></div>`,
      footer: `<button type="button" class="btn secondary" id="baseCancel">取消</button><button type="button" class="btn secondary" id="basePreview">校验预览</button><button type="button" class="btn" id="baseImportGo">确认导入</button>`
    });
  }
  function filtered(id, s) {
    const def = defOf(id);
    const q = (uiState.q[id] || "").toLowerCase();
    const extra = uiState.extra[id] || "";
    return def.rows(s).filter((r) => {
      if (q && !(def.search(r) || "").toLowerCase().includes(q)) return false;
      if (extra && def.extraVal && def.extraVal(r) !== extra) return false;
      return true;
    });
  }
  function page(id) {
    return function () {
      const s = ensure(state());
      const def = defOf(id);
      const list = filtered(id, s);
      const info = pageSlice(list, uiState.page[id] || 1);
      uiState.page[id] = info.page;
      const view = uiState.view ? list.find((r) => String(def.key(r)) === String(uiState.view)) || def.rows(s).find((r) => String(def.key(r)) === String(uiState.view)) : null;
      const extras = def.extra ? def.extra(s) : [];
      const rows = info.rows.map((r) => `<tr>${def.cols.map((col) => {
        const v = col[1](r);
        const cls = col[2] === "num" ? "num" : (col[2] === "mono" ? "mono" : "");
        return `<td class="${cls}">${col[2] === "status" ? statusTag(v) : esc(v == null || v === "" ? "—" : v)}</td>`;
      }).join("")}<td>${kit().ops([
        linkBtn("详情", `data-bview="${esc(def.key(r))}"`),
        linkBtn("编辑", `data-bedit="${esc(def.key(r))}"`),
        linkBtn("删除", `data-bdel="${esc(def.key(r))}"`, true)
      ])}</td></tr>`);
      return ui().layout(titleOf(id), "", `<div class="list-card">
        <div class="filters"><input id="baseQ" placeholder="${esc(def.placeholder)}" value="${esc(uiState.q[id] || "")}" />
          ${extras.length ? `<select id="baseExtra"><option value="">${esc(def.extraLabel || "全部")}</option>${extras.map((x) => `<option ${uiState.extra[id] === x ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>` : ""}
          <button type="button" class="btn" id="baseFilter">查询</button><button type="button" class="btn secondary" id="baseReset">重置</button></div>
        <div class="toolbar list-actions"><button type="button" class="btn secondary" id="baseExport">导出</button><button type="button" class="btn secondary" id="baseImport">导入</button><button type="button" class="btn" id="baseNew">新增</button></div>
        <div class="table-wrap"><table><thead><tr>${def.cols.map((c) => `<th>${c[0]}</th>`).join("")}<th>操作</th></tr></thead>
        <tbody>${rows.join("") || `<tr><td colspan="${def.cols.length + 1}">${ui().emptyHtml("没有记录", "调整筛选条件或新增。")}</td></tr>`}</tbody></table></div>
        ${pager(info)}</div>${pageModals(formModal(def, s) || importModal(def) || detailModal(def, view))}`);
    };
  }

  function previewImport(def, s) {
    const matrix = parseCsv(val("baseImportText") || uiState.importText);
    if (matrix.length < 2) throw new Error("导入文件没有数据行");
    const fails = [];
    const okRows = [];
    matrix.slice(1).forEach((c, i) => {
      try { okRows.push(def.importRow(c, s)); }
      catch (err) { fails.push({ row: i + 2, reason: err.message }); }
    });
    return { total: matrix.length - 1, ok: okRows.length, fail: fails.length, fails, okRows };
  }

  function bind(ctx) {
    const id = hashId();
    const def = defOf(id);
    if (!def) return;
    const rerender = () => ctx.render();
    const click = (elId, fn) => { const el = document.getElementById(elId); if (el) el.onclick = fn; };
    const s = ensure(state());
    click("baseFilter", () => { uiState.q[id] = val("baseQ"); uiState.extra[id] = val("baseExtra"); uiState.page[id] = 1; rerender(); });
    click("baseReset", () => { uiState.q[id] = ""; uiState.extra[id] = ""; uiState.page[id] = 1; rerender(); });
    document.querySelectorAll("[data-bpage]").forEach((btn) => {
      btn.onclick = () => { uiState.page[id] = (uiState.page[id] || 1) + Number(btn.dataset.bpage); rerender(); };
    });
    click("baseNew", () => { rememberScroll(); closeForms(); uiState.form = { kind: "form", isNew: true, data: def.toForm(def.blank(s)) }; rerender(); });
    document.querySelectorAll("[data-bview]").forEach((btn) => { btn.onclick = () => { rememberScroll(); closeForms(); uiState.view = btn.dataset.bview; rerender(); }; });
    document.querySelectorAll("[data-bedit]").forEach((btn) => {
      btn.onclick = () => {
        rememberScroll(); closeForms();
        const row = def.rows(ensure(state())).find((r) => String(def.key(r)) === btn.dataset.bedit);
        uiState.form = { kind: "form", isNew: false, data: def.toForm(Object.assign({}, row)), origin: Object.assign({}, row) };
        rerender();
      };
    });
    click("baseDetailEdit", () => {
      const row = def.rows(ensure(state())).find((r) => String(def.key(r)) === String(uiState.view));
      closeForms();
      uiState.form = { kind: "form", isNew: false, data: def.toForm(Object.assign({}, row)), origin: Object.assign({}, row) };
      rerender();
    });
    click("baseSave", () => ctx.run(() => {
      const form = readForm(def);
      const row = def.fromForm(form, uiState.form.origin, ensure(state()));
      def.save(ensure(state()), row, uiState.form.isNew, uiState.form.origin);
      closeForms();
    }, def.object + "已保存"));
    document.querySelectorAll("[data-bdel]").forEach((btn) => {
      btn.onclick = () => {
        rememberScroll();
        try {
          if (def.blockRemove) def.blockRemove(ensure(state()), btn.dataset.bdel);
        } catch (err) { ctx.fail(err.message); return; }
        uiState.confirm = { title: "确认删除", message: "删除" + def.object + " " + btn.dataset.bdel + " 后不可恢复。确认删除吗？", okText: "删除", danger: true, key: btn.dataset.bdel };
        rerender();
      };
    });
    click("baseExport", () => download(def.object + ".csv", [def.exportHeaders].concat(filtered(id, ensure(state())).map(def.exportRow))));
    click("baseImport", () => { rememberScroll(); closeForms(); uiState.form = { kind: "import" }; rerender(); });
    click("baseTpl", () => download(def.object + "导入模板.csv", [def.importHeaders, def.importSample]));
    const file = document.getElementById("baseFile");
    if (file) file.onchange = () => readFile(file, (text) => { uiState.importText = text; uiState.importPreview = null; rerender(); });
    click("basePreview", () => {
      try { uiState.importText = val("baseImportText") || uiState.importText; uiState.importPreview = previewImport(def, ensure(state())); rerender(); }
      catch (err) { ctx.fail(err.message); }
    });
    click("baseImportGo", () => ctx.run(() => {
      const preview = previewImport(def, ensure(state()));
      preview.okRows.forEach((row) => {
        const exists = def.rows(ensure(state())).some((r) => String(def.key(r)) === String(def.key(row)));
        def.save(ensure(state()), row, !exists, exists ? row : null);
      });
      if (preview.fail) throw new Error("成功 " + preview.ok + "，失败 " + preview.fail + "：" + preview.fails.map((f) => "第" + f.row + "行 " + f.reason).join("；"));
      closeForms();
    }, def.object + "导入完成"));
    click("baseCancel", () => requestClose(rerender));
    click("baseClose", () => { closeForms(); rerender(); restoreScroll(); });
    const confirmNo = document.querySelector("[data-confirm-no]");
    const confirmYes = document.querySelector("[data-confirm-yes]");
    if (confirmNo) confirmNo.onclick = () => { uiState.discardOpen = false; uiState.confirm = null; rerender(); };
    if (confirmYes) confirmYes.onclick = () => {
      if (uiState.discardOpen) { closeForms(); rerender(); restoreScroll(); return; }
      const key = uiState.confirm && uiState.confirm.key;
      uiState.confirm = null;
      if (!key) { rerender(); return; }
      ctx.run(() => { def.remove(ensure(state()), key); closeForms(); }, "已删除");
      restoreScroll();
    };
    const skuSel = document.getElementById("bf_sku");
    if (skuSel && document.getElementById("bf_name") && document.getElementById("bf_name").readOnly) {
      skuSel.onchange = () => {
        const p = state().products.find((x) => x.sku === skuSel.value);
        if (p) document.getElementById("bf_name").value = p.name;
      };
    }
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
    window.WMS_BASE_MODAL_RENDER = ctx.render;
    if (!window.WMS_BASE_MODAL_ESC) {
      window.WMS_BASE_MODAL_ESC = true;
      document.addEventListener("keydown", (ev) => {
        if (ev.key !== "Escape") return;
        if (!defOf(hashId())) return;
        if (!document.querySelector(".modal-mask")) return;
        if (uiState.discardOpen || uiState.confirm) {
          uiState.discardOpen = false; uiState.confirm = null;
          if (window.WMS_BASE_MODAL_RENDER) window.WMS_BASE_MODAL_RENDER();
          return;
        }
        if (detailOpen()) {
          closeForms();
          if (window.WMS_BASE_MODAL_RENDER) window.WMS_BASE_MODAL_RENDER();
          restoreScroll();
          return;
        }
        requestClose(() => { if (window.WMS_BASE_MODAL_RENDER) window.WMS_BASE_MODAL_RENDER(); });
      });
    }
  }

  const pages = {};
  Object.keys(DEFS).forEach((id) => { pages["#/f/" + id] = page(id); });
  window.WMS_PAGES = Object.assign(window.WMS_PAGES || {}, pages);
  window.WMS_BASE_BIND = bind;
  window.WMS_BASE_RESET = closeForms;
})();
