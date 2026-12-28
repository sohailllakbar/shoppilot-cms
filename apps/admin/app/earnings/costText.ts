import { apiFetch } from "../lib/api";
import { refreshData } from "../lib/useData";
import type { SavedCosts } from "./types";

export type NewCost = { product: string; variantId: string; cost: number | null };

/** What an owner typed. Empty means that nobody knows it, and that is not the same as nothing. */
export const readCost = (text: string) => {
  const amount = Number(text);
  return text.trim() && Number.isFinite(amount) && amount > 0 ? amount : null;
};

/** What is left of the price of one piece. */
export const leftText = (price: number, cost: number | null, formatMoney: (value: number) => string) => {
  if (cost === null || price <= 0) return "";
  const left = Math.round((price - cost) * 100) / 100;
  if (left <= 0) return `You sell it for ${formatMoney(price)}. That is not more than it costs you.`;
  return `You sell it for ${formatMoney(price)}, so ${formatMoney(left)} are left from each piece (${Math.round((left / price) * 100)}%).`;
};

/** "− Rs 500", not "Rs -500". */
export const signedMoney = (amount: number, formatMoney: (value: number) => string) => (Math.round(amount) < 0 ? `− ${formatMoney(Math.abs(Math.round(amount)))}` : formatMoney(Math.round(amount)));

/** `forOldOrders`: the old number was a mistake, so the orders before get the new one too. */
export const saveCosts = async (costs: NewCost[], forOldOrders = false) => {
  const { data } = await apiFetch<SavedCosts>("/api/earnings/costs", { method: "PUT", body: JSON.stringify({ costs, forOldOrders }) });
  await refreshData("/api/earnings");
  return data?.changed ?? [];
};
