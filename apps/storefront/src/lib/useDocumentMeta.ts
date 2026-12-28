import { isRtl } from "@shoppilot/shared";
import { useEffect } from "react";
import { htmlLanguage, languageLinks, pageLanguage, withoutLanguage } from "./language";
import { loadSiteSettings, type SiteSettings } from "./storefront";

type PageMeta = { title?: string; description?: string; image?: string; noindex?: boolean };

// Neutral fallbacks used only until (or if) the store's own settings load. The real defaults come
// from the CMS (Settings → SEO), so a client's name never has to live in the code.
const fallback = { title: "Store", description: "" };

let site: SiteSettings = {};
let page: PageMeta | null = null;

const setMeta = (selector: string, attr: "name" | "property", key: string, value: string | undefined) => {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!value) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", value);
};

const absolute = (url: string | undefined) => {
  if (!url) return undefined;
  try {
    return new URL(url, window.location.origin).toString();
  } catch {
    return undefined;
  }
};

function apply() {
  const siteName = site.storeName?.trim() || site.metaTitle?.trim() || fallback.title;
  const siteTitle = site.metaTitle?.trim() || siteName;
  const description = page?.description?.trim() || site.metaDescription?.trim() || fallback.description;
  const title = page?.title ? `${page.title} | ${siteName}` : siteTitle;
  const image = absolute(page?.image || site.ogImage);

  document.title = title;
  setMeta('meta[name="description"]', "name", "description", description);
  setMeta('meta[property="og:title"]', "property", "og:title", title);
  setMeta('meta[property="og:description"]', "property", "og:description", description);
  setMeta('meta[property="og:site_name"]', "property", "og:site_name", siteName);
  setMeta('meta[property="og:type"]', "property", "og:type", "website");
  setMeta('meta[property="og:image"]', "property", "og:image", image);
  setMeta('meta[name="twitter:card"]', "name", "twitter:card", image ? "summary_large_image" : "summary");
  setMeta('meta[name="robots"]', "name", "robots", page?.noindex ? "noindex, nofollow" : undefined);

  // Canonical is the page without tracking parameters, so shared and campaign links count as one page.
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.rel = "canonical";
    document.head.appendChild(canonical);
  }
  canonical.href = `${window.location.origin}${window.location.pathname}`;
  setMeta('meta[property="og:url"]', "property", "og:url", canonical.href);

  const { code, prefix, other } = pageLanguage();
  document.documentElement.lang = htmlLanguage({ code, prefix }, site.language);
  document.documentElement.dir = isRtl() ? "rtl" : "ltr";
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((link) => link.remove());
  if (other && !page?.noindex) {
    for (const { language, href } of languageLinks(window.location.origin, withoutLanguage(window.location.pathname), { code, prefix, other })) {
      const link = Object.assign(document.createElement("link"), { rel: "alternate", href });
      link.hreflang = language;
      document.head.appendChild(link);
    }
  }

  // The store's logo doubles as the tab icon when no favicon has been supplied.
  const iconUrl = site.favicon || site.logo;
  if (iconUrl && !document.head.querySelector('link[rel~="icon"]')) {
    const icon = document.createElement("link");
    icon.rel = "icon";
    icon.href = iconUrl;
    document.head.appendChild(icon);
  }
}

/**
 * Keeps the tab title, description, social-preview tags, canonical URL and robots hint in step with
 * the current route. A browser-only SPA can't help crawlers that don't run JavaScript, but search
 * engines and link-preview bots that do will read these. Leaving a page clears its overrides.
 */
export function useDocumentMeta(meta: PageMeta) {
  const { title, description, image, noindex } = meta;
  useEffect(() => {
    page = { title, description, image, noindex };
    apply();
    return () => {
      page = null;
      apply();
    };
  }, [title, description, image, noindex]);
}

/** Mounted once in the storefront layout: loads the store's SEO defaults and applies them. */
export function useSiteMeta() {
  useEffect(() => {
    let alive = true;
    void loadSiteSettings().then((settings) => {
      if (!alive) return;
      site = settings;
      apply();
    });
    return () => {
      alive = false;
    };
  }, []);
}
