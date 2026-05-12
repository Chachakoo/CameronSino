import Link from "next/link";
import { getProductBySn } from "@/lib/mockData";
import ProductSnQrCode from "@/components/product-sn-qrcode";

type ProductPageProps = {
  params: Promise<{ sn: string }>;
};

export default async function ProductPassportPage({ params }: ProductPageProps) {
  const { sn } = await params;
  const product = getProductBySn(sn);

  if (!product) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">未找到产品护照</h1>
        <p className="mt-3 text-sm text-slate-600">
          当前 SN：<span className="font-medium">{sn}</span> 暂无数据，请返回首页重新输入。
        </p>
        <Link
          href="/products"
          className="mt-6 inline-block rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
        >
          返回产品档案
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <p className="text-sm text-slate-500">产品护照</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {product.model}
          </h1>
          <p className="mt-2 text-sm text-slate-600">SN：{product.sn}</p>
        </div>
        <div className="lg:col-span-1">
          <ProductSnQrCode sn={product.sn} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">产品基本信息</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">SN</dt>
              <dd className="font-medium text-slate-900">{product.sn}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">型号</dt>
              <dd className="font-medium text-slate-900">{product.model}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">容量</dt>
              <dd className="font-medium text-slate-900">{product.capacity}</dd>
            </div>
          </dl>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">生产信息</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">工厂</dt>
              <dd className="font-medium text-slate-900">{product.production.factory}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">产线</dt>
              <dd className="font-medium text-slate-900">{product.production.line}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">时间</dt>
              <dd className="font-medium text-slate-900">{product.production.time}</dd>
            </div>
          </dl>
        </article>
      </div>

      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">原材料信息</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-y border-slate-200 bg-slate-50 text-left text-slate-600">
                <th className="px-3 py-2 font-medium">名称</th>
                <th className="px-3 py-2 font-medium">供应商</th>
                <th className="px-3 py-2 font-medium">批次</th>
              </tr>
            </thead>
            <tbody>
              {product.materials.map((material) => (
                <tr key={`${material.name}-${material.batch}`} className="border-b border-slate-100">
                  <td className="px-3 py-2 text-slate-900">{material.name}</td>
                  <td className="px-3 py-2 text-slate-700">{material.supplier}</td>
                  <td className="px-3 py-2 text-slate-700">{material.batch}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">合规信息</h2>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700">
            CE
          </span>
          <span className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-medium text-emerald-700">
            RoHS
          </span>
        </div>
      </article>

      <Link
        href={`/products/${encodeURIComponent(product.sn)}`}
        className="inline-block rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
      >
        查看产品档案详情
      </Link>
    </section>
  );
}
