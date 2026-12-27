// Names used in shops that browsers do not know, or draw too bright, such as gold.
const shopColors: Record<string, string> = {
  apricot: "#fbceb1", blush: "#f4c2c2", burgundy: "#800020", camel: "#c19a6b", champagne: "#f7e7ce", charcoal: "#36454f",
  cream: "#fffdd0", denim: "#3b5b8c", emerald: "#047857", ferozi: "#1ca9c9", mauve: "#b784a7", mint: "#b5e8d0", mocha: "#7b5b45",
  mustard: "#d9a514", nude: "#e3bc9a", offwhite: "#faf8f0", peach: "#ffcba4", rose: "#e8a0a8", rust: "#b7410e", sage: "#9caf88",
  sand: "#d8c3a5", skin: "#e8beac", stone: "#b8b2a7", taupe: "#8b7e74", teapink: "#f4c6c6", wine: "#722f37", lilac: "#c8a2c8",
  gold: "#cfa84f", silver: "#c4c7cc", rosegold: "#d8a48f", whitegold: "#e5e2da", gunmetal: "#53565c", terracotta: "#c5694c",
  fair: "#f6dfcd", light: "#eccbae", medium: "#d5a47b", deep: "#6a4430"
};

// The names every browser knows (CSS Color 4). Written out, because the store's server draws pages too and has no browser to ask.
const cssNames = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral " +
    "cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange " +
    "darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey " +
    "dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo " +
    "ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink " +
    "lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine " +
    "mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose " +
    "moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff " +
    "peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue " +
    "slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen"
  ).split(" ")
);

/** "Navy" and "Sage" get a swatch; "Rose print" is not one colour and shows its name only. */
export const cssColor = (name: string) => {
  const value = name.toLowerCase().replace(/[\s-]+/g, "");
  if (shopColors[value]) return shopColors[value];
  return cssNames.has(value) || /^#([0-9a-f]{3}|[0-9a-f]{6})$/.test(value) ? value : "";
};
