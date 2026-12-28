/** A few numbers next to each other, inside a frame of the page around them. */
export function Numbers({ items }: { items: Array<[label: string, value: string | number]> }) {
  return (
    <dl className="flex flex-wrap gap-px bg-zinc-800">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0 flex-1 basis-36 bg-zinc-950 p-4 sm:p-5">
          <dt className="text-sm text-zinc-400">{label}</dt>
          <dd className="mt-1 break-words text-lg font-semibold leading-7 text-strong sm:text-2xl">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
