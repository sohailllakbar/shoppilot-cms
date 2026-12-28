import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Panel } from "../../dashboard/Panel";
import { storefrontUrl } from "../../lib/storefront";
import { sectionKinds } from "../sections";

export type Claim = { part: "hero" | "promise_line" | "story"; text: string };

const parts: Array<[part: Claim["part"], name: string, editor: string]> = [
  ["hero", "The large picture at the top", "/website-builder/pages/home/sections/hero"],
  ["promise_line", sectionKinds.promise_line.name, sectionKinds.promise_line.editor!],
  ["story", sectionKinds.story.name, sectionKinds.story.editor!]
];
const link = "inline-flex min-h-11 items-center gap-2 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400";

/** A design brings texts that say something about the shop. Only the owner knows whether they are true. */
export function ReadOnce({ claims }: { claims: Claim[] }) {
  return (
    <Panel
      title="Your store has its new design"
      hint="Please read these lines once. They say something about your shop, and only you know whether it is true."
      action={<a href={storefrontUrl("/")} target="_blank" rel="noreferrer" className={link}>See your store <ExternalLink aria-hidden="true" className="h-4 w-4" /></a>}
    >
      <ul className="divide-y divide-zinc-800">
        {parts.filter(([part]) => claims.some((claim) => claim.part === part)).map(([part, name, editor]) => (
          <li key={part} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-zinc-400">{name}</p>
              <ul className="mt-1 max-w-3xl space-y-1 break-words text-base leading-7 text-strong">
                {claims.filter((claim) => claim.part === part).map(({ text }) => <li key={text}>{text}</li>)}
              </ul>
            </div>
            <Link href={editor} className={`${link} shrink-0`}>Change the words</Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
