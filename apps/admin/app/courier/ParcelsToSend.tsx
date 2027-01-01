"use client";

import { say } from "@shoppilot/shared";
import { FileDown, Printer } from "lucide-react";
import Link from "next/link";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { ChosenBar, listFrame, ListState, Tick, TickAll } from "../components/listParts";
import { Input } from "../components/simpleForm";
import { downloadCsv } from "../lib/csv";
import { refreshData, useData } from "../lib/useData";
import { useLeaveWarning } from "../lib/useLeaveWarning";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import { moneyDue } from "../orders/print/moneyDue";
import { saveStep } from "../orders/saveStep";
import { orderNumber, when } from "../orders/steps";
import { keepCourier, readCourier } from "../orders/TrackingForm";
import type { Order, OrderListResponse } from "../orders/types";
import { cityOf, courierFile, piecesOf, readNumbers } from "./courierFile";
import { PasteList } from "./PasteList";
import { problemText, saveAll } from "./saveAll";
import type { CouriersResponse } from "./types";

const most = 100;
const other = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-zinc-700 px-3 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 disabled:opacity-50";

/** Everything that is packed or waits to be packed, with a place for each tracking number, and one button for all of it. */
export function ParcelsToSend({ may }: { may: boolean }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  const packed = useData<OrderListResponse>(`/api/orders?page=1&limit=${most}&status=processing`, 60);
  const unpacked = useData<OrderListResponse>(`/api/orders?page=1&limit=${most}&status=confirmed`, 60);
  const known = useData<CouriersResponse>("/api/orders/couriers");
  const [courier, setCourier] = useState(readCourier);
  const [link, setLink] = useState("");
  const [numbers, setNumbers] = useState<Record<string, string>>({});
  // What somebody ticked or took out. Without that everything goes, except a parcel that nobody has paid for yet.
  const [ticks, setTicks] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<number | null>(null);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const list = useRef<HTMLUListElement>(null);
  const isLoading = !packed.data || !unpacked.data;

  // The oldest order has waited longest.
  const orders = useMemo(() => [...(packed.data?.orders ?? []), ...(unpacked.data?.orders ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [packed.data, unpacked.data]);
  const more = (packed.data?.pagination.total ?? 0) + (unpacked.data?.pagination.total ?? 0) - orders.length;
  const isGoing = (order: Order) => ticks[order._id] ?? !moneyDue(order).warning;
  const tickAll = (all: boolean) => setTicks(Object.fromEntries(orders.map(({ _id }) => [_id, all])));
  const going = orders.filter(isGoing);
  const numberOf = (order: Order) => (numbers[order._id] ?? order.tracking?.number ?? "").trim();
  const withNumber = going.filter(numberOf);
  const cash = going.reduce((sum, order) => sum + (moneyDue(order).collect ?? 0), 0);
  const name = courier.trim();
  const knownLink = known.data?.couriers.find((each) => each.name.toLowerCase() === name.toLowerCase())?.link ?? "";
  const teacher = link.trim() ? withNumber.find((order) => link.toLowerCase().includes(encodeURIComponent(numberOf(order)).toLowerCase())) : undefined;
  const linkProblem = link.trim() && !/^https?:\/\/\S+\.\S+/i.test(link.trim()) ? "The link has to start with https://" : link.trim() && !teacher ? say("None of the numbers below is in this link. Open one of these parcels on the courier's website, and copy the address of that page.") : "";
  useLeaveWarning(saved === null && Object.values(numbers).some((number) => number.trim()));

  /** A barcode scanner types the number and presses Enter. */
  const goToNext = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const fields = [...(list.current?.querySelectorAll<HTMLInputElement>("input[data-number]") ?? [])];
    fields[fields.indexOf(event.currentTarget) + 1]?.focus();
  };

  const send = async () => {
    if (linkProblem) return toast.error(linkProblem);
    const missing = going.length - withNumber.length;
    if (withNumber.length && missing && !(await ask({ title: `${missing} ${missing === 1 ? say("parcel has") : say("parcels have")} no number yet`, text: "You can send them anyway, and write the number on the page of the order later.", yes: "Send all", no: "Go back" }))) return;
    keepCourier(name);
    setProblems({});
    setSaved(0);
    const save = (order: Order, url = "") => saveStep(order, "shipped", { courier: name, number: numberOf(order), url });
    // The parcel with the link goes first: from it the store learns the links of all the others.
    const rest = going.filter((order) => order !== teacher);
    const first = teacher ? await saveAll([teacher], (order) => save(order, link.trim()), setSaved) : { count: 0, problems: [] };
    const others = await saveAll(rest, (order) => save(order), (count) => setSaved(first.count + count));
    const count = first.count + others.count;
    const wrong = [...first.problems, ...others.problems];
    setProblems(Object.fromEntries(wrong.map(({ id, text }) => [id, text])));
    if (count) toast.success(`${count} ${count === 1 ? say("parcel is") : say("parcels are")} on the way.`);
    if (wrong.length) toast.error(problemText(wrong));
    setNumbers((now) => Object.fromEntries(Object.entries(now).filter(([id]) => wrong.some((each) => each.id === id))));
    if (first.count) setLink("");
    await refreshData("/api/orders");
    setSaved(null);
  };

  const read = (text: string) => {
    const { found, unknown } = readNumbers(text, orders);
    setNumbers((now) => ({ ...now, ...Object.fromEntries(found) }));
    return `${found.size} ${found.size === 1 ? "number" : "numbers"} filled in.${unknown ? ` ${unknown} ${unknown === 1 ? "line belongs" : "lines belong"} to no order here.` : ""}`;
  };

  return (
    <ListState error={packed.error ?? unpacked.error} problem={say("Your parcels could not load. Please try again.")} onRetry={() => { void packed.mutate(); void unpacked.mutate(); }} isLoading={isLoading} isEmpty={!orders.length} empty={say("Nothing waits for the courier. Orders come here once you press Confirm.")}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button type="button" disabled={!going.length || !store} onClick={() => downloadCsv(`courier-${new Date().toLocaleDateString("en-CA")}.csv`, courierFile(going, store ?? {}))} className={other}><FileDown aria-hidden="true" className="h-4 w-4" /> {say("File for the courier")}</button>
          {going.length ? <a href={`/orders/print?ids=${going.map(({ _id }) => _id).join(",")}`} target="_blank" rel="noreferrer" className={other}><Printer aria-hidden="true" className="h-4 w-4" /> Packing slips</a> : null}
        </div>
        {may ? (
          <>
            <div className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-2">
              <Input label="Who brings them?" placeholder={say("Name of the courier")} value={courier} onChange={setCourier} list={known.data?.couriers.map((each) => each.name)} hint={knownLink ? say("Customers get a link to follow their parcel.") : undefined} />
              {name && known.data && !knownLink ? <Input label="A link to follow one of them" placeholder="https://" value={link} onChange={setLink} problem={linkProblem} hint={say("Only this one time. Your shop then makes the link for every parcel.")} /> : null}
            </div>
            <PasteList title="Fill in many numbers at once" label={say("The list from the courier")} hint={say("Lines with an order number or a phone, and the tracking number. A file from the courier works too.")} button="Fill them in" onRead={read} />
          </>
        ) : null}
        {cash ? <p className="text-base leading-7 text-zinc-300">{say("The courier collects")} <strong className="font-semibold text-strong">{formatMoney(cash)}</strong> for you.</p> : null}
        {more > 0 ? <p className="text-sm leading-6 text-amber-300">These are the first {orders.length}. {more} more come when these are sent.</p> : null}
        <div className={listFrame}>
          {may ? <div className="px-4 text-sm text-zinc-400 sm:px-5"><TickAll count={orders.length} chosen={going.length} onChange={tickAll} /></div> : null}
          <ul ref={list} className="divide-y divide-zinc-800">
            {orders.map((order) => {
              const due = moneyDue(order);
              const number = orderNumber(order);
              return (
                <li key={order._id} className={`grid items-center gap-x-6 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_18rem] sm:px-5 ${isGoing(order) ? "" : "bg-zinc-900/50"}`}>
                  <div className="flex min-w-0 items-start gap-3">
                    {may ? <Tick label={`Send ${number}`} checked={isGoing(order)} onChange={(isTicked) => setTicks((now) => ({ ...now, [order._id]: isTicked }))} className="pt-3.5" /> : null}
                    <div className="min-w-0">
                      <p className="break-words font-semibold leading-6 text-strong">{order.customerName}{cityOf(order) ? <span className="font-normal text-zinc-300">, {cityOf(order)}</span> : null}</p>
                      <p className="text-sm leading-6 text-zinc-400"><Link href={`/orders/${order._id}`} className="underline-offset-4 hover:underline">{number}</Link> · {when(order.createdAt)} · {piecesOf(order)} {piecesOf(order) === 1 ? "piece" : "pieces"}{order.status === "confirmed" ? " · not packed yet" : ""}</p>
                      <p className={`text-sm font-semibold leading-6 ${due.warning ? "text-amber-300" : "text-zinc-200"}`}>{due.collect === null ? due.text : `${formatMoney(due.collect)} to collect`}</p>
                    </div>
                  </div>
                  {may ? (
                    <div>
                      <input data-number aria-label={`Tracking number of ${number}, ${order.customerName}`} placeholder="Tracking number" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={numbers[order._id] ?? order.tracking?.number ?? ""} onKeyDown={goToNext} onChange={(event) => setNumbers((now) => ({ ...now, [order._id]: event.target.value.slice(0, 80) }))} className="h-12 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-strong outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" />
                      {problems[order._id] ? <p role="alert" className="mt-1 text-sm leading-6 text-red-300">{problems[order._id]}</p> : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
        {may && going.length ? (
          <ChosenBar text={`${going.length} ${going.length === 1 ? say("parcel") : say("parcels")}`} onClear={() => tickAll(false)}>
            <button type="button" disabled={saved !== null} onClick={() => void send()} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60">{saved === null ? "They are sent" : `${saved} of ${going.length}…`}</button>
          </ChosenBar>
        ) : null}
      </div>
    </ListState>
  );
}
