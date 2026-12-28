import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { qrCode } from "../../../admin/app/lib/qr.js";
import { codeAppAddress } from "./second-step.js";

const draw = (text: string) => qrCode(text)!.map((row) => row.map(Number).join("")).join("\n");

describe("the picture for the code app", () => {
  // This very picture was read with OpenCV when it was made. Another one may be fine too: read it first.
  it("is the one that a reader understood", () => {
    const picture = draw("otpauth://totp/ShopPilot:noor%40example.com?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=ShopPilot");
    expect(createHash("sha256").update(picture).digest("hex")).toBe("b9ca7b6c2b24b55d071d2c9e4db99b320cececa7ed677603992d168c3d00705e");
  });

  it("grows with the text, and says when a text is too long", () => {
    expect(qrCode("A")).toHaveLength(21);
    expect(qrCode("x".repeat(213))).toHaveLength(57);
    expect(qrCode("x".repeat(214))).toBeNull();
  });

  it("has room for a long email", () => {
    expect(qrCode(codeAppAddress(Buffer.alloc(20, 7), `${"long.name.".repeat(6)}@a-very-long-company-name.example.com`))).not.toBeNull();
  });
});
