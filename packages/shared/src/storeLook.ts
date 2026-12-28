import { brandCssVariables, brandPalette } from "./brand";
import { hexToRgb } from "./heroCore/colors";

/** The dress of a store. The words, products and pages under it stay the same. */
export type StoreLook = {
  id: string;
  /** What an owner reads. */
  name: string;
  about: string;
  fonts: { heading: string; text: string };
  heading: { weight: number; tracking: string };
  corners: { button: string; field: string; box: string; photo: string };
  /** The shape of a product's photo, in lists and on its own page. */
  photoShape: "3 / 4" | "4 / 5" | "1 / 1";
  /** Where the name and price stand under a product's photo. */
  cardText: "left" | "center";
  /** The name of the store at the side of the menu, or in the middle above it. */
  header: "side" | "middle";
  buttons: { capitals: boolean; tracking: string; size: string };
  colours: { page: string; soft: string; photoGround: string; greys: keyof typeof greys };
  /** Buttons and highlights that suit it. The first pair is the look's own. */
  pairs: Array<{ name: string; primary: string; secondary: string }>;
};

const steps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
/** Text, lines and quiet surfaces, from the lightest to the darkest. */
const greys = {
  cool: ["#f8fafc", "#f1f5f9", "#e2e8f0", "#cbd5e1", "#94a3b8", "#64748b", "#475569", "#334155", "#1e293b", "#0f172a", "#020617"],
  plain: ["#fafafa", "#f5f5f5", "#e5e5e5", "#d4d4d4", "#a3a3a3", "#6b6b6b", "#525252", "#404040", "#262626", "#171717", "#0a0a0a"],
  warm: ["#fafaf9", "#f5f5f4", "#e7e5e4", "#d6d3d1", "#a8a29e", "#6e6762", "#57534e", "#44403c", "#292524", "#1c1917", "#0c0a09"]
} as const;

const sans = "ui-sans-serif, system-ui, sans-serif";
const serif = "ui-serif, Georgia, serif";
/** Behind each font stands a font of the device in the same width, so nothing jumps when the real one arrives. */
const fonts = {
  dmSans: `"DM Sans Variable", "DM Sans Fallback", ${sans}`,
  inter: `"Inter Variable", "Inter Fallback", ${sans}`,
  montserrat: `"Montserrat Variable", "Montserrat Fallback", ${sans}`,
  playfair: `"Playfair Display Variable", "Playfair Fallback", ${serif}`,
  cormorant: `"Cormorant Large", "Cormorant Garamond Variable", "Cormorant Fallback", ${serif}`,
  bodoni: `"Bodoni Moda Variable", "Bodoni Fallback", ${serif}`
};

export const defaultLookId = "clean";

export const storeLooks: StoreLook[] = [
  {
    id: "clean",
    name: "Clean",
    about: "White, clear and calm. Good for everything.",
    fonts: { heading: fonts.dmSans, text: fonts.dmSans },
    heading: { weight: 600, tracking: "-0.015em" },
    corners: { button: "2px", field: "2px", box: "4px", photo: "0px" },
    photoShape: "3 / 4",
    cardText: "left",
    header: "side",
    buttons: { capitals: true, tracking: "0.12em", size: "13px" },
    colours: { page: "#ffffff", soft: "#f5f3ef", photoGround: "#f4f4f3", greys: "cool" },
    pairs: [
      { name: "Night", primary: "#111827", secondary: "#f59e0b" },
      { name: "Forest", primary: "#14532d", secondary: "#c2410c" },
      { name: "Berry", primary: "#7f1d3f", secondary: "#b7794a" }
    ]
  },
  {
    id: "magazine",
    name: "Magazine",
    about: "Tall photos, straight corners and a printed heading. Made for clothes.",
    fonts: { heading: fonts.playfair, text: fonts.dmSans },
    heading: { weight: 500, tracking: "-0.01em" },
    corners: { button: "0px", field: "0px", box: "0px", photo: "0px" },
    photoShape: "3 / 4",
    cardText: "left",
    header: "middle",
    buttons: { capitals: true, tracking: "0.14em", size: "12px" },
    colours: { page: "#ffffff", soft: "#f5f2ed", photoGround: "#f3f1ee", greys: "plain" },
    pairs: [
      { name: "Ink and clay", primary: "#1a1a1a", secondary: "#a4492c" },
      { name: "Wine", primary: "#5a1a2b", secondary: "#a9824a" },
      { name: "Olive", primary: "#3c4030", secondary: "#a05a2c" }
    ]
  },
  {
    id: "fine",
    name: "Fine",
    about: "Ivory, thin lines, square photos and much air. Made for jewellery.",
    fonts: { heading: fonts.cormorant, text: fonts.montserrat },
    heading: { weight: 500, tracking: "0em" },
    corners: { button: "0px", field: "0px", box: "0px", photo: "0px" },
    photoShape: "1 / 1",
    cardText: "center",
    header: "middle",
    buttons: { capitals: true, tracking: "0.18em", size: "12px" },
    colours: { page: "#fdfcf9", soft: "#f6f2e9", photoGround: "#f4f1ea", greys: "warm" },
    pairs: [
      { name: "Black and gold", primary: "#1c1917", secondary: "#927034" },
      { name: "Emerald", primary: "#17392f", secondary: "#927034" },
      { name: "Rose", primary: "#6d3b3f", secondary: "#a8744a" }
    ]
  },
  {
    id: "soft",
    name: "Soft",
    about: "Round corners, soft colour and a friendly voice. Made for skin care and beauty.",
    fonts: { heading: fonts.montserrat, text: fonts.dmSans },
    heading: { weight: 500, tracking: "-0.025em" },
    corners: { button: "999px", field: "12px", box: "20px", photo: "18px" },
    photoShape: "4 / 5",
    cardText: "left",
    header: "side",
    buttons: { capitals: false, tracking: "0em", size: "15px" },
    colours: { page: "#ffffff", soft: "#f7f1eb", photoGround: "#f3ebe3", greys: "warm" },
    pairs: [
      { name: "Leaf", primary: "#2f4a3d", secondary: "#e7b79a" },
      { name: "Clay", primary: "#7a4a3a", secondary: "#e9c7a6" },
      { name: "Lilac", primary: "#4c4263", secondary: "#dcc1e4" }
    ]
  },
  {
    id: "bold",
    name: "Bold",
    about: "Strong letters and square photos on light grey. Made for shoes, sport and electronics.",
    fonts: { heading: fonts.inter, text: fonts.inter },
    heading: { weight: 800, tracking: "-0.035em" },
    corners: { button: "8px", field: "8px", box: "12px", photo: "10px" },
    photoShape: "1 / 1",
    cardText: "left",
    header: "side",
    buttons: { capitals: false, tracking: "-0.005em", size: "15px" },
    colours: { page: "#ffffff", soft: "#f4f4f5", photoGround: "#f1f1f2", greys: "plain" },
    pairs: [
      { name: "Black and orange", primary: "#0a0a0a", secondary: "#ff5a1f" },
      { name: "Blue", primary: "#1238d6", secondary: "#0a0a0a" },
      { name: "Black and lime", primary: "#0a0a0a", secondary: "#b6f23c" }
    ]
  },
  {
    id: "warm",
    name: "Warm",
    about: "Cream, brown and a tall, thin heading. Made for perfume, hair care, home and gifts.",
    fonts: { heading: fonts.bodoni, text: fonts.dmSans },
    heading: { weight: 500, tracking: "-0.015em" },
    corners: { button: "4px", field: "4px", box: "8px", photo: "6px" },
    photoShape: "4 / 5",
    cardText: "center",
    header: "middle",
    buttons: { capitals: true, tracking: "0.1em", size: "13px" },
    colours: { page: "#fbf8f3", soft: "#f2eade", photoGround: "#efe7db", greys: "warm" },
    pairs: [
      { name: "Amber", primary: "#3b2a20", secondary: "#a1622a" },
      { name: "Plum", primary: "#40232f", secondary: "#a9774a" },
      { name: "Sage", primary: "#44503f", secondary: "#a1622a" }
    ]
  }
];

/** The look with this name, or the first one for a store that never chose. */
export const storeLook = (id: unknown): StoreLook => storeLooks.find((look) => look.id === id) ?? storeLooks[0]!;

/** Only for Urdu and Arabic letters: see "Store Arabic" in the styles of the store. */
const rightToLeftFont = '"Store Arabic"';

/** What a store wears: its look and its own two colours. */
export type StoreDress = { storeLook?: string; primaryColor?: string; secondaryColor?: string };

const channels = (hex: string) => {
  const { r, g, b } = hexToRgb(hex);
  return `${r} ${g} ${b}`;
};

/** The look and the colours as CSS variables. Every page and block uses these, never its own fonts and corners. */
export const dressCssVariables = (dress: StoreDress): Record<string, string> => {
  const look = storeLook(dress.storeLook);
  const { colours, corners, buttons } = look;
  return {
    ...brandCssVariables(brandPalette(dress.primaryColor, dress.secondaryColor, colours.page)),
    "--font-heading": `${rightToLeftFont}, ${look.fonts.heading}`,
    "--font-text": `${rightToLeftFont}, ${look.fonts.text}`,
    "--heading-weight": String(look.heading.weight),
    "--heading-tracking": look.heading.tracking,
    // A hero has its own weight. A thin look keeps it thin; the standard look leaves it alone.
    "--hero-weight-limit": look.id === defaultLookId ? "1000" : String(look.heading.weight),
    "--radius-button": corners.button,
    "--radius-control": corners.field,
    "--radius-box": corners.box,
    "--radius-photo": corners.photo,
    "--card-ratio": look.photoShape,
    // On the product page of a phone, a tall photo leaves room for the name and the price.
    "--phone-photo-ratio": look.photoShape === "3 / 4" ? "4 / 5" : look.photoShape,
    "--card-align": look.cardText === "left" ? "start" : look.cardText,
    "--btn-case": buttons.capitals ? "uppercase" : "none",
    "--btn-tracking": buttons.tracking,
    "--btn-size": buttons.size,
    "--page": channels(colours.page),
    "--soft": channels(colours.soft),
    "--photo-ground": channels(colours.photoGround),
    ...Object.fromEntries(steps.map((step, index) => [`--grey-${step}`, channels(greys[colours.greys][index]!)]))
  };
};
