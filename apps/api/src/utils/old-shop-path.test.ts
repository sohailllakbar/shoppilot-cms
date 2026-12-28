import { describe, expect, it } from "vitest";
import { oldShopPath } from "./old-shop-path.js";

describe("links in the form of another platform", () => {
  it.each([
    ["/product/lawn-kurta", ["/products/lawn-kurta"]],
    ["/product/clothing/lawn-kurta", ["/products/lawn-kurta"]],
    ["/collections/summer/products/Lawn-Kurta", ["/products/lawn-kurta"]],
    ["/product-category/clothing/hoodies/page/2", ["/categories/hoodies", "/collections/hoodies"]],
    ["/collections/kurtas", ["/categories/kurtas"]],
    ["/collections/all", ["/products"]],
    ["/shop", ["/products"]],
    ["/shop/page/3", ["/products"]],
    ["/my-account/orders", ["/account"]],
    ["/account/login", ["/account"]],
    ["/blogs/news/How-To-Wash-Lawn", ["/journal/how-to-wash-lawn"]],
    ["/blog/how-to-wash-lawn", ["/journal/how-to-wash-lawn"]],
    ["/2024/05/how-to-wash-lawn", ["/journal/how-to-wash-lawn"]],
    ["/blogs/news", ["/journal"]],
    ["/policies/shipping-policy", ["/pages/shipping-policy", "/delivery"]]
  ])("%s", (path, paths) => {
    expect(oldShopPath(path).paths).toEqual(paths);
  });

  it("leaves everything else alone", () => {
    for (const path of ["/", "/product", "/products/x", "/categories/x", "/account", "/nothing/here", "/shop/eid", "//evil.com"]) expect(oldShopPath(path).paths).toEqual([]);
  });

  it("is only for good when nothing of ours can take the address later", () => {
    expect(oldShopPath("/product/x").isForGood).toBe(true);
    expect(oldShopPath("/collections/x").isForGood).toBe(false);
  });
});
