import type { WordList } from "../words";

/**
 * American English, only where it is different from the texts in the code. A test in the API makes each line
 * from them with `inAmerican`, and says which one is missing. An owner's own words are never changed by rule.
 */
export const us: WordList = {
  Colour: "Color",
  "Name, colour or category": "Name, color or category",
  "This order was cancelled.": "This order was canceled.",
  "Follow the parcel": "Follow the package",
  "Colours of {name}": "Colors of {name}",
  "This request was cancelled.": "This request was canceled.",
  Centimetres: "Centimeters",
  "We leave the prices out of the parcel.": "We leave the prices out of the package.",
  "The courier may call this number. If you do not finish, we may write to you once about your bag.": "The carrier may call this number. If you do not finish, we may write to you once about your bag.",
  "The courier may call this number.": "The carrier may call this number.",
  Postcode: "ZIP code",
  "It leads the courier to your door.": "It leads the carrier to your door.",
  "Note for the courier (optional)": "Note for the carrier (optional)",
  "Add a note for the courier": "Add a note for the carrier",
  "The courier asks for the money at the door, so whoever opens it pays.": "The carrier asks for the money at the door, so whoever opens it pays.",
  "Pay the courier in cash when your order arrives.": "Pay the carrier in cash when your order arrives.",
  "About an order? Add its number. About a product? Add its name, size and colour.": "About an order? Add its number. About a product? Add its name, size and color.",
  "You pay the courier": "You pay the carrier",
  "Somebody would love these. Tap a photo to see more, or save your own favourites.": "Somebody would love these. Tap a photo to see more, or save your own favorites.",
  "Which colours do you like?": "Which colors do you like?",
  Coloured: "Colored",
  Colours: "Colors",
  Grey: "Gray",
  Multicolour: "Multicolor",
  "Our favourites": "Our favorites",
  Jewellery: "Jewelry",
  "Please write which size or colour you would like instead": "Please write which size or color you would like instead"
};
