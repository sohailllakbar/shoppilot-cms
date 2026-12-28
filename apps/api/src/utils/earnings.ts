import { roundMoney } from "./money.js";

// What is left for the owner. Everything here starts from the money of the orders, so the sales are
// the same number as in Analytics, and every part adds up to it.

export type Piece = { product: string; variantId: string; name: string; image: string; quantity: number; total: number };
export type SentBack = { /** Money given back for these pieces. */ refunded: number; isOnSaleAgain: boolean; items: Array<{ product: string; variantId: string; quantity: number }> };

export type SoldOrder = {
  /** The parcel came back unopened. Its money does not count, but the way there and back costs something. */
  cameBack: { isSellable: boolean } | null;
  /** Sold at the counter: there is no parcel. */
  isCounter: boolean;
  items: Piece[];
  subtotal: number;
  discount: number;
  taxLines: Array<{ amount: number; included: boolean; isTax: boolean }>;
  totalAmount: number;
  /** What was given back in all. */
  refunded: number;
  sentBack: SentBack[];
  /** Paid with gift cards that the shop gave away. No money ever came for that part. */
  presents: number;
  /** What the courier takes for this order in all, or null when nobody wrote it down. */
  parcel: number | null;
  /** What one piece costs the shop, or null when nobody wrote it down. */
  costOf: (product: string, variantId: string) => number | null;
};

type Line = Piece & { /** Pieces that are not back on the shelf. */ gone: number; money: number; cost: number; isCostMissing: boolean };
export type OrderEarnings = { sales: number; fromProducts: number; fromDelivery: number; taxes: number; goods: number; parcel: number; isParcelMissing: boolean; presents: number; left: number; lines: Line[] };

const sum = (numbers: number[]) => numbers.reduce((all, number) => all + number, 0);
const isSame = (piece: { product: string; variantId: string }) => (other: { product: string; variantId: string }) => piece.product === other.product && piece.variantId === other.variantId;

/** One order, divided into what the products, the delivery and the tax office get of its money. */
export const earnedWith = (order: SoldOrder): OrderEarnings => {
  const isBack = order.cameBack !== null;
  const sales = isBack ? 0 : roundMoney(order.totalAmount - order.refunded);
  const discounted = order.subtotal > 0 ? 1 - Math.min(order.discount, order.subtotal) / order.subtotal : 0;
  const paid = order.items.map(({ total }) => total * discounted);
  const allPaid = sum(paid);

  // Money for a dress that came back is taken off the dress, and not off the shoes in the same order.
  const givenBack = order.items.map(() => 0);
  let open = Math.min(order.refunded, order.totalAmount);
  for (const back of order.sentBack) {
    const worth = back.items.map((item) => {
      const index = order.items.findIndex(isSame(item));
      const piece = order.items[index];
      return piece ? { index, worth: (paid[index]! / piece.quantity) * Math.min(item.quantity, piece.quantity) } : null;
    }).filter((each) => each !== null);
    const all = sum(worth.map((each) => each.worth));
    for (const each of worth) {
      const amount = all > 0 ? Math.min((back.refunded * each.worth) / all, paid[each.index]! - givenBack[each.index]!, open) : 0;
      givenBack[each.index]! += amount;
      open -= amount;
    }
  }
  const stayed = paid.map((money, index) => money - givenBack[index]!);
  // The rest was given back for the order as a whole, so every part of it gives its share.
  const rest = order.totalAmount - sum(givenBack);
  const share = rest > 0 ? sales / rest : 0;
  const taxIn = (included: boolean) => sum(order.taxLines.filter((line) => line.isTax && line.included === included).map(({ amount }) => amount));
  const taxInPrices = allPaid > 0 ? taxIn(true) / allPaid : 0;

  const lines = order.items.map((piece, index): Line => {
    const isLikePiece = isSame(piece);
    const onShelf = sum(order.sentBack.filter((back) => back.isOnSaleAgain).flatMap(({ items }) => items.filter(isLikePiece)).map(({ quantity }) => quantity));
    const gone = isBack ? (order.cameBack!.isSellable ? 0 : piece.quantity) : Math.max(piece.quantity - onShelf, 0);
    const cost = order.costOf(piece.product, piece.variantId);
    return { ...piece, gone, money: stayed[index]! * (1 - taxInPrices) * share, cost: gone * (cost ?? 0), isCostMissing: gone > 0 && cost === null };
  });
  const fromProducts = roundMoney(sum(lines.map(({ money }) => money)));
  const taxes = roundMoney((sum(stayed) * taxInPrices + taxIn(false)) * share);
  const goods = roundMoney(sum(lines.map(({ cost }) => cost)));
  const parcel = order.isCounter ? 0 : roundMoney(order.parcel ?? 0);
  const presents = isBack ? 0 : Math.min(order.presents, sales);
  return { sales, fromProducts, taxes, fromDelivery: roundMoney(sales - fromProducts - taxes), goods, parcel, isParcelMissing: !order.isCounter && order.parcel === null, presents, left: roundMoney(sales - taxes - goods - parcel - presents), lines };
};

export type ProductEarnings = { product: string; name: string; image: string; pieces: number; money: number; cost: number; left: number; /** Pieces without a cost make the product look better than it is. */ isCostMissing: boolean };

/** All orders of a month together. Newest first, so a product has its newest name. */
export const addUp = (orders: SoldOrder[], otherCosts: number) => {
  const products = new Map<string, ProductEarnings>();
  const total = { sales: 0, refunded: 0, fromProducts: 0, taxes: 0, goods: 0, parcels: 0, lostParcels: 0, lostGoods: 0, presents: 0 };
  const count = { arrived: 0, parcels: 0, cameBack: 0, withoutParcelCost: 0 };

  for (const order of orders) {
    const earned = earnedWith(order);
    if (earned.isParcelMissing) count.withoutParcelCost += 1;
    if (order.cameBack) {
      count.cameBack += 1;
      total.lostParcels += earned.parcel;
      total.lostGoods += earned.goods;
      continue;
    }
    count.arrived += 1;
    if (!order.isCounter) count.parcels += 1;
    total.sales += earned.sales;
    total.refunded += Math.min(order.refunded, order.totalAmount);
    total.taxes += earned.taxes;
    total.parcels += earned.parcel;
    total.presents += earned.presents;
    for (const line of earned.lines) {
      const row = products.get(line.product) ?? { product: line.product, name: line.name, image: line.image, pieces: 0, money: 0, cost: 0, left: 0, isCostMissing: false };
      products.set(line.product, { ...row, pieces: row.pieces + line.gone, money: row.money + line.money, cost: row.cost + line.cost, isCostMissing: row.isCostMissing || line.isCostMissing });
    }
  }

  // The rows are rounded first and added up then, so that the list and the total never differ by a rupee.
  const rows = [...products.values()].map((row) => {
    const [money, cost] = [roundMoney(row.money), roundMoney(row.cost)];
    return { ...row, money, cost, left: roundMoney(money - cost) };
  }).sort((a, b) => b.left - a.left || a.name.localeCompare(b.name));
  const [sales, taxes, parcels, lostParcels, lostGoods, presents] = [total.sales, total.taxes, total.parcels, total.lostParcels, total.lostGoods, total.presents].map(roundMoney) as [number, number, number, number, number, number];
  const fromProducts = roundMoney(sum(rows.map(({ money }) => money)));
  const goods = roundMoney(sum(rows.map(({ cost }) => cost)));
  const other = roundMoney(otherCosts);
  const profit = roundMoney(sales - taxes - goods - parcels - lostParcels - lostGoods - presents - other);
  return {
    sales,
    refunded: roundMoney(total.refunded),
    fromProducts,
    /** What shoppers paid for delivery, wrapping and other extras. */
    fromDelivery: roundMoney(sales - fromProducts - taxes),
    taxes,
    goods,
    parcels,
    cameBack: roundMoney(lostParcels + lostGoods),
    /** Gift cards that the shop gave away, as far as somebody has spent them. */
    presents,
    other,
    profit,
    count,
    products: rows
  };
};

export type MonthlyCost = { month: string; isMonthly: boolean; lastMonth: string; amount: number };
/** Rent counts in every month from its first to its last one. Months are texts like "2026-12", so they can be compared. */
export const countsIn = (month: string) => (cost: MonthlyCost) => (cost.isMonthly ? cost.month <= month && (!cost.lastMonth || month <= cost.lastMonth) : cost.month === month);

export const monthBefore = (month: string) => {
  const [year, number] = month.split("-").map(Number) as [number, number];
  return number === 1 ? `${year - 1}-12` : `${year}-${String(number - 1).padStart(2, "0")}`;
};
