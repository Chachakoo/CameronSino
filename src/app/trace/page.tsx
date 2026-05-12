"use client";

import { useMemo, useState } from "react";
import { mockProducts } from "@/lib/mockData";

const defaultQuery = "CS20260001";

const timeline = [
  {
    name: "领料质检（IQC）",
    status: "完成",
    time: "2026-04-12 08:30",
    operator: "王质检 / IQC-01",
    result: "Pass",
  },
  {
    name: "投产质检（IPQC）",
    status: "异常",
    time: "2026-04-12 09:05",
    operator: "李工 / IPQC-03",
    result: "Fail",
  },
  {
    name: "喷码",
    status: "完成",
    time: "2026-04-12 09:40",
    operator: "喷码机-02",
  },
  {
    name: "贴标",
    status: "完成",
    time: "2026-04-12 10:00",
    operator: "贴标机-01",
  },
  {
    name: "包装",
    status: "完成",
    time: "2026-04-12 10:20",
    operator: "赵包装 / PKG-02",
  },
  {
    name: "装箱",
    status: "完成",
    time: "2026-04-12 10:45",
    operator: "装箱线-04",
  },
  {
    name: "发货",
    status: "完成",
    time: "2026-04-12 14:30",
    operator: "WMS-OUT-01",
  },
];

const graphNodes = [
  { id: "material", name: "原材料", batch: "RM-2026-0412", type: "material", risk: true, x: 50, y: 12 },
  { id: "cell", name: "电芯批次", batch: "CELL-2026-0413", type: "cell", risk: false, x: 50, y: 30 },
  { id: "product", name: "当前产品", batch: "CS20260001", type: "product", risk: false, x: 50, y: 50 },
  { id: "finished", name: "成品流向", batch: "SHIP-2026-0415", type: "finished", risk: false, x: 35, y: 72 },
  { id: "customer", name: "客户", batch: "华东渠道客户", type: "customer", risk: false, x: 65, y: 72 },
];

const traceRows = [
  { stage: "原材料", batch: "RM-2026-0412", source: "宁德新能源材料有限公司", target: "电芯制造", status: "风险", time: "2026-04-11 15:20" },
  { stage: "电芯批次", batch: "CELL-2026-0413", source: "深圳电芯制造中心", target: "PACK-LINE-03", status: "正常", time: "2026-04-12 08:00" },
  { stage: "当前产品", batch: "CS20260001", source: "PACK-LINE-03", target: "成品仓", status: "正常", time: "2026-04-12 10:30" },
  { stage: "成品流向", batch: "SHIP-2026-0415", source: "成品仓", target: "华东渠道客户", status: "正常", time: "2026-04-12 14:30" },
];

const nodeStyles = {
  material: "border-amber-300 bg-amber-50 text-amber-800",
  cell: "border-sky-300 bg-sky-50 text-sky-800",
  product: "border-blue-500 bg-blue-600 text-white shadow-blue-200",
  finished: "border-emerald-300 bg-emerald-50 text-emerald-800",
  customer: "border-violet-300 bg-violet-50 text-violet-800",
};

export default function TraceQueryPage() {
  const [query, setQuery] = useState(defaultQuery);

  const product = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return (
      mockProducts.find((item) => {
        return (
          item.sn.toLowerCase().includes(keyword) ||
          item.model.toLowerCase().includes(keyword) ||
          item.materials.some((material) => material.batch.toLowerCase().includes(keyword))
        );
      }) ?? mockProducts[0]
    );
  }, [query]);

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">Traceability Query</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
              追溯查询页面
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              支持按 SN / Lot / 产品型号快速定位产品，并查看完整上下游链路。
            </p>
          </div>
          <div className="w-full max-w-xl">
            <label htmlFor="trace-query" className="text-sm font-medium text-slate-700">
              查询栏
            </label>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row">
              <input
                id="trace-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="输入 SN / Lot / 产品型号"
                className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none ring-blue-500 transition focus:ring-2"
              />
              <button
                type="button"
                className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700"
              >
                查询
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-3">
          <p className="text-sm font-medium text-slate-500">产品基本信息</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">{product.model}</h2>
          <dl className="mt-6 space-y-4 text-sm">
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-slate-500">产品型号</dt>
              <dd className="mt-1 font-semibold text-slate-900">{product.model}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-slate-500">批次号</dt>
              <dd className="mt-1 font-semibold text-slate-900">{product.sn}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-slate-500">生产时间</dt>
              <dd className="mt-1 font-semibold text-slate-900">{product.production.time}</dd>
            </div>
            <div className="rounded-2xl bg-emerald-50 p-4">
              <dt className="text-emerald-600">状态</dt>
              <dd className="mt-1 font-semibold text-emerald-700">已完成 / 含风险预警</dd>
            </div>
          </dl>
        </aside>

        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">追溯链路图</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">上下游 Graph / Tree</h2>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">原材料</span>
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-sky-700">电芯</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">流向</span>
            </div>
          </div>

          <div className="relative mt-6 h-[520px] overflow-hidden rounded-3xl bg-slate-50 p-4">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M50 18 L50 30" stroke="#94a3b8" strokeWidth="0.6" fill="none" />
              <path d="M50 36 L50 48" stroke="#94a3b8" strokeWidth="0.6" fill="none" />
              <path d="M50 56 L35 70" stroke="#94a3b8" strokeWidth="0.6" fill="none" />
              <path d="M50 56 L65 70" stroke="#94a3b8" strokeWidth="0.6" fill="none" />
            </svg>
            {graphNodes.map((node) => (
              <div
                key={node.id}
                className={`absolute w-36 -translate-x-1/2 -translate-y-1/2 rounded-2xl border p-3 text-center text-sm shadow-sm ${
                  node.risk ? "border-red-400 bg-red-50 text-red-700 ring-4 ring-red-100" : nodeStyles[node.type as keyof typeof nodeStyles]
                }`}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
              >
                <p className="font-semibold">{node.name}</p>
                <p className="mt-1 text-xs opacity-80">{node.batch}</p>
                {node.risk ? (
                  <span className="mt-2 inline-flex rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                    风险批次
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        </article>

        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-4">
          <p className="text-sm font-medium text-slate-500">生产过程时间轴（Timeline）</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">工序节点</h2>
          <ol className="mt-6 space-y-4">
            {timeline.map((step, index) => {
              const isError = step.status === "异常" || step.result === "Fail";
              return (
                <li key={step.name} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${
                        isError
                          ? "border-red-400 bg-red-50 text-red-600"
                          : "border-emerald-300 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {index + 1}
                    </span>
                    {index < timeline.length - 1 ? (
                      <span className={`mt-2 h-14 w-0.5 ${isError ? "bg-red-200" : "bg-slate-200"}`} />
                    ) : null}
                  </div>
                  <div
                    className={`flex-1 rounded-2xl border p-4 ${
                      isError ? "border-red-300 bg-red-50" : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900">{step.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{step.time}</p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          isError ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {step.status}
                      </span>
                    </div>
                    <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                      <span>操作人/设备：{step.operator}</span>
                      {step.result ? (
                        <span className={isError ? "font-semibold text-red-600" : "font-semibold text-emerald-700"}>
                          质检结果：{step.result}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">详细追溯数据</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">链路明细表</h2>
          </div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">环节</th>
                <th className="px-4 py-3 font-medium">批次 / SN</th>
                <th className="px-4 py-3 font-medium">来源</th>
                <th className="px-4 py-3 font-medium">去向</th>
                <th className="px-4 py-3 font-medium">状态</th>
                <th className="px-4 py-3 font-medium">时间</th>
              </tr>
            </thead>
            <tbody>
              {traceRows.map((row) => (
                <tr key={`${row.stage}-${row.batch}`} className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">{row.stage}</td>
                  <td className="px-4 py-3 text-slate-700">{row.batch}</td>
                  <td className="px-4 py-3 text-slate-700">{row.source}</td>
                  <td className="px-4 py-3 text-slate-700">{row.target}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        row.status === "风险" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{row.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
