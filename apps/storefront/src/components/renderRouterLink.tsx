import type { HeroLinkRenderProps } from "@shoppilot/shared/react";
import { Link } from "react-router-dom";

/** Links of the shared sections: pages of this store open without a reload, other addresses as usual. */
export const renderRouterLink = ({ href, children, ...rest }: HeroLinkRenderProps) =>
  href.startsWith("/") && !href.startsWith("//") ? (
    <Link to={href} {...rest}>
      {children}
    </Link>
  ) : (
    <a href={href} {...rest}>
      {children}
    </a>
  );
