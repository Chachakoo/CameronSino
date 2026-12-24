window.WMS_SEED = function seed() {
  const warehouses = [
    { code: "WH755", name: "深圳1仓", type: "成品", country: "CN", tz: "Asia/Shanghai", eu: false, pmc: true, address: "深圳市宝安区观澜鸿信工业区3栋4楼", contact: "郑主管", modules: "收货/IQC/贴标/出库" },
    { code: "WH756", name: "深圳2仓", type: "成品", country: "CN", tz: "Asia/Shanghai", eu: false, pmc: false, address: "深圳", contact: "林薇", modules: "存储/出库" },
    { code: "WH755M", name: "深圳物料仓", type: "物料", country: "CN", tz: "Asia/Shanghai", eu: false, pmc: false, address: "深圳", contact: "陈伟", modules: "包材" },
    { code: "WH755T", name: "深圳贴纸仓", type: "贴纸", country: "CN", tz: "Asia/Shanghai", eu: false, pmc: false, address: "深圳", contact: "李强", modules: "标签" },
    { code: "WH852", name: "香港仓", type: "成品", country: "HK", tz: "Asia/Hong_Kong", eu: false, pmc: false, address: "香港", contact: "王芳", modules: "存储/出库" },
    { code: "WH-PL", name: "波兰仓", type: "成品", country: "PL", tz: "Europe/Warsaw", eu: true, pmc: false, address: "待确认", contact: "待确认", modules: "存储/出库", provisionalCode: true },
    { code: "WH049", name: "德国仓", type: "成品", country: "DE", tz: "Europe/Berlin", eu: true, pmc: false, address: "德国", contact: "张敏", modules: "存储/出库" },
    { code: "WH001", name: "美国仓", type: "成品", country: "US", tz: "America/Los_Angeles", eu: false, pmc: false, address: "美国", contact: "Anna K.", modules: "存储/出库" }
  ];
  const zoneTypes = [
    ["RCV", "收货暂存区"], ["IQC", "IQC待检区"], ["STO", "存储区"], ["PCK", "拣货区"],
    ["LBL", "PMC贴标区"], ["PKG", "包装区"], ["SHP", "发货暂存区"], ["NG", "不良品区"],
    ["DG", "危险品隔离区"], ["RTN", "退货区"]
  ];
  const zones = [];
  const locations = [];
  warehouses.forEach((wh) => {
    zoneTypes.forEach(([code, name]) => {
      const zone = wh.code + "-" + code;
      zones.push({ code: zone, wh: wh.code, type: code, name });
      if (code === "STO" || code === "PCK") {
        ["01-A1", "01-A2", "160-F2"].forEach((cell, i) => {
          locations.push({
            code: wh.code + "-" + cell,
            wh: wh.code,
            zone,
            shelf: cell.split("-")[0],
            level: cell.split("-")[1][0],
            bin: cell.split("-")[1][1],
            type: code === "PCK" ? "散件位" : "整箱位",
            capacity: 20,
            pickSeq: i + 1
          });
        });
      } else {
        locations.push({
          code: wh.code + "-" + code + "-01",
          wh: wh.code,
          zone,
          shelf: code,
          level: "0",
          bin: "1",
          type: "暂存位",
          capacity: 200,
          pickSeq: 90
        });
      }
    });
  });
  const products = [
    { sku: "CS-18650-3000", name: "18650 锂离子电池", chemistry: "锂离子", voltage: 3.6, mah: 3000, wh: 10.8, l: 18, w: 18, h: 65, netG: 46, un: "UN3480", dpp: true, oem: false, scheme: "SCH-18650" },
    { sku: "CS-21700-5000", name: "21700 锂离子电池", chemistry: "锂离子", voltage: 3.6, mah: 5000, wh: 18, l: 21, w: 21, h: 70, netG: 70, un: "UN3480", dpp: true, oem: false, scheme: "SCH-21700" },
    { sku: "CS-EFT822SL", name: "门铃替换电池", chemistry: "锂离子", voltage: 3.7, mah: 5200, wh: 19.24, l: 65, w: 37, h: 19, netG: 160, un: "UN3480", dpp: true, oem: false, scheme: "" },
    { sku: "CS-AA-LR6", name: "碱性电池", chemistry: "碱性", voltage: 1.5, mah: 0, wh: 0, l: 14.5, w: 14.5, h: 50.5, netG: 23, un: "", dpp: false, oem: false, scheme: "SCH-AA" },
    { sku: "CS-T18V-5AH", name: "18V 工具电池", chemistry: "锂离子", voltage: 18, mah: 5000, wh: 90, l: 114, w: 76, h: 69, netG: 650, un: "UN3480", dpp: true, oem: true, scheme: "SCH-T18" }
  ];
  const dg = [
    { sku: "CS-18650-3000", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-18650", un383Exp: "2027-06-30", msds: "MSDS-18650-v3", label: "锂电池标" },
    { sku: "CS-21700-5000", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-21700", un383Exp: "2027-03-31", msds: "MSDS-21700-v2", label: "锂电池标" },
    { sku: "CS-EFT822SL", un: "UN3480", pi: "PI965", section: "II", un383: "", un383Exp: "", msds: "", label: "锂电池标" },
    { sku: "CS-T18V-5AH", un: "UN3480", pi: "PI965", section: "IA", un383: "UN38.3-T18", un383Exp: "2026-11-30", msds: "MSDS-T18-v1", label: "第9类" },
    { sku: "CS-AA-LR6", un: "", pi: "", section: "", un383: "不适用", un383Exp: "", msds: "MSDS-AA", label: "无" }
  ];
  const materials = [
    { code: "PB-C18", level: "L1", name: "18650产品彩盒", l: 24, w: 24, h: 72, tareG: 8, loadKg: 1, cell: "WH755M-01-A1" },
    { code: "PB-C21", level: "L1", name: "21700产品彩盒", l: 27, w: 27, h: 77, tareG: 10, loadKg: 1, cell: "WH755M-01-A1" },
    { code: "PB-T18V", level: "L1", name: "18V工具电池盒", l: 120, w: 82, h: 75, tareG: 60, loadKg: 2, cell: "WH755M-01-A2" },
    { code: "PB-DOOR", level: "L1", name: "门铃电池盒", l: 74, w: 46, h: 28, tareG: 18, loadKg: 1, cell: "WH755M-01-A2" },
    { code: "SB-50", level: "L2", name: "小包装盒(中)", l: 125, w: 125, h: 80, tareG: 80, loadKg: 5, cell: "WH755M-160-F2" },
    { code: "SB-20", level: "L2", name: "小包装盒(大)", l: 250, w: 170, h: 80, tareG: 150, loadKg: 8, cell: "WH755M-160-F2" },
    { code: "CT-A", level: "L3", name: "大外箱A 双瓦楞", l: 380, w: 260, h: 250, tareG: 800, loadKg: 25, cell: "WH755M-01-A1" },
    { code: "CT-B", level: "L3", name: "大外箱B 双瓦楞", l: 520, w: 360, h: 260, tareG: 1100, loadKg: 30, cell: "WH755M-01-A2" }
  ];
  const schemes = [
    { id: "SCH-18650", sku: "CS-18650-3000", channel: "默认", l1: "PB-C18", l2: "SB-50", n: 12, l3: "CT-A", m: 8, status: "已审核", version: 1 },
    { id: "SCH-21700", sku: "CS-21700-5000", channel: "默认", l1: "PB-C21", l2: "SB-50", n: 8, l3: "CT-A", m: 6, status: "已审核", version: 1 },
    { id: "SCH-AA", sku: "CS-AA-LR6", channel: "默认", l1: "PB-C18", l2: "SB-50", n: 20, l3: "CT-A", m: 10, status: "已审核", version: 1 },
    { id: "SCH-T18", sku: "CS-T18V-5AH", channel: "默认", l1: "PB-T18V", l2: "SB-20", n: 2, l3: "CT-B", m: 4, status: "待审核", version: 1 }
  ];
  const inventory = [
    { wh: "WH755", zone: "WH755-STO", cell: "WH755-01-A1", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "available", qty: 480 },
    { wh: "WH755", zone: "WH755-PCK", cell: "WH755-01-A2", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "locked", qty: 40 },
    { wh: "WH755", zone: "WH755-STO", cell: "WH755-160-F2", sku: "CS-21700-5000", batch: "DF-20261118-004", status: "available", qty: 120 },
    { wh: "WH755", zone: "WH755-STO", cell: "WH755-01-A2", sku: "CS-EFT822SL", batch: "YM-20261210-002", status: "frozen", qty: 16 },
    { wh: "WH049", zone: "WH049-STO", cell: "WH049-01-A1", sku: "CS-18650-3000", batch: "HL-20261002-009", status: "available", qty: 60 },
    { wh: "WH001", zone: "WH001-STO", cell: "WH001-01-A1", sku: "CS-21700-5000", batch: "DF-20260912-003", status: "available", qty: 36 }
  ];
  return {
    users: [
      { id: "u-recv", name: "陈收货", role: "收货员", wh: "WH755" },
      { id: "u-qc", name: "周质检", role: "QC", wh: "WH755" },
      { id: "u-put", name: "吴上架", role: "上架员", wh: "WH755" },
      { id: "u-mgr", name: "郑主管", role: "主管", wh: "WH755" }
    ],
    currentUserId: "u-mgr",
    currentWh: "WH755",
    warehouses, zones, locations, products, dg, materials, schemes, inventory,
    oemRules: [
      { customer: "EUFY", sku: "CS-EFT822SL", template: "EUFY客户标", barcode: "客户条码", showCs: false }
    ],
    barcodeRules: [
      { kind: "批次号", pattern: "供应商代码+入库日期+3位流水", example: "HL-20261223-001" },
      { kind: "库位码", pattern: "仓库编码-货架-层格", example: "WH755-160-F2" },
      { kind: "箱号", pattern: "WH+日期+流水", example: "WH755-20261223-0008" },
      { kind: "DPP码", pattern: "型号+码段流水", example: "CS18650-000128" }
    ],
    asns: [
      { id: "ASN-20261223-01", po: "PO-261223-18", supplier: "HL", wh: "WH755", eta: "2026-12-23", status: "待到货", cartons: 4, lines: [{ sku: "CS-18650-3000", qty: 200 }], sign: null, iqc: null, batch: null }
    ],
    adjustments: [],
    ledger: [
      { time: "2026-12-01T09:00:00Z", docType: "期初", docNo: "OPEN-WH755", sku: "CS-18650-3000", batch: "HL-20261201-001", cell: "WH755-01-A1", qty: 520, before: 0, after: 520, user: "系统", status: "available" }
    ],
    audit: [
      { time: "2026-12-23T01:00:00Z", user: "郑主管", terminal: "PC", action: "载入示例数据", target: "WMS", before: "", after: "phase1" }
    ],
    seq: 1
  };
};
