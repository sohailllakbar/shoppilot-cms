"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { ClipboardEvent } from "react";
import { visibleSizeChart } from "@shoppilot/shared";
import { AdminLayout } from "../../../components/AdminLayout";
import { useAdminToast } from "../../../components/AdminToast";
import { AuthGuard } from "../../../components/AuthGuard";
import { Area, RowButton, Select } from "../../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../../lib/api";
import type { Category, CategoryDetailResponse, CategoryListResponse } from "../../types";
import { chartToGrid, maxColumns, maxSizes, pasteInto, readGrid, starters, type Grid, type Unit } from "./chartGrid";

const readCategory = async (id: string) => {
  const category = (await apiFetch<CategoryDetailResponse>(`/api/categories/${id}`)).data?.category;
  if (!category) throw new Error("This category could not be found.");
  return category;
};

export default function SizeChartPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useAdminToast();
  const [category, setCategory] = useState<Category | null>(null);
  const [others, setOthers] = useState<Category[]>([]);
  const [grid, setGrid] = useState<Grid | null>(null);
  const [unit, setUnit] = useState<Unit>("in");
  const [note, setNote] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [showProblems, setShowProblems] = useState(false);
  const [busy, setBusy] = useState<"" | "save" | "copy">("");
  const [error, setError] = useState("");

  const show = (chart: Category["sizeChart"]) => {
    setGrid(chart ? chartToGrid(chart) : null);
    setUnit(chart?.unit ?? "in");
    setNote(chart?.note ?? "");
  };

  useEffect(() => {
    let isCurrent = true;
    readCategory(id)
      .then((loaded) => {
        if (!isCurrent) return;
        setCategory(loaded);
        show(loaded.sizeChart);
      })
      .catch((cause) => isCurrent && setError(getApiErrorMessage(cause, "The size chart could not be loaded.")));
    // Copying from another category is an extra, so this page also works without the list.
    apiFetch<CategoryListResponse>("/api/categories?page=1&limit=100")
      .then((response) => isCurrent && setOthers((response.data?.items ?? []).filter((item) => item.hasSizeChart && item._id !== id)))
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [id]);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const change = (next: Grid) => {
    setGrid(next);
    setIsDirty(true);
  };

  const result = grid ? readGrid(grid, unit, note) : null;
  const problems = showProblems ? result?.problems ?? [] : [];
  const isShownInStore = Boolean(visibleSizeChart(result?.chart));

  const save = async (removing = false) => {
    setError("");
    if (!removing && result?.problems.length) {
      setShowProblems(true);
      return;
    }
    if (!removing && (!result?.chart.columns.length || !result.chart.rows.length)) {
      setError("Add at least one size and one measurement before saving.");
      return;
    }
    if (removing && !window.confirm("Remove this size chart from the store?")) return;
    setBusy("save");
    try {
      const response = await apiFetch<CategoryDetailResponse>(`/api/categories/${id}`, { method: "PATCH", body: JSON.stringify({ sizeChart: removing ? null : result?.chart }) });
      if (response.data) setCategory(response.data.category);
      show(response.data?.category.sizeChart ?? null);
      setIsDirty(false);
      setShowProblems(false);
      toast.success(removing ? "Size chart removed." : "Size chart saved.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The size chart could not be saved. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const copyFrom = async (otherId: string) => {
    setBusy("copy");
    setError("");
    try {
      show((await readCategory(otherId)).sizeChart);
      setIsDirty(true);
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This chart could not be copied. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const paste = (event: ClipboardEvent, row: number, column: number) => {
    const text = event.clipboardData.getData("text/plain").replace(/[\r\n]+$/, "");
    if (!grid || !/[\t\n]/.test(text)) return;
    event.preventDefault();
    change(pasteInto(grid, row, column, text));
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 sm:px-6 sm:py-8">
          <header>
            <Link href="/categories" onClick={(event) => isDirty && !window.confirm("Leave without saving the size chart?") && event.preventDefault()} className="inline-flex min-h-11 items-center text-sm font-semibold text-zinc-400 hover:text-white">← All categories</Link>
            <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white">Size chart{category ? `: ${category.name}` : ""}</h1>
            <p className="mt-2 max-w-2xl text-base leading-7 text-zinc-400">Shoppers can open this chart next to the sizes on every product in this category. A good chart means fewer returns.</p>
          </header>

          {error ? <p role="alert" className="rounded-2xl border border-red-900/60 bg-red-950/50 p-4 text-sm text-red-300">{error}</p> : null}
          {!category && !error ? <p className="py-16 text-center text-zinc-400">Loading the size chart…</p> : null}

          {category && !grid ? (
            <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
              <h2 className="text-xl font-semibold text-white">What do you sell here?</h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">We prepare the table. You fill in your own measurements, and you can change every name.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {starters.map((starter) => (
                  <button key={starter.label} type="button" onClick={() => { change(starter.grid); setUnit(starter.unit); }} className="min-h-20 rounded-2xl border border-zinc-700 bg-zinc-900 p-4 text-left transition hover:border-emerald-500">
                    <span className="block font-semibold text-white">{starter.label}</span>
                    <span className="mt-1 block text-sm text-zinc-400">{starter.grid[0]?.slice(1).join(", ")}</span>
                  </button>
                ))}
              </div>
              {others.length ? (
                <div className="mt-6 max-w-sm">
                  <Select label="Or copy the chart of another category" value="" onChange={(value) => value && void copyFrom(value)} options={[["", busy === "copy" ? "Copying…" : "Choose a category"], ...others.map((item): [string, string] => [item._id, item.name])]} />
                </div>
              ) : null}
            </section>
          ) : null}

          {category && grid ? (
            <>
              <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
                <div className="max-w-sm">
                  <Select label="Measurements are in" value={unit} onChange={(value) => { setUnit(value as Unit); setIsDirty(true); }} options={[["in", "Inches"], ["cm", "Centimetres"], ["", "Different units (for example shoes)"]]} hint={unit ? "Shoppers can switch between inches and centimetres. Changing this does not change your numbers." : "Your values are shown exactly as you write them."} />
                </div>
                <p className="mt-5 text-sm leading-6 text-zinc-400">Tip: copy a table in Excel or Google Sheets and paste it into any box.</p>

                <div className="mt-3 overflow-x-auto pb-2">
                  <div className="w-max space-y-1.5">
                      {grid.map((cells, row) => (
                        <div key={row} className="flex items-center gap-1.5">
                          {cells.map((cell, column) => {
                            const problem = problems.find((item) => item.row === row && item.column === column);
                            const isName = row === 0 || column === 0;
                            return (
                              <div key={column} className={column === 0 ? "sticky left-0 z-10 bg-zinc-950" : ""}>
                                {row === 0 && column === 0 ? (
                                  <span className="block w-24 px-3 text-sm font-semibold text-zinc-300">Size</span>
                                ) : (
                                  <input
                                    value={cell}
                                    aria-label={row === 0 ? `Name of measurement ${column}` : column === 0 ? `Size ${row}` : `${grid[0]?.[column] || `Measurement ${column}`} for size ${cells[0] || row}`}
                                    aria-invalid={Boolean(problem)}
                                    title={problem?.text}
                                    inputMode={!isName && unit ? "decimal" : undefined}
                                    onPaste={(event) => paste(event, row, column)}
                                    onChange={(event) => change(grid.map((line, y) => (y === row ? line.map((value, x) => (x === column ? event.target.value : value)) : line)))}
                                    className={`h-12 rounded-xl border px-3 text-base text-white outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:text-sm ${column === 0 ? "w-24" : "w-32"} ${isName ? "bg-zinc-800 font-semibold" : "bg-zinc-900"} ${problem ? "border-red-500" : "border-zinc-700"}`}
                                  />
                                )}
                              </div>
                            );
                          })}
                          {row > 0 && grid.length > 2 ? <RemoveButton label={`Remove size ${cells[0] || row}`} onClick={() => change(grid.filter((_, y) => y !== row))} /> : null}
                        </div>
                      ))}
                      {(grid[0]?.length ?? 0) > 2 ? (
                        <div className="flex gap-1.5">
                          {grid[0]?.map((name, column) => (
                            <div key={column} className={column === 0 ? "w-24" : "w-32 text-center"}>
                              {column > 0 ? <RemoveButton label={`Remove measurement ${name || column}`} onClick={() => change(grid.map((line) => line.filter((_, x) => x !== column)))} /> : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-3">
                  <RowButton disabled={grid.length > maxSizes} onClick={() => change([...grid, (grid[0] ?? []).map(() => "")])}>+ Add a size</RowButton>
                  <RowButton disabled={(grid[0]?.length ?? 0) > maxColumns} onClick={() => change(grid.map((line) => [...line, ""]))}>+ Add a measurement</RowButton>
                </div>

                {problems.length ? (
                  <div role="alert" className="mt-5 rounded-2xl border border-red-900/60 bg-red-950/50 p-4 text-sm leading-6 text-red-300">
                    <p className="font-semibold">Please correct the red boxes:</p>
                    <ul className="mt-1 list-disc pl-5">{[...new Set(problems.map((item) => item.text))].slice(0, 6).map((text) => <li key={text}>{text}</li>)}</ul>
                  </div>
                ) : null}

                <div className="mt-6">
                  <Area label="Note for shoppers (optional)" value={note} onChange={(value) => { setNote(value.slice(0, 500)); setIsDirty(true); }} placeholder="Measure over light clothing. Between two sizes? Choose the larger one." />
                </div>
              </section>

              {!isShownInStore ? <p className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm leading-6 text-amber-200">Shoppers do not see this chart yet. Fill in at least one measurement.</p> : null}

              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={Boolean(busy) || !isDirty} onClick={() => void save()} className="min-h-12 w-full rounded-xl bg-emerald-500 px-8 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400 sm:w-auto">
                  {busy === "save" ? "Saving…" : isDirty ? "Save size chart" : "Saved"}
                </button>
                {category.sizeChart ? <RowButton danger disabled={Boolean(busy)} onClick={() => void save(true)}>Remove size chart</RowButton> : <RowButton onClick={() => { show(null); setIsDirty(false); setShowProblems(false); }}>Start again</RowButton>}
              </div>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="h-11 w-11 rounded-xl text-xl leading-none text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400">
      ×
    </button>
  );
}
