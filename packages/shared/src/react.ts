// The React renderers live behind their own entry point (`@shoppilot/shared/react`)
// so the package root stays plain TypeScript. Node-side tooling that loads the
// root — the storefront's Tailwind config runs it through a CommonJS loader — can
// then read the shared constants without ever touching JSX or React.
export { SplitHero, type SplitHeroProps } from "./heroSplit/SplitHero";
export { TextOverImageHero, type HeroLinkRenderProps, type TextOverImageHeroProps } from "./heroTextOverImage/TextOverImageHero";
export { BannerHero, type BannerHeroProps } from "./heroBanner/BannerHero";
export { SliderHero, type SliderHeroProps } from "./heroSlider/SliderHero";
export { AnnouncementBar, labelColour, type AnnouncementBarItem, type AnnouncementBarSettings, type AnnouncementBarStyle } from "./announcementBar/AnnouncementBar";
export { PromoBanner, type PromoBannerLayout, type PromoBannerProps } from "./promoBanner/PromoBanner";
