import { dressCssVariables, storeLook, type StoreDress, type StoreLook } from "@shoppilot/shared";
import { useSyncExternalStore } from "react";
import { getStorefrontStorageItem, loadSiteSettings, setStorefrontStorageItem, useAnswer, type SiteSettings } from "./storefront";

const storageKey = "shoppilot_look";

/** The admin shows the store in a small window, to try a look before it is saved. */
export const isInWindow = () => typeof window !== "undefined" && window.parent !== window;

let tried: StoreDress | null = null;
const watchers = new Set<() => void>();
const watch = (watcher: () => void) => {
  watchers.add(watcher);
  return () => void watchers.delete(watcher);
};

const paint = (dress: StoreDress) => {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(dressCssVariables(dress))) root.style.setProperty(name, value);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", storeLook(dress.storeLook).colours.page);
};

const readDress = (value: unknown): StoreDress | null => {
  if (!value || typeof value !== "object") return null;
  const { storeLook: look, primaryColor, secondaryColor } = value as Record<string, unknown>;
  const text = (part: unknown) => (typeof part === "string" ? part : undefined);
  return { storeLook: text(look), primaryColor: text(primaryColor), secondaryColor: text(secondaryColor) };
};

/** Until this page is closed. The settings do not change it, and it is not remembered for the next visit. */
export const wearForNow = (dress: StoreDress) => {
  tried = dress;
  paint(dress);
  watchers.forEach((watcher) => watcher());
};

/** For what CSS alone cannot do, such as the place of the store's name. */
export const useStoreLook = (): StoreLook => {
  const saved = useAnswer<{ settings?: SiteSettings }>("/api/settings")?.settings;
  const trying = useSyncExternalStore(watch, () => tried, () => null);
  return storeLook((trying ?? saved)?.storeLook);
};

/** Dresses the store: at once as on the last visit, then as the settings say. */
export const applyLook = () => {
  try {
    const last = readDress(JSON.parse(getStorefrontStorageItem(storageKey) ?? "null"));
    if (last) paint(last);
  } catch {
    // Storage can be blocked or hold something old; the defaults in index.css stay.
  }

  void loadSiteSettings().then((settings) => {
    const dress = readDress(settings);
    if (!dress || tried || !(dress.storeLook || dress.primaryColor || dress.secondaryColor)) return;
    paint(dress);
    try {
      setStorefrontStorageItem(storageKey, JSON.stringify(dress));
    } catch {
      // Only costs the head start on the next visit.
    }
  });

  if (!isInWindow()) return;
  document.documentElement.classList.add("no-scrollbar");
  // Only names of our own looks and plain colours come through, so nobody can do harm with it.
  window.addEventListener("message", ({ source, data }) => {
    const dress = source === window.parent && data?.type === "shoppilot-try-look" ? readDress(data.dress) : null;
    if (dress) wearForNow(dress);
  });
  window.parent.postMessage({ type: "shoppilot-ready-for-look" }, "*");
};
