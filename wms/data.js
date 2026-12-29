window.WMS_SEED = function seed() {
  function img(code, fill) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="8" fill="${fill}"/><text x="48" y="52" text-anchor="middle" fill="#fff" font-size="11" font-family="sans-serif">${code}</text></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  const warehouses = [
    { code: "WH755", name: "深圳1仓", type: "综合仓", country: "CN", province: "广东", city: "深圳", address: "深圳市宝安区观澜鸿信工业区3栋4楼", zip: "518110", contact: "郑主管", phone: "0755-28001001", tz: "Asia/Shanghai", attr: "国内仓", pmc: true, defaultShip: true, status: "启用", remark: "国内默认发货仓，具备 PMC 贴标能力", eu: false, shipAddress: "深圳市宝安区观澜鸿信工业区3栋4楼", modules: "收货/IQC/上架/存储/贴标/拣货/出库/调拨/退货/盘点" },
    { code: "WH756", name: "深圳2仓", type: "成品仓", country: "CN", province: "广东", city: "深圳", address: "深圳市龙岗区坂田仓储园2号库", zip: "518129", contact: "林薇", phone: "0755-28001002", tz: "Asia/Shanghai", attr: "国内仓", pmc: false, defaultShip: false, status: "启用", remark: "成品存储与出库", eu: false, shipAddress: "深圳市龙岗区坂田仓储园2号库", modules: "收货/上架/存储/拣货/出库/调拨/盘点" },
    { code: "WH755M", name: "深圳物料仓", type: "物料仓", country: "CN", province: "广东", city: "深圳", address: "深圳市宝安区观澜物料仓1号库", zip: "518110", contact: "周物料", phone: "0755-28001003", tz: "Asia/Shanghai", attr: "国内仓", pmc: false, defaultShip: false, status: "启用", remark: "包材与物料存储", eu: false, shipAddress: "深圳市宝安区观澜物料仓1号库", modules: "收货/存储/出库/盘点" },
    { code: "WH755T", name: "深圳贴纸仓", type: "贴纸仓", country: "CN", province: "广东", city: "深圳", address: "深圳市宝安区观澜贴纸仓1号库", zip: "518110", contact: "孙贴纸", phone: "0755-28001004", tz: "Asia/Shanghai", attr: "国内仓", pmc: false, defaultShip: false, status: "启用", remark: "标签贴纸存储", eu: false, shipAddress: "深圳市宝安区观澜贴纸仓1号库", modules: "收货/存储/出库/盘点" },
    { code: "WH852", name: "香港仓", type: "海外仓", country: "HK", province: "香港", city: "葵涌", address: "香港葵涌货柜码头路18号", zip: "999077", contact: "王芳", phone: "852-21001001", tz: "Asia/Hong_Kong", attr: "海外仓", pmc: false, defaultShip: false, status: "启用", remark: "香港中转仓", eu: false, shipAddress: "香港葵涌货柜码头路18号", modules: "收货/上架/存储/拣货/出库/调拨/退货/盘点" },
    { code: "WH049", name: "德国仓", type: "海外仓", country: "DE", province: "北威州", city: "杜伊斯堡", address: "Duisburg Logistikpark 12", zip: "47051", contact: "张敏", phone: "+49-203-1001", tz: "Europe/Berlin", attr: "海外仓", pmc: false, defaultShip: true, status: "启用", remark: "欧洲仓，出库需 DPP 强校验", eu: true, shipAddress: "Duisburg Logistikpark 12", modules: "收货/上架/存储/拣货/出库/调拨/退货/盘点" },
    { code: "WH001", name: "美国仓", type: "海外仓", country: "US", province: "CA", city: "Ontario", address: "Ontario Logistics Center", zip: "91761", contact: "Anna K.", phone: "+1-909-1001", tz: "America/Los_Angeles", attr: "海外仓", pmc: false, defaultShip: false, status: "启用", remark: "美国西海岸仓", eu: false, shipAddress: "Ontario Logistics Center", modules: "收货/上架/存储/拣货/出库/调拨/退货/盘点" },
    { code: "WH048", name: "波兰仓", type: "海外仓", country: "PL", province: "Mazowieckie", city: "Warsaw", address: "Warsaw Logistics Park 8", zip: "00-001", contact: "Piotr Nowak", phone: "+48-22-1001", tz: "Europe/Warsaw", attr: "海外仓", pmc: false, defaultShip: false, status: "启用", remark: "欧盟仓，出库需 DPP 强校验", eu: true, shipAddress: "Warsaw Logistics Park 8", modules: "收货/上架/存储/拣货/出库/调拨/退货/盘点" }
  ];
  const zonePlan = [
    ["RCV", "收货区", "RCV", false, false, "常温", "常规"],
    ["IQC", "待检区", "IQC", false, false, "常温", "常规"],
    ["STO", "存储区", "STO", true, true, "15-25℃", "40-60%"],
    ["PCK", "拣货区", "PCK", true, true, "常温", "常规"],
    ["SHP", "发货暂存区", "SHP", true, true, "常温", "常规"]
  ];
  const extraZones = {
    WH755: [["LBL", "贴标区", "LBL"], ["PKG", "包装区", "PKG"], ["NG", "不良品区", "NG"], ["DG", "危险品隔离区", "DG"], ["RTN", "退货区", "RTN"]],
    WH049: [["DG", "危险品隔离区", "DG"]],
    WH048: [["DG", "危险品隔离区", "DG"]]
  };
  const zoneTypeName = { RCV: "收货区", IQC: "待检区", STO: "存储区", PCK: "拣货区", SHP: "发货暂存区", LBL: "贴标区", PKG: "包装区", NG: "不良品区", DG: "危险品隔离区", RTN: "退货区" };
  const zones = [];
  const locations = [];
  function pushLoc(wh, zone, spec) {
    locations.push({
      code: spec.code, name: spec.name || spec.code, wh, zone: zone.code,
      type: spec.type, shelf: spec.shelf, level: spec.level, bin: spec.bin,
      capacity: spec.capacity, unit: spec.unit, maxKg: spec.maxKg, pickSeq: spec.pickSeq,
      mixSku: spec.mixSku, mixBatch: spec.mixBatch, status: spec.status || "启用",
      locType: spec.type, usage: zone.type === "PCK" ? "拣货库位" : zone.type === "STO" ? "存储库位" : "暂存库位"
    });
  }
  warehouses.forEach((wh) => {
    const list = zonePlan.concat((extraZones[wh.code] || []).map(([code, name, type]) => [code, name, type, type === "DG" ? false : true, type === "DG" ? false : true, type === "DG" ? "隔离" : "常温", "常规"]));
    list.forEach(([code, name, type, mixSku, mixBatch, temp, humidity]) => {
      const zone = {
        code: wh.code + "-" + code, name, wh: wh.code, type, typeName: zoneTypeName[type] || name,
        desc: name + "，归属" + wh.name, mixSku, mixBatch, temp, humidity,
        status: "启用", remark: ""
      };
      zones.push(zone);
      if (code === "STO") {
        [["01-A1", "01", "A", "1", "整箱位", 40, "箱"], ["01-A2", "01", "A", "2", "整箱位", 40, "箱"], ["01-B1", "01", "B", "1", "整箱位", 40, "箱"], ["02-A1", "02", "A", "1", "托盘位", 8, "托盘"], ["160-F2", "160", "F", "2", "整箱位", 24, "箱"]].forEach((row, i) => {
          pushLoc(wh.code, zone, { code: wh.code + "-" + row[0], name: row[0], type: row[4], shelf: row[1], level: row[2], bin: row[3], capacity: row[5], unit: row[6], maxKg: 800, pickSeq: i + 1, mixSku: true, mixBatch: true });
        });
      } else if (code === "PCK") {
        [["P-01-A1", "P01", "A", "1"], ["P-01-A2", "P01", "A", "2"], ["P-01-B1", "P01", "B", "1"], ["P-02-A1", "P02", "A", "1"], ["P-02-A2", "P02", "A", "2"]].forEach((row, i) => {
          pushLoc(wh.code, zone, { code: wh.code + "-" + row[0], name: row[0], type: "散件位", shelf: row[1], level: row[2], bin: row[3], capacity: 20, unit: "件", maxKg: 200, pickSeq: i + 1, mixSku: true, mixBatch: false });
        });
      } else {
        [1, 2, 3, 4, 5].forEach((n) => {
          pushLoc(wh.code, zone, { code: wh.code + "-" + code + "-0" + n, name: name + n, type: code === "STO" ? "整箱位" : "地堆位", shelf: code, level: "0", bin: String(n), capacity: 200, unit: "件", maxKg: 1000, pickSeq: 80 + n, mixSku: code !== "DG", mixBatch: code !== "DG" });
        });
      }
    });
  });
  const products = [
    { sku: "CS-18650-3000", name: "18650 锂离子电池", chemistry: "锂离子", voltage: 3.6, mah: 3000, wh: 10.8, l: 18, w: 18, h: 65, netG: 46, un: "UN3480", dpp: true, oem: false, scheme: "SCH-18650" },
    { sku: "CS-21700-5000", name: "21700 锂离子电池", chemistry: "锂离子", voltage: 3.6, mah: 5000, wh: 18, l: 21, w: 21, h: 70, netG: 70, un: "UN3480", dpp: true, oem: false, scheme: "SCH-21700" },
    { sku: "CS-EFT822SL", name: "门铃替换电池", chemistry: "锂离子", voltage: 3.7, mah: 5200, wh: 19.24, l: 65, w: 37, h: 19, netG: 160, un: "UN3480", dpp: true, oem: false, scheme: "SCH-DOOR" },
    { sku: "CS-AA-LR6", name: "碱性电池", chemistry: "碱性", voltage: 1.5, mah: 0, wh: 0, l: 14.5, w: 14.5, h: 50.5, netG: 23, un: "", dpp: false, oem: false, scheme: "SCH-AA" },
    { sku: "CS-T18V-5AH", name: "18V 工具电池", chemistry: "锂离子", voltage: 18, mah: 5000, wh: 90, l: 114, w: 76, h: 69, netG: 650, un: "UN3480", dpp: true, oem: true, scheme: "SCH-T18" },
    { sku: "CS-18650-2600", name: "18650 2600mAh", chemistry: "锂离子", voltage: 3.6, mah: 2600, wh: 9.36, l: 18, w: 18, h: 65, netG: 44, un: "UN3480", dpp: true, oem: false, scheme: "SCH-18650-2600" },
    { sku: "CS-21700-4000", name: "21700 4000mAh", chemistry: "锂离子", voltage: 3.6, mah: 4000, wh: 14.4, l: 21, w: 21, h: 70, netG: 68, un: "UN3480", dpp: true, oem: false, scheme: "SCH-21700-4000" },
    { sku: "CS-AAA-LR03", name: "AAA 碱性电池", chemistry: "碱性", voltage: 1.5, mah: 0, wh: 0, l: 10.5, w: 10.5, h: 44.5, netG: 12, un: "", dpp: false, oem: false, scheme: "SCH-AAA" },
    { sku: "CS-CR123A", name: "CR123A 锂锰电池", chemistry: "锂锰", voltage: 3, mah: 1500, wh: 4.5, l: 17, w: 17, h: 34.5, netG: 17, un: "UN3090", dpp: true, oem: false, scheme: "SCH-CR123" },
    { sku: "CS-14500", name: "14500 锂离子电池", chemistry: "锂离子", voltage: 3.7, mah: 800, wh: 2.96, l: 14, w: 14, h: 50, netG: 20, un: "UN3480", dpp: true, oem: false, scheme: "SCH-14500" },
    { sku: "CS-26650", name: "26650 锂离子电池", chemistry: "锂离子", voltage: 3.2, mah: 5000, wh: 16, l: 26, w: 26, h: 65, netG: 90, un: "UN3480", dpp: true, oem: false, scheme: "SCH-26650" }
  ];
  const dg = [
    { sku: "CS-18650-3000", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-18650", un383Exp: "2027-06-30", msds: "MSDS-18650-v3", label: "锂电池标" },
    { sku: "CS-21700-5000", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-21700", un383Exp: "2027-03-31", msds: "MSDS-21700-v2", label: "锂电池标" },
    { sku: "CS-EFT822SL", un: "UN3480", pi: "PI965", section: "II", un383: "", un383Exp: "", msds: "", label: "锂电池标" },
    { sku: "CS-T18V-5AH", un: "UN3480", pi: "PI965", section: "IA", un383: "UN38.3-T18", un383Exp: "2026-11-30", msds: "MSDS-T18-v1", label: "第9类" },
    { sku: "CS-AA-LR6", un: "", pi: "", section: "", un383: "不适用", un383Exp: "", msds: "MSDS-AA", label: "无" },
    { sku: "CS-18650-2600", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-18650B", un383Exp: "2027-08-31", msds: "MSDS-18650B", label: "锂电池标" },
    { sku: "CS-21700-4000", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-21700B", un383Exp: "2027-05-31", msds: "MSDS-21700B", label: "锂电池标" },
    { sku: "CS-AAA-LR03", un: "", pi: "", section: "", un383: "不适用", un383Exp: "", msds: "MSDS-AAA", label: "无" },
    { sku: "CS-CR123A", un: "UN3090", pi: "PI968", section: "IB", un383: "UN38.3-CR123", un383Exp: "2027-01-31", msds: "MSDS-CR123", label: "锂电池标" },
    { sku: "CS-14500", un: "UN3480", pi: "PI965", section: "II", un383: "UN38.3-14500", un383Exp: "2027-04-30", msds: "MSDS-14500", label: "锂电池标" },
    { sku: "CS-26650", un: "UN3480", pi: "PI965", section: "IB", un383: "UN38.3-26650", un383Exp: "2027-09-30", msds: "MSDS-26650", label: "锂电池标" }
  ];
  function mat(row) {
    return Object.assign({
      spec: row.name, desc: row.name, status: "启用", remark: "",
      inL: row.l, inW: row.w, inH: row.h,
      outL: row.l + 4, outW: row.w + 4, outH: row.h + 4,
      tareG: row.tareG, loadKg: row.loadKg, material: row.material || "纸质",
      recycle: true, ppwr: "可回收纸包装", oem: false, customer: "",
      price: row.price || 1.2, unit: "个", supplier: "示例包材供应商",
      image: img(row.code, row.color || "#1c4a3c"), cell: row.cell || "WH755-01-A1",
      history: [{ time: "2026-12-01T09:00:00Z", user: "系统", action: "初始化", note: "载入示例包材" }]
    }, row, { l: row.l, w: row.w, h: row.h });
  }
  const materials = [
    mat({ code: "LN-C18", level: "L0", category: "内衬/胶盘", name: "18650胶盘", l: 80, w: 80, h: 20, tareG: 12, loadKg: 1, material: "PET", color: "#3d6b5a" }),
    mat({ code: "LN-C21", level: "L0", category: "内衬/胶盘", name: "21700胶盘", l: 90, w: 90, h: 22, tareG: 14, loadKg: 1, material: "PET", color: "#3d6b5a" }),
    mat({ code: "LN-AA", level: "L0", category: "内衬/胶盘", name: "AA内衬", l: 70, w: 50, h: 16, tareG: 6, loadKg: 0.5, material: "纸浆", color: "#3d6b5a" }),
    mat({ code: "LN-OLD", level: "L0", category: "内衬/胶盘", name: "旧版通用胶盘", l: 60, w: 60, h: 18, tareG: 10, loadKg: 0.8, status: "停用", remark: "已停用，用于演示关联校验", color: "#5c6b65" }),
    mat({ code: "PB-C18", level: "L1", category: "产品包装盒", name: "18650产品彩盒", l: 24, w: 24, h: 72, tareG: 8, loadKg: 1, color: "#1c4a3c" }),
    mat({ code: "PB-C18-4", level: "L1", category: "产品包装盒", name: "18650四粒彩盒", l: 78, w: 42, h: 72, tareG: 16, loadKg: 1.2, color: "#1c4a3c" }),
    mat({ code: "PB-C21", level: "L1", category: "产品包装盒", name: "21700产品彩盒", l: 27, w: 27, h: 77, tareG: 10, loadKg: 1, color: "#1c4a3c" }),
    mat({ code: "PB-T18V", level: "L1", category: "产品包装盒", name: "18V工具电池盒", l: 120, w: 82, h: 75, tareG: 60, loadKg: 2, color: "#1c4a3c" }),
    mat({ code: "PB-DOOR", level: "L1", category: "产品包装盒", name: "门铃电池盒", l: 74, w: 46, h: 28, tareG: 18, loadKg: 1, color: "#1c4a3c" }),
    mat({ code: "PB-AA", level: "L1", category: "产品包装盒", name: "AA产品盒", l: 20, w: 20, h: 56, tareG: 6, loadKg: 0.6, color: "#1c4a3c" }),
    mat({ code: "PB-AAA", level: "L1", category: "产品包装盒", name: "AAA产品盒", l: 16, w: 16, h: 50, tareG: 5, loadKg: 0.4, color: "#1c4a3c" }),
    mat({ code: "PB-CR123", level: "L1", category: "产品包装盒", name: "CR123A产品盒", l: 22, w: 22, h: 40, tareG: 6, loadKg: 0.5, color: "#1c4a3c" }),
    mat({ code: "PB-14500", level: "L1", category: "产品包装盒", name: "14500产品盒", l: 18, w: 18, h: 56, tareG: 6, loadKg: 0.5, color: "#1c4a3c" }),
    mat({ code: "PB-26650", level: "L1", category: "产品包装盒", name: "26650产品盒", l: 32, w: 32, h: 72, tareG: 12, loadKg: 1.2, color: "#1c4a3c" }),
    mat({ code: "PB-OEM-EUFY", level: "L1", category: "产品包装盒", name: "EUFY门铃OEM盒", l: 76, w: 48, h: 30, tareG: 20, loadKg: 1, oem: true, customer: "EUFY", color: "#14543f" }),
    mat({ code: "SB-50", level: "L2", category: "小包装盒", name: "小包装盒(中)", l: 125, w: 125, h: 80, tareG: 80, loadKg: 5, cell: "WH755-160-F2", color: "#0f6a4c" }),
    mat({ code: "SB-20", level: "L2", category: "小包装盒", name: "小包装盒(大)", l: 250, w: 170, h: 80, tareG: 150, loadKg: 8, cell: "WH755-160-F2", color: "#0f6a4c" }),
    mat({ code: "SB-80", level: "L2", category: "小包装盒", name: "小包装盒(加长)", l: 180, w: 130, h: 90, tareG: 110, loadKg: 6, cell: "WH755-160-F2", color: "#0f6a4c" }),
    mat({ code: "SB-OEM", level: "L2", category: "小包装盒", name: "OEM小包装盒", l: 160, w: 120, h: 70, tareG: 90, loadKg: 5, oem: true, customer: "EUFY", color: "#0f6a4c" }),
    mat({ code: "CT-A", level: "L3", category: "大外箱", name: "大外箱A 双瓦楞", l: 380, w: 260, h: 250, tareG: 800, loadKg: 25, color: "#10261f" }),
    mat({ code: "CT-B", level: "L3", category: "大外箱", name: "大外箱B 双瓦楞", l: 520, w: 360, h: 260, tareG: 1100, loadKg: 30, color: "#10261f" }),
    mat({ code: "CT-C", level: "L3", category: "大外箱", name: "大外箱C 加强型", l: 450, w: 300, h: 280, tareG: 980, loadKg: 28, color: "#10261f" }),
    mat({ code: "CT-FBA", level: "L3", category: "大外箱", name: "FBA标准外箱", l: 400, w: 280, h: 240, tareG: 860, loadKg: 23, color: "#10261f" })
  ];
  function scheme(row) {
    return Object.assign({
      name: row.id, customer: "通用", channel: "默认", type: "标准包装", version: 1,
      isDefault: true, status: "已生效", remark: "", liner: "",
      qtyA: 1, n: 12, m: 8, submitter: "郑主管", submitTime: "2026-12-10T02:00:00Z",
      reviewer: "郑主管", reviewTime: "2026-12-10T03:00:00Z", reviewResult: "通过", reviewNote: "示例生效方案",
      versions: [{ version: 1, time: "2026-12-10T03:00:00Z", user: "郑主管", note: "初始版本", snapshot: null }]
    }, row);
  }
  const schemes = [
    scheme({ id: "SCH-18650", sku: "CS-18650-3000", l1: "PB-C18", l2: "SB-50", n: 12, l3: "CT-A", m: 8, qtyA: 1, liner: "LN-C18" }),
    scheme({ id: "SCH-18650-B2B", sku: "CS-18650-3000", name: "18650 B2B 四粒装", customer: "Nordic Cell", channel: "B2B", type: "OEM包装", isDefault: false, l1: "PB-C18-4", l2: "SB-80", n: 5, l3: "CT-A", m: 4, qtyA: 4, liner: "LN-C18" }),
    scheme({ id: "SCH-21700", sku: "CS-21700-5000", l1: "PB-C21", l2: "SB-50", n: 8, l3: "CT-A", m: 6, qtyA: 1 }),
    scheme({ id: "SCH-DOOR", sku: "CS-EFT822SL", l1: "PB-DOOR", l2: "SB-50", n: 6, l3: "CT-A", m: 4, qtyA: 1 }),
    scheme({ id: "SCH-DOOR-OEM", sku: "CS-EFT822SL", name: "门铃 EUFY OEM", customer: "EUFY", channel: "B2D", type: "OEM包装", isDefault: false, status: "待审核", reviewer: "", reviewTime: "", reviewResult: "", reviewNote: "", l1: "PB-OEM-EUFY", l2: "SB-OEM", n: 4, l3: "CT-C", m: 4, qtyA: 1 }),
    scheme({ id: "SCH-AA", sku: "CS-AA-LR6", l1: "PB-AA", l2: "SB-50", n: 20, l3: "CT-A", m: 10, qtyA: 1, liner: "LN-AA" }),
    scheme({ id: "SCH-T18", sku: "CS-T18V-5AH", status: "待审核", isDefault: false, reviewer: "", reviewTime: "", reviewResult: "", reviewNote: "", l1: "PB-T18V", l2: "SB-20", n: 2, l3: "CT-B", m: 4, qtyA: 1 }),
    scheme({ id: "SCH-18650-2600", sku: "CS-18650-2600", l1: "PB-C18", l2: "SB-50", n: 12, l3: "CT-A", m: 8, qtyA: 1, liner: "LN-C18" }),
    scheme({ id: "SCH-21700-4000", sku: "CS-21700-4000", l1: "PB-C21", l2: "SB-50", n: 8, l3: "CT-A", m: 6, qtyA: 1, liner: "LN-C21" }),
    scheme({ id: "SCH-AAA", sku: "CS-AAA-LR03", l1: "PB-AAA", l2: "SB-50", n: 24, l3: "CT-A", m: 8, qtyA: 1 }),
    scheme({ id: "SCH-CR123", sku: "CS-CR123A", l1: "PB-CR123", l2: "SB-50", n: 16, l3: "CT-A", m: 6, qtyA: 1 }),
    scheme({ id: "SCH-14500", sku: "CS-14500", l1: "PB-14500", l2: "SB-50", n: 16, l3: "CT-A", m: 8, qtyA: 1 }),
    scheme({ id: "SCH-26650", sku: "CS-26650", status: "草稿", isDefault: false, submitter: "", submitTime: "", reviewer: "", reviewTime: "", reviewResult: "", reviewNote: "", l1: "PB-26650", l2: "SB-80", n: 6, l3: "CT-C", m: 4, qtyA: 1 }),
    scheme({ id: "SCH-18650-FBA", sku: "CS-18650-3000", name: "18650 FBA", customer: "Amazon", channel: "FBA", isDefault: false, l1: "PB-C18", l2: "SB-50", n: 10, l3: "CT-FBA", m: 6, qtyA: 1 })
  ];
  schemes.forEach((s) => { s.versions[0].snapshot = JSON.parse(JSON.stringify({ id: s.id, sku: s.sku, l1: s.l1, l2: s.l2, l3: s.l3, qtyA: s.qtyA, n: s.n, m: s.m, status: s.status })); });
  const inventory = [
    { wh: "WH755", zone: "WH755-STO", cell: "WH755-01-A1", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "available", qty: 480 },
    { wh: "WH755", zone: "WH755-PCK", cell: "WH755-P-01-A1", sku: "CS-18650-3000", batch: "HL-20261201-001", status: "locked", qty: 40 },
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
    whTypes: ["综合仓", "成品仓", "物料仓", "贴纸仓", "海外仓"],
    whModules: ["收货", "IQC", "上架", "存储", "贴标", "拣货", "出库", "调拨", "退货", "盘点"],
    zoneTypes: ["收货区", "待检区", "存储区", "OEM存储区", "拣货区", "贴标区", "包装区", "发货暂存区", "不良品区", "退货区", "危险品隔离区"],
    locTypes: ["整箱位", "散件位", "托盘位", "地堆位"],
    matCategories: ["内衬/胶盘", "产品包装盒", "小包装盒", "大外箱"],
    oemRules: [
      { customer: "EUFY", sku: "CS-EFT822SL", template: "EUFY客户标", barcode: "客户条码", showCs: false }
    ],
    barcodeRules: [
      { kind: "批次号", pattern: "供应商代码+入库日期+3位流水", example: "HL-20261223-001" },
      { kind: "库位码", pattern: "仓库编码-货架-层格", example: "WH755-160-F2" },
      { kind: "箱号", pattern: "WH+日期+流水", example: "WH755-20261223-0008" },
      { kind: "DPP码", pattern: "SKU+码段流水", example: "CS18650-000128" }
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
