import Link from "next/link";
import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { Input } from "../components/simpleForm";
import { leftText, readCost, saveCosts } from "../earnings/costText";
import { OldOrders } from "../earnings/OldOrders";
import type { CostList } from "../earnings/types";
import { getApiErrorMessage } from "../lib/api";
import { useData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";

/**
 * What one piece costs the owner, on the page of the product. It is saved apart from the product, because
 * the product itself is public and this is not.
 */
export const useCost = (productId = "") => {
  const toast = useAdminToast();
  const { data } = useData<CostList>(productId ? `/api/earnings/costs?product=${productId}` : null);
  /** null: nobody has touched it. */
  const [typed, setTyped] = useState<string | null>(null);
  const [corrected, setCorrected] = useState<number | null>(null);
  const known = data?.products[0];
  const text = typed ?? (known?.cost ? String(known.cost) : "");

  /** After the product. When only this goes wrong, the product is safe and the number stays in its field. */
  const save = async (savedId: string) => {
    if (typed === null) return true;
    const cost = readCost(typed);
    try {
      const changed = productId || cost ? await saveCosts([{ product: savedId, variantId: "", cost }]) : [];
      setCorrected(changed.length ? cost : null);
      setTyped(null);
      return true;
    } catch (cause) {
      toast.error(`The product is saved, but not what it costs you. ${getApiErrorMessage(cause, "Please try again.")}`);
      return false;
    }
  };

  return { text, setTyped, save, sizesWithOwn: known?.sizes.filter(({ cost }) => cost !== null).length ?? 0, corrected, close: () => setCorrected(null), correct: () => saveCosts([{ product: productId, variantId: "", cost: corrected }], true) };
};

/** `price` is what shoppers pay now. */
export function CostField({ cost, price, productName, onChange }: { cost: ReturnType<typeof useCost>; price: number; productName: string; onChange: () => void }) {
  const { formatMoney, symbol } = useMoney();
  return (
    <div className="space-y-3">
      <Input
        numeric
        label={`What one piece costs you (${symbol}, optional)`}
        placeholder={cost.sizesWithOwn ? "The sizes have their own" : ""}
        value={cost.text}
        onChange={(text) => { cost.setTyped(text); onChange(); }}
        hint={leftText(price, readCost(cost.text), formatMoney) || "Shoppers never see this. With it, you see what you really earn."}
      />
      {cost.sizesWithOwn ? <p className="text-sm leading-6 text-zinc-400">{cost.sizesWithOwn === 1 ? "One size has its own cost." : `${cost.sizesWithOwn} sizes have their own cost.`} <Link href={`/earnings/costs?search=${encodeURIComponent(productName)}`} className="font-semibold text-emerald-400 underline-offset-4 hover:underline">See them</Link></p> : null}
      {cost.corrected === null ? null : <OldOrders onCorrect={cost.correct} onClose={cost.close} />}
    </div>
  );
}
