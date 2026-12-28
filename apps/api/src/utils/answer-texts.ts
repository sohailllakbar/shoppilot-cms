// What programs read: addresses, ids, dates and colours.
const notWritten = /^(?:https?:|\/|#[\da-f]{3,8}$|data:|[\da-f]{24}$|\d{4}-\d\d-\d\dT)/i;
const notText = new Set(["_id", "id", "slug", "key", "sku", "code", "image", "images", "url", "href", "logo", "favicon", "storeEmail", "supportEmail", "storePhone", "currency", "timezone", "createdAt", "updatedAt", "publicId"]);
const longestText = 20_000;
/** An order keeps the name of a free gift this way. What the owner has translated is the name without it. */
const freeGift = / \(free gift\)$/;

/** Every text in an answer that somebody may have written for shoppers, once. */
export const textsInAnswer = (answer: unknown): string[] => {
  const found = new Set<string>();
  const read = (node: unknown, key: string) => {
    if (typeof node === "string") {
      if (!notText.has(key) && node.length <= longestText && /\p{L}/u.test(node) && !notWritten.test(node)) found.add(node.replace(freeGift, ""));
    } else if (Array.isArray(node)) {
      for (const item of node) read(item, key);
    } else if (node && typeof node === "object") {
      for (const [name, item] of Object.entries(node)) if (!notText.has(name) || typeof item === "object") read(item, name);
    }
  };
  // As it is sent: database records turn into plain ones here.
  read(JSON.parse(JSON.stringify(answer ?? null)), "");
  return [...found];
};
