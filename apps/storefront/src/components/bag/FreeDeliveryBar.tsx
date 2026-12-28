import { deliveryRates, freeDeliveryFrom, type PublicDeliveryZone, t } from "@shoppilot/shared";
import { formatMoney, useAnswer, useStoreStatus } from "../../lib/storefront";
import { LineIcon } from "../LineIcon";
import { Say } from "../Say";

/** How far the bag is from free delivery. Says nothing when that is not the same for every city. */
export function FreeDeliveryBar({ subtotal }: { subtotal: number }) {
  const { settings } = useStoreStatus() as { settings: { deliveryFee?: number; freeDeliveryThreshold?: number } };
  const zones = useAnswer<{ zones?: PublicDeliveryZone[] }>("/api/shipping/zones/active")?.zones;
  const from = zones && settings.deliveryFee !== undefined ? freeDeliveryFrom(deliveryRates(settings, zones)) : 0;
  if (!from) return null;
  const isFree = subtotal >= from;

  return (
    <div role="status" className="text-sm leading-5 text-slate-800">
      <p className="flex items-center gap-2">
        <LineIcon name={isFree ? "check" : "truck"} className="h-5 w-5 shrink-0" />
        {isFree ? t("Your delivery is free.") : <span><Say text="Add {amount} more for free delivery." parts={{ amount: <span className="font-medium text-slate-950">{formatMoney(from - subtotal)}</span> }} /></span>}
      </p>
      <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-brand-ink transition-[width] duration-500" style={{ width: `${Math.min(100, Math.round((subtotal / from) * 100))}%` }} />
      </div>
    </div>
  );
}
