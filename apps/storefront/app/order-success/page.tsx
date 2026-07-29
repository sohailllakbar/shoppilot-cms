"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StorefrontShell } from "../components/StorefrontHeader";
import { formatMoney, getStorefrontStorageItem } from "../lib/storefront";

type OrderSnapshot = {
  _id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
};

export default function OrderSuccessPage() {
  const [order, setOrder] = useState<OrderSnapshot | null>(null);

  useEffect(() => {
    const storedOrder = getStorefrontStorageItem("shoppilot_last_order");
    if (!storedOrder) return;
    try {
      setOrder(JSON.parse(storedOrder) as OrderSnapshot);
    } catch {
      setOrder(null);
    }
  }, []);

  return (
    <StorefrontShell label="Order complete">
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="rounded-3xl border border-[#e8dfd2] bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.08),transparent_34%),#fff] p-6 text-center shadow-[0_24px_70px_rgba(69,48,27,0.1)] sm:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500 text-xl font-black text-white shadow-xl shadow-emerald-950/20 ring-8 ring-emerald-50">OK</div>
          <p className="mt-6 text-xs font-black uppercase tracking-[0.22em] text-emerald-700">Order placed</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-5xl">Thank you for your order</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">Your order has been received. We will prepare it and contact you if any delivery details need confirmation.</p>
          {order ? (
            <div className="mx-auto mt-8 grid max-w-3xl gap-3 rounded-3xl border border-[#e8dfd2] bg-[#fbfaf8] p-4 text-left sm:grid-cols-2 sm:p-5">
              <Info label="Order ID" value={order._id} />
              <Info label="Total" value={formatMoney(order.totalAmount)} />
              <Info label="Status" value={order.status} />
              <Info label="Payment" value={`${order.paymentMethod} / ${order.paymentStatus}`} />
              <Info label="Customer" value={order.customerName} />
              <Info label="Email" value={order.customerEmail} />
              <div className="sm:col-span-2">
                <Info label="Shipping address" value={order.shippingAddress} />
              </div>
            </div>
          ) : (
            <div className="mx-auto mt-7 max-w-2xl rounded-3xl border border-dashed border-[#d8cbb9] bg-[#fbfaf8] p-6 text-sm leading-6 text-slate-600">
              Your order was placed successfully. Keep shopping while we prepare your confirmation details.
            </div>
          )}
          <div className="mt-7 grid gap-3 sm:flex sm:justify-center">
            <Link href="/products" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-6 py-3 text-sm font-black uppercase tracking-[0.12em] text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Continue shopping</Link>
            <Link href="/account" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">View account</Link>
            <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-slate-950 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950">Back home</Link>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-[#eee5d8] bg-white p-4">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">{label}</p>
      <p className="mt-2 break-words text-sm font-bold leading-6 text-slate-950">{value}</p>
    </div>
  );
}
