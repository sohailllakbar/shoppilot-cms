"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { apiFetch } from "../../lib/api";
import type { InventoryActionResponse, InventoryDetailResponse, InventoryHistory, InventoryHistoryResponse, InventoryProduct, InventoryRecord, StockStatus } from "../types";

const stockStatusOptions: StockStatus[] = ["in_stock", "low_stock", "out_of_stock", "discontinued"];
const sourceOptions = ["admin", "order", "return", "system", "import", "other"];
const referenceTypeOptions = ["order", "return", "product", "manual", "system", "other"];

const statusStyles: Record<string, string> = {
  in_stock: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  low_stock: "bg-amber-50 text-amber-700 ring-amber-200",
  out_of_stock: "bg-red-50 text-red-700 ring-red-200",
  discontinued: "bg-slate-100 text-slate-700 ring-slate-200"
};

const formatMoney = (value: number) => `PKR ${new Intl.NumberFormat("en-PK").format(value)}`;
const formatLabel = (value: string) => value.replaceAll("_", " ");
const productName = (product: string | InventoryProduct) => (typeof product === "string" ? product : product.name || product.slug || product._id);
const availableQuantity = (inventory: InventoryRecord) => inventory.availableQuantity ?? Math.max(inventory.quantity - inventory.reservedQuantity, 0);

export default function InventoryDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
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
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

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
      setError(loadError instanceof Error ? loadError.message : "Unable to load inventory record");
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
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<InventoryDetailResponse>(`/api/inventory/${inventoryId}`, {
        method: "PATCH",
        body: JSON.stringify({
          sku,
          lowStockThreshold: Number(lowStockThreshold),
          warehouseLocation,
          supplierName,
          supplierContact,
          costPrice: Number(costPrice),
          isActive
        })
      });
      syncForm(response.data?.inventory ?? null);
      await loadHistory();
      setMessage("Inventory details updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to update inventory");
    } finally {
      setIsSaving(false);
    }
  };

  const runMovement = async (path: string, body: Record<string, unknown>, successMessage: string) => {
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<InventoryActionResponse>(`/api/inventory/${inventoryId}/${path}`, {
        method: "PATCH",
        body: JSON.stringify(body)
      });
      syncForm(response.data?.inventory ?? null);
      await loadHistory();
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Unable to update stock");
    }
  };

  const updateStatus = async () => {
    await runMovement("status", { stockStatus, note: statusNote }, "Inventory status updated.");
  };

  const deleteInventory = async () => {
    setMessage("");
    setError("");
    try {
      await apiFetch(`/api/inventory/${inventoryId}`, { method: "DELETE" });
      router.replace("/inventory");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete inventory");
    }
  };

  const movementBody = (quantity: number) => ({ quantity, reason, note, source, referenceType });
  const adjustmentBody = (quantityChanged: number) => ({ quantityChanged, reason, note, source, referenceType });

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-7xl space-y-6">
          <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href="/inventory" className="text-sm font-semibold text-slate-500 hover:text-slate-950">
                Back to inventory
              </Link>
              <h1 className="mt-2 text-2xl font-semibold text-slate-950">{inventory ? productName(inventory.product) : "Inventory detail"}</h1>
              <p className="mt-1 text-sm text-slate-500">{inventory?.sku || "Loading inventory record..."}</p>
            </div>
            {inventory ? (
              <span className={`w-fit rounded-full px-3 py-1.5 text-xs font-bold capitalize ring-1 ${statusStyles[inventory.stockStatus]}`}>
                {formatLabel(inventory.stockStatus)}
              </span>
            ) : null}
          </section>

          {isLoading ? <div className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-sm">Loading inventory...</div> : null}
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div> : null}
          {message ? <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-700">{message}</div> : null}

          {inventory ? (
            <>
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <InfoCard label="Quantity" value={String(inventory.quantity)} />
                <InfoCard label="Reserved" value={String(inventory.reservedQuantity)} />
                <InfoCard label="Available" value={String(availableQuantity(inventory))} />
                <InfoCard label="Cost price" value={formatMoney(inventory.costPrice)} />
              </section>

              <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-4">
                  <form className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm" onSubmit={saveInventory}>
                    <h2 className="text-lg font-semibold text-slate-950">Inventory details</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Input label="SKU" value={sku} onChange={setSku} />
                      <Input label="Low stock threshold" value={lowStockThreshold} onChange={setLowStockThreshold} type="number" />
                      <Input label="Warehouse" value={warehouseLocation} onChange={setWarehouseLocation} />
                      <Input label="Supplier" value={supplierName} onChange={setSupplierName} />
                      <Input label="Supplier contact" value={supplierContact} onChange={setSupplierContact} />
                      <Input label="Cost price" value={costPrice} onChange={setCostPrice} type="number" />
                      <label className="flex h-10 items-center gap-2 self-end rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700">
                        <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} className="h-4 w-4 rounded border-slate-300" />
                        Active inventory
                      </label>
                    </div>
                    <button type="submit" disabled={isSaving} className="mt-5 h-10 rounded-lg bg-slate-950 px-4 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400">
                      {isSaving ? "Saving..." : "Save details"}
                    </button>
                  </form>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Recent stock history</h2>
                    <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                      <table className="min-w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Action</th>
                            <th className="px-3 py-2 font-semibold">Qty</th>
                            <th className="px-3 py-2 font-semibold">Reserved</th>
                            <th className="px-3 py-2 font-semibold">Reason</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {history.length ? (
                            history.map((item) => (
                              <tr key={item._id}>
                                <td className="px-3 py-3 font-semibold capitalize text-slate-950">{formatLabel(item.actionType)}</td>
                                <td className="px-3 py-3 text-slate-700">
                                  {item.quantityBefore} → {item.quantityAfter}
                                </td>
                                <td className="px-3 py-3 text-slate-700">
                                  {item.reservedBefore} → {item.reservedAfter}
                                </td>
                                <td className="px-3 py-3 text-slate-500">{item.reason || item.note || "No reason"}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td className="px-3 py-6 text-center text-slate-500" colSpan={4}>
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
                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Stock movement</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <Input label="Movement quantity" value={movementQuantity} onChange={setMovementQuantity} type="number" />
                      <Input label="Adjustment +/-" value={adjustQuantity} onChange={setAdjustQuantity} type="number" />
                      <Select label="Source" value={source} onChange={setSource} options={sourceOptions} />
                      <Select label="Reference type" value={referenceType} onChange={setReferenceType} options={referenceTypeOptions} />
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <button type="button" onClick={() => runMovement("restock", movementBody(Number(movementQuantity)), "Inventory restocked.")} className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-100">
                        Restock
                      </button>
                      <button type="button" onClick={() => runMovement("reserve", movementBody(Number(movementQuantity)), "Stock reserved.")} className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-700 hover:bg-blue-100">
                        Reserve
                      </button>
                      <button type="button" onClick={() => runMovement("release", movementBody(Number(movementQuantity)), "Reserved stock released.")} className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-3 text-left text-sm font-semibold text-cyan-700 hover:bg-cyan-100">
                        Release reserved
                      </button>
                      <button type="button" onClick={() => runMovement("adjust", adjustmentBody(Number(adjustQuantity)), "Stock adjusted.")} className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-700 hover:bg-amber-100">
                        Adjust stock
                      </button>
                    </div>
                    <div className="mt-4 space-y-3">
                      <Input label="Reason" value={reason} onChange={setReason} />
                      <Textarea label="Movement note" value={note} onChange={setNote} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Stock status</h2>
                    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                      <Select label="Status" value={stockStatus} onChange={(value) => setStockStatus(value as StockStatus)} options={stockStatusOptions} />
                      <button type="button" onClick={updateStatus} className="h-10 self-end rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                        Update status
                      </button>
                    </div>
                    <div className="mt-4">
                      <Textarea label="Status note" value={statusNote} onChange={setStatusNote} />
                    </div>
                  </section>

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h2 className="text-lg font-semibold text-slate-950">Delete</h2>
                    <p className="mt-1 text-sm leading-6 text-slate-500">Inventory with stock cannot be deleted unless force deletion is used through API testing.</p>
                    <button type="button" onClick={deleteInventory} className="mt-4 rounded-lg border border-red-200 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50">
                      Delete inventory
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
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-slate-950">{value}</p>
    </article>
  );
}

function Input({ label, value, onChange, type = "text" }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: readonly string[] }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm capitalize outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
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
      <span className="mb-2 block text-sm font-semibold text-slate-700">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className="w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10"
      />
    </label>
  );
}
