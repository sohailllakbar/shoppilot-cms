import { shownCountries, t } from "@shoppilot/shared";
import { type AddressField, type AddressForm, type AddressValues, isSentTo } from "../lib/address";
import { SelectField, TextField } from "./TextField";

type AddressFieldsProps = {
  form: AddressForm;
  value: AddressValues;
  onChange: (change: Partial<AddressValues>) => void;
  /** All that the shop sends to, its own first. With one there is nothing to choose. */
  countries?: string[];
  /** The fields on the page are still those of the country before. */
  isWaiting?: boolean;
  /** Offered while the city is typed. */
  cities?: string[];
  /** What the API found wrong, under the names of the fields. */
  problems?: Record<string, string>;
};

/** The fields that an address has in this country, in the order in which people write them there. */
export function AddressFields({ form, value, onChange, countries = [], isWaiting = false, cities = [], problems = {} }: AddressFieldsProps) {
  const isKnown = isSentTo(countries, value.country);
  const labelOf = ({ label, isRequired }: AddressField) => (isRequired ? t(label) : t("{label} (optional)", { label: t(label) }));
  const { city, region, postcode, code } = form;

  const cityField = city ? (
    <TextField key="city" label={t(city)} autoComplete="address-level2" value={value.city} onChange={(next) => onChange({ city: next })} suggestions={cities.map((name) => name.replace(/(^|\s)\S/g, (letter) => letter.toUpperCase()))} problem={problems.city} required />
  ) : null;
  const regionField = !region ? null : region.choices ? (
    <SelectField key="region" label={labelOf(region)} autoComplete="address-level1" value={region.choices.some(([kept]) => kept === value.region) ? value.region : ""} onChange={(next) => onChange({ region: next })} options={region.choices.map(([kept, shown]) => [kept, t(shown)] as const)} placeholder={t("Choose")} required={region.isRequired} problem={problems.region} />
  ) : (
    <TextField key="region" label={labelOf(region)} autoComplete="address-level1" value={value.region} onChange={(next) => onChange({ region: next })} hint={region.hint ? t(region.hint) : ""} required={region.isRequired} problem={problems.region} />
  );
  const postcodeField = postcode ? (
    <TextField key="postcode" label={labelOf(postcode)} autoComplete="postal-code" inputMode={/^\d+$/.test(postcode.example ?? "") ? "numeric" : undefined} maxLength={20} value={value.postcode} onChange={(next) => onChange({ postcode: next })} hint={postcode.hint ? t(postcode.hint) : ""} required={postcode.isRequired} problem={problems.postcode} />
  ) : null;

  const parts = (form.isPostcodeFirst ? [postcodeField, cityField, regionField] : [cityField, regionField, postcodeField]).filter((field) => field !== null);
  // Two stand side by side. Of three, the one that belongs to nobody gets a line of its own.
  const alone = parts.length === 2 ? -1 : form.isPostcodeFirst ? 2 : 0;
  // "Postcode (optional)" does not fit into half a phone.
  const isLong = [region, postcode].some((field) => field && !field.isRequired);

  return (
    <>
      {countries.length > 1 || !isKnown ? (
        // A state or postcode of one country is always wrong in another. The rest may be right.
        <SelectField label={t("Country")} autoComplete="country-name" value={isKnown ? value.country || countries[0]! : ""} onChange={(country) => onChange({ country, region: "", postcode: "", addressCode: "" })} options={[...shownCountries(countries.slice(0, 1)), ...shownCountries(countries.slice(1))]} placeholder={isKnown ? undefined : t("Choose")} required problem={problems.country} />
      ) : null}
      <div aria-busy={isWaiting} className={`space-y-3 transition-opacity ${isWaiting ? "opacity-50" : ""}`}>
        <TextField label={t(form.street)} autoComplete="street-address" value={value.shippingAddress} onChange={(shippingAddress) => onChange({ shippingAddress })} missing={t("Please enter your address.")} problem={problems.shippingAddress} required />
        {code ? <TextField label={labelOf(code)} value={value.addressCode} onChange={(addressCode) => onChange({ addressCode })} maxLength={20} hint={code.hint ? t(code.hint) : ""} problem={problems.addressCode} /> : null}
        <div className={`grid items-start gap-3 ${isLong ? "sm:grid-cols-2" : "grid-cols-2"}`}>
          {parts.map((field, index) => <div key={field.key} className={index !== alone && parts.length > 1 ? "min-w-0" : isLong ? "sm:col-span-2" : "col-span-2"}>{field}</div>)}
        </div>
      </div>
    </>
  );
}
