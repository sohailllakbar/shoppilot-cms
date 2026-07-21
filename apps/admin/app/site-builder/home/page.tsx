"use client";

import { ArrowRight, Eye, LayoutDashboard, Menu } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { NavigationItem, NavigationListResponse } from "../../navigation/types";
import type { PageSection, PageSectionListResponse } from "../../page-builder/home/types";

const storefrontUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "http://localhost:3000";

type WorkspaceStats = {
  navItems: NavigationItem[];
  sections: PageSection[];
};

const activeCount = <T extends { isActive: boolean }>(items: T[]) =>
  items.filter((item) => item.isActive).length;

const formatSectionType = (value: string) => value.replaceAll("_", " ");

const homeBuilderCards = [
  {
    title: "Announcement Bar",
    detail: "Short message above the header for sale, shipping, or order deadline notices.",
    status: "Planned",
    href: "/announcement-bar",
  },
  {
    title: "Navigation",
    detail:
      "Logo, store name, menu links, dropdowns, search, account, wishlist, and cart controls.",
    status: "Active",
    href: "/navigation",
  },
  {
    title: "Hero Section",
    detail: "Main fashion banner with image, headline, button, and collection link.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/hero",
  },
  {
    title: "Shop by Collection",
    detail: "Curated collection cards such as Eid Edit, Western Wear, Sale, or New Arrivals.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/collections",
  },
  {
    title: "Shop by Category",
    detail: "Category cards such as Women, Men, Kids, Shoes, Bags, and Accessories.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/categories",
  },
  {
    title: "Promotional Banner",
    detail: "Sale, campaign, collection, seasonal, or store-offer banner for the homepage.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/promotional-banner",
  },
  {
    title: "Testimonials",
    detail: "Approved customer reviews displayed as premium social proof on the Home page.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/testimonials",
  },
  {
    title: "Newsletter",
    detail: "Compact premium email signup section for new drops and private offers.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/newsletter",
  },
  {
    title: "Product Rows",
    detail: "New Arrivals, Best Sellers, Trending, Featured Products, or Sale rows.",
    status: "Ready",
    href: "/website-builder/pages/home/sections/product-rows",
  },
  {
    title: "Footer",
    detail: "Contact details, policy links, social links, newsletter, and store information.",
    status: "Planned",
    href: "/settings?section=footer",
  },
];

const navigationParts = [
  {
    title: "Left side",
    subtitle: "Logo and store name",
    detail: "Brand identity shown before the menu.",
  },
  {
    title: "Center",
    subtitle: "Navigation links",
    detail: "Main categories and dropdown links.",
  },
  {
    title: "Right side",
    subtitle: "Customer actions",
    detail: "Search, login, wishlist, and cart.",
  },
];

const homeSectionTiles = [
  { title: "Announcement", href: "/announcement-bar" },
  { title: "Hero", href: "/website-builder/pages/home/sections/hero" },
  { title: "Shop by Collection", href: "/website-builder/pages/home/sections/collections" },
  { title: "Shop by Category", href: "/website-builder/pages/home/sections/categories" },
  { title: "New Arrivals", href: "/website-builder/pages/home/sections/product-rows" },
  { title: "Promotional Banner", href: "/website-builder/pages/home/sections/promotional-banner" },
  { title: "Testimonials", href: "/website-builder/pages/home/sections/testimonials" },
  { title: "Newsletter", href: "/website-builder/pages/home/sections/newsletter" },
];

export default function HomeSiteBuilderPage() {
  const [stats, setStats] = useState<WorkspaceStats>({ navItems: [], sections: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const sortedSections = useMemo(
    () => [...stats.sections].sort((first, second) => first.sortOrder - second.sortOrder),
    [stats.sections],
  );
  const headerItems = stats.navItems.filter((item) => item.location === "header");
  const parentItems = headerItems.filter((item) => !item.parentId);
  const childItems = headerItems.filter((item) => item.parentId);

  useEffect(() => {
    const loadWorkspace = async () => {
      setIsLoading(true);
      setError("");
      try {
        const navQuery = new URLSearchParams({
          page: "1",
          limit: "100",
          sortBy: "sortOrder",
          sortOrder: "asc",
          location: "header",
        });
        const sectionQuery = new URLSearchParams({
          page: "1",
          limit: "100",
          sortBy: "sortOrder",
          sortOrder: "asc",
          pageKey: "home",
        });
        const [navigationResponse, sectionResponse] = await Promise.all([
          apiFetch<NavigationListResponse>(`/api/navigation?${navQuery.toString()}`),
          apiFetch<PageSectionListResponse>(`/api/page-sections?${sectionQuery.toString()}`),
        ]);

        setStats({
          navItems: navigationResponse.data?.navigationItems ?? [],
          sections: sectionResponse.data?.sections ?? [],
        });
      } catch (loadError) {
        setError(
          loadError instanceof Error ? loadError.message : "Unable to load Home builder workspace",
        );
      } finally {
        setIsLoading(false);
      }
    };

    void loadWorkspace();
  }, []);

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 shadow-2xl">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:flex-row lg:items-end lg:justify-between lg:p-7">
              <div className="min-w-0">
                <Link
                  href="/site-builder"
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:border-emerald-500/40"
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Website Builder
                </Link>
                <h1 className="font-admin-heading mt-5 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Home Page
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Build the fashion storefront Home page from client-friendly controls:
                  announcement, header links, dropdowns, hero content, shop by collection, product
                  rows, sale blocks, and newsletter.
                </p>
              </div>
              <div className="grid w-full gap-3 sm:grid-cols-2 lg:w-auto">
                <Link
                  href={storefrontUrl}
                  target="_blank"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  <Eye className="h-4 w-4" />
                  Preview page
                </Link>
                <Link
                  href="/page-builder/home"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                >
                  Edit sections
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>

          {error ? (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">
              {error}
            </div>
          ) : null}

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "Header links",
                value: isLoading ? "..." : headerItems.length,
                detail: `${activeCount(headerItems)} active`,
              },
              {
                label: "Dropdown items",
                value: isLoading ? "..." : childItems.length,
                detail: "Nested under header links",
              },
              {
                label: "Fashion sections",
                value: isLoading ? "..." : stats.sections.length,
                detail: `${activeCount(stats.sections)} active`,
              },
              { label: "Workflow", value: "Ready", detail: "Manage page content in order" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl transition hover:border-emerald-500/40 hover:bg-zinc-900 sm:p-5"
              >
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-semibold capitalize text-white">{item.value}</p>
                <p className="mt-1 text-sm text-zinc-400">{item.detail}</p>
              </div>
            ))}
          </section>

          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="border-b border-zinc-800 bg-zinc-900/70 px-4 py-5 sm:px-6">
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                Home page control board
              </p>
              <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                Manage this page step by step
              </h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                Each box is one visible part of the storefront Home page. Start with Navigation,
                then move to Hero, Collections, Product Rows, and Footer.
              </p>
            </div>
            <div className="grid gap-4 p-4 sm:p-6 md:grid-cols-2 xl:grid-cols-3">
              {homeBuilderCards.map((card, index) => (
                <article
                  key={card.title}
                  className="flex min-h-[210px] flex-col justify-between rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-zinc-900/60 p-4 transition hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-2xl sm:p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-sm font-black text-zinc-950 shadow-sm">
                        {index + 1}
                      </div>
                      <span
                        className={`rounded-full border px-2.5 py-1 text-xs font-bold ${card.status === "Active" ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : card.status === "Ready" ? "border-sky-500/30 bg-sky-500/10 text-sky-300" : "border-zinc-700 bg-zinc-900 text-zinc-500"}`}
                      >
                        {card.status}
                      </span>
                    </div>
                    <h3 className="font-admin-heading mt-4 text-lg font-semibold text-white">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-zinc-400">{card.detail}</p>
                  </div>
                  <Link
                    href={card.href}
                    className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-100 transition hover:border-emerald-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:w-fit"
                  >
                    Manage
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </article>
              ))}
            </div>
          </section>

          <section className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
            <div className="space-y-5">
              <article className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
                <div className="border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                    Step 1
                  </p>
                  <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                    Navigation Builder
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-zinc-400">
                    Create labels like New In, Women, Men, Kids, Shoes, Bags, or Sale. Add child
                    links for dropdown menus.
                  </p>
                </div>
                <div className="space-y-3 p-4 sm:p-5">
                  <div className="grid gap-3 md:grid-cols-3">
                    {navigationParts.map((part) => (
                      <div
                        key={part.title}
                        className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3"
                      >
                        <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
                          {part.title}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-white">{part.subtitle}</p>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">{part.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
                    <div className="border-b border-zinc-800 bg-zinc-900 px-3 py-2">
                      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
                        Current header menu
                      </p>
                    </div>
                    <div className="space-y-2 p-3">
                      {isLoading ? (
                        <p className="text-sm font-semibold text-zinc-500">Loading navigation...</p>
                      ) : parentItems.length ? (
                        parentItems.slice(0, 6).map((item) => (
                          <div
                            key={item._id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2"
                          >
                            <div>
                              <p className="text-sm font-semibold text-white">{item.label}</p>
                              <p className="text-xs text-zinc-500">
                                {item.linkType}: {item.linkValue}
                              </p>
                            </div>
                            <span
                              className={`rounded-full border px-2 py-1 text-xs font-bold ${item.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}
                            >
                              {item.isActive ? "Active" : "Inactive"}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-5 text-sm text-zinc-400">
                          No header navigation yet. Add links before client review.
                        </div>
                      )}
                    </div>
                  </div>

                  <Link
                    href="/navigation"
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 sm:w-fit"
                  >
                    <Menu className="h-4 w-4" />
                    Open navigation editor
                  </Link>
                </div>
              </article>

              <article className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
                <div className="border-b border-zinc-800 bg-zinc-900/70 px-5 py-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                    Step 2
                  </p>
                  <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                    Fashion Home Sections
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-zinc-400">
                    Add rows like Announcement, Hero, Shop by Collection, New Arrivals, Best
                    Sellers, Sale Banner, Reviews, FAQs, and Newsletter.
                  </p>
                </div>
                <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                  {homeSectionTiles.map((sectionTile) => (
                    <Link
                      key={sectionTile.title}
                      href={sectionTile.href}
                      className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 transition hover:border-emerald-500/40 hover:bg-zinc-900"
                    >
                      <p className="text-sm font-semibold text-white">{sectionTile.title}</p>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">
                        Managed from Home section editor.
                      </p>
                    </Link>
                  ))}
                  <Link
                    href="/page-builder/home"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                  >
                    Open section editor
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </article>
            </div>

            <article className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
              <div className="flex flex-col gap-2 border-b border-zinc-800 bg-zinc-900/70 px-5 py-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">
                    Page structure
                  </p>
                  <h2 className="font-admin-heading mt-1 text-xl font-semibold text-white">
                    Home content order
                  </h2>
                </div>
                <Link
                  href="/page-builder/home"
                  className="text-sm font-semibold text-emerald-300 underline-offset-4 hover:underline"
                >
                  Edit order
                </Link>
              </div>
              <div className="p-4 sm:p-5">
                {isLoading ? (
                  <p className="text-sm font-semibold text-zinc-500">Loading sections...</p>
                ) : sortedSections.length ? (
                  <div className="space-y-3">
                    {sortedSections.map((section, index) => (
                      <div
                        key={section._id}
                        className="grid gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3 md:grid-cols-[48px_1fr_auto] md:items-center"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-800 text-sm font-bold text-emerald-300">
                          {index + 1}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-white">
                              {section.title || formatSectionType(section.type)}
                            </p>
                            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-bold capitalize text-zinc-400">
                              {formatSectionType(section.type)}
                            </span>
                            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-bold capitalize text-zinc-400">
                              {section.layout}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-500">
                            Source: {formatSectionType(section.dataSource)} | Sort:{" "}
                            {section.sortOrder}
                          </p>
                        </div>
                        <span
                          className={`w-fit rounded-full border px-2.5 py-1 text-xs font-bold ${section.isActive ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}
                        >
                          {section.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-zinc-700 px-4 py-8 text-center">
                    <p className="text-sm font-semibold text-white">No Home sections yet</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      The storefront will use fallback content until sections are created.
                    </p>
                    <Link
                      href="/page-builder/home"
                      className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
                    >
                      Create first section
                    </Link>
                  </div>
                )}
              </div>
            </article>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
