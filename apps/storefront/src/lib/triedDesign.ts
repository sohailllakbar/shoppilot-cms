import type { PublicHero } from "../components/HeroSection";
import type { PageSection, Question } from "../pages/home/loader";
import { isInWindow, wearForNow } from "./look";
import type { NavigationItem } from "./navigation";
import { fetchStorefrontApi, keepAnswers, requestStorefrontApi, type Category, type Collection, type Product, type SiteSettings } from "./storefront";

type MenuLink = Pick<NavigationItem, "label" | "linkType" | "linkValue"> & { location: "header" | "footer" };
export type TriedDesign = {
  dress: { storeType: string; storeLook: string; primaryColor: string; secondaryColor: string };
  hero: PublicHero;
  sections: PageSection[];
  menu: MenuLink[];
  /** Null when the shop's own questions stay. */
  questions: Question[] | null;
  /** The samples, when the whole sample shop is looked at. */
  shop: { products: Product[]; categories: Category[]; collections: Collection[] } | null;
};

const links = (menu: MenuLink[], place: MenuLink["location"]) => ({
  navigationItems: menu.filter(({ location }) => location === place).map((link, index): NavigationItem => ({ ...link, _id: `${place}-${index}`, parentId: null, opensInNewTab: false }))
});

/** What the home page asks the API for, answered by the design instead. */
export const answersOf = ({ dress, hero, sections, menu, questions, shop }: TriedDesign, settings: SiteSettings): Record<string, unknown> => ({
  "/api/settings": { settings: { ...settings, ...dress } },
  "/api/cms/public/pages/home/sections/hero": { hero },
  "/api/page-sections/active?pageKey=home": { sections, savedTypes: sections.map(({ type }) => type) },
  "/api/navigation/active?location=header": links(menu, "header"),
  "/api/navigation/active?location=footer": links(menu, "footer"),
  ...(questions ? { "/api/faqs/active?limit=100": { faqs: questions } } : {}),
  ...(shop
    ? {
        "/api/products?page=1&limit=40&isActive=true": { items: shop.products },
        "/api/products?page=1&limit=40&isActive=true&isFeatured=true": { items: shop.products.filter(({ isFeatured }) => isFeatured) },
        "/api/categories?page=1&limit=8": { items: shop.categories },
        "/api/categories?page=1&limit=6&isActive=true": { items: shop.categories },
        "/api/collections?page=1&limit=8&isActive=true": { collections: shop.collections }
      }
    : {})
});

const say = (words: string) => {
  const note = document.createElement("p");
  note.setAttribute("role", "status");
  note.className = "fixed inset-x-3 bottom-3 z-[100] mx-auto w-fit rounded-full bg-slate-950 px-5 py-3 text-center text-sm font-medium text-white shadow-lg";
  note.textContent = words;
  document.body.append(note);
};

/** Only the home page has the design on, so nothing leads away from it. */
const stayHere = (event: Event) => {
  if (event.type === "click" && !(event.target as Element).closest?.("a[href]")) return;
  event.preventDefault();
  event.stopPropagation();
};

/** Shows the store in a design that is not put on yet. Nothing is saved, and other visitors see nothing of it. */
export const tryOn = async (token: string) => {
  try {
    const [{ data: tried }, { settings = {} }] = await Promise.all([requestStorefrontApi<TriedDesign>(`/api/designs/try/${encodeURIComponent(token)}`), fetchStorefrontApi<{ settings?: SiteSettings }>("/api/settings", {})]);
    if (!tried) throw new Error("No design");
    keepAnswers(answersOf(tried, settings));
    wearForNow(tried.dress);
    for (const kind of ["click", "submit"]) document.addEventListener(kind, stayHere, true);
    if (!isInWindow()) say("Only a look at a design. Nothing is saved.");
  } catch {
    say("This look at a design is over. Please open it again from the admin.");
  }
};
