"use client";

import { QRCodeSVG } from "qrcode.react";

type ProductSnQrCodeProps = {
  sn: string;
};

export default function ProductSnQrCode({ sn }: ProductSnQrCodeProps) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-900">DPP 扫码入口</h2>
      <p className="mt-2 text-xs text-slate-500">扫码可快速打开该产品护照</p>
      <div className="mt-4 flex justify-center rounded-lg border border-slate-200 bg-slate-50 p-4">
        <QRCodeSVG value={sn} size={176} bgColor="#ffffff" fgColor="#0f172a" />
      </div>
      <p className="mt-3 text-center text-xs text-slate-500">SN: {sn}</p>
    </article>
  );
}
