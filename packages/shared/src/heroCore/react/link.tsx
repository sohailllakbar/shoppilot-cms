import type { ReactNode } from "react";

/**
 * How a link is drawn is the host application's business: the storefront uses
 * its router so internal links don't reload the page, the editor preview draws
 * inert anchors. A hero hands the host these props and renders what comes back.
 */
export type HeroLinkRenderProps = {
  href: string;
  className: string;
  target?: string;
  rel?: string;
  "aria-label"?: string;
  tabIndex?: number;
  children: ReactNode;
};

export const defaultRenderLink = ({ children, ...rest }: HeroLinkRenderProps) => <a {...rest}>{children}</a>;
