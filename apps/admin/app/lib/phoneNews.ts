"use client";

import { apiFetch } from "./api";
import { getImpersonatorSession, getToken } from "./auth";

export type NewsKind = "order" | "payment" | "contact" | "stock" | "review";

export type NewsDevice = { id: string; name: string; kinds: NewsKind[]; endpoint: string; seenAt: string; createdAt: string };

export type NewsDevices = { publicKey: string; devices: NewsDevice[] };

export const devicesPath = "/api/push/devices";

/** Whose news this browser gets, and when it last said that it is still here. */
const ownerKey = "shoppilot_admin_news_of";
const keptKey = "shoppilot_admin_news_kept";

const agent = () => navigator.userAgent;
// An iPad calls itself a Mac, but no Mac has a screen to touch.
const isIpad = () => /iPad/.test(agent()) || (/Macintosh/.test(agent()) && navigator.maxTouchPoints > 1);
export const isApplePhone = () => /iPhone|iPod/.test(agent()) || isIpad();
export const isInstalled = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** "phone", "tablet" or "computer", for sentences about it. */
export const thisKind = () => {
  if (isIpad() || (/Android/.test(agent()) && !/Mobile/.test(agent()))) return "tablet";
  return /iPhone|iPod|Android|Mobile/.test(agent()) ? "phone" : "computer";
};

/** "Android phone, Chrome": enough to know which one it is in a list. */
export const deviceName = (text = agent()) => {
  const device = isIpad() ? "iPad" : /iPhone/.test(text) ? "iPhone" : /Android/.test(text) ? (/Mobile/.test(text) ? "Android phone" : "Android tablet") : /Windows/.test(text) ? "Windows computer" : /Macintosh/.test(text) ? "Mac" : "Computer";
  const browser = /Edg/.test(text) ? "Edge" : /OPR|Opera/.test(text) ? "Opera" : /SamsungBrowser/.test(text) ? "Samsung Internet" : /Firefox|FxiOS/.test(text) ? "Firefox" : /Chrome|CriOS/.test(text) ? "Chrome" : /Safari/.test(text) ? "Safari" : "";
  return [device, browser].filter(Boolean).join(", ");
};

export const canHearNews = () => typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const currentSubscription = async () => {
  if (!canHearNews()) return null;
  return (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
};

/** The address of this browser in the list of devices, or nothing. */
export const thisEndpoint = async () => (await currentSubscription())?.endpoint ?? null;

const toBytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (letter) => letter.charCodeAt(0));

const isMadeWith = (subscription: PushSubscription, publicKey: string) => {
  const used = new Uint8Array(subscription.options.applicationServerKey ?? new ArrayBuffer(0));
  const ours = toBytes(publicKey);
  return used.length === ours.length && used.every((byte, index) => byte === ours[index]);
};

const today = () => new Date().toDateString();

const save = async (subscription: PushSubscription, userId: string) => {
  const { p256dh, auth } = subscription.toJSON().keys ?? {};
  await apiFetch(devicesPath, { method: "POST", body: JSON.stringify({ endpoint: subscription.endpoint, p256dh, auth, name: deviceName() }) });
  localStorage.setItem(ownerKey, userId);
  localStorage.setItem(keptKey, today());
};

const subscribe = async (publicKey: string) => {
  const worker = await navigator.serviceWorker.ready;
  const before = await worker.pushManager.getSubscription();
  if (before && isMadeWith(before, publicKey)) return before;
  // The keys of our server have changed, and a browser takes only one pair.
  await before?.unsubscribe();
  return worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
};

/** Asks the browser, which asks the person. Must come straight from a tap, or an iPhone refuses. */
export const turnNewsOn = async (publicKey: string, userId: string): Promise<"on" | "blocked"> => {
  if ((await Notification.requestPermission()) !== "granted") return "blocked";
  await save(await subscribe(publicKey), userId);
  return "on";
};

/**
 * Says once a day "I am still here", because a phone from before a new password is not told anything anymore.
 * A browser where somebody else has signed in meanwhile goes quiet, and so does one that was taken off the list.
 */
export const keepNews = async (userId: string) => {
  if (getImpersonatorSession()) return;
  const subscription = await currentSubscription();
  if (!subscription) return;
  if (localStorage.getItem(ownerKey) !== userId) return void (await subscription.unsubscribe());
  if (localStorage.getItem(keptKey) === today()) return;

  const { data } = await apiFetch<NewsDevices>(devicesPath);
  if (!data) return;
  if (!isMadeWith(subscription, data.publicKey)) return save(await subscribe(data.publicKey), userId);
  if (data.devices.some(({ endpoint }) => endpoint === subscription.endpoint)) return save(subscription, userId);
  await subscription.unsubscribe();
};

/** Before signing out. A server that does not answer must not keep anybody signed in. */
export const silenceThisDevice = async () => {
  const work = async () => {
    const subscription = await currentSubscription();
    if (!subscription || getImpersonatorSession()) return;
    await Promise.allSettled([
      subscription.unsubscribe(),
      getToken() ? apiFetch(`${devicesPath}/forget`, { method: "POST", keepalive: true, body: JSON.stringify({ endpoint: subscription.endpoint }) }) : null
    ]);
    localStorage.removeItem(ownerKey);
    localStorage.removeItem(keptKey);
  };
  await Promise.race([work().catch(() => undefined), new Promise((resolve) => setTimeout(resolve, 2500))]);
};

/** The browser offers once, when the page opens, to put the admin on the home screen. We keep the offer. */
type InstallOffer = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let offer: InstallOffer | null = null;
const watchers = new Set<() => void>();

export const setInstallOffer = (next: InstallOffer | null) => {
  offer = next;
  watchers.forEach((tell) => tell());
};

export const readInstallOffer = () => offer;

export const watchInstallOffer = (tell: () => void) => {
  watchers.add(tell);
  return () => void watchers.delete(tell);
};

export const install = async () => {
  await offer?.prompt();
  if ((await offer?.userChoice)?.outcome === "accepted") setInstallOffer(null);
};
