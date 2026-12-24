import type { ReactNode } from "react";
import { hrefForLink, isExternalHref } from "../links";
import type { HeroButton } from "../types";
import { HeroIcon } from "./icons";
import { PerDevice, type PerDeviceKeys } from "./perDevice";
import type { HeroLinkRenderProps } from "./link";

/**
 * One hero button. It draws nothing unless it has both a label and a link that
 * resolves to something safe, so a half-finished button never reaches the page.
 * `prefix` is the style's class prefix: the button gets `<prefix>__btn` and
 * `<prefix>__btn--primary|secondary`, which `buttonCss` (heroCore/css) styles.
 */
export function HeroButtonLink({
  button,
  labels,
  variant,
  prefix,
  editor,
  renderLink
}: {
  button: HeroButton;
  /** The button text each device shows (desktop, tablet, mobile). */
  labels: PerDeviceKeys;
  variant: "primary" | "secondary";
  prefix: string;
  editor: boolean;
  renderLink: (props: HeroLinkRenderProps) => ReactNode;
}) {
  const href = hrefForLink(button.link);
  const label = button.label.trim();
  if (!href || !label) return null;

  const external = isExternalHref(href);
  const opensNewTab = button.newTab && !href.startsWith("#") && !/^(mailto|tel):/i.test(href);
  const className = `${prefix}__btn ${prefix}__btn--${variant}`;
  const content = (
    <>
      {button.icon !== "none" && button.iconPosition === "left" ? <HeroIcon name={button.icon} /> : null}
      <span>
        <PerDevice keys={labels} prefix={prefix}>
          {(index) => labels[index]}
        </PerDevice>
      </span>
      {button.icon !== "none" && button.iconPosition === "right" ? <HeroIcon name={button.icon} /> : null}
    </>
  );

  if (editor) {
    return (
      <a href={href} className={className} onClick={(event) => event.preventDefault()}>
        {content}
      </a>
    );
  }

  return renderLink({
    href,
    className,
    target: opensNewTab ? "_blank" : undefined,
    rel: opensNewTab || external ? "noopener noreferrer" : undefined,
    children: content
  });
}
