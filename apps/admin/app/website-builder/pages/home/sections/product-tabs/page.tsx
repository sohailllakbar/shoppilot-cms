"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import type { ReactNode } from "react";
import useSWR from "swr";
import { Input, RowButton, Select } from "../../../../../components/simpleForm";
import { Panel } from "../../../../../dashboard/Panel";
import { apiFetch } from "../../../../../lib/api";
import { getToken } from "../../../../../lib/auth";
import type { Category } from "../../../../../products/types";
import { ShopBlockPage } from "../ShopBlockPage";

const mostTabs = 6;

const sources = {
  latest_products: "Newest products",
  sale_products: "Products on sale",
  featured_products: "Featured products",
  category_products: "Products from one category"
};
type Source = keyof typeof sources;
/** A good name for a tab, until the owner writes their own. */
const standardNames: Record<Source, string> = { latest_products: "New", sale_products: "Sale", featured_products: "Best picks", category_products: "" };

type Tab = { label: string; source: Source; category: string };

const readTabs = (value: unknown): Tab[] =>
  (Array.isArray(value) ? value : []).map((item: Partial<Record<keyof Tab, unknown>> | null) => ({
    label: typeof item?.label === "string" ? item.label : "",
    source: typeof item?.source === "string" && item.source in sources ? (item.source as Source) : "latest_products",
    category: typeof item?.category === "string" ? item.category : ""
  }));

const problemOf = ({ tabs }: { tabs: Tab[] }) => {
  if (!tabs.length) return "Please add a tab.";
  const at = tabs.findIndex((tab) => (tab.source === "category_products" && !tab.category) || !tab.label.trim());
  if (at < 0) return "";
  return tabs[at]!.source === "category_products" && !tabs[at]!.category ? `Please choose a category for tab ${at + 1}.` : `Please write a name for tab ${at + 1}.`;
};

export default function ProductTabsPage() {
  // Read here, not in the part below: only then this page hears that the list has arrived.
  const { data: categories, error: categoriesError } = useSWR(["/api/categories?page=1&limit=100&isActive=true", getToken()], ([path]) => apiFetch<{ items: Category[] }>(path).then((response) => response.data?.items ?? []));

  return (
    <ShopBlockPage<{ tabs: Tab[] }>
      type="product_tabs"
      standardTitle="Find Your Style"
      place={25}
      empty={{ tabs: [{ label: "New", source: "latest_products", category: "" }, { label: "Sale", source: "sale_products", category: "" }] }}
      read={(section) => ({ tabs: readTabs(section.settings.tabs) })}
      write={({ tabs }) => ({ settings: { tabs: tabs.map(({ label, source, category }) => ({ label: label.trim(), source, category: source === "category_products" ? category : null })) } })}
      problemOf={problemOf}
    >
      {({ tabs }, change) => {
        const edit = (at: number, next: Partial<Tab>) => change({ tabs: tabs.map((tab, index) => (index === at ? { ...tab, ...next } : tab)) });
        const move = (from: number, to: number) => {
          const next = [...tabs];
          next.splice(to, 0, ...next.splice(from, 1));
          change({ tabs: next });
        };
        const nameOf = (tab: Tab) => (tab.source === "category_products" ? (categories?.find(({ _id }) => _id === tab.category)?.name ?? "") : standardNames[tab.source]);
        // A name the owner wrote stays. A name that came from the last choice changes with it.
        const choose = (at: number, next: Partial<Tab>) => {
          const tab = tabs[at]!;
          const isOwn = tab.label.trim() && tab.label !== nameOf(tab);
          edit(at, { ...next, ...(isOwn ? {} : { label: nameOf({ ...tab, ...next }).slice(0, 40) }) });
        };

        return (
          <Panel title="Tabs" hint="Each tab shows up to 8 products. A tab without products is not shown in your store.">
            <ol className="divide-y divide-zinc-800">
              {tabs.map((tab, index) => (
                <li key={index} className="space-y-4 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="min-w-0 truncate font-semibold text-strong">Tab {index + 1}{tab.label ? `: ${tab.label}` : ""}</h3>
                    <div className="flex shrink-0 gap-1">
                      <MoveButton label={`Move tab ${index + 1} up`} isOff={index === 0} onClick={() => move(index, index - 1)}><ArrowUp className="h-5 w-5" /></MoveButton>
                      <MoveButton label={`Move tab ${index + 1} down`} isOff={index === tabs.length - 1} onClick={() => move(index, index + 1)}><ArrowDown className="h-5 w-5" /></MoveButton>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Select label="What it shows" value={tab.source} options={Object.entries(sources)} onChange={(source) => choose(index, { source: source as Source })} />
                    {tab.source === "category_products" ? (
                      <Select label="Category" value={tab.category} options={[["", categories ? "Choose a category" : "Loading…"], ...(categories ?? []).map(({ _id, name }) => [_id, name] as [string, string])]} onChange={(category) => choose(index, { category })} />
                    ) : null}
                    <Input label="Name of the tab" hint="One or two words are best." value={tab.label} onChange={(label) => edit(index, { label: label.slice(0, 40) })} />
                  </div>
                  <RowButton danger onClick={() => change({ tabs: tabs.filter((_, at) => at !== index) })}>Remove this tab</RowButton>
                </li>
              ))}
            </ol>
            {categoriesError ? <p role="alert" className="px-4 pb-4 text-sm text-red-300 sm:px-5">Your categories could not load. Please open this page again.</p> : null}
            <div className="border-t border-zinc-800 p-4 sm:p-5">
              {tabs.length < mostTabs ? <RowButton onClick={() => change({ tabs: [...tabs, { label: "", source: "category_products", category: "" }] })}>Add a tab</RowButton> : <p className="text-sm text-zinc-400">You have {mostTabs} tabs. More would not fit on a phone.</p>}
            </div>
          </Panel>
        );
      }}
    </ShopBlockPage>
  );
}

function MoveButton({ label, isOff, onClick, children }: { label: string; isOff: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-label={label} title={label} disabled={isOff} onClick={onClick} className="grid h-11 w-11 place-items-center rounded-xl text-zinc-300 transition hover:bg-zinc-900 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-30">{children}</button>;
}
