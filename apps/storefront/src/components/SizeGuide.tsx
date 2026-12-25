import { convertMeasurement, isMeasurement, visibleSizeChart, type SizeChart } from "@shoppilot/shared";
import { useRef, useState } from "react";
import type { Product } from "../lib/storefront";
import { useDialogFocus } from "../lib/useDialogFocus";

export const productSizeChart = (product: Product) => (typeof product.category === "object" ? visibleSizeChart(product.category?.sizeChart) : null);

const unitNames = { in: "Inches", cm: "Centimetres" } as const;

export function SizeTable({ chart, selectedSize = "" }: { chart: SizeChart; selectedSize?: string }) {
  const [unit, setUnit] = useState(chart.unit);
  const canConvert = Boolean(chart.unit) && chart.rows.every((row) => row.values.every((value) => !value || isMeasurement(value)));

  return (
    <div>
      {canConvert ? (
        <div role="group" aria-label="Show measurements in" className="mb-4 inline-flex rounded-full border border-slate-300 p-1">
          {(["in", "cm"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={unit === option} onClick={() => setUnit(option)} className={`min-h-11 rounded-full px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 ${unit === option ? "bg-brand text-on-brand" : "text-slate-700"}`}>
              {unitNames[option]}
            </button>
          ))}
        </div>
      ) : null}
      <div tabIndex={0} role="region" aria-label="Size chart" className="overflow-x-auto border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">
        <table className="w-full border-collapse text-left text-sm text-slate-700">
          <thead>
            <tr className="bg-slate-100 text-slate-950">
              <th scope="col" className="sticky left-0 bg-slate-100 px-3 py-3 sm:px-4 font-semibold">Size</th>
              {chart.columns.map((column, index) => <th key={index} scope="col" className="whitespace-nowrap px-3 py-3 sm:px-4 font-semibold">{column}</th>)}
            </tr>
          </thead>
          <tbody>
            {chart.rows.map((row) => {
              const isSelected = Boolean(selectedSize) && row.size.trim().toLowerCase() === selectedSize.trim().toLowerCase();
              return (
                <tr key={row.size} aria-current={isSelected ? "true" : undefined} className={`border-t border-slate-200 ${isSelected ? "bg-amber-50 font-semibold text-slate-950" : ""}`}>
                  <th scope="row" className={`sticky left-0 whitespace-nowrap px-3 py-3 sm:px-4 font-semibold text-slate-950 ${isSelected ? "bg-amber-50" : "bg-white"}`}>
                    {row.size}
                    {isSelected ? <span className="block text-xs font-medium text-slate-600">Your choice</span> : null}
                  </th>
                  {row.values.map((value, index) => <td key={index} className="whitespace-nowrap px-3 py-3 sm:px-4 tabular-nums">{value ? convertMeasurement(value, chart.unit, unit) : "–"}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {chart.note ? <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600">{chart.note}</p> : null}
    </div>
  );
}

/** A bottom sheet on phones, a dialog on larger screens. */
export function SizeGuideDialog({ chart, title, selectedSize, onClose }: { chart: SizeChart; title: string; selectedSize: string; onClose: () => void }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(true, panelRef, closeRef, onClose);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="size-guide-title" className="quick-add-panel relative flex max-h-[88dvh] w-full flex-col bg-white text-slate-950 sm:max-w-[720px]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 py-2 pl-4 pr-2 sm:pl-7">
          <h2 id="size-guide-title" className="text-lg font-semibold">{title}</h2>
          <button ref={closeRef} type="button" aria-label="Close" onClick={onClose} className="grid h-11 w-11 place-items-center rounded-full text-2xl leading-none hover:bg-slate-100">×</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
          <SizeTable chart={chart} selectedSize={selectedSize} />
        </div>
      </div>
    </div>
  );
}
