"use client";

import { AnnouncementBar, type AnnouncementBarItem } from "@shoppilot/shared/react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { OfferWarning } from "../components/OfferWarning";
import { AuthGuard } from "../components/AuthGuard";
import { RowButton, Toggle } from "../components/simpleForm";
import { apiFetch } from "../lib/api";
import { hrefOf, loadDestinations, useDeadAddresses, type DestinationGroup } from "../lib/destinations";
import { toStoreDay } from "../lib/storeDay";
import { useStoreSettings } from "../lib/useMoney";
import { fillFreeDelivery, formatFreeDelivery, freeDeliveryToken, usesFreeDelivery, withSettingsAmount, wrongFreeDeliveryAmount, type FreeDeliverySettings } from "./freeDelivery";
import { LookForm } from "./LookForm";
import { emptyMessage, MessageForm, type Idea, type MessageDraft } from "./MessageForm";
import type { AnnouncementBarSettings, AnnouncementItem, AnnouncementItemsResponse, AnnouncementSettingsResponse } from "./types";

const barPath = "/api/cms/announcement-bar";
const newMessage = "new";

const draftFrom = (item: AnnouncementItem, timeZone?: string): MessageDraft => ({
  text: item.text,
  icon: item.icon,
  href: item.href,
  target: item.target,
  isActive: item.isActive,
  alwaysShow: item.alwaysShow,
  startDate: toStoreDay(item.startDate, timeZone),
  endDate: toStoreDay(item.endDate, timeZone),
  isHighlighted: item.isHighlighted ?? false,
  badgeText: item.badgeText || "",
  badgeBackgroundColor: item.badgeBackgroundColor || emptyMessage.badgeBackgroundColor,
  badgeTextColor: item.badgeTextColor || emptyMessage.badgeTextColor
});

/** A moving bar that was told to stand still is the same as one still row. */
const plainLook = (settings: AnnouncementBarSettings): AnnouncementBarSettings =>
  settings.barStyle === "marquee" && !settings.enableMarquee ? { ...settings, barStyle: "static_row", enableMarquee: true } : settings;

const isShownNow = (item: AnnouncementItem) => {
  if (!item.isActive || item.alwaysShow) return item.isActive;
  const now = Date.now();
  return (!item.startDate || new Date(item.startDate).getTime() <= now) && (!item.endDate || new Date(item.endDate).getTime() >= now);
};

export default function AnnouncementBarPage() {
  const toast = useAdminToast();
  const store = useStoreSettings();
  const [settings, setSettings] = useState<AnnouncementBarSettings | null>(null);
  const [look, setLook] = useState<AnnouncementBarSettings | null>(null);
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [groups, setGroups] = useState<DestinationGroup[]>([]);
  const [editingId, setEditingId] = useState("");
  const [draft, setDraft] = useState<MessageDraft>(emptyMessage);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const deadAddresses = useDeadAddresses(items.map((item) => item.href));

  const delivery = useMemo<FreeDeliverySettings | null>(() => (store ? { freeDeliveryThreshold: store.freeDeliveryThreshold ?? 0, currencySymbol: store.currencySymbol ?? "" } : null), [store]);
  const isDeliveryOff = delivery !== null && delivery.freeDeliveryThreshold <= 0;

  const loadItems = async () => setItems((await apiFetch<AnnouncementItemsResponse>(`${barPath}/items`)).data?.items ?? []);

  const showSettings = (saved?: AnnouncementBarSettings) => {
    if (!saved) return;
    setSettings(saved);
    setLook(plainLook(saved));
  };

  useEffect(() => {
    Promise.all([loadItems(), apiFetch<AnnouncementSettingsResponse>(`${barPath}/settings`).then(({ data }) => showSettings(data?.settings))]).catch((loadError: unknown) =>
      setError(loadError instanceof Error ? loadError.message : "Unable to load your announcement bar")
    );
    void loadDestinations().then(setGroups);
  }, []);

  const change = async (request: () => Promise<unknown>, done?: string) => {
    setIsBusy(true);
    try {
      await request();
      if (done) toast.success(done);
      return true;
    } catch (changeError) {
      toast.error(changeError instanceof Error ? changeError.message : "Unable to save this");
      // Show what the store has now, not what we hoped for.
      await loadItems().catch(() => undefined);
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  const patchItem = async (id: string, body: Partial<AnnouncementItem>) => {
    await apiFetch(`${barPath}/items/${id}`, { method: "PATCH", body: JSON.stringify(body) });
    await loadItems();
  };

  const saveSettings = async (body: Partial<AnnouncementBarSettings>) => showSettings((await apiFetch<AnnouncementSettingsResponse>(`${barPath}/settings`, { method: "PATCH", body: JSON.stringify(body) })).data?.settings);

  const saveMessage = async (message: MessageDraft) => {
    const body = { ...message, startDate: message.alwaysShow ? null : message.startDate, endDate: message.alwaysShow ? null : message.endDate };
    const isSaved = await change(async () => {
      if (editingId !== newMessage) return patchItem(editingId, body);
      await apiFetch(`${barPath}/items`, { method: "POST", body: JSON.stringify({ ...body, sortOrder: Math.max(-1, ...items.map((item) => item.sortOrder)) + 1 }) });
      await loadItems();
    }, message.isActive ? "Message saved." : "Message saved. It is hidden until you switch it on.");
    if (isSaved) setEditingId("");
  };

  const deleteMessage = async (item: AnnouncementItem) => {
    if (!(await ask({ title: "Delete this message?", text: `“${item.text}” is gone for good. To use it again later, hide it instead.`, yes: "Delete", danger: true }))) return;
    const isDone = await change(async () => {
      await apiFetch(`${barPath}/items/${item._id}`, { method: "DELETE" });
      await loadItems();
    }, "Message deleted.");
    if (isDone) setEditingId("");
  };

  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    setItems(next);
    void change(async () => {
      const { data } = await apiFetch<AnnouncementItemsResponse>(`${barPath}/items/reorder`, { method: "PATCH", body: JSON.stringify({ items: next.map((item, sortOrder) => ({ id: item._id, sortOrder })) }) });
      if (data?.items) setItems(data.items);
    });
  };

  const saveLook = () => {
    if (!look) return;
    const countdownEndDate = look.barStyle === "countdown" ? toStoreDay(look.countdownEndDate, store?.timezone) || null : null;
    void change(() => saveSettings({ ...look, isEnabled: settings?.isEnabled, countdownEndDate, separator: look.separator.trim() || "•", countdownLabel: look.countdownLabel.trim() || "Offer ends in" }), "Saved. Your store has the new look now.");
  };

  const resetLook = async () => {
    if (!(await ask({ title: "Go back to the standard look?", text: "Colors, size and movement change back. Your messages stay as they are.", yes: "Yes, go back" }))) return;
    void change(async () => showSettings((await apiFetch<AnnouncementSettingsResponse>(`${barPath}/settings/reset`, { method: "POST" })).data?.settings), "Your bar has the standard look again.");
  };

  const openForm = (item?: AnnouncementItem) => {
    setDraft(item ? draftFrom(item, store?.timezone) : emptyMessage);
    setEditingId(item?._id ?? newMessage);
  };

  const day = (value: string | null) => (value ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" }).format(new Date(`${toStoreDay(value, store?.timezone)}T12:00:00`)) : "");

  const describe = (item: AnnouncementItem): { text: string; isOff: boolean } => {
    if (!item.isActive) return { text: "Hidden", isOff: true };
    if (isDeliveryOff && usesFreeDelivery(item.text)) return { text: "Not shown: free delivery is off in Settings", isOff: true };
    if (item.alwaysShow) return { text: "Always there", isOff: false };
    if (item.startDate && new Date(item.startDate).getTime() > Date.now()) return { text: `Starts on ${day(item.startDate)}`, isOff: true };
    if (item.endDate && new Date(item.endDate).getTime() < Date.now()) return { text: `Ended on ${day(item.endDate)}`, isOff: true };
    return { text: `Until ${day(item.endDate)}`, isOff: false };
  };

  const placeName = (href: string) => groups.flatMap((group) => group.choices).find((choice) => hrefOf(choice) === href)?.label ?? href;

  // The bar exactly as shoppers get it, with the message that is being written in its place.
  const isWriting = Boolean(editingId) && Boolean(draft.text.trim());
  const written = { ...draft, id: "draft" };
  const shown: AnnouncementBarItem[] = [
    ...items.flatMap<AnnouncementBarItem>((item) => (item._id === editingId ? (isWriting ? [written] : []) : isShownNow(item) ? [{ ...item, id: item._id }] : [])),
    ...(isWriting && editingId === newMessage ? [written] : [])
  ].filter((item) => !(isDeliveryOff && usesFreeDelivery(item.text)));
  const example = { ...written, id: "example", text: "Your message stands here", icon: "✨", href: "", badgeText: "" };
  const barItems = (shown.length ? shown : [example]).map((item) => ({ ...item, text: fillFreeDelivery(item.text, delivery) }));

  const ideas: Idea[] = [
    ...(delivery && !isDeliveryOff ? [{ label: "Free delivery", icon: "🚚", text: `Free delivery on orders over ${freeDeliveryToken}` }] : []),
    { label: "New collection", icon: "✨", text: "Our new collection is here" },
    { label: "Sale", icon: "🔥", text: "The sale is on" },
    ...(store?.cashOnDeliveryEnabled ? [{ label: "Cash on delivery", icon: "💵", text: "Pay cash when your order arrives" }] : []),
    ...(store?.returnDays ? [{ label: "Easy returns", icon: "↩️", text: `Easy returns within ${store.returnDays} days` }] : [])
  ];

  const form = (item?: AnnouncementItem) => (
    <MessageForm key={editingId} draft={draft} onChange={setDraft} groups={groups} delivery={delivery} ideas={item ? [] : ideas} isSaving={isBusy} onSave={(message) => void saveMessage(message)} onCancel={() => setEditingId("")} onDelete={item ? () => void deleteMessage(item) : undefined} />
  );

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto w-full max-w-[900px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
          <header>
            <h1 className="font-admin-heading text-3xl font-semibold tracking-tight text-white sm:text-4xl">Announcement bar</h1>
            <p className="mt-3 max-w-2xl text-base leading-7 text-zinc-400">Short news at the top of every page, for example free delivery or a sale.</p>
          </header>
          {error ? <p role="alert" className="rounded-2xl border border-red-900/50 bg-red-950/50 px-4 py-3 text-sm font-semibold leading-6 text-red-400">{error}</p> : null}
          {!settings || !look ? (error ? null : <p className="py-14 text-center text-sm text-zinc-400">Loading your announcement bar...</p>) : (
            <>
              {/* Stays in view while the owner writes below. */}
              <section aria-label="Preview" className="sticky top-[76px] z-10 overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl shadow-black/60">
                {settings.isEnabled ? (
                  <AnnouncementBar
                    // A day that was just chosen lasts until midnight, as it will once saved.
                    settings={{ ...look, isEnabled: true, countdownEndDate: look.countdownEndDate?.length === 10 ? `${look.countdownEndDate}T23:59:59` : look.countdownEndDate }}
                    items={barItems}
                    renderLink={({ children, className }) => <span className={className}>{children}</span>}
                    onDismiss={look.showCloseButton ? () => undefined : undefined}
                  />
                ) : <p className="px-4 py-3 text-center text-sm font-semibold text-amber-300">The bar is off. Shoppers do not see it.</p>}
              </section>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-5 py-3">
                <Toggle label="Show the bar in my store" checked={settings.isEnabled} onChange={(isEnabled) => void change(() => saveSettings({ isEnabled }), isEnabled ? "Shoppers see the bar now." : "The bar is off.")} />
                {settings.isEnabled && !shown.length ? <p className="pb-2 text-sm leading-6 text-amber-300">Shoppers see no bar yet, because no message is on today. What you see above is an example.</p> : null}
              </div>

              <section aria-label="Messages" className="overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950">
                <div className="border-b border-zinc-800 p-5">
                  <h2 className="text-xl font-semibold text-white">Messages</h2>
                  <p className="mt-2 text-base leading-7 text-zinc-400">Two or three short ones are best. The first one comes first.</p>
                </div>
                <ul className="divide-y divide-zinc-800">
                  {items.map((item, index) => {
                    if (editingId === item._id) return <li key={item._id} className="p-4 sm:p-5">{form(item)}</li>;
                    const { text, isOff } = describe(item);
                    const wrongAmount = item.isActive ? wrongFreeDeliveryAmount(item.text, delivery) : null;
                    return (
                      <li key={item._id} className="p-4">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <div className="min-w-0 flex-1 basis-48">
                            <p className={`break-words text-base font-semibold ${item.isActive ? "text-white" : "text-zinc-400"}`}>{item.icon ? `${item.icon} ` : ""}{fillFreeDelivery(item.text, delivery)}</p>
                            <p className="mt-0.5 break-words text-sm leading-6 text-zinc-400"><span className={isOff ? "font-semibold text-amber-300" : ""}>{text}</span>{item.href ? ` · Opens ${placeName(item.href)}` : ""}</p>
                          </div>
                          <div className="ml-auto flex items-center gap-2">
                            <button type="button" aria-label="Move this message up" disabled={isBusy || index === 0} onClick={() => move(index, index - 1)} className={arrow}><ArrowUp aria-hidden className="h-5 w-5" /></button>
                            <button type="button" aria-label="Move this message down" disabled={isBusy || index === items.length - 1} onClick={() => move(index, index + 1)} className={arrow}><ArrowDown aria-hidden className="h-5 w-5" /></button>
                            <RowButton disabled={isBusy} onClick={() => void change(() => patchItem(item._id, { isActive: !item.isActive }))}>{item.isActive ? "Hide" : "Show"}</RowButton>
                            <RowButton disabled={!groups.length} onClick={() => openForm(item)}>Edit</RowButton>
                          </div>
                        </div>
                        {deadAddresses.has(item.href) ? (
                          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-100">
                            <p className="min-w-0 flex-1 basis-48 break-words">Your store has no page {item.href}, so shoppers who tap this see “This page is not available”.</p>
                            <RowButton disabled={!groups.length} onClick={() => openForm(item)}>Choose a page</RowButton>
                          </div>
                        ) : null}
                        {isShownNow(item) ? <OfferWarning content={[item.text, item.badgeText]} className="mt-3 rounded-xl border px-4 py-3 text-sm leading-6" /> : null}
                        {wrongAmount && delivery ? (
                          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm leading-6 text-amber-100">
                            <p className="min-w-0 flex-1 basis-48">This says {wrongAmount}, but {isDeliveryOff ? "free delivery is switched off in Settings" : `checkout gives free delivery from ${formatFreeDelivery(delivery)}`}.</p>
                            {isDeliveryOff ? null : <RowButton disabled={isBusy} onClick={() => void change(() => patchItem(item._id, { text: withSettingsAmount(item.text) }), "The message now always shows the amount from Settings.")}>Show {formatFreeDelivery(delivery)}</RowButton>}
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
                <div className={`p-4 ${items.length ? "border-t border-zinc-800" : ""}`}>
                  {editingId === newMessage ? form() : <button type="button" onClick={() => openForm()} className="min-h-12 w-full rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:w-auto">Add a message</button>}
                </div>
              </section>

              <section aria-label="Look" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5">
                <h2 className="mb-5 text-xl font-semibold text-white">Look</h2>
                <LookForm look={look} lastDay={toStoreDay(look.countdownEndDate, store?.timezone)} onChange={setLook} isSaving={isBusy} onSave={saveLook} onReset={() => void resetLook()} />
              </section>
            </>
          )}
        </div>
      </AdminLayout>
    </AuthGuard>
  );
}

const arrow = "grid h-11 w-9 shrink-0 place-items-center rounded-xl text-zinc-300 transition hover:bg-zinc-900 hover:text-white disabled:cursor-default disabled:text-zinc-700 disabled:hover:bg-transparent sm:w-11";
