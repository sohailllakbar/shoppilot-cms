import { Query } from "mongoose";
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

it("a new Instagram page takes the place of the old one, and the rest stays", async () => {
  vi.restoreAllMocks();
  const saved = SettingsModel.hydrate({ _id: "665f1a2b3c4d5e6f7a8b9c02", storeName: "Noor", socialLinks: { instagram: "https://old.test/noor", whatsapp: "0300 1234567" } });
  vi.spyOn(SettingsModel, "findOne").mockResolvedValue(saved as never);
  // What the database would get: MongoDB sees the change only after Mongoose has read it.
  const write = vi.spyOn(Query.prototype, "exec").mockResolvedValue(null);
  await inStore(() => updateStoreSettings({ socialLinks: { instagram: "https://new.test/noor" } } as never, "665f1a2b3c4d5e6f7a8b9c01"));
  const query = write.mock.contexts[0] as unknown as { _castUpdate: (update: unknown) => { $set: { socialLinks: Record<string, string> } }; getUpdate: () => unknown };
  expect(JSON.parse(JSON.stringify(query._castUpdate(query.getUpdate()).$set.socialLinks))).toMatchObject({ instagram: "https://new.test/noor", whatsapp: "0300 1234567" });

  await inStore(() => updateStoreSettings({ deliveryFee: 100 } as never, "665f1a2b3c4d5e6f7a8b9c01"));
  expect((write.mock.contexts[1] as unknown as typeof query).getUpdate()).not.toHaveProperty("$set.socialLinks");
});
