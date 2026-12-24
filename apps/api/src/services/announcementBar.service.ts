import type { FilterQuery } from "mongoose";
import { AnnouncementBarSettingsModel, AnnouncementItemModel, type AnnouncementItem } from "../models/announcementBar.model.js";
import { SettingsModel } from "../models/settings.model.js";
import { getStoreTimeZone } from "./settings.service.js";
import { ApiError } from "../utils/api-error.js";
import { escapeRegex } from "../utils/search.js";
import { fillFreeDelivery } from "../utils/free-delivery.js";
import { resolveScheduleBoundary } from "../utils/timezone.js";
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
  position: "top",
  barStyle: "marquee",
  countdownEndDate: null,
  countdownLabel: "Offer ends in"
} as const;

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
    startDate: input.startDate ? resolveScheduleBoundary(input.startDate, "start", timeZone) : input.startDate,
    endDate: input.endDate ? resolveScheduleBoundary(input.endDate, "end", timeZone) : input.endDate
  };
};

const buildAdminItemFilter = (query: ListAnnouncementItemsQuery): FilterQuery<AnnouncementItem> => {
  const filter: FilterQuery<AnnouncementItem> = {};

  if (typeof query.isActive === "boolean") {
    filter.isActive = query.isActive;
  }

  if (query.search) {
    const searchPattern = new RegExp(escapeRegex(query.search), "i");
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
  const [settings, items, storeSettings] = await Promise.all([
    getAnnouncementBarSettings(),
    AnnouncementItemModel.find(activeItemFilter()).sort({ sortOrder: 1, createdAt: -1 }),
    SettingsModel.findOne({}).select("freeDeliveryThreshold currencySymbol").lean()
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
      position: settings.position ?? defaultSettings.position,
      barStyle: settings.barStyle ?? defaultSettings.barStyle,
      countdownEndDate: settings.countdownEndDate ? settings.countdownEndDate.toISOString() : null,
      countdownLabel: settings.countdownLabel || defaultSettings.countdownLabel
    },
    items: items.flatMap((item) => {
      const text = fillFreeDelivery(item.text, storeSettings);
      return text === null ? [] : [{ ...publicItem(item), text }];
    })
  };
};
