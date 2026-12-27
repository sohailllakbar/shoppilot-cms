/**
 * Whether a browser on this address may use the API. "https://*.example.com" stands for every shop of the
 * platform: exactly one name in front of the dot, so nobody can sneak in with a longer address.
 */
export const isAllowedOrigin = (origin: string, allowed: string[]) =>
  allowed.some((entry) => {
    if (entry === origin) return true;
    const [start, end, ...more] = entry.split("*");
    if (!start?.endsWith("://") || !end?.startsWith(".") || more.length) return false;
    return origin.startsWith(start) && origin.endsWith(end) && /^[a-z0-9-]+$/i.test(origin.slice(start.length, -end.length));
  });

/**
 * On a developer's computer every shop opens at http://its-name.localhost:3000, also one that was made a
 * minute ago. Names under localhost always mean the computer itself, so this lets nobody else in.
 */
export const withLocalShops = (allowed: string[]) => [...allowed, ...allowed.filter((entry) => /^http:\/\/localhost(:\d+)?$/.test(entry)).map((entry) => entry.replace("//", "//*."))];
