"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, PageHead } from "../../components/listParts";
import { RowButton, Toggle } from "../../components/simpleForm";
import { useStoreType } from "../../lib/useStoreType";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { downloadCsv } from "../../lib/csv";
import { saveCosts, type NewCost } from "../../earnings/costText";
import { loadCatalog, loadCosts } from "./loadCatalog";
import { isOldShopFile } from "../move-in/oldShopFile";
import type { ProductDetailResponse } from "../types";
import { decodeFile, exampleCsv, productsToCsv, readProductFile, type FileRow } from "./productFile";

const maxFileBytes = 5 * 1024 * 1024;
const shownRows = 200;
/** A few at a time: quicker than one by one, and gentle on the store. */
const savesAtOnce = 3;

type Outcome = { state: "saved" } | { state: "failed"; reason: string };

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
  const [isFromOldShop, setIsFromOldShop] = useState(false);
  const [rows, setRows] = useState<FileRow[]>([]);
  const [useStock, setUseStock] = useState(false);
  const [outcomes, setOutcomes] = useState<Record<number, Outcome>>({});
  const stopRequested = useRef(false);
  /** New products that are in the shop already, by their row. When only the cost failed, they are not made twice. */
  const made = useRef(new Map<number, string>());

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
      const [{ products, categories }, costs] = await Promise.all([loadCatalog(), loadCosts()]);
      downloadCsv(`products-${new Date().toLocaleDateString("en-CA")}.csv`, productsToCsv(products, categories, costs));
    });

  const downloadExample = () =>
    run("example", async () => {
      const { categories } = await loadCatalog();
      downloadCsv("products-example.csv", exampleCsv(categories.find((category) => category.isActive)?.name ?? type.categoryExamples[0] ?? "", type));
    });

  const readFile = (file: File) =>
    run("read", async () => {
      setRows([]);
      setOutcomes({});
      made.current.clear();
      setUseStock(false);
      setFileName(file.name);
      if (file.size > maxFileBytes) throw new Error("This file is larger than 5 MB. Please split it into smaller files.");
      const text = decodeFile(await file.arrayBuffer());
      const isForeign = isOldShopFile(text);
      setIsFromOldShop(isForeign);
      if (isForeign) return;
      const [{ products, categories }, costs] = await Promise.all([loadCatalog(), loadCosts()]);
      const result = readProductFile(text, products, categories, costs);
      if (result.fileProblem) throw new Error(result.fileProblem);
      setRows(result.rows);
    });

  const save = async () => {
    const queue = [...waiting];
    stopRequested.current = false;
    setBusy("save");
    setError("");
    setOutcomes((current) => Object.fromEntries(Object.entries(current).filter(([, outcome]) => outcome.state === "saved")));
    const costs: Array<NewCost & { line: number }> = [];
    const work = async () => {
      for (let row = queue.shift(); row && !stopRequested.current; row = queue.shift()) {
        const changes = { ...row.changes, ...(useStock && row.stockChange ? { stock: row.stockChange.to } : {}) };
        let outcome: Outcome = { state: "saved" };
        try {
          let productId = row.productId || made.current.get(row.line) || "";
          if (!productId) {
            productId = (await apiFetch<ProductDetailResponse>("/api/products", { method: "POST", body: JSON.stringify(changes) })).data?.product._id ?? "";
            made.current.set(row.line, productId);
          } else if (row.productId && Object.keys(changes).length) await apiFetch(`/api/products/${productId}`, { method: "PATCH", body: JSON.stringify(changes) });
          if (row.costChange && productId) {
            costs.push({ line: row.line, product: productId, variantId: "", cost: row.costChange });
            // Its row is done when the cost is saved too.
            continue;
          }
        } catch (cause) {
          outcome = { state: "failed", reason: getApiErrorMessage(cause, "This product was not saved.") };
        }
        const line = row.line;
        setOutcomes((current) => ({ ...current, [line]: outcome }));
      }
    };
    await Promise.all(Array.from({ length: savesAtOnce }, work));
    // All costs in a few requests. Whoever stops still gets the costs of the products that were saved.
    for (let start = 0; start < costs.length; start += 200) {
      const some = costs.slice(start, start + 200);
      const outcome = await saveCosts(some.map(({ product, variantId, cost }) => ({ product, variantId, cost }))).then((): Outcome => ({ state: "saved" }), (cause: unknown): Outcome => ({ state: "failed", reason: `The product is saved, but not what it costs you. ${getApiErrorMessage(cause, "Please try again.")}` }));
      setOutcomes((current) => ({ ...current, ...Object.fromEntries(some.map(({ line }) => [line, outcome])) }));
    }
    setBusy("");
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <ListPage isNarrow>
          <PageHead title="Products by spreadsheet" back={["Products", "/products"]}>Add or change many products at once with Excel or Google Sheets. You see every change before anything is saved.</PageHead>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-strong">1. Get the file</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-400">Download your products to change them, or an example to add your first ones. Each row is one product, and the SKU tells us which one.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <RowButton disabled={Boolean(busy)} onClick={() => void downloadProducts()}>{busy === "download" ? "Preparing..." : "Download my products"}</RowButton>
              <RowButton disabled={Boolean(busy)} onClick={() => void downloadExample()}>{busy === "example" ? "Preparing..." : "Download an example"}</RowButton>
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-strong">2. Choose your finished file</h2>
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
            {isFromOldShop ? <p role="status" className="mt-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-sm leading-6 text-sky-100">This file comes from another shop platform. <Link href="/products/move-in" className="font-semibold text-strong underline underline-offset-4">Move in from another shop</Link> can read it, with all photos and sizes.</p> : null}
            {error ? <p role="alert" className="mt-3 rounded-xl border border-red-900/70 bg-red-950/40 px-4 py-3 text-sm leading-6 text-red-300">{error}</p> : null}
          </section>

          {rows.length ? (
            <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
              <h2 className="text-lg font-semibold text-strong">3. Check and save</h2>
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
                        <p className="break-words text-sm font-semibold text-strong">{row.name || "No name"}</p>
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
        </ListPage>
      </AdminLayout>
    </AuthGuard>
  );
}
