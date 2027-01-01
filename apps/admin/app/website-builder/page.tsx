"use client";

import { say } from "@shoppilot/shared";
import { ArrowDown, ArrowUp, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { PageHead } from "../components/listParts";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { RowButton, Toggle } from "../components/simpleForm";
import { Panel } from "../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { storefrontUrl } from "../lib/storefront";
import { useData } from "../lib/useData";
import { homeRows, moved, sectionKinds, type HomeRow } from "./sections";
import type { PageSection, PageSectionListResponse } from "./types";

const heroPath = "/website-builder/pages/home/sections/hero";

const otherPages: Array<[title: string, text: string, href: string]> = [
  ["Ready-made designs", "A whole new home page, look and menu around your own products", "/website-builder/designs"],
  ["Product page", "Photos, sizes, delivery and what else one product shows", "/website-builder/pages/product-detail"],
  ["Find the right one", "A few questions that lead a shopper to the right product", "/website-builder/finder"],
  ["Menu and footer", "The links at the top and at the bottom of every page", "/navigation"],
  ["About, policies and more", "Your story, delivery and return rules", "/pages"],
  ["Questions (FAQs)", "Answers customers read before they ask", "/faqs"],
  ["Journal", "Articles that shoppers read, and that Google finds", "/journal"],
  ["Look and colours", "The letters, colours, corners and photo shapes of every page", "/website-builder/look"],
  ["Name and logo", "Also your phone number, address and email", "/settings#identity"]
];

const editLink = "inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400";

/** The home page as a list, in the order customers see it. */
export default function HomePageScreen() {
  const toast = useAdminToast();
  const list = useData<PageSectionListResponse>("/api/page-sections?pageKey=home&page=1&limit=100&sortBy=sortOrder&sortOrder=asc");
  const bar = useData<{ settings: { isEnabled: boolean } }>("/api/cms/announcement-bar/settings");
  const hero = useData<{ hero: { isEnabled?: boolean } }>("/api/cms/pages/home/sections/hero");
  const categories = useData<{ items: Array<{ coverImage?: string }> }>("/api/categories?page=1&limit=8");
  const products = useData<{ items: unknown[] }>("/api/products?page=1&limit=1&isActive=true");
  const reviews = useData<{ reviews: unknown[] }>("/api/reviews/testimonials?limit=1");
  const [isBusy, setIsBusy] = useState(false);

  const sections = useMemo(() => (list.data?.sections ?? []).filter((section) => section.type !== "hero"), [list.data]);
  // The last three only decide which automatic parts are listed, so one of them failing must not hold up the page.
  const isLoading = !list.data || [categories, products, reviews].some((extra) => !extra.data && !extra.error);
  const rows = useMemo(
    () =>
      homeRows(list.data?.sections ?? [], {
        categoriesWithPhoto: categories.data?.items.filter((category) => category.coverImage).length ?? 0,
        products: products.data?.items.length ?? 0,
        reviews: reviews.data?.reviews.length ?? 0
      }),
    [list.data, categories.data, products.data, reviews.data]
  );

  /** Shows the change at once. If the store refuses it, the list goes back to what is really saved. */
  const change = async (next: PageSection[], save: () => Promise<unknown>, done: string) => {
    const data = list.data;
    if (!data || isBusy) return;
    setIsBusy(true);
    void list.mutate({ ...data, sections: next }, { revalidate: false });
    try {
      await save();
      if (done) toast.success(done);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "This could not be saved. Please try again."));
    } finally {
      await list.mutate();
      setIsBusy(false);
    }
  };

  const move = (id: string, step: -1 | 1) => {
    const next = moved(sections, id, step);
    void change(next, () => apiFetch("/api/page-sections/reorder", { method: "PATCH", body: JSON.stringify({ pageKey: "home", ids: next.map((section) => section._id) }) }), "");
  };

  const show = (section: PageSection, isActive: boolean) =>
    change(
      sections.map((other) => (other._id === section._id ? { ...other, isActive } : other)),
      () => apiFetch(`/api/page-sections/${section._id}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) }),
      isActive ? "Customers can see it again." : "Hidden. Only you can see it here."
    );

  const remove = async (section: PageSection) => {
    const name = section.title || sectionKinds[section.type as HomeRow["type"]].name;
    if (!(await ask({ title: `Delete "${name}"?`, text: "It is gone from your home page, and you cannot undo this. Your products and photos stay. To take it away for a while, hide it instead.", yes: "Delete", danger: true }))) return;
    void change(sections.filter((other) => other._id !== section._id), () => apiFetch(`/api/page-sections/${section._id}`, { method: "DELETE" }), `"${name}" is deleted.`);
  };

  const canAdd = (Object.keys(sectionKinds) as HomeRow["type"][]).filter((type) => sectionKinds[type].editor && !(sectionKinds[type].single && sections.some((section) => section.type === type)));

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-4xl space-y-5 pb-16">
          <PageHead title="Home page" store={["See your store", storefrontUrl()]}>From top to bottom, as your customers see it. Move a part, hide it, or open it to change it.</PageHead>

          <Panel title="Parts of the page" error={list.error} onRetry={() => void list.mutate()} isLoading={isLoading}>
            <ol className="divide-y divide-zinc-800">
              <FixedRow name="Announcement bar" text="The thin line above everything" isShown={bar.data?.settings.isEnabled} href="/announcement-bar" />
              <FixedRow name="Hero" text="The big picture at the top" isShown={hero.data ? hero.data.hero.isEnabled !== false : undefined} href={heroPath} />
              {rows.map((row) => {
                const { section } = row;
                const kind = sectionKinds[row.type];
                if (!section) {
                  return (
                    <Row key={row.key} name={row.title || kind.name} text={`${row.title ? `${kind.name} · ` : ""}Your store shows this by itself. Save your own to change it.`} badge="Automatic">
                      {kind.editor ? <Link href={kind.editor} className={editLink}>Make it yours</Link> : null}
                    </Row>
                  );
                }
                const place = sections.indexOf(section);
                const name = row.title || kind.name;
                return (
                  <Row
                    key={row.key}
                    name={name}
                    text={[row.title && row.title.toLowerCase() !== kind.name.toLowerCase() ? kind.name : "", row.about].filter(Boolean).join(" · ")}
                    warning={row.isDouble ? "Customers see the same products twice. Hide or delete one of them." : ""}
                    isHidden={!section.isActive}
                    arrows={
                      <>
                        <MoveButton label={`Move ${name} up`} isOff={isBusy || place === 0} onClick={() => move(section._id, -1)}><ArrowUp className="h-5 w-5" /></MoveButton>
                        <MoveButton label={`Move ${name} down`} isOff={isBusy || place === sections.length - 1} onClick={() => move(section._id, 1)}><ArrowDown className="h-5 w-5" /></MoveButton>
                      </>
                    }
                  >
                    {kind.editor ? <Link href={`${kind.editor}?id=${section._id}`} aria-label={`Change ${name}`} className={editLink}>Change</Link> : null}
                    <RowButton danger disabled={isBusy} onClick={() => void remove(section)}>Delete</RowButton>
                    <span className="ml-auto lg:w-28"><Toggle label={section.isActive ? "Shown" : "Hidden"} checked={section.isActive} onChange={(isActive) => void show(section, isActive)} /></span>
                  </Row>
                );
              })}
            </ol>
          </Panel>

          <Panel title="Add a part" hint="It appears on your home page after you save it. You can move it here afterwards.">
            <ul className="grid sm:grid-cols-2">
              {canAdd.map((type) => (
                <li key={type} className="border-b border-zinc-800 sm:odd:border-r">
                  <Link href={`${sectionKinds[type].editor}?id=new`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:px-5">
                    <Plus className="h-5 w-5 shrink-0 text-emerald-400" />
                    <span className="min-w-0">
                      <span className="block font-semibold leading-6 text-strong">{sectionKinds[type].name}</span>
                      <span className="block text-sm leading-6 text-zinc-400">{sectionKinds[type].about}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Other parts of your website">
            <ul className="divide-y divide-zinc-800">
              {otherPages.map(([title, text, href]) => (
                <li key={href}>
                  <Link href={href} className="flex min-h-16 items-center gap-3 px-4 py-3 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none sm:px-5">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-6 text-strong">{say(title)}</span>
                      <span className="block text-sm leading-6 text-zinc-400">{say(text)}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-zinc-500" />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

/** The bar and the hero always stand at the top. */
function FixedRow({ name, text, isShown, href }: { name: string; text: string; isShown?: boolean; href: string }) {
  return (
    <Row name={name} text={text} isHidden={isShown === false} badge={isShown === undefined ? "" : isShown ? "Shown" : "Hidden"}>
      <Link href={href} aria-label={`Change ${name}`} className={editLink}>Change</Link>
    </Row>
  );
}

function Row({ name, text, badge = "", warning = "", isHidden = false, arrows, children }: { name: string; text: string; badge?: string; warning?: string; isHidden?: boolean; arrows?: ReactNode; children: ReactNode }) {
  return (
    <li className="p-4 sm:px-5 lg:flex lg:items-center lg:gap-4">
      <div className="flex min-w-0 items-start gap-3 lg:flex-1 lg:items-center">
        <div className="min-w-0 flex-1">
          <div className={isHidden ? "opacity-60" : ""}>
            <p className="break-words text-base font-semibold leading-6 text-strong">
              {name}
              {badge ? <span className="ml-2 inline-block rounded-full border border-zinc-700 px-2 align-middle text-xs font-semibold leading-5 text-zinc-300">{badge}</span> : null}
            </p>
            <p className="mt-0.5 text-sm leading-6 text-zinc-400">{text}</p>
          </div>
          {warning ? <p className="mt-1 text-sm leading-6 text-amber-300">{warning}</p> : null}
        </div>
        {arrows ? <div className="flex shrink-0 gap-2">{arrows}</div> : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 lg:mt-0 lg:shrink-0 lg:flex-nowrap">{children}</div>
    </li>
  );
}

function MoveButton({ label, isOff, onClick, children }: { label: string; isOff: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={isOff} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-xl border border-zinc-700 text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-30">
      {children}
    </button>
  );
}
