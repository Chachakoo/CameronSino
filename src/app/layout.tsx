import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DPP System Demo",
  description: "Digital Product Passport front-end demo",
};

const navItems = [
  {
    label: "首页",
    href: "/",
    desc: "运营驾驶舱",
  },
  {
    label: "产品档案",
    href: "/products",
    desc: "档案列表 / 护照 / 追溯",
  },
  {
    label: "批次管理",
    href: "/batches",
    desc: "生产批次与出库批次",
  },
  {
    label: "数据分析",
    href: "/analytics",
    desc: "质量、查询与风险分析",
  },
  {
    label: "系统设置",
    href: "/settings",
    desc: "组织、权限与规则",
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-900">
        <div className="flex min-h-screen">
          <aside className="sticky top-0 hidden h-screen w-72 shrink-0 border-r border-slate-200 bg-slate-950 text-white lg:flex lg:flex-col">
            <div className="border-b border-white/10 p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500 text-sm font-bold shadow-lg shadow-blue-500/30">
                  DPP
                </div>
                <div>
                  <p className="text-sm font-semibold tracking-wide">DPP System</p>
                  <p className="mt-0.5 text-xs text-slate-400">企业产品护照平台</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 space-y-2 p-4">
              {navItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group block rounded-2xl border border-transparent px-4 py-3 transition hover:border-white/10 hover:bg-white/10"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-100">{item.label}</span>
                    <span className="h-2 w-2 rounded-full bg-slate-700 transition group-hover:bg-blue-400" />
                  </div>
                  <p className="mt-1 text-xs leading-5 text-slate-400 group-hover:text-slate-300">
                    {item.desc}
                  </p>
                </Link>
              ))}
            </nav>

            <div className="border-t border-white/10 p-4">
              <div className="rounded-2xl bg-white/8 p-4">
                <p className="text-sm font-semibold text-white">质量管理员</p>
                <p className="mt-1 text-xs text-slate-400">深圳电池智造工厂</p>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur lg:hidden">
              <div className="flex h-16 items-center justify-between px-4">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-blue-600" />
                  <span className="text-sm font-semibold tracking-wide">DPP System</span>
                </div>
                <Link
                  href="/products"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
                >
                  产品档案
                </Link>
              </div>
            </header>

            <main className="w-full px-4 py-6 sm:px-6 lg:px-8">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
