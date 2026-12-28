import { t } from "../words";
import type { ReactNode } from "react";
import { defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import { buttonLook, lineColour, pageColour, quietText, textFont } from "./blockLook";
import { SectionHeading, type SectionHeadingProps } from "./SectionHeading";

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-faq{display:grid;gap:26px;max-width:1240px;margin:0 auto;padding:48px 16px;background:${pageColour};color:#111827;font-family:${textFont}}` +
  `.hb-faq__list{border-top:1px solid ${lineColour}}.hb-faq .hb-faq__list .hb-faq__one{margin:0;padding:0;border:0;border-bottom:1px solid ${lineColour};border-radius:0;background:none;box-shadow:none;color:inherit}` +
  ".hb-faq__q{display:flex;align-items:center;justify-content:space-between;gap:20px;min-height:64px;padding:16px 0;font-size:16px;line-height:1.5;cursor:pointer;list-style:none}.hb-faq__q::-webkit-details-marker{display:none}" +
  ".hb-faq__q:focus-visible{outline:2px solid currentColor;outline-offset:3px}" +
  ".hb-faq__q svg{flex:none;width:18px;height:18px;transition:transform .25s}.hb-faq__one[open] .hb-faq__q svg{transform:rotate(45deg)}" +
  `.hb-faq .hb-faq__a{max-width:65ch;margin:0;padding:0 38px 24px 0;font-size:15px;line-height:1.75;white-space:pre-line;text-wrap:pretty;color:${quietText}}` +
  `.hb-host .hb-faq__all{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 24px;border:1px solid currentColor;${buttonLook};color:inherit;line-height:20px;text-decoration:none}` +
  ".hb-host .hb-faq__all:focus-visible{outline:2px solid currentColor;outline-offset:3px}.hb-faq__more{text-align:center}" +
  "@container hb (width >= 640px){.hb-faq{padding:64px 24px}}" +
  "@container hb (width >= 900px){.hb-faq{grid-template-columns:minmax(0,5fr) minmax(0,8fr);column-gap:64px;padding:80px 32px}.hb-faq__list{grid-column:2;grid-row:1 / span 2}.hb-faq__more{align-self:start;text-align:start}.hb-faq{grid-template-rows:auto 1fr}}" +
  "@media (prefers-reduced-motion:reduce){.hb-faq__q svg{transition:none}}";

export type QuestionsItem = { id: string; question: string; answer: string };

type QuestionsProps = {
  heading: SectionHeadingProps;
  items: QuestionsItem[];
  /** Where all questions are. Left out when they are all here already. */
  allHref?: string;
  /** Editor only: the button leads nowhere. */
  isPreview?: boolean;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
};

/** The first questions of the shop, each opens with a tap. On a large screen the title stands beside them. */
export function Questions({ heading, items, allHref, isPreview = false, renderLink = defaultRenderLink }: QuestionsProps) {
  if (!items.length) return null;
  const all = { className: "hb-faq__all", children: t("All questions") };

  return (
    <section className="hb-host" aria-label={heading.title}>
      <style>{css}</style>
      <div className="hb-faq">
        <SectionHeading {...heading} align="left" />
        <div className="hb-faq__list">
          {items.map(({ id, question, answer }) => (
            <details key={id} className="hb-faq__one">
              <summary className="hb-faq__q">
                <span>{question}</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
              </summary>
              <p className="hb-faq__a">{answer}</p>
            </details>
          ))}
        </div>
        {allHref ? <div className="hb-faq__more">{isPreview ? <a {...all} href="#" tabIndex={-1} onClick={(event) => event.preventDefault()} /> : renderLink({ ...all, href: allHref })}</div> : null}
      </div>
    </section>
  );
}
