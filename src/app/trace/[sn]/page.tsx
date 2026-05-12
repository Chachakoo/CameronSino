"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useParams } from "next/navigation";
import { getProductBySn, getTraceBySn, type TraceNode } from "@/lib/mockData";

export default function TracePage() {
  const params = useParams<{ sn: string }>();
  const sn = params?.sn ?? "";
  const product = getProductBySn(sn);
  const traceTree = getTraceBySn(sn);
  const captureRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const traceChain: TraceNode[] = [];
  let current: TraceNode | undefined = traceTree[0];
  while (current) {
    traceChain.push(current);
    current = current.children?.[0];
  }
  const hasRiskNode = traceChain.some((node) => node.risk);

  const handleExportScreenshot = async () => {
    if (!captureRef.current || !product) return;
    setIsExporting(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const canvas = await html2canvas(captureRef.current, {
        backgroundColor: "#f8fafc",
        scale: 2,
      });
      const link = document.createElement("a");
      link.download = `trace-${product.sn}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } finally {
      setIsExporting(false);
    }
  };

  if (!product) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">未找到追溯数据</h1>
        <p className="mt-3 text-sm text-slate-600">
          当前 SN：<span className="font-medium">{sn}</span> 暂无可展示链路。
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
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white shadow-sm">
        <p className="text-sm text-blue-100">全生命周期追溯链路</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
          {product.model} · {product.sn}
        </h1>
        <p className="mt-2 text-sm text-blue-100">
          从原材料到出货的关键流程节点，适用于 DPP 演示与管理层汇报。
        </p>
      </div>

      {hasRiskNode ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 shadow-sm">
          <p className="text-sm font-medium text-red-700">
            检测到该产品涉及风险批次，可快速定位问题来源
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleExportScreenshot}
          disabled={isExporting}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isExporting ? "导出中..." : "导出截图"}
        </button>
        <Link
          href={`/products/${encodeURIComponent(product.sn)}`}
          className="inline-block rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          返回产品档案详情
        </Link>
      </div>

      <div ref={captureRef} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <ol className="space-y-5">
          {traceChain.map((node, index) => (
            <li
              key={`${node.name}-${node.batch}`}
              className="trace-enter flex gap-4 opacity-0"
              style={{ animationDelay: `${index * 180}ms` }}
            >
              <div className="flex flex-col items-center">
                <span
                  className={`mt-1 h-3 w-3 rounded-full border-2 ${
                    node.risk ? "border-red-600 bg-red-100" : "border-blue-600 bg-white"
                  }`}
                />
                {index < traceChain.length - 1 ? (
                  <span
                    className={`mt-1 h-24 w-0.5 ${
                      node.risk
                        ? "bg-gradient-to-b from-red-500 to-slate-300"
                        : "bg-gradient-to-b from-blue-500 to-slate-300"
                    }`}
                  />
                ) : null}
              </div>
              <div
                className={`flex-1 rounded-xl p-5 shadow-sm ${
                  node.risk
                    ? "border border-red-300 bg-red-50"
                    : "border border-slate-200 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{node.name}</h2>
                    {node.risk ? (
                      <span className="rounded-md border border-red-200 bg-red-100 px-2 py-1 text-xs font-medium text-red-700">
                        ⚠ 风险
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      node.risk
                        ? "bg-red-100 text-red-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    节点 {index + 1}
                  </span>
                </div>
                <dl className="mt-4 grid gap-2 text-sm md:grid-cols-3">
                  <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
                    <dt className="text-xs text-slate-500">名称</dt>
                    <dd className="mt-1 font-medium text-slate-900">{node.name}</dd>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
                    <dt className="text-xs text-slate-500">批次</dt>
                    <dd className="mt-1 font-medium text-slate-900">{node.batch}</dd>
                  </div>
                  <div className="rounded-md border border-slate-200 bg-white px-3 py-2">
                    <dt className="text-xs text-slate-500">供应商</dt>
                    <dd className="mt-1 font-medium text-slate-900">
                      {node.supplier ?? "-"}
                    </dd>
                  </div>
                </dl>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
