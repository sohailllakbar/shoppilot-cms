import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign, type ECDH } from "node:crypto";

/**
 * News on a phone, without a paid service and without a package of others. The makers of the browsers carry
 * the message; we lock it so that only that one phone can read it (RFC 8291), and sign it so that they know
 * it is ours (RFC 8292).
 */

const curve = "prime256v1";
const base64url = (value: Buffer | string) => Buffer.from(value).toString("base64url");
const fromBase64url = (value: string) => Buffer.from(value, "base64url");
const derive = (secret: Buffer, salt: Buffer, info: Buffer | string, length: number) => Buffer.from(hkdfSync("sha256", secret, salt, info, length));

/** Only these carry news for browsers. Our server never writes to an address that somebody made up. */
const carriers = [/^fcm\.googleapis\.com$/, /^([\w-]+\.)*push\.services\.mozilla\.com$/, /^([\w-]+\.)*push\.apple\.com$/, /^([\w-]+\.)*notify\.windows\.com$/];

export const isPushAddress = (address: string) => {
  if (!URL.canParse(address)) return false;
  const { protocol, hostname, port, username } = new URL(address);
  return protocol === "https:" && !port && !username && carriers.some((carrier) => carrier.test(hostname));
};

export type PushKeys = { ecdh: ECDH; publicKey: string };

/**
 * Our own pair of keys. It is worked out from the secret of the server, so nobody has to make one and keep it
 * safe, and it stays the same after every start.
 */
export const pushKeysFrom = (secret: string): PushKeys => {
  for (let attempt = 0; ; attempt += 1) {
    const ecdh = createECDH(curve);
    try {
      ecdh.setPrivateKey(derive(Buffer.from(secret), Buffer.alloc(0), `shoppilot push ${attempt}`, 32));
      return { ecdh, publicKey: base64url(ecdh.getPublicKey()) };
    } catch (error) {
      // About one number in four thousand million is not a key on this curve.
      if (attempt > 8) throw error;
    }
  }
};

export type PushReader = { p256dh: string; auth: string };

/** A public key is one byte of kind and two numbers, and the secret of the phone has sixteen bytes. */
export const isPushReader = ({ p256dh, auth }: PushReader) => {
  const key = fromBase64url(p256dh);
  if (key.length !== 65 || key[0] !== 4 || fromBase64url(auth).length !== 16) return false;
  try {
    const probe = createECDH(curve);
    probe.generateKeys();
    probe.computeSecret(key);
    return true;
  } catch {
    return false;
  }
};

/** Locks a text for one phone. The pair of keys and the salt are new each time; only the test hands them in. */
export const lockForPhone = (text: string, reader: PushReader, own = createECDH(curve), salt = randomBytes(16), isReady = false) => {
  if (!isReady) own.generateKeys();
  const readerKey = fromBase64url(reader.p256dh);
  const ownKey = own.getPublicKey();
  const secret = derive(own.computeSecret(readerKey), fromBase64url(reader.auth), Buffer.concat([Buffer.from("WebPush: info\0"), readerKey, ownKey]), 32);
  const cipher = createCipheriv("aes-128-gcm", derive(secret, salt, "Content-Encoding: aes128gcm\0", 16), derive(secret, salt, "Content-Encoding: nonce\0", 12));
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  // The 2 says: this is the last piece.
  return Buffer.concat([salt, size, Buffer.from([ownKey.length]), ownKey, cipher.update(text), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
};

/** Says to the carrier who we are. Good for this carrier only, and for half a day. */
export const signForCarrier = (address: string, keys: PushKeys, contact: string, now = Date.now()) => {
  const point = keys.ecdh.getPublicKey();
  const key = createPrivateKey({
    format: "jwk",
    key: { kty: "EC", crv: "P-256", d: base64url(keys.ecdh.getPrivateKey()), x: base64url(point.subarray(1, 33)), y: base64url(point.subarray(33)) }
  });
  const claims = { aud: new URL(address).origin, exp: Math.floor(now / 1000) + 12 * 60 * 60, sub: contact };
  const words = `${base64url(JSON.stringify({ typ: "JWT", alg: "ES256" }))}.${base64url(JSON.stringify(claims))}`;
  return `vapid t=${words}.${base64url(sign("sha256", Buffer.from(words), { key, dsaEncoding: "ieee-p1363" }))}, k=${keys.publicKey}`;
};

export type PushAnswer = "sent" | "gone" | "failed";

/** "gone" means that this phone never answers again: the owner has removed the app, or said no. */
export const sendToPhone = async (phone: PushReader & { endpoint: string }, text: string, keys: PushKeys, contact: string, isUrgent: boolean): Promise<PushAnswer> => {
  if (!isPushAddress(phone.endpoint)) return "gone";
  const response = await fetch(phone.endpoint, {
    method: "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: signForCarrier(phone.endpoint, keys, contact),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      // A phone that is off gets it within a day. An order from last week is no news.
      TTL: String(24 * 60 * 60),
      Urgency: isUrgent ? "high" : "normal"
    },
    body: new Uint8Array(lockForPhone(text, phone))
  });
  if (response.ok) return "sent";
  // 403: our keys have changed since. The phone asks for the new ones when the app is opened again.
  return [403, 404, 410].includes(response.status) ? "gone" : "failed";
};
