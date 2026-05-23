"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { getStoredUser, logout } from "../lib/auth";

const navItems = [
  {
    group: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: "D" }]
  },
  {
    group: "Commerce",
    items: [
      { label: "Products", href: "/products", icon: "P" },
      { label: "Categories", href: "/categories", icon: "C" },
      { label: "Orders", href: "/orders", icon: "O" },
      { label: "Customers", href: "/customers", icon: "U" },
      { label: "Payments", href: "/payments", icon: "M" },
      { label: "Returns", href: "/returns", icon: "R" },
      { label: "Invoices", href: "/invoices", icon: "I" },
      { label: "Inventory", href: "/inventory", icon: "S" },
      { label: "Coupons", href: "/coupons", icon: "K" },
      { label: "Reviews", href: "/reviews", icon: "V" }
    ]
  },
  {
    group: "Content",
    items: [
      { label: "Banners", href: "/banners", icon: "B" },
      { label: "Pages", href: "/pages", icon: "G" },
      { label: "FAQs", href: "/faqs", icon: "F" },
      { label: "Newsletter", href: "/newsletter", icon: "N" },
      { label: "Contact Messages", href: "/contact", icon: "T" },
      { label: "Settings", href: "/settings", icon: "A" }
    ]
  }
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const user = getStoredUser();

  return (
    <div className="min-h-screen bg-[#eef2f6] text-slate-950">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[280px] border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[72px] items-center border-b border-slate-200 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-950 text-sm font-bold text-white shadow-sm">
              SP
            </div>
            <div>
              <p className="text-[15px] font-semibold leading-none text-slate-950">ShopPilot CMS</p>
              <p className="mt-1 text-xs text-slate-500">Admin dashboard</p>
            </div>
          </div>
        </div>
        <nav className="h-[calc(100vh-72px)] overflow-y-auto px-3 py-4 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
          <div className="space-y-5">
            {navItems.map((group) => (
              <div key={group.group}>
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase text-slate-400">{group.group}</p>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsSidebarOpen(false)}
                        className={`group relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition ${
                          isActive ? "bg-slate-950 text-white shadow-sm" : "text-slate-650 hover:bg-slate-100 hover:text-slate-950"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold transition ${
                            isActive ? "bg-white/15 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-white"
                          }`}
                          aria-hidden="true"
                        >
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </nav>
      </aside>

      {isSidebarOpen ? (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      ) : null}

      <div className="lg:pl-[280px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm lg:hidden"
              onClick={() => setIsSidebarOpen(true)}
            >
              Menu
            </button>
            <div>
              <p className="text-[15px] font-semibold leading-none text-slate-950">Admin Workspace</p>
              <p className="mt-1 hidden text-xs text-slate-500 sm:block">Manage ecommerce content and operations</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 sm:flex">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-950 text-xs font-bold text-white">
                {(user?.name ?? "A").slice(0, 1)}
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold leading-none text-slate-950">{user?.name ?? "Admin"}</p>
                <p className="mt-1 text-xs text-slate-500">{user?.role ?? "admin"}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        </header>
        <main className="px-4 py-6 lg:px-6 xl:px-8">{children}</main>
      </div>
    </div>
  );
}
