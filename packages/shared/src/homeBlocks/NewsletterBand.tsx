import type { ReactNode } from "react";
import { lineColour, pageColour, softColour, textFont } from "./blockLook";
import { SectionHeading } from "./SectionHeading";

/** The newsletter section of the home page. The store puts its real form in; the admin's preview a picture of it. */
export type NewsletterBandProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  /** A small extra reason, such as "10% off your first order". */
  incentive?: string;
  privacy?: string;
  layout?: "editorial" | "split" | "minimal";
  tone?: "dark" | "light" | "soft";
  form: ReactNode;
};

const css =
  ".hb-host{container-type:inline-size;container-name:hb;display:block}" +
  ".hb-host *{box-sizing:border-box}" +
  `.hb-news{padding:48px 16px;font-family:${textFont};background:#17181c;color:#fff}` +
  `.hb-news--soft{background:${softColour};color:#17181c}.hb-news--light{background:${pageColour};color:#17181c;border-top:1px solid ${lineColour}}` +
  ".hb-news__in{max-width:36rem;margin-inline:auto;text-align:center}" +
  ".hb-news__form{margin-top:24px}" +
  ".hb-host .hb-news__more{margin:14px 0 0;font-size:14px;font-weight:600;line-height:1.5;color:inherit}" +
  ".hb-host .hb-news__small{margin:12px 0 0;font-size:13px;line-height:1.5;color:inherit;opacity:.8}" +
  "@container hb (width >= 640px){.hb-news{padding:64px 24px}.hb-news--minimal{padding-block:44px}}" +
  "@container hb (width >= 1024px){.hb-news{padding:80px 32px}.hb-news--minimal{padding-block:52px}}" +
  "@container hb (width >= 768px){.hb-news--split .hb-news__in{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:56px;max-width:1160px;text-align:start}.hb-news--split .hb-news__form{margin-top:0}}";

export function NewsletterBand({ eyebrow, title, description, incentive, privacy, layout = "editorial", tone = "dark", form }: NewsletterBandProps) {
  const isMinimal = layout === "minimal";
  return (
    <section className="hb-host" aria-label={title}>
      <style>{css}</style>
      <div className={`hb-news hb-news--${tone} hb-news--${layout}`}>
        <div className="hb-news__in">
          <div>
            <SectionHeading eyebrow={isMinimal ? undefined : eyebrow} title={title} description={description} align={layout === "split" ? "left" : "center"} />
            {incentive && !isMinimal ? <p className="hb-news__more">{incentive}</p> : null}
          </div>
          <div className="hb-news__form">
            {form}
            {privacy ? <p className="hb-news__small">{privacy}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}
