"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ContactButtons } from "../../components/ContactButtons";
import { FormPage, FormSection, SaveBar } from "../../components/formParts";
import { ListState } from "../../components/listParts";
import { Input, RowButton } from "../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { useData } from "../../lib/useData";
import { useLeaveWarning } from "../../lib/useLeaveWarning";
import { useMoney } from "../../lib/useMoney";
import type { InventoryDetailResponse, InventoryRecord } from "../types";

export default function SupplierPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <Supplier />
      </AdminLayout>
    </AuthGuard>
  );
}

function Supplier() {
  const { id } = useParams<{ id: string }>();
  const { data, error, mutate } = useData<InventoryDetailResponse>(`/api/inventory/${id}`);
  const record = data?.inventory._id === id ? data.inventory : null;
  const product = record && typeof record.product === "object" ? record.product : null;
  return (
    <FormPage title={product?.name ?? (record ? "This product is gone" : "Stock")} back={["Stock", "/inventory"]} text="Where it comes from, what you paid, and where it lies. Only you and your team see this.">
      <ListState error={error} problem="This could not load. Please try again." onRetry={() => void mutate()} isLoading={!record} isEmpty={Boolean(record && !product)} empty={record ? <Gone id={record._id} /> : null}>
        {record && product ? <SupplierForm key={record._id} record={record} price={product.price ?? 0} productId={product._id} /> : null}
      </ListState>
    </FormPage>
  );
}

/** The product was deleted, and its number stayed behind. */
function Gone({ id }: { id: string }) {
  const toast = useAdminToast();
  const [isDone, setIsDone] = useState(false);
  const remove = async () => {
    if (!(await ask({ title: "Delete this old number?", text: "Its product is already gone. You cannot undo this.", yes: "Delete", danger: true }))) return;
    try {
      await apiFetch(`/api/inventory/${id}?force=true`, { method: "DELETE" });
      setIsDone(true);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "It could not be deleted. Please try again."));
    }
  };
  if (isDone) return <>Deleted. <Link href="/inventory" className="font-semibold text-emerald-400 underline-offset-4 hover:underline">Back to your stock</Link></>;
  return (
    <>
      <p className="mb-5">The product was deleted. Only this old number is left.</p>
      <RowButton danger onClick={() => void remove()}>Delete the number too</RowButton>
    </>
  );
}

function SupplierForm({ record, price, productId }: { record: InventoryRecord; price: number; productId: string }) {
  const toast = useAdminToast();
  const { symbol, formatMoney } = useMoney();
  const [form, setForm] = useState({ supplierName: record.supplierName, supplierContact: record.supplierContact, costPrice: record.costPrice ? String(record.costPrice) : "", warehouseLocation: record.warehouseLocation });
  const [isDirty, setIsDirty] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  useLeaveWarning(isDirty);

  const change = (patch: Partial<typeof form>) => {
    setForm((current) => ({ ...current, ...patch }));
    setIsDirty(true);
    setError("");
  };
  const paid = Number(form.costPrice) || 0;
  const left = price - paid;
  const isEmail = form.supplierContact.includes("@");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    try {
      await apiFetch(`/api/inventory/${record._id}`, { method: "PATCH", body: JSON.stringify({ ...form, costPrice: paid }) });
      setIsDirty(false);
      toast.success("Saved.");
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <FormSection title="Where it comes from">
        <Input label="Supplier" placeholder="For example: Karim Textiles" value={form.supplierName} onChange={(supplierName) => change({ supplierName })} />
        <Input label="Phone or email of the supplier" value={form.supplierContact} onChange={(supplierContact) => change({ supplierContact })} />
        {form.supplierContact.trim() ? <ContactButtons name={form.supplierName || "the supplier"} phone={isEmail ? "" : form.supplierContact} email={isEmail ? form.supplierContact.trim() : ""} text="" subject="New order" verb="Write" /> : null}
      </FormSection>
      <FormSection title="What you paid">
        <Input numeric label={`Price for one piece (${symbol})`} value={form.costPrice} onChange={(costPrice) => change({ costPrice })} />
        {paid > 0 && price > 0 ? <p className={`text-sm leading-6 ${left > 0 ? "text-zinc-400" : "text-amber-300"}`}>{left > 0 ? `You sell it for ${formatMoney(price)}, so ${formatMoney(left)} are left from each piece.` : `You sell it for ${formatMoney(price)}. That is not more than you paid.`}</p> : null}
      </FormSection>
      <FormSection title="Where it lies">
        <Input label="Place" placeholder="For example: shelf B, box 4" value={form.warehouseLocation} onChange={(warehouseLocation) => change({ warehouseLocation })} />
      </FormSection>
      <p className="px-1 text-sm leading-6 text-zinc-400"><Link href={`/products/${productId}`} className="font-semibold text-emerald-400 underline-offset-4 hover:underline">Open the product</Link></p>
      <SaveBar label="Save" isSaving={isBusy} error={error} isDirty={isDirty} />
    </form>
  );
}
