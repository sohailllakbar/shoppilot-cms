"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminLayout } from "../../../components/AdminLayout";
import { useAdminToast } from "../../../components/AdminToast";
import { ask, type Question } from "../../../components/AskWindow";
import { AuthGuard } from "../../../components/AuthGuard";
import { FormSection } from "../../../components/formParts";
import { LevelChoice } from "../../../components/LevelChoice";
import { ListPage, ListState, PageHead, primaryButton } from "../../../components/listParts";
import { Numbers } from "../../../components/Numbers";
import { SignInDetails } from "../../../components/SignInDetails";
import { Input, RowButton, Select } from "../../../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../../../lib/api";
import { levelName, type Level } from "../../../lib/levels";
import { addressOfStore } from "../../../lib/storefront";
import { refreshData, useData } from "../../../lib/useData";
import { openAsOwner } from "../../openAsOwner";
import { day, money, planName, statusText } from "../../storeText";
import { downloadCopy } from "../shopCopy";
import type { ResetPasswordResponse, StoreAdminResponse, StoreOverviewAdmin, StoreOverviewResponse, StorePlan } from "../../types";

const linkButton = "inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900";

export default function ClientStorePage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <ClientStore />
      </AdminLayout>
    </AuthGuard>
  );
}

function ClientStore() {
  const { id } = useParams<{ id: string }>();
  const { data, error, mutate } = useData<StoreOverviewResponse>(`/api/stores/${id}`);
  const shop = data?.store._id === id ? data : null;
  const state = shop ? statusText[shop.store.status] : null;
  return (
    <ListPage isNarrow>
      <PageHead title={shop?.store.name ?? "Shop"} back={["Client stores", "/platform/stores"]}>{shop && state ? <><span className={`font-semibold ${state.className}`}>{state.name}</span>, since {day(shop.store.createdAt)}</> : null}</PageHead>
      <ListState error={error} problem="This shop could not load. Please try again." onRetry={() => void mutate()} isLoading={!shop} isEmpty={false} empty={null}>
        {shop ? <Shop key={shop.store._id} shop={shop} reload={() => mutate()} /> : null}
      </ListState>
    </ListPage>
  );
}

type SignIn = { name: string; email: string; password: string; emailed: boolean };

function Shop({ shop: { store, overview, admins, planUsage }, reload }: { shop: StoreOverviewResponse; reload: () => Promise<unknown> }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [form, setForm] = useState({ name: store.name, plan: store.plan as StorePlan });
  const [isBusy, setIsBusy] = useState(false);
  const [signIn, setSignIn] = useState<SignIn | null>(null);
  const address = addressOfStore(store.slug);
  const isOpen = store.status === "active";
  const isChanged = form.name.trim() !== store.name || form.plan !== store.plan;

  /** Every button here does one thing, and only one at a time. */
  const act = async (task: () => Promise<unknown>, problem: string) => {
    setIsBusy(true);
    try {
      await task();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, problem));
    } finally {
      setIsBusy(false);
    }
  };

  const change = async (body: Record<string, unknown>, done: string) => {
    await apiFetch(`/api/stores/${store._id}`, { method: "PATCH", body: JSON.stringify(body) });
    toast.success(done);
    void refreshData("/api/stores?");
    void refreshData("/api/stores/overview");
    await reload();
  };

  const saveDetails = (event: FormEvent) => {
    event.preventDefault();
    if (form.name.trim().length < 2) return toast.error("Give the shop a name.");
    void act(() => change({ name: form.name.trim(), plan: form.plan }, "Saved."), "This could not be saved. Please try again.");
  };

  const switchShop = async () => {
    const question: Question = isOpen
      ? { title: `Switch off “${store.name}”?`, text: "Its website closes and all its people are signed out. Nobody can sign in until you switch it on again. Nothing is deleted.", yes: "Switch off", danger: true }
      : { title: `Switch on “${store.name}”?`, text: "Its people can sign in and its website opens for shoppers at once.", yes: "Switch on" };
    if (await ask(question)) void act(() => change({ status: isOpen ? "suspended" : "active" }, isOpen ? "The shop is off." : "The shop is on."), "This could not be changed. Please try again.");
  };

  const open = (admin: StoreOverviewAdmin) => void act(async () => { if (await openAsOwner(store, admin)) router.push("/dashboard"); }, "The admin of this shop could not open. Please try again.");

  const newPassword = async (admin: StoreOverviewAdmin) => {
    if (!(await ask({ title: `New password for ${admin.name}?`, text: "The old password stops working at once, and you see a new one to give them.", yes: "Make a new password", danger: true }))) return;
    void act(async () => {
      const { data } = await apiFetch<ResetPasswordResponse>(`/api/stores/${store._id}/admins/${admin._id}/reset-password`, { method: "PATCH" });
      if (data) setSignIn({ name: admin.name, email: admin.email, password: data.newPassword, emailed: data.emailed });
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, "The password could not be changed. Please try again.");
  };

  const helpWithPhone = async (admin: StoreOverviewAdmin) => {
    if (!(await ask({ title: `Has ${admin.name} lost their phone?`, text: "Then their password alone is enough to sign in, until they set up a new phone. All their devices are signed out now. First make sure that it is really them who asks: call them.", yes: "Let them in without a code", danger: true }))) return;
    void act(async () => {
      await apiFetch(`/api/stores/${store._id}/admins/${admin._id}/second-step`, { method: "DELETE" });
      await reload();
      toast.success(`${admin.name} can sign in with only the password now.`);
    }, "This could not be changed. Please try again.");
  };

  return (
    <div className="space-y-6">
      {signIn ? <SignInDetails key={signIn.password} {...signIn} onClose={() => setSignIn(null)} /> : null}

      <div className="flex flex-wrap gap-2">
        {isOpen && address ? <a href={address} target="_blank" rel="noopener noreferrer" className={linkButton}>See the shop</a> : null}
        <Link href={`/platform/audit-log?storeId=${store._id}`} className={linkButton}>What was done here</Link>
        <RowButton disabled={isBusy} onClick={() => void act(async () => { await downloadCopy(store); toast.success("The copy is in your downloads. Keep it where only you can open it."); }, "The copy could not be made. Please try again.")}>{isBusy ? "One moment…" : "Take a copy"}</RowButton>
        <RowButton danger={isOpen} disabled={isBusy} onClick={() => void switchShop()}>{isOpen ? "Switch off" : "Switch on"}</RowButton>
      </div>

      {store.ownAddress ? (
        <p className="text-sm leading-6 text-zinc-300">
          <span className="font-semibold text-strong">{store.ownAddress.name}</span>{" "}
          {store.ownAddress.liveSince ? "is open, and the old address leads there." : store.ownAddress.provenAt ? "belongs to this shop, but does not open safely yet. Does your host not make certificates by itself? Then add this name there." : "was written down by the owner, who still has to set it up."}
        </p>
      ) : null}

      <section aria-label="In numbers" className="overflow-hidden rounded-3xl border border-zinc-800">
        <Numbers items={[["Sales", money(overview.currencySymbol, overview.orderSummary.deliveredRevenue)], ["On the way", money(overview.currencySymbol, overview.orderSummary.openOrderValue)], ["Orders", overview.orderSummary.totalOrders], ["Customers", overview.customerCount]]} />
      </section>

      <form onSubmit={saveDetails}>
        <FormSection title="Name and plan">
          <Input label="Name" value={form.name} onChange={(name) => setForm((now) => ({ ...now, name }))} />
          <Select label="Plan" value={form.plan} onChange={(plan) => setForm((now) => ({ ...now, plan: plan as StorePlan }))} options={(Object.entries(planName) as Array<[string, string]>)} />
          <ul className="space-y-1 text-sm leading-6">
            <Used name="products" {...planUsage.products} />
            <Used name="people who can sign in" {...planUsage.staffAccounts} />
          </ul>
          <button type="submit" disabled={isBusy || !isChanged} className={`${primaryButton} disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500`}>Save</button>
        </FormSection>
      </form>

      <FormSection title="People who can sign in">
        <ul className="divide-y divide-zinc-800">
          {admins.map((admin) => (
            <li key={admin._id} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 basis-60 text-sm leading-6">
                <p className="break-words text-base font-semibold text-strong">{admin.name}</p>
                <p className="break-all text-zinc-400">{admin.email}</p>
                <p className="text-zinc-400">{admin.isActive ? levelName(admin.staffTier) : <span className="text-amber-300">Switched off</span>}, {admin.lastLoginAt ? `last signed in on ${day(admin.lastLoginAt)}` : "has not signed in yet"}{admin.secondStepSince ? ", with a code from the phone" : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <RowButton disabled={isBusy || !admin.isActive || !isOpen} onClick={() => open(admin)}>Open as {admin.name.split(" ")[0]}</RowButton>
                <RowButton disabled={isBusy} onClick={() => void newPassword(admin)}>New password</RowButton>
                {admin.secondStepSince ? <RowButton disabled={isBusy} onClick={() => void helpWithPhone(admin)}>Lost their phone</RowButton> : null}
              </div>
            </li>
          ))}
          {admins.length ? null : <li className="py-2 text-sm text-zinc-400">Nobody yet.</li>}
        </ul>
        {isOpen ? null : <p className="text-sm leading-6 text-zinc-400">You can open the admin of this shop when it is switched on.</p>}
      </FormSection>

      <AddPerson
        storeId={store._id}
        onAdded={(added) => {
          setSignIn(added);
          window.scrollTo({ top: 0, behavior: "smooth" });
          void reload();
        }}
      />
      <DeleteShop storeId={store._id} slug={store.slug} name={store.name} />
    </div>
  );
}

/** How much of the plan is used. */
function Used({ name, used, limit }: { name: string; used: number; limit: number | null }) {
  const isFull = limit !== null && used >= limit;
  return <li className={isFull ? "text-amber-300" : "text-zinc-400"}>{limit === null ? `${used} ${name}, as many as they want` : `${used} of ${limit} ${name}`}{isFull ? ". A bigger plan makes room for more." : ""}</li>;
}

function AddPerson({ storeId, onAdded }: { storeId: string; onAdded: (signIn: SignIn) => void }) {
  const [form, setForm] = useState<{ name: string; email: string; password: string; staffTier: Level } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  if (!form) return <RowButton onClick={() => setForm({ name: "", email: "", password: "", staffTier: "owner" })}>Add a person</RowButton>;

  const change = (patch: Partial<typeof form>) => {
    setForm({ ...form, ...patch });
    setError("");
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const person = { ...form, name: form.name.trim(), email: form.email.trim() };
    if (person.name.length < 2) return setError("Write the name of this person.");
    if (!/^\S+@\S+\.\S+$/.test(person.email)) return setError("Write the email of this person. They sign in with it.");
    if (person.password.length < 8) return setError("The password needs at least 8 letters or numbers.");
    setIsBusy(true);
    try {
      const { data } = await apiFetch<StoreAdminResponse>(`/api/stores/${storeId}/admins`, { method: "POST", body: JSON.stringify(person) });
      setForm(null);
      onAdded({ name: person.name, email: person.email, password: person.password, emailed: data?.emailed ?? false });
    } catch (cause) {
      setError(getApiErrorMessage(cause, "This person could not be added. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={(event) => void submit(event)}>
      <FormSection title="Add a person">
        <Input label="Name" autoComplete="off" value={form.name} onChange={(name) => change({ name })} />
        <Input type="email" label="Email" autoComplete="off" hint="They sign in with it." value={form.email} onChange={(email) => change({ email })} />
        <Input type="password" label="First password" autoComplete="new-password" hint="At least 8 letters or numbers. They can change it later." value={form.password} onChange={(password) => change({ password })} />
        <LevelChoice name="new-level" value={form.staffTier} onChange={(staffTier) => change({ staffTier })} />
        {error ? <p role="alert" className="text-sm font-semibold text-red-300">{error}</p> : null}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={isBusy} className={primaryButton}>{isBusy ? "Adding…" : "Add this person"}</button>
          <RowButton onClick={() => setForm(null)}>Cancel</RowButton>
        </div>
      </FormSection>
    </form>
  );
}

/** Asks for the web address, because nothing brings a deleted shop back. */
function DeleteShop({ storeId, slug, name }: { storeId: string; slug: string; name: string }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [typed, setTyped] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const remove = async (event: FormEvent) => {
    event.preventDefault();
    if (typed.trim() !== slug) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/stores/${storeId}`, { method: "DELETE", body: JSON.stringify({ confirmSlug: slug }) });
      void refreshData("/api/stores?");
      void refreshData("/api/stores/overview");
      toast.success(`“${name}” was deleted.`);
      router.replace("/platform/stores");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The shop could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  return (
    <details className="rounded-3xl border border-red-900/60 bg-zinc-950">
      <summary className="flex min-h-14 cursor-pointer items-center px-4 text-base font-semibold text-red-300 sm:px-6">Delete this shop</summary>
      <form onSubmit={(event) => void remove(event)} className="space-y-4 px-4 pb-6 sm:px-6">
        <p className="text-sm leading-6 text-zinc-300">Everything goes with it: products, orders, customers, pages and the sign-ins of its people. Please press “Take a copy” above first: only with that file can you bring it back. If you only want to close the shop, switch it off.</p>
        <Input label={`Write “${slug}” to go on`} autoComplete="off" value={typed} onChange={setTyped} />
        <button type="submit" disabled={isBusy || typed.trim() !== slug} className="min-h-12 rounded-xl bg-red-600 px-6 text-sm font-semibold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">{isBusy ? "Deleting…" : "Delete for ever"}</button>
      </form>
    </details>
  );
}
