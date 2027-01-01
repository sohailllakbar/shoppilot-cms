import { t } from "@shoppilot/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AddressFields } from "../../components/AddressFields";
import { LineIcon } from "../../components/LineIcon";
import { Notice, TextField } from "../../components/TextField";
import { type AddressBook, emptyReceiver, isSentTo, readAddresses, type Receiver, receiverOf, removeAddress, saveAddress, type SavedAddress } from "../../lib/address";
import { StorefrontApiError } from "../../lib/storefront";

const mostAddresses = 10;
/** "new", or the id of the one that is being changed. */
type Open = string;

export function Addresses({ name }: { name: string }) {
  const [book, setBook] = useState<AddressBook | null>(null);
  const [open, setOpen] = useState<Open>("");
  const [leaving, setLeaving] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  const work = async (task: () => Promise<AddressBook>) => {
    setIsWorking(true);
    setError("");
    try {
      setBook(await task());
      setLeaving("");
      // The button that was pressed may be gone now.
      heading.current?.focus();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("This did not work. Please try again."));
    } finally {
      setIsWorking(false);
    }
  };
  useEffect(() => {
    void readAddresses().then(setBook).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : t("This did not work. Please try again.")));
  }, []);

  const saved = (next: AddressBook) => {
    setBook(next);
    setOpen("");
    heading.current?.focus();
  };

  return (
    <section aria-labelledby="your-addresses" className="mt-12 sm:mt-16">
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <h2 id="your-addresses" ref={heading} tabIndex={-1} className="heading text-2xl outline-none">{t("Your addresses")}</h2>
        {book?.addresses.length && open !== "new" && book.addresses.length < mostAddresses ? <button type="button" onClick={() => setOpen("new")} className="link-quiet underline">{t("Add an address")}</button> : null}
      </div>
      {error ? <div className="mt-4"><Notice tone="bad">{error}</Notice></div> : null}
      {book ? (
        <div className="mt-5 grid items-start gap-4 md:grid-cols-2">
          {open === "new" ? <AddressCard book={book} start={{ ...emptyReceiver, customerName: name }} onSaved={saved} onClose={() => setOpen("")} /> : null}
          {book.addresses.map((address, index) =>
            open === address.id ? (
              <AddressCard key={address.id} book={book} id={address.id} start={receiverOf(address)} onSaved={saved} onClose={() => setOpen("")} />
            ) : (
              <div key={address.id} className="flex h-full flex-col rounded-box border border-slate-200 px-4 pb-2 pt-4 sm:px-6 sm:pt-5">
                <SavedAddressText address={address} />
                {index === 0 && book.addresses.length > 1 ? <p className="mt-2 text-sm text-slate-600">{t("Filled in for you at the checkout.")}</p> : null}
                <div className="mt-auto flex flex-wrap gap-x-5 pt-2">
                  {leaving === address.id ? (
                    <>
                      <button type="button" disabled={isWorking} onClick={() => void work(() => removeAddress(address.id))} className="link-quiet text-red-700 underline">{t("Yes, take it away")}</button>
                      <button type="button" onClick={() => setLeaving("")} className="link-quiet underline">{t("Keep it")}</button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => setOpen(address.id)} className="link-quiet underline">{t("Change")}</button>
                      <button type="button" onClick={() => setLeaving(address.id)} className="link-quiet underline">{t("Take away")}</button>
                      {index ? <button type="button" disabled={isWorking} onClick={() => void work(() => saveAddress(receiverOf(address), address.id, true))} className="link-quiet underline">{t("Use this one first")}</button> : null}
                    </>
                  )}
                </div>
              </div>
            )
          )}
          {!book.addresses.length && open !== "new" ? (
            <div className="rounded-box border border-slate-200 px-4 py-6 sm:px-6 md:col-span-2">
              <p className="flex gap-3 text-[15px] leading-6 text-slate-600"><LineIcon name="pin" className="h-6 w-6 shrink-0 text-slate-700" />{t("Keep your address here, and the checkout is filled in for you.")}</p>
              <button type="button" onClick={() => setOpen("new")} className="btn btn-outline mt-5">{t("Add an address")}</button>
            </div>
          ) : null}
        </div>
      ) : error ? null : <div aria-hidden="true" className="mt-5 h-36 animate-pulse rounded-box bg-slate-100" />}
    </section>
  );
}

export function SavedAddressText({ address }: { address: SavedAddress }) {
  return (
    <span className="block min-w-0 break-words text-[15px] leading-6">
      <span className="block text-slate-950">{address.name}</span>
      <span className="block text-slate-600">{address.text}</span>
      <span className="block text-slate-600"><bdi dir="ltr">{address.phone}</bdi></span>
    </span>
  );
}

function AddressCard({ book, id = "", start, onSaved, onClose }: { book: AddressBook; id?: string; start: Receiver; onSaved: (book: AddressBook) => void; onClose: () => void }) {
  const [value, setValue] = useState(start);
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [refusals, setRefusals] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const { countries = [] } = book;
  const country = isSentTo(countries, value.country) ? value.country || countries[0] || "" : "";
  const [fields, setFields] = useState(book.form);
  const isWaiting = Boolean(country) && fields.country !== country;
  useEffect(() => {
    if (!isWaiting) return;
    let isLatest = true;
    void readAddresses(country)
      .then((answer) => isLatest && setFields(answer.form))
      .catch((cause: unknown) => isLatest && setError(cause instanceof Error ? cause.message : t("This did not work. Please try again.")));
    return () => {
      isLatest = false;
    };
  }, [country, isWaiting]);
  const change = (part: Partial<Receiver>) => {
    setValue((current) => ({ ...current, ...part }));
    setProblems((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in part))));
  };

  useEffect(() => {
    form.current?.querySelector("input")?.focus();
  }, []);
  useEffect(() => {
    if (refusals) form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [refusals]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    setError("");
    try {
      onSaved(await saveAddress(value, id));
    } catch (cause) {
      const fields = cause instanceof StorefrontApiError ? cause.fields : {};
      setProblems(fields);
      setRefusals((count) => count + 1);
      if (!Object.keys(fields).length) setError(cause instanceof Error ? cause.message : t("This did not work. Please try again."));
      setIsSaving(false);
    }
  };

  return (
    <form ref={form} onSubmit={(event) => void save(event)} className="space-y-3 rounded-box border border-slate-950 p-4 sm:p-6">
      <h3 className="heading pb-1 text-lg">{id ? t("Change this address") : t("A new address")}</h3>
      <TextField label={t("Full name")} autoComplete="name" value={value.customerName} onChange={(customerName) => change({ customerName })} problem={problems.customerName} required />
      <TextField label={t("Phone")} type="tel" autoComplete="tel" value={value.customerPhone} onChange={(customerPhone) => change({ customerPhone })} problem={problems.customerPhone} hint={country && country !== countries[0] ? t("Start it with the country code, such as +44.") : ""} required />
      <AddressFields form={fields} value={value} onChange={change} countries={countries} isWaiting={isWaiting} problems={problems} />
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-2">
        <button disabled={isSaving || isWaiting} className="btn btn-primary">{isSaving ? t("One moment…") : t("Save address")}</button>
        <button type="button" onClick={onClose} className="link-quiet underline">{t("Cancel")}</button>
      </div>
    </form>
  );
}
