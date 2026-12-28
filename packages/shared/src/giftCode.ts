/** The same shape as in the API (utils/gift-code.ts). With it one box takes discount codes and gift cards. */
export const isGiftCode = (typed: string) => /^GC[2-9A-HJKMNP-TV-Z]{12}$/.test(typed.toUpperCase().replace(/[^A-Z0-9]/g, ""));

/** One movement between an order and a gift card. Below zero went back to the card. */
export type OrderCredit = { card: string; end: string; amount: number };

/** What each gift card pays of an order now. */
export const cardsOnOrder = (credits: OrderCredit[] = []) => {
  const cards = new Map<string, OrderCredit>();
  for (const { card, end, amount } of credits) cards.set(card, { card, end, amount: Math.round(((cards.get(card)?.amount ?? 0) + amount) * 100) / 100 });
  return [...cards.values()].filter(({ amount }) => amount > 0);
};
