window.OPS_CONFIG = {
  id: "ops",
  name: "OPS",
  defaultHash: "#/b2b-processing",
  groups: [
    {
      name: "B2B订单处理",
      items: [
        { href: "#/b2b-processing", label: "订单处理" },
        { href: "#/b2b-transfer", label: "调货列表" },
        {
          label: "发货管理",
          children: [
            { href: "#/b2b-local-ship", label: "本地发货" },
            { href: "#/b2b-forward-ship", label: "转发订单发货" },
            { href: "#/b2b-forward-list", label: "转发清单" }
          ]
        }
      ]
    },
    {
      name: "B2D订单管理",
      items: [
        { href: "#/b2d-orders", label: "B2D订单" },
        { href: "#/b2d-delivery", label: "发货订单管理" },
        { href: "#/b2d-fee", label: "追加费用" },
        { href: "#/b2d-cancel", label: "取消订单管理" },
        { href: "#/b2d-return", label: "退货退款管理" },
        { href: "#/b2d-invoice", label: "发票列表" },
        {
          label: "运费设置",
          children: [
            { href: "#/express-company", label: "快递公司配置" },
            { href: "#/express-country", label: "快递可发国家配置" },
            { href: "#/zipcode", label: "邮编" }
          ]
        }
      ]
    }
  ],
  pages: {
    "#/b2b-processing": {
      title: "订单处理",
      tabs: ["待处理", "已处理"],
      filters: [
        { label: "单号", placeholder: "请输入单号" },
        { label: "客户", placeholder: "请选择客户" },
        { label: "处理仓", placeholder: "请选择处理仓" }
      ],
      columns: ["序号", "销售单号", "客户", "数量/已发货", "可发数量", "处理状态", "总金额", "打包仓", "提交时间", "付款状态"],
      rows: [
        { id: "SO-1001", cells: ["1", "CS-DEMO/1001/0001", "1001", "40 / 0", "0", "待处理", "91.33 USD", "WH852", "2026-12-25 10:35", "否"] },
        { id: "SO-1002", cells: ["2", "CS-DEMO/1001/0002", "1001", "130 / 23", "40", "处理中", "545.00 USD", "WH852", "2026-12-24 16:06", "是"] },
        { id: "SO-1003", cells: ["3", "CS-DEMO/1002/0003", "1002", "80 / 0", "0", "WH755处理", "320.00 USD", "WH755", "2026-12-24 11:25", "否"] }
      ]
    },
    "#/b2b-transfer": {
      title: "调货列表",
      filters: [{ label: "调货单号", placeholder: "请输入单号" }],
      actions: ["新增调货单"],
      columns: ["序号", "调货单号", "销售单号", "产品种类", "调货数量", "出货方式", "订单状态", "创建时间"],
      rows: [
        { id: "TR-01", cells: ["1", "TH-261225-01", "CS-DEMO/1001/0002", "2", "40", "调拨", "处理中", "2026-12-25 09:10"] }
      ]
    },
    "#/b2b-local-ship": {
      title: "本地发货",
      filters: [{ label: "发货单号", placeholder: "请输入发货单号" }],
      columns: ["序号", "发货单号", "销售单号", "客户", "发货数量", "发出仓", "运输方式", "物流单号", "确认发货"],
      rows: [
        { id: "SH-01", cells: ["1", "FH-261225-01", "CS-DEMO/1001/0002", "1001", "40", "WH852", "By Land", "—", "否"] }
      ]
    },
    "#/b2b-forward-ship": {
      title: "转发订单发货",
      filters: [{ label: "发货单号", placeholder: "请输入发货单号" }],
      columns: ["序号", "发货单号", "客户", "发出仓", "发货数量", "运输方式", "订单状态", "销售单号"],
      rows: [
        { id: "FS-01", cells: ["1", "ZF-261224-01", "1002", "WH755", "80", "Sea", "待转发", "CS-DEMO/1002/0003"] }
      ]
    },
    "#/b2b-forward-list": {
      title: "转发清单",
      filters: [{ label: "单号", placeholder: "请输入单号" }],
      columns: ["序号", "接收日期", "发出仓", "接收仓", "订单数量", "外箱数量", "总重量", "订单状态"],
      rows: [
        { id: "FL-01", cells: ["1", "2026-12-24", "WH755", "WH852", "3", "6", "48.2", "待签收"] }
      ]
    },
    "#/b2d-orders": {
      title: "B2D订单",
      filters: [{ label: "订单编号", placeholder: "请输入订单编号" }],
      actions: ["欠货转生产", "打印出仓单", "生成贴纸"],
      columns: ["序号", "订单编号", "客户", "产品", "收件人", "物流", "订单状态", "下单日期"],
      rows: [
        { id: "B2D-01", cells: ["1", "3916001", "2540", "CS-DEMO-01", "Alex", "DHL", "待处理", "2026-12-25"] },
        { id: "B2D-02", cells: ["2", "3916002", "2540", "CS-DEMO-02", "Mia", "UPS", "处理中", "2026-12-24"] }
      ]
    },
    "#/b2d-delivery": {
      title: "发货订单管理",
      filters: [{ label: "订单编号", placeholder: "请输入订单编号" }],
      actions: ["一键发货"],
      columns: ["序号", "订单编号", "客户", "物流单号", "物流", "产品", "国家", "出货日期"],
      rows: [
        { id: "B2D-D1", cells: ["1", "3916002", "2540", "1Z999", "UPS", "CS-DEMO-02", "US", "2026-12-25"] }
      ]
    },
    "#/b2d-fee": {
      title: "追加费用",
      filters: [{ label: "原订单编号", placeholder: "请输入订单编号" }],
      actions: ["新增费用"],
      columns: ["序号", "原订单编号", "客户", "费用类型", "金额", "处理日期"],
      rows: [
        { id: "FEE-01", cells: ["1", "3916002", "2540", "偏远附加费", "8.00 USD", "2026-12-25"] }
      ]
    },
    "#/b2d-cancel": {
      title: "取消订单管理",
      filters: [{ label: "订单编号", placeholder: "请输入订单编号" }],
      columns: ["序号", "订单编号", "客户", "产品", "原因", "状态", "取消日期"],
      rows: [
        { id: "CAN-01", cells: ["1", "3915990", "2540", "CS-DEMO-03", "客户取消", "待确认", "2026-12-24"] }
      ]
    },
    "#/b2d-return": {
      title: "退货退款管理",
      filters: [{ label: "订单编号", placeholder: "请输入订单编号" }],
      actions: ["新增订单"],
      columns: ["序号", "PI编号", "退款类型", "数量", "总金额", "订单编号", "退回仓", "流程状态"],
      rows: [
        { id: "RET-01", cells: ["1", "PI-1001", "退货退款", "2", "25.00 USD", "3915988", "WH755", "处理中"] }
      ]
    },
    "#/b2d-invoice": {
      title: "发票列表",
      filters: [{ label: "发票编号", placeholder: "请输入发票编号" }],
      columns: ["序号", "发票编号", "客户", "订单编号", "数量", "运费", "总金额", "发票日期"],
      rows: [
        { id: "INV-01", cells: ["1", "INV-261225-01", "2540", "3916002", "1", "12.00", "37.00", "2026-12-25"] }
      ]
    },
    "#/express-company": {
      title: "快递公司配置",
      filters: [{ label: "快递公司", placeholder: "请输入名称" }],
      actions: ["新增快递公司"],
      columns: ["序号", "快递公司名称", "发货仓", "是否暂停", "备注"],
      rows: [
        { id: "EX-01", cells: ["1", "DHL", "WH755", "否", "B2D 默认"] },
        { id: "EX-02", cells: ["2", "UPS", "WH001", "否", "美国仓"] }
      ]
    },
    "#/express-country": {
      title: "快递可发国家配置",
      filters: [{ label: "国家", placeholder: "请输入国家" }],
      actions: ["新增"],
      columns: ["序号", "快递公司名称", "发货仓", "可到达国家", "是否支持电池运输"],
      rows: [
        { id: "EC-01", cells: ["1", "DHL", "WH755", "US", "是"] }
      ]
    },
    "#/zipcode": {
      title: "邮编",
      filters: [{ label: "邮编", placeholder: "请输入邮编前三位" }],
      columns: ["序号", "邮编前三位", "对应区域", "收货国家", "快递名称"],
      rows: [
        { id: "ZIP-01", cells: ["1", "900", "West", "US", "UPS"] }
      ]
    }
  },
  details: {
    "SO-1001": {
      title: "订单详情",
      fields: [
        ["订单编号", "CS-DEMO/1001/0001"],
        ["订单状态", "待发货"],
        ["客户编号", "1001"],
        ["发货仓库", "WH852"],
        ["打包仓库", "WH852"],
        ["总数量", "40"],
        ["可发数量", "0"],
        ["欠货数量", "40"]
      ],
      actions: ["生成待发货单", "修改可发数量", "整单欠货", "转 PMC 排产"],
      lineColumns: ["序号", "产品SKU", "总数量", "可用库存", "可发数量", "欠货数量"],
      lines: [
        ["1", "CS-DEMO-01", "20", "0", "0", "20"],
        ["2", "CS-DEMO-02", "20", "8", "0", "12"]
      ]
    },
    "SO-1002": {
      title: "订单详情",
      fields: [
        ["订单编号", "CS-DEMO/1001/0002"],
        ["订单状态", "处理中"],
        ["客户编号", "1001"],
        ["发货仓库", "WH852"],
        ["打包仓库", "WH852"],
        ["总数量", "130"],
        ["可发数量", "40"],
        ["欠货数量", "67"]
      ],
      actions: ["生成待发货单", "修改可发数量"],
      lineColumns: ["序号", "产品SKU", "总数量", "可用库存", "可发数量", "欠货数量"],
      lines: [["1", "CS-DEMO-01", "130", "40", "40", "67"]]
    },
    "SO-1003": {
      title: "订单详情",
      fields: [
        ["订单编号", "CS-DEMO/1002/0003"],
        ["订单状态", "WH755处理"],
        ["客户编号", "1002"],
        ["发货仓库", "WH755"],
        ["打包仓库", "WH755"],
        ["总数量", "80"],
        ["可发数量", "0"],
        ["欠货数量", "80"]
      ],
      actions: ["转 PMC 排产"],
      lineColumns: ["序号", "产品SKU", "总数量", "可用库存", "可发数量", "欠货数量"],
      lines: [["1", "CS-DEMO-05", "80", "0", "0", "80"]]
    }
  }
};
