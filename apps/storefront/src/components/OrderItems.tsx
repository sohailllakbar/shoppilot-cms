import { t } from "@shoppilot/shared";
import { optionsText } from "../lib/productOptions";
import { formatMoney } from "../lib/storefront";
import { StorePhoto } from "./StorePhoto";

type OrderItem = { name: string; image?: string; quantity: number; total?: number; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> };

/** What is in an order, with a small photo and how many. The price is left out where nobody needs it. */
export function OrderItems({ items }: { items: OrderItem[] }) {
  return (
    <ul className="space-y-4">
      {items.map((item, index) => (
        <li key={`${item.name}-${index}`} className="flex items-center gap-4">
          <div className="relative w-16 shrink-0">
            <StorePhoto src={item.image} widths={[160]} defaultWidth={160} sizes="64px" alt="" className="aspect-[var(--card-ratio)] w-full rounded-thumb bg-slate-200 object-cover" />
            <span aria-hidden="true" className="absolute -end-2 -top-2 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-slate-700 px-1.5 text-xs font-medium text-white">{item.quantity}</span>
          </div>
          <div className="min-w-0 flex-1 text-sm leading-5">
            <p className="text-slate-950"><span className="sr-only">{item.quantity} × </span>{item.name}</p>
            {item.selectedOptions?.length ? <p className="mt-0.5 text-slate-600">{optionsText(item.selectedOptions)}</p> : null}
          </div>
          {item.total !== undefined ? <p className="whitespace-nowrap text-sm text-slate-950">{item.total === 0 ? t("Free") : formatMoney(item.total)}</p> : null}
        </li>
      ))}
    </ul>
  );
}
