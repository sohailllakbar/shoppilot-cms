"use client";

import { bannerHoverLabels, bannerHovers, bannerRecommendedSize, bannerShapeLabels, bannerShapes, createDefaultBannerConfig, type BannerShape, type HeroDevice, type HeroImage, say } from "@shoppilot/shared";
import { Image as ImageIcon, LayoutTemplate, MousePointerClick, RotateCcw, Settings2 } from "lucide-react";
import type { ReactNode } from "react";
import { Disclosure, Group, Notice, SelectInput, Slider, Switch, SwitchRow, TextInput, buttonClass, inputClass } from "../../../../../hero-kit/controls";
import { PlainFieldView } from "../../../../../hero-kit/fields";
import { getIn, stableStringify } from "../../../../../hero-kit/history";
import { ImagePicker } from "../../../../../hero-kit/ImagePicker";
import { LinkPicker } from "../../../../../hero-kit/LinkPicker";
import { useBanner } from "./useBannerEditor";
import { ask } from "../../../../../../components/AskWindow";
import { resetDesignQuestion } from "../../../../../hero-kit/questions";

const defaults = createDefaultBannerConfig();

/** A setting with a built-in default, showing a reset when it differs. */
export function Field({ label, path, help, htmlFor, children }: { label: string; path?: string; help?: string; htmlFor?: string; children: ReactNode }) {
  const editor = useBanner();
  const modified = path ? stableStringify(getIn(editor.config, path)) !== stableStringify(getIn(defaults, path)) : false;
  return (
    <PlainFieldView label={label} htmlFor={htmlFor} help={help} modified={modified} onReset={path ? () => editor.reset(path) : undefined}>
      {children}
    </PlainFieldView>
  );
}

const deviceName = (device: HeroDevice) => (device === "desktop" ? "Desktop" : device === "tablet" ? "Tablet" : "Phone");

/** The three artworks: one banner per kind of screen. */
export function ImagesGroup({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const { config, update } = useBanner();
  const { images } = config;
  const setImage = (slot: HeroDevice) => (image: HeroImage | null) => update((draft) => void (draft.images[slot] = image));

  return (
    <Group title="Banner image" icon={ImageIcon} summary={images.desktop ? "Banner added" : "No banner yet"} defaultOpen>
      <ImagePicker
        label="Banner (desktop)"
        value={images.desktop}
        onChange={setImage("desktop")}
        onBusyChange={onBusyChange}
        recommendedWidth={1400}
        helper={`Your finished design from Canva or Figma. About ${bannerRecommendedSize.desktop.width} × ${bannerRecommendedSize.desktop.height}px works best.`}
      />
      <Disclosure label="Different banners for tablet & phone" defaultOpen={Boolean(images.tablet || images.mobile)}>
        <p className="text-[11px] leading-4 text-zinc-500">Tablets and phones show the desktop banner unless you add a version designed for them.</p>
        <ImagePicker label="Tablet banner" value={images.tablet} onChange={setImage("tablet")} onBusyChange={onBusyChange} optional fallbackName="desktop banner" recommendedWidth={900} helper={`About ${bannerRecommendedSize.tablet.width} × ${bannerRecommendedSize.tablet.height}px.`} />
        <ImagePicker
          label="Phone banner"
          value={images.mobile}
          onChange={setImage("mobile")}
          onBusyChange={onBusyChange}
          optional
          fallbackName="desktop banner"
          recommendedWidth={700}
          helper={`Most visitors are on phones. A tall design (for example ${bannerRecommendedSize.mobile.width} × ${bannerRecommendedSize.mobile.height}px) keeps its text easy to read.`}
        />
      </Disclosure>
    </Group>
  );
}

/** Where the banner goes, and what visitors who can't see it are told. */
export function ClickGroup() {
  const { config, set, update } = useBanner();
  return (
    <Group title="Link & description" icon={MousePointerClick} summary={config.link.type === "none" ? "Not clickable" : "Clickable"}>
      <Field label="Where the banner goes (optional)" help="Leave empty to make it a plain picture.">
        <LinkPicker link={config.link} onChange={(link) => update((draft) => void (draft.link = link))} />
      </Field>
      {config.link.type !== "none" ? <SwitchRow label="Open in a new tab" checked={config.newTab} onChange={(value) => set("newTab", value)} /> : null}
      <Field label="Describe the banner" path="altText" help={config.altText ? "Read aloud by screen readers and used by Google. Include any text written on the banner." : "Say what the banner shows, including the words written on it (for example “Winter sale: up to 40% off”)."}>
        <TextInput value={config.altText} onChange={(value) => set("altText", value)} maxLength={300} placeholder="Winter sale: up to 40% off all coats" />
      </Field>
      <Field label="Hover effect" path="hover" help="Only on devices with a mouse. Off for visitors who prefer reduced motion.">
        <SelectInput value={config.hover} options={bannerHovers.map((value) => ({ value, label: bannerHoverLabels[value] }))} onChange={(value) => set("hover", value)} />
      </Field>
    </Group>
  );
}

/** How each screen shows the banner, and the frame around it. */
export function ShapeGroup() {
  const { config, device, set } = useBanner();
  const options = bannerShapes.map((value) => ({ value, label: bannerShapeLabels[value] }));
  const cropped = bannerShapes.some((shape) => shape !== "natural" && Object.values(config.sizing).some((entry) => entry.shape === shape));

  return (
    <Group title="Size & frame" icon={LayoutTemplate} summary={cropped ? "Custom shapes" : "Whole banner"}>
      {(["desktop", "tablet", "mobile"] as const).map((slot) => (
        <Field key={slot} label={`Shape on ${deviceName(slot).toLowerCase()}`} path={`sizing.${slot}.shape`} help={slot === device ? "This is the device you are previewing." : undefined}>
          <SelectInput value={config.sizing[slot].shape} options={options} onChange={(value: BannerShape) => set(`sizing.${slot}.shape`, value)} />
        </Field>
      ))}
      {cropped ? (
        <>
          <Field label="Keep this part in view" help={say("When a shape crops the banner, this point stays visible. 50 / 50 is the centre.")}>
            <div className="grid grid-cols-2 gap-3">
              <Slider label="Horizontal" value={config.focal.x} min={0} max={100} unit="%" onChange={(value) => set("focal.x", value)} />
              <Slider label="Vertical" value={config.focal.y} min={0} max={100} unit="%" onChange={(value) => set("focal.y", value)} />
            </div>
          </Field>
        </>
      ) : (
        <Notice tone="info">Every screen shows your whole banner, never cropped. Choose a shape only if you want it to fill a fixed height.</Notice>
      )}
      <Field label="Width" path="frame.width">
        <SelectInput
          value={config.frame.width}
          options={[
            { value: "full", label: "Edge to edge" },
            { value: "contained", label: "Inside the page margins" }
          ]}
          onChange={(value) => set("frame.width", value)}
        />
      </Field>
      <Field label="Rounded corners" path="frame.radius">
        <Slider label="Corner radius" value={config.frame.radius} min={0} max={48} unit="px" onChange={(value) => set("frame.radius", value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Space above" path="frame.marginTop">
          <Slider label="Space above" value={config.frame.marginTop} min={0} max={120} unit="px" onChange={(value) => set("frame.marginTop", value)} />
        </Field>
        <Field label="Space below" path="frame.marginBottom">
          <Slider label="Space below" value={config.frame.marginBottom} min={0} max={120} unit="px" onChange={(value) => set("frame.marginBottom", value)} />
        </Field>
      </div>
    </Group>
  );
}

/** Visibility, schedule and developer options. */
export function AdvancedGroup() {
  const { config, set, update } = useBanner();
  const { visibility, schedule, advanced } = config;

  const resetDesign = async () => {
    if (!(await ask(resetDesignQuestion("The size and frame go", "Your images, link and description stay.")))) return;
    update((draft) => {
      const fresh = createDefaultBannerConfig();
      draft.sizing = fresh.sizing;
      draft.focal = fresh.focal;
      draft.frame = fresh.frame;
      draft.hover = fresh.hover;
    });
  };

  return (
    <Group title="Advanced Settings" icon={Settings2} summary="Visibility, schedule, accessibility">
      <Disclosure label="Visibility & schedule" defaultOpen>
        <SwitchRow label="Show this banner on the website" help="Turn off to hide it without deleting anything." checked={visibility.enabled} onChange={(value) => set("visibility.enabled", value)} />
        {visibility.enabled ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-zinc-300">Show on</p>
            {(["desktop", "tablet", "mobile"] as const).map((slot) => (
              <SwitchRow key={slot} label={deviceName(slot)} checked={visibility.devices[slot]} onChange={(value) => set(`visibility.devices.${slot}`, value)} />
            ))}
            {!visibility.devices.desktop && !visibility.devices.tablet && !visibility.devices.mobile ? <Notice tone="error">Choose at least one device.</Notice> : null}
          </div>
        ) : null}
        <SwitchRow label="Always show" help="Turn off to show the banner only between two dates." checked={schedule.alwaysShow} onChange={(value) => set("schedule.alwaysShow", value)} />
        {!schedule.alwaysShow ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="From" htmlFor="banner-start">
              <input id="banner-start" type="date" value={schedule.startDate ?? ""} onChange={(event) => set("schedule.startDate", event.target.value || null)} className={inputClass} />
            </Field>
            <Field label="Until" htmlFor="banner-end">
              <input id="banner-end" type="date" value={schedule.endDate ?? ""} min={schedule.startDate ?? undefined} onChange={(event) => set("schedule.endDate", event.target.value || null)} className={inputClass} />
            </Field>
            {schedule.startDate && schedule.endDate && schedule.endDate < schedule.startDate ? (
              <div className="col-span-2">
                <Notice tone="error">The end date can't be before the start date.</Notice>
              </div>
            ) : null}
            <p className="col-span-2 text-[11px] leading-4 text-zinc-500">Dates use your store's timezone, from the start of the first day to the end of the last.</p>
          </div>
        ) : null}
      </Disclosure>
      <Disclosure label="Accessibility">
        <Field label="Section label for screen readers (optional)" path="advanced.ariaLabel">
          <TextInput value={advanced.ariaLabel} onChange={(value) => set("advanced.ariaLabel", value)} maxLength={120} placeholder="Winter sale" />
        </Field>
      </Disclosure>
      <Disclosure label="Developer options">
        <Field label="Section ID" path="advanced.anchorId" help="Lets a button link to this banner with “Section on this page”. Letters, numbers, - and _.">
          <TextInput value={advanced.anchorId} onChange={(value) => set("advanced.anchorId", value.replace(/[^A-Za-z0-9_-]/g, ""))} maxLength={64} placeholder="banner" />
        </Field>
        <Field label="Extra CSS class" path="advanced.className" help="For your developer — adds a class name for custom styling.">
          <TextInput value={advanced.className} onChange={(value) => set("advanced.className", value.replace(/[^A-Za-z0-9_\- ]/g, ""))} maxLength={120} placeholder="my-banner" />
        </Field>
      </Disclosure>
      <div className="border-t border-zinc-800 pt-3">
        <button type="button" className={`${buttonClass} w-full text-red-300 hover:text-red-200`} onClick={resetDesign}>
          <RotateCcw className="h-3.5 w-3.5" /> Reset size & frame to defaults
        </button>
        <p className="mt-1.5 text-[11px] leading-4 text-zinc-500">Your images, link and description stay. You can undo this.</p>
      </div>
    </Group>
  );
}

export { Switch };
