import { ApiClientError, getApiErrorMessage } from "../../lib/api";
import type { Category, Product } from "../types";
import { moveProduct, newCategory, otherCategory, photosOf, photoToFetch, takenIn, withPhotos, type OldCategory } from "./moveIn";
import type { OldProduct } from "./oldShopFile";

export type Outcome = { state: "saved" | "failed"; notes: string[] };
export type Send = <TData>(path: string, options: { method: string; body: string }) => Promise<{ data?: TData }>;

type Move = {
  products: OldProduct[];
  /** What the shop has already. */
  here: { products: Product[]; categories: Category[] };
  /** The old category in small letters, and the id of ours. "" makes a new one. */
  categories: Array<OldCategory & { choice: string }>;
  pieces: number;
  isHidden: boolean;
  send: Send;
  pause?: (ms: number) => Promise<void>;
  isStopped: () => boolean;
  onDone: (product: OldProduct, outcome: Outcome) => void;
  onPhoto: () => void;
};

/** A few at a time: quicker than one by one, and gentle on both shops. */
const productsAtOnce = 2;
const photosAtOnce = 4;
const tries = 4;

const statusOf = (cause: unknown) => (cause instanceof ApiClientError ? cause.status : -1);
/** No internet, a server that starts again, or too much at once. A moment later it often works. */
const isPassing = (status: number) => status === 0 || status === 429 || status >= 502;

/** Something that would go wrong with every product, so going on makes no sense. */
export class MoveStopped extends Error {}

const each = async <T,>(items: T[], atOnce: number, work: (item: T) => Promise<void>) => {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(atOnce, queue.length) }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
};

/**
 * Brings the products in. Photos come first, so a product is never in the shop with links to the old one.
 * When it stops, the same file goes on later: what is here already is left out.
 */
export const runMove = async ({ products, here, categories, pieces, isHidden, send, pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), isStopped, onDone, onPhoto }: Move) => {
  const post = async <TData,>(path: string, body: unknown, method = "POST"): Promise<TData> => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return (await send<TData>(path, { method, body: JSON.stringify(body) })).data as TData;
      } catch (cause) {
        const status = statusOf(cause);
        // The answer to the first try was lost, but the product had been saved.
        if (attempt > 1 && status === 409 && path === "/api/products") return undefined as TData;
        if (isPassing(status) && attempt < tries && !isStopped()) await pause(status === 429 ? 60_000 : 3000 * attempt);
        else if (isPassing(status) || status === 401 || status === 403) throw new MoveStopped(getApiErrorMessage(cause, "The server does not answer. Please try again later."));
        else throw cause;
      }
    }
  };

  const ids = new Map<string, string>();
  const known = [...here.categories];
  for (const { name, choice } of categories) {
    if (choice) {
      ids.set(name.toLowerCase(), choice);
      continue;
    }
    const { category } = await post<{ category: Category }>("/api/categories", newCategory(name || otherCategory, known)).catch((cause: unknown) => {
      throw cause instanceof MoveStopped ? cause : new MoveStopped(`The category “${name || otherCategory}” could not be made. ${getApiErrorMessage(cause, "Please try again.")}`);
    });
    known.push(category);
    ids.set(name.toLowerCase(), category._id);
  }

  // Two products can share a photo, for example of a size chart. It is copied once.
  const copies = new Map<string, Promise<string>>();
  const copy = (link: string) => {
    const running = copies.get(link) ?? post<{ url: string }>("/api/uploads/copy", { url: photoToFetch(link) }).then(({ url }) => { onPhoto(); return url; }, (cause: unknown) => {
      if (cause instanceof MoveStopped) throw cause;
      return "";
    });
    copies.set(link, running);
    return running;
  };

  const taken = takenIn(here.products);
  let stopped: MoveStopped | null = null;
  await each(products, productsAtOnce, async (product) => {
    if (stopped || isStopped()) return;
    const moved = moveProduct(product, { categoryId: ids.get(product.category.toLowerCase()) ?? "", pieces, isHidden }, taken);
    if ("problem" in moved) return onDone(product, { state: "failed", notes: [moved.problem] });
    try {
      const copied = new Map<string, string>();
      const lost: string[] = [];
      await each(photosOf(moved.payload), photosAtOnce, async (link) => {
        if (stopped) return;
        const url = await copy(link);
        if (url) copied.set(link, url);
        else lost.push(link);
      });
      if (stopped) return;
      const saved = await post<{ product: Product } | undefined>("/api/products", withPhotos(moved.payload, copied));
      // The product is here now, whatever happens to its cost.
      const isCostLost = moved.costs.length > 0 && !(saved && (await post("/api/earnings/costs", { costs: moved.costs.map((cost) => ({ product: saved.product._id, ...cost })) }, "PUT").then(() => true, () => false)));
      onDone(product, { state: "saved", notes: [...moved.notes, ...(isCostLost ? ["What it costs you did not come along. You can write it under “What you earn”."] : []), ...(lost.length ? [`${lost.length === 1 ? "One photo" : `${lost.length} photos`} could not be copied: ${lost.join(" ")}`] : [])] });
    } catch (cause) {
      if (cause instanceof MoveStopped) stopped = cause;
      else onDone(product, { state: "failed", notes: [getApiErrorMessage(cause, "This product was not saved.")] });
    }
  });
  if (stopped) throw stopped as MoveStopped;
};
