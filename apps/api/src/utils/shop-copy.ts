import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { lockSecret, openSecret } from "./second-step.js";

/**
 * The file with a copy of a whole shop: one line for each record, packed with gzip.
 *
 *   {"kind":"shoppilot-shop", ...}      what is in it, and the shop itself
 *   ["Product",{...}]                   one record
 *   {"end":true,"records":123}          without this line the file is not complete
 */
export const copyKind = "shoppilot-shop";
export const copyFormat = 1;

const { EJSON, ObjectId } = mongoose.mongo.BSON;

export type Raw = Record<string, unknown>;
export type CopyHead = {
  kind: typeof copyKind;
  format: number;
  madeAt: Date;
  /** The middle parts of all ids in the file. See `moveIds`. */
  marks: string[];
  counts: Record<string, number>;
  store: Raw;
};

export const writeLine = (value: unknown) => `${EJSON.stringify(value)}\n`;
export const readLine = (line: string): unknown => EJSON.parse(line);

/**
 * An id is a moment (8 letters), a mark of the program that made it (10), and a number that counts up (6). Two shops
 * cannot hold the same id. So a copy gets new marks, and nothing else changes: whatever pointed to a record still
 * does, and the newest one is still the newest.
 */
const markOf = (id: string) => id.slice(8, 18);
export const marksIn = (ids: Iterable<unknown>) => {
  const marks = new Set<string>();
  for (const id of ids) marks.add(markOf(String(id)));
  return marks;
};
export const newMarks = (marks: string[]) => new Map(marks.map((mark) => [mark, randomBytes(5).toString("hex")]));

// The address and the name of a photo hold the id of the shop too, and there it must stay (see upload.controller.ts).
const addressOrId = /https?:\/\/[^\s"'<>)]+|\bshoppilot\/[^\s"'<>)]+|\b[0-9a-f]{24}\b/g;

export const moveIds = (value: unknown, marks: Map<string, string>): unknown => {
  const moveId = (id: string) => {
    const mark = marks.get(markOf(id));
    return mark ? id.slice(0, 8) + mark + id.slice(18) : id;
  };
  const moveText = (text: string) => (text.length < 24 ? text : text.replace(addressOrId, (found) => (found.length === 24 ? moveId(found) : found)));
  const move = (each: unknown): unknown => {
    if (typeof each === "string") return moveText(each);
    if (Array.isArray(each)) return each.map(move);
    if (!each || typeof each !== "object" || each instanceof Date) return each;
    if (each instanceof ObjectId) return new ObjectId(moveId(each.toHexString()));
    // Other things of the database, such as an exact number.
    if ("_bsontype" in each) return each;
    return Object.fromEntries(Object.entries(each).map(([key, inside]) => [moveText(key), move(inside)]));
  };
  return move(value);
};

/** What a person signs in with. In the file only the server that made it can read this. */
const secretFields = ["password", "secondStep", "secondStepSince"] as const;
const passingFields = ["passwordResetTokenHash", "passwordResetExpiresAt"] as const;

export const hideSecrets = (user: Raw, serverSecret: string): Raw => {
  const shown = { ...user };
  for (const field of [...secretFields, ...passingFields]) delete shown[field];
  const secrets = Object.fromEntries(secretFields.map((field) => [field, user[field] ?? null]));
  return { ...shown, locked: lockSecret(Buffer.from(EJSON.stringify(secrets)), serverSecret) };
};

/** On another server nobody knows the passwords: then everybody gets one that opens nothing, and asks for a new one. */
export const showSecrets = ({ locked, ...user }: Raw, serverSecret: string, uselessPassword: string): Raw => {
  const opened = typeof locked === "string" ? openSecret(locked, serverSecret) : null;
  const secrets = opened ? (EJSON.parse(opened.toString("utf8")) as Raw) : null;
  if (typeof secrets?.password !== "string") return { ...user, password: uselessPassword, secondStepSince: null };
  const { password, secondStep, secondStepSince } = secrets;
  return { ...user, password, secondStepSince, ...(secondStep ? { secondStep } : {}) };
};
