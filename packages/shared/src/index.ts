// Extensionless on purpose. This package ships TypeScript source, and its
// consumers resolve with `moduleResolution: "Bundler"` (Vite, and Next via
// transpilePackages) where that is the correct form. A `.js` specifier — right
// for the API's NodeNext setup — makes webpack look for a hero.js that does not
// exist and fails the admin's production build.
export { heroBandMaxAspect } from "./hero";

export * from "./words";
export * from "./habits";
export * from "./answerWords";
export * from "./languages";
export * from "./direction";

export * from "./heroTextOverImage/index";

export * from "./heroCore/index";
export * from "./heroSplit/index";
export * from "./heroBanner/index";

export * from "./heroSlider/index";

export * from "./brand";
export * from "./storeLook";
export * from "./storeTypes";
export * from "./textBlocks";
export * from "./journal";
export * from "./countries";
export * from "./findStoreType";

export * from "./whatsapp";

export * from "./sizeChart";
export * from "./sizeFinder";

export * from "./storePromises";
export * from "./payTo";
export * from "./productPage/promises";

export * from "./colorNames";

export * from "./productOptions";
export * from "./productView";
export * from "./productPage/factPlaces";
export * from "./productPage/extras";
export * from "./saleEnd";
export * from "./tracking";
export * from "./offers";
export * from "./setPrice";
export * from "./discountLines";
export * from "./giftCode";
export * from "./finder";

export * from "./homeSections";
export * from "./productRow";
export * from "./homeBlocks/photoRows";
export * from "./homeBlocks/blockSettings";

export * from "./shopLook";
export * from "./shopVideo";
