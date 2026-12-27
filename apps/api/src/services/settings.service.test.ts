import { beforeEach, describe, expect, it, vi } from "vitest";
import { tenantContextStorage } from "../context/tenant-context.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { getStoreSettings, resetStoreSettings, updateStoreSettings } from "./settings.service.js";

const inStore = <T>(task: () => Promise<T>) => tenantContextStorage.run({ storeId: "665f1a2b3c4d5e6f7a8b9c0d", role: null, userId: null, isPlatformAdmin: false }, task);

describe("the settings a shop starts with", () => {
  const write = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    write.mockReset();
    vi.spyOn(SettingsModel, "findOneAndUpdate").mockImplementation(((_filter: object, change: Record<string, unknown>) => write(change)) as never);
    vi.spyOn(StoreModel, "findById").mockReturnValue({ select: () => ({ lean: async () => ({ name: "Noor Studio" }) }) } as never);
  });

  it("have its own name everywhere, and no words about this software", async () => {
    vi.spyOn(SettingsModel, "findOne").mockResolvedValue(null as never);
    await inStore(getStoreSettings);
    const { $setOnInsert: first } = write.mock.calls[0]![0] as { $setOnInsert: Record<string, unknown> };
    // The empty ones show the name of the moment.
    expect(first).toMatchObject({ storeName: "Noor Studio", metaTitle: "", copyrightText: "", storeDescription: "" });
    expect(JSON.stringify(first)).not.toMatch(/shoppilot/i);
  });

  it("go back to the shop's own name after a reset", async () => {
    await inStore(() => resetStoreSettings("665f1a2b3c4d5e6f7a8b9c01"));
    expect(write.mock.calls[0]![0]).toMatchObject({ $set: { storeName: "Noor Studio", updatedBy: "665f1a2b3c4d5e6f7a8b9c01" } });
  });

  it("are only read when they are there already", async () => {
    vi.spyOn(SettingsModel, "findOne").mockResolvedValue({ storeName: "Old name" } as never);
    await expect(inStore(getStoreSettings)).resolves.toMatchObject({ storeName: "Old name" });
    expect(write).not.toHaveBeenCalled();
  });
});

describe("a new name for the shop", () => {
  const saved = async (current: object, input: object) => {
    const write = vi.fn();
    vi.restoreAllMocks();
    vi.spyOn(SettingsModel, "findOne").mockResolvedValue({ storeName: "Noor Studio", ...current } as never);
    vi.spyOn(SettingsModel, "findOneAndUpdate").mockImplementation(((_filter: object, change: Record<string, unknown>) => write(change)) as never);
    await inStore(() => updateStoreSettings(input as never, "665f1a2b3c4d5e6f7a8b9c01"));
    return (write.mock.calls[0]![0] as { $set: Record<string, unknown> }).$set;
  };
  const made = { metaTitle: "Noor Studio", copyrightText: "© 2026 Noor Studio. All rights reserved." };

  it("also goes into the texts that were made from the old one", async () => {
    await expect(saved(made, { storeName: "Noor", ...made })).resolves.toMatchObject({ storeName: "Noor", metaTitle: "", copyrightText: "" });
    await expect(saved(made, { storeName: "Noor" })).resolves.toMatchObject({ metaTitle: "", copyrightText: "" });
  });

  it("leaves the owner's own words alone", async () => {
    const own = { metaTitle: "Noor Studio | Handmade clothes", copyrightText: "© 2026 Noor Studio Ltd. All rights reserved." };
    await expect(saved(own, { storeName: "Noor", ...own })).resolves.toMatchObject(own);
    await expect(saved(made, { storeName: "Noor Studio", ...made })).resolves.toMatchObject(made);
  });
});
