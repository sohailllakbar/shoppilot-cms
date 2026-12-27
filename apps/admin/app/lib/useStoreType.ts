"use client";

import { storeType } from "@shoppilot/shared";
import { useData } from "./useData";

/** What this shop sells. It decides the questions and the example words. */
export const useStoreType = () => storeType(useData<{ settings?: { storeType?: string } }>("/api/settings").data?.settings?.storeType);
