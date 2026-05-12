"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_SN = "CS20260001";

const kpis = [
  {
    label: "DPP批次档案总数",
    value: "12,860",
    change: "+236 本周新增",
    accent: "from-violet-500 to-fuchsia-400",
  },
  {
    label: "本月出库批次数量",
    value: "428",
    change: "+9.3% 较上月",
    accent: "from-emerald-500 to-teal-400",
  },
  {
    label: "今日完成订单数量",
    value: "96",
    change: "已完成率 87%",
    accent: "from-sky-500 to-cyan-400",
  },
  {
    label: "今日追溯查询次数",
    value: "1,286",
    change: "+18.6% 较昨日",
    accent: "from-blue-500 to-cyan-400",
  },
  {
    label: "风险批次数量",
    value: "23",
    change: "4 个待优先处理",
    accent: "from-amber-500 to-orange-400",
  },
];

const productionOverview = [
  {
    label: "当前生产批次",
    value: "38",
    detail: "12 条产线正在执行",
    tone: "bg-blue-50 text-blue-700",
  },
  {
    label: "待出库批次",
    value: "64",
    detail: "今日预计完成 22 批",
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    label: "风险闭环率",
    value: "92.6%",
    detail: "本周异常已关闭 25 单",
    tone: "bg-amber-50 text-amber-700",
  },
];

const quickModules = [
  {
    title: "产品档案中心",
    desc: "统一查看产品护照、批次信息和客户流向。",
    href: "/products",
    action: "进入档案",
  },
  {
    title: "批次管理中心",
    desc: "管理产品批次与供应商来料批次，查看关联产品。",
    href: "/batches",
    action: "进入批次管理",
  },
  {
    title: "异常召回分析",
    desc: "针对风险批次快速评估影响产品、客户与召回范围。",
    href: "/analytics",
    action: "进入数据分析",
  },
];

const trendData = [56, 72, 68, 95, 88, 120, 108];
const trendLabels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export default function Home() {
  const router = useRouter();
  const [sn, setSn] = useState(DEFAULT_SN);

  const handleViewPassport = () => {
    const normalized = sn.trim() || DEFAULT_SN;
    router.push(`/products/${encodeURIComponent(normalized)}`);
  };

  const maxTrend = Math.max(...trendData);

  return (
    <div className="min-h-[calc(100vh-3rem)] bg-slate-50">
      <section className="mx-auto w-full max-w-[1600px] space-y-8">
        <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-blue-900 p-8 text-white shadow-xl shadow-slate-300/40">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-blue-200">
                Enterprise Traceability Dashboard
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                企业追溯监控仪表盘
              </h1>
              <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">
                聚合展示产品档案、批次运营、追溯查询与风险分析等核心指标，帮助管理人员快速掌握生产与追溯全局情况。
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/products"
                  className="inline-flex rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
                >
                  进入产品档案
                </Link>
                <Link
                  href="/trace"
                  className="inline-flex rounded-xl border border-white/15 bg-white/8 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/12"
                >
                  打开追溯查询页
                </Link>
              </div>
            </div>

            <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <label htmlFor="sn-input" className="text-sm font-medium text-slate-200">
                快速查看产品档案
              </label>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  id="sn-input"
                  value={sn}
                  onChange={(e) => setSn(e.target.value)}
                  placeholder="例如：CS20260001"
                  className="h-11 flex-1 rounded-xl border border-white/15 bg-white/10 px-4 text-sm text-white outline-none ring-cyan-300/60 placeholder:text-slate-300 focus:ring-2"
                />
                <button
                  type="button"
                  onClick={handleViewPassport}
                  className="h-11 rounded-xl bg-white px-5 text-sm font-medium text-slate-900 transition hover:bg-slate-100"
                >
                  查看档案
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-12">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-5 xl:col-span-12">
            {kpis.map((item) => (
              <article
                key={item.label}
                className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div
                  className={`absolute inset-x-0 top-0 h-1.5 bg-linear-to-r ${item.accent}`}
                />
                <p className="text-sm font-medium text-slate-500">{item.label}</p>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <p className="text-4xl font-semibold tracking-tight text-slate-900">
                    {item.value}
                  </p>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {item.change}
                  </span>
                </div>
              </article>
            ))}
          </div>

          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">查询趋势图</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                  最近 7 日追溯查询趋势
                </h2>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                较上周 +12.4%
              </span>
            </div>

            <div className="mt-8 rounded-2xl bg-slate-50 p-5">
              <div className="relative h-72 border-l border-b border-slate-200 pl-2 pb-8">
                <div className="absolute inset-x-2 top-0 h-px bg-slate-200" />
                <div className="absolute inset-x-2 top-1/4 h-px bg-slate-200" />
                <div className="absolute inset-x-2 top-1/2 h-px bg-slate-200" />
                <div className="absolute inset-x-2 top-3/4 h-px bg-slate-200" />
                <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 600 260" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="trendFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.32" />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="trendLine" x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0%" stopColor="#2563eb" />
                      <stop offset="100%" stopColor="#06b6d4" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M20 210 L113 175 L206 185 L300 115 L393 132 L486 55 L580 82 L580 260 L20 260 Z"
                    fill="url(#trendFill)"
                  />
                  <path
                    d="M20 210 L113 175 L206 185 L300 115 L393 132 L486 55 L580 82"
                    fill="none"
                    stroke="url(#trendLine)"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="5"
                  />
                  {trendData.map((value, index) => {
                    const x = 20 + index * (560 / (trendData.length - 1));
                    const y = 230 - (value / maxTrend) * 175;
                    return (
                      <g key={trendLabels[index]}>
                        <circle cx={x} cy={y} r="7" fill="#fff" stroke="#0284c7" strokeWidth="4" />
                      </g>
                    );
                  })}
                </svg>
                <div className="absolute inset-x-0 bottom-0 grid grid-cols-7 gap-2 pl-3 text-center text-xs text-slate-400">
                  {trendLabels.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
                <div className="absolute inset-x-0 top-2 grid grid-cols-7 gap-2 pl-3 text-center text-xs font-medium text-slate-600">
                  {trendData.map((value, index) => (
                    <span key={`${trendLabels[index]}-${value}`}>{value}</span>
                  ))}
                </div>
              </div>
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">运营概览</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                  生产与风险闭环
                </h2>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                实时同步
              </span>
            </div>

            <div className="mt-6 grid gap-4">
              {productionOverview.map((item) => (
                <div key={item.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500">{item.label}</p>
                      <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                        {item.value}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${item.tone}`}>
                      {item.detail}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-12">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">快捷工作台</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                  常用业务入口
                </h2>
              </div>
              <span className="text-sm text-slate-500">围绕产品档案、批次管理、数据分析快速进入核心页面</span>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              {quickModules.map((module) => (
                <Link
                  key={module.title}
                  href={module.href}
                  className="group rounded-2xl border border-slate-200 bg-slate-50 p-5 transition hover:border-blue-200 hover:bg-blue-50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{module.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500">{module.desc}</p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-blue-700 shadow-sm">
                      {module.action}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </article>
        </div>
      </section>
    </div>
  );
}
