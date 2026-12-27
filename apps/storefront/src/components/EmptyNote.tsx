import type { ReactNode } from "react";
import { LineIcon, type LineIconName } from "./LineIcon";

/** For a page with nothing to show: what that means, and what to do next. */
export function EmptyNote({ icon, title, text, level = 2, children }: { icon: LineIconName; title: string; text?: string; level?: 1 | 2; children?: ReactNode }) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="mx-auto max-w-md px-5 py-14 text-center sm:py-20">
      <LineIcon name={icon} className="mx-auto h-10 w-10 text-slate-400" />
      <Heading className="heading mt-5 text-[1.625rem] leading-tight">{title}</Heading>
      {text ? <p className="mt-2 text-balance text-[15px] leading-6 text-slate-600">{text}</p> : null}
      {children ? <div className="mt-7 flex flex-col items-center gap-2">{children}</div> : null}
    </div>
  );
}
