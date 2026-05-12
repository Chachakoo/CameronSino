const productionCards = [
  {
    label: "当前生产中的产品批次",
    value: "38",
    detail: "覆盖动力电池、电芯、模组产线",
    accent: "from-blue-500 to-cyan-400",
  },
  {
    label: "今日产出批次数",
    value: "16",
    detail: "已完成入库与档案同步",
    accent: "from-emerald-500 to-teal-400",
  },
  {
    label: "待产出批次数",
    value: "22",
    detail: "待排产 / 待完工批次",
    accent: "from-amber-500 to-orange-400",
  },
  {
    label: "异常与召回事件",
    value: "7",
    detail: "包含质量异常与召回演练",
    accent: "from-rose-500 to-pink-400",
  },
];

const affectedProducts = [
  {
    sn: "CS20260001",
    model: "Battery-X100",
    batchNo: "PACK-2026-0414",
    status: "待召回",
    customer: "华东渠道客户",
  },
  {
    sn: "CS20260002",
    model: "Battery-X100",
    batchNo: "PACK-2026-0414",
    status: "待通知",
    customer: "华南储能客户",
  },
  {
    sn: "CS20260008",
    model: "Battery-X100",
    batchNo: "PACK-2026-0414",
    status: "已冻结",
    customer: "欧洲新能源客户",
  },
];

const affectedCustomers = [
  {
    name: "华东渠道客户",
    region: "上海 / 江苏 / 浙江",
    products: 168,
    contact: "张经理",
  },
  {
    name: "华南储能客户",
    region: "深圳 / 广州 / 佛山",
    products: 72,
    contact: "李经理",
  },
  {
    name: "欧洲新能源客户",
    region: "德国 / 荷兰",
    products: 46,
    contact: "Alice",
  },
];

const recallRows = [
  { stage: "原材料", node: "RM-2026-0412", status: "风险源头", color: "bg-red-50 text-red-700" },
  { stage: "电芯批次", node: "CELL-2026-0413", status: "受影响", color: "bg-amber-50 text-amber-700" },
  { stage: "产品批次", node: "PACK-2026-0414", status: "待召回", color: "bg-orange-50 text-orange-700" },
  { stage: "客户", node: "华东 / 华南 / 欧洲", status: "通知中", color: "bg-blue-50 text-blue-700" },
];

export default function AnalyticsPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-cyan-900 p-8 text-white shadow-xl shadow-slate-300/30">
        <p className="text-sm font-medium text-cyan-200">Analytics Center</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">数据分析</h1>
        <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">
          以生产进度、批次产出、异常分析和召回影响范围为核心，辅助质量管理、供应链协同和召回决策。
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {productionCards.map((card) => (
          <article key={card.label} className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className={`absolute inset-x-0 top-0 h-1.5 bg-linear-to-r ${card.accent}`} />
            <p className="text-sm font-medium text-slate-500">{card.label}</p>
            <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-900">{card.value}</p>
            <p className="mt-3 text-sm text-slate-500">{card.detail}</p>
          </article>
        ))}
      </div>

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm font-medium text-rose-600">异常与召回分析</p>
            <h2 className="mt-1 text-2xl font-semibold text-slate-900">风险批次影响范围分析</h2>
            <p className="mt-2 text-sm text-slate-500">输入风险批次后，可查看受影响产品、客户和简化追溯链路。</p>
          </div>
          <div className="flex w-full max-w-2xl flex-col gap-3 sm:flex-row">
            <input
              placeholder="输入风险批次，例如 RM-2026-0412"
              className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none ring-rose-400 transition focus:ring-2"
            />
            <button type="button" className="h-11 rounded-xl bg-rose-600 px-5 text-sm font-medium text-white transition hover:bg-rose-700">
              分析
            </button>
            <button type="button" className="h-11 rounded-xl border border-slate-300 px-5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
              导出召回清单
            </button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">受影响产品数</p>
                <p className="mt-3 text-4xl font-semibold text-slate-900">286</p>
                <p className="mt-2 text-sm text-slate-500">涉及 Battery-X100 相关产品序列</p>
              </article>
              <article className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-sm text-slate-500">受影响客户数</p>
                <p className="mt-3 text-4xl font-semibold text-slate-900">3</p>
                <p className="mt-2 text-sm text-slate-500">覆盖华东、华南及欧洲区域客户</p>
              </article>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5">
                  <p className="text-sm font-medium text-slate-500">受影响产品列表</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">产品明细</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
                        <th className="px-4 py-3 font-medium">SN</th>
                        <th className="px-4 py-3 font-medium">型号</th>
                        <th className="px-4 py-3 font-medium">批次</th>
                        <th className="px-4 py-3 font-medium">状态</th>
                      </tr>
                    </thead>
                    <tbody>
                      {affectedProducts.map((item) => (
                        <tr key={item.sn} className="border-b border-slate-100 last:border-b-0">
                          <td className="px-4 py-3 font-medium text-slate-900">{item.sn}</td>
                          <td className="px-4 py-3 text-slate-700">{item.model}</td>
                          <td className="px-4 py-3 text-slate-700">{item.batchNo}</td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700">
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 p-5">
                  <p className="text-sm font-medium text-slate-500">受影响客户列表</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900">客户明细</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
                        <th className="px-4 py-3 font-medium">客户</th>
                        <th className="px-4 py-3 font-medium">区域</th>
                        <th className="px-4 py-3 font-medium">受影响产品</th>
                        <th className="px-4 py-3 font-medium">联系人</th>
                      </tr>
                    </thead>
                    <tbody>
                      {affectedCustomers.map((item) => (
                        <tr key={item.name} className="border-b border-slate-100 last:border-b-0">
                          <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                          <td className="px-4 py-3 text-slate-700">{item.region}</td>
                          <td className="px-4 py-3 text-slate-700">{item.products}</td>
                          <td className="px-4 py-3 text-slate-700">{item.contact}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
            </div>
          </div>

          <aside className="rounded-3xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">简化追溯链路图</p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900">召回影响路径</h3>
            <div className="mt-5 space-y-4">
              {recallRows.map((row) => (
                <div key={row.node} className="relative rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-slate-500">{row.stage}</p>
                      <p className="mt-1 font-semibold text-slate-900">{row.node}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${row.color}`}>
                      {row.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </article>
    </section>
  );
}
