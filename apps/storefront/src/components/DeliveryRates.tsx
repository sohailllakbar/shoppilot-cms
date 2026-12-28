import { t, type DeliveryRate } from "@shoppilot/shared";
import { formatMoney } from "../lib/storefront";

const price = (rate: DeliveryRate, currency: string) =>
  rate.fee === 0 ? t("Free") : rate.freeFrom > 0 ? t("{fee}, free on orders of {amount} or more", { fee: formatMoney(rate.fee, currency), amount: formatMoney(rate.freeFrom, currency) }) : formatMoney(rate.fee, currency);

/** What delivery costs in each city, the same as checkout will charge. */
export function DeliveryRates({ rates, currency }: { rates: DeliveryRate[]; currency: string }) {
  const [only] = rates;
  if (!only) return null;
  if (rates.length === 1) return <p>{t("Delivery")}: <strong className="font-medium text-slate-950">{price(only, currency)}</strong>.</p>;

  return (
    <dl className="divide-y divide-slate-200 border-y border-slate-200">
      {rates.map((rate) => (
        <div key={rate.cities.join() || "others"} className="py-3">
          <dt className="font-medium text-slate-950">{rate.cities.join(", ") || t("All other cities")}</dt>
          <dd>{price(rate, currency)}</dd>
          {rate.days ? <dd>{t("Arrives in {days}", { days: rate.days })}</dd> : null}
          {!rate.cashOnDelivery ? <dd>{t("No cash on delivery")}</dd> : null}
        </div>
      ))}
    </dl>
  );
}
