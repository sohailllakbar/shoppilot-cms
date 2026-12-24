import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";

type AnnouncementScrollSpeed = "slow" | "medium" | "fast";
type AnnouncementDirection = "left" | "right";
type AnnouncementFontSize = "small" | "medium" | "large";
type AnnouncementBarHeight = "compact" | "normal" | "large";
type AnnouncementTarget = "same_tab" | "new_tab";
type AnnouncementPosition = "top" | "below_header";
export type AnnouncementBarStyle = "marquee" | "fade_rotator" | "static_row" | "countdown" | "split_segments";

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
  barStyle?: AnnouncementBarStyle;
  countdownEndDate?: string | null;
  countdownLabel?: string;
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

type AnnouncementBarStyleVars = CSSProperties & {
  "--announcement-duration": string;
};

const speedDurations: Record<AnnouncementScrollSpeed, number> = {
  slow: 42,
  medium: 28,
  fast: 16
};

// Reused for fade_rotator too — reinterpreted as "seconds each message holds
// before cross-fading to the next" rather than a scroll duration.
const rotatorHoldSeconds: Record<AnnouncementScrollSpeed, number> = {
  slow: 6,
  medium: 4,
  fast: 2.5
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
  position: "top",
  barStyle: "marquee",
  countdownEndDate: null,
  countdownLabel: "Offer ends in"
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

  const barStyle = settings ? resolvedSettings.barStyle ?? "marquee" : "marquee";
  const resolvedTextClassName = `${textClassName} ${fontSizeClass[resolvedSettings.fontSize]}`;
  const resolvedShowSeparator = settings ? resolvedSettings.showSeparator : showSeparators;
  const outerStyle: CSSProperties = {
    backgroundColor: backgroundColor ?? resolvedSettings.backgroundColor,
    color: textColor ?? resolvedSettings.textColor
  };

  return (
    <section className={`relative w-full max-w-full overflow-hidden ${backgroundClassName} ${className}`} style={outerStyle} aria-label="Store announcements">
      {barStyle === "fade_rotator" ? (
        <FadeRotatorBar settings={resolvedSettings} items={activeAnnouncements} textClassName={resolvedTextClassName} onDismiss={onDismiss} isPaused={isPaused} setIsPaused={setIsPaused} />
      ) : barStyle === "static_row" ? (
        <StaticRowBar settings={resolvedSettings} items={activeAnnouncements} textClassName={resolvedTextClassName} showSeparator={resolvedShowSeparator} onDismiss={onDismiss} />
      ) : barStyle === "countdown" ? (
        <CountdownBar settings={resolvedSettings} items={activeAnnouncements} textClassName={resolvedTextClassName} onDismiss={onDismiss} />
      ) : barStyle === "split_segments" ? (
        <SplitSegmentsBar settings={resolvedSettings} items={activeAnnouncements} textClassName={resolvedTextClassName} onDismiss={onDismiss} />
      ) : (
        <MarqueeBar settings={resolvedSettings} items={activeAnnouncements} speed={speed} textClassName={resolvedTextClassName} showSeparator={resolvedShowSeparator} hasSettings={Boolean(settings)} onDismiss={onDismiss} isPaused={isPaused} setIsPaused={setIsPaused} />
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Marquee — the original/default style: every message scrolls continuously
// (or sits as one static flowing row when the merchant turns scrolling off).
// ---------------------------------------------------------------------------
function MarqueeBar({
  settings,
  items,
  speed,
  textClassName,
  showSeparator,
  hasSettings,
  onDismiss,
  isPaused,
  setIsPaused
}: {
  settings: AnnouncementBarSettings;
  items: AnnouncementBarItem[];
  speed: number;
  textClassName: string;
  showSeparator: boolean;
  hasSettings: boolean;
  onDismiss?: () => void;
  isPaused: boolean;
  setIsPaused: (updater: (current: boolean) => boolean) => void;
}) {
  const shouldMarquee = settings.enableMarquee && items.length > 0;
  const duration = hasSettings ? speedDurations[settings.scrollSpeed] : Math.max(8, speed);
  const style: AnnouncementBarStyleVars = { "--announcement-duration": `${duration}s` };

  return (
    <>
      <div
        className={`${settings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} group flex ${heightClass[settings.barHeight]} max-w-full items-center whitespace-nowrap ${shouldMarquee ? "pl-2" : ""} ${onDismiss ? "pr-20" : shouldMarquee ? "pr-12" : ""}`}
        style={style}
      >
        {/* Clip inside the padding, so the text never scrolls underneath the pause/close buttons. */}
        <div className="min-w-0 flex-1 overflow-hidden">
          <div
            className={`${shouldMarquee ? "announcement-bar-track" : ""} flex min-w-max items-center py-2 ${settings.pauseOnHover ? "group-hover:[animation-play-state:paused]" : ""} motion-reduce:animate-none`}
            style={{
              animationDirection: settings.direction === "right" ? "reverse" : "normal",
              ...(isPaused ? { animationPlayState: "paused" } : null)
            }}
          >
            {/* Real, screen-reader-visible copy — always present, always focusable. */}
            <div className="flex min-w-max items-center">
              {items.map((announcement) => (
                <AnnouncementItem key={announcement.id} announcement={announcement} textClassName={textClassName} showSeparator={showSeparator} separator={settings.separator} />
              ))}
            </div>
            {/* Visual-only clone that completes the seamless marquee loop — hidden
                from assistive tech and removed from tab order so a screen reader
                or keyboard user never encounters every message and link twice. */}
            {shouldMarquee ? (
              <div className="flex min-w-max items-center" aria-hidden="true">
                {items.map((announcement) => (
                  <AnnouncementItem key={`${announcement.id}-clone`} announcement={announcement} textClassName={textClassName} showSeparator={showSeparator} separator={settings.separator} decorative />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <BarControls showPause={shouldMarquee} isPaused={isPaused} onTogglePause={() => setIsPaused((current) => !current)} textClassName={textClassName} onDismiss={onDismiss} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Fade Rotator — one message at a time, cross-fading to the next on a timer.
// ---------------------------------------------------------------------------
function FadeRotatorBar({
  settings,
  items,
  textClassName,
  onDismiss,
  isPaused,
  setIsPaused
}: {
  settings: AnnouncementBarSettings;
  items: AnnouncementBarItem[];
  textClassName: string;
  onDismiss?: () => void;
  isPaused: boolean;
  setIsPaused: (updater: (current: boolean) => boolean) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const holdSeconds = rotatorHoldSeconds[settings.scrollSpeed];

  useEffect(() => {
    if (isPaused || items.length <= 1) return;
    const timer = window.setInterval(() => setActiveIndex((current) => (current + 1) % items.length), holdSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, items.length, holdSeconds]);

  const activeItem = items[Math.min(activeIndex, items.length - 1)];
  if (!activeItem) return null;

  return (
    <>
      <div className={`${settings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} flex ${heightClass[settings.barHeight]} items-center justify-center px-4 ${onDismiss || items.length > 1 ? "pr-20" : ""}`}>
        <div key={activeItem.id} className="motion-safe:animate-[announcement-fade_500ms_ease]">
          <AnnouncementItem announcement={activeItem} textClassName={textClassName} showSeparator={false} separator={settings.separator} />
        </div>
      </div>
      {items.length > 1 ? (
        <div className="absolute bottom-1 left-1/2 flex -translate-x-1/2 gap-1.5" aria-hidden="true">
          {items.map((item, index) => (
            <span key={item.id} className={`h-1 rounded-full transition-all ${index === activeIndex ? "w-4 bg-current" : "w-1 bg-current opacity-40"}`} />
          ))}
        </div>
      ) : null}
      <BarControls showPause={items.length > 1} isPaused={isPaused} onTogglePause={() => setIsPaused((current) => !current)} textClassName={textClassName} onDismiss={onDismiss} pauseLabel="rotating announcements" />
    </>
  );
}

// ---------------------------------------------------------------------------
// Static Row — every message shown at once, evenly spaced, no motion.
// ---------------------------------------------------------------------------
function StaticRowBar({
  settings,
  items,
  textClassName,
  showSeparator,
  onDismiss
}: {
  settings: AnnouncementBarSettings;
  items: AnnouncementBarItem[];
  textClassName: string;
  showSeparator: boolean;
  onDismiss?: () => void;
}) {
  return (
    <>
      <div className={`${settings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} flex ${heightClass[settings.barHeight]} flex-wrap items-center justify-center gap-x-1 gap-y-1 px-4 py-1.5 ${onDismiss ? "pr-14" : ""}`}>
        {items.map((announcement, index) => (
          <AnnouncementItem key={announcement.id} announcement={announcement} textClassName={textClassName} showSeparator={showSeparator && index < items.length - 1} separator={settings.separator} />
        ))}
      </div>
      <BarControls showPause={false} isPaused={false} onTogglePause={() => {}} textClassName={textClassName} onDismiss={onDismiss} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Countdown — the first active message as a headline, plus a live timer.
// ---------------------------------------------------------------------------
function CountdownBar({ settings, items, textClassName, onDismiss }: { settings: AnnouncementBarSettings; items: AnnouncementBarItem[]; textClassName: string; onDismiss?: () => void }) {
  const headline = items[0];
  const [remaining, setRemaining] = useState(() => (settings.countdownEndDate ? new Date(settings.countdownEndDate).getTime() - Date.now() : 0));

  useEffect(() => {
    if (!settings.countdownEndDate) return;
    const timer = window.setInterval(() => setRemaining(new Date(settings.countdownEndDate as string).getTime() - Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [settings.countdownEndDate]);

  if (!headline) return null;

  const hasCountdown = Boolean(settings.countdownEndDate) && remaining > 0;
  const days = Math.floor(remaining / 86_400_000);
  const hours = Math.floor((remaining % 86_400_000) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const seconds = Math.floor((remaining % 60_000) / 1000);

  return (
    <>
      <div className={`${settings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} flex ${heightClass[settings.barHeight]} flex-wrap items-center justify-center gap-3 px-4 py-1.5 ${onDismiss ? "pr-14" : ""}`}>
        <AnnouncementItem announcement={headline} textClassName={textClassName} showSeparator={false} separator={settings.separator} />
        {hasCountdown ? (
          <div className="flex items-center gap-2" role="timer" aria-label={`${settings.countdownLabel || "Offer ends in"}: ${days} days ${hours} hours ${minutes} minutes ${seconds} seconds`}>
            {settings.countdownLabel ? <span className={`opacity-75 ${textClassName}`}>{settings.countdownLabel}</span> : null}
            {[
              { label: "d", value: days },
              { label: "h", value: hours },
              { label: "m", value: minutes },
              { label: "s", value: seconds }
            ].map((unit) => (
              <span key={unit.label} className="rounded bg-white/15 px-1.5 py-0.5 font-admin-mono text-xs font-black tabular-nums">
                {String(unit.value).padStart(2, "0")}
                {unit.label}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      <BarControls showPause={false} isPaused={false} onTogglePause={() => {}} textClassName={textClassName} onDismiss={onDismiss} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Split Segments — up to three messages in fixed left / center / right slots.
// ---------------------------------------------------------------------------
function SplitSegmentsBar({ settings, items, textClassName, onDismiss }: { settings: AnnouncementBarSettings; items: AnnouncementBarItem[]; textClassName: string; onDismiss?: () => void }) {
  const segments = items.slice(0, 3);
  const justify = segments.length === 1 ? "justify-center" : "justify-between";
  // With all three slots filled, the left one collapses on narrow screens so
  // the center/right messages (the ones a merchant usually leads with) don't
  // get crushed into an unreadable line.
  const hideLeftOnMobile = segments.length === 3;

  return (
    <>
      <div className={`${settings.isFullWidth ? "w-full" : "mx-auto w-full max-w-7xl"} flex ${heightClass[settings.barHeight]} ${justify} items-center gap-3 overflow-hidden px-4 ${onDismiss ? "pr-14" : ""}`}>
        {segments.map((announcement, index) => (
          <div key={announcement.id} className={`min-w-0 shrink truncate ${hideLeftOnMobile && index === 0 ? "hidden sm:block" : ""}`}>
            <AnnouncementItem announcement={announcement} textClassName={textClassName} showSeparator={false} separator={settings.separator} />
          </div>
        ))}
      </div>
      <BarControls showPause={false} isPaused={false} onTogglePause={() => {}} textClassName={textClassName} onDismiss={onDismiss} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Shared pause/dismiss control cluster, top-right.
// ---------------------------------------------------------------------------
function BarControls({
  showPause,
  isPaused,
  onTogglePause,
  textClassName,
  onDismiss,
  pauseLabel = "scrolling announcements"
}: {
  showPause: boolean;
  isPaused: boolean;
  onTogglePause: () => void;
  textClassName: string;
  onDismiss?: () => void;
  pauseLabel?: string;
}) {
  if (!showPause && !onDismiss) return null;

  return (
    <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5">
      {showPause ? (
        <button
          type="button"
          aria-pressed={isPaused}
          aria-label={isPaused ? `Resume ${pauseLabel}` : `Pause ${pauseLabel}`}
          title={isPaused ? "Resume" : "Pause"}
          onClick={onTogglePause}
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
