import { Link } from "react-router-dom";
import { useState } from "react";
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
  separator: "•",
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
  const [isPaused, setIsPaused] = useState(false);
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
  const duration = settings ? speedDurations[resolvedSettings.scrollSpeed] : Math.max(8, speed);
  const style: AnnouncementBarStyle = {
    "--announcement-duration": `${duration}s`,
    backgroundColor: backgroundColor ?? resolvedSettings.backgroundColor,
    color: textColor ?? resolvedSettings.textColor
  };
  const resolvedTextClassName = `${textClassName} ${fontSizeClass[resolvedSettings.fontSize]}`;
  const resolvedShowSeparator = settings ? resolvedSettings.showSeparator : showSeparators;

  return (
    <section className={`relative w-full max-w-full overflow-hidden ${backgroundClassName} ${className}`} style={style} aria-label="Store announcements">
      <div
        className={`${resolvedSettings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} group flex ${heightClass[resolvedSettings.barHeight]} max-w-full items-center overflow-hidden whitespace-nowrap ${shouldMarquee ? "pl-2" : ""} ${onDismiss ? "pr-20" : shouldMarquee ? "pr-12" : ""}`}
      >
        <div
          className={`${shouldMarquee ? "announcement-bar-track" : ""} flex min-w-max items-center py-2 ${resolvedSettings.pauseOnHover ? "group-hover:[animation-play-state:paused]" : ""} motion-reduce:animate-none`}
          style={{
            animationDirection: resolvedSettings.direction === "right" ? "reverse" : "normal",
            ...(isPaused ? { animationPlayState: "paused" } : null)
          }}
        >
          {/* Real, screen-reader-visible copy — always present, always focusable. */}
          <div className="flex min-w-max items-center">
            {activeAnnouncements.map((announcement) => (
              <AnnouncementItem key={announcement.id} announcement={announcement} textClassName={resolvedTextClassName} showSeparator={resolvedShowSeparator} separator={resolvedSettings.separator} />
            ))}
          </div>
          {/* Visual-only clone that completes the seamless marquee loop — hidden
              from assistive tech and removed from tab order so a screen reader
              or keyboard user never encounters every message and link twice. */}
          {shouldMarquee ? (
            <div className="flex min-w-max items-center" aria-hidden="true">
              {activeAnnouncements.map((announcement) => (
                <AnnouncementItem key={`${announcement.id}-clone`} announcement={announcement} textClassName={resolvedTextClassName} showSeparator={resolvedShowSeparator} separator={resolvedSettings.separator} decorative />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
        {shouldMarquee ? (
          <button
            type="button"
            aria-pressed={isPaused}
            aria-label={isPaused ? "Resume scrolling announcements" : "Pause scrolling announcements"}
            title={isPaused ? "Resume" : "Pause"}
            onClick={() => setIsPaused((current) => !current)}
            className={`flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/10 ${textClassName} shadow-sm transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60`}
          >
            {isPaused ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 translate-x-px" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
                <path d="M7 5h3v14H7zM14 5h3v14h-3z" />
              </svg>
            )}
          </button>
        ) : null}
        {onDismiss ? (
          <button
            type="button"
            aria-label="Dismiss announcement"
            title="Dismiss"
            onClick={onDismiss}
            className={`flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/10 ${textClassName} shadow-sm transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6 6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        ) : null}
      </div>
    </section>
  );
}

function AnnouncementItem({
  announcement,
  textClassName,
  showSeparator,
  separator,
  decorative = false
}: {
  announcement: AnnouncementBarItem;
  textClassName: string;
  showSeparator: boolean;
  separator: string;
  decorative?: boolean;
}) {
  const content = (
    <span className={`inline-flex items-center gap-2.5 px-4 font-bold uppercase tracking-[0.12em] sm:px-6 ${textClassName}`}>
      {announcement.icon ? (
        <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-white/12 px-1.5 text-[11px] leading-none shadow-sm ring-1 ring-white/10 sm:h-7 sm:min-w-7 sm:text-xs">
          {announcement.icon}
        </span>
      ) : null}
      {announcement.badgeText ? <span className="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.14em] shadow-sm" style={{ backgroundColor: announcement.badgeBackgroundColor || "#ef4444", color: announcement.badgeTextColor || "#ffffff" }}>{announcement.badgeText}</span> : null}
      <span className={`${announcement.isHighlighted ? "underline decoration-current/40 underline-offset-4" : ""}`}>{announcement.text}</span>
      {showSeparator ? <span className="ml-2 opacity-50" aria-hidden="true">{separator || "•"}</span> : null}
    </span>
  );

  if (!announcement.href) {
    return content;
  }

  return (
    <Link
      to={announcement.href}
      target={announcement.target === "new_tab" ? "_blank" : undefined}
      rel={announcement.target === "new_tab" ? "noopener noreferrer" : undefined}
      tabIndex={decorative ? -1 : undefined}
      className="rounded-full transition opacity-95 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      {content}
    </Link>
  );
}
