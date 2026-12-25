import { Sparkles } from "lucide-react";

const words = {
  categories: ["Shop by Category", "as soon as two categories have a photo"],
  products: ["New Arrivals", "as soon as you have a product"],
  reviews: ["Customer Reviews", "as soon as you approve a review"],
  newsletter: ["Newsletter", ""]
} as const;

/** Shown until the owner saves this section, because the store already shows one that they never made. */
export function StandardSectionNote({ section }: { section: keyof typeof words }) {
  const [name, when] = words[section];
  return (
    <p className="flex gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-sm leading-6 text-zinc-300">
      <Sparkles aria-hidden className="mt-1 h-4 w-4 shrink-0 text-emerald-300" />
      <span>
        Your store shows a ready-made “{name}” section{when ? ` ${when}` : ""}, so your home page is never empty. Save your own here and it takes its place. Don’t want one? Turn visibility off and save.
      </span>
    </p>
  );
}
