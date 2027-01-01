import { inSentence, say } from "@shoppilot/shared";
import { Area, Input, Select } from "../../components/simpleForm";
import { type AddressForm, type Draft, type Field, isAnswered } from "./byHand";

type WhereProps = { form: AddressForm; draft: Draft; /** All that the shop sends to, its own first. */ countries?: string[]; /** Cities with a price of their own. */ cities?: string[]; problemOf: (field: Field) => string | undefined; onChange: (changes: Partial<Draft>) => void };

/** Where the parcel goes: the fields that an address has in the country of the parcel, in the order of that country. */
export function Where({ form, draft, countries = [], cities = [], problemOf, onChange }: WhereProps) {
  const { city, region, postcode, code } = form;
  const labelOf = ({ label, isRequired }: { label: string; isRequired: boolean }) => (isRequired ? label : `${label} (optional)`);

  const cityField = city ? (
    <div key="city" data-field="city">
      <Input label={city} list={cities.map((name) => name.replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase()))} autoComplete="off" value={draft.city} onChange={(next) => onChange({ city: next })} problem={problemOf("city")} />
    </div>
  ) : null;
  const regionField = region ? (
    <div key="region" data-field="region">
      {region.choices ? (
        <Select label={labelOf(region)} value={isAnswered(region, draft.region) ? draft.region : ""} onChange={(next) => onChange({ region: next })} options={[["", "Choose"], ...region.choices]} problem={problemOf("region")} />
      ) : (
        <Input label={labelOf(region)} autoComplete="off" value={draft.region} onChange={(next) => onChange({ region: next })} hint={region.hint} problem={problemOf("region")} />
      )}
    </div>
  ) : null;
  const postcodeField = postcode ? (
    <div key="postcode" data-field="postcode">
      <Input label={labelOf(postcode)} autoComplete="off" placeholder={postcode.example} value={draft.postcode} onChange={(next) => onChange({ postcode: next.slice(0, 20) })} problem={problemOf("postcode")} />
    </div>
  ) : null;
  const parts = (form.isPostcodeFirst ? [postcodeField, cityField, regionField] : [cityField, regionField, postcodeField]).filter((field) => field !== null);

  const isSentTo = !draft.country || !countries.length || countries.includes(draft.country);

  return (
    <>
      {countries.length > 1 || !isSentTo ? (
        <div data-field="country">
          <Select label="Country" value={isSentTo ? draft.country || countries[0]! : ""} onChange={(country) => onChange({ country, region: "", postcode: "", addressCode: "" })} options={[...(isSentTo ? [] : [["", "Choose"] as [string, string]]), ...countries.map((country): [string, string] => [country, country])]} problem={problemOf("country")} hint={isSentTo ? undefined : say`The last parcel went to ${inSentence(draft.country)}. You do not send there now.`} />
        </div>
      ) : null}
      <div data-field="address">
        <Area label={form.street} rows={2} value={draft.address} onChange={(address) => onChange({ address })} />
        {problemOf("address") ? <p className="mt-1.5 text-sm leading-6 text-red-300">{problemOf("address")}</p> : null}
      </div>
      {code ? (
        <div data-field="addressCode">
          <Input label={labelOf(code)} autoComplete="off" placeholder={code.example} value={draft.addressCode} onChange={(next) => onChange({ addressCode: next.slice(0, 20) })} hint={code.hint} problem={problemOf("addressCode")} />
        </div>
      ) : null}
      {parts.length ? <div className={`grid items-start gap-4 ${parts.length > 1 ? "sm:grid-cols-2" : ""} ${parts.length === 3 ? (form.isPostcodeFirst ? "sm:[&>*:last-child]:col-span-2" : "sm:[&>*:first-child]:col-span-2") : ""}`}>{parts}</div> : null}
    </>
  );
}
