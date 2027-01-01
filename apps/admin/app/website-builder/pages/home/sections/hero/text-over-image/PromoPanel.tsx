"use client";

import type { HeroBadgePlacement, HeroBadgeStyle, HeroCountdownStyle } from "@shoppilot/shared";
import { say } from "@shoppilot/shared";
import { BadgePercent } from "lucide-react";
import { paysAtTheDoorHere } from "../../../../../../lib/local";
import { LinkPicker } from "./LinkPicker";
import { ColorInput, Disclosure, Field, Group, Segmented, SwitchRow, TextInput, useEditor } from "./ui";

const placementOptions: Array<{ value: HeroBadgePlacement; label: string }> = [
  { value: "above_label", label: "Above text" },
  { value: "top_left", label: "Top left" },
  { value: "top_right", label: "Top right" }
];
const badgeStyleOptions: Array<{ value: HeroBadgeStyle; label: string }> = [
  { value: "solid", label: "Filled" },
  { value: "outline", label: "Outline" }
];
const countdownStyleOptions: Array<{ value: HeroCountdownStyle; label: string }> = [
  { value: "boxes", label: "Boxes" },
  { value: "inline", label: "Simple" }
];

/** `2026-12-31T18:00:00.000Z` → the `YYYY-MM-DDTHH:mm` an `<input type=datetime-local>` wants, in the viewer's time zone. */
const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
};

const fromLocalInput = (value: string): string | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

export function PromoPanel() {
  const { config, set } = useEditor();
  const { badge, countdown, trust, heroLink } = config.promo;
  const active = [badge.enabled && "badge", countdown.enabled && "countdown", trust.enabled && "reassurances", heroLink.type !== "none" && "link"].filter(Boolean);
  const items = [...trust.items, "", "", "", ""].slice(0, 4);

  return (
    <Group title="Sale & trust" icon={BadgePercent} summary={active.length ? active.join(", ") : "Badge, countdown, reassurances"}>
      <SwitchRow label="Sale badge" help="A small tag such as SALE, NEW or -30%." checked={badge.enabled} onChange={(value) => set("promo.badge.enabled", value)} />
      {badge.enabled ? (
        <div className="space-y-3 border-l border-zinc-800 pl-3">
          <Field label="Badge text" path="promo.badge.text">
            <TextInput value={badge.text} onChange={(value) => set("promo.badge.text", value)} maxLength={24} placeholder="SALE" />
          </Field>
          <Field label="Where" path="promo.badge.placement">
            <Segmented label="Badge position" value={badge.placement} options={placementOptions} onChange={(value) => set("promo.badge.placement", value)} />
          </Field>
          <Field label="Look" path="promo.badge.style">
            <Segmented label="Badge style" value={badge.style} options={badgeStyleOptions} onChange={(value) => set("promo.badge.style", value)} />
          </Field>
          <Field label={say("Badge colour")} path="promo.badge.background">
            <ColorInput label={say("Badge colour")} value={badge.background} onChange={(value) => set("promo.badge.background", value)} />
          </Field>
          <Field label={say("Badge text colour")} path="promo.badge.color">
            <ColorInput label={say("Badge text colour")} value={badge.color} onChange={(value) => set("promo.badge.color", value)} />
          </Field>
        </div>
      ) : null}

      <SwitchRow label="Countdown timer" help="Counts down to the moment your offer ends." checked={countdown.enabled} onChange={(value) => set("promo.countdown.enabled", value)} />
      {countdown.enabled ? (
        <div className="space-y-3 border-l border-zinc-800 pl-3">
          <Field label="Offer ends on" path="promo.countdown.endsAt" help="In your own time zone. Pick a date in the future.">
            <input
              type="datetime-local"
              aria-label="Offer ends on"
              value={toLocalInput(countdown.endsAt)}
              onChange={(event) => set("promo.countdown.endsAt", fromLocalInput(event.target.value))}
              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </Field>
          <Field label="Words before the numbers" path="promo.countdown.label">
            <TextInput value={countdown.label} onChange={(value) => set("promo.countdown.label", value)} maxLength={40} placeholder="Ends in" />
          </Field>
          <Field label="Look" path="promo.countdown.style">
            <Segmented label="Countdown style" value={countdown.style} options={countdownStyleOptions} onChange={(value) => set("promo.countdown.style", value)} />
          </Field>
          <SwitchRow label="Hide it when time is up" help="Otherwise it stays on screen showing zeros." checked={countdown.hideWhenEnded} onChange={(value) => set("promo.countdown.hideWhenEnded", value)} />
          {!countdown.endsAt ? <p className="text-[11px] text-amber-300">Pick an end date and time, or the countdown will not appear.</p> : null}
        </div>
      ) : null}

      <SwitchRow label="Reassurance row" help="Short promises under the buttons, like free delivery." checked={trust.enabled} onChange={(value) => set("promo.trust.enabled", value)} />
      {trust.enabled ? (
        <div className="space-y-2 border-l border-zinc-800 pl-3">
          {items.map((item, index) => (
            <TextInput
              key={index}
              value={item}
              maxLength={40}
              placeholder={["Free delivery", "Easy returns", "Secure checkout", paysAtTheDoorHere() ? "Cash on delivery" : "Gift wrapping"][index]}
              onChange={(value) => set("promo.trust.items", items.map((entry, position) => (position === index ? value : entry)))}
            />
          ))}
          <p className="text-[11px] text-zinc-500">Leave a box empty to skip it. Up to four.</p>
        </div>
      ) : null}

      <Disclosure label="Make the whole hero clickable">
        <p className="text-[11px] leading-4 text-zinc-500">Visitors can click anywhere on the picture. The buttons still work on their own.</p>
        <LinkPicker link={heroLink} required={false} onChange={(link) => set("promo.heroLink", link)} />
      </Disclosure>
    </Group>
  );
}
