import { lowestPrice } from "@shoppilot/shared";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useState } from "react";
import { ProductPhoto, ProductPicker, type PickedProduct } from "./ProductPicker";
import { RowButton } from "./simpleForm";

type ChosenProductsProps = { label: string; value: PickedProduct[]; onChange: (products: PickedProduct[]) => void; max?: number; /** Shows arrows: the order here is the order in the store. */ isOrdered?: boolean };

/** Products that somebody chose by hand, and the search to add more. */
export function ChosenProducts({ label, value, onChange, max = 100, isOrdered = false }: ChosenProductsProps) {
  const [isPicking, setIsPicking] = useState(false);
  const move = (from: number, to: number) => {
    const next = [...value];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.length ? (
        <ul className="space-y-2">
          {value.map((product, index) => (
            <li key={product._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-zinc-800 p-2 pr-3">
              <ProductPhoto product={product} />
              <span className="min-w-0 flex-1 basis-40 break-words text-sm font-semibold text-strong">{product.name}{product.isActive ? null : <span className="block font-normal text-amber-300">Hidden in your store</span>}</span>
              <span className="ml-auto flex items-center gap-2">
                {isOrdered && value.length > 1 ? (
                  <span className="flex">
                    <button type="button" disabled={!index} aria-label={`Move ${product.name} up`} onClick={() => move(index, index - 1)} className="grid h-11 w-9 place-items-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30"><ArrowUp aria-hidden="true" className="h-4 w-4" /></button>
                    <button type="button" disabled={index === value.length - 1} aria-label={`Move ${product.name} down`} onClick={() => move(index, index + 1)} className="grid h-11 w-9 place-items-center rounded-lg text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-30"><ArrowDown aria-hidden="true" className="h-4 w-4" /></button>
                  </span>
                ) : null}
                <RowButton danger onClick={() => onChange(value.filter((item) => item !== product))}>Remove</RowButton>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {value.length >= max ? (
        <p className="text-sm text-zinc-400">This is the most that fits. Remove one to add another.</p>
      ) : value.length && !isPicking ? (
        <RowButton onClick={() => setIsPicking(true)}>Add another product</RowButton>
      ) : (
        <ProductPicker
          label={label}
          chosenIds={value.map(({ _id }) => _id)}
          onPick={(product) => {
            const { _id, name, images, isActive } = product;
            setIsPicking(true);
            onChange([...value, { _id, name, images, isActive, lowest: lowestPrice(product) }]);
          }}
        />
      )}
    </div>
  );
}
