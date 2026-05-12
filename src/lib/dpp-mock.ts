export type ProductPassport = {
  sn: string;
  name: string;
  model: string;
  manufacturer: string;
  manufactureDate: string;
  batchNo: string;
  status: string;
  carbonFootprintKg: number;
};

export type TraceEvent = {
  stage: string;
  location: string;
  timestamp: string;
  detail: string;
};

const products: Record<string, ProductPassport> = {
  "SN-2026-0001": {
    sn: "SN-2026-0001",
    name: "工业传感器模块",
    model: "ISM-X200",
    manufacturer: "华东智造工厂",
    manufactureDate: "2026-03-12",
    batchNo: "BATCH-26A-03",
    status: "已交付",
    carbonFootprintKg: 12.4,
  },
  "SN-2026-0002": {
    sn: "SN-2026-0002",
    name: "工业网关控制器",
    model: "IGC-PRO-5G",
    manufacturer: "华南自动化基地",
    manufactureDate: "2026-03-20",
    batchNo: "BATCH-26B-11",
    status: "运输中",
    carbonFootprintKg: 19.7,
  },
};

const traces: Record<string, TraceEvent[]> = {
  "SN-2026-0001": [
    {
      stage: "原材料入库",
      location: "苏州原料仓",
      timestamp: "2026-02-26 08:12",
      detail: "主板基材与芯片批次完成质检入库",
    },
    {
      stage: "生产装配",
      location: "华东智造工厂 3号线",
      timestamp: "2026-03-10 14:35",
      detail: "自动化装配与焊接工序完成",
    },
    {
      stage: "质量检测",
      location: "华东实验室",
      timestamp: "2026-03-11 10:05",
      detail: "通过高低温与振动稳定性测试",
    },
    {
      stage: "仓储出库",
      location: "上海成品仓",
      timestamp: "2026-03-15 16:40",
      detail: "产品打包并生成电子护照标签",
    },
    {
      stage: "客户交付",
      location: "南京客户现场",
      timestamp: "2026-03-18 09:22",
      detail: "安装验收完成，状态更新为已交付",
    },
  ],
  "SN-2026-0002": [
    {
      stage: "原材料入库",
      location: "深圳原料仓",
      timestamp: "2026-03-01 09:00",
      detail: "网关主控芯片及通信模块入库",
    },
    {
      stage: "生产装配",
      location: "华南自动化基地 2号线",
      timestamp: "2026-03-18 13:20",
      detail: "主板装配与固件写入完成",
    },
    {
      stage: "质量检测",
      location: "华南实验室",
      timestamp: "2026-03-19 17:45",
      detail: "网络连通性与电磁兼容测试通过",
    },
    {
      stage: "运输途中",
      location: "广州物流中心",
      timestamp: "2026-03-22 11:10",
      detail: "已发往华北区域客户，预计次日到达",
    },
  ],
};

export function getProductBySn(sn: string): ProductPassport | undefined {
  return products[sn];
}

export function getTraceBySn(sn: string): TraceEvent[] {
  return traces[sn] ?? [];
}
