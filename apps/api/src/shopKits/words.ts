import type { StoreTypeId } from "../models/settings.model.js";

type Kind = "text" | "choice" | "choices" | "long" | "yes";
export type KitWords = { size: string; color: string; facts: Record<string, [label: string, kind: Kind]> };

/**
 * How each trade calls a size and a colour, and the questions it asks. The API cannot read the shared
 * package, so these are the same words as in packages/shared/src/storeTypes.ts; a test compares them.
 */
export const kitWords: Record<StoreTypeId, KitWords> = {
  clothes: {
    size: "Size",
    color: "Colour",
    facts: {
      fabric: ["Fabric", "choice"],
      fit: ["Fit", "choice"],
      length: ["Length", "text"],
      included: ["What you get", "text"],
      stitching: ["Stitching", "choice"],
      season: ["Season", "choices"],
      care: ["Care", "choices"]
    }
  },
  jewellery: {
    size: "Ring size",
    color: "Metal",
    facts: {
      material: ["Made of", "choice"],
      purity: ["Purity", "choice"],
      stone: ["Stone", "choice"],
      "stone-weight": ["Stone weight", "text"],
      weight: ["Weight", "text"],
      measurements: ["Measurements", "text"],
      certificate: ["Certificate", "text"],
      care: ["Care", "choices"]
    }
  },
  skincare: {
    size: "Size",
    color: "Shade",
    facts: {
      "skin-type": ["Skin type", "choices"],
      "helps-with": ["Helps with", "choices"],
      amount: ["Amount", "text"],
      "when-to-use": ["When to use", "choices"],
      "main-ingredients": ["Main ingredients", "long"],
      "how-to-use": ["How to use", "long"],
      "all-ingredients": ["All ingredients", "long"],
      "use-after-opening": ["Use after opening", "choice"],
      warnings: ["Please note", "long"]
    }
  },
  haircare: {
    size: "Size",
    color: "Colour",
    facts: {
      "hair-type": ["Hair type", "choices"],
      "helps-with": ["Helps with", "choices"],
      amount: ["Amount", "text"],
      "main-ingredients": ["Main ingredients", "long"],
      "how-to-use": ["How to use", "long"],
      "all-ingredients": ["All ingredients", "long"],
      "use-after-opening": ["Use after opening", "choice"],
      warnings: ["Please note", "long"]
    }
  },
  shoes: {
    size: "Size",
    color: "Colour",
    facts: {
      material: ["Material", "choice"],
      fit: ["Fit", "choice"],
      heel: ["Heel", "text"],
      sole: ["Sole", "text"],
      measurements: ["Measurements", "text"],
      "fits-inside": ["What fits inside", "text"],
      care: ["Care", "choices"]
    }
  },
  perfume: {
    size: "Size",
    color: "Colour",
    facts: {
      scent: ["Scent", "choices"],
      "top-notes": ["First, you smell", "text"],
      "middle-notes": ["Then", "text"],
      "base-notes": ["What stays", "text"],
      strength: ["Strength", "choice"],
      lasts: ["How long it lasts", "choice"],
      "good-for": ["Good for", "choices"],
      for: ["For", "choice"],
      amount: ["Amount", "text"]
    }
  },
  home: {
    size: "Size",
    color: "Colour",
    facts: {
      measurements: ["Measurements", "text"],
      material: ["Material", "choice"],
      weight: ["Weight", "text"],
      included: ["What you get", "text"],
      assembly: ["Needs to be put together", "yes"],
      packing: ["How it is packed", "text"],
      care: ["Care", "choices"]
    }
  },
  electronics: {
    size: "Size",
    color: "Colour",
    facts: {
      highlight: ["At a glance", "text"],
      battery: ["Battery", "text"],
      charging: ["Charging", "text"],
      power: ["Power", "text"],
      connection: ["Connection", "choices"],
      "works-with": ["Works with", "choices"],
      "water-protection": ["Water protection", "choice"],
      "size-and-weight": ["Size and weight", "text"],
      "in-the-box": ["In the box", "long"],
      warranty: ["Warranty", "choice"]
    }
  },
  other: {
    size: "Size",
    color: "Colour",
    facts: {
      material: ["Made of", "text"],
      measurements: ["Measurements", "text"],
      weight: ["Weight", "text"],
      included: ["What you get", "text"],
      "good-to-know": ["Good to know", "long"]
    }
  }
};
