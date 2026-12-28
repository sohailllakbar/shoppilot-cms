import { Resolver } from "node:dns/promises";
import { request } from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

// An owner types a name, and this server goes there to look. So a name may never lead it into its own network.

const inside = new BlockList();
for (const [address, size] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]] as const) inside.addSubnet(address, size, "ipv4");

/** Only ordinary addresses of the internet. */
export const isPublicNumber = (address: string) => {
  const family = isIP(address);
  if (family === 4) return !inside.check(address, "ipv4");
  // Everything the internet gives out begins with 2 or 3. "2001:db8" is for books, and "2002" and "64:ff9b" hide another number.
  return family === 6 && /^[23][0-9a-f]{3}:/i.test(address) && !/^(2001:0?db8|2002|2001:0{0,4}):/i.test(address);
};

export type Answer = "works" | "nothing" | "no-lock" | "other";
export type Look = {
  /** Where a name is sent on to, or nothing. */
  cname: (name: string) => Promise<string[]>;
  numbers: (name: string) => Promise<string[]>;
  texts: (name: string) => Promise<string[]>;
  /** What answers there. */
  visit: (name: string) => Promise<Answer>;
};

const waitMs = 5000;
const visitMs = 15_000;
const most = 4096;

/** The line is not there (yet). Everything else is trouble with the asking, and looks the same to an owner. */
const orNothing = async <T>(work: Promise<T[]>): Promise<T[]> => work.catch(() => []);
const clean = (name: string) => name.toLowerCase().replace(/\.$/, "");

const makeResolver = () => new Resolver({ timeout: waitMs, tries: 2 });

/** The number is checked here, at the last moment, so that a name cannot change its mind in between. */
const lookupPublic: LookupFunction = (name, options, done) => {
  const resolver = makeResolver();
  void Promise.all([orNothing(resolver.resolve4(name)), orNothing(resolver.resolve6(name))]).then(([four, six]) => {
    const found = [...four.map((address) => ({ address, family: 4 })), ...six.map((address) => ({ address, family: 6 }))];
    if (!found.length) return done(Object.assign(new Error("No such name"), { code: "ENOTFOUND" }), "", 4);
    if (!found.every(({ address }) => isPublicNumber(address))) return done(Object.assign(new Error("Not on the internet"), { code: "EPRIVATE" }), "", 4);
    if (options.all) return (done as unknown as (error: null, addresses: typeof found) => void)(null, found);
    done(null, found[0]!.address, found[0]!.family);
  });
};

/** Every store answers here with the name it was asked for. */
export const helloPath = "/.well-known/shoppilot";

const visit = (name: string) =>
  new Promise<Answer>((resolve) => {
    const asked = request({ host: name, servername: name, port: 443, path: helloPath, method: "GET", agent: false, lookup: lookupPublic, headers: { "User-Agent": "ShopPilot address check" }, signal: AbortSignal.timeout(visitMs) }, (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", (part: string) => {
        text += part;
        if (text.length > most) asked.destroy();
      });
      response.on("error", () => resolve("other"));
      response.on("close", () => resolve("other"));
      response.on("end", () => {
        try {
          // It is never shown to anybody. A page of somebody else is only "other".
          resolve(response.statusCode === 200 && (JSON.parse(text) as { shoppilot?: unknown }).shoppilot === name ? "works" : "other");
        } catch {
          resolve("other");
        }
      });
    });
    asked.on("error", (error: NodeJS.ErrnoException) => resolve(/CERT|SSL|TLS|SELF_SIGNED|EPROTO|UNABLE_TO/.test(error.code ?? "") ? "no-lock" : "nothing"));
    asked.end();
  });

export const look: Look = {
  cname: async (name) => (await orNothing(makeResolver().resolveCname(name))).map(clean),
  numbers: (name) => orNothing(makeResolver().resolve4(name)),
  texts: async (name) => (await orNothing(makeResolver().resolveTxt(name))).map((parts) => parts.join("").trim()),
  visit
};
