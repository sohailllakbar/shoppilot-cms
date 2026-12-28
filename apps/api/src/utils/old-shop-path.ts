const moved = (paths: string[], isForGood = true) => ({ paths, isForGood });

/**
 * Shops that came from another platform have links on Google, WhatsApp and Instagram in the form of that
 * platform. These are the pages of ours that such an address can mean, the best one first. Only the form
 * is known here: whether the page exists is for the caller to find out.
 */
export const oldShopPath = (path: string): { paths: string[]; isForGood: boolean } => {
  const parts = path.toLowerCase().split("/").filter(Boolean);
  // ".../page/2" of a long list.
  if (parts.length > 2 && parts.at(-2) === "page" && /^\d+$/.test(parts.at(-1)!)) parts.splice(-2);
  const [section, name] = parts;
  const last = parts.at(-1)!;

  if (section === "product" && name) return moved([`/products/${last}`]);
  if (section === "collections" && parts[2] === "products" && parts[3]) return moved([`/products/${parts[3]}`]);
  if (section === "product-category" && name) return moved([`/categories/${last}`, `/collections/${last}`]);
  if (section === "collections" && name === "all" && parts.length === 2) return moved(["/products"], false);
  // The owner may still make a collection of this name.
  if (section === "collections" && parts.length === 2) return moved([`/categories/${name}`], false);
  if (section === "product-tag" && name) return moved(["/products"], false);
  if (section === "shop" && parts.length === 1) return moved(["/products"], false);
  if (section === "my-account" || (section === "account" && name)) return moved(["/account"], false);
  if (section === "policies" && name) return moved([`/pages/${name}`, ...(name === "shipping-policy" ? ["/delivery"] : [])], false);
  // ".../blogs/news/how-to-wash-lawn", "/blog/how-to-wash-lawn" or "/2024/05/how-to-wash-lawn".
  if ((section === "blogs" && parts.length === 3) || (section === "blog" && name) || (/^(?:19|20)\d\d$/.test(section ?? "") && parts.length > 2)) return moved([`/journal/${last}`]);
  if (section === "blogs") return moved(["/journal"], false);
  return moved([]);
};
