import { useEffect } from "react";

const defaultTitle = "SilkSlich Fashion Store";
const defaultDescription = "Shop curated fashion collections for women, men, kids, shoes, bags, and accessories.";

/**
 * Best-effort replacement for Next's `generateMetadata`. There's no server
 * rendering this SPA anymore, so this can't help crawlers that don't run JS —
 * it only keeps the browser tab title and the description meta tag (read by
 * link-preview bots that do execute JS, and by the user's own tabs) in sync
 * with the current route. Resets to the site default on unmount so leaving a
 * product/category page doesn't leave stale metadata behind.
 */
export function useDocumentMeta({ title, description }: { title?: string; description?: string }) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title ? `${title} | ${defaultTitle}` : defaultTitle;

    const descriptionTag = document.querySelector('meta[name="description"]');
    const previousDescription = descriptionTag?.getAttribute("content") ?? defaultDescription;
    if (descriptionTag) {
      descriptionTag.setAttribute("content", description || defaultDescription);
    }

    return () => {
      document.title = previousTitle;
      if (descriptionTag) {
        descriptionTag.setAttribute("content", previousDescription);
      }
    };
  }, [title, description]);
}
