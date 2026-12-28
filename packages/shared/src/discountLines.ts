import { t } from "./words";

export type DiscountLine = { label: string; amount: number };
type Discounted = { discount: number; couponCode?: string | null; discountLines?: DiscountLine[] | null };

/**
 * What made an order cheaper, one line for each reason. Older orders, and orders whose discount was
 * changed by hand, only know the whole amount. The API has the same rule for its emails.
 */
export const discountLinesOf = ({ discount, couponCode, discountLines }: Discounted): DiscountLine[] => {
  if (!(discount > 0)) return [];
  const lines = discountLines ?? [];
  const known = lines.reduce((sum, line) => sum + line.amount, 0);
  return lines.length && Math.abs(known - discount) < 0.005 ? lines.map((line) => ({ ...line, label: t(line.label) })) : [{ label: couponCode ? t("Discount ({code})", { code: couponCode }) : t("Discount"), amount: discount }];
};
