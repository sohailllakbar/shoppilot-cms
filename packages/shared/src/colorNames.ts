// Names used in fashion that browsers do not know.
const fashionColors: Record<string, string> = {
  apricot: "#fbceb1", blush: "#f4c2c2", burgundy: "#800020", camel: "#c19a6b", champagne: "#f7e7ce", charcoal: "#36454f",
  cream: "#fffdd0", denim: "#3b5b8c", emerald: "#047857", ferozi: "#1ca9c9", mauve: "#b784a7", mint: "#b5e8d0", mocha: "#7b5b45",
  mustard: "#d9a514", nude: "#e3bc9a", offwhite: "#faf8f0", peach: "#ffcba4", rose: "#e8a0a8", rust: "#b7410e", sage: "#9caf88",
  sand: "#d8c3a5", skin: "#e8beac", stone: "#b8b2a7", taupe: "#8b7e74", teapink: "#f4c6c6", wine: "#722f37", lilac: "#c8a2c8"
};

/** "Navy" and "Sage" get a swatch; "Rose print" is not one colour and shows its name only. */
export const cssColor = (name: string) => {
  const value = name.toLowerCase().replace(/[\s-]+/g, "");
  if (fashionColors[value]) return fashionColors[value];
  const { CSS: browser } = globalThis as { CSS?: { supports: (property: string, value: string) => boolean } };
  return browser?.supports("color", value) ? value : "";
};
