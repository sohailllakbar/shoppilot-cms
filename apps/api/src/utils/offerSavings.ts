import { roundMoney } from "./money.js";
import { setSaving, type SetTerms } from "./setPrice.js";

export type BagLine = { product: string; price: number; quantity: number };
export type SetOffer = SetTerms & { id: string; name: string; products: Array<{ id: string; lowest: number }> };
export type Saving = { offer: string; label: string; amount: number };

/** The pieces of one product at one price. */
type Pieces = { price: number; left: number };

/**
 * What the offers of the shop take off this bag. Each piece counts for one offer only, and the best offer
 * takes its pieces first, so a product in two sets is never reduced twice.
 */
export const offerSavings = (lines: BagLine[], sets: SetOffer[]): Saving[] => {
  const bag = new Map<string, Pieces[]>();
  for (const { product, price, quantity } of lines) bag.set(product, [...(bag.get(product) ?? []), { price, left: quantity }]);
  // The dearest first: a shopper with two sizes gets the better of the two reductions.
  for (const pieces of bag.values()) pieces.sort((one, other) => other.price - one.price);

  const found = new Map<string, { set: SetOffer; times: number; amount: number }>();
  for (;;) {
    let best: { set: SetOffer; pieces: Pieces[]; saving: number } | null = null;
    for (const set of sets) {
      const pieces = set.products.map(({ id }) => bag.get(id)?.find(({ left }) => left > 0));
      if (!pieces.length || !pieces.every((piece): piece is Pieces => Boolean(piece))) continue;
      const saving = setSaving(set, set.products.map(({ lowest }, index) => ({ lowest, price: pieces[index]!.price })));
      if (saving > (best?.saving ?? 0)) best = { set, pieces, saving };
    }
    if (!best) break;
    // As many sets as there are pieces at these prices.
    const times = Math.min(...best.pieces.map(({ left }) => left));
    for (const piece of best.pieces) piece.left -= times;
    const before = found.get(best.set.id);
    found.set(best.set.id, { set: best.set, times: (before?.times ?? 0) + times, amount: (before?.amount ?? 0) + best.saving * times });
  }

  return [...found.values()].map(({ set, times, amount }) => ({ offer: set.id, label: `Set: ${set.name}${times > 1 ? ` × ${times}` : ""}`, amount: roundMoney(amount) }));
};
