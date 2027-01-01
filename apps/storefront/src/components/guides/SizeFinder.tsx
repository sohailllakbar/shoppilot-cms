import { type FinderKind, findSize, isAmerican, shopCountry, type SizeChart, t } from "@shoppilot/shared";
import { useId, useState, type ReactNode } from "react";
import { Say } from "../Say";

type Way = { id: string; name: string; steps: string[]; label: string; unit: "mm" | "cm" | "inches"; example: string; drawing: ReactNode; read: (value: number) => number };

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ways: Record<FinderKind, Way[]> = {
  ring: [
    {
      id: "ring",
      name: "I have a ring that fits",
      steps: ["Put the ring on a ruler.", "Read how wide the hole is, from inside to inside."],
      label: "Inside, across",
      unit: "mm",
      example: "17.3",
      // Somebody who writes 1.7 means centimetres.
      read: (value) => (value < 4 ? value * 10 : value) * Math.PI,
      drawing: <><circle cx="80" cy="42" r="30" /><circle cx="80" cy="42" r="22" /><path d="M58 42h44m-40-4-4 4 4 4m36-8 4 4-4 4" /><path d="M36 86h88v14H36zM48 86v5m12-5v8m12-8v5m12-5v8m12-8v5m12-5v8" /></>
    },
    {
      id: "paper",
      name: "I measure my finger",
      steps: ["Cut a thin strip of paper and put it around your finger, where the ring sits.", "Mark where the ends meet, then measure the strip."],
      label: "Around the finger",
      unit: "mm",
      example: "54",
      read: (value) => (value < 9 ? value * 10 : value),
      drawing: <><path d="M62 104V34a18 18 0 0 1 36 0v70" /><path d="M71 28a11 11 0 0 1 18 0M62 60c12 6 24 6 36 0m-36 12c12 6 24 6 36 0M62 60v12m36-12v12l22 8V68l-22-8" /></>
    }
  ],
  foot: [
    {
      id: "foot",
      name: "",
      steps: ["Stand on a sheet of paper, with your heel against the wall.", "Mark the tip of your longest toe, and measure from the wall to the mark.", "Do it for both feet, and use the longer one."],
      label: "Length of your foot",
      unit: "cm",
      example: "24.5",
      read: (value) => (value > 100 ? value / 10 : value),
      drawing: <><path d="M58 92c-9 0-13-8-13-17 0-12 8-16 9-28 1-14 4-29 20-29 14 0 19 12 18 26-1 15-9 19-10 30-1 10-8 18-24 18Z" /><path d="M118 18v74m-5-69 5-5 5 5m-10 64 5 5 5-5M34 92h100M104 18h28" /></>
    }
  ]
};

/** A ruler in America has inches. Somebody who writes 24 has found the other side of it. */
const waysHere = (kind: FinderKind): Way[] => (kind === "foot" && isAmerican(shopCountry()) ? ways.foot.map((way) => ({ ...way, unit: "inches", example: "9.5", read: (value) => (value > 16 ? value : value * 2.54) })) : ways[kind]);

/** Turns something a shopper can measure at home into a size of this product. */
export function SizeFinder({ kind, sizes, chart, onChoose }: { kind: FinderKind; sizes: string[]; chart: SizeChart | null; onChoose: (size: string) => void }) {
  const inputId = useId();
  const choices = waysHere(kind);
  const [wayId, setWayId] = useState(choices[0]!.id);
  const [text, setText] = useState("");
  const way = choices.find(({ id }) => id === wayId) ?? choices[0]!;
  const value = Number(text.trim().replace(",", "."));
  const found = text.trim() ? findSize(kind, way.read(value), sizes, chart) : null;

  return (
    <div>
      {choices.length > 1 ? (
        <div role="group" aria-label={t("How would you like to measure?")} className="mb-5 grid gap-2 sm:grid-cols-2">
          {choices.map(({ id, name }) => (
            <button key={id} type="button" aria-pressed={id === way.id} onClick={() => { setWayId(id); setText(""); }} className={`min-h-12 rounded-control border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 ${id === way.id ? "border-slate-950 font-medium ring-1 ring-inset ring-slate-950" : "border-slate-300 text-slate-700 hover:border-slate-950"}`}>{t(name)}</button>
          ))}
        </div>
      ) : null}
      <div className="grid items-center gap-5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-8">
        <div className="grid place-items-center rounded-box bg-soft py-4 text-slate-700"><svg aria-hidden="true" viewBox="0 0 160 112" className="h-32 w-44 sm:h-40 sm:w-full" {...line}>{way.drawing}</svg></div>
        <div>
          <ol className="list-decimal space-y-1.5 ps-5 text-[15px] leading-6 text-slate-700 marker:text-slate-500">{way.steps.map((step) => <li key={step}>{t(step)}</li>)}</ol>
          <label htmlFor={inputId} className="mt-5 block text-sm font-medium">{t("{label}, in {unit}", { label: t(way.label), unit: t(way.unit) })}</label>
          <input id={inputId} inputMode="decimal" autoComplete="off" value={text} placeholder={t("For example {example}", { example: way.example })} onChange={(event) => setText(event.target.value.replace(/[^\d.,]/g, "").slice(0, 6))} className="mt-2 h-12 w-full max-w-[14rem] rounded-control border border-slate-300 bg-white px-3.5 text-base tabular-nums outline-none focus:border-slate-950 focus:ring-1 focus:ring-slate-950" />
        </div>
      </div>
      <div role="status" className="mt-5 empty:hidden">
        {found?.size ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-box bg-soft p-4">
            <p className="text-[15px]"><Say text="Your size is {size}" parts={{ size: <strong className="font-semibold">{found.size}</strong> }} /></p>
            <button type="button" onClick={() => onChoose(found.size)} className="btn btn-primary">{t("Choose size {size}", { size: found.size })}</button>
          </div>
        ) : found ? (
          <p className="rounded-box bg-soft p-4 text-[15px] leading-6">{t("Your size is about {size}. This product does not come in it.", { size: found.reads })}</p>
        ) : text.trim().replace(/\D/g, "").length > 1 ? (
          <p className="rounded-box bg-soft p-4 text-[15px] leading-6">{t("This does not look right. Please measure once more, in {unit}.", { unit: t(way.unit) })}</p>
        ) : null}
      </div>
    </div>
  );
}
