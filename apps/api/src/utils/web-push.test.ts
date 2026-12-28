import { createDecipheriv, createECDH, createPublicKey, hkdfSync, verify } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isPushAddress, isPushReader, lockForPhone, pushKeysFrom, sendToPhone, signForCarrier } from "./web-push.js";

// The worked example of RFC 8291, section 5 and appendix A.
const example = {
  text: "When I grow up, I want to be a watermelon",
  p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4",
  auth: "BTBZMqHH6r4Tts7J_aSIgg",
  ownKey: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  locked: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN"
};
const address = "https://fcm.googleapis.com/fcm/send/abc";
const keys = pushKeysFrom("a secret of the server");

const newPhone = () => {
  const ecdh = createECDH("prime256v1");
  ecdh.generateKeys();
  const auth = Buffer.from("sixteen bytes ok").toString("base64url");
  return { ecdh, reader: { p256dh: ecdh.getPublicKey().toString("base64url"), auth } };
};

const unlock = (body: Buffer, { ecdh, reader }: ReturnType<typeof newPhone>) => {
  const salt = body.subarray(0, 16);
  const serverKey = body.subarray(21, 86);
  const secret = Buffer.from(hkdfSync("sha256", ecdh.computeSecret(serverKey), Buffer.from(reader.auth, "base64url"), Buffer.concat([Buffer.from("WebPush: info\0"), ecdh.getPublicKey(), serverKey]), 32));
  const decipher = createDecipheriv("aes-128-gcm", Buffer.from(hkdfSync("sha256", secret, salt, "Content-Encoding: aes128gcm\0", 16)), Buffer.from(hkdfSync("sha256", secret, salt, "Content-Encoding: nonce\0", 12)));
  decipher.setAuthTag(body.subarray(-16));
  const text = Buffer.concat([decipher.update(body.subarray(86, -16)), decipher.final()]);
  return text.subarray(0, -1).toString("utf8");
};

afterEach(() => vi.unstubAllGlobals());

describe("locking news for one phone", () => {
  it("gives exactly what the standard shows", () => {
    const own = createECDH("prime256v1");
    own.setPrivateKey(Buffer.from(example.ownKey, "base64url"));
    expect(lockForPhone(example.text, example, own, Buffer.from(example.salt, "base64url"), true).toString("base64url")).toBe(example.locked);
  });

  it("can be read by that phone, also with letters of other languages, and never looks the same twice", () => {
    const phone = newPhone();
    const text = JSON.stringify({ title: "نیا آرڈر", body: "Rs 4,500 ✓" });
    const [first, second] = [lockForPhone(text, phone.reader), lockForPhone(text, phone.reader)];
    expect(unlock(first, phone)).toBe(text);
    expect(first.equals(second)).toBe(false);
    expect(() => unlock(first, newPhone())).toThrow();
  });
});

describe("our own keys", () => {
  it("are the same after every start, and others for another secret", () => {
    expect(pushKeysFrom("a secret of the server").publicKey).toBe(keys.publicKey);
    expect(pushKeysFrom("another secret").publicKey).not.toBe(keys.publicKey);
    expect(Buffer.from(keys.publicKey, "base64url")).toHaveLength(65);
  });

  it("sign for one carrier and half a day", () => {
    const now = Date.UTC(2026, 11, 28);
    const [, token, key] = signForCarrier(address, keys, "https://admin.example", now).match(/^vapid t=([^,]+), k=(.+)$/)!;
    const [head, claims, signature] = token!.split(".");
    const point = Buffer.from(key!, "base64url");
    const publicKey = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") } });
    expect(verify("sha256", Buffer.from(`${head}.${claims}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(signature!, "base64url"))).toBe(true);
    expect(JSON.parse(Buffer.from(claims!, "base64url").toString())).toEqual({ aud: "https://fcm.googleapis.com", exp: now / 1000 + 43_200, sub: "https://admin.example" });
  });
});

describe("where news may go", () => {
  it("knows the makers of browsers", () => {
    for (const good of [address, "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/QX", "https://wns2-db5p.notify.windows.com/w/?token=1"]) expect(isPushAddress(good), good).toBe(true);
  });

  it("refuses everything else, above all our own network", () => {
    for (const bad of ["http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/latest", "https://fcm.googleapis.com.evil.example/x", "https://evil.example/fcm.googleapis.com", "https://fcm.googleapis.com:8443/x", "https://user@fcm.googleapis.com/x", "https://notapple.com", "https://xpush.apple.com", "nothing"]) expect(isPushAddress(bad), bad).toBe(false);
  });

  it("knows real keys of a phone", () => {
    const { reader } = newPhone();
    expect(isPushReader(reader)).toBe(true);
    expect(isPushReader({ ...reader, auth: "short" })).toBe(false);
    expect(isPushReader({ ...reader, p256dh: Buffer.alloc(65, 4).toString("base64url") })).toBe(false);
  });
});

describe("sending", () => {
  const phone = newPhone();
  const send = (endpoint = address) => sendToPhone({ endpoint, ...phone.reader }, "{}", keys, "https://admin.example", true);

  it("says what became of it", async () => {
    for (const [status, answer] of [[201, "sent"], [410, "gone"], [404, "gone"], [403, "gone"], [429, "failed"], [500, "failed"], [302, "failed"]] as const) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status })));
      expect(await send(), String(status)).toBe(answer);
    }
  });

  it("asks nobody when the address is not one of a carrier", async () => {
    const fetchIt = vi.fn();
    vi.stubGlobal("fetch", fetchIt);
    expect(await send("https://localhost/x")).toBe("gone");
    expect(fetchIt).not.toHaveBeenCalled();
  });
});
