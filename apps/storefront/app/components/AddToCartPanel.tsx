"use client";

import Link from "next/link";
import { useState } from "react";
import { notifyCartUpdated } from "./CartActionLink";
import { getCustomerToken, requestStorefrontApi } from "../lib/storefront";

type CartResponse = {
  cart: {
    totalItems: number;
  };
};

export function AddToCartPanel({ productId, stock }: { productId: string; stock: number }) {
  const [quantity, setQuantity] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const canBuy = stock > 0;
  const maxQuantity = Math.max(stock, 1);

  const updateQuantity = (nextQuantity: number) => {
    setQuantity(Math.min(Math.max(1, nextQuantity || 1), maxQuantity));
  };

  const addToCart = async () => {
    const token = getCustomerToken();
    setMessage("");
    setError("");

    if (!token) {
      setError("Sign in or create an account to add products to your basket.");
      return;
    }

    if (!canBuy) {
      setError("This product is currently out of stock.");
      return;
    }

    setIsSaving(true);
    try {
      await requestStorefrontApi<CartResponse>("/api/cart", {
        method: "POST",
        body: JSON.stringify({ product: productId, quantity })
      }, token);
      setMessage("Added to basket.");
      notifyCartUpdated();
    } catch (addError) {
      setError(addError instanceof Error ? addError.message : "Unable to add product to basket.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-5 space-y-3 rounded-[1.5rem] border border-slate-200 bg-white p-4 shadow-[0_16px_45px_rgba(15,23,42,0.06)]">
      <div className="grid gap-3 sm:grid-cols-[156px_minmax(0,1fr)] sm:items-end">
        <div>
          <p className="mb-2 text-sm font-bold text-slate-800">Quantity</p>
          <div className="grid h-12 grid-cols-[42px_minmax(0,1fr)_42px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <button
              type="button"
              aria-label="Decrease quantity"
              disabled={!canBuy || isSaving || quantity <= 1}
              onClick={() => updateQuantity(quantity - 1)}
              className="grid place-items-center text-lg font-bold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:text-slate-300"
            >
              -
            </button>
            <label className="min-w-0 border-x border-slate-200">
              <span className="sr-only">Quantity</span>
              <input
                min="1"
                max={maxQuantity}
                value={quantity}
                type="number"
                onChange={(event) => updateQuantity(Number(event.target.value))}
                disabled={!canBuy || isSaving}
                className="h-full w-full bg-transparent px-2 text-center text-sm font-black text-slate-950 outline-none disabled:text-slate-400"
              />
            </label>
            <button
              type="button"
              aria-label="Increase quantity"
              disabled={!canBuy || isSaving || quantity >= maxQuantity}
              onClick={() => updateQuantity(quantity + 1)}
              className="grid place-items-center text-lg font-bold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:text-slate-300"
            >
              +
            </button>
          </div>
        </div>
        <button
          type="button"
          disabled={!canBuy || isSaving}
          onClick={() => void addToCart()}
          className="flex min-h-12 items-center justify-center rounded-2xl bg-slate-950 px-5 text-sm font-black text-white shadow-lg shadow-slate-950/15 transition hover:-translate-y-0.5 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-950/10 disabled:translate-y-0 disabled:bg-slate-300 disabled:shadow-none"
        >
          {isSaving ? "Adding..." : canBuy ? "Add to basket" : "Out of stock"}
        </button>
      </div>
      <p className="text-xs font-semibold text-slate-500">
        {canBuy ? `${stock} item${stock === 1 ? "" : "s"} available for this product.` : "This product is currently unavailable."}
      </p>
      {error ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          {error} <Link href="/account" className="underline">Account</Link>
        </div>
      ) : null}
      {message ? <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div> : null}
    </div>
  );
}
