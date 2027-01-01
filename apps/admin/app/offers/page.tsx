"use client";

import { useRef, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { listFrame, ListPage, ListState, PageHead, primaryButton } from "../components/listParts";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { writeDate } from "../lib/local";
import { toStoreDay } from "../lib/storeDay";
import { storefrontUrl } from "../lib/storefront";
import { useData } from "../lib/useData";
import { useMoney, useStoreSettings } from "../lib/useMoney";
import { OfferForm } from "./OfferForm";
import { OfferRow } from "./OfferRow";
import type { Offer, OfferPayload } from "./types";

export default function OffersPage() {
  const { formatMoney } = useMoney();
  const timeZone = useStoreSettings()?.timezone;
  const toast = useAdminToast();
  const { data, error, mutate } = useData<{ offers: Offer[] }>("/api/offers");
  const [editing, setEditing] = useState<Offer | null>(null);
  // A new number gives a fresh, empty form.
  const [formNumber, setFormNumber] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [busyId, setBusyId] = useState("");
  const formRef = useRef<HTMLElement>(null);

  const day = (value: string) => writeDate(new Date(`${toStoreDay(value, timeZone)}T12:00:00`), { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  const openForm = (offer: Offer | null) => {
    setEditing(offer);
    setFormNumber((number) => number + 1);
    setFormError("");
  };
  const showForm = (offer: Offer | null) => {
    openForm(offer);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const save = async (payload: OfferPayload) => {
    setIsSaving(true);
    setFormError("");
    try {
      // An old offer that runs again is switched on, whatever it was before.
      const body = JSON.stringify(editing && editing.status !== "ended" ? payload : { ...payload, isActive: true });
      await apiFetch(editing ? `/api/offers/${editing._id}` : "/api/offers", { method: editing ? "PATCH" : "POST", body });
      toast.success(editing ? `"${payload.name}" is saved.` : `"${payload.name}" is in your store now.`);
      openForm(null);
      await mutate();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setFormError(getApiErrorMessage(cause, "This offer could not be saved. Please try again."));
    } finally {
      setIsSaving(false);
    }
  };

  const change = async (offer: Offer, request: () => Promise<unknown>, done: string) => {
    setBusyId(offer._id);
    try {
      await request();
      if (editing?._id === offer._id) openForm(null);
      toast.success(done);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This offer could not be changed. Please try again."));
    } finally {
      await mutate();
      setBusyId("");
    }
  };

  const remove = async (offer: Offer) => {
    if (!(await ask({ title: `Delete "${offer.name}"?`, text: "Your products stay in the store and cost their normal price again. Old orders keep the price that was paid.", yes: "Delete", danger: true }))) return;
    void change(offer, () => apiFetch(`/api/offers/${offer._id}`, { method: "DELETE" }), `"${offer.name}" was deleted.`);
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <ListPage>
          <PageHead title="Offers" store={["See your sets", storefrontUrl("/sets")]} action={<button type="button" onClick={() => showForm(null)} className={`${primaryButton} lg:hidden`}>New offer</button>}>
            Good reasons to buy a little more. Shoppers see them on the product page and in the bag. They can all run together: each piece counts for one offer only, and a coupon can be used on top.
          </PageHead>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_420px]">
            <section aria-label="Your offers">
              <ListState error={error} problem="Your offers could not load. Please try again." onRetry={() => void mutate()} isLoading={!data} isEmpty={!data?.offers.length} empty="No offers yet. A good first one: two products that people like to buy together, for 10% less.">
                <ul className={listFrame}>
                  {data?.offers.map((offer) => (
                    <OfferRow
                      key={offer._id}
                      offer={offer}
                      day={day}
                      formatMoney={formatMoney}
                      isBusy={busyId === offer._id}
                      onEdit={() => showForm(offer)}
                      onSwitch={() => void change(offer, () => apiFetch(`/api/offers/${offer._id}`, { method: "PATCH", body: JSON.stringify({ isActive: !offer.isActive }) }), offer.isActive ? `"${offer.name}" is off. The products cost their normal price.` : `"${offer.name}" is on again.`)}
                      onDelete={() => void remove(offer)}
                    />
                  ))}
                </ul>
              </ListState>
            </section>
            <section ref={formRef} aria-label={editing ? `Change ${editing.name}` : "New offer"} className="scroll-mt-24 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto">
              <h2 className="break-words text-xl font-semibold text-strong">{editing ? `Change "${editing.name}"` : "New offer"}</h2>
              <OfferForm key={formNumber} offer={editing} today={toStoreDay(new Date().toISOString(), timeZone)} timeZone={timeZone} isSaving={isSaving} error={formError} formatMoney={formatMoney} onSave={(payload) => void save(payload)} onCancel={() => openForm(null)} />
            </section>
          </div>
        </ListPage>
      </AdminLayout>
    </AuthGuard>
  );
}
