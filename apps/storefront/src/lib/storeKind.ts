import { storeType } from "@shoppilot/shared";
import { useAnswer, type SiteSettings } from "./storefront";

/** What this shop sells, for the few places where the words or facts depend on it. */
export const useStoreType = () => storeType(useAnswer<{ settings?: SiteSettings }>("/api/settings")?.settings?.storeType);
