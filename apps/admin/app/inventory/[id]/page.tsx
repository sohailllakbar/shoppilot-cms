"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import { useMoney } from "../../lib/useMoney";
import type { InventoryActionResponse, InventoryDetailResponse, InventoryHistory, InventoryHistoryResponse, InventoryProduct, InventoryRecord, StockStatus } from "../types";
import { ask } from "../../components/AskWindow";

const stockStatusOptions: StockStatus[] = ["in_stock", "low_stock", "out_of_stock", "discontinued"];
const sourceOptions = ["admin", "order", "return", "system", "import", "other"];
const referenceTypeOptions = ["order", "return", "product", "manual", "system", "other"];

const statusStyles: Record<string, string> = {
  in_stock: "border-emerald-500/50 bg-emerald-500/10 text-emerald-400",
  low_stock: "border-amber-500/50 bg-amber-500/10 text-amber-400",
  out_of_stock: "border-red-500/50 bg-red-500/10 text-red-400",
  discontinued: "border-zinc-700 bg-zinc-800 text-zinc-300"
};

const fallbackBadgeStyle = "border-zinc-700 bg-zinc-800 text-zinc-300";
const safeNumber = (value?: number | null) => (Number.isFinite(value ?? 0) ? value ?? 0 : 0);
const formatLabel = (value: string) => value.replaceAll("_", " ");
const badgeClass = (value: string) => statusStyles[value] ?? fallbackBadgeStyle;
const productName = (product: string | InventoryProduct | null | undefined) => {
  if (!product) return "Linked product missing";
  return typeof product === "string" ? product : product.name || product.slug || product._id || "Linked product missing";
};
const isMissingProduct = (product: string | InventoryProduct | null | undefined) => product === null || product === undefined;
const availableQuantity = (inventory: InventoryRecord) => safeNumber(inventory.availableQuantity) || Math.max(safeNumber(inventory.quantity) - safeNumber(inventory.reservedQuantity), 0);
const readPositiveInteger = (value: string, label: string) => {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity <= 0) throw new Error(`${label} must be a whole number greater than zero.`);
  return quantity;
};
const readAdjustmentInteger = (value: string) => {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity === 0) throw new Error("Adjustment must be a non-zero whole number.");
  return quantity;
};
const readNonNegativeNumber = (value: string, label: string) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${label} must be zero or more.`);
  return number;
};

export default function InventoryDetailPage() {
  const { formatMoney } = useMoney();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const inventoryId = params.id;
  const [inventory, setInventory] = useState<InventoryRecord | null>(null);
  const [history, setHistory] = useState<InventoryHistory[]>([]);
  const [sku, setSku] = useState("");
  const [lowStockThreshold, setLowStockThreshold] = useState("5");
  const [warehouseLocation, setWarehouseLocation] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [supplierContact, setSupplierContact] = useState("");
  const [costPrice, setCostPrice] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [stockStatus, setStockStatus] = useState<StockStatus>("in_stock");
  const [movementQuantity, setMovementQuantity] = useState("");
  const [adjustQuantity, setAdjustQuantity] = useState("");
  const [reason, setReason] = useState("manual_stock_update");
  const [note, setNote] = useState("");
  const [source, setSource] = useState("admin");
  const [referenceType, setReferenceType] = useState("manual");
  const [statusNote, setStatusNote] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [runningAction, setRunningAction] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const syncForm = (loadedInventory: InventoryRecord | null) => {
    setInventory(loadedInventory);
    setSku(loadedInventory?.sku ?? "");
    setLowStockThreshold(String(loadedInventory?.lowStockThreshold ?? 5));
    setWarehouseLocation(loadedInventory?.warehouseLocation ?? "");
    setSupplierName(loadedInventory?.supplierName ?? "");
    setSupplierContact(loadedInventory?.supplierContact ?? "");
    setCostPrice(String(loadedInventory?.costPrice ?? 0));
    setIsActive(loadedInventory?.isActive ?? true);
    setStockStatus(loadedInventory?.stockStatus ?? "in_stock");
    setMovementQuantity("");
    setAdjustQuantity("");
  };

  const loadHistory = async () => {
    try {
      const response = await apiFetch<InventoryHistoryResponse>(`/api/inventory/${inventoryId}/history?page=1&limit=8`);
      setHistory(response.data?.history ?? []);
    } catch {
      setHistory([]);
    }
  };

  const loadInventory = async () => {
    setIsLoading(true);
    setError("");
    try {
      const response = await apiFetch<InventoryDetailResponse>(`/api/inventory/${inventoryId}`);
      syncForm(response.data?.inventory ?? null);
      await loadHistory();
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : "Unable to load inventory record";
      setError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadInventory();
  }, [inventoryId]);

  const saveInventory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      const response = await apiFetch<InventoryDetailResponse>(`/api/inventory/${inventoryId}`, {
        method: "PATCH",
        body: JSON.stringify({
          sku,
          lowStockThreshold: readNonNegativeNumber(lowStockThreshold, "Low stock threshold"),
          warehouseLocation,
          supplierName,
          supplierContact,
          costPrice: readNonNegativeNumber(costPrice, "Cost price"),
          isActive
        })
      });
      syncForm(response.data?.inventory ?? null);
      await loadHistory();
      toast.success("Inventory details updated.");
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : "Unable to update inventory";
      setError(message);
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const runMovement = async (path: string, body: Record<string, unknown>, successMessage: string) => {
    setError("");
    setRunningAction(path);
    try {
      const response = await apiFetch<InventoryActionResponse>(`/api/inventory/${inventoryId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      syncForm(response.data?.inventory ?? null);
      await loadHistory();
      toast.success(successMessage);
    } catch (actionError) {
      const message = actionError instanceof Error ? actionError.message : "Unable to update stock";
      setError(message);
      toast.error(message);
    } finally {
      setRunningAction("");
    }
  };

  const updateStatus = async () => {
    await runMovement("status", { stockStatus, note: statusNote }, "Inventory status updated.");
  };

  const deleteInventory = async () => {
    if (!(await ask({ title: "Delete this stock record?", text: "You cannot undo this. The product itself stays, with the stock number it has now.", yes: "Delete", danger: true }))) return;

    setError("");
    setIsDeleting(true);
    try {
      const force = inventory && isMissingProduct(inventory.product) ? "?force=true" : "";
      await apiFetch(`/api/inventory/${inventoryId}${force}`, { method: "DELETE" });
      toast.success("Inventory record deleted.");
      router.replace("/inventory");
    } catch (deleteError) {
      const message = deleteError instanceof Error ? deleteError.message : "Unable to delete inventory";
      setError(message);
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const movementBody = (quantity: number) => ({ quantity, reason, note, source, referenceType });
  const adjustmentBody = (quantityChanged: number) => ({ quantityChanged, reason, note, source, referenceType });

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[1800px] space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8">
          <section className="flex flex-col gap-5 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <Link href="/inventory" className="text-sm font-semibold text-zinc-500 transition hover:text-white">
                Back to inventory
              </Link>
              <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{inventory ? productName(inventory.product) : "Inventory detail"}</h1>
              <p className="mt-2 text-sm text-zinc-500">{inventory?.sku || "Loading inventory record..."}</p>
            </div>
            {inventory ? (
              <span className={`w-fit rounded-full border px-3 py-1.5 text-xs font-bold capitalize ${badgeClass(inventory.stockStatus)}`}>
                {formatLabel(inventory.stockStatus)}
              </span>
            ) : null}
          </section>

          {isLoading ? <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-500 shadow-xl">Loading inventory...</div> : null}
          {error ? <div className="rounded-2xl border border-red-900/50 bg-red-950/50 p-4 text-sm font-medium text-red-400">{error}</div> : null}

          {inventory ? (
            <>
              {isMissingProduct(inventory.product) ? (
                <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm leading-6 text-amber-100">
                  <p className="font-semibold text-amber-200">This inventory record is not linked to an existing product.</p>
                  <p className="mt-1 text-amber-100/80">
                    Stock reports include these units, but merchants cannot sell or manage the deleted product. Review the SKU and delete this orphaned record if it is no longer needed.
                  </p>
                </section>
              ) : null}

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Quantity" value={String(inventory.quantity)} />
                <InfoCard label="Reserved" value={String(inventory.reservedQuantity)} />
                <InfoCard label="Available" value={String(availableQuantity(inventory))} />
                <InfoCard label="Cost price" value={formatMoney(inventory.costPrice)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                  <form className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl" onSubmit={saveInventory}>
                    <h2 className="text-lg font-semibold text-white">Inventory details</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Input label="SKU" value={sku} onChange={setSku} />
                      <Input label="Low stock threshold" value={lowStockThreshold} onChange={setLowStockThreshold} type="number" />
                      <Input label="Warehouse" value={warehouseLocation} onChange={setWarehouseLocation} />
                      <Input label="Supplier" value={supplierName} onChange={setSupplierName} />
                      <Input label="Supplier contact" value={supplierContact} onChange={setSupplierContact} />
                      <Input label="Cost price" value={costPrice} onChange={setCostPrice} type="number" />
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-semibold text-zinc-200">
                        <span className={`relative h-6 w-11 rounded-full p-0.5 transition ${isActive ? "bg-emerald-500" : "bg-zinc-700"}`}>
                          <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="sr-only" />
                          <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition ${isActive ? "translate-x-5" : ""}`} />
                        </span>
                        <span>Active inventory</span>
                      </label>
                    </div>
                    <button type="submit" disabled={isSaving} className="mt-5 h-11 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500">
                      {isSaving ? "Saving..." : "Save details"}
                    </button>
                  </form>

                  <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
                    <h2 className="text-lg font-semibold text-white">Recent stock history</h2>
                    <div className="mt-4 overflow-x-auto rounded-2xl border border-zinc-800">
                      <table className="min-w-full text-left text-sm">
                        <thead className="bg-zinc-900 text-xs uppercase tracking-[0.16em] text-zinc-300">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Action</th>
                            <th className="px-3 py-2 font-semibold">Qty</th>
                            <th className="px-3 py-2 font-semibold">Reserved</th>
                            <th className="px-3 py-2 font-semibold">Reason</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {history.length ? (
                            history.map((item) => (
                              <tr key={item._id}>
                                <td className="px-3 py-3 font-semibold capitalize text-white">{formatLabel(item.actionType)}</td>
                                <td className="px-3 py-3 text-zinc-300">
                                  {item.quantityBefore} - {item.quantityAfter}
                                </td>
                                <td className="px-3 py-3 text-zinc-300">
                                  {item.reservedBefore} - {item.reservedAfter}
                                </td>
                                <td className="px-3 py-3 text-zinc-500">{item.reason || item.note || "No reason"}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td className="px-3 py-6 text-center text-zinc-500" colSpan={4}>
                                No stock history found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>

                <div className="space-y-4">
                  <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
                    <h2 className="text-lg font-semibold text-white">Stock movement</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Input label="Movement quantity" value={movementQuantity} onChange={setMovementQuantity} type="number" />
                      <Input label="Adjustment +/-" value={adjustQuantity} onChange={setAdjustQuantity} type="number" />
                      <Select label="Source" value={source} onChange={setSource} options={sourceOptions} />
                      <Select label="Reference type" value={referenceType} onChange={setReferenceType} options={referenceTypeOptions} />
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => {
                          try {
                            void runMovement("restock", movementBody(readPositiveInteger(movementQuantity, "Movement quantity")), "Inventory restocked.");
                          } catch (movementError) {
                            const message = movementError instanceof Error ? movementError.message : "Enter a valid movement quantity.";
                            setError(message);
                            toast.error(message);
                          }
                        }}
                        className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-left text-sm font-semibold text-emerald-300 transition hover:border-emerald-400 hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "restock" ? "Restocking..." : "Restock"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => {
                          try {
                            void runMovement("reserve", movementBody(readPositiveInteger(movementQuantity, "Movement quantity")), "Stock reserved.");
                          } catch (movementError) {
                            const message = movementError instanceof Error ? movementError.message : "Enter a valid movement quantity.";
                            setError(message);
                            toast.error(message);
                          }
                        }}
                        className="rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-3 text-left text-sm font-semibold text-sky-300 transition hover:border-sky-400 hover:text-sky-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "reserve" ? "Reserving..." : "Reserve"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => {
                          try {
                            void runMovement("release", movementBody(readPositiveInteger(movementQuantity, "Movement quantity")), "Reserved stock released.");
                          } catch (movementError) {
                            const message = movementError instanceof Error ? movementError.message : "Enter a valid movement quantity.";
                            setError(message);
                            toast.error(message);
                          }
                        }}
                        className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-left text-sm font-semibold text-cyan-300 transition hover:border-cyan-400 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "release" ? "Releasing..." : "Release reserved"}
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(runningAction)}
                        onClick={() => {
                          try {
                            void runMovement("adjust", adjustmentBody(readAdjustmentInteger(adjustQuantity)), "Stock adjusted.");
                          } catch (movementError) {
                            const message = movementError instanceof Error ? movementError.message : "Enter a valid adjustment quantity.";
                            setError(message);
                            toast.error(message);
                          }
                        }}
                        className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-left text-sm font-semibold text-amber-300 transition hover:border-amber-400 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {runningAction === "adjust" ? "Adjusting..." : "Adjust stock"}
                      </button>
                    </div>
                    <div className="mt-4 space-y-3">
                      <Input label="Reason" value={reason} onChange={setReason} />
                      <Textarea label="Movement note" value={note} onChange={setNote} />
                    </div>
                  </section>

                  <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
                    <h2 className="text-lg font-semibold text-white">Stock status</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                      <Select label="Status" value={stockStatus} onChange={(value) => setStockStatus(value as StockStatus)} options={stockStatusOptions} />
                      <button type="button" disabled={Boolean(runningAction)} onClick={updateStatus} className="h-11 self-end rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-300 transition hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-60">
                        {runningAction === "status" ? "Updating..." : "Update status"}
                      </button>
                    </div>
                    <div className="mt-4">
                      <Textarea label="Status note" value={statusNote} onChange={setStatusNote} />
                    </div>
                  </section>

                  <section className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
                    <h2 className="text-lg font-semibold text-white">Delete</h2>
                    <p className="mt-1 text-sm leading-6 text-zinc-500">
                      {isMissingProduct(inventory.product)
                        ? "This orphaned record can be deleted from the CMS after confirmation."
                        : "Inventory with stock cannot be deleted from the CMS. Adjust stock to zero first, or use controlled API testing for force deletion."}
                    </p>
                    <button type="button" disabled={isDeleting} onClick={deleteInventory} className="mt-4 rounded-xl border border-red-900/70 px-4 py-3 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-60">
                      {isDeleting ? "Deleting..." : "Delete inventory"}
                    </button>
                  </section>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <article className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl transition hover:border-zinc-700">
      <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-white">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm capitalize text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {formatLabel(option)}
          </option>
        ))}
      </select>
    </label>
  );
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
    </label>
  );
}
