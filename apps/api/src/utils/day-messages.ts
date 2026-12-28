/** The most important first: one person gets one message, and this decides which. */
export const dayMessageKinds = ["refill", "thanks", "review"] as const;
export type DayMessageKind = (typeof dayMessageKinds)[number];

export const firstDayMessageRules = {
  /** Asks how it is, some days after the parcel. */
  review: true,
  reviewAfterDays: 5,
  /** Says that something runs out, some days before it is empty. */
  refill: true,
  refillBeforeDays: 5,
  /** Says thank you after every third order, or whatever number the shop likes. */
  thanks: true,
  thanksAfterOrders: 3
};
export type DayMessageRules = typeof firstDayMessageRules;

export const dayMs = 24 * 60 * 60 * 1000;
/** How long a message stays on the list after its day has come. Later it would only seem strange. */
export const staysDays = 14;
/** Nobody hears from the shop twice in one week. */
export const quietDays = 7;
/** Somebody who buys every week is not asked every week. */
export const askAgainDays = 60;

export type Parcel = {
  id: string;
  person: string;
  deliveredAt: Date;
  items: Array<{ product: string; quantity: number }>;
  /** What was written about this order already, or left out on purpose. */
  written: Array<{ kind: DayMessageKind; products?: string[]; isSkipped?: boolean }>;
  /** Products of this order that the person has reviewed. */
  reviewed: string[];
  /** Which delivered order of this person it was: 1, 2, 3... */
  number: number;
  /** Products of this order that the person has ordered again since. */
  orderedAgain: string[];
};
type LastWritten = { at: Date; kind: DayMessageKind };
export type DueMessage = { parcel: Parcel; kind: DayMessageKind; products: string[]; since: Date };

type Asked = {
  parcels: Parcel[];
  rules: DayMessageRules;
  /** How many days one piece lasts, for products that run out. */
  lasts: Map<string, number>;
  /** The messages each person got before, for any order. */
  before: Map<string, LastWritten[]>;
  now: Date;
};

const isDue = (since: number, now: number) => since <= now && now <= since + staysDays * dayMs;

/** The day on which a product of this order is empty. Two creams last twice as long. */
export const emptyOn = ({ deliveredAt, items }: Pick<Parcel, "deliveredAt" | "items">, product: string, days: number) =>
  new Date(deliveredAt.getTime() + days * dayMs * items.reduce((sum, item) => sum + (item.product === product ? item.quantity : 0), 0));

/** Who gets which message today: one for each person, and nobody who heard from the shop in the last days. */
export const dueMessages = ({ parcels, rules, lasts, before, now }: Asked): DueMessage[] => {
  const today = now.getTime();
  const due: DueMessage[] = [];

  for (const parcel of parcels) {
    const delivered = parcel.deliveredAt.getTime();
    const earlier = before.get(parcel.person) ?? [];
    if (earlier.some(({ at }) => today - at.getTime() < quietDays * dayMs)) continue;
    const wrote = (kind: DayMessageKind) => parcel.written.some((each) => each.kind === kind);
    const products = [...new Set(parcel.items.map(({ product }) => product))];

    if (rules.refill) {
      const running = products.flatMap((product) => {
        const days = lasts.get(product);
        if (!days || parcel.orderedAgain.includes(product)) return [];
        if (parcel.written.some((each) => each.kind === "refill" && each.products?.includes(product))) return [];
        // Something that lasts four days cannot be told five days before.
        const since = Math.max(emptyOn(parcel, product, days).getTime() - rules.refillBeforeDays * dayMs, delivered + dayMs);
        return isDue(since, today) ? [{ product, since }] : [];
      });
      if (running.length) due.push({ parcel, kind: "refill", products: running.map(({ product }) => product), since: new Date(Math.min(...running.map(({ since }) => since))) });
    }

    const thanksSince = delivered + dayMs;
    if (rules.thanks && parcel.number > 0 && parcel.number % rules.thanksAfterOrders === 0 && !wrote("thanks") && !wrote("review") && isDue(thanksSince, today)) due.push({ parcel, kind: "thanks", products, since: new Date(thanksSince) });

    // A thank-you was about the same parcel already.
    const wasThanked = parcel.written.some(({ kind, isSkipped }) => kind === "thanks" && !isSkipped);
    const askSince = delivered + rules.reviewAfterDays * dayMs;
    const toReview = products.filter((product) => !parcel.reviewed.includes(product));
    const askedLately = earlier.some(({ kind, at }) => kind === "review" && today - at.getTime() < askAgainDays * dayMs);
    if (rules.review && toReview.length && !wrote("review") && !wasThanked && !askedLately && isDue(askSince, today)) due.push({ parcel, kind: "review", products: toReview, since: new Date(askSince) });
  }

  const chosen = new Map<string, DueMessage>();
  for (const message of due.sort((a, b) => dayMessageKinds.indexOf(a.kind) - dayMessageKinds.indexOf(b.kind) || b.parcel.deliveredAt.getTime() - a.parcel.deliveredAt.getTime())) {
    if (!chosen.has(message.parcel.person)) chosen.set(message.parcel.person, message);
  }
  // Those that leave the list first come first.
  return [...chosen.values()].sort((a, b) => a.since.getTime() - b.since.getTime());
};
