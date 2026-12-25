import { beforeEach, describe, expect, it, vi } from "vitest";
import { tenantContextStorage } from "../context/tenant-context.js";
import { SettingsModel } from "../models/settings.model.js";
import { StoreModel } from "../models/store.model.js";
import { getStoreSettings, resetStoreSettings } from "./settings.service.js";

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
    expect(first).toMatchObject({ storeName: "Noor Studio", metaTitle: "Noor Studio", storeDescription: "" });
    expect(first.copyrightText).toContain("Noor Studio");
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
