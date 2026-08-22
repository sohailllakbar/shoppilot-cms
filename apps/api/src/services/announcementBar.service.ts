import type { FilterQuery } from "mongoose";
import { AnnouncementBarSettingsModel, AnnouncementItemModel, type AnnouncementItem } from "../models/announcementBar.model.js";
import { getStoreTimeZone } from "./settings.service.js";
import { ApiError } from "../utils/api-error.js";
import { startOfDayInTimeZone } from "../utils/timezone.js";
import type {
  CreateAnnouncementItemInput,
  ListAnnouncementItemsQuery,
  ReorderAnnouncementItemsInput,
  UpdateAnnouncementBarSettingsInput,
  UpdateAnnouncementItemInput,
  UpdateAnnouncementItemStatusInput
} from "../validations/announcementBar.validation.js";

const defaultSettings = {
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
  position: "top"
} as const;

/**
 * The admin builder submits startDate/endDate as date-only values
 * ("2026-12-25"), which the Zod schema's z.coerce.date() parses as UTC
 * midnight for that calendar date — not yet anchored to the store's own
 * timezone. Left as-is, "runs Dec 25" would start/stop at midnight *UTC*,
 * which is hours off from midnight in the store's actual timezone (the
 * same class of bug fixed for the dashboard's trend chart — see
 * utils/timezone.ts). This re-anchors the calendar date the merchant
 * picked to real store-local day boundaries: startDate becomes local
 * midnight on that day, endDate becomes the last instant (23:59:59.999) of
 * that day in local time, so "Dec 25 to Dec 26" shows for the full local
 * Dec 25 through Dec 26, not a UTC window offset by the store's UTC delta.
 */
export const resolveScheduleBoundary = async (date: Date, boundary: "start" | "end", timeZone: string): Promise<Date> => {
  // The calendar date components straight off the UTC-midnight instant
  // z.coerce.date() produced are exactly the Y/M/D the merchant chose —
  // reading them with the UTC getters (not local ones) is what recovers
  // that original selection correctly regardless of what timezone this
  // server process itself happens to run in.
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const day = date.getUTCDate();

  if (boundary === "start") {
    return startOfDayInTimeZone(new Date(Date.UTC(year, month, day, 12)), timeZone);
  }

  // End of day = the instant right before the *next* local day starts.
  // Date.UTC correctly rolls `day + 1` into the next month/year when needed.
  const nextLocalDayStart = startOfDayInTimeZone(new Date(Date.UTC(year, month, day + 1, 12)), timeZone);
  return new Date(nextLocalDayStart.getTime() - 1);
};

const normalizeItemDates = async <T extends { alwaysShow?: boolean; startDate?: Date | null; endDate?: Date | null }>(input: T): Promise<T> => {
  if (input.alwaysShow === true) {
    return {
      ...input,
      startDate: null,
      endDate: null
    };
  }

  if (!input.startDate && !input.endDate) {
    return input;
  }

  const timeZone = await getStoreTimeZone();

  return {
    ...input,
    startDate: input.startDate ? await resolveScheduleBoundary(input.startDate, "start", timeZone) : input.startDate,
    endDate: input.endDate ? await resolveScheduleBoundary(input.endDate, "end", timeZone) : input.endDate
  };
};

const buildAdminItemFilter = (query: ListAnnouncementItemsQuery): FilterQuery<AnnouncementItem> => {
  const filter: FilterQuery<AnnouncementItem> = {};

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (query.search) {
    const searchPattern = new RegExp(query.search, "i");
    filter.$or = [{ text: searchPattern }, { href: searchPattern }, { icon: searchPattern }];
  }

  return filter;
};

const activeItemFilter = () => {
  const now = new Date();

  return {
    isActive: true,
    $or: [
      { alwaysShow: true },
      {
        alwaysShow: false,
        startDate: { $lte: now },
        endDate: { $gte: now }
      }
    ]
  };
};

const publicItem = (item: AnnouncementItem) => ({
  id: item._id.toString(),
  text: item.text,
  icon: item.icon,
  href: item.href,
  target: item.target,
  isHighlighted: item.isHighlighted ?? false,
  badgeText: item.badgeText || "",
  badgeBackgroundColor: item.badgeBackgroundColor || "#ef4444",
  badgeTextColor: item.badgeTextColor || "#ffffff"
});

export const getAnnouncementBarSettings = async () => {
  const settings = await AnnouncementBarSettingsModel.findOne();

  if (settings) {
    return settings;
  }

  return AnnouncementBarSettingsModel.create(defaultSettings);
};

export const updateAnnouncementBarSettings = async (input: UpdateAnnouncementBarSettingsInput) => {
  const settings = await getAnnouncementBarSettings();
  const updatedSettings = await AnnouncementBarSettingsModel.findByIdAndUpdate(settings._id, input, {
    new: true,
    runValidators: true
  });

  if (!updatedSettings) {
    throw new ApiError(404, "Announcement settings not found");
  }

  return updatedSettings;
};

export const resetAnnouncementBarSettings = async () => {
  const settings = await getAnnouncementBarSettings();
  const updatedSettings = await AnnouncementBarSettingsModel.findByIdAndUpdate(settings._id, defaultSettings, {
    new: true,
    runValidators: true
  });

  if (!updatedSettings) {
    throw new ApiError(404, "Announcement settings not found");
  }

  return updatedSettings;
};

export const createAnnouncementItem = async (input: CreateAnnouncementItemInput, userId: string) => {
  return AnnouncementItemModel.create({
    ...(await normalizeItemDates(input)),
    createdBy: userId,
    updatedBy: userId
  });
};

export const listAnnouncementItems = async (query: ListAnnouncementItemsQuery) => {
  const items = await AnnouncementItemModel.find(buildAdminItemFilter(query)).sort({ sortOrder: 1, createdAt: -1 });
  return { items };
};

export const getAnnouncementItemById = async (id: string) => {
  const item = await AnnouncementItemModel.findById(id);

  if (!item) {
    throw new ApiError(404, "Announcement not found");
  }

  return item;
};

export const updateAnnouncementItem = async (id: string, input: UpdateAnnouncementItemInput, userId: string) => {
  const item = await AnnouncementItemModel.findByIdAndUpdate(
    id,
    {
      ...(await normalizeItemDates(input)),
      updatedBy: userId
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!item) {
    throw new ApiError(404, "Announcement not found");
  }

  return item;
};

export const updateAnnouncementItemStatus = async (id: string, input: UpdateAnnouncementItemStatusInput, userId: string) => {
  const item = await AnnouncementItemModel.findByIdAndUpdate(
    id,
    {
      isActive: input.isActive,
      updatedBy: userId
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!item) {
    throw new ApiError(404, "Announcement not found");
  }

  return item;
};

export const reorderAnnouncementItems = async (input: ReorderAnnouncementItemsInput, userId: string) => {
  await Promise.all(
    input.items.map((item) =>
      AnnouncementItemModel.findByIdAndUpdate(item.id, {
        sortOrder: item.sortOrder,
        updatedBy: userId
      })
    )
  );

  const items = await AnnouncementItemModel.find().sort({ sortOrder: 1, createdAt: -1 });
  return { items };
};

export const deleteAnnouncementItem = async (id: string) => {
  const item = await AnnouncementItemModel.findByIdAndDelete(id);

  if (!item) {
    throw new ApiError(404, "Announcement not found");
  }
};

export const getPublicAnnouncementBar = async () => {
  const [settings, items] = await Promise.all([
    getAnnouncementBarSettings(),
    AnnouncementItemModel.find(activeItemFilter()).sort({ sortOrder: 1, createdAt: -1 })
  ]);

  return {
    settings: {
      isEnabled: settings.isEnabled ?? defaultSettings.isEnabled,
      enableMarquee: settings.enableMarquee ?? defaultSettings.enableMarquee,
      scrollSpeed: settings.scrollSpeed ?? defaultSettings.scrollSpeed,
      direction: settings.direction ?? defaultSettings.direction,
      pauseOnHover: settings.pauseOnHover ?? defaultSettings.pauseOnHover,
      showSeparator: settings.showSeparator ?? defaultSettings.showSeparator,
      separator: settings.separator || defaultSettings.separator,
      backgroundColor: settings.backgroundColor || defaultSettings.backgroundColor,
      textColor: settings.textColor || defaultSettings.textColor,
      fontSize: settings.fontSize ?? defaultSettings.fontSize,
      barHeight: settings.barHeight ?? defaultSettings.barHeight,
      isFullWidth: settings.isFullWidth ?? defaultSettings.isFullWidth,
      showCloseButton: settings.showCloseButton ?? defaultSettings.showCloseButton,
      rememberClose: settings.rememberClose ?? defaultSettings.rememberClose,
      position: settings.position ?? defaultSettings.position
    },
    items: items.map(publicItem)
  };
};
