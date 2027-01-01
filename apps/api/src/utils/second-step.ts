import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt } from "node:crypto";

/**
 * The second step at sign-in: six numbers from an app on the phone, new every half a minute (RFC 6238). Every code
 * app knows them, also those in the phone itself. Nothing is sent, so it costs nothing and works without a signal.
 */

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const seconds = 30;

/** The way code apps want to have a secret: only capital letters and 2 to 7. */
export const toBase32 = (bytes: Buffer) => {
  const bits = [...bytes].map((byte) => byte.toString(2).padStart(8, "0")).join("");
  return (bits.match(/.{1,5}/g) ?? []).map((five) => letters[parseInt(five.padEnd(5, "0"), 2)]).join("");
};

export const newSecret = () => randomBytes(20);

/** What the QR code says. The app on the phone shows the first part as its name. */
export const codeAppAddress = (secret: Buffer, email: string) =>
  `otpauth://totp/ShopPilot:${encodeURIComponent(email)}?secret=${toBase32(secret)}&issuer=ShopPilot`;

const stepOf = (now: number) => Math.floor(now / 1000 / seconds);

export const codeAt = (secret: Buffer, step: number) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = createHmac("sha1", secret).update(counter).digest();
  const place = hash[hash.length - 1]! & 15;
  return String((hash.readUInt32BE(place) & 0x7fffffff) % 1_000_000).padStart(6, "0");
};

/**
 * The half minute that a code belongs to, or nothing. One before and one after count too: clocks are never quite
 * the same, and people type slowly.
 */
export const matchingStep = (secret: Buffer, code: string, now = Date.now()) => [0, -1, 1].map((shift) => stepOf(now) + shift).find((step) => codeAt(secret, step) === code) ?? null;

// No letters and numbers that look alike on paper.
const spareLetters = "abcdefghjkmnpqrstuvwxyz23456789";
export const spareCodeCount = 10;

/** For the day when the phone is lost. Each works once. */
export const newSpareCodes = () =>
  Array.from({ length: spareCodeCount }, () => Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => spareLetters[randomInt(spareLetters.length)]).join("")).join("-"));

/** People leave out the lines, or write capital letters. */
export const tidyCode = (typed: string) => typed.replace(/[^a-z\d]/gi, "").toLowerCase();

/** Only this is kept of a spare code. Twelve random letters are far too many to try them all. */
export const hashSpareCode = (code: string) => createHash("sha256").update(tidyCode(code)).digest("hex");

/** Each purpose has a key of its own, so what was locked for one never opens as another. */
const lockKey = (serverSecret: string, purpose: string) => Buffer.from(hkdfSync("sha256", serverSecret, "", purpose, 32));
const secondStep = "shoppilot second step";

/** A copy of the database alone must not be enough to make codes, so the secret is locked with the one of the server. */
export const lockSecret = (secret: Buffer, serverSecret: string, purpose = secondStep) => {
  const start = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", lockKey(serverSecret, purpose), start);
  return Buffer.concat([start, cipher.update(secret), cipher.final(), cipher.getAuthTag()]).toString("base64");
};

/** Nothing when the secret of the server is another one than back then. */
export const openSecret = (locked: string, serverSecret: string, purpose = secondStep) => {
  const bytes = Buffer.from(locked, "base64");
  try {
    const decipher = createDecipheriv("aes-256-gcm", lockKey(serverSecret, purpose), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(-16));
    return Buffer.concat([decipher.update(bytes.subarray(12, -16)), decipher.final()]);
  } catch {
    return null;
  }
};
