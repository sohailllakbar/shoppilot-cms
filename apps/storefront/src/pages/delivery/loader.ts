import type { PublicDeliveryZone } from "@shoppilot/shared";
import { loadStorefrontApi, type SiteSettings } from "../../lib/storefront";

export type DeliverySettings = SiteSettings & {
  country?: string;
  deliveryFee?: number;
  freeDeliveryThreshold?: number;
  returnPolicyUrl?: string;
  /** The owner's own words about delivery, also shown with each product. */
  productPageShippingInfoText?: string;
};

export type DeliveryLoaderData = { settings: DeliverySettings; zones: PublicDeliveryZone[] };

/** Both are needed: without them the page would tell a wrong price, so an outage shows "did not load". */
export async function deliveryLoader(): Promise<DeliveryLoaderData> {
  const [{ settings }, { zones }] = await Promise.all([
    loadStorefrontApi<{ settings: DeliverySettings }>("/api/settings", { settings: {} }),
    loadStorefrontApi<{ zones: PublicDeliveryZone[] }>("/api/shipping/zones/active", { zones: [] })
  ]);
  return { settings, zones };
}
