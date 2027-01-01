import { readTrackingId, storeType, type PayToAccount, type TrackingIds } from "@shoppilot/shared";
import type { StoreSettings } from "./types";

const words = ["storeName", "storeTagline", "storeDescription", "storeEmail", "storePhone", "storeAddress", "taxNumber", "supportEmail", "logo", "favicon", "metaTitle", "metaDescription", "ogImage", "currency", "currencySymbol", "country", "timezone", "language", "secondLanguage", "maintenanceMessage", "metaPixelId", "tiktokPixelId", "googleAnalyticsId", "copyrightText", "privacyPolicyUrl", "termsAndConditionsUrl", "returnPolicyUrl", "giftWrapText"] as const;
const numbers = ["deliveryFee", "freeDeliveryThreshold", "returnDays", "giftWrapPrice"] as const;
const switches = ["cashOnDeliveryEnabled", "bankTransferEnabled", "maintenanceMode", "isStoreActive", "guestCheckoutEnabled", "askBeforeTracking", "giftsEnabled", "giftWrapEnabled"] as const;
const places = ["facebook", "instagram", "tiktok", "youtube", "twitter", "linkedin", "whatsapp"] as const;

/** Everything on the settings page. Numbers are text while somebody types. */
export type SettingsForm = Record<(typeof words)[number] | (typeof numbers)[number] | (typeof places)[number] | "storeType", string> & Record<(typeof switches)[number], boolean> & { payTo: PayToAccount[]; payNote: string };

const onByDefault = new Set<string>(["cashOnDeliveryEnabled", "isStoreActive", "guestCheckoutEnabled", "giftWrapEnabled"]);

export const formFromSettings = (settings: StoreSettings): SettingsForm =>
  Object.fromEntries([
    ...words.map((name) => [name, settings[name] ?? ""]),
    ...numbers.map((name) => [name, String(settings[name] ?? 0)]),
    ...switches.map((name) => [name, settings[name] ?? onByDefault.has(name)]),
    ...places.map((name) => [name, settings.socialLinks?.[name] ?? ""]),
    ["storeType", storeType(settings.storeType).id],
    ["payTo", settings.payTo ?? []],
    // Shops from before the accounts had one text for everything.
    ["payNote", settings.payTo?.length ? settings.payNote ?? "" : settings.payNote || settings.bankTransferDetails || ""]
  ]) as SettingsForm;

const homes: Partial<Record<(typeof places)[number], string>> = {
  facebook: "https://www.facebook.com/",
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/@",
  youtube: "https://www.youtube.com/@",
  twitter: "https://x.com/",
  linkedin: "https://www.linkedin.com/company/"
};

/** People write "@myshop" or "instagram.com/myshop". The store needs the whole link. */
export const placeLink = (name: (typeof places)[number], value: string) => {
  const text = value.trim();
  if (!text || !homes[name] || /^https?:\/\//i.test(text)) return text;
  return text.includes("/") ? `https://${text.replace(/^\/+/, "")}` : /^@?[\w.-]+$/.test(text) ? `${homes[name]}${text.replace(/^@/, "")}` : text;
};

const payload = (form: SettingsForm): Record<string, unknown> => ({
  storeType: form.storeType,
  payTo: form.payTo.map(({ kind, name, title, number }) => ({ kind, name: name.trim(), title: title.trim(), number: number.trim() })),
  payNote: form.payNote.trim(),
  ...Object.fromEntries(words.map((name) => [name, form[name].trim()])),
  ...Object.fromEntries(numbers.map((name) => [name, Math.max(0, Number(form[name]) || 0)])),
  ...Object.fromEntries(switches.map((name) => [name, form[name]])),
  socialLinks: Object.fromEntries(places.map((name) => [name, placeLink(name, form[name])]))
});

/** Only what is different, so two people who change different things do not undo each other's work. */
export const changesIn = (form: SettingsForm, saved: StoreSettings) => {
  const before = payload(formFromSettings(saved));
  const now = payload(form);
  const changes = Object.fromEntries(Object.entries(now).filter(([name, value]) => JSON.stringify(value) !== JSON.stringify(before[name])));
  // The accounts and the words below them belong together.
  return "payTo" in changes || "payNote" in changes ? { ...changes, payTo: now.payTo, payNote: now.payNote } : changes;
};

/** The first thing that cannot be saved, and the part of the page it is in. */
export const findProblem = (form: SettingsForm, saved: StoreSettings): { part: string; message: string } | null => {
  const isEmail = (value: string) => !value.trim() || /^\S+@\S+\.\S+$/.test(value.trim());
  const isLink = (value: string) => !value.trim() || /^https?:\/\/\S+\.\S+/i.test(value.trim());
  if (!form.storeName.trim()) return { part: "identity", message: "Your shop needs a name." };
  if (!isEmail(form.supportEmail) || !isEmail(form.storeEmail)) return { part: "contact", message: "One of the email addresses is not complete." };
  if (form.payTo.some(({ name, number }) => !name.trim() || number.trim().length < 4)) return { part: "commerce", message: "One of your accounts has no name or no whole number." };
  // Only what was emptied just now: a shop that never had one of these can still save the rest.
  if ((["currency", "currencySymbol", "language"] as const).some((name) => saved[name] && !form[name].trim())) return { part: "place", message: "Your shop needs a currency, its sign and a language." };
  if (places.some((name) => name !== "whatsapp" && !isLink(placeLink(name, form[name])))) return { part: "contact", message: "One of your pages, such as Instagram, does not look right. Write its name or copy its link." };
  if ((["metaPixelId", "tiktokPixelId", "googleAnalyticsId"] as Array<keyof TrackingIds & keyof SettingsForm>).some((kind) => form[kind].trim() && !readTrackingId(kind, form[kind]))) return { part: "ads", message: "One of the ids for ads does not look right." };
  return null;
};
