export type AnnouncementScrollSpeed = "slow" | "medium" | "fast";
export type AnnouncementDirection = "left" | "right";
export type AnnouncementFontSize = "small" | "medium" | "large";
export type AnnouncementBarHeight = "compact" | "normal" | "large";
export type AnnouncementTarget = "same_tab" | "new_tab";
export type AnnouncementPosition = "top" | "below_header";
export type AnnouncementBarStyle = "marquee" | "fade_rotator" | "static_row" | "countdown" | "split_segments";

export type AnnouncementBarSettings = {
  _id: string;
  isEnabled: boolean;
  enableMarquee: boolean;
  scrollSpeed: AnnouncementScrollSpeed;
  direction: AnnouncementDirection;
  pauseOnHover: boolean;
  showSeparator: boolean;
  separator: string;
  backgroundColor: string;
  textColor: string;
  fontSize: AnnouncementFontSize;
  barHeight: AnnouncementBarHeight;
  isFullWidth: boolean;
  showCloseButton: boolean;
  rememberClose: boolean;
  position: AnnouncementPosition;
  barStyle: AnnouncementBarStyle;
  countdownEndDate: string | null;
  countdownLabel: string;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementItem = {
  _id: string;
  text: string;
  icon: string;
  href: string;
  target: AnnouncementTarget;
  isActive: boolean;
  sortOrder: number;
  alwaysShow: boolean;
  startDate: string | null;
  endDate: string | null;
  isHighlighted: boolean;
  badgeText: string;
  badgeBackgroundColor: string;
  badgeTextColor: string;
  createdAt: string;
  updatedAt: string;
};

export type AnnouncementSettingsResponse = {
  settings: AnnouncementBarSettings;
};

export type AnnouncementItemsResponse = {
  items: AnnouncementItem[];
};

export type AnnouncementItemResponse = {
  item: AnnouncementItem;
};
