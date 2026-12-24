"use client";

import { useCallback } from "react";
import useSWR from "swr";
import { apiFetch } from "./api";
import { getToken } from "./auth";

type CurrencySettings = { settings: { currency?: string; currencySymbol?: string } };

const amountFormat = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 2 });
const wholeOrTwoDecimals = new Intl.NumberFormat("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Money in the store's own currency, as set in Settings. A record that was saved in another currency
 * keeps its own code, so changing the setting never relabels old payments.
 */
export function useMoney() {
  // The token is part of the key: an owner who opens another store must not see this store's currency.
  const { data } = useSWR(["/api/settings", "currency", getToken()], ([path]) => apiFetch<CurrencySettings>(path).then((response) => response.data?.settings ?? null), {
    revalidateOnFocus: false
  });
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
