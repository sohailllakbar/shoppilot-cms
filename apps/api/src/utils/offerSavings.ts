import { roundMoney } from "./money.js";
import { reducedPrice } from "./salePrices.js";
import { setSaving, type SetTerms } from "./setPrice.js";

export type BagLine = { product: string; price: number; quantity: number };
export type SetOffer = SetTerms & { id: string; name: string; products: Array<{ id: string; lowest: number }> };
/** "Buy 2, get 1 free": in every group of three, the cheapest one costs less, or nothing with 100 percent. */
export type MoreOffer = { id: string; name: string; buy: number; free: number; percent: number; includes: (product: string) => boolean };
export type Saving = { offer: string; label: string; amount: number };

/** The pieces of one product at one price that no offer has used yet. */
type Pieces = { product: string; price: number; left: number };

const useSets = (bag: Pieces[], sets: SetOffer[]): Saving[] => {
  const found = new Map<string, { set: SetOffer; times: number; amount: number }>();
  for (;;) {
    let best: { set: SetOffer; pieces: Pieces[]; saving: number } | null = null;
    for (const set of sets) {
      // The dearest first: a shopper with two sizes gets the better of the two reductions.
      const pieces = set.products.map(({ id }) => bag.find(({ product, left }) => product === id && left > 0));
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

const countOf = (pieces: Pieces[]) => pieces.reduce((sum, { left }) => sum + left, 0);

/** How many of the first `count` pieces are the free ones, when each group is "buy" first and then "free". */
const freeAmong = (count: number, { buy, free }: MoreOffer) => Math.floor(count / (buy + free)) * free + Math.max(0, (count % (buy + free)) - buy);

const savingOf = (pieces: Pieces[], offer: MoreOffer) => {
  let seen = 0;
  let amount = 0;
  for (const { price, left } of pieces) {
    amount += (freeAmong(seen + left, offer) - freeAmong(seen, offer)) * (price - reducedPrice(price, offer.percent));
    seen += left;
  }
  return roundMoney(amount);
};

/** Pieces that do not make a group stay there for another offer. */
const usedBy = (count: number, { buy, free }: MoreOffer) => (count % (buy + free) > buy ? count : count - (count % (buy + free)));

const useMore = (bag: Pieces[], offers: MoreOffer[]): Saving[] => {
  const found: Saving[] = [];
  const waiting = new Set(offers);
  while (waiting.size) {
    const [best] = [...waiting]
      .map((offer) => {
        const pieces = bag.filter(({ product }) => offer.includes(product));
        return { offer, pieces, amount: savingOf(pieces, offer), used: usedBy(countOf(pieces), offer) };
      })
      // When two save the same, the one that needs fewer pieces leaves more for the other.
      .sort((one, other) => other.amount - one.amount || one.used - other.used);
    if (!best || best.amount <= 0) break;
    let { used } = best;
    for (const piece of best.pieces) {
      const taken = Math.min(piece.left, used);
      piece.left -= taken;
      used -= taken;
    }
    found.push({ offer: best.offer.id, label: best.offer.name, amount: best.amount });
    waiting.delete(best.offer);
  }
  return found;
};

/**
 * What the offers of the shop take off this bag, and which offers need just one more piece. Each piece
 * counts for one offer only, and the best offer takes its pieces first, so nothing is reduced twice.
 */
export const readOffers = (lines: BagLine[], { sets = [], more = [] }: { sets?: SetOffer[]; more?: MoreOffer[] }) => {
  const bag = lines.map(({ product, price, quantity }) => ({ product, price, left: quantity })).sort((one, other) => other.price - one.price);
  const savings = [...useSets(bag, sets), ...useMore(bag, more)];
  const oneMore = more.filter((offer) => {
    const rest = countOf(bag.filter(({ product }) => offer.includes(product))) % (offer.buy + offer.free);
    return rest >= offer.buy;
  });
  return { savings, oneMore };
};

export const offerSavings = (lines: BagLine[], sets: SetOffer[]) => readOffers(lines, { sets }).savings;
