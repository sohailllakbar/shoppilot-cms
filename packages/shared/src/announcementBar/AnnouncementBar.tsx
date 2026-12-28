import { t } from "../words";
import { Fragment, useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";

/**
 * The bar with short news at the top of the store.
 *
 * The storefront and the admin preview render this one component, so what the owner sees is what
 * shoppers get. It reacts to its own width, not to the window's.
 */

export type AnnouncementBarStyle = "marquee" | "fade_rotator" | "static_row" | "countdown" | "split_segments";
type Speed = "slow" | "medium" | "fast";

export type AnnouncementBarSettings = {
  isEnabled: boolean;
  enableMarquee: boolean;
  scrollSpeed: Speed;
  direction: "left" | "right";
  pauseOnHover: boolean;
  showSeparator: boolean;
  separator: string;
  backgroundColor: string;
  textColor: string;
  fontSize: "small" | "medium" | "large";
  barHeight: "compact" | "normal" | "large";
  isFullWidth?: boolean;
  showCloseButton?: boolean;
  rememberClose?: boolean;
  position?: "top" | "below_header";
  barStyle?: AnnouncementBarStyle;
  countdownEndDate?: string | null;
  countdownLabel?: string;
};

export type AnnouncementBarItem = {
  id: string;
  text: string;
  href: string;
  icon: string;
  target?: "same_tab" | "new_tab";
  isHighlighted?: boolean;
  badgeText?: string;
  badgeBackgroundColor?: string;
  badgeTextColor?: string;
};

type RenderLink = (props: HeroLinkRenderProps) => ReactNode;
type LayoutProps = { settings: AnnouncementBarSettings; items: AnnouncementBarItem[]; renderLink: RenderLink };

/** Letters that pass by in a second, so long and short news move at the same pace. */
const readingPace: Record<Speed, number> = { slow: 2.7, medium: 4.1, fast: 7.2 };
/** How long one message stays before the next. */
const holdSeconds: Record<Speed, number> = { slow: 6, medium: 4, fast: 2.5 };

const css = `
.sp-bar{position:relative;width:100%;max-width:100%;overflow:hidden;container-type:inline-size}
.sp-bar__row{display:flex;align-items:center;justify-content:center;width:100%;min-height:40px;padding:4px 8px;box-sizing:border-box}
.sp-bar--compact .sp-bar__row{min-height:32px}.sp-bar--large .sp-bar__row{min-height:48px}
.sp-bar--narrow .sp-bar__row{max-width:80rem;margin-inline:auto}
.sp-bar--one .sp-bar__row{padding-inline:52px}.sp-bar--two .sp-bar__row{padding-inline-end:92px}
.sp-bar--marquee .sp-bar__row{justify-content:flex-start}.sp-bar--marquee.sp-bar--one .sp-bar__row{padding-inline-start:8px}
.sp-bar__clip{min-width:0;flex:1;overflow:hidden}
.sp-bar__track{display:flex;white-space:nowrap;width:max-content;min-width:max-content;animation:sp-bar-scroll var(--sp-bar-seconds) linear infinite}
.sp-bar__track--right{animation-direction:reverse}
.sp-bar__group{display:flex;align-items:center}
.sp-bar__track--paused,.sp-bar__track--hover:hover{animation-play-state:paused}
.sp-bar__wrap{flex-wrap:wrap;gap:2px 0}
.sp-bar__stack{display:grid;justify-items:center;text-align:center}
.sp-bar__fade{grid-area:1/1;align-self:center;min-width:0;visibility:hidden}.sp-bar__fade--shown{visibility:visible;animation:sp-bar-fade .5s ease}
.sp-bar__split{justify-content:space-between;gap:12px}.sp-bar__split--single{justify-content:center}
.sp-bar__slot{min-width:0;text-align:center}
.sp-bar__item{display:inline-flex;box-sizing:border-box;max-width:100%;align-items:center;gap:8px;padding:4px 14px;font-size:12px;line-height:1.35;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
.sp-bar__link{color:inherit;text-decoration:none;border-radius:999px}
.sp-bar__link:hover .sp-bar__text{text-decoration:underline;text-underline-offset:4px}
.sp-bar__link:focus-visible,.sp-bar__button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
.sp-bar__text{min-width:0}
.sp-bar__icon{font-size:1.25em;line-height:1;letter-spacing:0}
.sp-bar__badge{flex-shrink:0;border-radius:999px;padding:3px 9px;font-size:10px;line-height:1.3;font-weight:800;letter-spacing:.12em}
.sp-bar__text--strong{text-decoration:underline;text-underline-offset:4px}
.sp-bar__separator{margin-inline-start:10px;opacity:.5}
.sp-bar__timer{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700}
.sp-bar__unit{border-radius:4px;background:color-mix(in srgb,currentColor 16%,transparent);padding:3px 6px;font-variant-numeric:tabular-nums}
.sp-bar__buttons{position:absolute;inset-inline-end:4px;top:50%;display:flex;transform:translateY(-50%)}
.sp-bar__button{display:grid;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:999px;background:none;color:inherit;cursor:pointer;opacity:.8}
.sp-bar__button:hover{opacity:1}
.sp-bar--text-large .sp-bar__item,.sp-bar--text-large .sp-bar__timer{font-size:14px}
@container (min-width:640px){
.sp-bar--text-medium .sp-bar__item,.sp-bar--text-medium .sp-bar__timer{font-size:14px}
.sp-bar--text-large .sp-bar__item,.sp-bar--text-large .sp-bar__timer{font-size:16px}
.sp-bar__item{padding-inline:22px}
}
@container (max-width:639px){.sp-bar__slot--first{display:none}.sp-bar__item{letter-spacing:.06em}}
@keyframes sp-bar-scroll{to{transform:translateX(var(--sp-way,-50%))}}
[dir=rtl] .sp-bar{--sp-way:50%}
@keyframes sp-bar-fade{from{opacity:0;transform:translateY(2px)}}
@media (prefers-reduced-motion:reduce){.sp-bar__track,.sp-bar__fade--shown{animation:none}.sp-bar__clip{overflow-x:auto}.sp-bar__group--copy{display:none}}
`;

/** The first red was too light for its white letters. It was saved with every message, also when nobody chose it. */
export const labelColour = (saved?: string | null) => (!saved || saved.toLowerCase() === "#ef4444" ? "#dc2626" : saved);

export function AnnouncementBar({ settings, items, renderLink = defaultRenderLink, onDismiss }: { settings: AnnouncementBarSettings; items: AnnouncementBarItem[]; renderLink?: RenderLink; onDismiss?: () => void }) {
  const [isPaused, setIsPaused] = useState(false);
  const shown = items.filter((item) => item.text.trim());
  if (!settings.isEnabled || !shown.length) return null;

  const isMoving = settings.barStyle === "marquee" || !settings.barStyle ? settings.enableMarquee : settings.barStyle === "fade_rotator" && shown.length > 1;
  // A marquee that stands still is a plain row.
  const layout = (settings.barStyle ?? "marquee") === "marquee" && !settings.enableMarquee ? "static_row" : settings.barStyle ?? "marquee";
  const buttons = Number(isMoving) + Number(Boolean(onDismiss));
  const props = { settings, items: shown, renderLink };

  return (
    <section
      aria-label={t("Store announcements")}
      style={{ backgroundColor: settings.backgroundColor, color: settings.textColor }}
      className={`sp-bar sp-bar--${layout} sp-bar--${settings.barHeight} sp-bar--text-${settings.fontSize}${settings.isFullWidth === false ? " sp-bar--narrow" : ""}${buttons ? ` sp-bar--${buttons === 1 ? "one" : "two"}` : ""}`}
    >
      <style>{css}</style>
      {layout === "marquee" ? <Marquee {...props} isPaused={isPaused} /> : null}
      {layout === "fade_rotator" ? <OneByOne {...props} isPaused={isPaused} /> : null}
      {layout === "static_row" ? (
        <div className="sp-bar__row sp-bar__wrap">
          {shown.map((item, index) => <Message key={item.id} item={item} renderLink={renderLink} separator={settings.showSeparator && index < shown.length - 1 ? settings.separator : ""} />)}
        </div>
      ) : null}
      {layout === "countdown" ? <Countdown {...props} /> : null}
      {layout === "split_segments" ? (
        <div className={`sp-bar__row sp-bar__split${shown.length === 1 ? " sp-bar__split--single" : ""}`}>
          {shown.slice(0, 3).map((item, index, all) => (
            // Three do not fit next to each other on a phone.
            <div key={item.id} className={`sp-bar__slot${all.length === 3 && index === 0 ? " sp-bar__slot--first" : ""}`}><Message item={item} renderLink={renderLink} /></div>
          ))}
        </div>
      ) : null}
      {buttons ? (
        <div className="sp-bar__buttons">
          {isMoving ? (
            <button type="button" className="sp-bar__button" aria-label={isPaused ? t("Let the announcements move") : t("Stop the moving announcements")} onClick={() => setIsPaused(!isPaused)}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d={isPaused ? "M8 5v14l11-7z" : "M7 5h3v14H7zM14 5h3v14h-3z"} /></svg>
            </button>
          ) : null}
          {onDismiss ? (
            <button type="button" className="sp-bar__button" aria-label={t("Close announcements")} onClick={onDismiss}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function Marquee({ settings, items, renderLink, isPaused }: LayoutProps & { isPaused: boolean }) {
  const separator = settings.showSeparator ? settings.separator : "";
  // Short news is repeated until it is wider than a large screen; otherwise the bar has a hole.
  const length = items.reduce((sum, item) => sum + item.text.length + 8, 0);
  const copies = Math.min(12, Math.max(1, Math.ceil(240 / length)));
  const group = (isCopy: boolean) => (
    <div className={`sp-bar__group${isCopy ? " sp-bar__group--copy" : ""}`} aria-hidden={isCopy || undefined}>
      {items.map((item) => <Message key={item.id} item={item} renderLink={renderLink} separator={separator} isCopy={isCopy} />)}
    </div>
  );
  return (
    <div className="sp-bar__row" style={{ "--sp-bar-seconds": `${Math.round((length * copies) / readingPace[settings.scrollSpeed])}s` } as CSSProperties}>
      <div className="sp-bar__clip">
        <div className={`sp-bar__track${settings.direction === "right" ? " sp-bar__track--right" : ""}${isPaused ? " sp-bar__track--paused" : ""}${settings.pauseOnHover ? " sp-bar__track--hover" : ""}`}>
          {/* Screen readers and the keyboard meet every message once. */}
          {Array.from({ length: copies * 2 }, (_, index) => <Fragment key={index}>{group(index > 0)}</Fragment>)}
        </div>
      </div>
    </div>
  );
}

function OneByOne({ settings, items, renderLink, isPaused }: LayoutProps & { isPaused: boolean }) {
  const [index, setIndex] = useState(0);
  const seconds = holdSeconds[settings.scrollSpeed];
  useEffect(() => {
    if (isPaused || items.length < 2) return;
    const timer = window.setInterval(() => setIndex((current) => current + 1), seconds * 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, items.length, seconds]);
  // All messages lie on top of each other, so the page below does not jump when a longer one comes.
  return (
    <div className="sp-bar__row">
      <div className="sp-bar__stack">
        {items.map((item, place) => <div key={item.id} className={`sp-bar__fade${place === index % items.length ? " sp-bar__fade--shown" : ""}`}><Message item={item} renderLink={renderLink} /></div>)}
      </div>
    </div>
  );
}

// The store's server draws this a moment before the browser does, so the two may differ by a second.
function Countdown({ settings, items, renderLink }: LayoutProps) {
  const [now, setNow] = useState(() => Date.now());
  const end = settings.countdownEndDate ? new Date(settings.countdownEndDate).getTime() : 0;
  useEffect(() => {
    if (!end) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [end]);
  const left = Math.floor((end - now) / 1000);
  const [days, hours, minutes] = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60];
  const units: Array<[number, string]> = [[days, "{n}d"], [hours, "{n}h"], [minutes, "{n}m"], [left % 60, "{n}s"]];
  return (
    <div className="sp-bar__row sp-bar__wrap">
      {items[0] ? <Message item={items[0]} renderLink={renderLink} /> : null}
      {left > 0 ? (
        <div className="sp-bar__timer" role="timer" aria-label={`${settings.countdownLabel ?? ""} ${t("{days} days {hours} hours {minutes} minutes", { days, hours, minutes })}`.trim()} suppressHydrationWarning>
          {settings.countdownLabel ? <span>{settings.countdownLabel}</span> : null}
          {units.map(([value, unit]) => <span key={unit} className="sp-bar__unit" suppressHydrationWarning>{t(unit, { n: String(value).padStart(2, "0") })}</span>)}
        </div>
      ) : null}
    </div>
  );
}

function Message({ item, renderLink, separator, isCopy = false }: { item: AnnouncementBarItem; renderLink: RenderLink; separator?: string; isCopy?: boolean }) {
  const content = (
    <span className="sp-bar__item">
      {item.icon ? <span className="sp-bar__icon" aria-hidden="true">{item.icon}</span> : null}
      {item.badgeText ? <span className="sp-bar__badge" style={{ backgroundColor: labelColour(item.badgeBackgroundColor), color: item.badgeTextColor || "#ffffff" }}>{item.badgeText}</span> : null}
      <span className={`sp-bar__text${item.isHighlighted ? " sp-bar__text--strong" : ""}`}>{item.text}</span>
      {separator ? <span className="sp-bar__separator" aria-hidden="true">{separator}</span> : null}
    </span>
  );
  if (!item.href) return content;
  const newTab = item.target === "new_tab" ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return <>{renderLink({ href: item.href, className: "sp-bar__link", children: content, ...newTab, ...(isCopy ? { tabIndex: -1 } : {}) })}</>;
}
