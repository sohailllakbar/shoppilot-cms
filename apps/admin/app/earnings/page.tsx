"use client";

import { say } from "@shoppilot/shared";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { ListPage, ListState, PageHead } from "../components/listParts";
import { getStoredUser } from "../lib/auth";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { signedMoney } from "./costText";
import { monthFrom, nameOf } from "./months";
import { OtherCosts } from "./OtherCosts";
import { ParcelForm } from "./ParcelForm";
import { ProductList } from "./ProductList";
import type { MonthEarnings } from "./types";

export default function EarningsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Earnings />
      </AdminLayout>
    </AuthGuard>
  );
}

const askedMonth = () => {
  const asked = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("month") ?? "";
  return /^\d{4}-\d{2}$/.test(asked) ? asked : "";
};
const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
const stepClass = "grid h-11 w-11 place-items-center rounded-xl border border-zinc-700 text-zinc-300 transition hover:border-zinc-500 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-30";

/** What is left of the sales of a month, and what has taken the rest. */
function Earnings() {
  const may = getStoredUser()?.staffTier !== "viewer";
  /** Empty is this month. */
  const [month, setMonth] = useState(askedMonth);
  const { data, error, isLoading, mutate } = useData<MonthEarnings>(`/api/earnings${month ? `?month=${month}` : ""}`);
  const shown = month || data?.month || "";

  const go = (step: number) => {
    const next = monthFrom(shown, step);
    setMonth(next);
    window.history.replaceState(null, "", `/earnings?month=${next}`);
  };

  return (
    <ListPage>
      <PageHead title="What you earn" action={<Link href="/earnings/costs" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">What your products cost</Link>}>
        {say("What is left of your sales, after goods, parcels and everything else. Only your team sees this.")}
      </PageHead>

      {shown ? (
        <div className="flex items-center gap-3">
          <button type="button" aria-label="The month before" disabled={!data || shown <= data.firstMonth} onClick={() => go(-1)} className={stepClass}><ChevronLeft aria-hidden="true" className="h-5 w-5" /></button>
          <p aria-live="polite" className="min-w-40 text-center text-lg font-semibold text-strong">{nameOf(shown)}</p>
          <button type="button" aria-label="The month after" disabled={!data || (data.isRunning && data.month === shown)} onClick={() => go(1)} className={stepClass}><ChevronRight aria-hidden="true" className="h-5 w-5" /></button>
        </div>
      ) : null}

      <ListState error={error} problem="Your earnings could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isLoading} isEmpty={false} empty={null}>
        {data ? (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="min-w-0 space-y-6">
              <Result data={data} may={may} />
              <ProductList key={data.month} products={data.products} />
            </div>
            <div className="min-w-0 space-y-6">
              <OtherCosts key={data.month} month={data.month} expenses={data.expenses} may={may} />
              <ParcelForm costs={data.parcelCosts} may={may} />
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}

/** The one number, and how it comes about. */
function Result({ data, may }: { data: MonthEarnings; may: boolean }) {
  const { formatMoney } = useMoney();
  const round = (amount: number) => signedMoney(amount, formatMoney);
  const hasNumbers = data.count.arrived > 0 || data.cameBack > 0 || data.other > 0;
  const missing = data.products.filter(({ isCostMissing }) => isCostMissing).length;
  const ofHundred = data.sales > 0 ? Math.round((data.profit / data.sales) * 100) : 0;
  const share = (amount: number) => `${data.sales > 0 ? Math.min((amount / data.sales) * 100, 100) : 0}%`;

  const rows: Array<[name: string, hint: string, amount: number]> = [
    ["What the goods cost you", missing ? `${plural(missing, "product has", "products have")} no cost yet` : "", data.goods],
    [say("Parcels"), data.count.withoutParcelCost && !data.parcels ? say("Nobody has written down what a parcel costs") : `${data.count.parcels} sent`, data.parcels],
    ...(data.count.cameBack ? [[say("Parcels that came back"), `${data.count.cameBack}, both ways, and what cannot be sold again`, data.cameBack] as [string, string, number]] : []),
    ...(data.taxes ? [["Tax", "It belongs to the state", data.taxes] as [string, string, number]] : []),
    ...(data.presents ? [["Gift cards you gave away", "Customers paid with them, so no money came in", data.presents] as [string, string, number]] : []),
    ["Other costs", data.expenses.map(({ label }) => label).join(", "), data.other]
  ];

  return (
    <section aria-label={`Your earnings in ${nameOf(data.month)}`} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
      <div className="p-5 sm:p-7">
        <p className="text-sm font-semibold text-zinc-400">{data.profit < 0 ? "You lost" : "You earned"}{data.isRunning ? " so far" : ""}</p>
        <p className={`mt-1 break-words text-4xl font-semibold tracking-tight sm:text-5xl ${data.profit < 0 ? "text-red-300" : "text-strong"}`}>{round(Math.abs(data.profit))}</p>
        <p className="mt-3 text-base leading-7 text-zinc-300">
          {data.sales > 0 ? (data.profit > 0 ? `You keep ${formatMoney(ofHundred)} of every ${formatMoney(100)} that you sell. ` : "Your costs are higher than your sales. ") : data.isRunning ? "No order of this month was delivered yet. " : "No order of this month was delivered. "}
          {data.before.sales > 0 ? <span className="text-zinc-400">{nameOf(data.before.month, true)}: {round(data.before.profit)}.</span> : null}
        </p>
        {data.onTheWay.count ? <p className="mt-2 text-sm leading-6 text-zinc-400">{plural(data.onTheWay.count, "order", "orders")} for {round(data.onTheWay.worth)} {data.onTheWay.count === 1 ? "is" : "are"} not delivered yet. {data.onTheWay.count === 1 ? "It counts" : "They count"} when {data.onTheWay.count === 1 ? "it arrives" : "they arrive"}.</p> : null}
        {hasNumbers || !may || !data.isRunning ? null : <p className="mt-2 text-sm leading-6 text-zinc-400">You can already write down what your <Link href="/earnings/costs" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">products</Link> and your <a href="#parcel-costs" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">{say("parcels")}</a> cost you. Then this number is right from the first order on.</p>}
        {data.isComplete ? null : (
          <div className="mt-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
            <p className="font-semibold">This number is too high, because some costs are missing.</p>
            {may ? (
              <div className="mt-1 flex flex-wrap gap-x-5">
                {missing ? <Link href="/earnings/costs?show=missing" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Write down what products cost</Link> : null}
                {data.count.withoutParcelCost ? <a href="#parcel-costs" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{say("Write down what a parcel costs")}</a> : null}
              </div>
            ) : null}
          </div>
        )}
      </div>
      {hasNumbers ? <dl className="divide-y divide-zinc-800 border-t border-zinc-800">
        <Row name="Sales" hint={[plural(data.count.arrived, "delivered order", "delivered orders"), data.refunded ? `${round(data.refunded)} given back is already off` : ""].filter(Boolean).join(", ")} amount={round(data.sales)} width={share(data.sales)} isGood />
        {rows.map(([name, hint, amount]) => <Row key={name} name={name} hint={hint} amount={amount ? `− ${round(amount)}` : round(0)} width={share(amount)} />)}
        <Row name={data.profit < 0 ? "What is missing" : "Left for you"} hint="" amount={round(Math.abs(data.profit))} width={share(Math.max(data.profit, 0))} isGood isLast />
      </dl> : null}
    </section>
  );
}

/** A name, an amount, and a bar that shows how much of the sales it is. */
function Row({ name, hint, amount, width, isGood = false, isLast = false }: { name: string; hint: string; amount: string; width: string; isGood?: boolean; isLast?: boolean }) {
  return (
    <div className={`px-5 py-4 sm:px-7 ${isLast ? "bg-zinc-900/60" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <dt className="min-w-0">
          <span className="block font-semibold leading-6 text-strong">{name}</span>
          {hint ? <span className="block break-words text-sm leading-6 text-zinc-400">{hint}</span> : null}
        </dt>
        <dd className="shrink-0 font-semibold leading-6 text-strong">{amount}</dd>
      </div>
      <span aria-hidden="true" className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-zinc-800"><span className={`block h-full rounded-full ${isGood ? "bg-emerald-400" : "bg-zinc-500"}`} style={{ width }} /></span>
    </div>
  );
}
