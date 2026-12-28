(function () {
  const baseSeed = window.WMS_SEED;
  window.WMS_SEED = function seed() {
    const state = baseSeed();
    state.users.push(
      { id: "u-pick", name: "刘拣货", role: "拣货员", wh: "WH755" },
      { id: "u-pack", name: "黄打包", role: "打包员", wh: "WH755" },
      { id: "u-lbl", name: "孙贴标", role: "贴标员", wh: "WH755" }
    );
    state.lang = "zh";
    state.measurements = [];
    state.combos = [
      { id: "KIT-18650-2", name: "18650 双支装", lines: [{ sku: "CS-18650-3000", qty: 2 }] }
    ];
    state.devices = [
      { code: "CART-01", kind: "拣货车", spec: "12 格", wh: "WH755" },
      { code: "WALL-01", kind: "播种墙", spec: "4 层 × 6 列", wh: "WH755" },
      { code: "PDA-07", kind: "PDA", spec: "斑马", wh: "WH755", printer: "PRN-LBL-01" }
    ];
    state.materialStock = [
      { code: "PB-C18", wh: "WH755", qty: 860, safety: 200 },
      { code: "SB-50", wh: "WH755", qty: 140, safety: 80 },
      { code: "CT-A", wh: "WH755", qty: 36, safety: 20 },
      { code: "LBL-CS", wh: "WH755", qty: 500, safety: 120 },
      { code: "LBL-DPP", wh: "WH755", qty: 500, safety: 120 }
    ];
    state.materialIssues = [];
    state.cartons = [
      { id: "CTN-WH755-0001", wh: "WH755", cell: "WH755-01-A1", sku: "CS-18650-3000", qty: 96, scheme: "SCH-18650", status: "在库" }
    ];
    state.safety = [
      { wh: "WH755", sku: "CS-18650-3000", min: 300 },
      { wh: "WH049", sku: "CS-18650-3000", min: 80 },
      { wh: "WH001", sku: "CS-21700-5000", min: 40 }
    ];
    state.counts = [];
    state.moves = [];
    state.labelOrders = [
      { id: "MOCN-261223-02", sourceSku: "CS-21700-5000", targetSku: "CS-21700-5000", qty: 8, label: "OEM标", status: "待接收", due: "2026-12-27", bound: [], customer: "EUFY" },
      { id: "MOCN-261223-01", sourceSku: "CS-18650-3000", targetSku: "CS-18650-3000", qty: 24, label: "CS标", status: "待备料", due: "2026-12-26", bound: [] }
    ];
    state.dppCodes = [
      { code: "CS18650-000101", sku: "CS-18650-3000", batch: "HL-20261002-009", status: "已绑定", wh: "WH049", order: "", segment: "SEG-2610-01" },
      { code: "CS18650-000102", sku: "CS-18650-3000", batch: "HL-20261002-009", status: "已绑定", wh: "WH049", order: "", segment: "SEG-2610-01" },
      { code: "CS18650-000103", sku: "CS-18650-3000", batch: "HL-20261002-009", status: "已绑定", wh: "WH049", order: "", segment: "SEG-2610-01" },
      { code: "CS18650-000104", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "已绑定", wh: "WH755", order: "", segment: "SEG-2612-01" },
      { code: "CS18650-000105", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "已绑定", wh: "WH755", order: "", segment: "SEG-2612-01" },
      { code: "CS18650-000106", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "已绑定", wh: "WH755", order: "", segment: "SEG-2612-01" },
      { code: "CS18650-000107", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "已绑定", wh: "WH755", order: "", segment: "SEG-2612-01" },
      { code: "CS18650-000201", sku: "CS-18650-3000", batch: "HL-20261220-003", status: "已打印", wh: "WH755", order: "", segment: "SEG-2612-02" },
      { code: "CS18650-000202", sku: "CS-18650-3000", batch: "HL-20261220-003", status: "未使用", wh: "WH755", order: "", segment: "SEG-2612-02" },
      { code: "CS21700-000301", sku: "CS-21700-5000", batch: "HL-20261118-002", status: "已出库", wh: "WH049", order: "B2D-3973454", segment: "SEG-2611-01" }
    ];
    state.dppSegments = [
      { id: "SEG-2610-01", sku: "CS-18650-3000", start: "CS18650-000101", end: "CS18650-000103", qty: 3, status: "已绑定", applicant: "张敏", time: "2026-10-02 09:12", wh: "WH049" },
      { id: "SEG-2611-01", sku: "CS-21700-5000", start: "CS21700-000301", end: "CS21700-000301", qty: 1, status: "已出库", applicant: "张敏", time: "2026-11-18 14:08", wh: "WH049" },
      { id: "SEG-2612-01", sku: "CS-18650-3000", start: "CS18650-000104", end: "CS18650-000107", qty: 4, status: "已绑定", applicant: "林晓", time: "2026-12-01 11:20", wh: "WH755" },
      { id: "SEG-2612-02", sku: "CS-18650-3000", start: "CS18650-000201", end: "CS18650-000202", qty: 2, status: "进行中", applicant: "Anna K.", time: "2026-12-20 16:40", wh: "WH755" }
    ];
    state.dppIntercepts = [
      { id: "CK-261223-01", order: "B2D-3973454", dest: "PL", eu: true, need: 1, scanned: 0, status: "待处理", wh: "WH049", time: "2026-12-23 10:36" },
      { id: "CK-261223-02", order: "B2B-CS0511-01", dest: "DE", eu: true, need: 96, scanned: 0, status: "待处理", wh: "WH755", time: "2026-12-23 09:18" },
      { id: "CK-261220-01", order: "B2D-3973401", dest: "DE", eu: true, need: 2, scanned: 2, status: "已通过", wh: "WH049", time: "2026-12-20 15:02" }
    ];
    state.dppBinds = [
      { code: "CS21700-000301", order: "B2D-3973454", customer: "EU Shop", dest: "PL", time: "2026-12-20 15:08", wh: "WH049", sku: "CS-21700-5000" }
    ];
    state.dppEvents = [
      { code: "CS18650-000088", event: "退货", status: "退回", time: "2026-12-18 11:04", wh: "WH049", synced: "已回写" },
      { code: "CS18650-000076", event: "报废", status: "报废", time: "2026-12-16 16:22", wh: "WH755", synced: "待重试" }
    ];
    state.dppTasks = [
      { id: "RP-261223-01", wh: "WH049", sku: "CS-18650-3000", stock: 60, done: 3, status: "进行中", time: "2026-12-23 09:00" },
      { id: "RP-261223-02", wh: "WH048", sku: "CS-21700-5000", stock: 24, done: 0, status: "待打印", time: "2026-12-23 09:10" },
      { id: "RP-261220-01", wh: "WH049", sku: "CS-21700-5000", stock: 18, done: 18, status: "已完成", time: "2026-12-20 13:40" }
    ];
    state.dppLogs = [
      { page: "WMS-1201", time: "2026-12-23 10:50", event: "DPP系统建型号档案", doc: "SEG-2612-02", result: "成功", cost: "309 ms" },
      { page: "WMS-1201", time: "2026-12-23 10:43", event: "WMS申请码段", doc: "SEG-2612-02", result: "成功", cost: "102 ms" },
      { page: "WMS-1201", time: "2026-12-23 10:36", event: "打印", doc: "SEG-2612-02", result: "失败·已入重试队列", cost: "211 ms" },
      { page: "WMS-1202", time: "2026-12-23 10:50", event: "复核扫码", doc: "B2D-3973454", result: "成功", cost: "211 ms" },
      { page: "WMS-1202", time: "2026-12-23 10:36", event: "通过/拦截", doc: "B2D-3973454", result: "失败·已入重试队列", cost: "391 ms" },
      { page: "WMS-1204", time: "2026-12-18 11:04", event: "退货/报废", doc: "CS18650-000088", result: "成功", cost: "214 ms" },
      { page: "WMS-1204", time: "2026-12-16 16:22", event: "回写DPP状态", doc: "CS18650-000076", result: "失败·已入重试队列", cost: "309 ms" }
    ];
    state.fgIns = [];
    state.prodOuts = [];
    state.wall = { id: "WALL-01", slots: [] };
    state.transferDiffs = [];
    state.b2b = [
      { id: "B2B-CS0511-01", so: "CS0511", customer: "Nordic Cell", dest: "DE", wh: "WH755", sku: "CS-18650-3000", qty: 96, status: "待拣货", needLabel: false, eu: true }
    ];
    state.b2d = [
      { id: "B2D-3973453", so: "3973453", customer: "陈先生", dest: "CN", wh: "WH755", sku: "CS-18650-3000", qty: 2, status: "待组波", urgent: false },
      { id: "B2D-3973454", so: "3973454", customer: "EU Shop", dest: "PL", wh: "WH049", sku: "CS-18650-3000", qty: 1, status: "待复核", urgent: true }
    ];
    state.waves = [];
    state.fba = [
      { id: "FBA-DE-1008", shipment: "FBA15DE1008", fc: "DTM2", fnsku: "X0018650", sku: "CS-18650-3000", qty: 48, wh: "WH755", status: "待贴标" }
    ];
    state.transfers = [
      { id: "TR-261223-01", from: "WH755", to: "WH049", sku: "CS-18650-3000", qty: 48, status: "待出库", node: "待出库", cartons: [] }
    ];
    state.returns = [];
    state.otherIns = [];
    state.defects = [
      { id: "NG-261210-01", sku: "CS-EFT822SL", batch: "YM-20261210-002", qty: 16, type: "冻结待判", status: "待处理" }
    ];
    state.supplierReturns = [];
    state.exceptions = [
      { id: "EX-261223-01", type: "DG校验失败", ref: "CS-T18V-5AH", status: "待处理", note: "UN38.3 已过期" }
    ];
    state.cancels = [
      { id: "CAN-261223-01", order: "B2D-3973453", status: "待判定", result: "" }
    ];
    state.evidence = [];
    state.messages = [
      { time: "2026-12-23T02:00:00Z", channel: "站内信", title: "安全库存预警", body: "德国仓 CS-18650-3000 可用 60，低于 80" }
    ];
    state.ifaceLogs = [
      { time: "2026-12-23T01:10:00Z", system: "ERP", direction: "下发", doc: "PO-261223-18", status: "示例成功", payload: "采购单审核后生成 ASN-20261223-01" },
      { time: "2026-12-23T01:20:00Z", system: "PMC", direction: "下发", doc: "MOCN-261223-01", status: "示例成功", payload: "贴标工单 24 块" },
      { time: "2026-12-23T01:30:00Z", system: "DPP", direction: "下发", doc: "码段 CS18650-000101", status: "示例成功", payload: "德国仓存量补码示例" }
    ];
    state.migration = { status: "待对账", rows: [
      { item: "仓库", old: 8, next: 5, note: "按当前示例维护深圳1仓、深圳2仓、香港仓、美国仓、德国仓" },
      { item: "库存行", old: 18264, next: 18264, note: "示例对账，未连接生产库" },
      { item: "产品SKU", old: 20000, next: 20000, note: "示例对账" }
    ]};
    state.printJobs = [];
    state.otherStockReady = true;
    return state;
  };
})();
