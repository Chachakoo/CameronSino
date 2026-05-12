const ruleSummary = [
  { label: "启用中的 SN 规则", value: "6" },
  { label: "启用中的批次规则", value: "6" },
  { label: "适用工厂", value: "4" },
  { label: "最近发布时间", value: "2026-04-27" },
];

const segmentRows = [
  {
    name: "前缀段",
    example: "CS / CELL / MOD",
    source: "产品类别",
    rule: "按产品线自动取值",
  },
  {
    name: "日期段",
    example: "20260428",
    source: "生产日期",
    rule: "yyyyMMdd 格式",
  },
  {
    name: "工厂段",
    example: "SZ01",
    source: "工厂主数据",
    rule: "固定 4 位编码",
  },
  {
    name: "产线段",
    example: "L03",
    source: "产线主数据",
    rule: "固定 3 位编码",
  },
  {
    name: "流水号段",
    example: "000156",
    source: "系统生成",
    rule: "每日重置 / 6 位补零",
  },
];

const snTemplates = [
  {
    title: "成品 SN 编码规则",
    format: "CS-{日期段}-{工厂段}-{产线段}-{流水号段}",
    sample: "CS-20260428-SZ01-L03-000156",
    scope: "动力电池 / 储能电池",
    status: "启用中",
  },
  {
    title: "电芯 SN 编码规则",
    format: "CELL-{日期段}-{工厂段}-{流水号段}",
    sample: "CELL-20260428-SZ01-001248",
    scope: "方形电芯 / 圆柱电芯",
    status: "启用中",
  },
];

const batchTemplates = [
  {
    title: "产品批次编码规则",
    format: "LOT-{日期段}-{工厂段}-{班次段}-{流水号段}",
    sample: "LOT-20260428-SZ01-A-0008",
    scope: "产品批次",
    status: "启用中",
  },
  {
    title: "来料批次映射规则",
    format: "SUP-{供应商段}-{日期段}-{流水号段}",
    sample: "SUP-ND-20260428-0042",
    scope: "供应商来料",
    status: "草稿",
  },
];

const publishInfo = [
  "支持按产品类别选择编码模板",
  "支持设置编码段长度、顺序与分隔符",
  "支持配置流水号重置周期与是否允许重复",
  "支持预览样例编码并发布生效",
];

export default function CodingRulesPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-blue-900 p-8 text-white shadow-xl shadow-slate-300/30">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-4xl">
            <p className="text-sm font-medium text-blue-200">Coding Rules Configuration</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">编码规则配置</h1>
            <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
              统一配置 SN 与批次编码规则，规范编码段来源、长度、顺序和重置机制，保证各工厂、产线和产品类别下的编码结构统一、可追溯、可校验。
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:w-[440px]">
            {ruleSummary.map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                <p className="text-xs text-slate-300">{item.label}</p>
                <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">配置导航</p>
            <div className="mt-4 space-y-3">
              <a href="#segments" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">
                编码段定义
              </a>
              <a href="#sn-rules" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">
                SN 规则模板
              </a>
              <a href="#batch-rules" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">
                批次规则模板
              </a>
              <a href="#publish" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700">
                发布与校验
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">可配置能力</p>
            <div className="mt-4 space-y-3">
              {publishInfo.map((item) => (
                <div key={item} className="rounded-2xl bg-blue-50 px-4 py-3 text-sm font-medium text-blue-700">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </aside>

        <div className="space-y-6">
          <article id="segments" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">编码段定义</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">基础编码段配置</h2>
              </div>
              <button type="button" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                新增编码段
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
                    <th className="px-4 py-3 font-medium">编码段</th>
                    <th className="px-4 py-3 font-medium">示例</th>
                    <th className="px-4 py-3 font-medium">数据来源</th>
                    <th className="px-4 py-3 font-medium">规则说明</th>
                  </tr>
                </thead>
                <tbody>
                  {segmentRows.map((row) => (
                    <tr key={row.name} className="border-b border-slate-100 last:border-b-0">
                      <td className="px-4 py-4 font-medium text-slate-900">{row.name}</td>
                      <td className="px-4 py-4 text-slate-700">{row.example}</td>
                      <td className="px-4 py-4 text-slate-700">{row.source}</td>
                      <td className="px-4 py-4 text-slate-700">{row.rule}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article id="sn-rules" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">SN 规则模板</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">产品 SN 编码模板</h2>
              </div>
              <button type="button" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800">
                新建 SN 模板
              </button>
            </div>

            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              {snTemplates.map((template) => (
                <div key={template.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-slate-900">{template.title}</h3>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                      {template.status}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3 text-sm text-slate-600">
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">编码格式</p>
                      <p className="mt-2 font-medium text-slate-900">{template.format}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">样例预览</p>
                      <p className="mt-2 font-medium text-slate-900">{template.sample}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">适用范围</p>
                      <p className="mt-2 font-medium text-slate-900">{template.scope}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article id="batch-rules" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">批次规则模板</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">批次编码模板</h2>
              </div>
              <button type="button" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800">
                新建批次模板
              </button>
            </div>

            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              {batchTemplates.map((template) => (
                <div key={template.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-slate-900">{template.title}</h3>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        template.status === "启用中" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {template.status}
                    </span>
                  </div>
                  <div className="mt-4 space-y-3 text-sm text-slate-600">
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">编码格式</p>
                      <p className="mt-2 font-medium text-slate-900">{template.format}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">样例预览</p>
                      <p className="mt-2 font-medium text-slate-900">{template.sample}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">适用范围</p>
                      <p className="mt-2 font-medium text-slate-900">{template.scope}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article id="publish" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">发布与校验</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">规则生效控制</h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                  预览样例编码
                </button>
                <button type="button" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700">
                  发布规则
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">当前版本</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">V2026.04.28</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">生效范围</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">深圳 / 苏州工厂</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">发布方式</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">审批后生效</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
