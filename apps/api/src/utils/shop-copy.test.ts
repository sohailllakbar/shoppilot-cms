import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { hideSecrets, marksIn, moveIds, newMarks, readLine, showSecrets, writeLine } from "./shop-copy.js";

const { ObjectId } = mongoose.mongo;
const product = "665f1a2baaaaaaaaaa000001";
const order = "665f1a2cbbbbbbbbbb000002";
const stranger = "665f1a2bcccccccccc000003";
const marks = new Map([["aaaaaaaaaa", "1111111111"], ["bbbbbbbbbb", "2222222222"]]);
const newProduct = "665f1a2b1111111111000001";

describe("new ids for a copy", () => {
  it("changes every id of the shop, wherever it stands", () => {
    const moved = moveIds(
      { _id: new ObjectId(product), items: [{ product: new ObjectId(product) }], href: `/orders/${order}?from=list`, pick: product, [`stock:${product}`]: 3, note: `See ${product}.` },
      marks
    );
    expect(moved).toEqual({ _id: new ObjectId(newProduct), items: [{ product: new ObjectId(newProduct) }], href: "/orders/665f1a2c2222222222000002?from=list", pick: newProduct, [`stock:${newProduct}`]: 3, note: `See ${newProduct}.` });
  });

  it("leaves alone what is not an id of this shop", () => {
    const same = { by: new ObjectId(stranger), photo: `https://photos.example/${product}/ring.jpg`, html: `<img src="https://photos.example/${product}.jpg">`, photoName: `shoppilot/stores/${product}/uploads/ring`, reference: "123456789012345678901234", long: `x${product}`, at: new Date(5), price: 1200, nothing: null, isOn: true };
    expect(moveIds(same, marks)).toEqual(same);
  });

  it("keeps the order in which things were made", () => {
    const ids = [product, order].map((id) => String((moveIds({ id: new ObjectId(id) }, newMarks([...marksIn([product, order])])) as { id: unknown }).id));
    expect(ids[0]! < ids[1]!).toBe(true);
    expect(ids).not.toContain(product);
  });
});

describe("a line of the file", () => {
  it("comes back as the same record", () => {
    const record = ["Order", { _id: new ObjectId(order), createdAt: new Date("2026-12-28T10:00:00.123Z"), total: 1999.5, count: 3, name: "نور\nline", empty: "", none: null, list: [] }];
    const line = writeLine(record);
    expect(line.trim()).not.toContain("\n");
    expect(readLine(line)).toEqual(record);
  });
});

describe("passwords in the file", () => {
  const person = { email: "a@example.invalid", password: "$2a$hash", secondStep: { secret: "s", codes: ["c"] }, secondStepSince: new Date(1000), passwordResetTokenHash: "r" };

  it("cannot be read from it, and come back on the same server", () => {
    const hidden = hideSecrets(person, "server one");
    expect(Object.keys(hidden)).toEqual(["email", "locked"]);
    expect(JSON.stringify(hidden)).not.toContain("hash");
    const { passwordResetTokenHash: _passing, ...rest } = person;
    expect(showSecrets(readLine(writeLine(hidden)) as typeof hidden, "server one", "useless")).toEqual(rest);
  });

  it("open nothing on another server, or in a file that somebody made up", () => {
    expect(showSecrets(hideSecrets(person, "server one"), "server two", "useless")).toEqual({ email: person.email, password: "useless", secondStepSince: null });
    expect(showSecrets({ email: "a", password: "theirs", locked: "nonsense" }, "server one", "useless")).toEqual({ email: "a", password: "useless", secondStepSince: null });
  });
});
