"use client";

import useSWR, { mutate } from "swr";
import { apiFetch } from "./api";
import { getToken } from "./auth";

/** After a change: every part of the admin that shows this address reads it again. */
export const refreshData = (path: string) => mutate([path, getToken()]);

/** Reads one address and keeps it fresh. `null` reads nothing, for things this person may not see. */
export function useData<Data>(path: string | null, refreshSeconds = 0) {
  // The token is part of the key: whoever opens another store must not see this store's numbers.
  return useSWR<Data>(path ? [path, getToken()] : null, async () => (await apiFetch<Data>(path as string)).data as Data, {
    dedupingInterval: 10_000,
    keepPreviousData: true,
    refreshInterval: refreshSeconds * 1000
  });
}
