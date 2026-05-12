import Link from "next/link";
import { getProductBySn } from "@/lib/mockData";
import ProductSnQrCode from "@/components/product-sn-qrcode";

type ProductArchiveDetailPageProps = {
  params: Promise<{ sn: string }>;
};

export default async function ProductArchiveDetailPage({ params }: ProductArchiveDetailPageProps) {
  const { sn } = await params;
  const product = getProductBySn(sn);

  if (!product) {
    return (
      <section className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-medium text-slate-500">产品档案详情</p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">未找到产品档案</h1>
        <p className="mt-3 text-sm text-slate-600">
          当前 SN：<span className="font-medium">{sn}</span> 暂无数据，请返回产品档案列表重新选择。
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
        >
          返回产品档案
        </Link>
      </section>
    );
  }

  const hasRisk = product.trace.some((node) => node.risk);
  const batchNo = product.trace[0]?.batch ?? product.sn;

  return (
    <section className="space-y-6">
      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">产品档案详情</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              {product.model}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              SN：{product.sn} · 批次：{batchNo} · {product.production.factory}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/products"
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              返回列表
            </Link>
            <Link
              href={`/trace/${encodeURIComponent(product.sn)}`}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
            >
              查看追溯链路
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-500">档案概览</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">产品基础信息</h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                hasRisk ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {hasRisk ? "风险预警" : "已完成"}
            </span>
          </div>

          <dl className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-500">产品型号</dt>
              <dd className="mt-2 font-semibold text-slate-900">{product.model}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-500">批次号</dt>
              <dd className="mt-2 font-semibold text-slate-900">{batchNo}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-500">容量</dt>
              <dd className="mt-2 font-semibold text-slate-900">{product.capacity}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-500">生产工厂</dt>
              <dd className="mt-2 font-semibold text-slate-900">{product.production.factory}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-500">生产产线</dt>
              <dd className="mt-2 font-semibold text-slate-900">{product.production.line}</dd>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <dt className="text-sm text-slate-500">生产时间</dt>
              <dd className="mt-2 font-semibold text-slate-900">{product.production.time}</dd>
            </div>
          </dl>
        </article>

        <aside className="xl:col-span-4">
          <ProductSnQrCode sn={product.sn} />
        </aside>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">产品护照</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">DPP 护照摘要</h2>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              已生成
            </span>
          </div>
          <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-slate-500">护照编号</p>
              <p className="mt-2 font-semibold text-slate-900">DPP-{product.sn}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-slate-500">合规标签</p>
              <div className="mt-2 flex gap-2">
                <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">CE</span>
                <span className="rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">RoHS</span>
              </div>
            </div>
          </div>
        </article>

        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-500">追溯链路</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">链路状态摘要</h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                hasRisk ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {hasRisk ? "异常待核查" : "链路完整"}
            </span>
          </div>
          <div className="mt-5 space-y-3">
            {product.trace.map((node) => (
              <div
                key={node.batch}
                className={`rounded-2xl border p-4 text-sm ${
                  node.risk ? "border-red-200 bg-red-50" : "border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-semibold text-slate-900">{node.name}</span>
                  <span className={node.risk ? "text-red-600" : "text-slate-500"}>
                    {node.risk ? "风险" : "正常"}
                  </span>
                </div>
                <p className="mt-1 text-slate-500">{node.batch}</p>
              </div>
            ))}
          </div>
        </article>
      </div>

      <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-medium text-slate-500">原材料信息</p>
        <h2 className="mt-1 text-xl font-semibold text-slate-900">物料批次明细</h2>
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-600">
                <th className="px-4 py-3 font-medium">名称</th>
                <th className="px-4 py-3 font-medium">供应商</th>
                <th className="px-4 py-3 font-medium">批次</th>
              </tr>
            </thead>
            <tbody>
              {product.materials.map((material) => (
                <tr key={`${material.name}-${material.batch}`} className="border-b border-slate-100">
                  <td className="px-4 py-3 font-medium text-slate-900">{material.name}</td>
                  <td className="px-4 py-3 text-slate-700">{material.supplier}</td>
                  <td className="px-4 py-3 text-slate-700">{material.batch}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
