type LeftItem = { name: string; quantity: number; selectedOptions?: Array<{ valueLabel: string }> };
type MessageParts = { customerName: string; storeName: string; items: LeftItem[]; link: string; code?: { code: string; off: string } | null };

/** "Lawn Suit (M)", or "Lawn Suit (M) and 2 more". */
export const leftItemsText = (items: LeftItem[]) => {
  const [first] = items;
  if (!first) return "";
  const chosen = first.selectedOptions?.map(({ valueLabel }) => valueLabel).filter(Boolean).join(", ");
  const others = items.reduce((sum, { quantity }) => sum + quantity, 0) - 1;
  return `${first.name}${chosen ? ` (${chosen})` : ""}${others > 0 ? ` and ${others} more` : ""}`;
};

/** A kind first message. The owner reads it in WhatsApp, and can change it, before anything is sent. */
export const leftBagMessage = ({ customerName, storeName, items, link, code }: MessageParts) =>
  [
    `Hello ${customerName.trim().split(/\s+/)[0] || "there"}, this is ${storeName}. You left something in your bag: ${leftItemsText(items)}.`,
    code ? `With the code ${code.code} you get ${code.off} off.` : "",
    `It is still there for you: ${link}`,
    "Do you have a question about it? Just write back."
  ]
    .filter(Boolean)
    .join("\n\n");
