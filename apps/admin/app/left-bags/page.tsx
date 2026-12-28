"use client";

import { whatsappLink } from "@shoppilot/shared";
import { useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, primaryButton, Tabs } from "../components/listParts";
import { SmallPhoto } from "../components/SmallPhoto";
import { RowButton, Select } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { storefrontUrl } from "../lib/storefront";
import { refreshData, useData } from "../lib/useData";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import { when } from "../orders/steps";
import { leftBagMessage } from "./message";

type Folder = "open" | "written";
type LeftBag = {
  _id: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  code: string;
  items: Array<{ product: string; name: string; image: string; quantity: number; selectedOptions?: Array<{ valueLabel: string }> }>;
  total: number;
  leftAt: string;
  remindedAt: string | null;
};
type LeftBags = { isEnabled: boolean; folders: Record<Folder, number>; broughtBack: { orders: number; total: number }; bags: LeftBag[] };
type Coupon = { _id: string; code: string; discountType: "percentage" | "fixed"; discountValue: number; endDate: string | null; usageLimit: number | null; usedCount: number };

export default function LeftBagsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <LeftBags />
      </AdminLayout>
    </AuthGuard>
  );
}

function LeftBags() {
  const toast = useAdminToast();
  const store = useStoreSettings();
  const { formatMoney } = useMoney();
  const mayWrite = getStoredUser()?.staffTier !== "viewer";
  const [folder, setFolder] = useState<Folder>("open");
  const [busyId, setBusyId] = useState("");
  const [chosenCode, setChosenCode] = useState("");
  const { data, error, mutate, isValidating } = useData<LeftBags>(`/api/left-bags?folder=${folder}`, 60);
  const now = new Date();
  const coupons = (useData<{ coupons: Coupon[] }>(data?.isEnabled ? "/api/coupons?page=1&limit=50&isActive=true" : null).data?.coupons ?? []).filter(({ endDate, usageLimit, usedCount }) => (!endDate || new Date(endDate) > now) && (usageLimit === null || usedCount < usageLimit));
  const coupon = coupons.find(({ code }) => code === chosenCode);
  const offOf = ({ discountType, discountValue }: Coupon) => (discountType === "percentage" ? `${discountValue}%` : formatMoney(discountValue));

  const act = async (id: string, work: () => Promise<unknown>, done: string) => {
    setBusyId(id);
    try {
      await work();
      toast.success(done);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      await mutate();
      setBusyId("");
    }
  };

  const setEnabled = (bagRemindersEnabled: boolean) =>
    act("switch", async () => {
      await apiFetch("/api/settings", { method: "PATCH", body: JSON.stringify({ bagRemindersEnabled }) });
      void refreshData("/api/settings");
    }, bagRemindersEnabled ? "It is on. The first bags show here about an hour after somebody leaves." : "It is off. New numbers are not kept any more.");

  const mark = (bag: LeftBag, written: boolean) => act(bag._id, () => apiFetch(`/api/left-bags/${bag._id}/written`, { method: "POST", body: JSON.stringify({ written }) }), written ? `Marked: you wrote to ${bag.customerName || bag.customerPhone}.` : "Back on the list.");

  const forget = async (bag: LeftBag) => {
    if (await ask({ title: `Do not write to ${bag.customerName || bag.customerPhone}?`, text: "Their number is forgotten and they leave this list. Their bag stays as it is.", yes: "Forget the number", danger: true })) void act(bag._id, () => apiFetch(`/api/left-bags/${bag._id}`, { method: "DELETE" }), "The number is forgotten.");
  };

  const linkFor = (bag: LeftBag) =>
    store
      ? whatsappLink(bag.customerPhone, {
          currency: store.currency,
          text: leftBagMessage({ customerName: bag.customerName, storeName: store.storeName || "our store", items: bag.items, link: storefrontUrl(bag.code ? `/cart?bag=${bag.code}` : "/cart"), code: coupon ? { code: coupon.code, off: offOf(coupon) } : null })
        })
      : "";

  const isOff = data && !data.isEnabled && !data.folders.open && !data.folders.written;

  return (
    <ListPage isNarrow>
      <PageHead title="Bags left behind">People who were already at the checkout, but did not order. A kind message often helps: maybe they only had a question.</PageHead>

      {isOff ? (
        <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 text-base leading-7 text-zinc-300 sm:p-7">
          <h2 className="text-xl font-semibold text-strong">How it works</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>When somebody writes their phone number at the checkout, it stays with their bag.</li>
            <li>If they do not order within an hour, you see them here, with a message that is ready to send.</li>
            <li>You write once for each bag. After 30 days the number is forgotten.</li>
            <li>The checkout says so under the phone number: “If you do not finish, we may write to you once about your bag.”</li>
          </ul>
          <button type="button" disabled={!mayWrite || busyId === "switch"} onClick={() => void setEnabled(true)} className={`${primaryButton} mt-6 disabled:opacity-60`}>{busyId === "switch" ? "One moment..." : "Switch it on"}</button>
        </section>
      ) : (
        <>
          {data?.broughtBack.orders ? (
            <p className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-5 text-base leading-7 text-emerald-100">
              In the last 30 days, <strong className="font-semibold">{data.broughtBack.orders} {data.broughtBack.orders === 1 ? "order" : "orders"}</strong> came after your message: <strong className="font-semibold">{formatMoney(data.broughtBack.total)}</strong>.
            </p>
          ) : null}
          <Tabs label="Which bags" value={folder} onChange={setFolder} tabs={[["open", "To write", data?.folders.open], ["written", "You wrote", data?.folders.written]]} />
          {folder === "open" && data?.bags.length && coupons.length ? (
            <Select label="Give them a code?" hint="It stands in every message you open here. You can still change the words in WhatsApp." value={chosenCode} onChange={setChosenCode} options={[["", "No code"], ...coupons.map((each): [string, string] => [each.code, `${each.code}: ${offOf(each)} off`])]} />
          ) : null}

          <ListState error={error} problem="The bags could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isChanging={isValidating && Boolean(busyId)} isEmpty={!data?.bags.length} empty={folder === "open" ? "Nobody left a bag at the checkout. New ones show here after an hour." : "You have not written to anybody yet."}>
            <ul className={listFrame}>
              {data?.bags.map((bag) => {
                const href = folder === "open" && mayWrite ? linkFor(bag) : "";
                const isBusy = busyId === bag._id;
                return (
                  <li key={bag._id} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <h2 className="break-words text-lg font-semibold text-strong">{bag.customerName || "No name yet"}</h2>
                        <p className="text-sm leading-6 text-zinc-400"><a href={`tel:${bag.customerPhone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center text-zinc-200 underline underline-offset-4">{bag.customerPhone}</a> · {bag.remindedAt ? `Written: ${when(bag.remindedAt)}` : when(bag.leftAt)}</p>
                      </div>
                      <p className="shrink-0 text-lg font-semibold text-strong">{formatMoney(bag.total)}</p>
                    </div>
                    <ul className="mt-1 space-y-2">
                      {bag.items.map((item, index) => (
                        <li key={index} className="flex items-center gap-3 text-sm leading-6 text-zinc-300">
                          <SmallPhoto src={item.image} className="h-12 w-10 rounded-lg" />
                          <span className="min-w-0 break-words">{item.quantity} × {item.name}{item.selectedOptions?.length ? ` (${item.selectedOptions.map(({ valueLabel }) => valueLabel).join(", ")})` : ""}</span>
                        </li>
                      ))}
                    </ul>
                    {folder === "open" && store && mayWrite && !href ? <p className="mt-3 text-sm leading-6 text-amber-300">This number does not work with WhatsApp. Please call instead.</p> : null}
                    {mayWrite ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {href ? <a href={href} target="_blank" rel="noopener noreferrer" onClick={() => void mark(bag, true)} className="inline-flex min-h-11 items-center rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400">Write on WhatsApp</a> : null}
                        {folder === "open" && !href ? <RowButton disabled={isBusy} onClick={() => void mark(bag, true)}>I have called</RowButton> : null}
                        {folder === "written" ? <RowButton disabled={isBusy} onClick={() => void mark(bag, false)}>I did not send it</RowButton> : null}
                        <RowButton danger disabled={isBusy} onClick={() => void forget(bag)}>Do not write</RowButton>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </ListState>
          {data && mayWrite ? (
            <p className="text-sm leading-6 text-zinc-400">
              {data.isEnabled ? "The checkout tells shoppers that you may write once. " : "This is switched off: new numbers are not kept. "}
              <button type="button" disabled={busyId === "switch"} onClick={() => void setEnabled(!data.isEnabled)} className="min-h-11 font-semibold text-emerald-400 underline-offset-4 hover:underline">{data.isEnabled ? "Switch this off" : "Switch it on"}</button>
            </p>
          ) : null}
        </>
      )}
    </ListPage>
  );
}
