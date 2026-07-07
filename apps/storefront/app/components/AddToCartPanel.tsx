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
    <div className="mt-5 space-y-3">
      <div className="grid gap-3 sm:grid-cols-[120px_minmax(0,1fr)]">
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Qty</span>
          <input
            min="1"
            max={Math.max(stock, 1)}
            value={quantity}
            type="number"
            onChange={(event) => setQuantity(Math.min(Math.max(1, Number(event.target.value) || 1), Math.max(stock, 1)))}
            disabled={!canBuy || isSaving}
            className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-950 focus:ring-4 focus:ring-slate-950/10 disabled:bg-slate-100"
          />
        </label>
        <button
          type="button"
          disabled={!canBuy || isSaving}
          onClick={() => void addToCart()}
          className="mt-7 flex h-11 items-center justify-center rounded-lg bg-slate-950 px-4 text-sm font-bold text-white hover:bg-slate-800 disabled:bg-slate-300"
        >
          {isSaving ? "Adding..." : canBuy ? "Add to basket" : "Out of stock"}
        </button>
      </div>
      {error ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          {error} <Link href="/account" className="underline">Account</Link>
        </div>
      ) : null}
      {message ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">{message}</div> : null}
    </div>
  );
}
