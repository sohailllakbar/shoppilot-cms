"use client";

import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { FormPage, FormSection } from "../../components/formParts";
import { primaryButton, Problem } from "../../components/listParts";
import { Input, RowButton, Select, Toggle } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { downloadCsv, toCsv } from "../../lib/csv";
import { refreshData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import { loadCatalog } from "../spreadsheet/loadCatalog";
import { decodeFile } from "../spreadsheet/productFile";
import type { Category, Product } from "../types";
import { categoriesOf, findHere, moveProduct, otherCategory, takenIn, type OldCategory } from "./moveIn";
import { readOldShop, type OldProduct } from "./oldShopFile";
import { ResultList, type Result } from "./ResultList";
import { runMove } from "./runMove";

const maxFileBytes = 25 * 1024 * 1024;
const many = (count: number, one: string, more = `${one}s`) => `${new Intl.NumberFormat("en-GB").format(count)} ${count === 1 ? one : more}`;

type Ready = {
  names: string[];
  here: { products: Product[]; categories: Category[] };
  /** Those that can come. */
  coming: OldProduct[];
  /** Known before the start: here already, or impossible. */
  staying: Result[];
  leftOut: string[];
};

export default function MoveInPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <MoveIn />
      </AdminLayout>
    </AuthGuard>
  );
}

function MoveIn() {
  const { formatMoney, symbol } = useMoney();
  const [ready, setReady] = useState<Ready | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "read" | "move">("");
  const [categories, setCategories] = useState<Array<OldCategory & { choice: string }>>([]);
  const [pieces, setPieces] = useState("");
  const [isHidden, setIsHidden] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [photos, setPhotos] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [isStopping, setIsStopping] = useState(false);
  const mustStop = useRef(false);
  const isMoving = busy === "move";

  useEffect(() => {
    if (!isMoving) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    // A computer or phone that goes to sleep would stop the move. Not every browser can prevent it.
    const awake = navigator.wakeLock?.request("screen").catch(() => null);
    return () => {
      window.removeEventListener("beforeunload", warn);
      void awake?.then((lock) => lock?.release());
    };
  }, [isMoving]);
  useEffect(() => () => void (mustStop.current = true), []);

  const readFiles = async (files: File[]) => {
    setBusy("read");
    setError("");
    setReady(null);
    setResults([]);
    setStartedAt(0);
    try {
      const large = files.find(({ size }) => size > maxFileBytes);
      if (large) throw new Error(`“${large.name}” is larger than 25 MB. Please export your products in parts.`);
      const [texts, here] = await Promise.all([Promise.all(files.map(async (file) => ({ name: file.name, text: decodeFile(await file.arrayBuffer()) }))), loadCatalog()]);
      const { products, leftOut, fileProblem } = readOldShop(texts);
      if (fileProblem) throw new Error(fileProblem);

      const isHere = findHere(here.products);
      const taken = takenIn(here.products);
      const coming: OldProduct[] = [];
      const staying: Result[] = [];
      for (const product of products) {
        const moved = product.problem ? { problem: product.problem } : isHere(product) ? null : moveProduct(product, { categoryId: "", pieces: 0, isHidden: false }, taken);
        if (!moved) staying.push({ product, state: "here", notes: [] });
        else if ("problem" in moved) staying.push({ product, state: "failed", notes: [moved.problem] });
        else coming.push(product);
      }
      setCategories(categoriesOf(coming, here.categories).map((category) => ({ ...category, choice: category.id })));
      setReady({ names: files.map(({ name }) => name), here, coming, staying, leftOut });
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This file could not be read. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const facts = useMemo(() => {
    if (!ready) return null;
    const { coming } = ready;
    return {
      sizes: coming.reduce((sum, { variants, options }) => sum + (options.length ? variants.length : 0), 0),
      photos: new Set(coming.flatMap(({ images }) => images)).size,
      uncounted: coming.filter(({ sharedStock, variants }) => sharedStock === null && variants.some(({ stock }) => stock === null)).length,
      example: coming.find(({ variants }) => variants.some(({ price }) => price))
    };
  }, [ready]);

  const needsPieces = Boolean(facts?.uncounted) && !/^\d{1,6}$/.test(pieces.trim());

  const start = async () => {
    if (!ready || needsPieces) return;
    mustStop.current = false;
    setIsStopping(false);
    setError("");
    setResults([]);
    setPhotos(0);
    setStartedAt(Date.now());
    setBusy("move");
    try {
      await runMove({
        products: ready.coming, here: ready.here, categories, pieces: Number(pieces || 0), isHidden, send: apiFetch,
        isStopped: () => mustStop.current,
        onDone: (product, outcome) => setResults((now) => [...now, { product, ...outcome }]),
        onPhoto: () => setPhotos((now) => now + 1)
      });
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The move stopped. Please choose the file again to go on."));
    } finally {
      setBusy("");
      void refreshData("/api/");
    }
  };

  const total = ready?.coming.length ?? 0;
  const saved = results.filter(({ state }) => state === "saved").length;
  const isOver = Boolean(startedAt) && !isMoving;
  const isComplete = isOver && results.length === total;
  const all = [...(ready?.staying ?? []), ...results];
  const example = facts?.example?.variants.find(({ price }) => price);

  const saveList = () =>
    downloadCsv("moved-products.csv", toCsv([["Product", "What happened", "Good to know", "Row in the old file"], ...all.map(({ product, state, notes }) => [product.name, state === "saved" ? "Moved" : state === "here" ? "Was here already" : "Not moved", notes.join(" "), product.line])]));

  return (
    <FormPage title="Move in from another shop" back={["Products", "/products"]} text="Bring all products of your old shop here: with photos, sizes, prices and descriptions.">
      <FormSection title="1. Get the file from your old shop" text="In your old shop, open the list of products and press Export. Take all products, as CSV. We know the files of the two largest shop platforms, just as they come.">
        <p className="text-sm leading-6 text-zinc-400">Do you keep stock in several places? Then your old shop has a second file with the stock. Choose both files together.</p>
        <label className={`inline-flex min-h-12 items-center rounded-xl px-6 text-sm font-semibold focus-within:ring-2 focus-within:ring-emerald-300 ${busy ? "cursor-not-allowed bg-zinc-800 text-zinc-500" : ready ? "cursor-pointer border border-zinc-700 text-strong hover:border-zinc-500" : "cursor-pointer bg-emerald-500 text-zinc-950 hover:bg-emerald-400"}`}>
          {busy === "read" ? "Reading…" : ready ? "Choose another file" : "Choose the file"}
          <input
            type="file"
            multiple
            accept=".csv,text/csv"
            disabled={Boolean(busy)}
            className="sr-only"
            onChange={(event) => {
              const files = [...(event.target.files ?? [])];
              event.target.value = "";
              if (files.length) void readFiles(files);
            }}
          />
        </label>
        {ready ? <p className="break-words text-sm text-zinc-400">{ready.names.join(", ")}</p> : error ? <Problem>{error}</Problem> : null}
      </FormSection>

      {ready && facts && !startedAt ? (
        total ? (
          <>
            <FormSection title="2. Is this right?">
              <p className="text-lg font-semibold leading-7 text-strong">
                {many(total, "product")}
                {facts.sizes ? `, ${many(facts.sizes, say("size and colour"), say("sizes and colours"))}` : ""}
                {facts.photos ? `, ${many(facts.photos, "photo")}` : ""}
              </p>
              {example ? <p className="text-sm leading-6 text-zinc-300">“{facts.example!.name}” costs <span className="font-semibold text-strong">{formatMoney(example.salePrice ?? example.price)}</span>. The file does not say which money it means, and your shop uses {symbol}. Please look if this is right.</p> : null}
              {ready.staying.length ? <Staying results={ready.staying} /> : null}
              {ready.leftOut.length ? <p className="text-sm leading-6 text-zinc-300"><span className="font-semibold text-strong">These have no place here:</span> {ready.leftOut.join(", ")}. Please keep the file if you need them.</p> : null}
              {facts.uncounted ? <Input label="How many pieces of each?" numeric value={pieces} onChange={setPieces} hint={`The file has no number for ${many(facts.uncounted, "product")}. Write one that is true for now. With 0 they are shown as sold out. You can correct each one later.`} /> : null}
              <Toggle label="Keep them hidden until I have looked at them" checked={isHidden} onChange={setIsHidden} />
            </FormSection>

            <FormSection title="3. Where do they go?" text="The categories of your old shop, and the ones they get here.">
              <div className="grid gap-5 sm:grid-cols-2">
                {categories.map((category, index) => (
                  <Select
                    key={category.name.toLowerCase()}
                    label={`${category.name || "Without a category"} (${category.count})`}
                    value={category.choice}
                    onChange={(choice) => setCategories((now) => now.map((each, place) => (place === index ? { ...each, choice } : each)))}
                    options={[["", `New: ${category.name || otherCategory}`], ...ready.here.categories.map(({ _id, name }): [string, string] => [_id, name])]}
                  />
                ))}
              </div>
              <div className="border-t border-zinc-800 pt-5">
                <button type="button" disabled={Boolean(busy) || needsPieces} onClick={() => void start()} className={`${primaryButton} w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`}>{`Bring ${many(total, "product")} here`}</button>
                <p className="mt-3 text-sm leading-6 text-zinc-400">{needsPieces ? "Please write above how many pieces you have." : facts.photos ? "The photos are copied to this shop, so they stay when the old one closes. That takes a while. Please keep this page open." : "Please keep this page open."}</p>
              </div>
            </FormSection>
          </>
        ) : (
          <FormSection title="Nothing new in this file">
            <Staying results={ready.staying} isOpen />
          </FormSection>
        )
      ) : null}

      {ready && startedAt ? (
        <FormSection title={isMoving ? "Your products are on the way" : isComplete ? "Welcome to your new shop" : "The move stopped"}>
          {isMoving ? <Progress done={results.length} total={total} photos={photos} startedAt={startedAt} /> : (
            <>
              <p role="status" className="text-base leading-7 text-zinc-300">
                <span className="font-semibold text-strong">{saved ? `${many(saved, "product")} and ${many(photos, "photo")} are here` : "Nothing came along yet"}</span>{results.length - saved ? `, ${many(results.length - saved, "product")} could not come` : ""}.
                {isComplete ? "" : " To go on, choose the same file again. What is here already is not brought twice."}
              </p>
              {error ? <Problem>{error}</Problem> : null}
            </>
          )}
          {isMoving ? <RowButton disabled={isStopping} onClick={() => { mustStop.current = true; setIsStopping(true); }}>{isStopping ? "Stopping after this one…" : "Stop"}</RowButton> : (
            <>
              <div className="flex flex-wrap gap-3">
                <Link href="/products" className={primaryButton}>See your products</Link>
                <RowButton onClick={saveList}>Save this list as a file</RowButton>
              </div>
              {isComplete ? (
                <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-zinc-400">
                  <li>Look at some products, and buy one yourself as a test.</li>
                  <li>Your orders and customers are still in the old shop. Export them there too, and keep the files.</li>
                  <li>Do you have your own web address? Bring it under <Link href="/web-address" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">Web address</Link>. Old links to your products then lead here.</li>
                  <li>Close the old shop last, when everything works.</li>
                </ul>
              ) : null}
            </>
          )}
          <ResultList results={results} />
        </FormSection>
      ) : null}
    </FormPage>
  );
}

function Staying({ results, isOpen = false }: { results: Result[]; isOpen?: boolean }) {
  const here = results.filter(({ state }) => state === "here").length;
  const cannot = results.filter(({ state }) => state === "failed");
  return (
    <>
      {here ? <p className="text-sm leading-6 text-zinc-300">{many(here, "product is", "products are")} here already and {here === 1 ? "stays as it is" : "stay as they are"}.</p> : null}
      {cannot.length ? (
        <details open={isOpen} className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4">
          <summary className="min-h-12 cursor-pointer py-3 text-sm font-semibold leading-6 text-amber-200">{many(cannot.length, "product")} cannot come. See why</summary>
          <ResultList results={cannot} />
        </details>
      ) : null}
    </>
  );
}

function Progress({ done, total, photos, startedAt }: { done: number; total: number; photos: number; startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(clock);
  }, []);
  // The first few products say little about the others.
  const minutes = done >= 5 ? Math.ceil(((now - startedAt) / done) * (total - done) / 60_000) : 0;
  return (
    <div className="space-y-3">
      <div role="progressbar" aria-label="Products that are here" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="h-2 overflow-hidden rounded-full bg-zinc-800">
        <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${(done / Math.max(1, total)) * 100}%` }} />
      </div>
      <p className="text-sm leading-6 text-zinc-300">
        <span className="font-semibold text-strong">{done} of {many(total, "product")}</span>, {many(photos, "photo")} copied.{minutes > 0 && done < total ? ` ${minutes === 1 ? "About a minute" : `About ${minutes} minutes`} left.` : ""} Please keep this page open.
      </p>
    </div>
  );
}
