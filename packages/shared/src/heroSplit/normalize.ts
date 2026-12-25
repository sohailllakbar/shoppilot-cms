import type { Cascade } from "../heroCore/cascade";
import { readColor } from "../heroCore/colors";
import { hrefForLink } from "../heroCore/links";
import { heroEyebrowStyles, heroFontFamilies, heroHeadingTags, heroHighlightStyles, heroPhotoFilters, heroTextAligns } from "../heroCore/options";
import { readPromoParts } from "../heroCore/promo";
import {
  asRecord,
  isRecord,
  readAnchorId,
  readBoolean,
  readButton,
  readClassName,
  readCopyOverrides,
  readDate,
  readEnum,
  readFocal,
  readHeight,
  readImage,
  readInt,
  readMultiline,
  readNumber,
  readOverrides,
  readString,
  readValues,
  type Readers
} from "../heroCore/read";
import {
  createDefaultPhotoPanel,
  createDefaultSplitConfig,
  createDefaultWordsPanel,
  defaultPhotoValues,
  defaultRowValues,
  defaultWordsValues
} from "./defaults";
import { splitArrangements, splitRatios, splitStackOrders, splitVerticalPositions } from "./options";
import {
  SPLIT_MAX_PANELS,
  SPLIT_MIN_PANELS,
  SPLIT_SCHEMA_VERSION,
  type SplitConfig,
  type SplitPanel,
  type SplitPhotoPanel,
  type SplitPhotoValues,
  type SplitRowValues,
  type SplitWordsPanel,
  type SplitWordsValues
} from "./types";

/**
 * `normalizeSplitConfig` is the single door raw data walks through — a JSON blob
 * from the API, an older saved shape, or something half-typed in the editor. It
 * never throws and never returns an invalid config: unknown keys are dropped,
 * wrong types fall back to the default, numbers are clamped, colours and URLs
 * that fail their grammar are replaced. The API validates strictly on the way in
 * (heroSplit.validation); this is the belt to that braces, built from the same
 * readers every hero style uses (heroCore/read).
 */

const rowReaders: Readers<SplitRowValues> = {
  arrangement: (v, f) => readEnum(v, splitArrangements, f),
  ratio: (v, f) => readEnum(v, splitRatios, f),
  height: readHeight,
  stackOrder: (v, f) => readEnum(v, splitStackOrders, f)
};

const photoReaders: Readers<SplitPhotoValues> = {
  focal: readFocal,
  zoom: (v, f) => readInt(v, 100, 200, f)
};

const wordsReaders: Readers<SplitWordsValues> = {
  align: (v, f) => readEnum(v, heroTextAligns, f),
  position: (v, f) => readEnum(v, splitVerticalPositions, f),
  paddingX: (v, f) => readInt(v, 0, 240, f),
  paddingY: (v, f) => readInt(v, 0, 320, f),
  contentMaxWidth: (v, f) => readInt(v, 240, 1400, f),
  contentGap: (v, f) => readInt(v, 0, 80, f),
  headingSize: (v, f) => readInt(v, 20, 140, f),
  descriptionSize: (v, f) => readInt(v, 12, 40, f),
  buttonsLayout: (v, f) => readEnum(v, ["inline", "stacked"] as const, f),
  buttonsFullWidth: readBoolean,
  showEyebrow: readBoolean,
  showHighlight: readBoolean,
  showDescription: readBoolean,
  showPrimaryButton: readBoolean,
  showSecondaryButton: readBoolean
};

export const rowValueKeys = Object.keys(rowReaders) as Array<keyof SplitRowValues>;
export const photoValueKeys = Object.keys(photoReaders) as Array<keyof SplitPhotoValues>;
export const wordsValueKeys = Object.keys(wordsReaders) as Array<keyof SplitWordsValues>;

const readCascade = <T extends object>(readers: Readers<T>, fallbackBase: T, value: unknown): Cascade<T> => {
  const raw = asRecord(value);
  return {
    base: readValues(readers, raw.base, fallbackBase),
    tablet: readOverrides(readers, raw.tablet),
    mobile: readOverrides(readers, raw.mobile)
  };
};

/** A panel's id: lower-case letters, digits and `-`, unique within the row. Anything else falls back to `fallback`. */
const readPanelId = (value: unknown, taken: Set<string>, fallback: string): string => {
  const raw = typeof value === "string" ? value.trim().toLowerCase() : "";
  const base = /^[a-z0-9][a-z0-9-]{0,23}$/.test(raw) ? raw : fallback;
  let id = base;
  let counter = 2;
  while (taken.has(id)) id = `${base.slice(0, 20)}-${counter++}`;
  taken.add(id);
  return id;
};

const readPhotoPanel = (value: unknown, id: string): SplitPhotoPanel => {
  const raw = asRecord(value);
  const defaults = createDefaultPhotoPanel(id);
  const images = asRecord(raw.images);

  return {
    id,
    kind: "photo",
    images: { desktop: readImage(images.desktop), tablet: readImage(images.tablet), mobile: readImage(images.mobile) },
    altText: readString(raw.altText, 200, defaults.altText),
    fit: readEnum(raw.fit, ["cover", "contain"] as const, defaults.fit),
    fallbackColor: readColor(raw.fallbackColor, defaults.fallbackColor),
    radius: readInt(raw.radius, 0, 64, defaults.radius),
    look: {
      filter: readEnum(asRecord(raw.look).filter, heroPhotoFilters, defaults.look.filter),
      kenBurns: readBoolean(asRecord(raw.look).kenBurns, defaults.look.kenBurns)
    },
    responsive: readCascade(photoReaders, defaultPhotoValues(), raw.responsive)
  };
};

const readWordsPanel = (value: unknown, id: string): SplitWordsPanel => {
  const raw = asRecord(value);
  const defaults = createDefaultWordsPanel(id);
  const content = asRecord(raw.content);
  const typography = asRecord(raw.typography);
  const buttons = asRecord(raw.buttons);
  const background = asRecord(raw.background);
  const copy = asRecord(raw.copy);

  return {
    id,
    kind: "words",
    content: {
      eyebrow: readString(content.eyebrow, 60, defaults.content.eyebrow),
      heading: readMultiline(content.heading, 140, defaults.content.heading, 1),
      highlight: readString(content.highlight, 60, defaults.content.highlight),
      highlightPlacement: readEnum(content.highlightPlacement, ["inline", "newline"] as const, defaults.content.highlightPlacement),
      description: readMultiline(content.description, 400, defaults.content.description, 2)
    },
    typography: {
      fontFamily: readEnum(typography.fontFamily, heroFontFamilies, defaults.typography.fontFamily),
      headingWeight: [300, 400, 500, 600, 700, 800, 900].includes(Number(typography.headingWeight))
        ? Number(typography.headingWeight)
        : defaults.typography.headingWeight,
      headingLineHeight: Math.round(readNumber(typography.headingLineHeight, 0.9, 1.6, defaults.typography.headingLineHeight) * 100) / 100,
      headingLetterSpacing: readInt(typography.headingLetterSpacing, -60, 200, defaults.typography.headingLetterSpacing),
      headingColor: readColor(typography.headingColor, defaults.typography.headingColor),
      descriptionColor: readColor(typography.descriptionColor, defaults.typography.descriptionColor),
      eyebrowSize: readInt(typography.eyebrowSize, 10, 24, defaults.typography.eyebrowSize),
      eyebrowColor: readColor(typography.eyebrowColor, defaults.typography.eyebrowColor),
      eyebrowUppercase: readBoolean(typography.eyebrowUppercase, defaults.typography.eyebrowUppercase),
      highlightColor: readColor(typography.highlightColor, defaults.typography.highlightColor),
      headingUppercase: readBoolean(typography.headingUppercase, defaults.typography.headingUppercase),
      headingItalic: readBoolean(typography.headingItalic, defaults.typography.headingItalic),
      highlightStyle: readEnum(typography.highlightStyle, heroHighlightStyles, defaults.typography.highlightStyle),
      eyebrowStyle: readEnum(typography.eyebrowStyle, heroEyebrowStyles, defaults.typography.eyebrowStyle)
    },
    promo: readPromoParts(raw.promo, defaults.promo),
    buttons: {
      primary: readButton(buttons.primary, defaults.buttons.primary),
      secondary: readButton(buttons.secondary, defaults.buttons.secondary),
      gap: readInt(buttons.gap, 0, 40, defaults.buttons.gap),
      align: readEnum(buttons.align, ["auto", "left", "center", "right"] as const, defaults.buttons.align)
    },
    background: { color: readColor(background.color, defaults.background.color) },
    radius: readInt(raw.radius, 0, 64, defaults.radius),
    responsive: readCascade(wordsReaders, defaultWordsValues(), raw.responsive),
    copy: { tablet: readCopyOverrides(copy.tablet), mobile: readCopyOverrides(copy.mobile) }
  };
};

/** Two or three panels, each a Photo or Words. Fewer than two valid panels means "start from the default split". */
const readPanels = (value: unknown): SplitPanel[] => {
  const list = Array.isArray(value) ? value.slice(0, SPLIT_MAX_PANELS) : [];
  const taken = new Set<string>();
  const panels: SplitPanel[] = [];

  for (const entry of list) {
    const raw = asRecord(entry);
    if (raw.kind !== "photo" && raw.kind !== "words") continue;
    const id = readPanelId(raw.id, taken, raw.kind);
    panels.push(raw.kind === "photo" ? readPhotoPanel(raw, id) : readWordsPanel(raw, id));
  }

  return panels.length >= SPLIT_MIN_PANELS ? panels : createDefaultSplitConfig().panels;
};

export const normalizeSplitConfig = (input: unknown): SplitConfig => {
  const defaults = createDefaultSplitConfig();
  const raw = asRecord(input);
  const row = asRecord(raw.row);
  const frame = asRecord(row.frame);
  const advanced = asRecord(raw.advanced);
  const visibility = asRecord(raw.visibility);
  const devices = asRecord(visibility.devices);
  const schedule = asRecord(raw.schedule);

  return {
    schemaVersion: SPLIT_SCHEMA_VERSION,
    layout: "split",
    panels: readPanels(raw.panels),
    row: {
      frame: {
        width: readEnum(frame.width, ["full", "contained", "custom"] as const, defaults.row.frame.width),
        customWidth: readInt(frame.customWidth, 320, 2400, defaults.row.frame.customWidth),
        marginTop: readInt(frame.marginTop, 0, 200, defaults.row.frame.marginTop),
        marginBottom: readInt(frame.marginBottom, 0, 200, defaults.row.frame.marginBottom)
      },
      gap: readInt(row.gap, 0, 80, defaults.row.gap),
      // A config with no row settings at all starts from the default (which
      // stacks on a phone); one that has them is read as written.
      responsive: isRecord(row.responsive) ? readCascade(rowReaders, defaultRowValues(), row.responsive) : defaults.row.responsive
    },
    advanced: {
      anchorId: readAnchorId(advanced.anchorId),
      className: readClassName(advanced.className),
      headingTag: readEnum(advanced.headingTag, heroHeadingTags, defaults.advanced.headingTag),
      ariaLabel: readString(advanced.ariaLabel, 120, defaults.advanced.ariaLabel)
    },
    visibility: {
      enabled: readBoolean(visibility.enabled, defaults.visibility.enabled),
      devices: {
        desktop: readBoolean(devices.desktop, true),
        tablet: readBoolean(devices.tablet, true),
        mobile: readBoolean(devices.mobile, true)
      }
    },
    schedule: {
      alwaysShow: readBoolean(schedule.alwaysShow, defaults.schedule.alwaysShow),
      startDate: readDate(schedule.startDate),
      endDate: readDate(schedule.endDate)
    }
  };
};

/** True when a stored value is shaped like a split config at all. */
export const looksLikeSplitConfig = (value: unknown): boolean => isRecord(value) && value.layout === "split";

/** Everything wrong with the config that would stop it being published, in plain English. */
export const splitPublishProblems = (config: SplitConfig): string[] => {
  const problems: string[] = [];
  const photoCount = config.panels.filter((panel) => panel.kind === "photo").length;
  let photoNumber = 0;

  for (const panel of config.panels) {
    if (panel.kind === "photo") {
      photoNumber += 1;
      if (!panel.images.desktop) problems.push(photoCount > 1 ? `Add a photo to photo panel ${photoNumber}.` : "Add a photo.");
      continue;
    }

    if (!panel.content.heading.trim()) problems.push("Add a main heading.");
    const buttonChecks: Array<["primary" | "secondary", boolean]> = [
      ["primary", panel.responsive.base.showPrimaryButton],
      ["secondary", panel.responsive.base.showSecondaryButton]
    ];
    for (const [which, shown] of buttonChecks) {
      if (!shown) continue;
      const button = panel.buttons[which];
      const name = which === "primary" ? "Main button" : "Second button";
      if (!button.label.trim()) problems.push(`${name} needs a label.`);
      if (button.link.type === "none" || !hrefForLink(button.link)) problems.push(`${name} needs a valid link.`);
    }
  }

  if (!config.schedule.alwaysShow) {
    if (!config.schedule.startDate || !config.schedule.endDate) problems.push("Choose both a start and an end date for the schedule.");
    else if (config.schedule.endDate < config.schedule.startDate) problems.push("The end date can't be before the start date.");
  }

  const { devices } = config.visibility;
  if (config.visibility.enabled && !devices.desktop && !devices.tablet && !devices.mobile) {
    problems.push("Show the hero on at least one device.");
  }

  return problems;
};
