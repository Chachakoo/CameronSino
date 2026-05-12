import Link from "next/link";

const productBatches = [
  {
    batchNo: "PACK-2026-0414",
    productModel: "Battery-X100",
    category: "动力电池",
    factory: "深圳电池智造工厂",
    line: "PACK-LINE-03",
    qty: 860,
    status: "生产中",
    startDate: "2026-04-12",
    productCount: 286,
  },
  {
    batchNo: "PACK-2026-0415",
    productModel: "Battery-X200",
    category: "储能电池",
    factory: "深圳电池智造工厂",
    line: "PACK-LINE-05",
    qty: 520,
    status: "待出库",
    startDate: "2026-04-14",
    productCount: 178,
  },
  {
    batchNo: "MOD-2026-0101",
    productModel: "Module-M50",
    category: "标准模组",
    factory: "华东模组工厂",
    line: "MOD-LINE-02",
    qty: 320,
    status: "已完成",
    startDate: "2026-04-10",
    productCount: 94,
  },
];

const materialBatches = [
  {
    batchNo: "RM-2026-0412",
    material: "正极材料",
    supplier: "宁德新能源材料有限公司",
    receiveDate: "2026-04-11",
    qty: "12.6 吨",
    iqc: "Fail",
    status: "风险锁定",
    relatedProducts: 286,
  },
  {
    batchNo: "ELY-M-2026-0403",
    material: "电解液",
    supplier: "江苏电化学材料厂",
    receiveDate: "2026-04-08",
    qty: "8.2 吨",
    iqc: "Pass",
    status: "已入库",
    relatedProducts: 142,
  },
  {
    batchNo: "SEP-M-2026-0326",
    material: "隔膜",
    supplier: "苏州高分子薄膜有限公司",
    receiveDate: "2026-04-05",
    qty: "32,000 卷",
    iqc: "Pass",
    status: "已投产",
    relatedProducts: 208,
  },
];

const summary = [
  { label: "产品批次数", value: "428", detail: "本月生产 / 出库批次" },
  { label: "供应商来料批次", value: "1,236", detail: "原材料、辅料、包材" },
  { label: "风险锁定批次", value: "23", detail: "需质量部门复核" },
  { label: "可追溯关联产品", value: "12,860", detail: "已建立批次关系" },
];

export default function BatchManagementPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-indigo-900 p-8 text-white shadow-xl shadow-slate-300/30">
        <p className="text-sm font-medium text-indigo-200">Batch Management</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">批次管理</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
          按业务链路拆分为产品批次管理与供应商来料批次管理，支持批次搜索、状态过滤、质量结果过滤，并查看批次关联的产品范围。
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summary.map((item) => (
            <div key={item.label} className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">{item.label}</p>
              <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
              <p className="mt-2 text-xs text-slate-400">{item.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <BatchPanel
          title="产品批次管理"
          desc="管理生产批次、工厂产线、出厂状态和关联产品。"
          filters={["搜索批次号 / 产品型号", "全部工厂", "全部状态", "开始日期", "结束日期"]}
        >
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
              <th className="px-4 py-3 font-medium">批次号</th>
              <th className="px-4 py-3 font-medium">产品型号</th>
              <th className="px-4 py-3 font-medium">工厂 / 产线</th>
              <th className="px-4 py-3 font-medium">数量</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 font-medium">关联产品</th>
            </tr>
          </thead>
          <tbody>
            {productBatches.map((batch) => (
              <tr key={batch.batchNo} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70">
                <td className="px-4 py-4 font-medium text-slate-900">{batch.batchNo}</td>
                <td className="px-4 py-4 text-slate-700">
                  <p>{batch.productModel}</p>
                  <p className="mt-1 text-xs text-slate-500">{batch.category}</p>
                </td>
                <td className="px-4 py-4 text-slate-700">
                  <p>{batch.factory}</p>
                  <p className="mt-1 text-xs text-slate-500">{batch.line}</p>
                </td>
                <td className="px-4 py-4 text-slate-700">{batch.qty}</td>
                <td className="px-4 py-4">
                  <StatusBadge status={batch.status} />
                </td>
                <td className="px-4 py-4">
                  <Link href="/products" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                    查看 {batch.productCount} 个产品
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </BatchPanel>

        <BatchPanel
          title="供应商来料批次管理"
          desc="管理供应商来料、IQC结果、风险锁定和投产关联。"
          filters={["搜索来料批次 / 物料名称", "全部供应商", "全部IQC结果", "全部状态"]}
        >
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
              <th className="px-4 py-3 font-medium">来料批次</th>
              <th className="px-4 py-3 font-medium">物料</th>
              <th className="px-4 py-3 font-medium">供应商</th>
              <th className="px-4 py-3 font-medium">IQC</th>
              <th className="px-4 py-3 font-medium">状态</th>
              <th className="px-4 py-3 font-medium">关联产品</th>
            </tr>
          </thead>
          <tbody>
            {materialBatches.map((batch) => (
              <tr key={batch.batchNo} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70">
                <td className="px-4 py-4 font-medium text-slate-900">
                  <p>{batch.batchNo}</p>
                  <p className="mt-1 text-xs text-slate-500">{batch.receiveDate}</p>
                </td>
                <td className="px-4 py-4 text-slate-700">
                  <p>{batch.material}</p>
                  <p className="mt-1 text-xs text-slate-500">{batch.qty}</p>
                </td>
                <td className="px-4 py-4 text-slate-700">{batch.supplier}</td>
                <td className="px-4 py-4">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${batch.iqc === "Fail" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>
                    {batch.iqc}
                  </span>
                </td>
                <td className="px-4 py-4">
                  <StatusBadge status={batch.status} />
                </td>
                <td className="px-4 py-4">
                  <Link href="/products" className="text-sm font-medium text-blue-600 hover:text-blue-700">
                    查看 {batch.relatedProducts} 个产品
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </BatchPanel>
      </div>
    </section>
  );
}

function BatchPanel({
  title,
  desc,
  filters,
  children,
}: {
  title: string;
  desc: string;
  filters: string[];
  children: React.ReactNode;
}) {
  return (
    <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 p-5">
        <p className="text-sm font-medium text-blue-600">{title}</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-900">批次列表</h2>
        <p className="mt-2 text-sm text-slate-500">{desc}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filters.map((filter, index) =>
            index === 0 ? (
              <input
                key={filter}
                placeholder={filter}
                className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none ring-blue-500 transition focus:ring-2 sm:col-span-2"
              />
            ) : (
              <select
                key={filter}
                className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2"
              >
                <option>{filter}</option>
              </select>
            ),
          )}
          <button type="button" className="h-11 rounded-xl bg-slate-900 px-5 text-sm font-medium text-white transition hover:bg-slate-800">
            查询
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-sm">{children}</table>
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: string }) {
  const className = status.includes("风险")
    ? "bg-red-50 text-red-700"
    : status.includes("生产")
      ? "bg-blue-50 text-blue-700"
      : status.includes("待")
        ? "bg-amber-50 text-amber-700"
        : "bg-emerald-50 text-emerald-700";

  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${className}`}>{status}</span>;
}
