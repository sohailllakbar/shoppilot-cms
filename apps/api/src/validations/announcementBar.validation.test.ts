import { describe, expect, it } from "vitest";
import { updateAnnouncementBarSettingsSchema, updateAnnouncementItemSchema } from "./announcementBar.validation.js";

describe("saving a part of the announcement bar", () => {
  it("changes only what was sent", () => {
    const parsed = updateAnnouncementBarSettingsSchema.parse({ body: { isEnabled: false } });
    expect(JSON.parse(JSON.stringify(parsed.body))).toEqual({ isEnabled: false });
  });

  it("still keeps the owner's own sign and words", () => {
    const parsed = updateAnnouncementBarSettingsSchema.parse({ body: { separator: "|", countdownLabel: "Sale ends in" } });
    expect(parsed.body).toMatchObject({ separator: "|", countdownLabel: "Sale ends in" });
  });

  it("does not reset a message that is only hidden", () => {
    const parsed = updateAnnouncementItemSchema.parse({ params: { id: "6b2df89ba3f7572af776f725" }, body: { isActive: false } });
    expect(JSON.parse(JSON.stringify(parsed.body))).toEqual({ isActive: false });
  });
});
