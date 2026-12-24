/**
 * What every hero style shares. Types, colours, links, overlays, photo helpers
 * and the Text Over Image style are exported from their own barrels; this one
 * adds the pieces new styles are built from.
 */
export {
  cascadeOverriddenKeys,
  cascadeSource,
  clearAllCascadeOverrides,
  clearCascadeOverride,
  isCascadeOverridden,
  resolveCascade,
  setCascadeValue,
  type Cascade
} from "./cascade";
export { defaultPrimaryButton, defaultSecondaryButton } from "./defaults";
export { overlayForText } from "./overlay";
export { canResizeImage, optimizeImageUrl, pickImageForDevice, responsiveImage } from "./images";
export { alignForPosition, analyzePlacement, type PlacementPixels, type PlacementSuggestion, type ZoneReport } from "./placement";
export { legacyButton, legacyDescriptionSizes, legacyFocalPoints, legacyHeadingSizes } from "./legacy";
export {
  clearCopyOverride,
  copyKeySource,
  isCopyKeyOverridden,
  isCopySet,
  overriddenCopyKeys,
  resolveCopy,
  setCopyOverride,
  type HeroCopyOverrides
} from "./words";
