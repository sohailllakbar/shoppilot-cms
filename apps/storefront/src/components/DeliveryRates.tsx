import { type AbroadRate, type DeliveryRate, inSentence, knownText, listWords, shownCountries, t, tn } from "@shoppilot/shared";
import { formatMoney } from "../lib/storefront";

const price = (rate: DeliveryRate | AbroadRate, currency: string) =>
  rate.fee === 0 ? t("Free") : rate.freeFrom > 0 ? t("{fee}, free on orders of {amount} or more", { fee: formatMoney(rate.fee, currency), amount: formatMoney(rate.freeFrom, currency) }) : formatMoney(rate.fee, currency);

/** More names than this are folded away. */
const mostNames = 12;

/** What delivery costs in each city and in each other country, the same as checkout will charge. `home`: the country of the shop. */
export function DeliveryRates({ rates, abroad = [], home = "", currency }: { rates: DeliveryRate[]; abroad?: AbroadRate[]; home?: string; currency: string }) {
  const [only] = rates;
  if (!only) return null;
  if (rates.length === 1 && !abroad.length) return <p>{t("Delivery")}: <strong className="font-medium text-slate-950">{price(only, currency)}</strong>.</p>;

  return (
    <dl className="divide-y divide-slate-200 border-y border-slate-200">
      {rates.map((rate) => (
        <div key={rate.cities.join() || "others"} className="py-3">
          <dt className="font-medium text-slate-950">{rate.cities.join(", ") || (!abroad.length || !home ? t("All other cities") : rates.length === 1 ? knownText(home) : t("All other cities in {country}", { country: inSentence(home) }))}</dt>
          <Facts rate={rate} currency={currency} />
        </div>
      ))}
      {abroad.map((rate) => {
        const names = listWords(shownCountries(rate.countries).map(([, shown]) => shown));
        return (
          <div key={rate.countries.join()} className="py-3">
            <dt className="font-medium text-slate-950">
              {rate.countries.length > mostNames ? (
                <details>
                  <summary className="cursor-pointer">{tn(rate.countries.length, "{n} other country", "{n} other countries")}</summary>
                  <span className="mt-1 block text-sm font-normal leading-6">{names}</span>
                </details>
              ) : names}
            </dt>
            <Facts rate={rate} currency={currency} />
          </div>
        );
      })}
    </dl>
  );
}

function Facts({ rate, currency }: { rate: DeliveryRate | AbroadRate; currency: string }) {
  return (
    <>
      <dd>{price(rate, currency)}</dd>
      {rate.days ? <dd>{t("Arrives in {days}", { days: rate.days })}</dd> : null}
      {!rate.cashOnDelivery ? <dd>{t("No cash on delivery")}</dd> : null}
    </>
  );
}
