import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductDetailBuilderClient } from "./ProductDetailBuilderClient";

export const metadata: Metadata = {
  title: "Product Detail Builder · ShopPilot Admin",
  description:
    "Configure the product detail page layout, conversion blocks, trust content, and responsive live preview.",
};

export default function ProductDetailBuilderPage() {
  return (
    <Suspense fallback={<ProductDetailBuilderPageSkeleton />}>
      <ProductDetailBuilderClient />
    </Suspense>
  );
}

function ProductDetailBuilderPageSkeleton() {
  return (
    <main className="min-h-screen overflow-hidden bg-zinc-950 text-white">
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/90 px-3 py-4 shadow-2xl shadow-black/20 backdrop-blur-xl sm:px-4 lg:px-5">
        <div className="mx-auto flex max-w-[1800px] min-w-0 flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0 flex-1">
            <div className="h-3 w-36 rounded-full bg-emerald-400/30" />
            <div className="mt-3 h-8 w-full max-w-md rounded-2xl bg-zinc-800" />
            <div className="mt-3 h-4 w-full max-w-2xl rounded-full bg-zinc-800/70" />
          </div>
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
            <div className="h-11 rounded-2xl border border-zinc-800 bg-zinc-900 sm:w-28" />
            <div className="h-11 rounded-2xl border border-zinc-800 bg-zinc-900 sm:w-28" />
            <div className="col-span-2 h-11 rounded-2xl bg-emerald-500/40 sm:col-span-1 sm:w-32" />
          </div>
        </div>
      </header>

      <div className="border-b border-zinc-800 bg-zinc-950 px-3 py-3 lg:hidden">
        <div className="grid grid-cols-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
          <div className="h-11 rounded-xl bg-emerald-500/35" />
          <div className="h-11 rounded-xl bg-zinc-800/70" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-[1800px] min-w-0 gap-5 px-3 py-5 sm:gap-6 sm:px-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:px-5 min-[1400px]:grid-cols-[220px_minmax(0,1fr)_400px] 2xl:grid-cols-[230px_minmax(0,1fr)_440px]">
        <aside className="hidden min-w-0 lg:block">
          <div className="sticky top-[172px] space-y-2 rounded-3xl border border-zinc-800 bg-zinc-950 p-2 shadow-xl shadow-black/20">
            {Array.from({ length: 7 }).map((_, index) => (
              <div
                key={index}
                className={`h-11 rounded-2xl ${index === 0 ? "bg-emerald-500/35" : "bg-zinc-900"}`}
              />
            ))}
          </div>
        </aside>

        <section className="min-w-0 space-y-5">
          <div className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 shadow-xl shadow-black/20 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="h-3 w-24 rounded-full bg-emerald-400/30" />
                <div className="mt-3 h-7 w-56 max-w-full rounded-2xl bg-zinc-800" />
                <div className="mt-3 h-4 w-full max-w-lg rounded-full bg-zinc-800/70" />
              </div>
              <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
                <div className="h-11 rounded-2xl border border-zinc-800 bg-zinc-900 sm:w-24" />
                <div className="h-11 rounded-2xl bg-emerald-500/35 sm:w-24" />
              </div>
            </div>
          </div>

          {Array.from({ length: 3 }).map((_, sectionIndex) => (
            <div
              key={sectionIndex}
              className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl shadow-black/20"
            >
              <div className="border-b border-zinc-800 bg-gradient-to-r from-zinc-900 to-zinc-950 px-4 py-4 sm:px-5">
                <div className="h-6 w-52 rounded-2xl bg-zinc-800" />
                <div className="mt-3 h-4 w-full max-w-xl rounded-full bg-zinc-800/70" />
              </div>
              <div className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 2xl:grid-cols-3">
                {Array.from({ length: 3 }).map((__, cardIndex) => (
                  <div
                    key={cardIndex}
                    className="min-h-32 rounded-2xl border border-zinc-800 bg-zinc-900 p-4"
                  >
                    <div className="h-10 w-10 rounded-xl bg-zinc-800" />
                    <div className="mt-4 h-4 w-32 rounded-full bg-zinc-800" />
                    <div className="mt-3 h-3 w-full rounded-full bg-zinc-800/70" />
                    <div className="mt-2 h-3 w-2/3 rounded-full bg-zinc-800/70" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        <aside className="hidden min-w-0 min-[1400px]:block">
          <div className="sticky top-[172px] rounded-[2rem] border border-zinc-800 bg-zinc-950 p-4 shadow-xl shadow-black/20">
            <div className="h-5 w-32 rounded-full bg-zinc-800" />
            <div className="mt-4 aspect-[4/5] rounded-[1.5rem] bg-gradient-to-br from-zinc-800 to-zinc-900" />
            <div className="mt-4 h-5 w-3/4 rounded-full bg-zinc-800" />
            <div className="mt-3 h-4 w-1/2 rounded-full bg-zinc-800/70" />
            <div className="mt-4 h-11 rounded-2xl bg-emerald-500/35" />
          </div>
        </aside>
      </div>
    </main>
  );
}
