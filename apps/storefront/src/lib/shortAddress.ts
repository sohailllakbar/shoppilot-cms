import { redirect } from "react-router-dom";
import { withoutLanguage } from "./language";
import { loadStorefrontApi } from "./storefront";

/** Keeps what was behind the "?", such as the name of a campaign. */
export const withQuery = (path: string, query = "") => (query ? `${path}${path.includes("?") ? "&" : "?"}${query}` : path);

/** The API knows where a short address leads, so the store's web server and search engines get the same answer. */
export async function shortAddressLoader({ request }: { request: Request }) {
  const { pathname, search } = new URL(request.url);
  const { page } = await loadStorefrontApi<{ page: { movedTo?: string } | null }>(`/api/seo/page?path=${encodeURIComponent(withoutLanguage(pathname))}`, { page: null });
  if (page?.movedTo) return redirect(withQuery(page.movedTo, search.slice(1)));
  throw new Response("Not Found", { status: 404 });
}
