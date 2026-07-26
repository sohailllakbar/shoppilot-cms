"use client";

import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Eye,
  Image,
  LayoutTemplate,
  Mail,
  MessageCircle,
  Package,
  ShoppingBag,
  Tags
} from "lucide-react";
import Link from "next/link";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { storefrontUrl } from "../lib/storefront";

const homeSections = [
  {
    title: "Announcement Bar",
    description: "Storewide message, campaign strip, or service promise.",
    helper: "Top store message",
    href: "/announcement-bar",
    icon: Bell,
    status: "Ready"
  },
  {
    title: "Hero Section",
    description: "Homepage first impression with image, headline, CTA, and responsive preview.",
    helper: "First screen",
    href: "/website-builder/pages/home/sections/hero",
    icon: Image,
    status: "Core"
  },
  {
    title: "Shop by Collection",
    description: "Curated collection cards for seasonal or editorial shopping journeys.",
    helper: "Curated groups",
    href: "/website-builder/pages/home/sections/collections",
    icon: LayoutTemplate,
    status: "Ready"
  },
  {
    title: "Shop by Category",
    description: "Premium category entry cards connected to storefront category data.",
    helper: "Category entry",
    href: "/website-builder/pages/home/sections/categories",
    icon: Tags,
    status: "Ready"
  },
  {
    title: "Product Rows",
    description: "New arrivals, trending products, featured rows, sale rows, and custom rows.",
    helper: "Product shelves",
    href: "/website-builder/pages/home/sections/product-rows",
    icon: Package,
    status: "Flexible"
  },
  {
    title: "Promotional Banner",
    description: "Campaign, sale, seasonal, shipping, or image-only homepage banner.",
    helper: "Campaign block",
    href: "/website-builder/pages/home/sections/promotional-banner",
    icon: Image,
    status: "Ready"
  },
  {
    title: "Testimonials",
    description: "Approved featured reviews displayed as customer proof on the homepage.",
    helper: "Social proof",
    href: "/website-builder/pages/home/sections/testimonials",
    icon: MessageCircle,
    status: "Ready"
  },
  {
    title: "Newsletter",
    description: "Subscriber callout section styled for the storefront brand.",
    helper: "Email capture",
    href: "/website-builder/pages/home/sections/newsletter",
    icon: Mail,
    status: "Ready"
  }
];

const pageBuilders = [
  {
    title: "Product Detail Builder",
    description: "Control gallery, product info order, buying controls, trust blocks, and product content sections.",
    helper: "Global product page",
    href: "/website-builder/pages/product-detail",
    icon: ShoppingBag,
    status: "Advanced"
  }
];

const quickStats = [
  { label: "Homepage modules", value: `${homeSections.length}`, tone: "emerald" },
  { label: "Product builder", value: "1", tone: "sky" },
  { label: "Client workflow", value: "Guided", tone: "amber" }
];

const workflowSteps = [
  "Pick one storefront area",
  "Edit settings with live preview",
  "Save and check storefront"
];

export default function WebsiteBuilderOverviewPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-950 to-emerald-950/40 shadow-2xl">
            <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
            <div className="relative grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:p-7 xl:grid-cols-[minmax(0,1fr)_420px]">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Client-ready builder workspace
                </div>
                <p className="font-admin-mono mt-5 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-400">Website Builder</p>
                <h1 className="font-admin-heading mt-3 max-w-4xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  Design the storefront from one clean CMS workspace.
                </h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">
                  Manage homepage sections and product presentation from one guided CMS area. Each builder opens with live preview, clear settings, and safe storefront controls.
                </p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {quickStats.map((item) => (
                    <div key={item.label} className="rounded-2xl border border-white/5 bg-zinc-900/80 px-4 py-3.5 shadow-sm backdrop-blur-sm">
                      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">{item.label}</p>
                      <p className={`mt-2 text-2xl font-semibold ${item.tone === "emerald" ? "text-emerald-300" : item.tone === "sky" ? "text-sky-300" : "text-amber-300"}`}>{item.value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
                  <Link href="/website-builder/pages/home/sections/hero" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-emerald-400 bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
                    Start editing
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link href="/website-builder/pages/product-detail" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-center text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
                    Product page builder
                  </Link>
                  <Link href={storefrontUrl()} target="_blank" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 text-sm font-semibold text-zinc-100 transition hover:border-zinc-500 hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
                    <Eye className="h-4 w-4" />
                    Preview storefront
                  </Link>
                </div>
              </div>
              <aside className="rounded-3xl border border-white/5 bg-zinc-900/75 p-4 shadow-xl backdrop-blur-sm sm:p-5">
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">Simple workflow</p>
                <div className="mt-4 space-y-3">
                  {workflowSteps.map((step, index) => (
                    <div key={step} className="flex gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-950/80 px-4 py-3.5">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-500 text-sm font-black text-zinc-950">{index + 1}</span>
                      <div>
                        <p className="text-sm font-semibold text-white">{step}</p>
                        <p className="mt-1 text-xs leading-5 text-zinc-500">{index === 0 ? "No need to search across settings." : index === 1 ? "Every major page has a focused editor." : "Use the storefront preview when ready."}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl sm:p-6">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Home page</p>
                <h2 className="font-admin-heading mt-2 text-2xl font-semibold text-white sm:text-3xl">Storefront homepage sections</h2>
              </div>
              <p className="max-w-xl text-sm leading-6 text-zinc-400">
                Open a section, make changes, then use the live preview before checking the storefront.
              </p>
            </div>
            <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
              {homeSections.map((section) => (
                <BuilderCard key={section.href} {...section} />
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl sm:p-6">
            <div>
              <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.24em] text-emerald-400">Product pages</p>
              <h2 className="font-admin-heading mt-2 text-2xl font-semibold text-white sm:text-3xl">Global product detail controls</h2>
            </div>
            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              {pageBuilders.map((section) => (
                <BuilderCard key={section.href} {...section} featured />
              ))}
            </div>
          </section>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function BuilderCard({
  title,
  description,
  helper,
  href,
  icon: Icon,
  status,
  featured = false
}: {
  title: string;
  description: string;
  helper: string;
  href: string;
  icon: typeof LayoutTemplate;
  status: string;
  featured?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex min-h-[210px] flex-col rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-zinc-900/60 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-500/50 hover:shadow-2xl hover:shadow-emerald-950/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 sm:p-5 ${featured ? "lg:min-h-[190px] lg:p-6" : ""}`}
    >
      <div className="flex items-start justify-between gap-4">
        <span className="grid h-12 w-12 place-items-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-400 transition group-hover:border-emerald-500/40 group-hover:bg-emerald-500/10 group-hover:text-emerald-300">
          <Icon className="h-5 w-5" />
        </span>
        <span className="rounded-full border border-zinc-800 px-2.5 py-1 font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 group-hover:border-emerald-500/40 group-hover:text-emerald-300">
          {status}
        </span>
      </div>
      <p className="mt-5 font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-400">{helper}</p>
      <h3 className="font-admin-heading mt-2 text-lg font-semibold text-white sm:text-xl">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-zinc-400">{description}</p>
      <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-emerald-300 transition group-hover:text-emerald-200">
        Open builder
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
