"use client";

import type { LanguageSettings } from "@shoppilot/shared";
import { useCallback } from "react";
import useSWR from "swr";
import { apiFetch } from "./api";
import { getToken } from "./auth";

type StoreSettings = LanguageSettings & { storeName?: string; storePhone?: string; storeAddress?: string; country?: string; currency?: string; currencySymbol?: string; timezone?: string; freeDeliveryThreshold?: number; returnDays?: number; cashOnDeliveryEnabled?: boolean; bankTransferEnabled?: boolean; bankTransferDetails?: string };

const amountFormat = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
const wholeOrTwoDecimals = new Intl.NumberFormat("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** The store's name and currency, loaded once and shared by every page. */
export function useStoreSettings(): StoreSettings | null {
  // The token is part of the key: an owner who opens another store must not see this store's currency.
  const { data } = useSWR(["/api/settings", "store", getToken()], ([path]) => apiFetch<{ settings: StoreSettings }>(path).then((response) => response.data?.settings ?? null), {
    revalidateOnFocus: false
  });
  return data ?? null;
}

/**
 * Money in the store's own currency, as set in Settings. A record that was saved in another currency
 * keeps its own code, so changing the setting never relabels old payments.
 */
export function useMoney() {
  const data = useStoreSettings();
  const storeCode = data?.currency?.trim();
  const symbol = data?.currencySymbol?.trim() || storeCode || "Rs";

  const formatMoney = useCallback(
    (value?: number | null, currency?: string | null) => {
      const amount = Number.isFinite(value) ? (value as number) : 0;
      const label = currency && storeCode && currency !== storeCode ? currency : symbol;
      return `${label} ${(Number.isInteger(amount) ? amountFormat : wholeOrTwoDecimals).format(amount)}`;
    },
    [storeCode, symbol]
  );

  return { formatMoney, symbol };
}
