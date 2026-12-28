"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { AuthGuard } from "../components/AuthGuard";
import { FormPage, FormSection } from "../components/formParts";
import { DateInput, RowButton, Select } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { downloadCsv, toCsv } from "../lib/csv";
import { toStoreDay } from "../lib/storeDay";
import { useStoreSettings } from "../lib/useMoney";
import type { NewsletterSubscriber } from "../newsletter/types";
import { loadCatalog } from "../products/spreadsheet/loadCatalog";
import { productsToCsv } from "../products/spreadsheet/productFile";
import { customersToCsv, daysOf, ordersToCsv, periodNames, soldToCsv, type FileCustomer, type FileOrder, type Period } from "./shopFiles";

const many = (count: number, one: string, more = `${one}s`) => `${new Intl.NumberFormat("en-GB").format(count)} ${count === 1 ? one : more}`;

export default function FilesPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Files />
      </AdminLayout>
    </AuthGuard>
  );
}

function Files() {
  const toast = useAdminToast();
  const settings = useStoreSettings();
  const symbol = settings?.currencySymbol ?? "";
  const timeZone = settings?.timezone;
  const today = toStoreDay(new Date().toISOString(), timeZone);
  const [busy, setBusy] = useState("");
  const [count, setCount] = useState(0);
  const [period, setPeriod] = useState<Period>("all");
  const [own, setOwn] = useState({ from: "", to: "" });
  const [lines, setLines] = useState<"orders" | "products">("orders");

  /** Reads part after part, until there is no next one. */
  const readParts = async <Item,>(pathOf: (next: string) => string, itemsOf: (data: Record<string, unknown>) => Item[]) => {
    const all: Item[] = [];
    for (let next: string | number | null = ""; next !== null; ) {
      const { data }: { data?: Record<string, unknown> } = await apiFetch<Record<string, unknown>>(pathOf(String(next)));
      all.push(...itemsOf(data ?? {}));
      setCount(all.length);
      next = (data?.next as string | number | null) ?? null;
    }
    return all;
  };

  const run = async (name: string, work: () => Promise<{ text: string; done: string } | string>, fileName: string) => {
    setBusy(name);
    setCount(0);
    try {
      const file = await work();
      if (typeof file === "string") return toast.info(file);
      downloadCsv(`${fileName}.csv`, file.text);
      toast.success(`${file.done} in your downloads.`);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This file could not be made. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const products = () =>
    run("products", async () => {
      const { products: all, categories } = await loadCatalog();
      return all.length ? { text: productsToCsv(all, categories), done: many(all.length, "product") } : "You have no products yet.";
    }, `products-${today}`);

  const orders = () => {
    const { from, to } = period === "own" ? own : daysOf(period, today);
    if (period === "own" && (!from || !to || from > to)) return void toast.error("Please choose the first and the last day.");
    void run("orders", async () => {
      const all = await readParts<FileOrder>((after) => `/api/files/orders?${new URLSearchParams({ ...(from ? { from } : {}), ...(to ? { to } : {}), ...(after ? { after } : {}) })}`, (data) => data.orders as FileOrder[]);
      return all.length ? { text: (lines === "orders" ? ordersToCsv : soldToCsv)(all, symbol, timeZone), done: many(all.length, "order") } : "There are no orders on these days.";
    }, `${lines === "orders" ? "orders" : "sold"}-${from ? `${from}-to-${to}` : today}`);
  };

  const customers = () =>
    run("customers", async () => {
      const all = await readParts<FileCustomer>((page) => `/api/files/customers?page=${page || 1}`, (data) => data.customers as FileCustomer[]);
      return all.length ? { text: customersToCsv(all, symbol, timeZone), done: many(all.length, "customer") } : "You have no customers yet.";
    }, `customers-${today}`);

  const newsletter = () =>
    run("newsletter", async () => {
      const all = (await apiFetch<{ subscribers: Pick<NewsletterSubscriber, "email" | "name" | "phone">[] }>("/api/newsletter/subscribers/active?limit=10000")).data?.subscribers ?? [];
      return all.length ? { text: toCsv([["Email", "Name", "Phone"], ...all.map(({ email, name, phone }) => [email, name, phone])]), done: many(all.length, "address", "addresses") } : "Nobody is on your list yet.";
    }, `newsletter-${today}`);

  const button = (name: string, start: () => unknown) => <RowButton disabled={Boolean(busy)} onClick={() => void start()}>{busy === name ? (count ? `${many(count, "line")} so far…` : "One moment…") : "Download"}</RowButton>;

  return (
    <FormPage title="Your data as files" text="Everything here is yours. Take it along for your accountant, for Excel or Google Sheets, or just to be safe.">
      <FormSection title="Orders" text="Who bought what, where it is, and the money.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="Which orders" value={period} onChange={(next) => setPeriod(next as Period)} options={periodNames} />
          <Select label="One line for each" value={lines} onChange={(next) => setLines(next as typeof lines)} options={[["orders", "Order"], ["products", "Product in an order"]]} />
          {period === "own" ? (
            <>
              <DateInput label="First day" value={own.from} onChange={(from) => setOwn((now) => ({ ...now, from }))} />
              <DateInput label="Last day" value={own.to} min={own.from} onChange={(to) => setOwn((now) => ({ ...now, to }))} />
            </>
          ) : null}
        </div>
        {button("orders", orders)}
      </FormSection>
      <FormSection title="Customers" text="Names, phones and emails, how much they bought, and your own notes.">{button("customers", customers)}</FormSection>
      <FormSection title="Products" text="Prices, stock, photos and texts. You can also change this file and read it back in.">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {button("products", products)}
          <TextLink href="/products/spreadsheet">Read a changed file back in</TextLink>
        </div>
      </FormSection>
      <FormSection title="Newsletter list" text="Everybody who wants your news today.">{button("newsletter", newsletter)}</FormSection>
      <p className="text-sm leading-6 text-zinc-400">These files hold the names and phones of real people. Keep them where only you can open them, and send them to nobody who does not need them.</p>
    </FormPage>
  );
}

const TextLink = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-400 underline underline-offset-4 transition hover:text-strong">{children}</Link>;
