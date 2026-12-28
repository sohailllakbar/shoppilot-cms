"use client";

import { ExternalLink } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { FormPage, FormSection } from "../components/formParts";
import { Loading, primaryButton, Problem } from "../components/listParts";
import { Input, RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { useData } from "../lib/useData";
import { when } from "../orders/steps";
import { stateText, withoutProtocol, type AddressResponse, type OwnAddress } from "./addressText";
import { Lines } from "./Lines";

const path = "/api/own-address";

export default function WebAddressPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <WebAddress />
      </AdminLayout>
    </AuthGuard>
  );
}

function WebAddress() {
  const toast = useAdminToast();
  // The server looks by itself, so the page may change while somebody waits.
  const { data, error, mutate } = useData<AddressResponse>(path, 60);
  const [busy, setBusy] = useState<"" | "save" | "look" | "remove">("");
  const [isChanging, setIsChanging] = useState(false);

  const run = async (what: typeof busy, request: { path?: string; method: string; body?: string }, sayDone: (next: AddressResponse) => void) => {
    setBusy(what);
    try {
      const next = (await apiFetch<AddressResponse>(request.path ?? path, request)).data!;
      await mutate(next, { revalidate: false });
      setIsChanging(false);
      sayDone(next);
      return true;
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This did not work. Please try again."));
      return false;
    } finally {
      setBusy("");
    }
  };

  const save = (name: string) => run("save", { method: "PUT", body: JSON.stringify({ name }) }, () => undefined);
  const lookNow = () =>
    run("look", { path: `${path}/check`, method: "POST" }, ({ own }) => {
      if (own?.state === "open") toast.success(`${own.name} is open.`);
      else if (own) toast.info(stateText(own).title);
    });
  const remove = async (own: OwnAddress) => {
    const isOpen = Boolean(own.openSince);
    const yes = await ask({
      title: `Stop using ${own.name}?`,
      text: isOpen ? `Your shop is then only at ${withoutProtocol(data!.oldUrl)}. Links to ${own.name} stop working at once, also the ones that you shared.` : "You can write it down again later.",
      yes: "Stop using it",
      no: "Keep it",
      danger: isOpen
    });
    if (yes) await run("remove", { method: "DELETE" }, () => toast.success("Done. Your shop is at its old address."));
  };

  if (!data) {
    return (
      <FormPage title="Web address">
        {error ? <div className="space-y-3"><Problem>{getApiErrorMessage(error, "This could not be loaded. Please try again.")}</Problem><RowButton onClick={() => void mutate()}>Try again</RowButton></div> : <Loading />}
      </FormPage>
    );
  }

  const { own, canHave, url } = data;
  const about = own ? stateText(own) : null;
  // The shop can be open at one of its two names, while the line for the other one is still missing.
  const missing = own?.lines.filter(({ state }) => state !== "right") ?? [];
  const leadThere = [missing.length ? null : own?.other, withoutProtocol(data.oldUrl)].filter(Boolean);
  return (
    <FormPage title="Web address" text="What people type to find your shop.">
      <FormSection title="Your shop is at">
        <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 max-w-full items-center gap-2 text-xl font-semibold text-strong underline decoration-zinc-600 underline-offset-8 transition hover:decoration-emerald-400 sm:text-2xl">
          <span className="min-w-0 break-all">{withoutProtocol(url)}</span>
          <ExternalLink aria-hidden="true" className="h-5 w-5 shrink-0 text-zinc-400" />
        </a>
        {own?.openSince ? <p className="text-sm leading-6 text-zinc-400">{leadThere.join(" and ")} {leadThere.length > 1 ? "lead" : "leads"} there too, so no old link is lost.</p> : null}
      </FormSection>

      {!canHave ? (
        <FormSection title="A name of its own">
          <p className="text-sm leading-6 text-zinc-300">A shop can also have its own name, such as noor.pk. This website is not ready for that yet. The person who runs it finds the steps in the guide “Going live”.</p>
        </FormSection>
      ) : own && about && !isChanging ? (
        <FormSection title={about.title}>
          <p role="status" className={`-mt-3 text-sm leading-6 ${own.state === "open" ? "text-zinc-400" : "text-zinc-300"}`}>{about.text}</p>
          {own.state !== "open" ? <Lines lines={own.lines} bought={own.bought} isNew={!own.checkedAt} /> : missing.length ? (
            <>
              <p className="text-sm leading-6 text-amber-300">{own.other} does not lead there yet. Some people type it, so write this too:</p>
              <Lines lines={missing} bought={own.bought} isNew={false} />
            </>
          ) : null}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {own.state === "open" && !missing.length ? null : <button type="button" disabled={Boolean(busy)} onClick={() => void lookNow()} className={`${primaryButton} w-full disabled:opacity-60 sm:w-auto`}>{busy === "look" ? "Looking… this takes some seconds" : own.checkedAt ? "Look again" : "Done, look now"}</button>}
            {own.checkedAt ? <span className="text-sm text-zinc-400">Last look: {when(own.checkedAt)}</span> : null}
          </div>
          <div className="flex flex-wrap gap-2 border-t border-zinc-800 pt-5">
            <RowButton disabled={Boolean(busy)} onClick={() => setIsChanging(true)}>Use another name</RowButton>
            <RowButton danger disabled={Boolean(busy)} onClick={() => void remove(own)}>{`Stop using ${own.name}`}</RowButton>
          </div>
        </FormSection>
      ) : (
        <NameForm now={own} isBusy={busy === "save"} onSave={save} onBack={own ? () => setIsChanging(false) : undefined} />
      )}
    </FormPage>
  );
}

function NameForm({ now, isBusy, onSave, onBack }: { now: OwnAddress | null; isBusy: boolean; onSave: (name: string) => Promise<boolean>; onBack?: () => void }) {
  const [name, setName] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    if (now?.openSince && !(await ask({ title: `Leave ${now.name}?`, text: `Links to ${now.name} stop working at once. Your shop is at its old address until the new name is ready.`, yes: "Go on", no: "Stay", danger: true }))) return;
    await onSave(name);
  };
  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <FormSection title="Use your own name" text="You have bought a name, such as noor.pk? Then your shop can be there.">
        <Input label="The name that you bought" value={name} placeholder="noor.pk" autoComplete="off" onChange={setName} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={isBusy || !name.trim()} className={`${primaryButton} w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`}>{isBusy ? "One moment…" : "Go on"}</button>
          {onBack ? <RowButton onClick={onBack}>Back</RowButton> : null}
        </div>
        <p className="text-sm leading-6 text-zinc-400">You do not have one? Companies that sell “domains” have them, for a small amount each year. Buy it with your own email address, not with that of a helper. Then it always stays yours.</p>
      </FormSection>
    </form>
  );
}
