"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { StorefrontShell } from "../components/StorefrontHeader";
import { formatMoney } from "../lib/storefront";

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
    const storedOrder = window.localStorage.getItem("shoppilot_last_order");
    if (!storedOrder) return;
    try {
      setOrder(JSON.parse(storedOrder) as OrderSnapshot);
    } catch {
      setOrder(null);
    }
  }, []);

  return (
    <StorefrontShell label="Order complete">
      <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-lg font-black text-emerald-700 ring-8 ring-emerald-50/70">OK</div>
          <p className="mt-6 text-xs font-black uppercase tracking-[0.22em] text-emerald-700">Order placed</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-slate-950 sm:text-4xl">Thank you for your order</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">Your order has been received. We will prepare it and contact you if any delivery details need confirmation.</p>
          {order ? (
            <div className="mx-auto mt-7 grid max-w-2xl gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left sm:grid-cols-2">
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
            <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
              Your order was placed successfully. Keep shopping while we prepare your confirmation details.
            </div>
          )}
          <div className="mt-7 grid gap-3 sm:flex sm:justify-center">
            <Link href="/products" className="rounded-full bg-slate-950 px-6 py-3 text-sm font-black uppercase tracking-[0.12em] text-white transition hover:bg-slate-800">Continue shopping</Link>
            <Link href="/account" className="rounded-full border border-slate-300 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">View account</Link>
            <Link href="/" className="rounded-full border border-slate-300 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50">Back home</Link>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-bold text-slate-950">{value}</p>
    </div>
  );
}
