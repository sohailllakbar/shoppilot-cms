import { readdirSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, relative, sep } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import { resolveStoreSlugFromHost, storeSlugHeaderName } from "../src/lib/store-slug";
import { describePage, sitemapXml, type SeoPage } from "./html";

// The storefront's production web server: `pnpm build`, then `pnpm start`. It serves the built app and
// describes each page to search engines and link previews. Uses Node only, no extra packages.

const port = Number(process.env.PORT) || 3000;
const apiUrl = (process.env.API_URL || import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/+$/, "");
const distFolder = process.env.STOREFRONT_DIST || join(import.meta.dirname, "..", "dist");
const apiTimeoutMs = 8000;
const freshMs = 60 * 1000;
// A shopper's browser runs the app and finds everything itself, so it only waits for what is almost ready.
const shopperPatienceMs = 150;
const previewBots = /bot|crawl|spider|slurp|whatsapp|facebookexternalhit|facebookcatalog|embedly|pinterest|snapchat|skype|vkshare|preview|lighthouse|google-inspectiontool|curl/i;
const cacheLimit = 2000;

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

type StaticFile = { body: Buffer; type: string; immutable: boolean; encoded: Map<string, Buffer> };

// Read once at start. Only these exact addresses are ever served from disk, so no address can reach
// outside the folder, and the source maps stay private.
const files = new Map<string, StaticFile>();
const readFolder = (folder: string) => {
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) readFolder(path);
    else if (extname(name) !== ".map") {
      const address = `/${relative(distFolder, path).split(sep).join("/")}`;
      files.set(address, { body: readFileSync(path), type: contentTypes[extname(name).toLowerCase()] ?? "application/octet-stream", immutable: address.startsWith("/assets/"), encoded: new Map() });
    }
  }
};
readFolder(distFolder);
const indexHtml = files.get("/index.html")?.body.toString("utf8");
if (!indexHtml) throw new Error(`No index.html in ${distFolder}. Run the build first.`);
const robotsTxt = files.get("/robots.txt")?.body.toString("utf8") ?? "User-agent: *\nAllow: /\n";

const encode = (body: Buffer, encoding: string, quality: number) =>
  encoding === "br" ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }) : gzipSync(body);

const pickEncoding = (req: IncomingMessage, type: string) => {
  const accepted = String(req.headers["accept-encoding"] ?? "");
  return !isCompressible(type) ? "" : /\bbr\b/.test(accepted) ? "br" : /\bgzip\b/.test(accepted) ? "gzip" : "";
};

const send = (req: IncomingMessage, res: ServerResponse, status: number, type: string, content: Buffer | string, cacheControl: string, file?: StaticFile) => {
  const encoding = pickEncoding(req, type);
  let body = typeof content === "string" ? Buffer.from(content) : content;
  if (encoding) {
    const ready = file?.encoded.get(encoding) ?? encode(body, encoding, file ? 9 : 4);
    file?.encoded.set(encoding, ready);
    body = ready;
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
const running = new Map<string, Promise<unknown>>();

/** Null when the API is down: the shop must open anyway, only without its descriptions. */
const askApi = async (key: string, path: string, slug: string | null) => {
  try {
    const response = await fetch(`${apiUrl}${path}`, { headers: slug ? { [storeSlugHeaderName]: slug } : {}, signal: AbortSignal.timeout(apiTimeoutMs) });
    if (!response.ok) return null;
    const { data } = (await response.json()) as { data?: unknown };
    if (!data) return null;
    // The oldest entry goes first, so many made-up addresses cannot fill the memory.
    cache.delete(key);
    if (cache.size >= cacheLimit) cache.delete(cache.keys().next().value!);
    cache.set(key, { value: data, readAt: Date.now() });
    return data;
  } catch (error) {
    console.error(`Could not read ${path} from the API:`, error instanceof Error ? error.message : error);
    return null;
  }
};

/** Answers from memory at once, reading a newer version in the background when it is getting old. */
const readApi = async <TData>(path: string, slug: string | null, patienceMs = apiTimeoutMs): Promise<TData | null> => {
  const key = `${slug ?? ""} ${path}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.readAt < freshMs) return cached.value as TData;

  const request = running.get(key) ?? askApi(key, path, slug).finally(() => running.delete(key));
  running.set(key, request);
  if (cached) return cached.value as TData;

  let timer: NodeJS.Timeout | undefined;
  const giveUp = new Promise<null>((resolve) => {
    timer = setTimeout(resolve, patienceMs, null);
  });
  return Promise.race([request, giveUp]).finally(() => clearTimeout(timer)) as Promise<TData | null>;
};

/** Behind a proxy that handles https, the proxy says so. */
const readOrigin = (req: IncomingMessage) => {
  const host = req.headers.host ?? "";
  if (!/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return null;
  const protocol = String(req.headers["x-forwarded-proto"] ?? "").split(",")[0]!.trim();
  const isLocal = /(^|\.)localhost(:|$)|^127\./.test(host);
  return { host, origin: `${protocol === "http" || protocol === "https" ? protocol : isLocal ? "http" : "https"}://${host}` };
};

const handle = async (req: IncomingMessage, res: ServerResponse) => {
  const site = readOrigin(req);
  const path = (req.url ?? "/").split("?")[0]!;
  if (!site || !path.startsWith("/")) return send(req, res, 400, contentTypes[".txt"]!, "Bad request\n", "no-store");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return send(req, res, 405, contentTypes[".txt"]!, "Method not allowed\n", "no-store");
  }

  const slug = resolveStoreSlugFromHost(site.host);

  if (path === "/robots.txt") return send(req, res, 200, contentTypes[".txt"]!, `${robotsTxt.trimEnd()}\n\nSitemap: ${site.origin}/sitemap.xml\n`, "public, max-age=3600");
  if (path === "/sitemap.xml") {
    const sitemap = await readApi<{ entries: Array<{ path: string; updatedAt: string | null }> }>("/api/seo/sitemap", slug);
    if (!sitemap) return send(req, res, 503, contentTypes[".txt"]!, "The sitemap is not available right now\n", "no-store");
    return send(req, res, 200, contentTypes[".xml"]!, sitemapXml(sitemap.entries, site.origin), "public, max-age=3600");
  }

  const file = path === "/index.html" ? undefined : files.get(path);
  if (file) return send(req, res, 200, file.type, file.body, file.immutable ? "public, max-age=31536000, immutable" : "public, max-age=3600", file);
  // A missing photo or script must not be answered with a web page.
  if (extname(path) && !path.endsWith(".html")) return send(req, res, 404, contentTypes[".txt"]!, "Not found\n", "no-store");

  const isBot = previewBots.test(req.headers["user-agent"] ?? "");
  const seo = path.length <= 300 ? await readApi<{ page: SeoPage }>(`/api/seo/page?path=${encodeURIComponent(path)}`, slug, isBot ? apiTimeoutMs : shopperPatienceMs) : null;
  // Always checked again, so a new version of the shop is seen at once.
  const cacheControl = "no-cache";
  if (!seo) return send(req, res, 200, contentTypes[".html"]!, indexHtml, cacheControl);
  return send(req, res, seo.page.found ? 200 : 404, contentTypes[".html"]!, describePage(indexHtml, seo.page, site.origin, path), cacheControl);
};

createServer((req, res) => {
  handle(req, res).catch((error: unknown) => {
    console.error("Could not answer a request:", error);
    if (!res.headersSent) res.writeHead(500, { "Content-Type": contentTypes[".txt"] });
    res.end("Something went wrong\n");
  });
}).listen(port, () => console.log(`Storefront is running on port ${port}, using the API at ${apiUrl}`));
