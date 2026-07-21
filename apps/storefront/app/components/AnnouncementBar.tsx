"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

type AnnouncementScrollSpeed = "slow" | "medium" | "fast";
type AnnouncementDirection = "left" | "right";
type AnnouncementFontSize = "small" | "medium" | "large";
type AnnouncementBarHeight = "compact" | "normal" | "large";
type AnnouncementTarget = "same_tab" | "new_tab";
type AnnouncementPosition = "top" | "below_header";

export type AnnouncementBarSettings = {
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
  isFullWidth?: boolean;
  showCloseButton?: boolean;
  rememberClose?: boolean;
  position?: AnnouncementPosition;
};

export type AnnouncementBarItem = {
  id: string;
  text: string;
  href: string;
  icon: ReactNode;
  target?: AnnouncementTarget;
  isHighlighted?: boolean;
  badgeText?: string;
  badgeBackgroundColor?: string;
  badgeTextColor?: string;
};

export type Announcement = {
  id: string;
  text: string;
  href: string;
  icon: ReactNode;
  isActive: boolean;
};

type AnnouncementBarProps = {
  settings?: AnnouncementBarSettings;
  items?: AnnouncementBarItem[];
  announcements?: Announcement[];
  speed?: number;
  backgroundColor?: string;
  backgroundClassName?: string;
  textColor?: string;
  textClassName?: string;
  className?: string;
  showSeparators?: boolean;
  onDismiss?: () => void;
};

type AnnouncementBarStyle = CSSProperties & {
  "--announcement-duration": string;
};

const speedDurations: Record<AnnouncementScrollSpeed, number> = {
  slow: 42,
  medium: 28,
  fast: 16
};

const fontSizeClass: Record<AnnouncementFontSize, string> = {
  small: "text-xs",
  medium: "text-xs sm:text-sm",
  large: "text-sm sm:text-base"
};

const heightClass: Record<AnnouncementBarHeight, string> = {
  compact: "min-h-8",
  normal: "min-h-10",
  large: "min-h-12"
};

const defaultSettings: AnnouncementBarSettings = {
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
};

export function AnnouncementBar({
  settings,
  items,
  announcements,
  speed = 28,
  backgroundColor,
  backgroundClassName = "bg-slate-950",
  textColor,
  textClassName = "",
  className = "",
  showSeparators = true,
  onDismiss
}: AnnouncementBarProps) {
  const resolvedSettings = { ...defaultSettings, ...settings };
  const activeAnnouncements: AnnouncementBarItem[] = items?.length
    ? items.filter((item) => item.text.trim())
    : (announcements ?? [])
      .filter((announcement) => announcement.isActive && announcement.text.trim())
      .map((announcement) => ({
        id: announcement.id,
        text: announcement.text,
        href: announcement.href,
        icon: announcement.icon,
        target: "same_tab"
      }));

  if (!resolvedSettings.isEnabled || !activeAnnouncements.length) {
    return null;
  }

  const shouldMarquee = resolvedSettings.enableMarquee && activeAnnouncements.length > 0;
  const marqueeItems = shouldMarquee ? [...activeAnnouncements, ...activeAnnouncements] : activeAnnouncements;
  const duration = settings ? speedDurations[resolvedSettings.scrollSpeed] : Math.max(8, speed);
  const style: AnnouncementBarStyle = {
    "--announcement-duration": `${duration}s`,
    backgroundColor: backgroundColor ?? resolvedSettings.backgroundColor,
    color: textColor ?? resolvedSettings.textColor
  };

  return (
    <section className={`relative w-full max-w-full overflow-hidden ${backgroundClassName} ${className}`} style={style} aria-label="Store announcements">
      <div className={`${resolvedSettings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} group flex ${heightClass[resolvedSettings.barHeight]} max-w-full items-center overflow-hidden whitespace-nowrap ${onDismiss ? "pr-12" : ""}`}>
        <div
          className={`${shouldMarquee ? "announcement-bar-track" : ""} flex min-w-max items-center py-2 ${resolvedSettings.pauseOnHover ? "group-hover:[animation-play-state:paused]" : ""} motion-reduce:animate-none`}
          style={{ animationDirection: resolvedSettings.direction === "right" ? "reverse" : "normal" }}
        >
          {marqueeItems.map((announcement, index) => (
            <AnnouncementItem
              key={`${announcement.id}-${index}`}
              announcement={announcement}
              textClassName={`${textClassName} ${fontSizeClass[resolvedSettings.fontSize]}`}
              showSeparator={settings ? resolvedSettings.showSeparator : showSeparators}
              separator={resolvedSettings.separator}
            />
          ))}
        </div>
      </div>
      {onDismiss ? (
        <button
          type="button"
          aria-label="Dismiss announcement"
          title="Dismiss"
          onClick={onDismiss}
          className={`absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-white/10 ${textClassName} shadow-sm transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18" />
            <path d="M6 6l12 12" />
          </svg>
        </button>
      ) : null}
    </section>
  );
}

function AnnouncementItem({ announcement, textClassName, showSeparator, separator }: { announcement: AnnouncementBarItem; textClassName: string; showSeparator: boolean; separator: string }) {
  const content = (
    <span className={`inline-flex items-center gap-2.5 px-4 font-bold uppercase tracking-[0.12em] sm:px-6 ${textClassName}`}>
      {announcement.icon ? <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/12 text-[11px] shadow-sm ring-1 ring-white/10 sm:h-7 sm:w-7 sm:text-xs">{announcement.icon}</span> : null}
      {announcement.badgeText ? <span className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] shadow-sm" style={{ backgroundColor: announcement.badgeBackgroundColor || "#ef4444", color: announcement.badgeTextColor || "#ffffff" }}>{announcement.badgeText}</span> : null}
      <span className={`${announcement.isHighlighted ? "underline decoration-current/40 underline-offset-4" : ""}`}>{announcement.text}</span>
      {showSeparator ? <span className="ml-2 opacity-50" aria-hidden="true">{separator || "\u2022"}</span> : null}
    </span>
  );

  if (!announcement.href) {
    return content;
  }

  return (
    <Link href={announcement.href} target={announcement.target === "new_tab" ? "_blank" : undefined} rel={announcement.target === "new_tab" ? "noopener noreferrer" : undefined} className="rounded-full transition opacity-95 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60">
      {content}
    </Link>
  );
}
