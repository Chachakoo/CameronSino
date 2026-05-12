export type MaterialItem = {
  name: string;
  supplier: string;
  batch: string;
};

export type ProductionInfo = {
  factory: string;
  line: string;
  time: string;
};

export type TraceNode = {
  name: string;
  batch: string;
  supplier?: string;
  risk?: boolean;
  children?: TraceNode[];
};

export type ErpProduct = {
  sn: string;
  model: string;
  capacity: string;
  materials: MaterialItem[];
  production: ProductionInfo;
  trace: TraceNode[];
};

export const mockProducts: ErpProduct[] = [
  {
    sn: "SN-2026-0001",
    model: "Battery-X100",
    capacity: "5000mAh",
    materials: [
      {
        name: "正极材料",
        supplier: "宁德新能源材料有限公司",
        batch: "CAT-M-2026-0401",
      },
      {
        name: "负极材料",
        supplier: "华南碳材科技有限公司",
        batch: "ANC-M-2026-0318",
      },
      {
        name: "电解液",
        supplier: "江苏电化学材料厂",
        batch: "ELY-M-2026-0403",
      },
      {
        name: "隔膜",
        supplier: "苏州高分子薄膜有限公司",
        batch: "SEP-M-2026-0326",
      },
    ],
    production: {
      factory: "深圳电池智造工厂",
      line: "PACK-LINE-03",
      time: "2026-04-12 10:30:00",
    },
    trace: [
      {
        name: "原材料",
        batch: "RM-2026-0412",
        supplier: "宁德新能源材料有限公司",
        risk: true,
        children: [
          {
            name: "电芯",
            batch: "CELL-2026-0413",
            supplier: "深圳电芯制造中心",
            children: [
              {
                name: "电池",
                batch: "PACK-2026-0414",
                supplier: "深圳电池智造工厂",
                children: [
                  {
                    name: "出货",
                    batch: "SHIP-2026-0415",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
  {
    sn: "CS20260001",
    model: "Battery-X100",
    capacity: "5000mAh",
    materials: [
      {
        name: "正极材料",
        supplier: "宁德新能源材料有限公司",
        batch: "CAT-M-2026-0401",
      },
      {
        name: "负极材料",
        supplier: "华南碳材科技有限公司",
        batch: "ANC-M-2026-0318",
      },
      {
        name: "电解液",
        supplier: "江苏电化学材料厂",
        batch: "ELY-M-2026-0403",
      },
      {
        name: "隔膜",
        supplier: "苏州高分子薄膜有限公司",
        batch: "SEP-M-2026-0326",
      },
    ],
    production: {
      factory: "深圳电池智造工厂",
      line: "PACK-LINE-03",
      time: "2026-04-12 10:30:00",
    },
    trace: [
      {
        name: "原材料",
        batch: "RM-2026-0412",
        supplier: "宁德新能源材料有限公司",
        risk: true,
        children: [
          {
            name: "电芯",
            batch: "CELL-2026-0413",
            supplier: "深圳电芯制造中心",
            children: [
              {
                name: "电池",
                batch: "PACK-2026-0414",
                supplier: "深圳电池智造工厂",
                children: [
                  {
                    name: "出货",
                    batch: "SHIP-2026-0415",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
];

export function getProductBySn(sn: string): ErpProduct | undefined {
  return mockProducts.find((product) => product.sn === sn);
}

export function getTraceBySn(sn: string): TraceNode[] {
  const product = getProductBySn(sn);
  return product?.trace ?? [];
}
