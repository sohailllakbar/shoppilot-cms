"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { AuthGuard } from "../components/AuthGuard";
import { Input, RowButton, Select, Toggle } from "../components/simpleForm";
import { DestinationSelect, otherAddress } from "../components/DestinationSelect";
import { useStoreType } from "../lib/useStoreType";
import { apiFetch } from "../lib/api";
import { destinationKey, loadDestinations, sameDestination, tidyAddress, useDeadAddresses, type DestinationGroup } from "../lib/destinations";
import type { SettingsResponse, StoreSettings } from "../settings/types";
import type { NavigationItem, NavigationLinkType, NavigationListResponse, NavigationLocation } from "./types";

/** Computers have room for this many links next to the logo. Phones show all of them. */
const roomOnComputers = 7;

const kindWords: Record<NavigationLinkType, string> = { dropdown: "", custom: "", category: "category", collection: "collection", page: "page", product: "product" };

/** One plain sentence about what a link does, and whether shoppers would land on a missing page. */
const describeLink = (item: NavigationItem, groups: DestinationGroup[]) => {
  if (item.linkType === "dropdown") return { text: "Only opens the links under it", isMissing: false };
  const from = groups.find((entry) => entry.linkType === item.linkType);
  const found = from?.choices.find((choice) => sameDestination(choice, item));
  const isMissing = item.linkType !== "custom" && Boolean(from?.isComplete) && !found;
  return { text: `Opens ${kindWords[item.linkType] ? `the ${kindWords[item.linkType]} ` : ""}${found?.label ?? item.linkValue}`, isMissing };
};

type LinkForm = { label: string; linkType: NavigationLinkType; linkValue: string; parentId: string; isActive: boolean; opensInNewTab: boolean };
type Editing = { location: NavigationLocation; item: NavigationItem | null; parentId?: string };

const formFor = ({ item, parentId = "" }: Editing): LinkForm =>
  item
    ? { label: item.label, linkType: item.linkType, linkValue: item.linkValue, parentId: item.parentId ?? "", isActive: item.isActive, opensInNewTab: item.opensInNewTab }
    : { label: "", linkType: "custom", linkValue: "", parentId, isActive: true, opensInNewTab: false };

export default function NavigationPage() {
  const type = useStoreType();
  const toast = useAdminToast();
  const [items, setItems] = useState<NavigationItem[]>([]);
  const [groups, setGroups] = useState<DestinationGroup[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const deadAddresses = useDeadAddresses(items.flatMap((item) => (item.linkType === "custom" ? [item.linkValue] : [])));

  const loadItems = async () => {
    const { data } = await apiFetch<NavigationListResponse>("/api/navigation?page=1&limit=100&sortBy=sortOrder&sortOrder=asc");
    setItems(data?.navigationItems ?? []);
  };

  useEffect(() => {
    Promise.all([loadItems(), apiFetch<SettingsResponse>("/api/settings").then(({ data }) => setSettings(data?.settings ?? null)), loadDestinations().then(setGroups)])
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : "Unable to load your menu"))
      .finally(() => setIsLoading(false));
  }, []);

  const linksOf = (location: NavigationLocation, parentId: string | null = null) => items.filter((item) => item.location === location && (item.parentId ?? null) === parentId);

  const endOf = (location: NavigationLocation, parentId: string | null = null) => Math.max(-1, ...linksOf(location, parentId).map((link) => link.sortOrder)) + 1;

  const change = async (request: () => Promise<unknown>, done?: string) => {
    setIsBusy(true);
    try {
      await request();
      if (done) toast.success(done);
      await loadItems();
      return true;
    } catch (changeError) {
      toast.error(changeError instanceof Error ? changeError.message : "Unable to change your menu");
      // Part of it may be saved: show what the store has now.
      await loadItems().catch(() => undefined);
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const patch = (id: string, body: Partial<NavigationItem>) => apiFetch(`/api/navigation/${id}`, { method: "PATCH", body: JSON.stringify(body) });

  const move = (list: NavigationItem[], from: number, to: number) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    // Shown at once; only the links whose place changed are saved.
    setItems((current) => [...current.filter((item) => !next.includes(item)), ...next]);
    void change(() => Promise.all(next.flatMap((item, place) => (item.sortOrder === place ? [] : [patch(item._id, { sortOrder: place })]))));
  };

  const save = async (form: LinkForm) => {
    if (!editing) return;
    const { item, location } = editing;
    const parentId = form.parentId || null;
    // A new link, or one that moves under another, goes to the end of its list.
    const isPlaced = item && (item.parentId ?? null) === parentId;
    const body = { ...form, parentId, location, ...(isPlaced ? {} : { sortOrder: endOf(location, parentId) }) };
    if (await change(() => (item ? patch(item._id, body) : apiFetch("/api/navigation", { method: "POST", body: JSON.stringify(body) })), `“${form.label}” saved.`)) setEditing(null);
  };

  const remove = async (item: NavigationItem) => {
    const under = items.filter((link) => link.parentId === item._id);
    const question = under.length ? `Delete “${item.label}” and the ${under.length === 1 ? "link" : `${under.length} links`} under it?` : `Delete the link “${item.label}”?`;
    if (!(await ask({ title: question, text: "Shoppers no longer see it, and you cannot undo this. The pages stay in your store.", yes: "Delete", danger: true }))) return;
    const isDone = await change(async () => {
      for (const link of [...under, item]) await apiFetch(`/api/navigation/${link._id}`, { method: "DELETE" });
    }, `“${item.label}” deleted.`);
    if (isDone) setEditing(null);
  };

  const formOf = (open: Editing) => (
    <LinkFields
      key={open.item?._id ?? `new-${open.parentId ?? ""}`}
      start={formFor(open)}
      groups={groups}
      // Only one level: a link that has links under it cannot go under another one.
      parents={open.location === "header" && !(open.item && linksOf("header", open.item._id).length) ? linksOf("header").filter((link) => link._id !== open.item?._id) : []}
      canOpenList={open.location === "header"}
      isBusy={isBusy}
      onSave={save}
      onCancel={() => setEditing(null)}
      onDelete={open.item ? () => void remove(open.item as NavigationItem) : undefined}
    />
  );

  const row = (item: NavigationItem, index: number, list: NavigationItem[], under: NavigationItem[] = []): ReactNode => {
    const { text, isMissing } = describeLink(item, groups);
    if (editing?.item?._id === item._id) return <li key={item._id} className="p-4">{formOf(editing)}</li>;
    return (
      <li key={item._id}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
          <div className="min-w-0 flex-1 basis-32">
            <p className={`break-words text-base font-semibold ${item.isActive ? "text-white" : "text-zinc-400"}`}>{item.label}</p>
            <p className="mt-0.5 break-words text-sm leading-6 text-zinc-400">{text}{item.isActive ? "" : " · Hidden"}</p>
            {isMissing || (item.linkType === "custom" && deadAddresses.has(item.linkValue)) ? <p className="mt-0.5 text-sm font-semibold leading-6 text-amber-300">This page is not in your store{isMissing ? " any more" : ""}. Choose another one.</p> : null}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <MoveButton label={`Move ${item.label} up`} disabled={isBusy || index === 0} onClick={() => move(list, index, index - 1)}><ArrowUp aria-hidden className="h-5 w-5" /></MoveButton>
            <MoveButton label={`Move ${item.label} down`} disabled={isBusy || index === list.length - 1} onClick={() => move(list, index, index + 1)}><ArrowDown aria-hidden className="h-5 w-5" /></MoveButton>
            <RowButton disabled={isLoading} onClick={() => setEditing({ location: item.location, item })}>Edit</RowButton>
          </div>
        </div>
        {under.length || item.linkType === "dropdown" ? (
          <div className="mx-4 mb-4 rounded-2xl border border-zinc-800 sm:ml-10">
            <ul className="divide-y divide-zinc-800">{under.map((link, place) => row(link, place, under))}</ul>
            {editing && !editing.item && editing.parentId === item._id ? (
              <div className="border-t border-zinc-800 p-4">{formOf(editing)}</div>
            ) : (
              <div className={`p-3 ${under.length ? "border-t border-zinc-800" : ""}`}>
                {under.length ? null : <p className="mb-3 text-sm leading-6 text-amber-300">Nothing is under “{item.label}” yet, so it does nothing for shoppers.</p>}
                <RowButton onClick={() => setEditing({ location: "header", item: null, parentId: item._id })}>Add a link under {item.label}</RowButton>
              </div>
            )}
          </div>
        ) : null}
      </li>
    );
  };

  const section = (location: "header" | "footer", title: string, help: string, whenEmpty: string) => {
    // Footer links are one flat list.
    const list = location === "header" ? linksOf(location) : items.filter((item) => item.location === location);
    const isAdding = editing && !editing.item && editing.location === location && !editing.parentId;
    return (
      <section aria-label={title} className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
        <div className="border-b border-zinc-800 p-5">
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          <p className="mt-2 text-base leading-7 text-zinc-400">{help}</p>
          {location === "header" && list.filter((item) => item.isActive).length > roomOnComputers ? <p className="mt-2 text-sm font-semibold leading-6 text-amber-300">Computers have room for the first {roomOnComputers} links. Phones show all of them. Put some under another link.</p> : null}
        </div>
        {list.length ? <ul className="divide-y divide-zinc-800">{list.map((item, index) => row(item, index, list, location === "header" ? linksOf("header", item._id) : []))}</ul> : <p className="p-5 text-sm leading-6 text-zinc-400">{isLoading ? "Loading..." : whenEmpty}</p>}
        <div className="border-t border-zinc-800 p-4">
          {isAdding ? formOf(editing) : <button type="button" onClick={() => setEditing({ location, item: null })} className="min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:w-auto">Add a link</button>}
        </div>
      </section>
    );
  };

  const oldPhoneLinks = items.filter((item) => item.location === "mobile");

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[900px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header>
            <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Menu and footer</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-400">The links at the top and at the bottom of your store. Phones show the same links as computers.</p>
          </header>
          {error ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error}</p> : null}

          {section("header", "Top menu", `The most important links first, for example ${type.categoryExamples.slice(0, 2).join(", ")}, Sale.`, "No links yet. Until you add one, your store shows Shop, Categories and Support.")}
          {section("footer", "Bottom of the page", "Your categories, order tracking, contact and policies are there already. Add your own pages here, for example About us.", "No links of your own yet.")}

          {oldPhoneLinks.length ? (
            <section aria-label="Old phone links" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
              <div className="border-b border-zinc-800 p-5">
                <h2 className="text-xl font-semibold text-white">Old phone links</h2>
                <p className="mt-2 text-base leading-7 text-zinc-400">Shoppers do not see these. Phones show your top menu. Move a link there, or delete it.</p>
              </div>
              <ul className="divide-y divide-zinc-800">
                {oldPhoneLinks.map((item) => (
                  <li key={item._id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <p className="min-w-0 break-words text-base font-semibold text-zinc-300">{item.label}</p>
                    <div className="flex gap-2">
                      <RowButton disabled={isBusy} onClick={() => void change(() => patch(item._id, { location: "header", parentId: null, sortOrder: endOf("header") }), `“${item.label}” is in your top menu.`)}>Move to top menu</RowButton>
                      <RowButton danger disabled={isBusy} onClick={() => void remove(item)}>Delete</RowButton>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {settings ? <HeaderParts settings={settings} onSaved={setSettings} /> : null}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

function MoveButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="grid h-11 w-9 shrink-0 place-items-center rounded-xl text-zinc-300 transition hover:bg-zinc-900 hover:text-white disabled:cursor-default disabled:text-zinc-700 disabled:hover:bg-transparent sm:w-11">
      {children}
    </button>
  );
}

const onlyList = "dropdown:#";

function LinkFields({ start, groups, parents, canOpenList, isBusy, onSave, onCancel, onDelete }: { start: LinkForm; groups: DestinationGroup[]; parents: NavigationItem[]; canOpenList: boolean; isBusy: boolean; onSave: (form: LinkForm) => Promise<void>; onCancel: () => void; onDelete?: () => void }) {
  const choices = groups.flatMap((group) => group.choices);
  const isKnown = (form: LinkForm) => choices.some((choice) => sameDestination(choice, form));
  const [form, setForm] = useState(start);
  const [isOther, setIsOther] = useState(start.linkType === "custom" && Boolean(start.linkValue) && !isKnown(start));
  const [error, setError] = useState("");
  const update = <Field extends keyof LinkForm>(field: Field, value: LinkForm[Field]) => setForm((current) => ({ ...current, [field]: value }));

  const chosen = isOther ? otherAddress : form.linkValue ? destinationKey(form) : "";
  // The name follows the page until the owner writes their own.
  const suggested = choices.find((choice) => sameDestination(choice, form))?.label ?? "";

  const choose = (value: string) => {
    setError("");
    setIsOther(value === otherAddress);
    if (value === otherAddress || !value) return setForm((current) => ({ ...current, linkType: "custom", linkValue: "" }));
    const [linkType, ...rest] = value.split(":");
    const next = { linkType: linkType as NavigationLinkType, linkValue: rest.join(":") };
    const name = choices.find((choice) => sameDestination(choice, next))?.label ?? "";
    setForm((current) => ({ ...current, ...next, opensInNewTab: false, parentId: value === onlyList ? "" : current.parentId, label: !current.label || current.label === suggested ? name : current.label }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = { ...form, label: form.label.trim(), linkValue: isOther ? tidyAddress(form.linkValue) : form.linkValue };
    const problem = !next.linkValue ? (isOther ? "Write the address, for example https://instagram.com/yourstore." : "Choose what this link opens.") : !next.label ? "Write the words shoppers see." : "";
    setError(problem);
    if (!problem) void onSave(next);
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <DestinationSelect
        value={chosen}
        onChange={choose}
        groups={groups}
        first={[["", "Choose a page"], ...(canOpenList ? [[onlyList, "Nothing, it only opens the links under it"] as [string, string]] : [])]}
      />
      {isOther ? <Input label="Address" value={form.linkValue} onChange={(value) => update("linkValue", value)} placeholder="https://instagram.com/yourstore" /> : null}
      <Input label="Words shoppers see" value={form.label} onChange={(value) => update("label", value)} placeholder={useStoreType().categoryExamples[0]} />
      {parents.length && form.linkType !== "dropdown" ? <Select label="Where it goes" value={form.parentId} onChange={(value) => update("parentId", value)} options={[["", "In the menu itself"], ...parents.map((parent): [string, string] => [parent._id, `Under ${parent.label}`])]} /> : null}
      <div className="space-y-1">
        <Toggle label="Shoppers see it" checked={form.isActive} onChange={(value) => update("isActive", value)} />
        {isOther ? <Toggle label="Open it in a new tab" checked={form.opensInNewTab} onChange={(value) => update("opensInNewTab", value)} /> : null}
      </div>
      {error ? <p role="alert" className="text-sm font-semibold leading-6 text-red-400">{error}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isBusy} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none">{isBusy ? "Saving..." : "Save link"}</button>
        <button type="button" onClick={onCancel} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900">Cancel</button>
        {onDelete ? <button type="button" disabled={isBusy} onClick={onDelete} className="min-h-12 rounded-xl border border-red-900/70 px-5 text-sm font-semibold text-red-400 transition hover:border-red-600 hover:text-white disabled:opacity-50 sm:ml-auto">Delete</button> : null}
      </div>
    </form>
  );
}

const parts = [
  ["headerLogoEnabled", "Your logo"],
  ["headerStoreNameEnabled", "Your store name as text"],
  ["headerSearchEnabled", "Search"],
  ["headerAccountEnabled", "Account"],
  ["headerWishlistEnabled", "Wishlist"],
  ["headerCartEnabled", "Bag"]
] as const;

/** What stands left and right of the top menu. */
function HeaderParts({ settings, onSaved }: { settings: StoreSettings; onSaved: (settings: StoreSettings) => void }) {
  const toast = useAdminToast();
  const [form, setForm] = useState(() => ({ ...(Object.fromEntries(parts.map(([key]) => [key, settings[key] ?? true])) as Record<(typeof parts)[number][0], boolean>), headerCartLabel: settings.headerCartLabel || "Bag" }));
  const [isSaving, setIsSaving] = useState(false);

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const { data } = await apiFetch<SettingsResponse>("/api/settings", { method: "PATCH", body: JSON.stringify({ ...form, headerCartLabel: form.headerCartLabel.trim() || "Bag" }) });
      if (data?.settings) onSaved(data.settings);
      toast.success("Saved. Your store shows it now.");
    } catch (saveError) {
      toast.error(saveError instanceof Error ? saveError.message : "Unable to save this");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section aria-label="Next to the top menu" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
      <h2 className="text-xl font-semibold text-white">Next to the top menu</h2>
      <p className="mt-2 text-base leading-7 text-zinc-400">
        Choose what shoppers see. Change the logo and the name itself in <Link href="/settings" className="font-semibold text-emerald-400 underline underline-offset-4 hover:text-emerald-300">Settings</Link>.
      </p>
      <form onSubmit={save} className="mt-4">
        <div className="grid gap-x-10 gap-y-1 sm:grid-cols-2">
          {parts.map(([key, label]) => <Toggle key={key} label={label} checked={form[key]} onChange={(value) => setForm((current) => ({ ...current, [key]: value }))} />)}
        </div>
        <div className="mt-4 sm:max-w-xs"><Input label="What you call the shopping bag" value={form.headerCartLabel} onChange={(value) => setForm((current) => ({ ...current, headerCartLabel: value }))} placeholder="Bag" /></div>
        <button type="submit" disabled={isSaving} className="mt-5 min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:w-auto">{isSaving ? "Saving..." : "Save"}</button>
      </form>
    </section>
  );
}
