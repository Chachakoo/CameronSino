import Link from "next/link";

const settingCards = [
  {
    title: "编码规则配置",
    description:
      "统一管理 SN 与批次编码规则，规范前缀、日期段、工厂段、产线段与流水号生成方式，保证产品与批次编码全局一致。",
    badge: "编码统一规范",
    href: "/settings/coding-rules",
    highlights: ["SN 编码结构", "批次编码结构", "工厂/产线编码段", "流水号与校验规则"],
  },
  {
    title: "权限配置",
    description:
      "控制不同角色的菜单访问、数据范围与操作权限，确保档案、批次、分析和配置能力按岗位进行隔离与授权。",
    badge: "访问可控",
    href: "/settings/permissions",
    highlights: ["角色权限", "菜单权限", "数据范围", "审批与审计入口"],
  },
];

const summaryCards = [
  { label: "启用中的编码规则", value: "12" },
  { label: "系统角色数量", value: "8" },
  { label: "受控菜单模块", value: "5" },
  { label: "最近变更配置", value: "3" },
];

export default function SettingsPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-indigo-900 p-8 text-white shadow-xl shadow-slate-300/30">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-4xl">
            <p className="text-sm font-medium text-indigo-200">System Settings Center</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">系统设置</h1>
            <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
              当前仅保留两类核心设置：编码规则配置与权限配置。前者负责统一产品与批次编码标准，后者负责菜单访问、数据范围与角色授权管理。
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:w-[420px]">
            {summaryCards.map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                <p className="text-xs text-slate-300">{item.label}</p>
                <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {settingCards.map((card) => (
          <article key={card.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{card.title}</h2>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                    {card.badge}
                  </span>
                </div>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">{card.description}</p>
              </div>
              <Link
                href={card.href}
                className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                进入配置
              </Link>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {card.highlights.map((item) => (
                <div key={item} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-700">{item}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
