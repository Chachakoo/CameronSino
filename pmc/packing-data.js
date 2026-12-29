(function () {
  const KEY = "pmc-packing-v1";

  const BOX_SIZES = [
    { materialNo: "ZX-0004", dimension: "22*16*12cm", weight: "0.18" },
    { materialNo: "ZX-0008", dimension: "30*22*16cm", weight: "0.26" },
    { materialNo: "ZX-0012", dimension: "36*25*18cm", weight: "0.34" }
  ];
  const CTN_SIZES = [
    { materialNo: "CTN-383424", dimension: "38*34*24cm", weight: "0.56" },
    { materialNo: "CTN-362523", dimension: "36*25*23cm", weight: "0.42" },
    { materialNo: "CTN-453528", dimension: "45*35*28cm", weight: "0.72" }
  ];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function nowText() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
  function today() { return nowText().slice(0, 10); }

  function product( partial ) {
    const qty = Number(partial.quantity || 0);
    const packed = Number(partial.packingQuantity || 0);
    return Object.assign({
      id: partial.id,
      serialNumber: partial.serialNumber,
      itemNo: "",
      backCover: "",
      customerSku: "",
      customerBarcode: "",
      categoryName: "",
      quantity: qty,
      packingQuantity: packed,
      unPackingQuantity: Math.max(0, qty - packed),
      productionNumber: "",
      boxSet: "",
      boxSizeMaxQty: "",
      boxNumber: [],
      cartonNumber: [],
      remark: "",
      weight: 80,
      schedulingDetailId: partial.id
    }, partial, {
      quantity: qty,
      packingQuantity: packed,
      unPackingQuantity: Math.max(0, qty - packed)
    });
  }

  function seed() {
    const lists = [
      {
        id: "PL-3752",
        packingNumber: "PLCN375226122834",
        customerNo: "3752",
        packFrom: "WH755",
        shipFrom: "WH755",
        packingState: "待装箱",
        productionNumber: "MOCN3752261234",
        originalNumber: "CS0139/3752/0058",
        productionQuantity: 1,
        createTime: "2026-12-28 15:43:20",
        shipmentType: "By Air",
        shipment: "DHL",
        shippingCompany: "TIS Company, LLC",
        shippingContact: "Olga Roslyakova",
        shippingAddress: "2, building 32, Electrodnaya street, 105120 Moskva, Russia",
        shippingTel: "9166068068",
        shippingEmail: "roslyakova@act-print.ru",
        shippingRemark: "",
        products: [
          product({ id: "P3752-2", serialNumber: 2, itemNo: "CS-AMS349MD", backCover: "(免贴)", categoryName: "Medical", quantity: 2, packingQuantity: 0, productionNumber: "MOCN3752261234", boxSet: "4", boxSizeMaxQty: "15", customerBarcode: "3752-AMS349" }),
          product({ id: "P3752-6", serialNumber: 6, itemNo: "CS-NTSPSL", categoryName: "Game Console", quantity: 14, packingQuantity: 0, productionNumber: "MOCN3752261234", boxSet: "10", boxSizeMaxQty: "50", customerBarcode: "3752-NTSPSL" }),
          product({ id: "P3752-7", serialNumber: 7, itemNo: "CS-AMS349MD", backCover: "(免贴)", categoryName: "Medical", quantity: 10, packingQuantity: 0, productionNumber: "MOCN3752261234", boxSet: "4", boxSizeMaxQty: "15", customerBarcode: "3752-AMS349" })
        ],
        boxes: [],
        cartons: []
      },
      {
        id: "PL-2286",
        packingNumber: "PLCN228626121812",
        customerNo: "2286",
        packFrom: "WH755",
        shipFrom: "WH755",
        packingState: "装箱进行中",
        productionNumber: "MOCN2286261212",
        originalNumber: "CS0197/2286/0067",
        productionQuantity: 1,
        createTime: "2026-12-11 16:07:18",
        shipmentType: "By Land",
        shipment: "SF",
        shippingCompany: "Cameron Sino HK",
        shippingContact: "Wong",
        shippingAddress: "Kwai Chung, Hong Kong",
        shippingTel: "852-21001001",
        shippingEmail: "hk@example.com",
        shippingRemark: "外箱贴客户唛头",
        products: [
          product({ id: "P2286-1", serialNumber: 1, itemNo: "CS-GME250MD", backCover: "(免贴)", categoryName: "Medical", quantity: 3, packingQuantity: 0, productionNumber: "MOCN2286261212", boxSet: "2", boxSizeMaxQty: "4" }),
          product({ id: "P2286-2", serialNumber: 2, itemNo: "CS-DRN500MD", backCover: "(免贴)", categoryName: "Medical", quantity: 1, packingQuantity: 0, productionNumber: "MOCN2286261212" }),
          product({ id: "P2286-3", serialNumber: 3, itemNo: "CS-GEB200MD", categoryName: "Medical", quantity: 10, packingQuantity: 10, productionNumber: "MOCN2286261212", cartonNumber: ["CTN01"] })
        ],
        boxes: [],
        cartons: [{
          id: "CTN-2286-1",
          cartonNumber: "CTN01",
          cartonSize: "36*25*23cm",
          weight: "0.00",
          remark: "",
          boxRemark: "",
          orderRemark: "",
          qcState: false,
          quantity: 10,
          materialNo: "CTN-362523",
          items: [{ itemNo: "CS-GEB200MD", customerSku: "", quantity: 10, remark: "", printType: "CS型号", schedulingDetailId: "P2286-3" }],
          boxes: []
        }]
      },
      {
        id: "PL-1843",
        packingNumber: "PLCN184326121712",
        customerNo: "1843",
        packFrom: "WH755",
        shipFrom: "WH001",
        packingState: "装箱进行中",
        productionNumber: "MOCN1843261212",
        originalNumber: "CS0152/1843/1842",
        productionQuantity: 1,
        createTime: "2026-12-17 10:20:00",
        shipmentType: "Sea",
        shipment: "COSCO",
        shippingCompany: "US Fulfillment Inc",
        shippingContact: "Anna K.",
        shippingAddress: "Ontario Logistics Center, CA",
        shippingTel: "+1-909-1001",
        shippingEmail: "us@example.com",
        shippingRemark: "先装内箱再入外箱",
        products: [
          product({ id: "P1843-1", serialNumber: 1, itemNo: "CS-BAT001", categoryName: "Battery", quantity: 40, packingQuantity: 24, productionNumber: "MOCN1843261212", boxSet: "4", boxSizeMaxQty: "12", boxNumber: ["BOX01", "BOX02"], cartonNumber: ["CTN01"] }),
          product({ id: "P1843-2", serialNumber: 2, itemNo: "CS-BAT002", categoryName: "Battery", quantity: 20, packingQuantity: 0, productionNumber: "MOCN1843261212", boxSet: "2", boxSizeMaxQty: "10" })
        ],
        boxes: [
          {
            id: "BOX-1843-1", caseNumber: "BOX01", cartonSize: "22*16*12cm", cartonType: "BOX", quantity: 12,
            itemInfo: "CS-BAT001 x12", weight: "1.20", createTime: "2026-12-18 09:10:00", creator: "梁文婷",
            qcState: true, boxRemark: "", orderRemark: "", materialNo: "ZX-0004",
            items: [{ itemNo: "CS-BAT001", customerSku: "", quantity: 12, remark: "", printType: "CS型号", schedulingDetailId: "P1843-1" }]
          },
          {
            id: "BOX-1843-2", caseNumber: "BOX02", cartonSize: "22*16*12cm", cartonType: "BOX", quantity: 12,
            itemInfo: "CS-BAT001 x12", weight: "1.18", createTime: "2026-12-18 09:16:00", creator: "梁文婷",
            qcState: false, boxRemark: "", orderRemark: "", materialNo: "ZX-0004",
            items: [{ itemNo: "CS-BAT001", customerSku: "", quantity: 12, remark: "", printType: "CS型号", schedulingDetailId: "P1843-1" }]
          }
        ],
        cartons: [{
          id: "CTN-1843-1", cartonNumber: "CTN01", cartonSize: "38*34*24cm", weight: "3.10",
          remark: "", boxRemark: "", orderRemark: "", qcState: false, quantity: 24, materialNo: "CTN-383424",
          items: [],
          boxes: ["BOX01", "BOX02"]
        }]
      },
      {
        id: "PL-4400",
        packingNumber: "PLCN4400261215102",
        customerNo: "4400",
        packFrom: "WH755",
        shipFrom: "WH755",
        packingState: "全部已装箱",
        productionNumber: "MOCN4400261186",
        originalNumber: "CS0988/4400/0406",
        productionQuantity: 1,
        createTime: "2026-12-11 17:24:38",
        shipmentType: "By Air",
        shipment: "UPS",
        shippingCompany: "HS001 Warehouse",
        shippingContact: "Chen",
        shippingAddress: "Shenzhen WH755",
        shippingTel: "0755-28001001",
        shippingEmail: "wh755@example.com",
        shippingRemark: "",
        products: [
          product({ id: "P4400-1", serialNumber: 1, itemNo: "CS-RMT750SL", categoryName: "GPS, Navigator", quantity: 50, packingQuantity: 50, productionNumber: "MOCN4400261186", boxSet: "5", boxSizeMaxQty: "12", cartonNumber: ["CTN01"] })
        ],
        boxes: [],
        cartons: [{
          id: "CTN-4400-1", cartonNumber: "CTN01", cartonSize: "36*25*23cm", weight: "4.30",
          remark: "", boxRemark: "", orderRemark: "", qcState: true, quantity: 50, materialNo: "CTN-362523",
          items: [{ itemNo: "CS-RMT750SL", customerSku: "", quantity: 50, remark: "", printType: "CS型号", schedulingDetailId: "P4400-1" }],
          boxes: []
        }]
      },
      {
        id: "PL-4189",
        packingNumber: "PLCN4189261225116",
        customerNo: "4189",
        packFrom: "WH755",
        shipFrom: "WH755",
        packingState: "已完结",
        productionNumber: "MOCN41892612126",
        originalNumber: "CS0988/4189/0584",
        productionQuantity: 1,
        createTime: "2026-12-25 11:08:00",
        shipmentType: "By Land",
        shipment: "SF",
        shippingCompany: "Customer 4189",
        shippingContact: "Li",
        shippingAddress: "Shenzhen",
        shippingTel: "13800000000",
        shippingEmail: "4189@example.com",
        shippingRemark: "已完结单据只读",
        products: [
          product({ id: "P4189-1", serialNumber: 1, itemNo: "CS-OEM4189", categoryName: "OEM", quantity: 10, packingQuantity: 10, productionNumber: "MOCN41892612126", cartonNumber: ["CTN01"] })
        ],
        boxes: [],
        cartons: [{
          id: "CTN-4189-1", cartonNumber: "CTN01", cartonSize: "36*25*23cm", weight: "1.80",
          remark: "", boxRemark: "", orderRemark: "", qcState: true, quantity: 10, materialNo: "CTN-362523",
          items: [{ itemNo: "CS-OEM4189", customerSku: "", quantity: 10, remark: "", printType: "CS型号", schedulingDetailId: "P4189-1" }],
          boxes: []
        }]
      },
      {
        id: "PL-3376",
        packingNumber: "PLCN337626121761",
        customerNo: "3376",
        packFrom: "WH755",
        shipFrom: "WH755",
        packingState: "已完结",
        productionNumber: "MOCN3376261264,MOCN3376261267",
        originalNumber: "CS0988/3376/0131,CS0988/3376/0133",
        productionQuantity: 2,
        createTime: "2026-12-17 14:22:00",
        shipmentType: "Sea",
        shipment: "MSK",
        shippingCompany: "Customer 3376",
        shippingContact: "Zhou",
        shippingAddress: "Ningbo",
        shippingTel: "13700000000",
        shippingEmail: "3376@example.com",
        shippingRemark: "",
        products: [
          product({ id: "P3376-1", serialNumber: 1, itemNo: "CS-3376A", categoryName: "Accessories", quantity: 40, packingQuantity: 40, productionNumber: "MOCN3376261264", cartonNumber: ["CTN01"] }),
          product({ id: "P3376-2", serialNumber: 2, itemNo: "CS-3376B", categoryName: "Accessories", quantity: 32, packingQuantity: 32, productionNumber: "MOCN3376261267", cartonNumber: ["CTN01"] })
        ],
        boxes: [],
        cartons: [{
          id: "CTN-3376-1", cartonNumber: "CTN01", cartonSize: "45*35*28cm", weight: "6.40",
          remark: "", boxRemark: "", orderRemark: "", qcState: true, quantity: 72, materialNo: "CTN-453528",
          items: [
            { itemNo: "CS-3376A", customerSku: "", quantity: 40, remark: "", printType: "CS型号", schedulingDetailId: "P3376-1" },
            { itemNo: "CS-3376B", customerSku: "", quantity: 32, remark: "", printType: "CS型号", schedulingDetailId: "P3376-2" }
          ],
          boxes: []
        }]
      }
    ];

    const orders = [
      {
        productionNumber: "MOCN3752261299",
        originalNumber: "CS0139/3752/0099",
        customerNo: "3752",
        packFrom: "WH755",
        shipFrom: "WH755",
        shipmentType: "By Air",
        shipment: "DHL",
        shippingCompany: "TIS Company, LLC",
        shippingContact: "Olga Roslyakova",
        shippingAddress: "2, building 32, Electrodnaya street, 105120 Moskva, Russia",
        shippingTel: "9166068068",
        shippingEmail: "roslyakova@act-print.ru",
        shippingRemark: "",
        products: [
          product({ id: "O3752-1", serialNumber: 1, itemNo: "CS-NEW3752", categoryName: "Medical", quantity: 8, packingQuantity: 0, productionNumber: "MOCN3752261299", boxSet: "4", boxSizeMaxQty: "16", customerBarcode: "3752-NEW" })
        ]
      },
      {
        productionNumber: "MOCN3752261300",
        originalNumber: "CS0139/3752/0100",
        customerNo: "3752",
        packFrom: "WH755",
        shipFrom: "WH755",
        shipmentType: "By Air",
        shipment: "DHL",
        shippingCompany: "TIS Company, LLC",
        shippingContact: "Olga Roslyakova",
        shippingAddress: "2, building 32, Electrodnaya street, 105120 Moskva, Russia",
        shippingTel: "9166068068",
        shippingEmail: "roslyakova@act-print.ru",
        shippingRemark: "",
        products: [
          product({ id: "O3752-2", serialNumber: 1, itemNo: "CS-NEW3752B", categoryName: "Medical", quantity: 6, packingQuantity: 0, productionNumber: "MOCN3752261300", boxSet: "2", boxSizeMaxQty: "12" })
        ]
      },
      {
        productionNumber: "MOCN1001261201",
        originalNumber: "CS0100/1001/0008",
        customerNo: "1001",
        packFrom: "WH755",
        shipFrom: "WH852",
        shipmentType: "By Land",
        shipment: "SF",
        shippingCompany: "HK Customer 1001",
        shippingContact: "Chan",
        shippingAddress: "Hong Kong",
        shippingTel: "852-20000000",
        shippingEmail: "1001@example.com",
        shippingRemark: "",
        products: [
          product({ id: "O1001-1", serialNumber: 1, itemNo: "CS-DEMO-01", categoryName: "Battery", quantity: 40, packingQuantity: 0, productionNumber: "MOCN1001261201", boxSet: "4", boxSizeMaxQty: "20" })
        ]
      }
    ];

    lists.forEach(recalc);
    return { lists, orders, seq: 40 };
  }

  function recalc(list) {
    list.products.forEach((p) => {
      p.packingQuantity = Number(p.packingQuantity || 0);
      p.unPackingQuantity = Math.max(0, Number(p.quantity || 0) - p.packingQuantity);
    });
    list.quantity = list.products.reduce((n, p) => n + Number(p.quantity || 0), 0);
    list.packingQuantity = list.products.reduce((n, p) => n + Number(p.packingQuantity || 0), 0);
    list.unPackingQuantity = Math.max(0, list.quantity - list.packingQuantity);
    list.boxQuantity = (list.cartons || []).length;
    list.productionNumber = unique(list.products.map((p) => p.productionNumber)).join(",");
    list.productionQuantity = unique(list.products.map((p) => p.productionNumber)).length;
    if (list.packingState !== "已完结") {
      if (list.packingQuantity <= 0) list.packingState = "待装箱";
      else if (list.unPackingQuantity > 0) list.packingState = "装箱进行中";
      else list.packingState = "全部已装箱";
    }
    list.addShow = list.packingState !== "已完结";
    list.endShow = list.packingState === "全部已装箱";
    list.delShow = list.packingState === "待装箱";
    (list.boxes || []).forEach((box) => {
      box.editShow = !box.qcState && list.packingState !== "已完结";
      box.delShow = !box.qcState && list.packingState !== "已完结";
    });
    (list.cartons || []).forEach((ctn) => {
      ctn.editShow = !ctn.qcState && list.packingState !== "已完结";
      ctn.delShow = !ctn.qcState && list.packingState !== "已完结";
    });
  }

  function unique(arr) {
    return Array.from(new Set((arr || []).filter(Boolean)));
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        (data.lists || []).forEach(recalc);
        return data;
      }
    } catch (err) {}
    const data = seed();
    save(data);
    return data;
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function nextPackingNumber(data, customerNo) {
    data.seq = Number(data.seq || 40) + 1;
    const d = new Date();
    const yy = String(d.getFullYear()).slice(2);
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `PLCN${customerNo}${yy}${mm}${dd}${data.seq}`;
  }

  function nextCaseNumber(list, type) {
    const prefix = type === "BOX" ? "BOX" : "CTN";
    const rows = type === "BOX" ? list.boxes : list.cartons;
    const nums = (rows || []).map((row) => Number(String(row.caseNumber || row.cartonNumber || "").replace(prefix, "")) || 0);
    const next = (nums.length ? Math.max.apply(null, nums) : 0) + 1;
    return prefix + String(next).padStart(2, "0");
  }

  window.PMC_PACKING_DATA = {
    BOX_SIZES,
    CTN_SIZES,
    load,
    save,
    recalc,
    clone,
    nowText,
    today,
    nextPackingNumber,
    nextCaseNumber,
    reset() {
      localStorage.removeItem(KEY);
      return load();
    }
  };
})();
