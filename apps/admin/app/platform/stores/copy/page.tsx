"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { AuthGuard } from "../../../components/AuthGuard";
import { FormPage, FormSection } from "../../../components/formParts";
import { primaryButton, Problem } from "../../../components/listParts";
import { Input } from "../../../components/simpleForm";
import { getApiErrorMessage } from "../../../lib/api";
import { addressOfStore } from "../../../lib/storefront";
import { refreshData } from "../../../lib/useData";
import { useLeaveWarning } from "../../../lib/useLeaveWarning";
import { day } from "../../storeText";
import { addressOf, toAddress } from "../new/wish";
import { openCopy, readCopyHead, type CopyHead, type OpenedCopy } from "../shopCopy";

export default function OpenCopyPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <OpenCopy />
      </AdminLayout>
    </AuthGuard>
  );
}

const number = new Intl.NumberFormat("en-GB");
const amount = (count: number | undefined, one: string, more = `${one}s`) => `${number.format(count ?? 0)} ${count === 1 ? one : more}`;
const choices: Array<[withLife: boolean, title: string, text: string]> = [
  [true, "Everything", "To bring a shop back, or to move it to this server. With its orders, its customers and the people who run it."],
  [false, "Only the shop, for another client", "The design, products, pages and settings. Without orders, customers and people, and without the logo, the phone and the bank accounts of the old owner. It stays closed for orders at first."]
];

function OpenCopy() {
  const [file, setFile] = useState<File | null>(null);
  const [head, setHead] = useState<CopyHead | null>(null);
  const [wish, setWish] = useState({ name: "", slug: "", withLife: true });
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [opened, setOpened] = useState<OpenedCopy | null>(null);
  useLeaveWarning(isBusy);

  const choose = async (next: File) => {
    setError("");
    setOpened(null);
    const found = await readCopyHead(next);
    setFile(found ? next : null);
    setHead(found);
    if (found) setWish((now) => ({ ...now, name: found.store.name, slug: found.store.slug }));
    else setError("This file is not a copy of a shop. Its name ends with .shoppilot.");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const slug = addressOf(wish.slug);
    const problem = wish.name.trim().length < 2 ? "Give the shop a name." : slug.length < 2 ? "Give the shop a web address." : "";
    setError(problem);
    if (problem || !file) return;
    setIsBusy(true);
    try {
      setOpened(await openCopy(file, { ...wish, name: wish.name.trim(), slug }));
      void refreshData("/api/stores");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (cause) {
      setError(getApiErrorMessage(cause, "The copy could not be opened. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const address = addressOfStore(addressOf(wish.slug) || "your-shop", "")?.replace(/^https?:\/\//, "");
  return (
    <FormPage title="Open a copy" back={["Client stores", "/platform/stores"]} text="A copy is a file that you downloaded on the page of a shop.">
      {opened ? (
        <Done opened={opened} withLife={wish.withLife} />
      ) : (
        <form onSubmit={(event) => void submit(event)} noValidate className="space-y-6">
          <FormSection title="The file">
            <label className={`inline-flex min-h-12 cursor-pointer items-center rounded-xl px-5 text-sm font-semibold transition focus-within:ring-2 focus-within:ring-emerald-300 ${file ? "border border-zinc-700 text-zinc-200 hover:border-zinc-500" : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"}`}>
              {file ? "Choose another file" : "Choose the file"}
              <input
                type="file"
                accept=".shoppilot"
                disabled={isBusy}
                className="sr-only"
                onChange={(event) => {
                  const next = event.target.files?.[0];
                  event.target.value = "";
                  if (next) void choose(next);
                }}
              />
            </label>
            {head ? (
              <div className="text-sm leading-6 text-zinc-400">
                <p className="break-words text-base font-semibold text-strong">{head.store.name}</p>
                <p>As it was on {day(head.madeAt)}</p>
                <p>{amount(head.counts.Product, "product")}, {amount(head.counts.Order, "order")}, {amount(head.counts.Page, "page")}</p>
              </div>
            ) : null}
          </FormSection>
          {head ? (
            <>
              <FormSection title="What do you want to open?">
                <fieldset className="space-y-3">
                  <legend className="sr-only">What do you want to open?</legend>
                  {choices.map(([withLife, title, text]) => (
                    <label key={title} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 transition focus-within:ring-2 focus-within:ring-emerald-400 ${wish.withLife === withLife ? "border-emerald-500 bg-emerald-500/5" : "border-zinc-800 hover:border-zinc-600"}`}>
                      <input type="radio" name="what" checked={wish.withLife === withLife} onChange={() => setWish((now) => ({ ...now, withLife }))} className="mt-1 h-5 w-5 shrink-0 accent-emerald-500" />
                      <span className="min-w-0 text-sm leading-6"><span className="block text-base font-semibold text-strong">{title}</span><span className="text-zinc-400">{text}</span></span>
                    </label>
                  ))}
                </fieldset>
              </FormSection>
              <FormSection title="Name and address">
                <Input label="Name" value={wish.name} onChange={(name) => setWish((now) => ({ ...now, name }))} />
                <Input label="Web address" value={wish.slug} hint={`${address ? `Shoppers type ${address}. ` : ""}It cannot be changed later. While the old shop is still there, the copy needs another one.`} onChange={(text) => setWish((now) => ({ ...now, slug: toAddress(text) }))} />
              </FormSection>
            </>
          ) : null}
          {error ? <Problem>{error}</Problem> : null}
          {head ? <button type="submit" disabled={isBusy} className={`${primaryButton} w-full disabled:opacity-60 sm:w-auto`}>{isBusy ? "Opening… please keep this page open" : "Open this copy"}</button> : null}
        </form>
      )}
    </FormPage>
  );
}

function Done({ opened: { store, counts, leftOut, withoutPassword }, withLife }: { opened: OpenedCopy; withLife: boolean }) {
  const notes = [
    ...(leftOut.length ? [`Left out, because they already sign in to another shop here: ${leftOut.join(", ")}. Add somebody else on the page of the shop.`] : []),
    ...(withoutPassword ? [`${amount(withoutPassword, "person", "people")} came from another server, so their old passwords do not work here. Make new passwords for the team on the page of the shop. Customers press “Forgot your password?” in the store.`] : []),
    ...(withLife ? [] : ["Nobody runs this shop yet. Add its owner on the page of the shop.", "Look through the pages and the questions: a text can still name the old shop.", "Shoppers can look around, and order when the owner opens the shop in the settings."])
  ];
  return (
    <FormSection title={`“${store.name}” is open`}>
      <p className="text-sm leading-6 text-zinc-300">{amount(counts.Product, "product")}{withLife ? `, ${amount(counts.Order, "order")} and ${amount(counts.User, "person", "people")} are there.` : " are there."}</p>
      {notes.length ? <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-zinc-300">{notes.map((note) => <li key={note} className="break-words">{note}</li>)}</ul> : null}
      <Link href={`/platform/stores/${store._id}`} className={`${primaryButton} w-full sm:w-auto`}>Go to the shop</Link>
    </FormSection>
  );
}
