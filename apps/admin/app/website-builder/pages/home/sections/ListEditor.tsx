import type { ReactNode } from "react";
import { RowButton } from "../../../../components/simpleForm";

type ListEditorProps<Item> = {
  items: Item[];
  most: number;
  /** What one of them is called, such as "promise". */
  one: string;
  empty: Item;
  onChange: (items: Item[]) => void;
  children: (item: Item, change: (next: Partial<Item>) => void) => ReactNode;
};

/** A short list that an owner fills in one by one, puts in order, and takes things out of. */
export function ListEditor<Item extends object>({ items, most, one, empty, onChange, children }: ListEditorProps<Item>) {
  const name = `${one.charAt(0).toUpperCase()}${one.slice(1)}`;
  const swap = (from: number, to: number) => {
    const next = [...items];
    [next[from], next[to]] = [next[to]!, next[from]!];
    onChange(next);
  };

  return (
    <>
      <ol className="divide-y divide-zinc-800">
        {items.map((item, index) => (
          <li key={index} className="space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-strong">{name} {index + 1}</h3>
              <div className="flex gap-2">
                {items.length > 1 ? (
                  <>
                    <RowButton disabled={index === 0} onClick={() => swap(index, index - 1)}><span aria-hidden="true">↑</span><span className="sr-only">Move {one} {index + 1} up</span></RowButton>
                    <RowButton disabled={index === items.length - 1} onClick={() => swap(index, index + 1)}><span aria-hidden="true">↓</span><span className="sr-only">Move {one} {index + 1} down</span></RowButton>
                  </>
                ) : null}
                <RowButton danger onClick={() => onChange(items.filter((_, at) => at !== index))}>Remove</RowButton>
              </div>
            </div>
            {children(item, (next) => onChange(items.map((other, at) => (at === index ? { ...other, ...next } : other))))}
          </li>
        ))}
      </ol>
      <div className="border-t border-zinc-800 p-4 first:border-0 sm:p-5">
        {items.length < most ? <RowButton onClick={() => onChange([...items, empty])}>Add {items.length ? "another" : "a"} {one}</RowButton> : <p className="text-sm leading-6 text-zinc-400">You have {most}. That is the most.</p>}
      </div>
    </>
  );
}
