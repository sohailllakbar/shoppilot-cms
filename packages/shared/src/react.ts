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
export { SectionHeading, type SectionHeadingProps } from "./homeBlocks/SectionHeading";
export { PhotoLinks, type PhotoLinksItem, type PhotoLinksLook } from "./homeBlocks/PhotoLinks";
export { ReviewWall, type ReviewWallItem, type ReviewWallLook } from "./homeBlocks/ReviewWall";
export { NewsletterBand, type NewsletterBandProps } from "./homeBlocks/NewsletterBand";
export { PromiseLine } from "./homeBlocks/PromiseLine";
export { NeedLinks } from "./homeBlocks/NeedLinks";
export { BeforeAfter } from "./homeBlocks/BeforeAfter";
export { Story } from "./homeBlocks/Story";
export { TextBlock } from "./homeBlocks/TextBlock";
export { Questions, type QuestionsItem } from "./homeBlocks/Questions";
export { ArticleCards } from "./homeBlocks/ArticleCards";
export { ProductPartBand, ProductPoints } from "./productPage/ProductParts";
export { PhotoStory } from "./productPage/PhotoStory";
