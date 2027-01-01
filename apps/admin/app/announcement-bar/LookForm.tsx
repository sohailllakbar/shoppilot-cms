import { contrastRatio, say } from "@shoppilot/shared";
import type { FormEvent } from "react";
import { ColorInput, DateInput, Input, Select, Toggle } from "../components/simpleForm";
import type { AnnouncementBarSettings, AnnouncementBarStyle } from "./types";

const styles: Array<[AnnouncementBarStyle, string, string]> = [
  ["marquee", "Moving across the bar", "All messages, one long line that keeps moving."],
  ["fade_rotator", "One after the other", "Calm and easy to read. Good for two or three messages."],
  ["static_row", "All next to each other", "Nothing moves. Best with one or two short messages."],
  ["countdown", "With a countdown", "Your first message with a clock. Good for the last days of a sale."],
  ["split_segments", "Left, middle and right", "Your first three messages. A phone shows the last two."]
];

/** Colors, movement and size of the whole bar. The page keeps the draft for its preview. */
export function LookForm({ look, lastDay, onChange, isSaving, onSave, onReset }: { look: AnnouncementBarSettings; lastDay: string; onChange: (look: AnnouncementBarSettings) => void; isSaving: boolean; onSave: () => void; onReset: () => void }) {
  const update = <Field extends keyof AnnouncementBarSettings>(field: Field, value: AnnouncementBarSettings[Field]) => onChange({ ...look, [field]: value });
  const isHardToRead = (contrastRatio(look.backgroundColor, look.textColor) ?? 21) < 4.5;
  const isMoving = look.barStyle === "marquee";
  const hasPace = isMoving || look.barStyle === "fade_rotator";
  const hasSeparator = isMoving || look.barStyle === "static_row";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave();
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Select label="How messages show" hint={styles.find(([style]) => style === look.barStyle)?.[2]} value={look.barStyle} onChange={(value) => onChange({ ...look, barStyle: value as AnnouncementBarStyle, enableMarquee: true })} options={styles.map(([style, name]) => [style, name])} />
      {look.barStyle === "countdown" ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <DateInput label="Last day of the offer" value={lastDay} onChange={(value) => update("countdownEndDate", value || null)} />
            <p className={`mt-1.5 text-sm leading-6 ${lastDay ? "text-zinc-400" : "font-semibold text-amber-300"}`}>{lastDay ? "The clock reaches zero at midnight." : "Choose a day, or shoppers see no clock."}</p>
          </div>
          <Input label="Words before the clock" value={look.countdownLabel} onChange={(value) => update("countdownLabel", value.slice(0, 40))} placeholder="Offer ends in" />
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <ColorInput label={say("Bar colour")} value={look.backgroundColor} onChange={(value) => update("backgroundColor", value)} />
        <ColorInput label={say("Text colour")} value={look.textColor} onChange={(value) => update("textColor", value)} />
      </div>
      {isHardToRead ? <p className="text-sm font-semibold leading-6 text-amber-300">{say("These two colours are too close to each other. Many people cannot read this.")}</p> : null}
      <div className="grid grid-cols-2 gap-3">
        <Select label="Text size" value={look.fontSize} onChange={(value) => update("fontSize", value as AnnouncementBarSettings["fontSize"])} options={[["small", "Small"], ["medium", "Medium"], ["large", "Large"]]} />
        <Select label="Height" value={look.barHeight} onChange={(value) => update("barHeight", value as AnnouncementBarSettings["barHeight"])} options={[["compact", "Low"], ["normal", "Normal"], ["large", "High"]]} />
      </div>
      <details className="rounded-2xl border border-zinc-800">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300">More choices</summary>
        <div className="space-y-5 border-t border-zinc-800 p-4">
          {hasPace ? <Select label={isMoving ? "How fast it moves" : "How fast messages change"} value={look.scrollSpeed} onChange={(value) => update("scrollSpeed", value as AnnouncementBarSettings["scrollSpeed"])} options={[["slow", "Slowly"], ["medium", "Normal"], ["fast", "Fast"]]} /> : null}
          {isMoving ? <Select label="It moves" value={look.direction} onChange={(value) => update("direction", value as AnnouncementBarSettings["direction"])} options={[["left", "To the left"], ["right", "To the right"]]} /> : null}
          <Select label="Where the bar is" value={look.position} onChange={(value) => update("position", value as AnnouncementBarSettings["position"])} options={[["top", "Above your logo and menu"], ["below_header", "Under your logo and menu"]]} />
          <div className="space-y-1">
            {isMoving ? <Toggle label="Stop when the mouse is on it" checked={look.pauseOnHover} onChange={(value) => update("pauseOnHover", value)} /> : null}
            {hasSeparator ? <Toggle label="A sign between messages" checked={look.showSeparator} onChange={(value) => update("showSeparator", value)} /> : null}
            <Toggle label="Use the full width of big screens" checked={look.isFullWidth} onChange={(value) => update("isFullWidth", value)} />
            <Toggle label="Shoppers can close the bar" checked={look.showCloseButton} onChange={(value) => onChange({ ...look, showCloseButton: value, rememberClose: value })} />
            {look.showCloseButton ? <Toggle label="Keep it closed when they come back" checked={look.rememberClose} onChange={(value) => update("rememberClose", value)} /> : null}
          </div>
          {hasSeparator && look.showSeparator ? <Input label="The sign" value={look.separator} onChange={(value) => update("separator", value.slice(0, 4))} placeholder="•" /> : null}
        </div>
      </details>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={isSaving} className="min-h-12 flex-1 rounded-xl bg-emerald-500 px-6 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-400 sm:flex-none">{isSaving ? "Saving..." : "Save the look"}</button>
        <button type="button" disabled={isSaving} onClick={onReset} className="min-h-12 rounded-xl border border-zinc-700 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-zinc-900 disabled:opacity-50">Back to the standard look</button>
      </div>
    </form>
  );
}
