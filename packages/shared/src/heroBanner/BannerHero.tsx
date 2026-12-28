import { t } from "../words";
import { useMemo } from "react";
import type { ReactNode } from "react";
import { hrefForLink, isExternalHref } from "../heroCore/links";
import { PictureSet, defaultRenderLink, type HeroLinkRenderProps } from "../heroCore/react";
import type { HeroDevice } from "../heroCore/types";
import { buildBannerCss, safeBannerScope } from "./css";
import type { BannerConfig } from "./types";

/**
 * The Full Banner hero, as markup.
 *
 * The admin preview and the public storefront render this exact component from
 * the same config with the same generated stylesheet, so there is no second
 * implementation to drift. The host supplies only how a link is drawn
 * (`renderLink`, so the storefront can use its router) and, in the editor,
 * which device to preview.
 */

export type BannerHeroProps = {
  config: BannerConfig;
  /** Editor only: shows that device's artwork and turns the link into an inert anchor. */
  previewDevice?: HeroDevice;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
  /** Distinguishes stylesheets if two heroes ever share a page. */
  scopeKey?: string;
};

export function BannerHero({ config, previewDevice, renderLink = defaultRenderLink, scopeKey = "main" }: BannerHeroProps) {
  const scope = safeBannerScope(scopeKey);
  const css = useMemo(() => buildBannerCss(config, scopeKey), [config, scopeKey]);

  if (!config.images.desktop) return null;

  const editor = previewDevice !== undefined;
  const href = editor ? null : hrefForLink(config.link);
  const alt = config.altText.trim();

  const picture = (
    <PictureSet images={config.images} previewDevice={previewDevice} altText={alt} imgClassName="ban__img" sizes="100vw" baseWidth={1920} eager />
  );

  const external = href ? isExternalHref(href) : false;
  const newTab = Boolean(href) && (config.newTab || (external && /^https?:/i.test(href ?? "") && config.newTab));

  return (
    <section
      id={config.advanced.anchorId || undefined}
      className={`ban-host ${scope}${config.advanced.className ? ` ${config.advanced.className}` : ""}`}
      aria-label={config.advanced.ariaLabel || (alt ? undefined : t("Promotion"))}
    >
      <style>{css}</style>
      <div className="ban">
        {href
          ? renderLink({
              href,
              className: "ban__frame",
              target: newTab ? "_blank" : undefined,
              rel: newTab ? "noopener noreferrer" : undefined,
              "aria-label": alt || config.advanced.ariaLabel || t("Open promotion"),
              children: picture
            })
          : <div className="ban__frame">{picture}</div>}
      </div>
    </section>
  );
}
