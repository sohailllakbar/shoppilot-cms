import { Link } from "react-router-dom";

/** The one "not available" screen, shared by products, categories, collections and content pages. */
export function NotFoundView({ title, text, primary, secondary }: { title: string; text: string; primary: { label: string; to: string }; secondary: { label: string; to: string } }) {
  return (
    <section className="bg-white px-4 py-16 text-center sm:py-24">
      <p aria-hidden="true" className="text-6xl font-semibold tracking-[-0.04em] text-slate-950 sm:text-7xl">404</p>
      <h1 className="mt-4 text-xl font-semibold text-slate-950 sm:text-2xl">{title}</h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-500">{text}</p>
      <div className="mx-auto mt-8 flex max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
        <Link to={primary.to} className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-8 text-sm font-bold uppercase tracking-[0.08em] text-on-brand hover:bg-brand-hover">{primary.label}</Link>
        <Link to={secondary.to} className="inline-flex min-h-12 items-center justify-center rounded-full border border-slate-300 px-8 text-sm font-bold uppercase tracking-[0.08em] text-slate-700 hover:border-slate-950">{secondary.label}</Link>
      </div>
    </section>
  );
}
