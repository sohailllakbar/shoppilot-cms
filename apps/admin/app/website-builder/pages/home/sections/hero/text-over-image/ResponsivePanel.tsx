"use client";

import {
  copyOverrideKeys,
  imageForDevice,
  overriddenKeys,
  resolveDeviceCopy,
  resolveDeviceValues,
  clearAllOverrides,
  type HeroCopyKey,
  type HeroDevice,
  type HeroDeviceValues, say
} from "@shoppilot/shared";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { DeviceField, Group, Notice, Segmented, Switch, useEditor } from "./ui";
import { ask } from "../../../../../../components/AskWindow";

const deviceIcons = { desktop: Monitor, tablet: Tablet, mobile: Smartphone };
const deviceNames: Record<HeroDevice, string> = { desktop: "Desktop", tablet: "Tablet", mobile: "Mobile" };

/** Plain-English names for every setting a device can override. */
export const deviceKeyLabels: Record<keyof HeroDeviceValues, string> = {
  height: "Hero height",
  contentPosition: "Text position",
  textAlign: "Text alignment",
  contentMaxWidth: "Text block width",
  paddingX: "Side padding",
  paddingY: "Top & bottom padding",
  contentGap: "Space between text and buttons",
  imageFocal: "Photo focus area",
  imageZoom: "Photo zoom",
  headingSize: "Heading size",
  descriptionSize: "Supporting text size",
  buttonsLayout: "Button arrangement",
  buttonsFullWidth: "Full-width buttons",
  showEyebrow: "Small label visibility",
  showHighlight: "Highlighted words visibility",
  showDescription: "Supporting text visibility",
  showPrimaryButton: "Main button visibility",
  showSecondaryButton: "Second button visibility"
};

/** Plain-English names for the words a device can write for itself. */
const copyKeyLabels: Record<HeroCopyKey, string> = {
  heading: "Heading words",
  highlight: "Highlighted words",
  description: "Supporting text words",
  primaryLabel: "Main button text",
  secondaryLabel: "Second button text"
};

function describe(key: keyof HeroDeviceValues, value: HeroDeviceValues[keyof HeroDeviceValues]): string {
  if (typeof value === "boolean") return value ? "Shown" : "Hidden";
  if (typeof value === "number") return key === "headingSize" || key === "descriptionSize" || key.startsWith("padding") || key === "contentMaxWidth" || key === "contentGap" ? `${value}px` : key === "imageZoom" ? `${value}%` : String(value);
  if (typeof value === "string") return value.replace(/_/g, " ");
  if (key === "height") {
    const height = value as HeroDeviceValues["height"];
    return height.preset === "custom" ? `${height.custom}px` : height.preset === "image" ? "match photo" : height.preset;
  }
  if (key === "imageFocal") {
    const focal = value as HeroDeviceValues["imageFocal"];
    return `${focal.x}% / ${focal.y}%`;
  }
  return "";
}

export function ResponsivePanel({ onJumpToPhotos }: { onJumpToPhotos: () => void }) {
  const editor = useEditor();
  const { config, device, setDevice, update } = editor;
  const Icon = deviceIcons[device];
  const tabletWords = copyOverrideKeys(config, "tablet");
  const mobileWords = copyOverrideKeys(config, "mobile");
  const tabletKeys = overriddenKeys(config, "tablet");
  const mobileKeys = overriddenKeys(config, "mobile");
  const editingKeys = device === "desktop" ? [] : overriddenKeys(config, device);
  const editingWords = device === "desktop" ? [] : copyOverrideKeys(config, device);
  const resolved = resolveDeviceValues(config, device);
  const words = resolveDeviceCopy(config, device);
  const { desktop, tablet, mobile } = config.background.images;
  const tabletCount = tabletKeys.length + tabletWords.length;
  const mobileCount = mobileKeys.length + mobileWords.length;
  const hasHighlight = Boolean(config.content.highlight || config.copy.tablet.highlight || config.copy.mobile.highlight);

  return (
    <Group
      title="Mobile & Responsive"
      icon={Smartphone}
      summary={`${tabletCount + mobileCount} device-specific setting${tabletCount + mobileCount === 1 ? "" : "s"}`}
      defaultOpen
    >
      <div className="space-y-2">
        <p className="text-xs font-medium text-zinc-300">Which device are you editing?</p>
        <Segmented
          label="Device being edited"
          value={device}
          onChange={setDevice}
          options={(["desktop", "tablet", "mobile"] as const).map((value) => ({ value, label: deviceNames[value], icon: deviceIcons[value] }))}
        />
        <Notice tone={device === "desktop" ? "info" : "warn"}>
          {device === "desktop" ? (
            <>Desktop is your starting point — tablet and mobile follow it automatically until you change a setting for them.</>
          ) : (
            <>
              <Icon className="mr-1 inline h-3 w-3 align-[-2px]" />
              You're editing <strong>{deviceNames[device]}</strong>. Size, position, spacing and button settings changed now apply to {device === "tablet" ? "tablet and mobile" : "mobile"} only. So do any words you write in Content and Buttons.
            </>
          )}
        </Notice>
      </div>

      <div className="space-y-1.5 rounded-md border border-zinc-800 bg-zinc-950/40 p-2.5 text-[11px] text-zinc-400">
        <p className="font-medium text-zinc-300">Photos</p>
        <p>Desktop: {desktop ? "your photo" : "none yet"}</p>
        <p>Tablet: {tablet ? "its own photo" : desktop ? "uses the desktop photo" : "none yet"}</p>
        <p>Mobile: {mobile ? "its own photo" : desktop ? "uses the desktop photo" : "none yet"}</p>
        <button type="button" onClick={onJumpToPhotos} className="font-medium text-emerald-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
          Change tablet &amp; mobile photos
        </button>
        {imageForDevice(config, device) ? null : <p className="text-amber-300">Add a photo first.</p>}
      </div>

      <DeviceField label="Button arrangement" valueKey="buttonsLayout">
        {(value, setValue) => (
          <Segmented
            label="Button arrangement"
            value={value}
            onChange={setValue}
            options={[
              { value: "inline", label: "Side by side" },
              { value: "stacked", label: "Stacked" }
            ]}
          />
        )}
      </DeviceField>
      <DeviceField label="Full-width buttons" valueKey="buttonsFullWidth" help="Makes buttons stretch across the text block — easier to tap on a phone.">
        {(value, setValue) => (
          <div className="flex items-center justify-between rounded-md bg-zinc-900/60 px-2.5 py-1.5">
            <span className="text-[11px] text-zinc-400">Stretch buttons on {device}</span>
            <Switch checked={value} onChange={setValue} label={`Full-width buttons on ${device}`} />
          </div>
        )}
      </DeviceField>

      <div className="space-y-2">
        <p className="text-xs font-medium text-zinc-300">Show on {device}</p>
        {(
          [
            ["showEyebrow", "Small label"],
            ...(hasHighlight ? ([["showHighlight", "Highlighted words"]] as const) : []),
            ["showDescription", "Supporting text"],
            ["showPrimaryButton", "Main button"],
            ["showSecondaryButton", "Second button"]
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between rounded-md bg-zinc-900/60 px-2.5 py-1.5">
            <span className="text-[11px] text-zinc-300">{label}</span>
            <Switch checked={resolved[key]} onChange={(value) => editor.setForDevice(key, value)} label={`${label} on ${device}`} />
          </div>
        ))}
      </div>

      {device !== "desktop" ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-zinc-300">Custom for {deviceNames[device]}</p>
            {editingKeys.length || editingWords.length ? (
              <button
                type="button"
                onClick={async () => {
                  if (await ask({ title: `Reset all ${deviceNames[device].toLowerCase()} settings?`, text: "This screen size follows the larger one again. You can take this back with Undo.", yes: "Reset" })) update((draft) => Object.assign(draft, clearAllOverrides(draft, device)));
                }}
                className="text-[11px] font-medium text-emerald-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                Reset all
              </button>
            ) : null}
          </div>
          {editingKeys.length || editingWords.length ? (
            <ul className="divide-y divide-zinc-800 rounded-md border border-zinc-800">
              {editingWords.map((key) => (
                <li key={`words-${key}`} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                  <span className="min-w-0 text-[11px] text-zinc-300">
                    {copyKeyLabels[key]} <span className="text-zinc-500">· “{words[key].length > 28 ? `${words[key].slice(0, 28)}…` : words[key]}”</span>
                  </span>
                  <button type="button" onClick={() => editor.resetCopyForDevice(key)} className="shrink-0 text-[11px] font-medium text-emerald-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                    Use default
                  </button>
                </li>
              ))}
              {editingKeys.map((key) => (
                <li key={key} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                  <span className="min-w-0 text-[11px] text-zinc-300">
                    {deviceKeyLabels[key]} <span className="text-zinc-500">· {describe(key, resolved[key])}</span>
                  </span>
                  <button type="button" onClick={() => editor.resetForDevice(key)} className="shrink-0 text-[11px] font-medium text-emerald-300 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400">
                    Use default
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11px] leading-4 text-zinc-500">{say("Nothing is customised for")} {device} — it follows {device === "mobile" && tabletCount ? "tablet and desktop" : "desktop"}.</p>
          )}
        </div>
      ) : (
        <p className="text-[11px] leading-4 text-zinc-500">
          Tablet has {tabletCount} custom setting{tabletCount === 1 ? "" : "s"}; mobile has {mobileCount}. Look for the amber <span className="rounded bg-amber-500/15 px-1 font-semibold text-amber-300">T</span> and{" "}
          <span className="rounded bg-amber-500/15 px-1 font-semibold text-amber-300">M</span> markers on a setting to see where a device differs.
        </p>
      )}
    </Group>
  );
}
