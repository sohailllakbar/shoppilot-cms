import { describe, expect, it } from "vitest";
import { isSignedBy, signMessage } from "./signed-message.js";

const secret = "msg_secret_1";
const now = Date.UTC(2027, 0, 1, 12);
const seconds = now / 1000;
const body = Buffer.from('{ "amount": 2500 }');
const header = (at = seconds, key = secret, words: string | Buffer = body) => `t=${at},v1=${signMessage(words, key, at)}`;

describe("a signed message", () => {
  it("is believed when the right one signed exactly these words just now", () => {
    expect(isSignedBy(body, header(), secret, now)).toBe(true);
    expect(isSignedBy(body, header(seconds - 200), secret, now)).toBe(true);
  });

  it("is not believed from a stranger, changed on the way, or read and written again", () => {
    expect(isSignedBy(body, header(seconds, "msg_secret_2"), secret, now)).toBe(false);
    expect(isSignedBy(Buffer.from('{ "amount": 9500 }'), header(), secret, now)).toBe(false);
    expect(isSignedBy(Buffer.from(JSON.stringify(JSON.parse(body.toString()))), header(), secret, now)).toBe(false);
  });

  it("is not believed when somebody kept it and sends it again later, or says another time", () => {
    expect(isSignedBy(body, header(seconds - 301), secret, now)).toBe(false);
    expect(isSignedBy(body, header(seconds + 301), secret, now)).toBe(false);
    expect(isSignedBy(body, header(seconds - 400).replace(`t=${seconds - 400}`, `t=${seconds}`), secret, now)).toBe(false);
  });

  it("is not believed without a signature, or with half of one", () => {
    for (const odd of [undefined, "", "t=", `t=${seconds}`, `t=${seconds},v1=`, `t=${seconds},v1=zz`, header().slice(0, -2), `v1=${signMessage(body, secret, seconds)}`, header().replace("v1", "v0"), "t=NaN,v1=00"]) {
      expect(isSignedBy(body, odd, secret, now), String(odd)).toBe(false);
    }
    // Somebody without a key is not somebody with an empty key.
    expect(isSignedBy(body, header(seconds, ""), "", now)).toBe(false);
  });

  it("takes one of several signatures, for the day when the company changes its secret", () => {
    expect(isSignedBy(body, `t=${seconds},v1=${signMessage(body, "old", seconds)},v1=${signMessage(body, secret, seconds)}`, secret, now)).toBe(true);
  });
});
