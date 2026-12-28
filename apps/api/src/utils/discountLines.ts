export type DiscountLine = { label: string; amount: number };
type Discounted = { discount: number; couponCode?: string | null; discountLines?: DiscountLine[] | null };

/**
 * What made an order cheaper, one line for each reason. Older orders, and orders whose discount was
 * changed by hand, only know the whole amount. The store and the admin have the same rule.
 */
export const discountLinesOf = ({ discount, couponCode, discountLines }: Discounted): DiscountLine[] => {
  if (!(discount > 0)) return [];
  const lines = discountLines ?? [];
  const known = lines.reduce((sum, line) => sum + line.amount, 0);
  return lines.length && Math.abs(known - discount) < 0.005 ? lines : [{ label: couponCode ? `Discount (${couponCode})` : "Discount", amount: discount }];
};
