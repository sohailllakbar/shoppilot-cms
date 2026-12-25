"use client";

import { ArrowDown, ArrowUp, CalendarDays, Clock, Copy, Eye, EyeOff, GripVertical, LayoutGrid, Link as LinkIcon, Megaphone, Palette, Pencil, Plus, RotateCcw, Save, Trash2, X, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { AdminLayout } from "../components/AdminLayout";
import { AuthGuard } from "../components/AuthGuard";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { fillFreeDelivery, formatFreeDelivery, freeDeliveryToken, usesFreeDelivery, withSettingsAmount, wrongFreeDeliveryAmount, type FreeDeliverySettings } from "./freeDelivery";
import type {
  AnnouncementBarHeight,
  AnnouncementBarSettings,
  AnnouncementBarStyle,
  AnnouncementDirection,
  AnnouncementFontSize,
  AnnouncementItem,
  AnnouncementItemResponse,
  AnnouncementItemsResponse,
  AnnouncementPosition,
  AnnouncementScrollSpeed,
  AnnouncementSettingsResponse,
  AnnouncementTarget
} from "./types";
import { toStoreDay } from "../lib/storeDay";
import { useStoreSettings } from "../lib/useMoney";

const defaultSettings: AnnouncementBarSettings = {
  _id: "",
  isEnabled: true,
  enableMarquee: true,
  scrollSpeed: "medium",
  direction: "left",
  pauseOnHover: true,
  showSeparator: true,
  separator: "\u2022",
  backgroundColor: "#111827",
  textColor: "#ffffff",
  fontSize: "medium",
  barHeight: "normal",
  isFullWidth: true,
  showCloseButton: false,
  rememberClose: false,
  position: "top",
  barStyle: "marquee",
  countdownEndDate: null,
  countdownLabel: "Offer ends in",
  createdAt: "",
  updatedAt: ""
};

// The top-bar layout catalog a merchant picks from \u2014 five distinct
// behaviors, not just a color/size tweak. Storefront rendering for each
// lives in components/AnnouncementBar.tsx; keep the two in sync.
const barStyleCatalog: Array<{ id: AnnouncementBarStyle; title: string; description: string }> = [
  { id: "marquee", title: "Scrolling Marquee", description: "Every message scrolls continuously across the bar." },
  { id: "fade_rotator", title: "Fade Rotator", description: "One message at a time, cross-fading to the next." },
  { id: "static_row", title: "Static Row", description: "All messages shown at once, evenly spaced, no motion." },
  { id: "countdown", title: "Countdown", description: "A headline plus a live countdown to a deadline." },
  { id: "split_segments", title: "Split Segments", description: "Up to three messages in fixed left / center / right slots." }
];

// Which behavior-specific controls are relevant for each bar style, so the
// form only shows settings that actually affect what's rendered.
const barStyleFieldVisibility: Record<AnnouncementBarStyle, { enableMarquee: boolean; scrollSpeed: boolean; direction: boolean; pauseOnHover: boolean; separator: boolean; countdown: boolean }> = {
  marquee: { enableMarquee: true, scrollSpeed: true, direction: true, pauseOnHover: true, separator: true, countdown: false },
  fade_rotator: { enableMarquee: false, scrollSpeed: true, direction: false, pauseOnHover: false, separator: false, countdown: false },
  static_row: { enableMarquee: false, scrollSpeed: false, direction: false, pauseOnHover: false, separator: true, countdown: false },
  countdown: { enableMarquee: false, scrollSpeed: false, direction: false, pauseOnHover: false, separator: false, countdown: true },
  split_segments: { enableMarquee: false, scrollSpeed: false, direction: false, pauseOnHover: false, separator: false, countdown: false }
};

const buildExampleItem = (id: string, overrides: Partial<AnnouncementItem>): AnnouncementItem => ({
  _id: id,
  text: "",
  icon: "",
  href: "",
  target: "same_tab",
  isActive: true,
  sortOrder: 0,
  alwaysShow: true,
  startDate: null,
  endDate: null,
  isHighlighted: false,
  badgeText: "",
  badgeBackgroundColor: "#ef4444",
  badgeTextColor: "#ffffff",
  createdAt: "",
  updatedAt: "",
  ...overrides
});

// A general-purpose trio used to demo marquee / fade rotator / static row —
// styles that just display however many messages exist. Countdown and split
// segments get their own sets below, tailored to what each style needs.
const genericExampleItems: AnnouncementItem[] = [
  buildExampleItem("example-free-delivery", { icon: "🚚", badgeText: "FREE", text: `Free delivery on orders over ${freeDeliveryToken}` }),
  buildExampleItem("example-new-arrivals", { icon: "✨", badgeText: "NEW", text: "New arrivals dropping every week", isHighlighted: true }),
  buildExampleItem("example-sale", { icon: "🔥", badgeText: "SALE", text: "Up to 40% off selected styles" })
];

const countdownExampleItems: AnnouncementItem[] = [buildExampleItem("example-countdown", { icon: "⚡", badgeText: "FLASH SALE", text: "Ends soon — shop before it's gone", isHighlighted: true })];

const splitSegmentsExampleItems: AnnouncementItem[] = [
  buildExampleItem("example-segment-left", { icon: "🚚", text: `Free shipping over ${freeDeliveryToken}` }),
  buildExampleItem("example-segment-center", { icon: "🔥", badgeText: "SALE", text: "Flash sale — 24 hours only", isHighlighted: true }),
  buildExampleItem("example-segment-right", { icon: "⭐", text: "Rated 4.8/5 by 2,000+ customers" })
];

const styleExampleItems: Record<AnnouncementBarStyle, AnnouncementItem[]> = {
  marquee: genericExampleItems,
  fade_rotator: genericExampleItems,
  static_row: genericExampleItems,
  countdown: countdownExampleItems,
  split_segments: splitSegmentsExampleItems
};

// A rolling "3 days from now" so the countdown example always looks like a
// live, urgent offer rather than a fixed date that goes stale.
const exampleCountdownEndDate = () => new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

const emptyForm = {
  text: "",
  icon: "",
  href: "",
  target: "same_tab" as AnnouncementTarget,
  isActive: true,
  sortOrder: "0",
  alwaysShow: true,
  startDate: "",
  endDate: "",
  isHighlighted: false,
  badgeText: "",
  badgeBackgroundColor: "#ef4444",
  badgeTextColor: "#ffffff"
};

type AnnouncementForm = typeof emptyForm;
type AnnouncementLinkMode = "no_link" | "website_page" | "custom_url";

const messageCharacterLimit = 120;

const speedOptions: Array<{ label: string; value: AnnouncementScrollSpeed }> = [
  { label: "Slow", value: "slow" },
  { label: "Medium", value: "medium" },
  { label: "Fast", value: "fast" }
];

const directionOptions: Array<{ label: string; value: AnnouncementDirection }> = [
  { label: "Right to Left", value: "left" },
  { label: "Left to Right", value: "right" }
];

const fontSizeOptions: Array<{ label: string; value: AnnouncementFontSize }> = [
  { label: "Small", value: "small" },
  { label: "Medium", value: "medium" },
  { label: "Large", value: "large" }
];

const heightOptions: Array<{ label: string; value: AnnouncementBarHeight }> = [
  { label: "Compact", value: "compact" },
  { label: "Normal", value: "normal" },
  { label: "Large", value: "large" }
];

const targetOptions: Array<{ label: string; value: AnnouncementTarget }> = [
  { label: "Same Tab", value: "same_tab" },
  { label: "New Tab", value: "new_tab" }
];

const linkModeOptions: Array<{ label: string; value: AnnouncementLinkMode; help: string }> = [
  { label: "No Link", value: "no_link", help: "Message is not clickable" },
  { label: "Website Page", value: "website_page", help: "Use paths like /products" },
  { label: "Custom URL", value: "custom_url", help: "Use full website links" }
];

const positionOptions: Array<{ label: string; value: AnnouncementPosition }> = [
  { label: "Top of Website", value: "top" },
  { label: "Below Header", value: "below_header" }
];

// icon is a single emoji, not a word — it renders inside a small round chip
// on the storefront (see AnnouncementBar.tsx), so anything longer than a
// couple of characters overflows it. These examples double as the reference
// for what "correct" looks like.
const announcementExamples = [
  { label: "Free delivery", text: `Free delivery on orders over ${freeDeliveryToken}`, icon: "🚚", href: "/shipping" },
  { label: "New collection", text: "New Eid collection is live", icon: "✨", href: "/collections/eid-collection" },
  { label: "Easy returns", text: "Easy 7-day returns on selected items", icon: "↩️", href: "/pages/returns" },
  { label: "Sale offer", text: "Limited-time sale up to 40% off", icon: "🔥", href: "/collections/sale" }
];

// WCAG 2.x relative-luminance contrast ratio (the same formula behind every
// browser accessibility inspector) — computed live as a merchant picks
// colors, rather than letting them ship an announcement nobody can read.
const hexColorRegex = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
const hexToRgb = (hex: string) => {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3 ? normalized.split("").map((c) => c + c).join("") : normalized;
  const num = Number.parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
};
const relativeLuminance = ({ r, g, b }: { r: number; g: number; b: number }) => {
  const channel = (value: number) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const contrastRatio = (hexA: string, hexB: string): number | null => {
  if (!hexColorRegex.test(hexA) || !hexColorRegex.test(hexB)) return null;
  const luminanceA = relativeLuminance(hexToRgb(hexA));
  const luminanceB = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(luminanceA, luminanceB);
  const darker = Math.min(luminanceA, luminanceB);
  return (lighter + 0.05) / (darker + 0.05);
};
const wcagAaMinimumContrast = 4.5;

const formatDate = (value: string | null) => (value ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(value)) : "");
const speedDuration: Record<AnnouncementScrollSpeed, string> = {
  slow: "42s",
  medium: "28s",
  fast: "16s"
};
const fontSizeClass: Record<AnnouncementFontSize, string> = {
  small: "text-xs",
  medium: "text-sm",
  large: "text-base"
};
const heightClass: Record<AnnouncementBarHeight, string> = {
  compact: "min-h-8",
  normal: "min-h-10",
  large: "min-h-12"
};

const formFromItem = (item: AnnouncementItem, timeZone?: string): AnnouncementForm => ({
  text: item.text,
  icon: item.icon,
  href: item.href,
  target: item.target,
  isActive: item.isActive,
  sortOrder: String(item.sortOrder),
  alwaysShow: item.alwaysShow,
  startDate: toStoreDay(item.startDate, timeZone),
  endDate: toStoreDay(item.endDate, timeZone),
  isHighlighted: item.isHighlighted ?? false,
  badgeText: item.badgeText || "",
  badgeBackgroundColor: item.badgeBackgroundColor || "#ef4444",
  badgeTextColor: item.badgeTextColor || "#ffffff"
});

const linkModeFromHref = (href: string): AnnouncementLinkMode => {
  if (!href) return "no_link";
  if (href.startsWith("/")) return "website_page";
  return "custom_url";
};

const isValidLinkForMode = (href: string, linkMode: AnnouncementLinkMode) => {
  if (linkMode === "no_link") return true;
  if (linkMode === "website_page") return href.startsWith("/");
  return /^https?:\/\/[^\s]+$/i.test(href);
};

type EffectiveStatus = "Hidden" | "Always show" | "Upcoming" | "Live now" | "Expired" | "Scheduled";

const computeEffectiveStatus = ({ isActive, alwaysShow, startDate, endDate }: { isActive: boolean; alwaysShow: boolean; startDate: string | null; endDate: string | null }): EffectiveStatus => {
  if (!isActive) return "Hidden";
  if (alwaysShow) return "Always show";
  if (!startDate || !endDate) return "Scheduled";

  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (now < start) return "Upcoming";
  if (now > end) return "Expired";
  return "Live now";
};

// The form's startDate/endDate are still raw <input type="date"> strings
// while a merchant is editing (not yet the store-local instants the backend
// computes on save — see announcementBar.service.ts's resolveScheduleBoundary),
// so this preview can be off by a few hours right at a day boundary. It's a
// live-editing convenience, not the source of truth; itemEffectiveStatus
// below (used for already-saved items) compares real server-computed
// instants and has no such imprecision.
const scheduleStatus = (form: AnnouncementForm): EffectiveStatus =>
  computeEffectiveStatus({ isActive: form.isActive, alwaysShow: form.alwaysShow, startDate: form.startDate || null, endDate: form.endDate || null });

const itemEffectiveStatus = (item: AnnouncementItem): EffectiveStatus =>
  computeEffectiveStatus({ isActive: item.isActive, alwaysShow: item.alwaysShow, startDate: item.startDate, endDate: item.endDate });

const payloadFromForm = (form: AnnouncementForm) => ({
  text: form.text,
  icon: form.icon,
  href: form.href,
  target: form.target,
  isActive: form.isActive,
  sortOrder: Number(form.sortOrder),
  alwaysShow: form.alwaysShow,
  startDate: form.alwaysShow ? null : form.startDate || null,
  endDate: form.alwaysShow ? null : form.endDate || null,
  isHighlighted: form.isHighlighted,
  badgeText: form.badgeText,
  badgeBackgroundColor: form.badgeBackgroundColor,
  badgeTextColor: form.badgeTextColor
});

export default function AnnouncementBarPage() {
  const store = useStoreSettings();
  const [settings, setSettings] = useState<AnnouncementBarSettings>(defaultSettings);
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [delivery, setDelivery] = useState<FreeDeliverySettings | null>(null);
  const [fixingId, setFixingId] = useState("");
  const [form, setForm] = useState<AnnouncementForm>(emptyForm);
  const [linkMode, setLinkMode] = useState<AnnouncementLinkMode>("no_link");
  const [editingId, setEditingId] = useState("");
  const [deletingItem, setDeletingItem] = useState<AnnouncementItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isSavingItem, setIsSavingItem] = useState(false);
  const [isOrdering, setIsOrdering] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkActing, setIsBulkActing] = useState(false);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const activePreviewItems = useMemo(() => items.filter((item) => item.isActive), [items]);
  const scheduledItems = useMemo(() => items.filter((item) => !item.alwaysShow), [items]);
  const clickableItems = useMemo(() => items.filter((item) => Boolean(item.href)), [items]);
  // Nothing real to show yet — fall back to a professional example for
  // whichever style is selected, so a merchant sees what "good" looks like
  // for that style before writing their own messages.
  const isPreviewingExample = activePreviewItems.length === 0;
  const shownText = (text: string) => fillFreeDelivery(text, delivery);
  const isDeliveryOff = delivery !== null && delivery.freeDeliveryThreshold <= 0;
  // Same rule as the storefront: a message that needs the amount is left out while free delivery is off.
  const previewBarItems = (isPreviewingExample ? styleExampleItems[settings.barStyle] : activePreviewItems)
    .filter((item) => !(isDeliveryOff && usesFreeDelivery(item.text)))
    .map((item) => ({ ...item, text: shownText(item.text) }));
  const wrongPromises = items.flatMap((item) => {
    const amount = item.isActive ? wrongFreeDeliveryAmount(item.text, delivery) : null;
    return amount ? [{ item, amount }] : [];
  });
  const formWrongAmount = wrongFreeDeliveryAmount(form.text, delivery);

  const loadAnnouncementBar = async () => {
    setIsLoading(true);
    setError("");
    try {
      const [settingsResponse, itemsResponse, storeResponse] = await Promise.all([
        apiFetch<AnnouncementSettingsResponse>("/api/cms/announcement-bar/settings"),
        apiFetch<AnnouncementItemsResponse>("/api/cms/announcement-bar/items"),
        // Only used for hints, so the page still works without it.
        apiFetch<{ settings: FreeDeliverySettings }>("/api/settings").catch(() => null)
      ]);
      setDelivery(storeResponse?.data?.settings ?? null);
      setSettings({ ...defaultSettings, ...(settingsResponse.data?.settings ?? {}) });
      setItems(itemsResponse.data?.items ?? []);
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, "Unable to load announcement bar"));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAnnouncementBar();
  }, []);

  const updateSettings = <TKey extends keyof AnnouncementBarSettings>(field: TKey, value: AnnouncementBarSettings[TKey]) => {
    setSettings((current) => ({ ...current, [field]: value }));
  };

  const updateForm = (field: keyof AnnouncementForm, value: string | boolean) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const saveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingSettings(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<AnnouncementSettingsResponse>("/api/cms/announcement-bar/settings", {
        method: "PATCH",
        body: JSON.stringify({
          isEnabled: settings.isEnabled,
          enableMarquee: settings.enableMarquee,
          scrollSpeed: settings.scrollSpeed,
          direction: settings.direction,
          pauseOnHover: settings.pauseOnHover,
          showSeparator: settings.showSeparator,
          separator: settings.separator,
          backgroundColor: settings.backgroundColor,
          textColor: settings.textColor,
          fontSize: settings.fontSize,
          barHeight: settings.barHeight,
          isFullWidth: settings.isFullWidth,
          showCloseButton: settings.showCloseButton,
          rememberClose: settings.rememberClose,
          position: settings.position,
          barStyle: settings.barStyle,
          countdownEndDate: settings.barStyle === "countdown" ? toStoreDay(settings.countdownEndDate, store?.timezone) || null : null,
          countdownLabel: settings.countdownLabel
        })
      });
      setSettings({ ...defaultSettings, ...(response.data?.settings ?? settings) });
      setMessage("Announcement settings saved successfully.");
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Unable to save announcement settings"));
    } finally {
      setIsSavingSettings(false);
    }
  };

  const resetSettings = async () => {
    setIsSavingSettings(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<AnnouncementSettingsResponse>("/api/cms/announcement-bar/settings/reset", {
        method: "POST"
      });
      setSettings({ ...defaultSettings, ...(response.data?.settings ?? {}) });
      setMessage("Announcement settings saved successfully.");
    } catch (resetError) {
      setError(getApiErrorMessage(resetError, "Unable to reset announcement settings"));
    } finally {
      setIsSavingSettings(false);
    }
  };

  const openCreateForm = () => {
    setEditingId("");
    setForm({ ...emptyForm, sortOrder: String(items.length) });
    setLinkMode("no_link");
    setIsFormOpen(true);
    setMessage("");
    setError("");
  };

  const openEditForm = (item: AnnouncementItem) => {
    setEditingId(item._id);
    setForm(formFromItem(item, store?.timezone));
    setLinkMode(linkModeFromHref(item.href));
    setIsFormOpen(true);
    setMessage("");
    setError("");
  };

  const updateLinkMode = (value: AnnouncementLinkMode) => {
    setLinkMode(value);
    if (value === "no_link") {
      updateForm("href", "");
    }
  };

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.text.trim()) {
      setMessage("");
      setError("Announcement message is required.");
      return;
    }

    if (form.text.trim().length > messageCharacterLimit) {
      setMessage("");
      setError("Announcement message should be short and clear.");
      return;
    }

    if (!isValidLinkForMode(form.href.trim(), linkMode)) {
      setMessage("");
      setError("Please enter a valid link.");
      return;
    }

    if (!form.alwaysShow) {
      if (!form.startDate || !form.endDate) {
        setMessage("");
        setError("Start date and end date are required when Always Show is turned off.");
        return;
      }

      if (new Date(form.endDate) < new Date(form.startDate)) {
        setMessage("");
        setError("End date cannot be before start date.");
        return;
      }
    }

    setIsSavingItem(true);
    setMessage("");
    setError("");
    try {
      // Applied straight from each endpoint's own response rather than
      // re-fetching the whole list afterward — every mutation below follows
      // the same shape: update local state from what the server actually
      // saved, with a rollback on failure where the change was optimistic.
      if (editingId) {
        const response = await apiFetch<AnnouncementItemResponse>(`/api/cms/announcement-bar/items/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payloadFromForm(form))
        });
        const updated = response.data?.item;
        if (updated) setItems((current) => current.map((candidate) => (candidate._id === updated._id ? updated : candidate)));
        setMessage("Announcement updated successfully.");
      } else {
        const response = await apiFetch<AnnouncementItemResponse>("/api/cms/announcement-bar/items", {
          method: "POST",
          body: JSON.stringify(payloadFromForm(form))
        });
        const created = response.data?.item;
        if (created) setItems((current) => [...current, created].sort((a, b) => a.sortOrder - b.sortOrder));
        setMessage("Announcement created successfully.");
      }
      setIsFormOpen(false);
      setEditingId("");
      setForm(emptyForm);
      setLinkMode("no_link");
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, "Unable to save announcement"));
    } finally {
      setIsSavingItem(false);
    }
  };

  const fixDeliveryAmount = async (item: AnnouncementItem) => {
    setMessage("");
    setError("");
    setFixingId(item._id);
    try {
      const response = await apiFetch<AnnouncementItemResponse>(`/api/cms/announcement-bar/items/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ text: withSettingsAmount(item.text) })
      });
      const updated = response.data?.item;
      if (updated) setItems((current) => current.map((candidate) => (candidate._id === updated._id ? updated : candidate)));
      setMessage("The message now always shows the amount from Settings.");
    } catch (fixError) {
      setError(getApiErrorMessage(fixError, "Unable to update the message"));
    } finally {
      setFixingId("");
    }
  };

  const updateItemStatus = async (item: AnnouncementItem) => {
    setMessage("");
    setError("");
    const previousItems = items;
    const nextIsActive = !item.isActive;
    setItems((current) => current.map((candidate) => (candidate._id === item._id ? { ...candidate, isActive: nextIsActive } : candidate)));
    try {
      const response = await apiFetch<AnnouncementItemResponse>(`/api/cms/announcement-bar/items/${item._id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextIsActive })
      });
      const updated = response.data?.item;
      if (updated) setItems((current) => current.map((candidate) => (candidate._id === updated._id ? updated : candidate)));
      setMessage("Announcement status updated successfully.");
    } catch (statusError) {
      setItems(previousItems);
      setError(getApiErrorMessage(statusError, "Unable to update announcement status"));
    }
  };

  const duplicateItem = async (item: AnnouncementItem) => {
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<AnnouncementItemResponse>("/api/cms/announcement-bar/items", {
        method: "POST",
        body: JSON.stringify({
          text: `${item.text} (copy)`.slice(0, messageCharacterLimit),
          icon: item.icon,
          href: item.href,
          target: item.target,
          isActive: item.isActive,
          sortOrder: items.length,
          alwaysShow: item.alwaysShow,
          startDate: item.startDate,
          endDate: item.endDate,
          isHighlighted: item.isHighlighted,
          badgeText: item.badgeText,
          badgeBackgroundColor: item.badgeBackgroundColor,
          badgeTextColor: item.badgeTextColor
        })
      });
      const created = response.data?.item;
      if (created) setItems((current) => [...current, created].sort((a, b) => a.sortOrder - b.sortOrder));
      setMessage("Announcement duplicated successfully.");
    } catch (duplicateError) {
      setError(getApiErrorMessage(duplicateError, "Unable to duplicate announcement"));
    }
  };

  // Shared by the up/down buttons and drag-and-drop below: apply the new
  // order to local state immediately so the table feels instant, persist it,
  // then reconcile with the server's own ordering (or roll back on failure).
  const persistReorder = async (reorderedItems: AnnouncementItem[]) => {
    const previousItems = items;
    setItems(reorderedItems);
    const payload = reorderedItems.map((candidate, index) => ({ id: candidate._id, sortOrder: index }));

    setIsOrdering(true);
    setMessage("");
    setError("");
    try {
      const response = await apiFetch<AnnouncementItemsResponse>("/api/cms/announcement-bar/items/reorder", {
        method: "PATCH",
        body: JSON.stringify({ items: payload })
      });
      setItems(response.data?.items ?? reorderedItems);
      setMessage("Announcement order updated successfully.");
    } catch (orderError) {
      setItems(previousItems);
      setError(getApiErrorMessage(orderError, "Unable to update announcement order"));
    } finally {
      setIsOrdering(false);
    }
  };

  const moveItem = (item: AnnouncementItem, direction: -1 | 1) => {
    const currentIndex = items.findIndex((candidate) => candidate._id === item._id);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= items.length) return;
    const reorderedItems = [...items];
    const [movedItem] = reorderedItems.splice(currentIndex, 1);
    if (!movedItem) return;
    reorderedItems.splice(nextIndex, 0, movedItem);
    void persistReorder(reorderedItems);
  };

  const dropItemOn = (targetId: string) => {
    const draggedId = dragItemId;
    setDragItemId(null);
    if (!draggedId || draggedId === targetId) return;
    const currentIndex = items.findIndex((candidate) => candidate._id === draggedId);
    const targetIndex = items.findIndex((candidate) => candidate._id === targetId);
    if (currentIndex < 0 || targetIndex < 0) return;
    const reorderedItems = [...items];
    const [movedItem] = reorderedItems.splice(currentIndex, 1);
    if (!movedItem) return;
    reorderedItems.splice(targetIndex, 0, movedItem);
    void persistReorder(reorderedItems);
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedIds((current) => (current.size === items.length ? new Set() : new Set(items.map((item) => item._id))));
  };

  const clearSelection = () => setSelectedIds(new Set());

  const bulkSetActive = async (isActive: boolean) => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    setIsBulkActing(true);
    setMessage("");
    setError("");
    const previousItems = items;
    setItems((current) => current.map((item) => (selectedIds.has(item._id) ? { ...item, isActive } : item)));
    try {
      const responses = await Promise.all(
        ids.map((id) =>
          apiFetch<AnnouncementItemResponse>(`/api/cms/announcement-bar/items/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ isActive })
          })
        )
      );
      const updatedById = new Map(responses.map((response) => [response.data?.item?._id, response.data?.item]).filter((entry): entry is [string, AnnouncementItem] => Boolean(entry[0] && entry[1])));
      setItems((current) => current.map((item) => updatedById.get(item._id) ?? item));
      setMessage(`${ids.length} announcement${ids.length === 1 ? "" : "s"} ${isActive ? "activated" : "deactivated"} successfully.`);
      clearSelection();
    } catch (bulkError) {
      setItems(previousItems);
      setError(getApiErrorMessage(bulkError, "Unable to update selected announcements"));
    } finally {
      setIsBulkActing(false);
    }
  };

  const bulkDelete = async () => {
    const ids = Array.from(selectedIds);
    if (!ids.length) return;
    setIsBulkActing(true);
    setMessage("");
    setError("");
    const previousItems = items;
    setItems((current) => current.filter((item) => !selectedIds.has(item._id)));
    try {
      await Promise.all(ids.map((id) => apiFetch(`/api/cms/announcement-bar/items/${id}`, { method: "DELETE" })));
      setMessage(`${ids.length} announcement${ids.length === 1 ? "" : "s"} deleted successfully.`);
      clearSelection();
      setIsBulkDeleteConfirmOpen(false);
    } catch (bulkError) {
      setItems(previousItems);
      setError(getApiErrorMessage(bulkError, "Unable to delete selected announcements"));
    } finally {
      setIsBulkActing(false);
    }
  };

  const deleteItem = async () => {
    if (!deletingItem) return;
    setMessage("");
    setError("");
    const previousItems = items;
    const targetId = deletingItem._id;
    setItems((current) => current.filter((item) => item._id !== targetId));
    setSelectedIds((current) => {
      if (!current.has(targetId)) return current;
      const next = new Set(current);
      next.delete(targetId);
      return next;
    });
    setDeletingItem(null);
    try {
      await apiFetch(`/api/cms/announcement-bar/items/${targetId}`, { method: "DELETE" });
      setMessage("Announcement deleted successfully.");
    } catch (deleteError) {
      setItems(previousItems);
      setError(getApiErrorMessage(deleteError, "Unable to delete announcement"));
    }
  };

  return (
    <AuthGuard>
      <AdminLayout>
        <div className="mx-auto max-w-[1800px] space-y-5 px-3 py-5 pb-24 sm:px-4 lg:px-5">
          <section className="overflow-hidden rounded-3xl border border-zinc-800 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_34%),linear-gradient(135deg,#09090b_0%,#18181b_100%)] shadow-2xl">
            <div className="flex flex-col justify-between gap-5 p-5 sm:p-6 lg:flex-row lg:items-start">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300">
                  <Megaphone className="h-3.5 w-3.5" />
                  Storewide message builder
                </div>
                <p className="font-admin-mono mt-5 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-400">Home Page Builder</p>
                <h1 className="font-admin-heading mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">Announcement Bar</h1>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-zinc-400 sm:text-base">Create concise store updates, control their schedule, and preview the exact customer experience.</p>
              </div>
              <button type="button" onClick={openCreateForm} className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-2xl border border-emerald-400 bg-emerald-400 px-5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-300 sm:w-auto">
                <Plus className="h-4 w-4" />
                Add announcement
              </button>
            </div>
            <div className="grid border-t border-zinc-800 bg-zinc-900/40 sm:grid-cols-2 xl:grid-cols-4">
              <DashboardMetric label="Bar status" value={settings.isEnabled ? "Enabled" : "Hidden"} tone={settings.isEnabled ? "success" : "muted"} />
              <DashboardMetric label="Active messages" value={`${activePreviewItems.length}/${items.length}`} tone={activePreviewItems.length ? "success" : "muted"} />
              <DashboardMetric label="Scheduled" value={`${scheduledItems.length}`} tone={scheduledItems.length ? "warning" : "muted"} />
              <DashboardMetric label="Clickable" value={`${clickableItems.length}`} tone={clickableItems.length ? "info" : "muted"} />
            </div>
          </section>

          {message ? <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-300">{message}</div> : null}
          {error ? <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-300">{error}</div> : null}
          {delivery ? wrongPromises.map(({ item, amount }) => (
            <section key={item._id} className="flex flex-col gap-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-base leading-7 text-amber-100">
                <strong className="font-semibold">Customers are promised something checkout does not do.</strong>{" "}
                &ldquo;{item.text}&rdquo; says {amount}, but {isDeliveryOff ? "free delivery is switched off in Settings" : `checkout gives free delivery from ${formatFreeDelivery(delivery)}`}.
              </div>
              {isDeliveryOff ? (
                <button type="button" onClick={() => openEditForm(item)} className="min-h-11 shrink-0 rounded-xl border border-amber-400/50 px-5 text-sm font-semibold text-amber-100 transition hover:bg-amber-400/10">Edit message</button>
              ) : (
                <button type="button" disabled={Boolean(fixingId)} onClick={() => void fixDeliveryAmount(item)} className="min-h-11 shrink-0 rounded-xl border border-amber-400/50 px-5 text-sm font-semibold text-amber-100 transition hover:bg-amber-400/10 disabled:opacity-60">
                  {fixingId === item._id ? "Saving..." : `Show ${formatFreeDelivery(delivery)}`}
                </button>
              )}
            </section>
          )) : null}

          <section className="min-w-0 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0">
                <p className="font-admin-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-400">Storefront Result</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <h2 className="font-admin-heading text-xl font-semibold text-white">Live Preview</h2>
                  {isPreviewingExample ? <span className="rounded-full border border-sky-800 bg-sky-950/50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sky-300">Example preview</span> : null}
                </div>
                <p className="mt-1 text-sm text-zinc-400">
                  {isPreviewingExample ? "No active messages yet — here's what this style looks like with sample content. Add a message below to replace it." : "Shown at full width to match how it actually looks on your storefront."}
                </p>
              </div>
              <p className="max-w-xs text-xs leading-5 text-zinc-500 sm:text-right">One short message per announcement reads best — keep delivery, sale, and collection updates as separate rows.</p>
            </div>
            {/* Inline style, not just bg-white: the admin-dark-surface retrofit
                (see AdminLayout.tsx) force-darkens any .bg-white element admin-wide,
                which would otherwise turn this "real storefront" canvas dark. Inline
                styles win over any stylesheet rule regardless of specificity. */}
            <div className="mt-5 overflow-hidden rounded-2xl border border-zinc-700 bg-white p-3" style={{ backgroundColor: "#ffffff" }}>
              <PreviewBar settings={settings} items={previewBarItems} exampleCountdownEndDate={isPreviewingExample ? exampleCountdownEndDate() : undefined} />
            </div>
          </section>

          <form onSubmit={saveSettings} className="min-w-0 rounded-3xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl sm:p-6">
            <div className="border-b border-zinc-800 pb-4">
              <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 1</p>
              <h2 className="font-admin-heading text-xl font-semibold text-white">Appearance &amp; behavior</h2>
              <p className="mt-1 text-sm text-zinc-400">Set visibility, movement, colors, size, and dismiss behavior.</p>
            </div>

            <div className="mt-5 space-y-4">
              <ToggleField label="Show announcement bar" help="Display this bar across the storefront." checked={settings.isEnabled} onChange={(value) => updateSettings("isEnabled", value)} />

              <SettingsGroup icon={Megaphone} title="Bar Style" description="Pick how messages are presented at the top of your storefront." contentClassName="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                {barStyleCatalog.map((option) => {
                  const isSelected = settings.barStyle === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => updateSettings("barStyle", option.id)}
                      className={`rounded-2xl border px-4 py-3 text-left transition ${isSelected ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 bg-zinc-900 hover:border-zinc-500"}`}
                    >
                      <span className={`block text-sm font-semibold ${isSelected ? "text-emerald-300" : "text-white"}`}>{option.title}</span>
                      <span className="mt-1 block text-xs leading-4 text-zinc-500">{option.description}</span>
                    </button>
                  );
                })}
              </SettingsGroup>

              {barStyleFieldVisibility[settings.barStyle].enableMarquee || barStyleFieldVisibility[settings.barStyle].scrollSpeed || barStyleFieldVisibility[settings.barStyle].direction || barStyleFieldVisibility[settings.barStyle].pauseOnHover || barStyleFieldVisibility[settings.barStyle].separator || barStyleFieldVisibility[settings.barStyle].countdown ? (
                <SettingsGroup icon={Clock} title="Motion & Timing" description="Controls specific to the selected bar style.">
                  {barStyleFieldVisibility[settings.barStyle].enableMarquee ? <ToggleField label="Move messages automatically" help="Continuously scroll active messages across the bar." checked={settings.enableMarquee} onChange={(value) => updateSettings("enableMarquee", value)} /> : null}
                  {barStyleFieldVisibility[settings.barStyle].scrollSpeed ? <SelectField label={settings.barStyle === "fade_rotator" ? "Rotation Speed" : "Scrolling Speed"} help={settings.barStyle === "fade_rotator" ? "Choose how long each message stays before fading to the next." : "Choose how fast the announcement text should move."} value={settings.scrollSpeed} options={speedOptions} onChange={(value) => updateSettings("scrollSpeed", value)} /> : null}
                  {barStyleFieldVisibility[settings.barStyle].direction ? <SelectField label="Scrolling Direction" help="Choose the direction in which announcements should move." value={settings.direction} options={directionOptions} onChange={(value) => updateSettings("direction", value)} /> : null}
                  {barStyleFieldVisibility[settings.barStyle].pauseOnHover ? <ToggleField label="Pause on hover" help="Pause movement while a customer points at the bar." checked={settings.pauseOnHover} onChange={(value) => updateSettings("pauseOnHover", value)} /> : null}
                  {barStyleFieldVisibility[settings.barStyle].separator ? (
                    <>
                      <ToggleField label="Separate messages" help="Place a small symbol between each announcement." checked={settings.showSeparator} onChange={(value) => updateSettings("showSeparator", value)} />
                      <TextField label="Separator Symbol" help="Example: dot, vertical bar, star, or sparkle." value={settings.separator} maxLength={4} onChange={(value) => updateSettings("separator", value)} />
                    </>
                  ) : null}
                  {barStyleFieldVisibility[settings.barStyle].countdown ? (
                    <>
                      <TextField label="Countdown Label" help="Text shown before the timer, e.g. 'Sale ends in'." value={settings.countdownLabel} maxLength={40} onChange={(value) => updateSettings("countdownLabel", value)} />
                      <TextField label="Countdown Ends" help="The last day of the offer. The countdown reaches zero at midnight." type="date" value={toStoreDay(settings.countdownEndDate, store?.timezone)} onChange={(value) => updateSettings("countdownEndDate", value)} />
                    </>
                  ) : null}
                </SettingsGroup>
              ) : null}

              <SettingsGroup icon={Palette} title="Appearance" description="Colors and text sizing.">
                <SelectField label="Text Size" help="Choose how large the announcement text should appear." value={settings.fontSize} options={fontSizeOptions} onChange={(value) => updateSettings("fontSize", value)} />
                <ColorField label="Background Color" help="Choose the background color of the announcement bar." value={settings.backgroundColor} onChange={(value) => updateSettings("backgroundColor", value)} />
                <ColorField label="Text Color" help="Choose the text color of the announcement messages." value={settings.textColor} onChange={(value) => updateSettings("textColor", value)} />
                <ContrastNote colorA={settings.backgroundColor} colorB={settings.textColor} />
              </SettingsGroup>

              <SettingsGroup icon={LayoutGrid} title="Layout & Position" description="Where and how large the bar appears.">
                <SelectField label="Bar Height" help="Choose the height of the announcement bar." value={settings.barHeight} options={heightOptions} onChange={(value) => updateSettings("barHeight", value)} />
                <ToggleField label="Full-width bar" help="Extend the announcement background across the storefront." checked={settings.isFullWidth} onChange={(value) => updateSettings("isFullWidth", value)} />
                <SelectField label="Bar Position" help="Choose where the announcement bar should appear." value={settings.position} options={positionOptions} onChange={(value) => updateSettings("position", value)} />
              </SettingsGroup>

              <SettingsGroup icon={XCircle} title="Dismiss Behavior" description="Let customers close the bar, and remember their choice.">
                <ToggleField label="Allow customers to dismiss" help="Show a close control on the storefront bar." checked={settings.showCloseButton} onChange={(value) => updateSettings("showCloseButton", value)} />
                <ToggleField label="Remember dismissal" help="Keep the bar hidden when the same customer returns." checked={settings.rememberClose} onChange={(value) => updateSettings("rememberClose", value)} />
              </SettingsGroup>
            </div>

            <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
              <button type="submit" disabled={isSavingSettings} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-500 bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:border-zinc-700 disabled:bg-zinc-800 disabled:text-zinc-500">
                <Save className="h-4 w-4" />
                {isSavingSettings ? "Saving..." : "Save Settings"}
              </button>
              <button type="button" disabled={isSavingSettings} onClick={() => void resetSettings()} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-60">
                <RotateCcw className="h-4 w-4" />
                Restore defaults
              </button>
            </div>
          </form>

          <section className="min-w-0 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 shadow-xl">
            <div className="flex flex-col justify-between gap-3 border-b border-zinc-800 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-400">Step 2</p>
                <h2 className="font-admin-heading text-xl font-semibold text-white">Messages</h2>
                <p className="mt-1 text-sm text-zinc-400">Manage the wording, destination, schedule, and storefront order.</p>
              </div>
              <p className="w-fit rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-admin-mono text-xs font-semibold text-zinc-300">{items.length} messages</p>
            </div>

            {selectedIds.size ? (
              <div className="flex flex-col gap-3 border-b border-zinc-800 bg-emerald-500/5 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-emerald-300">{selectedIds.size} selected</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={isBulkActing} onClick={() => void bulkSetActive(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-50">
                    <Eye className="h-3.5 w-3.5" /> Activate
                  </button>
                  <button type="button" disabled={isBulkActing} onClick={() => void bulkSetActive(false)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-50">
                    <EyeOff className="h-3.5 w-3.5" /> Deactivate
                  </button>
                  <button type="button" disabled={isBulkActing} onClick={() => setIsBulkDeleteConfirmOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-900/70 bg-red-950/30 px-3 text-xs font-semibold text-red-400 transition hover:bg-red-950/60 disabled:opacity-50">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                  <button type="button" disabled={isBulkActing} onClick={clearSelection} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-800 px-3 text-xs font-semibold text-zinc-500 transition hover:text-zinc-300 disabled:opacity-50">
                    Clear
                  </button>
                </div>
              </div>
            ) : null}

            {isLoading ? <div className="p-10 text-center text-sm font-semibold text-zinc-500">Loading announcements...</div> : null}
            {!isLoading && !items.length ? (
              <div className="p-10 text-center">
                <p className="font-admin-heading text-base font-semibold text-white">No announcements yet.</p>
                <p className="mt-2 text-sm text-zinc-500">Add your first announcement to start showing messages on your website.</p>
              </div>
            ) : null}
            {!isLoading && items.length ? (
              <div>
                <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[900px] table-fixed border-collapse text-sm">
                  <thead className="border-b border-zinc-700 bg-zinc-900/80">
                    <tr>
                      <th className="w-[4%] border-r border-zinc-700 px-3 py-3 text-left">
                        <input type="checkbox" aria-label="Select all announcements" checked={Boolean(items.length) && selectedIds.size === items.length} onChange={toggleSelectAll} className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 accent-emerald-500" />
                      </th>
                      <th className="w-[10%] border-r border-zinc-700 px-3 py-3 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Order</th>
                      <th className="w-[23%] border-r border-zinc-700 px-4 py-3 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Message</th>
                      <th className="w-[13%] border-r border-zinc-700 px-4 py-3 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Destination</th>
                      <th className="w-[8%] border-r border-zinc-700 px-4 py-3 text-center font-admin-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Status</th>
                      <th className="w-[13%] border-r border-zinc-700 px-4 py-3 text-left font-admin-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Schedule</th>
                      <th className="w-[29%] px-4 py-3 text-right font-admin-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-400">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr
                        key={item._id}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={() => dropItemOn(item._id)}
                        className={`border-b border-zinc-800 align-middle transition last:border-b-0 hover:bg-zinc-900/70 ${dragItemId === item._id ? "opacity-40" : ""} ${selectedIds.has(item._id) ? "bg-emerald-500/5" : ""}`}
                      >
                        <td className="border-r border-zinc-800 px-3 py-4">
                          <input type="checkbox" aria-label={`Select ${item.text}`} checked={selectedIds.has(item._id)} onChange={() => toggleSelected(item._id)} className="h-4 w-4 rounded border-zinc-600 bg-zinc-900 accent-emerald-500" />
                        </td>
                        <td className="border-r border-zinc-800 px-3 py-4">
                          <div className="flex items-center gap-1">
                            <span
                              draggable
                              role="button"
                              tabIndex={-1}
                              title="Drag to reorder"
                              aria-hidden="true"
                              onDragStart={() => setDragItemId(item._id)}
                              onDragEnd={() => setDragItemId(null)}
                              className="cursor-grab rounded-xl border border-zinc-800 bg-zinc-900/60 p-2 text-zinc-500 transition hover:border-zinc-600 hover:text-zinc-300 active:cursor-grabbing"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>
                            <div className="flex flex-col gap-1">
                              <button type="button" title="Move up" aria-label={`Move ${item.text} up`} disabled={index === 0 || isOrdering} onClick={() => moveItem(item, -1)} className="rounded-lg border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-35">
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button type="button" title="Move down" aria-label={`Move ${item.text} down`} disabled={index === items.length - 1 || isOrdering} onClick={() => moveItem(item, 1)} className="rounded-lg border border-zinc-700 bg-zinc-900 p-1 text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-35">
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl border border-zinc-700 bg-zinc-900 text-base text-zinc-100">{item.icon || item.badgeText?.slice(0, 1) || "-"}</div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {item.badgeText ? <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: item.badgeBackgroundColor, color: item.badgeTextColor }}>{item.badgeText}</span> : null}
                                {item.isHighlighted ? <span className="border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">Highlighted</span> : null}
                              </div>
                              <p className="mt-1 line-clamp-2 font-semibold leading-5 text-white">{shownText(item.text)}</p>
                              <p className="mt-1 font-admin-mono text-[11px] text-zinc-500">Display order {item.sortOrder}</p>
                            </div>
                          </div>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4">
                          <p className="truncate font-admin-mono text-xs text-zinc-300" title={item.href || "Not clickable"}>{item.href || "Not clickable"}</p>
                          <p className="mt-1 text-xs text-zinc-500">{item.target === "new_tab" ? "New tab" : "Same tab"}</p>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4 text-center">
                          <span className={`inline-flex border px-2.5 py-1 text-xs font-semibold ${item.isActive ? "border-emerald-800 bg-emerald-950/50 text-emerald-300" : "border-zinc-700 bg-zinc-900 text-zinc-400"}`}>{item.isActive ? "Active" : "Inactive"}</span>
                        </td>
                        <td className="border-r border-zinc-800 px-4 py-4 text-sm text-zinc-400">
                          <div className="flex flex-col items-start gap-1.5">
                            <EffectiveStatusBadge status={itemEffectiveStatus(item)} />
                            {item.alwaysShow ? null : <span className="line-clamp-2 text-xs text-zinc-500">{formatDate(item.startDate)} to {formatDate(item.endDate)}</span>}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-1.5">
                            <button type="button" title="Edit" aria-label={`Edit ${item.text}`} onClick={() => openEditForm(item)} className="rounded-xl border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button type="button" title="Duplicate" aria-label={`Duplicate ${item.text}`} onClick={() => void duplicateItem(item)} className="rounded-xl border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">
                              <Copy className="h-4 w-4" />
                            </button>
                            <button type="button" title={item.isActive ? "Deactivate" : "Activate"} aria-label={`${item.isActive ? "Deactivate" : "Activate"} ${item.text}`} onClick={() => void updateItemStatus(item)} className="rounded-xl border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">
                              {item.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                            <button type="button" title="Delete" aria-label={`Delete ${item.text}`} onClick={() => setDeletingItem(item)} className="rounded-xl border border-red-900/70 bg-red-950/30 p-2 text-red-400 transition hover:bg-red-950/60">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>

                <div className="divide-y divide-zinc-800 xl:hidden">
                  {items.map((item, index) => (
                    <article key={item._id} className={`p-4 sm:p-5 ${selectedIds.has(item._id) ? "bg-emerald-500/5" : ""}`}>
                      <div className="flex min-w-0 items-start gap-3">
                        <input type="checkbox" aria-label={`Select ${item.text}`} checked={selectedIds.has(item._id)} onChange={() => toggleSelected(item._id)} className="mt-2.5 h-4 w-4 shrink-0 rounded border-zinc-600 bg-zinc-900 accent-emerald-500" />
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-zinc-700 bg-zinc-900 text-base text-white">{item.icon || item.badgeText?.slice(0, 1) || "-"}</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.badgeText ? <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: item.badgeBackgroundColor, color: item.badgeTextColor }}>{item.badgeText}</span> : null}
                            {item.isHighlighted ? <span className="border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">Highlighted</span> : null}
                            <span className={`border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${item.isActive ? "border-emerald-800 bg-emerald-950/50 text-emerald-300" : "border-zinc-700 bg-zinc-900 text-zinc-400"}`}>{item.isActive ? "Active" : "Inactive"}</span>
                          </div>
                          <h3 className="mt-2 break-words font-admin-heading text-base font-semibold leading-6 text-white">{shownText(item.text)}</h3>
                        </div>
                      </div>

                      <dl className="mt-4 grid gap-3 border-y border-zinc-800 py-3 text-sm sm:grid-cols-3">
                        <div className="min-w-0">
                          <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Destination</dt>
                          <dd className="mt-1 truncate text-zinc-300" title={item.href || "Not clickable"}>{item.href || "Not clickable"}</dd>
                        </div>
                        <div>
                          <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Opens in</dt>
                          <dd className="mt-1 text-zinc-300">{item.target === "new_tab" ? "New tab" : "Same tab"}</dd>
                        </div>
                        <div>
                          <dt className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Schedule</dt>
                          <dd className="mt-1 flex flex-wrap items-center gap-1.5 text-zinc-300">
                            <EffectiveStatusBadge status={itemEffectiveStatus(item)} />
                            {item.alwaysShow ? null : <span className="text-xs text-zinc-500">{formatDate(item.startDate)} to {formatDate(item.endDate)}</span>}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-admin-mono text-[11px] text-zinc-500">Order {item.sortOrder}</span>
                          <button type="button" aria-label={`Move ${item.text} up`} disabled={index === 0 || isOrdering} onClick={() => moveItem(item, -1)} className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-300 disabled:cursor-not-allowed disabled:opacity-35"><ArrowUp className="h-4 w-4" /></button>
                          <button type="button" aria-label={`Move ${item.text} down`} disabled={index === items.length - 1 || isOrdering} onClick={() => moveItem(item, 1)} className="grid h-9 w-9 place-items-center rounded-xl border border-zinc-700 bg-zinc-900 text-zinc-300 disabled:cursor-not-allowed disabled:opacity-35"><ArrowDown className="h-4 w-4" /></button>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <button type="button" onClick={() => openEditForm(item)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                          <button type="button" onClick={() => void duplicateItem(item)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800"><Copy className="h-3.5 w-3.5" /> Duplicate</button>
                          <button type="button" onClick={() => void updateItemStatus(item)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-800">{item.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {item.isActive ? "Hide" : "Show"}</button>
                          <button type="button" onClick={() => setDeletingItem(item)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-900/70 bg-red-950/30 px-3 text-xs font-semibold text-red-400 transition hover:bg-red-950/60"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>

        {isFormOpen ? (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-3 backdrop-blur-sm sm:p-5">
            <form onSubmit={saveItem} className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-zinc-700 bg-zinc-950 shadow-2xl">
              <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-zinc-800 bg-zinc-950/95 px-5 py-4 backdrop-blur">
                <div>
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.22em] text-emerald-400">Announcement Builder</p>
                  <h2 className="font-admin-heading mt-1 text-2xl font-semibold text-white">{editingId ? "Edit Announcement" : "Add Announcement"}</h2>
                  <p className="mt-1 text-sm text-zinc-400">Create a short store message your customers can read at a glance.</p>
                </div>
                <button type="button" title="Cancel" onClick={() => setIsFormOpen(false)} className="rounded-2xl border border-zinc-700 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-4 pt-4 sm:px-5">
                <section className="rounded-2xl border border-zinc-700 bg-zinc-900 p-4">
                  <p className="font-admin-mono text-xs font-semibold uppercase tracking-[0.18em] text-emerald-400">Live Message Preview</p>
                  <p className="mt-1 text-xs leading-5 text-zinc-400">See how this announcement will look in your bar's current style, at full width, before saving.</p>
                  <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-700 bg-white p-3" style={{ backgroundColor: "#ffffff" }}>
                    <PreviewBar settings={settings} items={[buildExampleItem("form-preview", { text: shownText(form.text) || "Your announcement message will appear here", icon: form.icon, href: form.href, target: form.target, isHighlighted: form.isHighlighted, badgeText: form.badgeText, badgeBackgroundColor: form.badgeBackgroundColor, badgeTextColor: form.badgeTextColor })]} exampleCountdownEndDate={exampleCountdownEndDate()} />
                  </div>
                </section>
              </div>

              <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="space-y-5">
                  <section className="rounded-3xl border border-zinc-800 bg-zinc-900/45 p-4">
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-emerald-400" />
                      <h3 className="font-admin-heading text-sm font-semibold text-white">Message Content</h3>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <TextAreaField label="Announcement Message" required help="Write a short message customers can quickly read." placeholder="Example: New Eid collection is live" value={form.text} maxLength={messageCharacterLimit} onChange={(value) => updateForm("text", value)} />
                        <div className="mt-1 flex items-center justify-between gap-3">
                          <p className="text-xs font-medium text-zinc-500">Keep it short, clear, and action-focused.</p>
                          <p className={`font-admin-mono text-xs font-semibold ${form.text.length > messageCharacterLimit ? "text-red-400" : "text-zinc-500"}`}>{form.text.length} / {messageCharacterLimit}</p>
                        </div>
                        {delivery && (formWrongAmount || usesFreeDelivery(form.text)) ? (
                          <div className={`mt-3 rounded-xl border px-4 py-3 text-sm leading-6 ${formWrongAmount || isDeliveryOff ? "border-amber-500/40 bg-amber-500/10 text-amber-100" : "border-zinc-700 bg-zinc-950 text-zinc-300"}`}>
                            {formWrongAmount
                              ? isDeliveryOff
                                ? `This says ${formWrongAmount}, but free delivery is switched off in Settings.`
                                : `This says ${formWrongAmount}, but checkout gives free delivery from ${formatFreeDelivery(delivery)}.`
                              : isDeliveryOff
                                ? "Free delivery is switched off in Settings, so customers will not see this message."
                                : `Customers see ${formatFreeDelivery(delivery)} instead of ${freeDeliveryToken}. It changes by itself when you change the amount in Settings.`}
                            {formWrongAmount && !isDeliveryOff ? (
                              <button type="button" onClick={() => updateForm("text", withSettingsAmount(form.text))} className="mt-1 block min-h-11 text-left font-semibold text-amber-100 underline underline-offset-4">
                                Always use the amount from Settings
                              </button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                      <TextField label="Icon or Emoji" help="A single emoji shown in a small round badge before the message — not a word, it won't fit. Example: 🚚 ✨ 🔥" placeholder="🚚" value={form.icon} maxLength={8} onChange={(value) => updateForm("icon", value)} />
                      <NumberField label="Display Order" help="Lower numbers appear first." value={form.sortOrder} onChange={(value) => updateForm("sortOrder", value)} />
                    </div>
                    <div className="mt-4">
                      <p className="mb-2 font-admin-mono text-xs font-semibold uppercase tracking-wide text-zinc-500">Quick examples</p>
                      <div className="flex flex-wrap gap-2">
                        {announcementExamples.map((example) => (
                          <button
                            key={example.label}
                            type="button"
                            onClick={() => {
                              setForm((current) => ({ ...current, text: example.text, icon: example.icon, href: example.href }));
                              setLinkMode("website_page");
                            }}
                            className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:border-emerald-700 hover:text-white"
                          >
                            {example.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <section className="rounded-3xl border border-zinc-800 bg-zinc-900/20 p-4">
                    <div className="flex items-center gap-2">
                      <LinkIcon className="h-4 w-4 text-emerald-400" />
                      <h3 className="font-admin-heading text-sm font-semibold text-white">Click Destination</h3>
                    </div>
                    <div className="mt-4 space-y-4">
                      <SegmentedField label="Link Type" value={linkMode} options={linkModeOptions} onChange={updateLinkMode} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        {linkMode !== "no_link" ? (
                          <TextField
                            label="Where should this announcement go?"
                            help="Leave empty if this announcement should not be clickable."
                            placeholder={linkMode === "website_page" ? "Example: /sale, /products, /eid-collection" : "Example: https://example.com"}
                            value={form.href}
                            onChange={(value) => updateForm("href", value)}
                          />
                        ) : null}
                        <SelectField label="How should the link open?" help="Choose whether the link opens in the same tab or a new tab." value={form.target} options={targetOptions} onChange={(value) => updateForm("target", value)} />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-3xl border border-zinc-800 bg-zinc-900/20 p-4">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4 text-emerald-400" />
                      <h3 className="font-admin-heading text-sm font-semibold text-white">Visibility and Schedule</h3>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <ToggleField label="Active" help="Only active announcements appear on your website." checked={form.isActive} onChange={(value) => updateForm("isActive", value)} />
                      <ToggleField label="Always Show" help="Turn this on if this announcement should always be visible." checked={form.alwaysShow} onChange={(value) => updateForm("alwaysShow", value)} />
                      {!form.alwaysShow ? (
                        <>
                          <TextField label="Start Date" type="date" help="Choose when this announcement should start showing." value={form.startDate} onChange={(value) => updateForm("startDate", value)} />
                          <TextField label="End Date" type="date" help="Choose when this announcement should stop showing." value={form.endDate} onChange={(value) => updateForm("endDate", value)} />
                        </>
                      ) : null}
                    </div>
                  </section>

                  <section className="rounded-3xl border border-zinc-800 bg-zinc-900/20 p-4">
                    <div className="flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-emerald-400" />
                      <h3 className="font-admin-heading text-sm font-semibold text-white">Badge and Highlight</h3>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <ToggleField label="Highlight Message" help="Use this for important messages like sales, new arrivals, or urgent updates." checked={form.isHighlighted} onChange={(value) => updateForm("isHighlighted", value)} />
                      <TextField label="Message Badge" help="A small label shown before the announcement message." placeholder="Example: New, Sale, Hot" value={form.badgeText} maxLength={24} onChange={(value) => updateForm("badgeText", value)} />
                      {form.badgeText.trim() ? (
                        <>
                          <ColorField label="Badge Background Color" help="Choose the badge background color." value={form.badgeBackgroundColor} onChange={(value) => updateForm("badgeBackgroundColor", value)} />
                          <ColorField label="Badge Text Color" help="Choose the badge text color." value={form.badgeTextColor} onChange={(value) => updateForm("badgeTextColor", value)} />
                          <ContrastNote colorA={form.badgeBackgroundColor} colorB={form.badgeTextColor} />
                        </>
                      ) : null}
                    </div>
                  </section>
                </div>

                <aside className="space-y-4">
                  <section className="rounded-3xl border border-zinc-800 bg-zinc-900/20 p-4">
                    <h3 className="font-admin-heading text-sm font-semibold text-white">Storefront Result</h3>
                    <div className="mt-3 space-y-2 text-sm text-zinc-400">
                      <ResultRow label="Status" value={form.isActive ? "Visible" : "Hidden"} active={form.isActive} />
                      <ResultRow label="Link" value={linkMode !== "no_link" && form.href ? "Clickable" : "Not clickable"} active={linkMode !== "no_link" && Boolean(form.href)} />
                      <ResultRow label="Schedule" value={scheduleStatus(form)} active={scheduleStatus(form) !== "Hidden" && scheduleStatus(form) !== "Expired"} />
                      <ResultRow label="Badge" value={form.badgeText.trim() ? "Enabled" : "Disabled"} active={Boolean(form.badgeText.trim())} />
                      <ResultRow label="Highlight" value={form.isHighlighted ? "Enabled" : "Disabled"} active={form.isHighlighted} />
                    </div>
                  </section>
                </aside>
              </div>

              <div className="sticky bottom-0 grid gap-3 border-t border-zinc-800 bg-zinc-950/95 px-5 py-4 backdrop-blur sm:flex sm:justify-end">
                <button type="button" onClick={() => setIsFormOpen(false)} className="h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">Cancel</button>
                <button type="submit" disabled={isSavingItem} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-emerald-500 bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:border-zinc-700 disabled:bg-zinc-800 disabled:text-zinc-500">
                  <Save className="h-4 w-4" />
                  {isSavingItem ? "Saving..." : "Save Announcement"}
                </button>
              </div>
            </form>
          </div>
        ) : null}

        {deletingItem ? (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl">
              <h2 className="font-admin-heading text-xl font-semibold text-white">Delete announcement?</h2>
              <p className="mt-2 text-sm text-zinc-400">This will remove "{deletingItem.text}" from your CMS.</p>
              <div className="mt-5 grid gap-3 sm:flex sm:justify-end">
                <button type="button" onClick={() => setDeletingItem(null)} className="h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800">Cancel</button>
                <button type="button" onClick={() => void deleteItem()} className="h-11 rounded-2xl border border-red-600 bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-500">Delete</button>
              </div>
            </div>
          </div>
        ) : null}

        {isBulkDeleteConfirmOpen ? (
          <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl">
              <h2 className="font-admin-heading text-xl font-semibold text-white">Delete {selectedIds.size} announcement{selectedIds.size === 1 ? "" : "s"}?</h2>
              <p className="mt-2 text-sm text-zinc-400">This will remove the selected announcements from your CMS. This cannot be undone.</p>
              <div className="mt-5 grid gap-3 sm:flex sm:justify-end">
                <button type="button" disabled={isBulkActing} onClick={() => setIsBulkDeleteConfirmOpen(false)} className="h-11 rounded-2xl border border-zinc-700 bg-zinc-900 px-4 text-sm font-semibold text-zinc-300 transition hover:border-zinc-500 hover:bg-zinc-800 disabled:opacity-60">Cancel</button>
                <button type="button" disabled={isBulkActing} onClick={() => void bulkDelete()} className="h-11 rounded-2xl border border-red-600 bg-red-600 px-4 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-60">{isBulkActing ? "Deleting..." : "Delete"}</button>
              </div>
            </div>
          </div>
        ) : null}
      </AdminLayout>
    </AuthGuard>
  );
}

function PreviewItem({ item, settings, showSeparator = true }: { item: AnnouncementItem; settings: AnnouncementBarSettings; showSeparator?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 px-4 font-bold ${fontSizeClass[settings.fontSize]} ${item.isHighlighted ? "underline decoration-current/40 underline-offset-4" : ""}`}>
      {item.icon ? <span>{item.icon}</span> : null}
      {item.badgeText ? <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ backgroundColor: item.badgeBackgroundColor, color: item.badgeTextColor }}>{item.badgeText}</span> : null}
      <span>{item.text}</span>
      {showSeparator && settings.showSeparator ? <span className="opacity-60">{settings.separator || "\u2022"}</span> : null}
    </span>
  );
}

function PreviewBar({ settings, items, exampleCountdownEndDate }: { settings: AnnouncementBarSettings; items: AnnouncementItem[]; exampleCountdownEndDate?: string }) {
  if (!settings.isEnabled || !items.length) {
    return <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-4 py-8 text-center text-sm font-semibold text-zinc-400">No active announcements to preview.</div>;
  }

  return (
    <div className="overflow-hidden rounded-xl" style={{ backgroundColor: settings.backgroundColor, color: settings.textColor }}>
      {settings.barStyle === "fade_rotator" ? (
        <FadeRotatorPreview settings={settings} items={items} />
      ) : settings.barStyle === "static_row" ? (
        <div className={`flex ${heightClass[settings.barHeight]} flex-wrap items-center justify-center gap-y-1 px-3 py-1`}>
          {items.map((item) => <PreviewItem key={item._id} item={item} settings={settings} />)}
        </div>
      ) : settings.barStyle === "countdown" ? (
        <CountdownPreview settings={settings} items={items} fallbackEndDate={exampleCountdownEndDate} />
      ) : settings.barStyle === "split_segments" ? (
        <div className={`flex ${heightClass[settings.barHeight]} items-center justify-between gap-3 px-3`}>
          {items.slice(0, 3).map((item) => <PreviewItem key={item._id} item={item} settings={settings} showSeparator={false} />)}
        </div>
      ) : (
        <div className={`flex ${heightClass[settings.barHeight]} items-center whitespace-nowrap px-3`}>
          <div
            className={`flex min-w-max items-center ${settings.enableMarquee ? "announcement-admin-preview-track" : ""} ${settings.pauseOnHover ? "hover:[animation-play-state:paused]" : ""}`}
            style={{
              animationDuration: speedDuration[settings.scrollSpeed],
              animationDirection: settings.direction === "right" ? "reverse" : "normal"
            }}
          >
            {(settings.enableMarquee ? [...items, ...items] : items).map((item, index) => <PreviewItem key={`${item._id}-${index}`} item={item} settings={settings} />)}
          </div>
        </div>
      )}
    </div>
  );
}

const rotatorHoldSecondsPreview: Record<AnnouncementScrollSpeed, number> = { slow: 6, medium: 4, fast: 2.5 };

function FadeRotatorPreview({ settings, items }: { settings: AnnouncementBarSettings; items: AnnouncementItem[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = window.setInterval(() => setActiveIndex((current) => (current + 1) % items.length), rotatorHoldSecondsPreview[settings.scrollSpeed] * 1000);
    return () => window.clearInterval(timer);
  }, [items.length, settings.scrollSpeed]);

  const activeItem = items[Math.min(activeIndex, items.length - 1)];
  if (!activeItem) return null;

  return (
    <div className={`flex ${heightClass[settings.barHeight]} items-center justify-center px-3`}>
      <PreviewItem key={activeItem._id} item={activeItem} settings={settings} showSeparator={false} />
    </div>
  );
}

function CountdownPreview({ settings, items, fallbackEndDate }: { settings: AnnouncementBarSettings; items: AnnouncementItem[]; fallbackEndDate?: string }) {
  const [now, setNow] = useState(() => Date.now());
  // The real, saved end date always wins; the rolling example date only
  // fills in so the preview still demonstrates a live timer before a
  // merchant has picked a real deadline.
  const effectiveEndDate = settings.countdownEndDate || fallbackEndDate || null;

  useEffect(() => {
    if (!effectiveEndDate) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [effectiveEndDate]);

  const headline = items[0];
  if (!headline) return null;
  const remaining = effectiveEndDate ? new Date(effectiveEndDate).getTime() - now : 0;
  const hasCountdown = Boolean(effectiveEndDate) && remaining > 0;
  const units = hasCountdown
    ? [
        { label: "d", value: Math.floor(remaining / 86_400_000) },
        { label: "h", value: Math.floor((remaining % 86_400_000) / 3_600_000) },
        { label: "m", value: Math.floor((remaining % 3_600_000) / 60_000) },
        { label: "s", value: Math.floor((remaining % 60_000) / 1000) }
      ]
    : [];

  return (
    <div className={`flex ${heightClass[settings.barHeight]} flex-wrap items-center justify-center gap-3 px-3`}>
      <PreviewItem item={headline} settings={settings} showSeparator={false} />
      {hasCountdown ? (
        <div className="flex items-center gap-2">
          {settings.countdownLabel ? <span className="text-xs opacity-75">{settings.countdownLabel}</span> : null}
          {units.map((unit) => (
            <span key={unit.label} className="rounded bg-white/15 px-1.5 py-0.5 font-admin-mono text-xs font-black tabular-nums">
              {String(unit.value).padStart(2, "0")}
              {unit.label}
            </span>
          ))}
        </div>
      ) : !effectiveEndDate ? (
        <span className="text-xs italic opacity-60">Set a countdown end date to preview the timer.</span>
      ) : null}
    </div>
  );
}

// Groups the settings form into labeled, scannable sections instead of one
// long flat field grid — the same "icon + title" pattern used by the item
// modal's Message Content / Click Destination / Visibility sections below.
function SettingsGroup({ icon: Icon, title, description, contentClassName = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3", children }: { icon: LucideIcon; title: string; description?: string; contentClassName?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="flex items-start gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <h3 className="font-admin-heading text-sm font-semibold text-white">{title}</h3>
          {description ? <p className="mt-0.5 text-xs leading-4 text-zinc-500">{description}</p> : null}
        </div>
      </div>
      <div className={`mt-4 ${contentClassName}`}>{children}</div>
    </section>
  );
}

function DashboardMetric({ label, value, tone }: { label: string; value: string; tone: "success" | "warning" | "info" | "muted" }) {
  const toneClass = tone === "success" ? "text-emerald-300" : tone === "warning" ? "text-amber-300" : tone === "info" ? "text-sky-300" : "text-zinc-400";
  return (
    <div className="border-b border-zinc-800 px-5 py-4 sm:border-r sm:last:border-r-0 xl:border-b-0">
      <p className="font-admin-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${toneClass}`}>{value}</p>
    </div>
  );
}

function ToggleField({ label, help, checked, onChange }: { label: string; help: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-24 items-start justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/45 px-4 py-3 transition hover:border-zinc-700">
      <span>
        <span className="block text-sm font-semibold text-zinc-200">{label}</span>
        <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span>
      </span>
      <span className={`mt-1 h-6 w-11 shrink-0 rounded-full p-0.5 transition ${checked ? "bg-emerald-500" : "bg-zinc-700"}`}>
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="sr-only" />
        <span className={`block h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : ""}`} />
      </span>
    </label>
  );
}

function SelectField<TValue extends string>({ label, help, value, options, onChange }: { label: string; help?: string; value: TValue; options: Array<{ label: string; value: TValue }>; onChange: (value: TValue) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as TValue)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm font-medium text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15">
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {help ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </label>
  );
}

function SegmentedField<TValue extends string>({ label, value, options, onChange }: { label: string; value: TValue; options: Array<{ label: string; value: TValue; help: string }>; onChange: (value: TValue) => void }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-zinc-300">{label}</p>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`rounded-2xl border px-3 py-2 text-left transition ${isSelected ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"}`}
            >
              <span className="block text-sm font-semibold">{option.label}</span>
              <span className={`mt-1 block text-xs leading-4 ${isSelected ? "text-zinc-900/75" : "text-zinc-500"}`}>{option.help}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TextField({ label, help, value, onChange, placeholder = "", type = "text", maxLength }: { label: string; help?: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string; maxLength?: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <input type={type} value={value} placeholder={placeholder} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} className="h-11 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15" />
      {help ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </label>
  );
}

function TextAreaField({ label, help, value, onChange, placeholder = "", required = false, maxLength }: { label: string; help?: string; value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean; maxLength?: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea required={required} maxLength={maxLength} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} rows={3} className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15" />
      {help ? <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span> : null}
    </label>
  );
}

function NumberField({ label, help, value, onChange }: { label: string; help?: string; value: string; onChange: (value: string) => void }) {
  return <TextField label={label} help={help} type="number" value={value} onChange={onChange} />;
}

function ColorField({ label, help, value, onChange }: { label: string; help: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <div className="flex gap-2">
        <input type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-11 w-12 rounded-xl border border-zinc-700 bg-zinc-900 p-1" />
        <input type="text" value={value} onChange={(event) => onChange(event.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 font-admin-mono text-sm font-medium text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15" />
      </div>
      <span className="mt-1 block text-xs leading-5 text-zinc-500">{help}</span>
    </label>
  );
}

const effectiveStatusTone: Record<EffectiveStatus, string> = {
  "Live now": "border-emerald-800 bg-emerald-950/50 text-emerald-300",
  "Always show": "border-emerald-800 bg-emerald-950/50 text-emerald-300",
  Upcoming: "border-sky-800 bg-sky-950/50 text-sky-300",
  Expired: "border-red-900 bg-red-950/50 text-red-300",
  Hidden: "border-zinc-700 bg-zinc-900 text-zinc-400",
  Scheduled: "border-amber-800 bg-amber-950/50 text-amber-300"
};

function ContrastNote({ colorA, colorB }: { colorA: string; colorB: string }) {
  const ratio = contrastRatio(colorA, colorB);
  if (ratio === null) return null;

  const passes = ratio >= wcagAaMinimumContrast;
  return (
    <p className={`col-span-full -mt-2 flex items-center gap-2 text-xs font-semibold ${passes ? "text-emerald-400" : "text-amber-400"}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${passes ? "bg-emerald-400" : "bg-amber-400"}`} />
      {passes
        ? `Good contrast (${ratio.toFixed(1)}:1) — meets WCAG AA for readable text.`
        : `Low contrast (${ratio.toFixed(1)}:1) — below the 4.5:1 WCAG AA minimum. Customers may struggle to read this.`}
    </p>
  );
}

function EffectiveStatusBadge({ status }: { status: EffectiveStatus }) {
  return <span className={`inline-flex shrink-0 border px-2.5 py-1 text-[11px] font-semibold ${effectiveStatusTone[status]}`}>{status}</span>;
}

function ResultRow({ label, value, active }: { label: string; value: string; active: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2">
      <span className="font-admin-mono text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{label}</span>
      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${active ? "border-emerald-800 bg-emerald-950/50 text-emerald-300" : "border-zinc-700 bg-zinc-950 text-zinc-500"}`}>{value}</span>
    </div>
  );
}
