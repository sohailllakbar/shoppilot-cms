import Link from "next/link";
import { useState } from "react";
import { RowButton } from "../components/simpleForm";
import { ListRow, Nothing, Panel } from "../dashboard/Panel";
import { useMoney } from "../lib/useMoney";
import { signedMoney } from "./costText";
import type { ProductEarnings } from "./types";

const first = 8;

/** Which products bring the money, best first. A product that costs more than it brings is red. */
export function ProductList({ products }: { products: ProductEarnings[] }) {
  const { formatMoney } = useMoney();
  const [isAll, setIsAll] = useState(false);
  const shown = isAll ? products : products.slice(0, first);
  const round = (amount: number) => signedMoney(amount, formatMoney);

  return (
    <Panel title="Your products" hint={products.length ? "What each one leaves, after discounts and returns. The best stands first." : undefined}>
      {products.length ? (
        <>
          <ul className="divide-y divide-zinc-800">
            {shown.map((row) => (
              <ListRow
                key={row.product}
                image={row.image}
                title={row.name}
                text={
                  <>
                    {row.pieces} sold for {round(row.money)}{row.isCostMissing ? "" : `, cost you ${round(row.cost)}`}
                    {row.isCostMissing ? <Link href={`/earnings/costs?search=${encodeURIComponent(row.name)}`} className="block font-semibold text-amber-300 underline-offset-4 hover:underline">What does it cost you?</Link> : null}
                  </>
                }
                end={row.isCostMissing ? <span className="text-zinc-500">?</span> : (
                  <>
                    <span className={`block text-base ${row.left < 0 ? "text-red-300" : "text-strong"}`}>{round(row.left)}</span>
                    {row.money > 0 ? <span className="font-normal text-zinc-400">{`${Math.round((row.left / row.money) * 100)}%`.replace("-", "− ")}</span> : null}
                  </>
                )}
              />
            ))}
          </ul>
          {products.length > first ? <div className="border-t border-zinc-800 p-4 sm:px-5"><RowButton onClick={() => setIsAll(!isAll)}>{isAll ? "Show fewer" : `Show all ${products.length}`}</RowButton></div> : null}
        </>
      ) : <Nothing>The products that were delivered this month will stand here.</Nothing>}
    </Panel>
  );
}
