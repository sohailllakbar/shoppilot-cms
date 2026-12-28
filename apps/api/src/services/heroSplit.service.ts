import { publishableSplitSchema, resolveLinkHref, type SplitConfigInput } from "../validations/heroSplit.validation.js";
import { createLayoutEngine } from "./heroLayoutDraft.service.js";

/**
 * Draft / publish for the Split layout.
 *
 * The flow itself (separate draft and published copies, revision checks, the
 * schedule in the store's time zone) is the shared engine in
 * heroLayoutDraft.service.ts. This file says only what is specific to Split:
 * where it lives on the hero document, what a config must satisfy to go live,
 * and how it maps onto the classic flat fields.
 */

type Panel = SplitConfigInput["panels"][number];
type PhotoPanel = Extract<Panel, { kind: "photo" }>;
type WordsPanel = Extract<Panel, { kind: "words" }>;

const isPhoto = (panel: Panel): panel is PhotoPanel => panel.kind === "photo";
const isWords = (panel: Panel): panel is WordsPanel => panel.kind === "words";

/**
 * Copies the compatible parts of the split into the classic flat fields, so a
 * merchant who switches layouts later finds their headline, copy, photo and
 * button text waiting rather than blank.
 *
 * A split is a row of panels but the classic form knows one photo and one text
 * block, so the first of each is what gets mirrored. A split with no text panel
 * (or no photo panel) leaves the matching classic fields as they were rather
 * than blanking them.
 */
const legacyMirror = (config: SplitConfigInput) => {
  const photoIndex = config.panels.findIndex(isPhoto);
  const photo = config.panels[photoIndex] as PhotoPanel | undefined;
  const words = config.panels.find(isWords);

  const shared = {
    heroStyle: "split_layout" as const,
    isEnabled: config.visibility.enabled,
    deviceVisibility: (["desktop", "tablet", "mobile"] as const).filter((device) => config.visibility.devices[device]),
    headingTag: config.advanced.headingTag === "h1" ? ("h1" as const) : ("h2" as const)
  };

  const photoFields = photo
    ? {
        sideImage: photo.images.desktop?.url ?? "",
        // The classic form names the side the *photo* is on.
        sideImagePosition: photoIndex === 0 ? ("left" as const) : ("right" as const),
        imageAlt: photo.altText,
        imageFit: photo.fit
      }
    : {};

  const wordsFields = words
    ? (() => {
        const primary = words.buttons.primary;
        const secondary = words.buttons.secondary;
        const base = words.responsive.base;

        return {
          eyebrowText: words.content.eyebrow,
          title: words.content.heading,
          highlightedText: words.content.highlight,
          subtitle: words.content.description,
          textColor: words.typography.headingColor,
          textAlign: base.align,
          showPrimaryButton: base.showPrimaryButton,
          primaryButtonText: primary.label,
          primaryButtonLink: resolveLinkHref(primary.link.type, primary.link.value) ?? "/products",
          primaryButtonTarget: primary.newTab ? ("new_tab" as const) : ("same_tab" as const),
          showSecondaryButton: base.showSecondaryButton,
          secondaryButtonText: secondary.label,
          secondaryButtonLink: resolveLinkHref(secondary.link.type, secondary.link.value) ?? "/collections",
          secondaryButtonTarget: secondary.newTab ? ("new_tab" as const) : ("same_tab" as const)
        };
      })()
    : {};

  return { ...shared, ...photoFields, ...wordsFields };
};

const engine = createLayoutEngine<SplitConfigInput>({
  field: "split",
  heroStyle: "split_layout",
  publishable: publishableSplitSchema,
  mirror: legacyMirror
});

export const splitAsLive = engine.asLive;
export const splitState = engine.stateOf;
export const getSplit = engine.getState;
export const saveSplitDraft = engine.saveDraft;
export const discardSplitDraft = engine.discardDraft;
export const publishSplit = engine.publish;
export const listSplitVersions = engine.listVersions;
export const restoreSplitVersion = engine.restoreVersion;
