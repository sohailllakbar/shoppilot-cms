import { Agent, request } from "node:http";

/** Where everything is, and the name that leads to the shop. */
export type Place = { apiPort: number; storePort: number; slug: string };
export type Asked = { port: number; path: string; method?: string; host?: string; headers?: Record<string, string>; body?: unknown; /** The words of the answer are needed, and not only how long it took. */ read?: boolean };
export type Answered = { path: string; status: number; ms: number; /** Of that: until the line was open. 0 when it was open already. */ callingMs: number; text: string };

const patienceMs = 30_000;

/** One request, as a browser sends it. Never throws: status 0 means that no answer came. */
export const ask = (agent: Agent, { port, path, method = "GET", host = "localhost", headers = {}, body, read = false }: Asked) =>
  new Promise<Answered>((resolve) => {
    const startedAt = performance.now();
    let text = "";
    let callingMs = 0;
    const done = (status: number) => resolve({ path, status, ms: performance.now() - startedAt, callingMs, text });
    const sent = body === undefined ? "" : JSON.stringify(body);
    const asked = request(
      {
        agent,
        host: "localhost",
        port,
        path,
        method,
        headers: { Host: `${host}:${port}`, "User-Agent": "Mozilla/5.0 (Linux; Android 14) Mobile", ...(read ? {} : { "Accept-Encoding": "gzip, br" }), ...(sent ? { "Content-Type": "application/json", "Content-Length": String(Buffer.byteLength(sent)) } : {}), ...headers }
      },
      (answer) => {
        if (read) answer.setEncoding("utf8").on("data", (part: string) => (text += part));
        else answer.resume();
        answer.on("end", () => done(answer.statusCode ?? 0)).on("error", () => done(0));
      }
    );
    asked.on("socket", (socket) => {
      if (socket.connecting) socket.once("connect", () => (callingMs = performance.now() - startedAt));
    });
    asked.on("error", () => done(0)).setTimeout(patienceMs, () => asked.destroy(new Error("too late")));
    asked.end(sent || undefined);
  });

/** How long most shoppers waited: half of them at most `middle`, 95 of 100 at most `most`, 99 of 100 at most `nearlyAll`. */
export const waitsOf = (times: number[]) => {
  const sorted = [...times].sort((a, b) => a - b);
  const at = (share: number) => Math.round(sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)] ?? 0);
  return { count: sorted.length, middle: at(0.5), most: at(0.95), nearlyAll: at(0.99) };
};

/** The addresses that shoppers waited for longest. Products and collections count as one address each. */
export const slowestOf = (answers: Notes["answers"], count = 6) => {
  const groups = new Map<string, Notes["answers"]>();
  for (const answer of answers) {
    const name = answer.path.replace(/[?&]_store=[^&]*/, "").replace(/(\/(?:slug|products|collections)\/)(?!slug\/|filters)[^/?]+/, "$1…").replace(/(category=)[^&]+/, "$1…");
    const group = groups.get(name);
    if (group) group.push(answer);
    else groups.set(name, [answer]);
  }
  return [...groups]
    .map(([name, all]) => ({ name, ...waitsOf(all.map(({ ms }) => ms)), calling: waitsOf(all.map(({ callingMs }) => callingMs)).most }))
    .sort((one, other) => other.most - one.most)
    .slice(0, count);
};

export const kinds = ["Page", "File of a page", "Next page", "Into the bag", "Sum at the checkout", "Order"] as const;
export type Kind = (typeof kinds)[number];

/** Every wait and every fault of one part of the day. */
export const makeNotes = () => {
  const times = new Map<Kind, number[]>(kinds.map((kind) => [kind, []]));
  const faults = new Map<string, number>();
  const answers: Array<Pick<Answered, "path" | "ms" | "callingMs">> = [];
  return {
    times,
    faults,
    answers,
    /** What went wrong is counted, whatever it was: also a "please wait" or a page that is not there. */
    note: (kind: Kind, answer: Answered) => {
      times.get(kind)!.push(answer.ms);
      answers.push({ path: answer.path, ms: answer.ms, callingMs: answer.callingMs });
      if (answer.status < 200 || answer.status >= 400) {
        const name = `${kind}: ${answer.status || "no answer"}`;
        faults.set(name, (faults.get(name) ?? 0) + 1);
      }
      return answer;
    }
  };
};
export type Notes = ReturnType<typeof makeNotes>;

/** A piece that can be put into the bag. */
export type Piece = { product: string; slug: string; selectedVariantId?: string; selectedOptions?: unknown[] };

/** What a page of the shop consists of: its files, and what the app asks when somebody comes to it from another page. */
export type KnownPage = { path: string; files: string[]; asks: string[] };

/** Reads a page once, to know what a browser loads for it. */
export const readPage = async ({ storePort, slug }: Place, path: string): Promise<KnownPage> => {
  const agent = new Agent();
  const { status, text } = await ask(agent, { port: storePort, host: `${slug}.localhost`, path, read: true });
  const answers = /<script type="application\/json" id="first-answers">([\s\S]*?)<\/script>/.exec(text)?.[1];
  if (status !== 200 || !answers) throw new Error(`FAILED: ${path} answered ${status}, ${answers ? "with" : "without"} its data`);
  if (!text.includes("data-drawn")) throw new Error(`FAILED: the server did not draw ${path}`);
  const linked = [...text.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(([, file]) => file!);
  const inScript = [...text.matchAll(/"(\/assets\/[^"]+\.(?:js|css))"/g)].map(([, file]) => file!);
  return { path, files: [...new Set([...linked, ...inScript])], asks: Object.keys((JSON.parse(answers) as { answers: object }).answers) };
};

export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Each shopper has an address of their own, as in real life. */
let shoppers = 0;
export const newVisitor = () => {
  shoppers += 1;
  return `10.${(shoppers >> 16) & 255}.${(shoppers >> 8) & 255}.${shoppers & 255}`;
};

/** Puts one piece into a new bag. The token says whose bag it is. */
export const fillBag = async (agent: Agent, { apiPort, slug }: Place, visitor: string, piece: Piece, quantity = 1) => {
  const { product, selectedOptions = [], selectedVariantId = "" } = piece;
  const answer = await ask(agent, { port: apiPort, path: "/api/cart", method: "POST", headers: { "x-store-slug": slug, "X-Forwarded-For": visitor }, body: { product, quantity, selectedOptions, selectedVariantId }, read: true });
  const token = answer.status < 300 ? (JSON.parse(answer.text) as { data: { guestToken: string } }).data.guestToken : "";
  return { answer, headers: { "x-store-slug": slug, "X-Forwarded-For": visitor, Authorization: `Bearer ${token}` } };
};

export const placeOrder = (agent: Agent, { apiPort }: Place, headers: Record<string, string>, more: Record<string, unknown> = {}) => {
  shoppers += 1;
  return ask(agent, {
    port: apiPort,
    path: "/api/checkout",
    method: "POST",
    headers,
    body: { customerName: "Busy Shopper", customerEmail: `shopper-${shoppers}@example.com`, customerPhone: `0300${String(shoppers).padStart(7, "0")}`, shippingAddress: "House 1, Street 1", city: "Lahore", paymentMethod: "cash_on_delivery", ...more },
    read: true
  });
};

type Shop = { place: Place; home: KnownPage; lists: KnownPage[]; product: KnownPage; pieces: Piece[] };

/** Real people look at a page for longer than this, so this is a hard day. */
const thinkMs = () => 1000 + Math.random() * 4000;

/**
 * One visit: a page from a link or an advert with all its files, a list, a product, and for some the bag
 * and an order. One of ten visits ends with an order. In a real shop it is about one of forty.
 */
const visit = async ({ place, home, lists, product, pieces }: Shop, notes: Notes, isOver: () => boolean) => {
  const agent = new Agent({ keepAlive: true, maxSockets: 6 });
  const visitor = newVisitor();
  const host = `${place.slug}.localhost`;
  const piece = pick(pieces);
  const pageOf = (slug: string): KnownPage => ({ ...product, path: `/products/${slug}`, asks: product.asks.map((path) => (path.startsWith("/api/products/slug/") ? `/api/products/slug/${slug}` : path)) });
  const seen = new Set<string>();
  const goOn = async () => {
    await sleep(thinkMs());
    return !isOver();
  };
  /** The app keeps what it has, such as the menu, and asks only for what is new. */
  const next = async (page: KnownPage) => {
    const asks = page.asks.filter((path) => !seen.has(path));
    asks.forEach((path) => seen.add(path));
    await Promise.all(asks.map(async (path) => notes.note("Next page", await ask(agent, { port: place.apiPort, path: `${path}${path.includes("?") ? "&" : "?"}_store=${place.slug}`, headers: { "X-Forwarded-For": visitor } }))));
  };

  try {
    const chance = Math.random();
    const first = chance < 0.3 ? home : chance < 0.6 ? pick(lists) : pageOf(pick(pieces).slug);
    notes.note("Page", await ask(agent, { port: place.storePort, host, path: first.path }));
    first.asks.forEach((path) => seen.add(path));
    await Promise.all(first.files.map(async (path) => notes.note("File of a page", await ask(agent, { port: place.storePort, host, path }))));

    if (!(await goOn())) return;
    await next(pick(lists));
    if (!(await goOn())) return;
    await next(pageOf(piece.slug));
    if (Math.random() > 0.25 || !(await goOn())) return;

    const { answer, headers } = await fillBag(agent, place, visitor, piece);
    notes.note("Into the bag", answer);
    if (!(await goOn())) return;
    notes.note("Sum at the checkout", await ask(agent, { port: place.apiPort, path: "/api/checkout/summary", method: "POST", headers, body: { city: "Lahore", paymentMethod: "cash_on_delivery" } }));
    if (Math.random() > 0.4 || !(await goOn())) return;
    notes.note("Order", await placeOrder(agent, place, headers));
  } finally {
    agent.destroy();
  }
};

/** So many people in the shop, all the time: when one leaves, the next one comes in. */
export const crowd = async (shop: Shop, people: number, seconds: number) => {
  const notes = makeNotes();
  const until = Date.now() + seconds * 1000;
  const isOver = () => Date.now() >= until;
  await Promise.all(
    Array.from({ length: people }, async () => {
      await sleep(Math.random() * 4000);
      while (!isOver()) {
        await visit(shop, notes, isOver);
        await sleep(200);
      }
    })
  );
  return notes;
};
