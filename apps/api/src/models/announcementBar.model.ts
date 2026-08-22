import { Schema, model, type InferSchemaType, type Types } from "mongoose";
import { tenantScopePlugin } from "../plugins/tenant-scope.plugin.js";

export const announcementScrollSpeeds = ["slow", "medium", "fast"] as const;
export const announcementDirections = ["left", "right"] as const;
export const announcementFontSizes = ["small", "medium", "large"] as const;
export const announcementBarHeights = ["compact", "normal", "large"] as const;
export const announcementTargets = ["same_tab", "new_tab"] as const;
export const announcementPositions = ["top", "below_header"] as const;

const announcementBarSettingsSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      unique: true
    },
    isEnabled: {
      type: Boolean,
      default: true,
      required: true
    },
    enableMarquee: {
      type: Boolean,
      default: true,
      required: true
    },
    scrollSpeed: {
      type: String,
      enum: announcementScrollSpeeds,
      default: "medium",
      required: true
    },
    direction: {
      type: String,
      enum: announcementDirections,
      default: "left",
      required: true
    },
    pauseOnHover: {
      type: Boolean,
      default: true,
      required: true
    },
    showSeparator: {
      type: Boolean,
      default: true,
      required: true
    },
    separator: {
      type: String,
      default: "\u2022",
      trim: true,
      maxlength: 4
    },
    backgroundColor: {
      type: String,
      default: "#111827",
      trim: true
    },
    textColor: {
      type: String,
      default: "#ffffff",
      trim: true
    },
    fontSize: {
      type: String,
      enum: announcementFontSizes,
      default: "medium",
      required: true
    },
    barHeight: {
      type: String,
      enum: announcementBarHeights,
      default: "normal",
      required: true
    },
    isFullWidth: {
      type: Boolean,
      default: true,
      required: true
    },
    showCloseButton: {
      type: Boolean,
      default: false,
      required: true
    },
    rememberClose: {
      type: Boolean,
      default: false,
      required: true
    },
    position: {
      type: String,
      enum: announcementPositions,
      default: "top",
      required: true
    }
  },
  {
    timestamps: true
  }
);

announcementBarSettingsSchema.plugin(tenantScopePlugin);

const announcementItemSchema = new Schema(
  {
    storeId: {
      type: Schema.Types.ObjectId,
      ref: "Store",
      required: true,
      index: true
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    icon: {
      type: String,
      default: "",
      trim: true,
      // A single emoji (or a short glyph sequence like a flag/ZWJ emoji) —
      // it renders in a small round badge on the storefront, not a word.
      maxlength: 8
    },
    href: {
      type: String,
      default: "",
      trim: true
    },
    target: {
      type: String,
      enum: announcementTargets,
      default: "same_tab",
      required: true
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
      index: true
    },
    sortOrder: {
      type: Number,
      default: 0,
      min: 0,
      index: true
    },
    alwaysShow: {
      type: Boolean,
      default: true,
      required: true
    },
    startDate: {
      type: Date,
      default: null
    },
    endDate: {
      type: Date,
      default: null
    },
    isHighlighted: {
      type: Boolean,
      default: false,
      required: true
    },
    badgeText: {
      type: String,
      default: "",
      trim: true,
      maxlength: 24
    },
    badgeBackgroundColor: {
      type: String,
      default: "#ef4444",
      trim: true
    },
    badgeTextColor: {
      type: String,
      default: "#ffffff",
      trim: true
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

announcementItemSchema.index({ isActive: 1, alwaysShow: 1, sortOrder: 1, createdAt: -1 });
announcementItemSchema.index({ text: "text", href: "text" });

announcementItemSchema.plugin(tenantScopePlugin);

export type AnnouncementBarSettings = InferSchemaType<typeof announcementBarSettingsSchema> & {
  _id: Types.ObjectId;
};

export type AnnouncementItem = InferSchemaType<typeof announcementItemSchema> & {
  _id: Types.ObjectId;
};

export const AnnouncementBarSettingsModel = model("AnnouncementBarSettings", announcementBarSettingsSchema);
export const AnnouncementItemModel = model("AnnouncementItem", announcementItemSchema);
