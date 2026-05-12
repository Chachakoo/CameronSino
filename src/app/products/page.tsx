import Link from "next/link";
import { mockProducts } from "@/lib/mockData";

const categoryTree = [
  {
    name: "电池产品",
    count: 12860,
    children: [
      { name: "动力电池", count: 6820 },
      { name: "储能电池", count: 3560 },
      { name: "消费电池", count: 2480 },
    ],
  },
  {
    name: "电芯产品",
    count: 7420,
    children: [
      { name: "方形电芯", count: 4380 },
      { name: "圆柱电芯", count: 1840 },
      { name: "软包电芯", count: 1200 },
    ],
  },
  {
    name: "模组产品",
    count: 3160,
    children: [
      { name: "标准模组", count: 2210 },
      { name: "定制模组", count: 950 },
    ],
  },
];

const suppliers = ["宁德新能源材料有限公司", "深圳电芯制造中心", "华南碳材科技有限公司"];
const customers = ["华东渠道客户", "华南储能客户", "欧洲新能源客户"];
const statuses = ["已出厂", "生产中", "风险预警", "待出库"];

const archiveRows = mockProducts.map((product, index) => {
  const hasRisk = product.trace.some((node) => node.risk);

  return {
    id: product.sn,
    category: index % 2 === 0 ? "动力电池" : "储能电池",
    model: product.model,
    batchNo: product.trace[0]?.batch ?? `LOT-2026-0${index + 1}`,
    supplier: product.materials[0]?.supplier ?? suppliers[index % suppliers.length],
    customer: customers[index % customers.length],
    status: hasRisk ? "风险预警" : index % 2 === 0 ? "已出厂" : "待出库",
    factoryDate: index % 2 === 0 ? "2026-04-15" : "2026-04-18",
    sn: product.sn,
  };
});

const extendedRows = [
  ...archiveRows,
  {
    id: "CS20260002",
    category: "方形电芯",
    model: "Cell-C280",
    batchNo: "CELL-2026-0416",
    supplier: "深圳电芯制造中心",
    customer: "华南储能客户",
    status: "生产中",
    factoryDate: "2026-04-20",
    sn: "CS20260002",
  },
  {
    id: "MOD-2026-0101",
    category: "标准模组",
    model: "Module-M50",
    batchNo: "MOD-2026-0101",
    supplier: "华南碳材科技有限公司",
    customer: "欧洲新能源客户",
    status: "待出库",
    factoryDate: "2026-04-22",
    sn: "CS20260001",
  },
];

export default function ProductArchivesPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-blue-900 p-8 text-white shadow-xl shadow-slate-300/30">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-blue-200">Product Archives</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">产品档案</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
              以产品类别树组织档案，支持按产品型号、批次、供应商、客户、状态与出厂日期快速过滤，并进入详情查看产品护照与追溯链路。
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">产品档案总数</p>
              <p className="mt-3 text-3xl font-semibold text-white">12,860</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">今日新增</p>
              <p className="mt-3 text-3xl font-semibold text-white">86</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">风险档案</p>
              <p className="mt-3 text-3xl font-semibold text-white">23</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-500">产品类别</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">类别树</h2>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">全部</span>
          </div>

          <div className="mt-5 space-y-4">
            {categoryTree.map((category) => (
              <div key={category.name} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900">{category.name}</p>
                  <span className="text-xs text-slate-500">{category.count.toLocaleString()}</span>
                </div>
                <div className="mt-3 space-y-2 border-l border-slate-300 pl-3">
                  {category.children.map((child) => (
                    <button
                      key={child.name}
                      type="button"
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm text-slate-600 transition hover:bg-white hover:text-blue-700"
                    >
                      <span>{child.name}</span>
                      <span className="text-xs text-slate-400">{child.count.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="space-y-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">过滤条件</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">产品档案列表</h2>
              </div>
              <div className="grid gap-3 lg:grid-cols-4">
                <input
                  placeholder="模糊搜索：产品型号 / 批次号"
                  className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none ring-blue-500 transition focus:ring-2 lg:col-span-2"
                />
                <select className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2">
                  <option>全部供应商</option>
                  {suppliers.map((supplier) => (
                    <option key={supplier}>{supplier}</option>
                  ))}
                </select>
                <select className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2">
                  <option>全部客户</option>
                  {customers.map((customer) => (
                    <option key={customer}>{customer}</option>
                  ))}
                </select>
                <select className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none ring-blue-500 focus:ring-2">
                  <option>全部当前状态</option>
                  {statuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
                <input
                  type="date"
                  aria-label="出厂开始日期"
                  className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none ring-blue-500 transition focus:ring-2"
                />
                <input
                  type="date"
                  aria-label="出厂结束日期"
                  className="h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-700 outline-none ring-blue-500 transition focus:ring-2"
                />
                <button
                  type="button"
                  className="h-11 rounded-xl bg-slate-900 px-5 text-sm font-medium text-white transition hover:bg-slate-800"
                >
                  查询
                </button>
              </div>
            </div>
          </div>

          <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
                    <th className="px-4 py-3 font-medium">产品类别</th>
                    <th className="px-4 py-3 font-medium">产品型号</th>
                    <th className="px-4 py-3 font-medium">批次号</th>
                    <th className="px-4 py-3 font-medium">供应商</th>
                    <th className="px-4 py-3 font-medium">客户</th>
                    <th className="px-4 py-3 font-medium">当前状态</th>
                    <th className="px-4 py-3 font-medium">出厂日期</th>
                    <th className="px-4 py-3 font-medium text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {extendedRows.map((row) => (
                    <tr key={row.id} className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70">
                      <td className="px-4 py-4 font-medium text-slate-900">{row.category}</td>
                      <td className="px-4 py-4 text-slate-700">{row.model}</td>
                      <td className="px-4 py-4 text-slate-700">{row.batchNo}</td>
                      <td className="px-4 py-4 text-slate-700">{row.supplier}</td>
                      <td className="px-4 py-4 text-slate-700">{row.customer}</td>
                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            row.status === "风险预警"
                              ? "bg-red-50 text-red-700"
                              : row.status === "生产中"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-700">{row.factoryDate}</td>
                      <td className="px-4 py-4 text-right">
                        <Link
                          href={`/products/${encodeURIComponent(row.sn)}`}
                          className="inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
                        >
                          查看详情
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
