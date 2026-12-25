import { describe, expect, it } from "vitest";
import { splitInfoBlocks } from "../../../../packages/shared/src/productView";
import { readLookPoints, readLookRatio } from "../../../../packages/shared/src/shopLook";
import { readShopVideo } from "../../../../packages/shared/src/shopVideo";

describe("a video link an owner copied", () => {
  const youtube = "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=1&playsinline=1&rel=0";

  it.each([
    ["https://www.youtube.com/watch?v=abcdefghijk&t=3s", youtube],
    ["https://youtube.com/shorts/abcdefghijk?si=share", youtube],
    ["https://youtu.be/abcdefghijk?si=share", youtube],
    ["https://m.youtube.com/watch?v=abcdefghijk", youtube],
    ["https://www.tiktok.com/@shop.pk/video/7312345678901234567?lang=en", "https://www.tiktok.com/player/v1/7312345678901234567?autoplay=1&rel=0"],
    ["https://www.instagram.com/reel/Cabc_12-3xy/?igsh=abc", "https://www.instagram.com/reel/Cabc_12-3xy/embed/"],
    ["https://www.instagram.com/shop.pk/reel/Cabc_12-3xy/", "https://www.instagram.com/reel/Cabc_12-3xy/embed/"]
  ])("plays %s", (link, src) => {
    expect(readShopVideo(link)).toMatchObject({ kind: "player", src });
  });

  it("plays a video file", () => {
    expect(readShopVideo(" https://cdn.shop.test/lawn.mp4 ")).toEqual({ kind: "file", src: "https://cdn.shop.test/lawn.mp4", site: "" });
  });

  it.each([
    "",
    "lawn video",
    "http://cdn.shop.test/lawn.mp4",
    "javascript:alert(1)",
    "https://www.youtube.com/@shop",
    "https://www.youtube.com/watch?v=short",
    "https://vm.tiktok.com/ZMabc/",
    "https://www.tiktok.com/@shop.pk",
    "https://www.instagram.com/shop.pk/",
    "https://youtube.com.evil.test/watch?v=abcdefghijk",
    "https://evil.test/embed/abcdefghijk"
  ])("does not take %j", (link) => {
    expect(readShopVideo(link)).toBeNull();
  });
});

describe("the dots on a look", () => {
  it("keeps every product that still exists once, and inside the photo", () => {
    const points = [{ product: "a", x: 20, y: 130 }, { product: "a", x: 1, y: 1 }, { product: "gone", x: 1, y: 1 }, { product: "b" }, null, "x"];
    expect(readLookPoints(points, ["a", "b"])).toEqual([{ product: "a", x: 20, y: 100 }, { product: "b", x: 50, y: 50 }]);
    expect(readLookPoints("broken", ["a"])).toEqual([]);
  });

  it("knows the shape of the photo, also when nobody measured it", () => {
    expect([readLookRatio(0.75), readLookRatio(undefined), readLookRatio(Number.NaN), readLookRatio(50)]).toEqual([0.75, 0.8, 0.8, 3]);
  });
});

describe("the facts of a product", () => {
  const blocks = ["productLabel", "title", "category", "price", "sku", "discountBadge", "wishlist"].map((id) => ({ id, customLabel: id === "productLabel" ? "Product detail" : "" }));

  it("puts only what a shopper needs above the sizes, in the owner's order", () => {
    const { above, below } = splitInfoBlocks(blocks);
    expect(above.map((block) => block.id)).toEqual(["title", "price", "discountBadge"]);
    expect(below.map((block) => block.id)).toEqual(["category", "sku", "wishlist"]);
  });

  it("shows the words above the name when the owner wrote their own", () => {
    expect(splitInfoBlocks([{ id: "productLabel", customLabel: "New season" }]).above).toHaveLength(1);
  });
});
