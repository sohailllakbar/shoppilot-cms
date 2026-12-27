"use client";

import { biggestPromise, offerProblem, type RealOffers } from "@shoppilot/shared";
import Link from "next/link";
import useSWR from "swr";
import { apiFetch } from "../lib/api";
import { getToken } from "../lib/auth";

/** The discounts the store really has now. Null while loading, or for a helper who may not see them. */
export function useRealOffers(): RealOffers | null {
  const { data } = useSWR(["/api/sales/offers", getToken()], ([path]) => apiFetch<{ offers: RealOffers }>(path).then((response) => response.data?.offers ?? null), { shouldRetryOnError: false });
  return data ?? null;
}

/** Tells the owner when these words promise a bigger discount than shoppers will find. It never stops them from saving. */
export function OfferWarning({ content, className = "rounded-xl border px-4 py-3 text-sm leading-6" }: { content: unknown; className?: string }) {
  const offers = useRealOffers();
  const promise = offers && biggestPromise(content);
  const problem = promise ? offerProblem(promise.percent, offers) : "";
  if (!promise || !problem) return null;

  return (
    <p role="status" className={`${className} break-words border-amber-500/40 bg-amber-500/10 text-amber-100`}>
      “{promise.text.length > 60 ? `${promise.text.slice(0, 60)}…` : promise.text}” is what shoppers read, but {problem}. Change the words, or <Link href="/sales" className="font-semibold underline underline-offset-4">start a sale</Link>.
    </p>
  );
}
