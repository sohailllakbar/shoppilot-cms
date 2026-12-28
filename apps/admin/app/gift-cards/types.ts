export type GiftCardState = "open" | "empty" | "expired" | "stopped";
export type GiftCardKind = "sold" | "present" | "return";

/** One change of the balance. All of them together are what is left. */
export type GiftCardMove = { at: string; kind: "start" | "used" | "back" | "more" | "less"; amount: number; order?: string | null; note: string; by: string };

/** What the list knows. The code is as good as money, so only the page of one card has it. */
export type GiftCardRow = {
  _id: string;
  /** The last four signs of the code. */
  end: string;
  kind: GiftCardKind;
  amount: number;
  left: number;
  name: string;
  phone: string;
  email: string;
  message: string;
  validUntil: string | null;
  isStopped: boolean;
  returnRequest: string | null;
  createdAt: string;
  state: GiftCardState;
};

/** `code` is missing for somebody who may only look. */
export type GiftCard = GiftCardRow & { code?: string; moves: GiftCardMove[] };

export type GiftCardShow = "open" | "over" | "all";

export type GiftCardListResponse = {
  cards: GiftCardRow[];
  /** What shoppers can still spend. */
  open: { count: number; worth: number };
  counts: Record<GiftCardShow, number>;
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type GiftCardResponse = { card: GiftCard };
