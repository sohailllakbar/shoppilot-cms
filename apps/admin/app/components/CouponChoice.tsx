import { useState } from "react";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { Select } from "./simpleForm";

type Coupon = { _id: string; code: string; discountType: "percentage" | "fixed"; discountValue: number; endDate: string | null; usageLimit: number | null; usedCount: number };

/** A code of the shop to give away in messages. `field` is empty while the shop has no code that works. */
export const useCouponChoice = (isNeeded: boolean, hint: string) => {
  const { formatMoney } = useMoney();
  const [chosen, setChosen] = useState("");
  const now = new Date();
  const { data } = useData<{ coupons: Coupon[] }>(isNeeded ? "/api/coupons?page=1&limit=50&isActive=true" : null);
  const coupons = (data?.coupons ?? []).filter(({ endDate, usageLimit, usedCount }) => (!endDate || new Date(endDate) > now) && (usageLimit === null || usedCount < usageLimit));
  const offOf = ({ discountType, discountValue }: Coupon) => (discountType === "percentage" ? `${discountValue}%` : formatMoney(discountValue));
  const coupon = coupons.find(({ code }) => code === chosen);
  return {
    coupon: coupon ? { code: coupon.code, off: offOf(coupon) } : null,
    field: coupons.length ? <Select label="Give them a code?" hint={hint} value={chosen} onChange={setChosen} options={[["", "No code"], ...coupons.map((each): [string, string] => [each.code, `${each.code}: ${offOf(each)} off`])]} /> : null
  };
};
