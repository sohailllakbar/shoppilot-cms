"use client";

import { ArrowRight, Eye, LayoutDashboard, Palette, PanelsTopLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch } from "../lib/api";
import type { CmsPage, PageListResponse } from "../pages/types";

const storefrontUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "http://localhost:3000";

type BuilderPage = {
  id: string;
  title: string;
  description: string;
  type: "system" | "cms";
  status: "Ready" | "Draft" | "Published" | "Archived";
  href: string;
  manageHref: string;
  sectionsLabel: string;
};

const statusStyle: Record<BuilderPage["status"], string> = {
  Ready: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  Draft: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  Published: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  Archived: "border-zinc-700 bg-zinc-900 text-zinc-500"
};

const typeStyle: Record<BuilderPage["type"], string> = {
  system: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  cms: "border-zinc-700 bg-zinc-900 text-zinc-400"
};

const SummaryIcon = ({ children }: { children: React.ReactNode }) => (
  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-sm font-black text-emerald-300 shadow-sm">
    {children}
  </span>
);

const pageStatus = (page: CmsPage): BuilderPage["status"] => {
  if (page.status === "published") return "Published";
  if (page.status === "archived") return "Archived";
  return "Draft";
};

export default function SiteBuilderPage() {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const builderPages = useMemo<BuilderPage[]>(() => {
    const homePage: BuilderPage = {
      id: "home",
      title: "Home",
      description: "Control the first page clients see: announcement, navigation, hero, collections, product rows, sale blocks, and newsletter.",
      type: "system",
      status: "Ready",
      href: "/site-builder/home",
      manageHref: "/site-builder/home",
      sectionsLabel: "Navigation and homepage sections"
    };

    const cmsPages = pages.map((page) => ({
      id: page._id,
      title: page.title,
      description: page.excerpt || "Manage this content page from the CMS Pages module. Section builder support can be added in the next phase.",
      type: "cms" as const,
      status: pageStatus(page),
      href: "/pages",
      manageHref: "/pages",
      sectionsLabel: `Slug: /pages/${page.slug}`
    }));

    return [homePage, ...cmsPages];
  }, [pages]);

  useEffect(() => {
    const loadPages = async () => {
      setIsLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: "1", limit: "100", sortBy: "sortOrder", sortOrder: "asc" });
        const response = await apiFetch<PageListResponse>(`/api/pages?${params.toString()}`);
        setPages(response.data?.pages ?? []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load CMS pages");
      } finally {
        setIsLoading(false);
      }
    };

    void loadPages();
  }, []);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] shadow-2xl">
            <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_380px]">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <Palette className="h-3.5 w-3.5" />
                  Fashion storefront control
                </div>
                <p className="font-admin-mono mt-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Site Builder</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Fashion Website Builder</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Choose a page, review its publishing state, then open the focused builder workspace for fashion storefront sections.
                </p>
                <div className="mt-5 grid gap-3 sm:flex sm:flex-wrap">
                  <Link
                    href="/site-builder/home"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-500 bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                  >
                    Start with Home
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href={storefrontUrl}
                    target="_blank"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900/80 px-5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
                  >
                    <Eye className="h-4 w-4" />
                    Preview storefront
                  </Link>
                </div>
              </div>
              <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-4">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Recommended flow</p>
                <div className="mt-4 space-y-3">
                  {["Open Home builder", "Edit visible sections", "Preview storefront"].map((step, index) => (
                    <div key={step} className="flex gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/70 px-4 py-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-500 text-sm font-black text-zinc-950">{index + 1}</span>
                      <p className="pt-1 text-sm font-semibold text-white">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-4 md:grid-cols-3">
            {[
              { label: "Total Pages", value: builderPages.length, detail: "Home plus CMS pages", icon: <PanelsTopLeft className="h-5 w-5" /> },
              { label: "Active Workflow", value: "Page", detail: "Open a page, then edit fashion sections", icon: <LayoutDashboard className="h-5 w-5" /> },
              { label: "Current Phase", value: "Home", detail: "Home fashion builder is active now", icon: <Palette className="h-5 w-5" /> }
            ].map((item) => (
              <div
                key={item.label}
                className="group rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{item.label}</p>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{item.value}</p>
                  </div>
                  <SummaryIcon>{item.icon}</SummaryIcon>
                </div>
                <p className="mt-3 text-sm leading-6 text-zinc-400">{item.detail}</p>
              </div>
            ))}
          </section>

          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">{error}</div> : null}

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col gap-3 border-b border-zinc-800 bg-zinc-900/70 px-5 py-5 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-400">Page workspace</p>
                <h2 className="font-admin-heading mt-1 text-xl font-semibold tracking-tight text-white">Pages</h2>
                <p className="mt-1 text-sm leading-6 text-zinc-400">Manage the storefront pages clients see most often, with quick access to builder and content controls.</p>
              </div>
              <Link
                href="/pages"
                className="inline-flex h-10 w-full items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 sm:w-auto"
              >
                Manage CMS pages
              </Link>
            </div>

            {isLoading ? (
              <div className="px-5 py-12 text-sm font-semibold text-zinc-500">Loading website pages...</div>
            ) : (
              <div className="grid gap-4 p-5 md:grid-cols-2 xl:gap-5">
                {builderPages.map((page) => (
                  <article
                    key={page.id}
                    className="group flex min-h-[236px] flex-col rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-500/40 hover:bg-zinc-900"
                  >
                    <div className="flex flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-admin-heading text-lg font-semibold tracking-tight text-white">{page.title}</h3>
                            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ${statusStyle[page.status]}`}>{page.status}</span>
                            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-black uppercase tracking-wide ${typeStyle[page.type]}`}>
                              {page.type === "system" ? "System page" : "CMS page"}
                            </span>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-zinc-400">{page.description}</p>
                        </div>
                      </div>
                      <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm font-semibold text-zinc-400">
                        {page.sectionsLabel}
                      </div>
                    </div>
                    <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap">
                      <Link
                        href={page.href}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                      >
                        Open builder
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href={page.manageHref}
                        className="inline-flex h-10 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800"
                      >
                        Manage content
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

