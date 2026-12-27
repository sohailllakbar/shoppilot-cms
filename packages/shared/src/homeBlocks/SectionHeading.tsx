/** The fonts of the store. The admin does not set them, so its previews use the same ones by name. */
export const textFont = "var(--font-text,'DM Sans Variable',ui-sans-serif,system-ui,sans-serif)";
export const headingFont =
  "font-family:var(--font-heading,'DM Sans Variable',ui-sans-serif,system-ui,sans-serif);font-weight:var(--heading-weight,600);letter-spacing:var(--heading-tracking,-.015em);text-transform:var(--heading-case,none)";

// Two classes in every rule: the admin colours all headings and paragraphs around its previews.
const css =
  `.hb-head{max-width:44rem;font-family:${textFont}}` +
  ".hb-head--center{margin-inline:auto;text-align:center}" +
  ".hb-head .hb-head__eyebrow{margin:0 0 8px;font-size:12px;line-height:1.4;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:inherit;opacity:.72}" +
  `.hb-head .hb-head__title{margin:0;${headingFont};font-size:clamp(26px,20.5px + 1.41cqi,38px);line-height:1.15;text-wrap:balance;overflow-wrap:break-word;color:inherit}` +
  ".hb-head .hb-head__text{margin:10px 0 0;font-size:15px;line-height:1.65;text-wrap:pretty;color:inherit;opacity:.8}";

export type SectionHeadingProps = { eyebrow?: string; title: string; description?: string; align?: "left" | "center" };

/** The heading of every home page section. The store and the admin's previews draw this one. */
export function SectionHeading({ eyebrow, title, description, align = "center" }: SectionHeadingProps) {
  return (
    <div className={`hb-head hb-head--${align}`}>
      <style>{css}</style>
      {eyebrow ? <p className="hb-head__eyebrow">{eyebrow}</p> : null}
      <h2 className="hb-head__title">{title}</h2>
      {description ? <p className="hb-head__text">{description}</p> : null}
    </div>
  );
}
