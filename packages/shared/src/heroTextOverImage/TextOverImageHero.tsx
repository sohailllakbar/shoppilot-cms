import { t } from "../words";
import { useMemo, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  HeroButtonLink,
  PerDevice,
  PictureSet,
  defaultRenderLink,
  useMeasuredOffset,
  type HeroLinkRenderProps,
  type PerDeviceKeys
} from "../heroCore/react";
import { resolveDeviceCopy } from "./copy";
import { HeroCountdown } from "./HeroCountdown";
import { HeroVideoButton, HeroVideoLayer, useHeroVideo } from "./HeroVideoLayer";
import { buildHeroCss, safeScope } from "./css";
import { hrefForLink } from "./links";
import type { HeroButton, HeroCopy, HeroDevice, TextOverImageConfig } from "./types";

/**
 * The Text Over Image hero, as markup.
 *
 * The admin preview and the public storefront both render this exact component
 * from the same config, with the same generated stylesheet — there is no
 * second implementation to drift. The only things the host application
 * supplies are how a link is drawn (`renderLink`, so the storefront can use its
 * router) and, in the editor, which device to preview.
 */

export type { HeroLinkRenderProps };

export type TextOverImageHeroProps = {
  config: TextOverImageConfig;
  /**
   * Editor only. Chooses which device's photo to show (a browser can't
   * evaluate `<picture>` media queries against a simulated phone width) and
   * turns links into inert anchors.
   */
  previewDevice?: HeroDevice;
  /** Height of the (virtual) viewport, for the "Full screen" preset. Defaults to the real one. */
  viewportHeight?: number;
  /**
   * Space above the hero that "Full screen" subtracts from the viewport. Leave
   * it out on the real site: the hero then measures how far down the page it
   * actually starts (header, announcement bar and anything else above it) and
   * keeps measuring as those change. The editor passes a number for its
   * stand-in header, since there is nothing real above the preview.
   */
  headerOffset?: number;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
  /** Distinguishes stylesheets if two heroes ever share a page. */
  scopeKey?: string;
  /** Bump to restart the entrance animation (editor "replay"). */
  replayKey?: number;
};

export function TextOverImageHero({
  config,
  previewDevice,
  viewportHeight,
  headerOffset,
  renderLink = defaultRenderLink,
  scopeKey = "main",
  replayKey = 0
}: TextOverImageHeroProps) {
  const editor = previewDevice !== undefined;
  const scope = safeScope(scopeKey);
  // A closing style tag can't be produced by the builder (every value is
  // reduced to a closed grammar first), but the stylesheet is injected as
  // text, so the sequence is neutralised regardless.
  const css = useMemo(() => buildHeroCss(config, scopeKey).replace(/<\/(style)/gi, "<\\/$1"), [config, scopeKey]);

  const hostRef = useRef<HTMLDivElement>(null);
  const measuredOffset = useMeasuredOffset(hostRef, { enabled: !editor && headerOffset === undefined, cssVar: "--toi-offset", frameSelector: ".toi__frame" });

  const videoController = useHeroVideo(config.background.video, hostRef, previewDevice);
  const { content, advanced } = config;
  const Heading = advanced.headingTag;

  // The words each device shows. They are usually identical; when they are not,
  // `PerDevice` renders every version and the stylesheet shows one.
  const copies = useMemo(
    () => [resolveDeviceCopy(config, "desktop"), resolveDeviceCopy(config, "tablet"), resolveDeviceCopy(config, "mobile")] as const,
    [config]
  );
  const titleKey = (copy: HeroCopy) => `${copy.heading.trim()}\u0000${copy.highlight.trim()}`;
  const titleKeys: PerDeviceKeys = [titleKey(copies[0]), titleKey(copies[1]), titleKey(copies[2])];
  const descriptionKeys: PerDeviceKeys = [copies[0].description.trim(), copies[1].description.trim(), copies[2].description.trim()];
  const labelKeys = (key: "primaryLabel" | "secondaryLabel"): PerDeviceKeys => [copies[0][key].trim(), copies[1][key].trim(), copies[2][key].trim()];
  const hasTitle = copies.some((copy) => copy.heading.trim() || copy.highlight.trim());
  const hasDescription = copies.some((copy) => copy.description.trim());

  const hostStyle = {
    "--toi-offset": `${measuredOffset ?? headerOffset ?? 88}px`,
    ...(viewportHeight ? { "--toi-vh": `${viewportHeight}px` } : {})
  } as CSSProperties;

  const contentClass = "toi__content";
  const hasButton = (button: HeroButton) => Boolean(hrefForLink(button.link) && button.label.trim());
  const { promo } = config;
  const badgeText = promo.badge.enabled ? promo.badge.text.trim() : "";
  const trustItems = promo.trust.enabled ? promo.trust.items.filter((item) => item.trim()) : [];
  const heroHref = !editor ? hrefForLink(promo.heroLink) : null;
  const showButtons = hasButton(config.buttons.primary) || hasButton(config.buttons.secondary);

  return (
    <div ref={hostRef} className={`toi-host ${scope}`} style={hostStyle}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <section
        id={advanced.anchorId || undefined}
        className={`toi${heroHref ? " toi--linked" : ""}${advanced.className ? ` ${advanced.className}` : ""}`}
        aria-label={advanced.ariaLabel || undefined}
        data-toi-layout="text_over_image"
      >
        <div className="toi__frame">
          <div className="toi__media" key={`media-${replayKey}`}>
            <PictureSet images={config.background.images} previewDevice={previewDevice} altText={config.background.altText} imgClassName="toi__img" />
            {config.background.video ? (
              <HeroVideoLayer video={config.background.video} controller={videoController} poster={config.background.images.desktop?.url} />
            ) : null}
          </div>
          <div className="toi__overlay" aria-hidden="true" />
          <HeroVideoButton controller={videoController} />
          <div className="toi__ratio" aria-hidden="true" />
          {heroHref
            ? renderLink({
                href: heroHref,
                className: "toi__herolink",
                target: promo.heroLink.type === "custom" ? "_blank" : undefined,
                rel: promo.heroLink.type === "custom" ? "noopener noreferrer" : undefined,
                "aria-label": promo.heroLink.label.trim() || content.heading.trim() || t("Shop now"),
                children: null
              })
            : null}
          {badgeText && promo.badge.placement !== "above_label" ? (
            <span className={`toi__badge toi__badge--corner toi__badge--${promo.badge.placement}`}>{badgeText}</span>
          ) : null}
          <div className="toi__inner">
            <div className={contentClass} key={`content-${replayKey}`}>
              {badgeText && promo.badge.placement === "above_label" ? <span className="toi__badge">{badgeText}</span> : null}
              {content.eyebrow.trim() ? <p className="toi__eyebrow">{content.eyebrow}</p> : null}
              {hasTitle ? (
                <Heading className="toi__heading">
                  <PerDevice keys={titleKeys} prefix="toi">
                    {(index) => {
                      const heading = copies[index].heading.trim();
                      const highlight = copies[index].highlight.trim();
                      return (
                        <>
                          {heading}
                          {highlight ? (
                            <>
                              {content.highlightPlacement === "inline" && heading ? " " : null}
                              <span className="toi__hl">{highlight}</span>
                            </>
                          ) : null}
                        </>
                      );
                    }}
                  </PerDevice>
                </Heading>
              ) : null}
              {hasDescription ? (
                <p className="toi__desc">
                  <PerDevice keys={descriptionKeys} prefix="toi">
                    {(index) => copies[index].description.trim()}
                  </PerDevice>
                </p>
              ) : null}
              <HeroCountdown countdown={promo.countdown} />
              {showButtons ? (
                <div className="toi__buttons">
                  <HeroButtonLink button={config.buttons.primary} labels={labelKeys("primaryLabel")} variant="primary" prefix="toi" editor={editor} renderLink={renderLink} />
                  <HeroButtonLink button={config.buttons.secondary} labels={labelKeys("secondaryLabel")} variant="secondary" prefix="toi" editor={editor} renderLink={renderLink} />
                </div>
              ) : null}
              {trustItems.length ? (
                <ul className="toi__trust">
                  {trustItems.map((item, index) => (
                    <li key={`${index}-${item}`}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
