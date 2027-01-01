"use client";

import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ChosenBar, listFrame, ListState, Tick, TickAll } from "../components/listParts";
import { Input } from "../components/simpleForm";
import { refreshData, useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { askForMoney, saveStep } from "../orders/saveStep";
import { CameBackForm, saveCameBack, type CameBack } from "../orders/CameBackForm";
import { orderNumber, toCollect } from "../orders/steps";
import type { Order, OrderListResponse } from "../orders/types";
import { cityOf, daysSince, readPaid } from "./courierFile";
import { PasteList } from "./PasteList";
import { problemText, saveAll } from "./saveAll";

const most = 100;
/** Couriers pay once or twice a week. After this time it is worth a call. */
const longDays = 14;
const sentAt = (order: Order) => order.statusHistory?.filter(({ status }) => status === "shipped").at(-1)?.at;

/** The cash that couriers have taken for the shop and not given back yet. */
export function CourierMoney({ may }: { may: boolean }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const arrived = useData<OrderListResponse>(`/api/orders?page=1&limit=${most}&status=delivered&payment=outstanding`, 60);
  const onTheWay = useData<OrderListResponse>(`/api/orders?page=1&limit=${most}&status=shipped&payment=outstanding`, 60);
  const [courier, setCourier] = useState("");
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [different, setDifferent] = useState<ReadonlySet<string>>(new Set());
  const [reference, setReference] = useState("");
  const [saved, setSaved] = useState<number | null>(null);
  const [isBack, setIsBack] = useState(false);

  const all = useMemo(() => [...(arrived.data?.orders ?? []), ...(onTheWay.data?.orders ?? [])].filter(({ paymentMethod }) => paymentMethod === "cash_on_delivery").sort((a, b) => (sentAt(a) ?? a.createdAt).localeCompare(sentAt(b) ?? b.createdAt)), [arrived.data, onTheWay.data]);
  const couriers = [...new Set(all.map(({ tracking }) => tracking?.courier ?? "").filter(Boolean))];
  const orders = courier && couriers.includes(courier) ? all.filter(({ tracking }) => tracking?.courier === courier) : all;
  const picked = orders.filter(({ _id }) => chosen.has(_id));
  const totalOf = (some: Order[]) => formatMoney(some.reduce((sum, order) => sum + toCollect(order), 0));

  const read = (text: string) => {
    const list = readPaid(text, all);
    setChosen(list.paid);
    setDifferent(list.different);
    setCourier("");
    return [`${list.paid.size} ${list.paid.size === 1 ? say("parcel is") : say("parcels are")} ticked: ${totalOf(all.filter(({ _id }) => list.paid.has(_id)))}.`, list.different.size ? `${list.different.size} with another amount: please look at them.` : "", list.unknown ? say`${list.unknown} ${list.unknown === 1 ? "line belongs" : "lines belong"} to no parcel here.` : ""].filter(Boolean).join(" ");
  };

  const receive = async () => {
    if (!(await askForMoney(picked, formatMoney))) return;
    setSaved(0);
    const { count, problems } = await saveAll(picked, async (order) => {
      // Whoever has the cash has given the parcel to the customer.
      if (order.status === "shipped") await saveStep(order, "delivered");
      await saveStep(order, "paid", undefined, reference.trim());
    }, setSaved);
    if (count) toast.success(`The money of ${count} ${count === 1 ? say("parcel") : say("parcels")} is written down.`);
    if (problems.length) toast.error(problemText(problems));
    else setReference("");
    setChosen(new Set(problems.map(({ id }) => id)));
    await refreshData("/api/orders");
    setSaved(null);
  };

  const bringBack = async (back: CameBack) => {
    setSaved(0);
    const { count, problems } = await saveAll(picked, (order) => saveCameBack(order, back), setSaved);
    if (count) toast.success(`${count} ${count === 1 ? say("parcel") : say("parcels")} came back.${back.isSellable ? " The pieces are back in stock." : ""}`);
    if (problems.length) toast.error(problemText(problems));
    else setIsBack(false);
    setChosen(new Set(problems.map(({ id }) => id)));
    for (const path of ["/api/orders", "/api/products"]) await refreshData(path);
    setSaved(null);
  };

  return (
    <ListState error={arrived.error ?? onTheWay.error} problem="This could not load. Please try again." onRetry={() => { void arrived.mutate(); void onTheWay.mutate(); }} isLoading={!arrived.data || !onTheWay.data} isEmpty={!all.length} empty={say("No courier has money of yours. Well done!")}>
      <div className="space-y-4">
        <p className="text-base leading-7 text-zinc-300">{say("Couriers still have")} <strong className="font-semibold text-strong">{totalOf(orders)}</strong> of yours, from {orders.length} {orders.length === 1 ? say("parcel") : say("parcels")}.</p>
        {couriers.length > 1 ? (
          <select aria-label={say("Which courier")} value={courier} onChange={(event) => { setCourier(event.target.value); setChosen(new Set()); }} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 sm:w-64">
            <option value="">{say("All couriers")}</option>
            {couriers.map((name) => <option key={name}>{name}</option>)}
          </select>
        ) : null}
        {may ? (
          <>
            <PasteList title={say("Tick off the courier's list")} label={say("What the courier has paid")} hint={say("Lines with a tracking number or an order number, and the amount if it is there. A file from the courier works too.")} button={say("Tick them")} onRead={read} />
            {picked.length ? <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-4"><Input label="Number of their payment, if you have one" value={reference} onChange={(next) => setReference(next.slice(0, 120))} hint="It is kept with every one of these orders, so you find it again." /></div> : null}
          </>
        ) : null}
        <div className={listFrame}>
          {may ? <div className="px-4 text-sm text-zinc-400 sm:px-5"><TickAll count={orders.length} chosen={picked.length} onChange={(isAll) => setChosen(new Set(isAll ? orders.map(({ _id }) => _id) : []))} /></div> : null}
          <ul className="divide-y divide-zinc-800">
            {orders.map((order) => {
              const number = orderNumber(order);
              const days = daysSince(sentAt(order));
              return (
                <li key={order._id} className={`flex items-start gap-3 p-4 sm:px-5 ${chosen.has(order._id) ? "bg-emerald-500/10" : ""}`}>
                  {may ? <Tick label={`The money of ${number} is here`} checked={chosen.has(order._id)} onChange={(isChosen) => setChosen((now) => new Set(isChosen ? [...now, order._id] : [...now].filter((id) => id !== order._id)))} className="pt-3.5" /> : null}
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold leading-6 text-strong">{order.customerName}{cityOf(order) ? <span className="font-normal text-zinc-300">, {cityOf(order)}</span> : null}</p>
                    <p className="break-words text-sm leading-6 text-zinc-400"><Link href={`/orders/${order._id}`} className="underline-offset-4 hover:underline">{number}</Link>{[order.tracking?.courier, order.tracking?.number].filter(Boolean).map((text) => ` · ${text}`).join("")}</p>
                    <p className={`text-sm leading-6 ${days >= longDays ? "text-amber-300" : "text-zinc-400"}`}>{order.status === "delivered" ? "Delivered" : "On its way"}{sentAt(order) ? `, sent ${days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`}` : ""}</p>
                    {different.has(order._id) ? <p className="text-sm font-semibold leading-6 text-amber-300">{say("The courier's list has another amount.")}</p> : null}
                  </div>
                  <p className="shrink-0 font-semibold leading-6 text-strong">{formatMoney(toCollect(order))}</p>
                </li>
              );
            })}
          </ul>
        </div>
        {may && picked.length ? (
          <ChosenBar text={totalOf(picked)} onClear={() => setChosen(new Set())} panel={isBack ? <CameBackForm count={picked.length} isBusy={saved !== null} onSave={(back) => void bringBack(back)} onCancel={() => setIsBack(false)} /> : undefined}>
            {isBack ? null : <button type="button" disabled={saved !== null} onClick={() => void receive()} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60">{saved === null ? `Money received (${picked.length})` : `${saved} of ${picked.length}…`}</button>}
            {isBack ? null : <button type="button" disabled={saved !== null} onClick={() => setIsBack(true)} className="min-h-11 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:opacity-60">Came back</button>}
          </ChosenBar>
        ) : null}
      </div>
    </ListState>
  );
}
