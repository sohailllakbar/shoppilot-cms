import type { DeliveryRate } from "@shoppilot/shared";
import { formatMoney } from "../lib/storefront";

const price = (rate: DeliveryRate, currency: string) =>
  rate.fee === 0 ? "Free" : `${formatMoney(rate.fee, currency)}${rate.freeFrom > 0 ? `, free on orders of ${formatMoney(rate.freeFrom, currency)} or more` : ""}`;

/** What delivery costs in each city, the same as checkout will charge. */
export function DeliveryRates({ rates, currency }: { rates: DeliveryRate[]; currency: string }) {
  const [only] = rates;
  if (!only) return null;
  if (rates.length === 1) return <p>Delivery: <strong className="font-semibold text-slate-950">{price(only, currency)}</strong>.</p>;

  return (
    <dl className="divide-y divide-slate-200 border-y border-slate-200">
      {rates.map((rate) => (
        <div key={rate.cities.join() || "others"} className="py-3">
          <dt className="font-semibold text-slate-950">{rate.cities.join(", ") || "All other cities"}</dt>
          <dd>{price(rate, currency)}</dd>
          {rate.days ? <dd>Arrives in {rate.days}</dd> : null}
          {!rate.cashOnDelivery ? <dd>No cash on delivery</dd> : null}
        </div>
      ))}
    </dl>
  );
}
