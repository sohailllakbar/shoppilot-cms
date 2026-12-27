"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { RowButton, Toggle } from "../../components/simpleForm";
import { useStoreType } from "../../lib/useStoreType";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { withOwnPrices } from "../productData";
import type { Category, CategoryListResponse, Product, ProductListResponse } from "../types";
import { decodeFile, exampleCsv, productsToCsv, readProductFile, type FileRow } from "./productFile";

const pageSize = 100;
const maxFileBytes = 5 * 1024 * 1024;
const shownRows = 200;
/** A few at a time: quicker than one by one, and gentle on the store. */
const savesAtOnce = 3;

type Outcome = { state: "saved" } | { state: "failed"; reason: string };

const readAll = async <TItem,>(path: string, readPage: (query: string) => Promise<{ items: TItem[]; pagination: { totalPages: number } } | undefined>) => {
  const first = await readPage(`${path}?page=1&limit=${pageSize}`);
  if (!first) throw new Error("The store sent an empty answer. Please try again.");
  const others = await Promise.all(Array.from({ length: Math.max(0, first.pagination.totalPages - 1) }, (_, index) => readPage(`${path}?page=${index + 2}&limit=${pageSize}`)));
  return [first, ...others].flatMap((page) => page?.items ?? []);
};

const loadCatalog = async () => {
  const [products, categories] = await Promise.all([
    readAll<Product>("/api/products", async (path) => (await apiFetch<ProductListResponse>(path)).data),
    readAll<Category>("/api/categories", async (path) => (await apiFetch<CategoryListResponse>(path)).data)
  ]);
  // The file holds the owner's own prices, so saving it back after a sale does not make the sale permanent.
  return { products: products.map(withOwnPrices), categories };
};

const download = (name: string, text: string) => {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const count = (number: number, one: string, many = `${one}s`) => `${number} ${number === 1 ? one : many}`;
const badges: Record<FileRow["action"], [label: string, colours: string]> = {
  create: ["New", "bg-emerald-500/15 text-emerald-300"],
  update: ["Change", "bg-sky-500/15 text-sky-300"],
  same: ["No change", "bg-zinc-800 text-zinc-400"],
  problem: ["Problem", "bg-red-500/15 text-red-300"]
};

export default function ProductSpreadsheetPage() {
  const type = useStoreType();
  const [busy, setBusy] = useState<"" | "download" | "example" | "read" | "save">("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<FileRow[]>([]);
  const [useStock, setUseStock] = useState(false);
  const [outcomes, setOutcomes] = useState<Record<number, Outcome>>({});
  const stopRequested = useRef(false);

  const stockRows = rows.filter((row) => row.stockChange && row.action !== "problem");
  const actionOf = (row: FileRow) => (row.action === "same" && useStock && row.stockChange ? "update" : row.action);
  const waiting = rows.filter((row) => ["create", "update"].includes(actionOf(row)) && outcomes[row.line]?.state !== "saved");
  const total = (action: FileRow["action"]) => rows.filter((row) => actionOf(row) === action).length;
  const saved = Object.values(outcomes).filter((outcome) => outcome.state === "saved").length;
  const failed = Object.values(outcomes).length - saved;
  // Rows that need the owner's attention come first.
  const sorted = [...rows].sort((a, b) => Number(b.action === "problem" || outcomes[b.line]?.state === "failed") - Number(a.action === "problem" || outcomes[a.line]?.state === "failed") || Number(actionOf(a) === "same") - Number(actionOf(b) === "same") || a.line - b.line);

  useEffect(() => {
    if (busy !== "save") return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);
  // Leaving the page through the menu also stops the saving, instead of carrying on unseen.
  useEffect(() => () => void (stopRequested.current = true), []);

  const run = async (task: "download" | "example" | "read", work: () => Promise<void>) => {
    setBusy(task);
    setError("");
    try {
      await work();
    } catch (cause) {
      setError(getApiErrorMessage(cause, "Something went wrong. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const downloadProducts = () =>
    run("download", async () => {
      const { products, categories } = await loadCatalog();
      download(`products-${new Date().toLocaleDateString("en-CA")}.csv`, productsToCsv(products, categories));
    });

  const downloadExample = () =>
    run("example", async () => {
      const { categories } = await loadCatalog();
      download("products-example.csv", exampleCsv(categories.find((category) => category.isActive)?.name ?? type.categoryExamples[0] ?? "", type));
    });

  const readFile = (file: File) =>
    run("read", async () => {
      setRows([]);
      setOutcomes({});
      setUseStock(false);
      setFileName(file.name);
      if (file.size > maxFileBytes) throw new Error("This file is larger than 5 MB. Please split it into smaller files.");
      const text = decodeFile(await file.arrayBuffer());
      const { products, categories } = await loadCatalog();
      const result = readProductFile(text, products, categories);
      if (result.fileProblem) throw new Error(result.fileProblem);
      setRows(result.rows);
    });

  const save = async () => {
    const queue = [...waiting];
    stopRequested.current = false;
    setBusy("save");
    setError("");
    setOutcomes((current) => Object.fromEntries(Object.entries(current).filter(([, outcome]) => outcome.state === "saved")));
    const work = async () => {
      for (let row = queue.shift(); row && !stopRequested.current; row = queue.shift()) {
        const body = JSON.stringify({ ...row.changes, ...(useStock && row.stockChange ? { stock: row.stockChange.to } : {}) });
        let outcome: Outcome = { state: "saved" };
        try {
          await apiFetch(row.productId ? `/api/products/${row.productId}` : "/api/products", { method: row.productId ? "PATCH" : "POST", body });
        } catch (cause) {
          outcome = { state: "failed", reason: getApiErrorMessage(cause, "This product was not saved.") };
        }
        const line = row.line;
        setOutcomes((current) => ({ ...current, [line]: outcome }));
      }
    };
    await Promise.all(Array.from({ length: savesAtOnce }, work));
    setBusy("");
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 pb-24 sm:px-6">
          <header>
            <Link href="/products" className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-400 hover:text-white">← Products</Link>
            <h1 className="text-2xl font-semibold text-white sm:text-3xl">Products by spreadsheet</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Add or change many products at once with Excel or Google Sheets. You see every change before anything is saved.</p>
          </header>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-white">1. Get the file</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">Download your products to change them, or an example to add your first ones. Each row is one product, and the SKU tells us which one.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <RowButton disabled={Boolean(busy)} onClick={() => void downloadProducts()}>{busy === "download" ? "Preparing..." : "Download my products"}</RowButton>
              <RowButton disabled={Boolean(busy)} onClick={() => void downloadExample()}>{busy === "example" ? "Preparing..." : "Download an example"}</RowButton>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-white">2. Choose your finished file</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">Save it as CSV first (in Excel: File, Save As, CSV UTF-8). An empty cell changes nothing, except an empty sale price, which ends the sale. Products missing from the file stay as they are.</p>
            <label className={`mt-4 inline-flex min-h-12 items-center rounded-xl px-5 text-sm font-semibold focus-within:ring-2 focus-within:ring-emerald-300 ${busy ? "cursor-not-allowed bg-zinc-800 text-zinc-500" : "cursor-pointer bg-emerald-500 text-zinc-950 hover:bg-emerald-400"}`}>
              {busy === "read" ? "Reading the file..." : "Choose file"}
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv"
                disabled={Boolean(busy)}
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  // Cleared, so that choosing the same file again after a correction works.
                  event.target.value = "";
                  if (file) void readFile(file);
                }}
              />
            </label>
            {fileName ? <p className="mt-3 break-words text-sm text-zinc-400">{fileName}</p> : null}
            {error ? <p role="alert" className="mt-3 rounded-xl border border-red-900/70 bg-red-950/40 px-4 py-3 text-sm leading-6 text-red-300">{error}</p> : null}
          </section>

          {rows.length ? (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-white">3. Check and save</h2>
              <p className="mt-1 text-sm leading-6 text-zinc-300">
                {count(total("create"), "new product")}, {count(total("update"), "change")}, {total("same")} without changes{total("problem") ? `, ${count(total("problem"), "row")} with a problem` : ""}.
              </p>
              {total("problem") ? <p className="mt-1 text-sm leading-6 text-amber-300">Rows with a problem are skipped. Correct them in your file and choose it again.</p> : null}

              {stockRows.length ? (
                <fieldset disabled={Boolean(busy) || Boolean(saved)} className="mt-4 rounded-xl border border-zinc-800 p-4 disabled:opacity-60">
                  <Toggle label={`Also change the stock of ${count(stockRows.length, "product")}`} checked={useStock} onChange={setUseStock} />
                  <p className="mt-1 text-sm leading-6 text-zinc-400">Leave this off if you downloaded the file a while ago. Orders since then have already lowered the stock, and the file would put it back.</p>
                </fieldset>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {busy === "save" ? (
                  <RowButton onClick={() => (stopRequested.current = true)}>Stop</RowButton>
                ) : waiting.length ? (
                  <button type="button" disabled={Boolean(busy)} onClick={() => void save()} className="min-h-12 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 disabled:opacity-50">
                    {failed ? `Try again with ${count(waiting.length, "product")}` : `Save ${count(waiting.length, "product")}`}
                  </button>
                ) : null}
                <p role="status" className="text-sm text-zinc-300">
                  {busy === "save" ? `Saving: ${saved + failed} of ${saved + waiting.length}. Keep this page open.` : saved || failed ? `${count(saved, "product")} saved${failed ? `, ${failed} not saved` : ""}.` : waiting.length ? "" : "There is nothing to save."}
                </p>
              </div>

              <ul className="mt-5 divide-y divide-zinc-800 border-t border-zinc-800">
                {sorted.slice(0, shownRows).map((row) => {
                  const outcome = outcomes[row.line];
                  const [label, colours] = outcome?.state === "saved" ? ["Saved", "bg-emerald-500 text-zinc-950"] : outcome ? ["Not saved", "bg-red-500/15 text-red-300"] : badges[actionOf(row)];
                  const stockNote = row.stockChange && row.action !== "problem" ? (useStock ? `Stock: ${row.stockChange.from} → ${row.stockChange.to}` : `Stock stays ${row.stockChange.from} (the file says ${row.stockChange.to})`) : "";
                  return (
                    <li key={row.line} className="flex items-start gap-3 py-3">
                      <span className={`mt-0.5 w-20 shrink-0 rounded-md py-1 text-center text-xs font-semibold ${colours}`}>{label}</span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold text-white">{row.name || "No name"}</p>
                        <p className="break-words text-xs text-zinc-500">Row {row.line}{row.sku ? ` · ${row.sku}` : ""}</p>
                        {[...row.problems, ...(outcome?.state === "failed" ? [outcome.reason] : [])].map((problem) => <p key={problem} className="mt-1 break-words text-sm leading-6 text-red-300">{problem}</p>)}
                        {row.action === "problem" ? null : [...row.notes, stockNote].filter(Boolean).map((note) => <p key={note} className="mt-1 break-words text-sm leading-6 text-zinc-400">{note}</p>)}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {rows.length > shownRows ? <p className="pt-4 text-sm text-zinc-400">Showing the first {shownRows} of {rows.length} rows. The others are saved too.</p> : null}
            </section>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}
