import { isHtml, textBlocks, textParts, type TextBlock } from "@shoppilot/shared";
import { Suspense, use } from "react";
import { safeHtml } from "../lib/safeHtml";
import { renderRouterLink } from "./renderRouterLink";
import { StorePhoto } from "./StorePhoto";

/** The text of a page or an article, as its owner wrote it. */
export function TextContent({ content }: { content: string }) {
  if (isHtml(content)) {
    return (
      <Suspense fallback={<div className="cms-content break-words text-slate-700">{content.replace(/<(script|style)\b[\s\S]*?<\/\1>|<[^>]*>/gi, " ")}</div>}>
        <HtmlContent html={content} />
      </Suspense>
    );
  }

  return (
    <div className="space-y-6 break-words text-slate-700">
      {textBlocks(content).map((block, index) => <Block key={index} block={block} />)}
    </div>
  );
}

const neverHere = new Promise<never>(() => undefined);

/** Only a browser can make HTML safe (lib/safeHtml.ts). The store's server sends the words alone, and the browser puts this in their place. */
function HtmlContent({ html }: { html: string }) {
  if (typeof document === "undefined") use(neverHere);
  return <div className="cms-content overflow-x-auto break-words text-slate-700" dangerouslySetInnerHTML={{ __html: safeHtml(html) }} />;
}

const linkClass = "font-medium text-slate-950 underline underline-offset-4 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950";

function Words({ text }: { text: string }) {
  return textParts(text).map((part, index) => <span key={index}>{typeof part === "string" ? part : renderRouterLink({ href: part.href, className: linkClass, children: part.words })}</span>);
}

function Block({ block }: { block: TextBlock }) {
  if (block.kind === "photo") {
    return <figure className="py-2 sm:-mx-6 lg:-mx-12"><StorePhoto src={block.src} alt={block.alt} widths={[480, 768, 1080, 1440, 1920]} defaultWidth={1080} sizes="(min-width: 820px) 780px, 100vw" loading="lazy" decoding="async" className="mx-auto h-auto max-h-[80svh] w-auto max-w-full rounded-photo bg-photo-ground" /></figure>;
  }
  if (block.kind === "heading") return <h2 className="heading pt-2 text-xl text-slate-950 sm:text-2xl"><Words text={block.text} /></h2>;
  if (block.kind === "list") return <ul className="list-disc space-y-2.5 ps-5 text-base leading-8 marker:text-slate-400">{block.lines.map((line, index) => <li key={index}><Words text={line} /></li>)}</ul>;
  if (block.kind === "numbers") return <ol className="list-decimal space-y-2.5 ps-5 text-base leading-8 marker:text-slate-500">{block.lines.map((line, index) => <li key={index}><Words text={line} /></li>)}</ol>;
  if (block.kind === "quote") return <blockquote className="whitespace-pre-line border-s-2 border-brand-ink ps-5 text-lg leading-8 text-slate-800"><Words text={block.text} /></blockquote>;
  return <p className="whitespace-pre-line text-base leading-8 text-slate-600"><Words text={block.text} /></p>;
}
