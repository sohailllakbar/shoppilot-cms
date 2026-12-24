// @vitest-environment node
// The API has no React of its own (and shouldn't gain one just for this), so the test borrows the
// copies the workspace already has installed. pnpm links both to one store path, so there is a
// single React instance and the shared components' hooks work.
import { createElement } from "../../../../packages/shared/node_modules/react";
import { renderToStaticMarkup } from "../../../admin/node_modules/react-dom/server";
import { describe, expect, it } from "vitest";
import { PromoBanner } from "../../../../packages/shared/src/promoBanner/PromoBanner";
import { createDefaultSliderConfig, createSliderSlide } from "../../../../packages/shared/src/heroSlider/defaults";
import { SliderHero } from "../../../../packages/shared/src/heroSlider/SliderHero";

const img = (url: string) => ({ url, width: 1920, height: 840 });

describe("shared hero components render", () => {
  it("SliderHero renders every shown slide with accessible carousel markup, and skips hidden ones", () => {
    const config = createDefaultSliderConfig();
    config.slides[0]!.images.desktop = img("https://res.cloudinary.com/demo/image/upload/v1/a.jpg");
    config.slides[0]!.altText = "Winter sale";
    config.slides[0]!.link = { type: "custom", value: "/sale", label: "Sale" };
    const second = createSliderSlide("slide-2");
    second.images.desktop = img("https://res.cloudinary.com/demo/image/upload/v1/b.jpg");
    const hidden = createSliderSlide("slide-3");
    hidden.images.desktop = img("https://res.cloudinary.com/demo/image/upload/v1/c.jpg");
    hidden.active = false;
    config.slides.push(second, hidden);

    const html = renderToStaticMarkup(createElement(SliderHero, { config }));
    expect(html).toContain('aria-roledescription="carousel"');
    expect(html.match(/aria-roledescription="slide"/g)).toHaveLength(2);
    expect(html).toContain('href="/sale"');
    expect(html).toContain('aria-label="Previous slide"');
    expect(html).toContain("Winter sale");
    expect(html).not.toContain("c.jpg");
  });

  it("SliderHero renders nothing without a picture, and no controls for a single slide", () => {
    expect(renderToStaticMarkup(createElement(SliderHero, { config: createDefaultSliderConfig() }))).toBe("");
    const config = createDefaultSliderConfig();
    config.slides[0]!.images.desktop = img("https://example.com/a.jpg");
    const html = renderToStaticMarkup(createElement(SliderHero, { config }));
    expect(html).not.toContain("Previous slide");
  });

  it("SliderHero uses the stacked markup for fade and zoom", () => {
    const config = createDefaultSliderConfig();
    config.transition = "fade";
    config.slides[0]!.images.desktop = img("https://example.com/a.jpg");
    expect(renderToStaticMarkup(createElement(SliderHero, { config }))).toContain("sld__stack");
  });

  it("PromoBanner serves a phone-only image through <picture>, with resized sources", () => {
    const html = renderToStaticMarkup(
      createElement(PromoBanner, {
        image: "https://res.cloudinary.com/demo/image/upload/v1/wide.jpg",
        mobileImage: "https://res.cloudinary.com/demo/image/upload/v1/tall.jpg",
        headline: "Winter sale",
        primaryText: "Shop now",
        primaryLink: "/sale",
        textPosition: "right"
      })
    );
    expect(html).toContain("<picture");
    expect(html).toContain('media="(max-width: 767px)"');
    expect(html).toContain("tall.jpg");
    expect(html).toContain("f_auto,q_auto");
    expect(html).toContain("<h2");
    expect(html).toContain('href="/sale"');
    expect(html).toContain("justify-content:flex-end");
  });

  it("PromoBanner needs an image unless it is the minimal layout, and image-only has no heading", () => {
    expect(renderToStaticMarkup(createElement(PromoBanner, { headline: "Hello" }))).toBe("");
    expect(renderToStaticMarkup(createElement(PromoBanner, { layout: "minimal", headline: "Free shipping" }))).toContain("Free shipping");
    const imageOnly = renderToStaticMarkup(createElement(PromoBanner, { image: "https://example.com/a.jpg", imageOnly: true, headline: "Sale", primaryLink: "/sale" }));
    expect(imageOnly).not.toContain("<h2");
    expect(imageOnly).toContain("pb__cover");
  });
});
