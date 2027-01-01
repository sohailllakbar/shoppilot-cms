import { chartValueIn, type FinderKind, isAmerican, isLengthColumn, isMeasurement, shopCountry, type SizeChart, t, usualRingChart, visibleSizeChart } from "@shoppilot/shared";
import { useState } from "react";
import type { Product } from "../lib/storefront";
import { SizeFinder } from "./guides/SizeFinder";
import { Sheet } from "./Sheet";

export const productSizeChart = (product: Product) => (typeof product.category === "object" ? visibleSizeChart(product.category?.sizeChart) : null);

const unitNames = { in: "Inches", cm: "Centimetres" } as const;

export function SizeTable({ chart, selectedSize = "" }: { chart: SizeChart; selectedSize?: string }) {
  const canConvert = Boolean(chart.unit) && chart.columns.some(isLengthColumn) && chart.rows.every((row) => row.values.every((value, index) => !value || !isLengthColumn(chart.columns[index] ?? "") || isMeasurement(value)));
  const [unit, setUnit] = useState(canConvert && isAmerican(shopCountry()) ? "in" : chart.unit);

  return (
    <div>
      {canConvert ? (
        <div role="group" aria-label={t("Show measurements in")} className="mb-4 inline-flex rounded-full border border-slate-300 p-1">
          {(["in", "cm"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={unit === option} onClick={() => setUnit(option)} className={`min-h-11 rounded-full px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${unit === option ? "bg-brand text-on-brand" : "text-slate-700"}`}>
              {t(unitNames[option])}
            </button>
          ))}
        </div>
      ) : null}
      <div tabIndex={0} role="region" aria-label={t("Size chart")} className="overflow-x-auto border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
        <table className="w-full border-collapse text-start text-sm text-slate-700">
          <thead>
            <tr className="bg-slate-100 text-slate-950">
              <th scope="col" className="sticky start-0 bg-slate-100 px-3 py-3 sm:px-4 font-semibold">{t("Size")}</th>
              {chart.columns.map((column, index) => <th key={index} scope="col" className="whitespace-nowrap px-3 py-3 sm:px-4 font-semibold">{t(column)}</th>)}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((row) => {
              const isSelected = Boolean(selectedSize) && row.size.trim().toLowerCase() === selectedSize.trim().toLowerCase();
              return (
                <tr key={row.size} aria-current={isSelected ? "true" : undefined} className={`border-t border-slate-200 ${isSelected ? "bg-amber-50 font-semibold text-slate-950" : ""}`}>
                  <th scope="row" className={`sticky start-0 whitespace-nowrap px-3 py-3 sm:px-4 font-semibold text-slate-950 ${isSelected ? "bg-amber-50" : "bg-page"}`}>
                    {t(row.size)}
                    {isSelected ? <span className="block text-xs font-medium text-slate-600">{t("Your choice")}</span> : null}
                  </th>
                  {row.values.map((value, index) => <td key={index} className="whitespace-nowrap px-3 py-3 sm:px-4 tabular-nums">{value ? chartValueIn(chart, index, value, unit) : "–"}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {chart.note ? <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">{t(chart.note)}</p> : null}
    </div>
  );
}

type SizeGuideProps = { title: string; sizes: string[]; selectedSize: string; /** Null: the shop has no chart for this category. */ chart: SizeChart | null; finder: FinderKind | null; onChoose: (size: string) => void; onClose: () => void };

/** How to measure, and the table with every size. */
export function SizeGuideDialog({ title, sizes, selectedSize, chart, finder, onChoose, onClose }: SizeGuideProps) {
  const table = chart ?? (finder === "ring" ? usualRingChart(sizes) : null);
  return (
    <Sheet title={title} onClose={onClose}>
      {finder ? <SizeFinder kind={finder} sizes={sizes} chart={chart} onChoose={onChoose} /> : null}
      {finder && table ? <h3 className="mb-3 mt-8 text-base font-semibold">{t("All sizes")}</h3> : null}
      {table ? <SizeTable chart={table} selectedSize={selectedSize} /> : null}
    </Sheet>
  );
}
