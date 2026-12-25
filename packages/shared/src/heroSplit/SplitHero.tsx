import { useMemo, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import { HeroCountdown } from "../heroCore/HeroCountdown";
import { hrefForLink } from "../heroCore/links";
import {
  HeroButtonLink,
  PerDevice,
  PictureSet,
  defaultRenderLink,
  useMeasuredOffset,
  type HeroLinkRenderProps,
  type PerDeviceKeys
} from "../heroCore/react";
import type { HeroButton, HeroCopy, HeroDevice } from "../heroCore/types";
import { resolveWordsCopy } from "./copy";
import { buildSplitCss, safeSplitScope } from "./css";
import { splitPanelFraction } from "./options";
import { rowValues } from "./panels";
import type { SplitConfig, SplitPhotoPanel, SplitWordsPanel } from "./types";

/**
 * The Split hero, as markup.
 *
 * The admin preview and the public storefront both render this exact component
 * from the same config, with the same generated stylesheet — there is no second
 * implementation to drift. The only things the host application supplies are how
 * a link is drawn (`renderLink`, so the storefront can use its router) and, in
 * the editor, which device to preview.
 */

export type SplitHeroProps = {
  config: SplitConfig;
  /**
   * Editor only. Chooses which device's photo to show (a browser can't evaluate
   * `<picture>` media queries against a simulated phone width) and turns links
   * into inert anchors.
   */
  previewDevice?: HeroDevice;
  /** Height of the (virtual) viewport, for the "Full screen" height. Defaults to the real one. */
  viewportHeight?: number;
  /**
   * Space above the hero that "Full screen" subtracts from the viewport. Leave it
   * out on the real site: the hero then measures where it actually starts and
   * keeps measuring as the page above it changes. The editor passes a number for
   * its stand-in header.
   */
  headerOffset?: number;
  renderLink?: (props: HeroLinkRenderProps) => ReactNode;
  /** Distinguishes stylesheets if two heroes ever share a page. */
  scopeKey?: string;
};

function PhotoPanelView({
  panel,
  previewDevice,
  sizes,
  eager
}: {
  panel: SplitPhotoPanel;
  previewDevice?: HeroDevice;
  sizes: string;
  eager: boolean;
}) {
  return (
    <div className="spl__panel spl__panel--photo" data-panel={panel.id}>
      <PictureSet images={panel.images} previewDevice={previewDevice} altText={panel.altText} imgClassName={panel.look.kenBurns ? "spl__img spl__img--zoom" : "spl__img"} sizes={sizes} baseWidth={1440} eager={eager} />
    </div>
  );
}

function WordsPanelView({
  panel,
  headingTag: Heading,
  editor,
  renderLink
}: {
  panel: SplitWordsPanel;
  headingTag: "h1" | "h2" | "h3";
  editor: boolean;
  renderLink: (props: HeroLinkRenderProps) => ReactNode;
}) {
  const { content, buttons } = panel;

  // The words each device shows. They are usually identical; when they are not,
  // `PerDevice` renders every version and the stylesheet shows one.
  const copies = useMemo(() => [resolveWordsCopy(panel, "desktop"), resolveWordsCopy(panel, "tablet"), resolveWordsCopy(panel, "mobile")] as const, [panel]);

  const titleKey = (copy: HeroCopy) => `${copy.heading.trim()}\u0000${copy.highlight.trim()}`;
  const titleKeys: PerDeviceKeys = [titleKey(copies[0]), titleKey(copies[1]), titleKey(copies[2])];
  const descriptionKeys: PerDeviceKeys = [copies[0].description.trim(), copies[1].description.trim(), copies[2].description.trim()];
  const labelKeys = (key: "primaryLabel" | "secondaryLabel"): PerDeviceKeys => [copies[0][key].trim(), copies[1][key].trim(), copies[2][key].trim()];
  const hasTitle = copies.some((copy) => copy.heading.trim() || copy.highlight.trim());
  const hasDescription = copies.some((copy) => copy.description.trim());
  const hasButton = (button: HeroButton) => Boolean(hrefForLink(button.link) && button.label.trim());
  const showButtons = hasButton(buttons.primary) || hasButton(buttons.secondary);
  const badgeText = panel.promo.badge.enabled ? panel.promo.badge.text.trim() : "";
  const trustItems = panel.promo.trust.enabled ? panel.promo.trust.items.filter((item) => item.trim()) : [];

  return (
    <div className="spl__panel spl__panel--words" data-panel={panel.id}>
      <div className="spl__content">
        {badgeText ? <span className="spl__badge">{badgeText}</span> : null}
        {content.eyebrow.trim() ? <p className="spl__eyebrow">{content.eyebrow}</p> : null}
        {hasTitle ? (
          <Heading className="spl__heading">
            <PerDevice keys={titleKeys} prefix="spl">
              {(index) => {
                const heading = copies[index].heading.trim();
                const highlight = copies[index].highlight.trim();
                return (
                  <>
                    {heading}
                    {highlight ? (
                      <>
                        {content.highlightPlacement === "inline" && heading ? " " : null}
                        <span className="spl__hl">{highlight}</span>
                      </>
                    ) : null}
                  </>
                );
              }}
            </PerDevice>
          </Heading>
        ) : null}
        {hasDescription ? (
          <p className="spl__desc">
            <PerDevice keys={descriptionKeys} prefix="spl">
              {(index) => copies[index].description.trim()}
            </PerDevice>
          </p>
        ) : null}
        <HeroCountdown countdown={panel.promo.countdown} prefix="spl" />
        {showButtons ? (
          <div className="spl__buttons">
            <HeroButtonLink button={buttons.primary} labels={labelKeys("primaryLabel")} variant="primary" prefix="spl" editor={editor} renderLink={renderLink} />
            <HeroButtonLink button={buttons.secondary} labels={labelKeys("secondaryLabel")} variant="secondary" prefix="spl" editor={editor} renderLink={renderLink} />
          </div>
        ) : null}
        {trustItems.length ? (
          <ul className="spl__trust">
            {trustItems.map((item, index) => (
              <li key={`${index}-${item}`}>{item}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

export function SplitHero({ config, previewDevice, viewportHeight, headerOffset, renderLink = defaultRenderLink, scopeKey = "main" }: SplitHeroProps) {
  const editor = previewDevice !== undefined;
  const scope = safeSplitScope(scopeKey);
  // A closing style tag can't be produced by the builder (every value is
  // reduced to a closed grammar first), but the stylesheet is injected as
  // text, so the sequence is neutralised regardless.
  const css = useMemo(() => buildSplitCss(config, scopeKey).replace(/<\/(style)/gi, "<\\/$1"), [config, scopeKey]);

  const hostRef = useRef<HTMLDivElement>(null);
  const measuredOffset = useMeasuredOffset(hostRef, { enabled: !editor && headerOffset === undefined, cssVar: "--spl-offset", frameSelector: ".spl__row" });

  const { advanced } = config;
  const desktopRatio = rowValues(config, "desktop").ratio;
  const firstPhotoId = config.panels.find((panel) => panel.kind === "photo")?.id;

  const hostStyle = {
    "--spl-offset": `${measuredOffset ?? headerOffset ?? 88}px`,
    ...(viewportHeight ? { "--spl-vh": `${viewportHeight}px` } : {})
  } as CSSProperties;

  return (
    <div ref={hostRef} className={`spl-host ${scope}`} style={hostStyle}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <section
        id={advanced.anchorId || undefined}
        className={`spl${advanced.className ? ` ${advanced.className}` : ""}`}
        aria-label={advanced.ariaLabel || undefined}
        data-spl-layout="split"
      >
        <div className="spl__row">
          {config.panels.map((panel, index) => {
            if (panel.kind === "words") {
              return <WordsPanelView key={panel.id} panel={panel} headingTag={advanced.headingTag} editor={editor} renderLink={renderLink} />;
            }
            // Side by side the photo takes its share of the row; stacked it is full width.
            const share = Math.round(splitPanelFraction(desktopRatio, config.panels.length, index) * 100);
            return (
              <PhotoPanelView
                key={panel.id}
                panel={panel}
                previewDevice={previewDevice}
                sizes={`(min-width: 768px) ${share}vw, 100vw`}
                eager={panel.id === firstPhotoId}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
