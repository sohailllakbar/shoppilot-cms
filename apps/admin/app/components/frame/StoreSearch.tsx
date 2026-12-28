import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { customerAddress } from "../../customers/customerText";
import { useData } from "../../lib/useData";
import { usePopover } from "../../lib/usePopover";
import { orderNumber, statusName } from "../../orders/steps";
import type { OrderStatus } from "../../orders/types";
import { SmallPhoto } from "../SmallPhoto";
import type { MenuEntry } from "../adminMenu";

type Found = {
  query: string;
  products: Array<{ id: string; name: string; image: string; stock: number }>;
  orders: Array<{ id: string; customerName: string; status: OrderStatus }>;
  customers: Array<{ name: string; email: string }>;
};
type Row = { href: string; title: string; text: string; image?: string };

/** One field for everything: products, orders, customers, and the pages of the admin themselves. */
export function StoreSearch({ menu }: { menu: MenuEntry[] }) {
  const router = useRouter();
  const { ref, isOpen, setIsOpen } = usePopover();
  const [words, setWords] = useState("");
  const [asked, setAsked] = useState("");

  useEffect(() => {
    const wait = window.setTimeout(() => setAsked(words.trim()), 300);
    return () => window.clearTimeout(wait);
  }, [words]);

  const { data, error } = useData<Found>(asked.length > 1 ? `/api/search?q=${encodeURIComponent(asked)}` : null);
  const typed = words.trim().toLowerCase();
  // Until the answer is here, `data` is still the one for the word before.
  const found = data?.query.toLowerCase() === typed ? data : undefined;
  const pages = typed.length > 1 ? menu.flatMap((entry) => ("links" in entry ? entry.links : [entry])).filter(({ label, words: other }) => `${label} ${other ?? ""}`.toLowerCase().includes(typed)) : [];
  const groups: Array<[title: string, rows: Row[]]> = [
    ["Pages", pages.slice(0, 4).map(({ href, label }) => ({ href, title: label, text: "" }))],
    ["Products", (found?.products ?? []).map(({ id, name, image, stock }) => ({ href: `/products/${id}`, title: name, text: stock > 0 ? `${stock} in stock` : "Sold out", image }))],
    ["Orders", (found?.orders ?? []).map(({ id, customerName, status }) => ({ href: `/orders/${id}`, title: customerName, text: `${orderNumber({ _id: id })} · ${statusName[status]}` }))],
    ["Customers", (found?.customers ?? []).map(({ name, email }) => ({ href: customerAddress({ key: email }), title: name || email, text: email }))]
  ];
  const rows = groups.flatMap(([, list]) => list);

  const close = () => {
    setIsOpen(false);
    setWords("");
  };
  const goToFirst = (event: FormEvent) => {
    event.preventDefault();
    if (!rows[0]) return;
    close();
    router.push(rows[0].href);
  };

  return (
    <div ref={ref} className="min-w-0 flex-1 sm:relative sm:max-w-xl">
      <form role="search" onSubmit={goToFirst} className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-500" />
        <input
          type="search"
          aria-label="Search your store"
          value={words}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setWords(event.target.value);
            setIsOpen(true);
          }}
          placeholder="Search"
          className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 pl-11 pr-3 text-base text-strong outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
        />
      </form>
      {isOpen && typed.length > 1 ? (
        <div className="absolute inset-x-3 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 py-2 shadow-xl shadow-black/20 sm:inset-x-0 sm:mt-3">
          {groups.map(([title, list]) => (list.length ? <Group key={title} title={title}>{list.map((row) => (
            <li key={row.href}>
              <Link href={row.href} onClick={close} className="flex min-h-12 items-center gap-3 px-4 py-2 transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none">
                {row.image === undefined ? null : <SmallPhoto src={row.image} />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold leading-6 text-strong">{row.title}</span>
                  {row.text ? <span className="block truncate text-sm leading-5 text-zinc-400">{row.text}</span> : null}
                </span>
              </Link>
            </li>
          ))}</Group> : null))}
          {!found && !error ? <p role="status" className="px-4 py-3 text-sm text-zinc-400">Searching…</p> : rows.length ? null : <p role="status" className="px-4 py-3 text-sm leading-6 text-zinc-400">{error ? "The search did not answer. Please try again." : `Nothing found for “${words.trim()}”. A name, an order number or a phone number works.`}</p>}
        </div>
      ) : null}
    </div>
  );
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section aria-label={title} className="border-b border-zinc-800 py-1 last:border-0">
    <h2 className="px-4 py-1 text-sm font-medium text-zinc-500">{title}</h2>
    <ul>{children}</ul>
  </section>
);
