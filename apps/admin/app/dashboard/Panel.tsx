import Link from "next/link";
import type { ReactNode } from "react";
import { RowButton } from "../components/simpleForm";

type PanelProps = { title: string; hint?: string; link?: [label: string, href: string]; action?: ReactNode; error?: unknown; onRetry?: () => void; isLoading?: boolean; className?: string; children: ReactNode };

/** One box with a title. When its numbers cannot load, only this box says so. */
export function Panel({ title, hint, link, action, error, onRetry, isLoading = false, className = "", children }: PanelProps) {
  return (
    <section aria-label={title} className={`min-w-0 overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-zinc-800 p-4 sm:p-5">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-white">{title}</h2>
          {hint ? <p className="mt-1 text-sm leading-6 text-zinc-400">{hint}</p> : null}
        </div>
        {action}
        {link ? <Link href={link[1]} className="-my-1 inline-flex min-h-11 items-center text-sm font-semibold text-emerald-400 underline-offset-4 hover:underline">{link[0]}</Link> : null}
      </div>
      {error ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <p className="text-sm leading-6 text-red-300">{error instanceof Error ? error.message : "This could not load."}</p>
          {onRetry ? <RowButton onClick={onRetry}>Try again</RowButton> : null}
        </div>
      ) : isLoading ? (
        <div role="status" aria-label="Loading" className="space-y-3 p-4 sm:p-5">{[0, 1, 2].map((row) => <div key={row} className="h-12 animate-pulse rounded-xl bg-zinc-900" />)}</div>
      ) : children}
    </section>
  );
}

export const Nothing = ({ children }: { children: ReactNode }) => <p className="px-5 py-10 text-center text-sm leading-6 text-zinc-400">{children}</p>;

/** Picture, name, a line below it, and a number at the end. */
export function ListRow({ href, image, title, text, end }: { href?: string; image?: string; title: string; text: ReactNode; end: ReactNode }) {
  const content = (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {image === undefined ? null : image ? <img src={image} alt="" loading="lazy" className="h-14 w-11 shrink-0 rounded-lg object-cover" /> : <span className="h-14 w-11 shrink-0 rounded-lg bg-zinc-900" />}
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words font-semibold leading-6 text-white">{title}</span>
        <span className="mt-0.5 block break-words text-sm leading-6 text-zinc-400">{text}</span>
      </span>
      <span className="shrink-0 text-right text-sm font-semibold text-white">{end}</span>
    </>
  );
  const row = "flex min-h-16 items-center gap-3 px-4 py-3 sm:px-5";
  return <li>{href ? <Link href={href} className={`${row} transition hover:bg-zinc-900 focus-visible:bg-zinc-900 focus-visible:outline-none`}>{content}</Link> : <div className={row}>{content}</div>}</li>;
}
