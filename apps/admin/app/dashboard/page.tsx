"use client";

import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { getStoredUser } from "../lib/auth";

const cards = [
  { label: "Orders", value: "Ready", detail: "Connect order analytics next", accent: "bg-blue-500" },
  { label: "Revenue", value: "Ready", detail: "Awaiting dashboard API wiring", accent: "bg-emerald-500" },
  { label: "Customers", value: "Ready", detail: "Customer management API tested", accent: "bg-violet-500" },
  { label: "Payments", value: "Ready", detail: "Payment lifecycle API tested", accent: "bg-amber-500" }
];

export default function DashboardPage() {
  const user = getStoredUser();

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 bg-slate-950 px-5 py-4 text-white sm:px-6">
              <p className="text-sm font-semibold">ShopPilot Control Room</p>
              <p className="mt-1 text-xs text-slate-300">Your CMS foundation is online and ready for the next screen.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="px-5 py-5 sm:px-6">
                <h1 className="text-2xl font-semibold leading-tight text-slate-950 sm:text-3xl">Welcome, {user?.name ?? "Admin"}</h1>
                <p className="mt-1 text-sm text-slate-500">Your ShopPilot CMS workspace is ready.</p>
              </div>
              <span className="mx-5 mb-5 w-fit rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold uppercase text-slate-700 sm:mx-6 sm:mb-0">
                {user?.role ?? "admin"}
              </span>
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <article key={card.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-slate-500">{card.label}</p>
                  <span className={`h-2.5 w-2.5 rounded-full ${card.accent}`} />
                </div>
                <p className="mt-4 text-2xl font-semibold text-slate-950">{card.value}</p>
                <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">{card.detail}</p>
              </article>
            ))}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">CMS Setup Progress</h2>
                <p className="mt-1 text-sm text-slate-500">Core areas are ready to become full admin screens.</p>
              </div>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">Content</p>
                <p className="mt-1 text-sm text-slate-500">Settings, banners, pages, FAQs</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">Commerce</p>
                <p className="mt-1 text-sm text-slate-500">Products, orders, inventory, coupons</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-slate-950">Operations</p>
                <p className="mt-1 text-sm text-slate-500">Customers, payments, invoices, returns</p>
              </div>
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
