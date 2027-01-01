import { readdirSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, relative, sep } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { splitLanguage, type LanguageSettings, type Words } from "@shoppilot/shared";
import { closedBarCookie, closedBarValue, firstPageAt } from "../src/lib/firstAnswers";
import { inLanguage, languageLinks, loadWords, readPageLanguage, wordFileOf, type PageLanguage } from "../src/lib/language";
import { resolveStoreSlugFromHost, shopOfPage, storeSlugHeaderName } from "../src/lib/store-slug";
import { drawPage, fillPage, loadPages, translateAnswers, translateSeo } from "./draw";
import { makeDrawnPages, markOf, withoutTrackers } from "./drawnPages";
import { withQuery } from "../src/lib/shortAddress";
import type { Drawing } from "../src/lib/storefront";
import { describePage, pageInLanguage, noShopPage, sitemapXml, type SeoPage } from "./html";
import { productFeedXml, type FeedReader, type ProductFeed } from "./productFeed";

// The storefront's production web server: `pnpm build`, then `pnpm start`. It serves the built app, draws
// the first page a shopper opens, and describes each page to search engines and link previews. Everything
// it needs is inside build/ and dist/, so the computer it runs on needs Node only.

const port = Number(process.env.PORT) || 3000;
const apiUrl = (process.env.API_URL || import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/+$/, "");
const distFolder = process.env.STOREFRONT_DIST || join(import.meta.dirname, "..", "dist");
const apiTimeoutMs = 8000;
const freshMs = 60 * 1000;
// Without the answers a shopper's browser has to ask for them itself, which takes a phone about a second.
const shopperPatienceMs = 500;
const previewBots = /bot|crawl|spider|slurp|whatsapp|facebookexternalhit|facebookcatalog|embedly|pinterest|snapchat|skype|vkshare|preview|lighthouse|google-inspectiontool|curl/i;
const cacheLimit = 2000;
// Asked once for each address, and then kept. Everything else waits for it.
const addressPatienceMs = 3000;
/** The API looks here whether a web address of a shop really leads to this server. */
const helloPath = "/.well-known/shoppilot";

const contentTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff"
};
const isCompressible = (type: string) => /^text\/|json|javascript|xml/.test(type);

/** Something that is sent more than once. It is made small once for each way a browser can read it. */
type Ready = { body: Buffer; quality: number; encoded: Map<string, Buffer> };
type StaticFile = Ready & { type: string; immutable: boolean };

// Read once at start. Only these exact addresses are ever served from disk, so no address can reach
// outside the folder, and the source maps stay private.
const files = new Map<string, StaticFile>();
const readFolder = (folder: string) => {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) readFolder(path);
    else if (extname(name) !== ".map") {
      const address = `/${relative(distFolder, path).split(sep).join("/")}`;
      files.set(address, { body: readFileSync(path), type: contentTypes[extname(name).toLowerCase()] ?? "application/octet-stream", immutable: address.startsWith("/assets/"), quality: 9, encoded: new Map() });
    }
  }
};
readFolder(distFolder);
const indexHtml = files.get("/index.html")?.body.toString("utf8");
if (!indexHtml) throw new Error(`No index.html in ${distFolder}. Run the build first.`);
const robotsTxt = files.get("/robots.txt")?.body.toString("utf8") ?? "User-agent: *\nAllow: /\n";

type BuiltFile = { file: string; imports?: string[]; isEntry?: boolean };
/** From `vite build --manifest`: which files a page's code is in. */
const builtFiles = JSON.parse(files.get("/.vite/manifest.json")?.body.toString("utf8") ?? "{}") as Record<string, BuiltFile>;
files.delete("/.vite/manifest.json");
const codeOf = (source: string, found = new Set<string>()): Set<string> => {
  const built = builtFiles[source];
  // The entry is already in the page.
  if (!built || built.isEntry || found.has(built.file)) return found;
  found.add(built.file);
  built.imports?.forEach((name) => codeOf(name, found));
  return found;
};

const encode = (body: Buffer, encoding: string, quality: number) =>
  encoding === "br" ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }) : gzipSync(body);

const pickEncoding = (req: IncomingMessage, type: string) => {
  const accepted = String(req.headers["accept-encoding"] ?? "");
  return !isCompressible(type) ? "" : /\bbr\b/.test(accepted) ? "br" : /\bgzip\b/.test(accepted) ? "gzip" : "";
};

const send = (req: IncomingMessage, res: ServerResponse, status: number, type: string, content: Buffer | string, cacheControl: string, ready?: Ready) => {
  const encoding = pickEncoding(req, type);
  let body = typeof content === "string" ? Buffer.from(content) : content;
  if (encoding) {
    const small = ready?.encoded.get(encoding) ?? encode(body, encoding, ready?.quality ?? 4);
    ready?.encoded.set(encoding, small);
    body = small;
  }
  res.writeHead(status, {
    "Content-Type": type,
    "Content-Length": body.length,
    "Cache-Control": cacheControl,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    ...(isCompressible(type) ? { Vary: "Accept-Encoding" } : {}),
    ...(encoding ? { "Content-Encoding": encoding } : {})
  });
  res.end(req.method === "HEAD" ? undefined : body);
};

const cache = new Map<string, { value: unknown; readAt: number }>();
const running = new Map<string, Promise<Answer | null>>();

type Answer = { data: unknown; words?: Record<string, string>; /** Another one as soon as anything in it is different. */ mark: string };

/** Null when the API is down or says no: the shop must open anyway, only without what was asked. */
const askApi = async (path: string, slug: string | null): Promise<Answer | null> => {
  try {
    const response = await fetch(`${apiUrl}${path}`, { headers: slug ? { [storeSlugHeaderName]: slug } : {}, signal: AbortSignal.timeout(apiTimeoutMs) });
    if (!response.ok) return null;
    const text = await response.text();
    const { data, words } = JSON.parse(text) as Partial<Answer>;
    return data ? { data, words, mark: markOf(text) } : null;
  } catch (error) {
    console.error(`Could not read ${path} from the API:`, error instanceof Error ? error.message : error);
    return null;
  }
};

/** Shoppers who open the same page at the same moment share one question to the API. */
const askOnce = (path: string, slug: string | null) => {
  const key = `${slug ?? ""} ${path}`;
  const request = running.get(key) ?? askApi(path, slug).finally(() => running.delete(key));
  running.set(key, request);
  return request;
};

const waitAtMost = async <TValue>(request: Promise<TValue>, patienceMs: number): Promise<TValue | null> => {
  let timer: NodeJS.Timeout | undefined;
  const giveUp = new Promise<null>((resolve) => {
    timer = setTimeout(resolve, Math.max(0, patienceMs), null);
  });
  return Promise.race([request, giveUp]).finally(() => clearTimeout(timer));
};

/** Answers from memory at once, reading a newer version in the background when it is getting old. */
const readApi = async <TData>(path: string, slug: string | null, patienceMs = apiTimeoutMs): Promise<TData | null> => {
  const key = `${slug ?? ""} ${path}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.readAt < freshMs) return cached.value as TData;

  const request = askOnce(path, slug).then((answer) => {
    if (!answer) return null;
    const { data } = answer;
    // The oldest entry goes first, so many made-up addresses cannot fill the memory.
    cache.delete(key);
    if (cache.size >= cacheLimit) cache.delete(cache.keys().next().value!);
    cache.set(key, { value: data, readAt: Date.now() });
    return data;
  });
  return (cached ? cached.value : await waitAtMost(request, patienceMs)) as TData | null;
};

/**
 * The data the page asks for first. Never from this server's memory: prices and what the owner just
 * changed must be right, and the API keeps its own answers ready. What is not here in time is left out,
 * and the shopper's browser asks for it itself.
 */
const readFirstAnswers = async (page: NonNullable<ReturnType<typeof firstPageAt>>, slug: string | null, patienceMs: number, language: PageLanguage) => {
  const read = new Map<string, Answer>();
  const until = Date.now() + patienceMs;
  const ask = (paths: string[]) =>
    Promise.all(
      paths.map(async (path) => {
        const answer = await waitAtMost(askOnce(inLanguage(path, language), slug), until - Date.now());
        if (answer) read.set(path, answer);
      })
    );
  await ask(page.asks);
  const later = page.then?.(Object.fromEntries([...read].map(([path, { data }]) => [path, data]))) ?? [];
  await ask(later);
  const needed = [...page.asks, ...later];
  return { read, /** One mark for all of it. Empty when something did not come in time. */ mark: needed.every((path) => read.has(path)) ? needed.map((path) => read.get(path)!.mark).join() : "" };
};

const drawnPages = makeDrawnPages<Ready>();

const drawFirstPage = (page: NonNullable<ReturnType<typeof firstPageAt>>, drawing: Drawing, address: string) => {
  const { answers } = drawing;
  const needed = [...page.asks, ...(page.then?.(answers) ?? [])];
  return page.isSame && needed.every((path) => path in answers) ? drawPage(address, drawing) : null;
};

/** A shopper who closed the announcement bar does not get it again, until the owner changes it. */
const barPath = "/api/cms/announcement-bar";
const isBarClosed = (bar: unknown, cookies = "") => {
  const items = (bar as { items?: Array<{ id: string }> } | undefined)?.items;
  return Boolean(items?.length && cookies.split(/;\s*/).includes(`${closedBarCookie}=${closedBarValue(items)}`));
};

/** Behind a proxy that handles https, the proxy says so. */
const readOrigin = (req: IncomingMessage) => {
  const host = req.headers.host ?? "";
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return null;
  const protocol = String(req.headers["x-forwarded-proto"] ?? "").split(",")[0]!.trim();
  const isLocal = /(^|\.)localhost(:|$)|^127\./.test(host);
  return { host, origin: `${protocol === "http" || protocol === "https" ? protocol : isLocal ? "http" : "https"}://${host}` };
};

type ShopAt = { slug: string | null; goTo: string | null; isUnknown: boolean };

/** Most shops are at "noor.example.com", and some at an address of their own. Only the API knows those. */
const findShop = async (host: string): Promise<ShopAt> => {
  const at = await readApi<ShopAt>(`/api/own-address/shop?host=${encodeURIComponent(host.split(":")[0]!.toLowerCase())}`, null, addressPatienceMs);
  return { slug: at?.slug ?? resolveStoreSlugFromHost(host), goTo: at?.goTo ?? null, isUnknown: at?.isUnknown ?? false };
};

/** The settings are kept for a minute, so asking for them first costs a page nothing. */
const readLanguageAt = async (path: string, slug: string | null, patienceMs: number) => {
  const known = await readApi<{ settings?: LanguageSettings & { country?: string } }>("/api/settings", slug, patienceMs);
  return { ...readPageLanguage(path, known?.settings), first: known?.settings?.language };
};

/** The product lists that the owner gives to these companies. The admin shows the addresses under Settings. */
const feedReaders: Record<string, FeedReader | undefined> = { "/products-google.xml": "google", "/products-meta.xml": "meta" };

const handle = async (req: IncomingMessage, res: ServerResponse) => {
  const site = readOrigin(req);
  const [path = "", query] = (req.url ?? "/").split("?");
  if (!site || !path.startsWith("/")) return send(req, res, 400, contentTypes[".txt"]!, "Bad request\n", "no-store");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return send(req, res, 405, contentTypes[".txt"]!, "Method not allowed\n", "no-store");
  }

  // Also for a name that nobody has proven yet: this is how it is proven.
  if (path === helloPath) return send(req, res, 200, contentTypes[".json"]!, JSON.stringify({ shoppilot: site.host.split(":")[0]!.toLowerCase() }), "no-store");

  const { slug, goTo, isUnknown } = await findShop(site.host);
  // Not kept: a minute after the owner has proven the name, the shop is here.
  if (isUnknown) return send(req, res, 404, contentTypes[".html"]!, noShopPage, "no-store");
  // Search engines and saved links follow the shop. A browser keeps this for an hour only, because an owner can take it back.
  if (goTo && !files.has(path)) {
    res.writeHead(301, { Location: `${goTo}${req.url}`, "Cache-Control": "public, max-age=3600" });
    return res.end();
  }

  if (path === "/robots.txt") return send(req, res, 200, contentTypes[".txt"]!, `${robotsTxt.trimEnd()}\n\nSitemap: ${site.origin}/sitemap.xml\n`, "public, max-age=3600");
  if (path === "/sitemap.xml") {
    const sitemap = await readApi<{ entries: Array<{ path: string; updatedAt: string | null }> }>("/api/seo/sitemap", slug);
    if (!sitemap) return send(req, res, 503, contentTypes[".txt"]!, "The sitemap is not available right now\n", "no-store");
    return send(req, res, 200, contentTypes[".xml"]!, sitemapXml(sitemap.entries, site.origin, await readLanguageAt("/", slug, apiTimeoutMs)), "public, max-age=3600");
  }

  const feedReader = feedReaders[path];
  if (feedReader) {
    // Never from memory: these companies compare the prices with the shop, and stop the ads when they differ.
    const feed = (await askOnce("/api/seo/product-feed", slug))?.data as ProductFeed | undefined;
    if (!feed) return send(req, res, 503, contentTypes[".txt"]!, "The product list is not available right now\n", "no-store");
    return send(req, res, 200, contentTypes[".xml"]!, productFeedXml(feed, feedReader, site.origin), "no-cache");
  }

  const file = path === "/index.html" ? undefined : files.get(path);
  if (file) return send(req, res, 200, file.type, file.body, file.immutable ? "public, max-age=31536000, immutable" : "public, max-age=3600", file);
  // A missing photo or script must not be answered with a web page.
  if (extname(path) && !path.endsWith(".html")) return send(req, res, 404, contentTypes[".txt"]!, "Not found\n", "no-store");

  const isBot = previewBots.test(req.headers["user-agent"] ?? "");
  const patienceMs = isBot ? apiTimeoutMs : shopperPatienceMs;
  const language = await readLanguageAt(path, slug, patienceMs);
  const asked = splitLanguage(path);
  // The first language of a shop has no name in the address, so each page has one address only.
  if (!language.prefix && asked.prefix === language.code) {
    res.writeHead(301, { Location: withQuery(asked.path, query), "Cache-Control": "public, max-age=3600" });
    return res.end();
  }
  const shown = language.prefix ? asked.path : path;
  const firstPage = path.length <= 300 ? firstPageAt(shown, query ? `?${query}` : "") : null;
  const [seo, { read, mark }, standard] = await Promise.all([
    path.length <= 300 ? readApi<{ page: SeoPage }>(inLanguage(`/api/seo/page?path=${encodeURIComponent(shown)}`, language), slug, patienceMs) : null,
    firstPage ? readFirstAnswers(firstPage, slug, patienceMs, language) : { read: new Map<string, Answer>(), mark: "" },
    loadWords(language)
  ]);
  // Always checked again, so a new version of the shop is seen at once.
  const cacheControl = "no-cache";
  // A short address is not for good: the owner may make a real page with it tomorrow.
  if (seo?.page.movedTo) {
    res.writeHead(seo.page.movedForGood ? 301 : 302, { Location: `${language.prefix}${withQuery(seo.page.movedTo, query)}`, "Cache-Control": seo.page.movedForGood ? "public, max-age=3600" : cacheControl });
    return res.end();
  }

  const address = withoutTrackers(req.url!);
  const hasNoBar = isBarClosed(read.get(barPath)?.data, req.headers.cookie);
  const makePage = async (): Promise<Ready> => {
    // A copy, because shoppers who ask at the same moment share the answer, and each page changes its own.
    const answers = Object.fromEntries([...read].map(([asked, { data }]) => [asked, language.code === "en" ? data : structuredClone(data)]));
    const ownWords = Object.assign({}, ...[...read.values()].map((answer) => answer.words)) as Record<string, string>;
    const words: Words | undefined = standard && { ...standard, list: Object.assign(Object.create(standard.list) as Words["list"], ownWords) };
    const drawing: Drawing = { origin: site.origin, answers, language, words };
    translateAnswers(drawing);
    if (hasNoBar) answers[barPath] = { settings: null, items: [] };
    const filled = firstPage ? fillPage(indexHtml, answers, [...codeOf(firstPage.file), ...codeOf(`../../packages/shared/src/words/${wordFileOf(language)}.ts`)], await drawFirstPage(firstPage, drawing, address), ownWords) : indexHtml;
    const inItsLanguage = pageInLanguage(filled, language, language.first, words?.isRtl);
    // The address does not say which shop this is, so the page does.
    const isNamed = slug === resolveStoreSlugFromHost(site.host);
    const page = isNamed ? inItsLanguage : inItsLanguage.replace(/<html lang="[^"]*"/, (start) => `${start} ${shopOfPage}="${slug}"`);
    const described = seo ? describePage(page, translateSeo(seo.page, drawing), site.origin, path, new URLSearchParams(query).get("variant"), languageLinks(site.origin, shown, language)) : page;
    return { body: Buffer.from(described), quality: 4, encoded: new Map() };
  };
  const page = seo && mark ? await drawnPages(`${site.origin} ${slug} ${address} ${hasNoBar}`, markOf(JSON.stringify([mark, seo.page, language])), makePage) : await makePage();
  return send(req, res, seo?.page.found === false ? 404 : 200, contentTypes[".html"]!, page.body, cacheControl, page);
};

// The same as in the API (src/server.ts): longer than the front server of a hosting company waits.
const keepLineOpenMs = 65_000;
const server = createServer({ keepAliveTimeout: keepLineOpenMs, headersTimeout: keepLineOpenMs + 1000 }, (req, res) => {
  handle(req, res).catch((error: unknown) => {
    console.error("Could not answer a request:", error);
    if (!res.headersSent) res.writeHead(500, { "Content-Type": contentTypes[".txt"] });
    res.end("Something went wrong\n");
  });
});

// The store opens either way: a page that is not loaded yet is loaded when someone asks for it.
void loadPages()
  .catch((error: unknown) => console.error("Could not load every page before the start:", error))
  .finally(() => server.listen({ port, backlog: 2048 }, () => console.log(`Storefront is running on port ${port}, using the API at ${apiUrl}`)));
