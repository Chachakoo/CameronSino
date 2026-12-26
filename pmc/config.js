window.PMC_CONFIG = {
  id: "pmc",
  name: "PMC",
  defaultHash: "#/scheduling",
  flatNav: true,
  groups: [
    {
      name: "PMC",
      items: [
        { href: "#/scheduling", label: "B2B排产管理" },
        { href: "#/production", label: "B2B生产管理" },
        { href: "#/fba", label: "FBA订单" },
        { href: "#/b2d-production", label: "B2D生产管理" },
        { href: "#/packing", label: "装箱清单列表" },
        {
          label: "发货管理",
          children: [
            { href: "#/order-delivery", label: "订单发货" },
            { href: "#/forwarding-list", label: "发货清单" }
          ]
        },
        { href: "#/shortage", label: "欠货预处理" },
        { href: "#/retail-cancel", label: "零售取消订单" }
      ]
    }
  ],
  pages: {
    "#/scheduling": {
      title: "B2B排产管理",
      filters: [
        { label: "单号", placeholder: "请输入单号" },
        { label: "客户", placeholder: "请选择客户" },
        { label: "发货仓", placeholder: "请选择发货仓" }
      ],
      actions: ["确认领料", "确认排产"],
      columns: ["序号", "排产单号", "是否加急", "客户", "正单", "数量(Pcs)", "正单欠货(Pcs)", "发货仓", "运输方式", "创建时间"],
      rows: [
        { id: "PS-01", cells: ["1", "PSOCN-DEMO-0001", "否", "1002", "CS-DEMO/1002/0003", "80", "80", "WH755", "Sea", "2026-12-25 11:00"] },
        { id: "PS-02", cells: ["2", "PSOCN-DEMO-0002", "是", "1001", "CS-DEMO/1001/0001", "40", "40", "WH852", "By Land", "2026-12-25 10:40"] }
      ]
    },
    "#/production": {
      title: "B2B生产管理",
      tabs: ["待发货", "已发货"],
      filters: [
        { label: "单号", placeholder: "请输入单号" },
        { label: "客户", placeholder: "请选择客户" },
        { label: "状态", placeholder: "请选择状态" }
      ],
      columns: ["序号", "生产单号", "是否加急", "客户", "正单", "发货仓", "数量(Pcs)", "已生产数量(Pcs)", "生产状态", "实际排产日期"],
      rows: [
        { id: "MO-01", cells: ["1", "MOCN-DEMO-0001", "否", "1002", "CS-DEMO/1002/0003", "WH755", "80", "0", "领料中", "2026-12-25"] },
        { id: "MO-02", cells: ["2", "MOCN-DEMO-0002", "是", "1001", "CS-DEMO/1001/0001", "WH852", "40", "12", "生产中", "2026-12-25"] }
      ]
    },
    "#/fba": {
      title: "FBA订单",
      tabs: ["待发货", "已发货"],
      filters: [{ label: "单号", placeholder: "请输入单号" }],
      columns: ["序号", "生产单号", "客户", "正单", "发货仓", "数量(Pcs)", "已生产数量(Pcs)", "生产状态"],
      rows: [
        { id: "FBA-01", cells: ["1", "MOCN-DEMO-FBA1", "3248", "CS-DEMO/3248/0001", "WH755", "24", "0", "待生产"] }
      ]
    },
    "#/b2d-production": {
      title: "B2D生产管理",
      filters: [
        { label: "单号", placeholder: "请输入单号" },
        { label: "领料状态", placeholder: "请选择领料状态" }
      ],
      actions: ["确认领料"],
      columns: ["序号", "零售生产单号", "订单状态", "领料状态", "数量", "创建时间", "制单人"],
      rows: [
        { id: "RP-01", cells: ["1", "Retail-DEMO-001", "处理中", "领料中", "12", "2026-12-25 09:20", "演示账号"] }
      ]
    },
    "#/packing": {
      title: "装箱清单列表",
      tabs: ["全部", "待装箱", "装箱进行中", "全部已装箱", "已完结"],
      filters: [{ label: "订单号", placeholder: "请输入订单号" }],
      actions: ["创建装箱清单"],
      columns: ["序号", "装箱清单", "客户", "打包仓", "发货仓", "产品数量(Pcs)", "已装箱量(Pcs)", "外箱数量(箱)", "状态", "生产单号"],
      rows: [
        { id: "PL-01", cells: ["1", "PLCN-DEMO-0001", "1001", "WH755", "WH852", "40", "12", "1", "装箱进行中", "MOCN-DEMO-0002"] }
      ]
    },
    "#/order-delivery": {
      title: "订单发货",
      filters: [{ label: "发货单号", placeholder: "请输入发货单号" }],
      columns: ["序号", "发货单号", "客户", "发货仓", "发货数量(Pcs)", "运输方式", "物流单号", "状态", "销售单号"],
      rows: [
        { id: "PD-01", cells: ["1", "FH-DEMO-0001", "1001", "WH852", "40", "By Land", "—", "待发货", "CS-DEMO/1001/0002"] }
      ]
    },
    "#/forwarding-list": {
      title: "发货清单",
      filters: [{ label: "单号", placeholder: "请输入单号" }],
      columns: ["序号", "转发日期", "发出仓", "接收仓", "装箱清单(张)", "外箱数量(箱)", "总重量(KG)", "状态"],
      rows: [
        { id: "PF-01", cells: ["1", "2026-12-24", "WH755", "WH852", "3", "6", "48.2", "待签收"] }
      ]
    },
    "#/shortage": {
      title: "欠货预处理",
      tabs: ["送货单", "预领料单"],
      filters: [
        { label: "送货单号", placeholder: "请输入送货单号" },
        { label: "供应商", placeholder: "请输入供应商" }
      ],
      columns: ["序号", "送货单号", "供应商", "快递方式", "产品种类", "送货数量", "送货日期"],
      rows: [
        { id: "SHT-01", cells: ["1", "HL-DEMO-001", "HL", "自送", "4", "196", "2026-12-20"] }
      ]
    },
    "#/retail-cancel": {
      title: "零售取消订单",
      tabs: ["深圳1仓", "深圳2仓"],
      filters: [{ label: "订单编号", placeholder: "请输入订单编号" }],
      actions: ["批量确认"],
      columns: ["序号", "订单编号", "客户", "产品SKU", "出库单", "出库状态", "状态"],
      rows: [
        { id: "RC-01", cells: ["1", "3915990", "2540", "CS-DEMO-03", "CK-DEMO-01", "已出库", "待处理"] }
      ]
    }
  },
  details: {
    "PS-01": {
      title: "排产详情",
      fields: [
        ["排产单号", "PSOCN-DEMO-0001"],
        ["正单", "CS-DEMO/1002/0003"],
        ["客户", "1002"],
        ["发货仓", "WH755"],
        ["数量", "80"],
        ["欠货", "80"],
        ["状态", "待确认排产"]
      ],
      actions: ["确认领料", "确认排产"]
    },
    "MO-01": {
      title: "生产详情",
      fields: [
        ["生产单号", "MOCN-DEMO-0001"],
        ["正单号", "CS-DEMO/1002/0003"],
        ["客户编号", "1002"],
        ["发货仓", "WH755"],
        ["数量(Pcs)", "80"],
        ["已生产(Pcs)", "0"],
        ["生产状态", "领料中"]
      ],
      actions: ["导出领料单", "导出包装单"],
      lineColumns: ["序号", "销售单号", "产品SKU", "数量(Pcs)", "已生产量(Pcs)"],
      lines: [["1", "CS-DEMO/1002/0003", "CS-DEMO-05", "80", "0"]]
    },
    "MO-02": {
      title: "生产详情",
      fields: [
        ["生产单号", "MOCN-DEMO-0002"],
        ["正单号", "CS-DEMO/1001/0001"],
        ["客户编号", "1001"],
        ["发货仓", "WH852"],
        ["数量(Pcs)", "40"],
        ["已生产(Pcs)", "12"],
        ["生产状态", "生产中"]
      ],
      actions: ["导出领料单", "导出包装单"],
      lineColumns: ["序号", "销售单号", "产品SKU", "数量(Pcs)", "已生产量(Pcs)"],
      lines: [["1", "CS-DEMO/1001/0001", "CS-DEMO-01", "40", "12"]]
    }
  }
};
