const roleCards = [
  {
    role: "系统管理员",
    desc: "管理系统设置、角色权限、编码规则发布与配置审批。",
    menus: ["首页", "产品档案", "批次管理", "数据分析", "系统设置"],
    scope: "全部工厂 / 全部数据",
    actions: "增删改查 / 发布 / 审批",
  },
  {
    role: "质量管理员",
    desc: "关注产品追溯、异常批次和召回分析，可处理质量相关业务。",
    menus: ["首页", "产品档案", "批次管理", "数据分析"],
    scope: "所属工厂 / 质量数据",
    actions: "查看 / 导出 / 异常处理",
  },
  {
    role: "供应链专员",
    desc: "负责供应商来料批次、出库批次和客户流向相关信息维护。",
    menus: ["产品档案", "批次管理"],
    scope: "所属供应链范围",
    actions: "查看 / 编辑 / 导出",
  },
  {
    role: "只读审计员",
    desc: "用于审计检查和回溯查看，仅允许读取关键模块数据。",
    menus: ["首页", "产品档案", "数据分析"],
    scope: "审计授权范围",
    actions: "只读 / 导出",
  },
];

const menuMatrix = [
  { menu: "首页", admin: true, quality: true, supply: false, audit: true },
  { menu: "产品档案", admin: true, quality: true, supply: true, audit: true },
  { menu: "批次管理", admin: true, quality: true, supply: true, audit: false },
  { menu: "数据分析", admin: true, quality: true, supply: false, audit: true },
  { menu: "系统设置", admin: true, quality: false, supply: false, audit: false },
];

const dataScopes = [
  {
    title: "按工厂授权",
    detail: "可限制仅查看深圳工厂、苏州工厂或指定事业部的数据。",
  },
  {
    title: "按产品类别授权",
    detail: "可限制仅访问动力电池、电芯、模组等指定类别。",
  },
  {
    title: "按客户范围授权",
    detail: "可限制仅查看指定客户、区域或渠道的流向数据。",
  },
  {
    title: "按功能动作授权",
    detail: "区分查看、编辑、导出、发布、审批等操作权限。",
  },
];

const auditItems = [
  "角色变更审批",
  "权限发布记录",
  "导出操作留痕",
  "敏感配置修改日志",
];

export default function PermissionsPage() {
  return (
    <section className="space-y-6">
      <div className="rounded-[28px] bg-linear-to-br from-slate-950 via-slate-900 to-violet-900 p-8 text-white shadow-xl shadow-slate-300/30">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-4xl">
            <p className="text-sm font-medium text-violet-200">Permission Configuration</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">权限配置</h1>
            <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
              通过角色、菜单、数据范围和操作动作四个维度控制系统访问权限，确保不同岗位用户只能访问与自身职责相关的数据与配置能力。
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:w-[420px]">
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">系统角色</p>
              <p className="mt-3 text-3xl font-semibold text-white">8</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">菜单权限项</p>
              <p className="mt-3 text-3xl font-semibold text-white">26</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">数据范围模板</p>
              <p className="mt-3 text-3xl font-semibold text-white">11</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
              <p className="text-xs text-slate-300">待审批变更</p>
              <p className="mt-3 text-3xl font-semibold text-white">2</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="space-y-6">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">配置导航</p>
            <div className="mt-4 space-y-3">
              <a href="#roles" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700">
                角色权限设计
              </a>
              <a href="#menus" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700">
                菜单权限矩阵
              </a>
              <a href="#scope" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700">
                数据范围配置
              </a>
              <a href="#audit" className="block rounded-2xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-violet-50 hover:text-violet-700">
                审批与审计控制
              </a>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">审计能力</p>
            <div className="mt-4 space-y-3">
              {auditItems.map((item) => (
                <div key={item} className="rounded-2xl bg-violet-50 px-4 py-3 text-sm font-medium text-violet-700">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </aside>

        <div className="space-y-6">
          <article id="roles" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">角色权限设计</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">角色模板</h2>
              </div>
              <button type="button" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800">
                新建角色
              </button>
            </div>

            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              {roleCards.map((role) => (
                <div key={role.role} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold text-slate-900">{role.role}</h3>
                    <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">角色模板</span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{role.desc}</p>
                  <div className="mt-4 space-y-3 text-sm text-slate-600">
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">菜单范围</p>
                      <p className="mt-2 font-medium text-slate-900">{role.menus.join("、")}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">数据范围</p>
                      <p className="mt-2 font-medium text-slate-900">{role.scope}</p>
                    </div>
                    <div className="rounded-xl bg-white p-4">
                      <p className="text-slate-500">操作权限</p>
                      <p className="mt-2 font-medium text-slate-900">{role.actions}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article id="menus" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">菜单权限矩阵</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">模块访问控制</h2>
              </div>
              <button type="button" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                编辑矩阵
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
                    <th className="px-4 py-3 font-medium">菜单模块</th>
                    <th className="px-4 py-3 font-medium">系统管理员</th>
                    <th className="px-4 py-3 font-medium">质量管理员</th>
                    <th className="px-4 py-3 font-medium">供应链专员</th>
                    <th className="px-4 py-3 font-medium">只读审计员</th>
                  </tr>
                </thead>
                <tbody>
                  {menuMatrix.map((row) => (
                    <tr key={row.menu} className="border-b border-slate-100 last:border-b-0">
                      <td className="px-4 py-4 font-medium text-slate-900">{row.menu}</td>
                      <td className="px-4 py-4">{row.admin ? "可访问" : "-"}</td>
                      <td className="px-4 py-4">{row.quality ? "可访问" : "-"}</td>
                      <td className="px-4 py-4">{row.supply ? "可访问" : "-"}</td>
                      <td className="px-4 py-4">{row.audit ? "可访问" : "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article id="scope" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">数据范围配置</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">范围授权模型</h2>
              </div>
              <button type="button" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800">
                新建范围模板
              </button>
            </div>

            <div className="mt-5 grid gap-4 xl:grid-cols-2">
              {dataScopes.map((item) => (
                <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{item.detail}</p>
                </div>
              ))}
            </div>
          </article>

          <article id="audit" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-500">审批与审计控制</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">变更留痕与审批流程</h2>
              </div>
              <button type="button" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100">
                查看审计日志
              </button>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">权限变更方式</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">审批后发布</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">日志保留周期</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">365 天</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-sm text-slate-500">敏感操作提醒</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">启用中</p>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
