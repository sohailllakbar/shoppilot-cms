/**
 * Checks messages and the newsletter list: a message stays "to answer" until somebody answered it, a
 * phone number is found however it was written, the notification leads to that message, and the list to
 * download only holds people who still want news.
 *
 *   pnpm --filter @shoppilot/api run verify messages
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { tenantContextStorage } from "../context/tenant-context.js";
import { NotificationModel } from "../models/notification.model.js";
import { StoreModel } from "../models/store.model.js";
import { UserModel } from "../models/user.model.js";
import { createContactMessage, listContactMessages, markContactMessageAsRead, updateContactMessageStatus } from "../services/contact.service.js";
import { listActiveSubscribers, listSubscribers, subscribeNewsletter, updateSubscriberStatus } from "../services/newsletter.service.js";
import { createContactMessageSchema, listContactMessagesSchema } from "../validations/contact.validation.js";
import { listActiveSubscribersSchema, listSubscribersSchema, subscribeNewsletterSchema } from "../validations/newsletter.validation.js";
import { removeTestStore } from "./removeTestStore.js";

const check = (isRight: boolean, message: string) => {
  if (!isRight) throw new Error(`FAILED: ${message}`);
  console.log(`PASSED: ${message}`);
};
const list = (query: Record<string, string>) => listContactMessages(listContactMessagesSchema.parse({ query }).query);
const names = async (query: Record<string, string>) => (await list(query)).messages.map(({ name }) => name).sort().join();

const run = async () => {
  await connectDatabase();
  const stamp = Date.now();
  const store = await StoreModel.create({ name: "Verify Messages", slug: `verify-messages-${stamp}`, status: "active" });
  try {
    await tenantContextStorage.run({ storeId: store.id, role: null, userId: null, isPlatformAdmin: false }, async () => {
      const owner = await UserModel.create({ name: "Owner", email: `verify-messages-${stamp}@example.invalid`, password: `Verify-${stamp}`, role: "store_admin", staffTier: "owner", storeId: store._id });
      const write = (name: string, phone: string) =>
        createContactMessage(createContactMessageSchema.parse({ body: { name, phone, email: `${name.toLowerCase()}@example.invalid`, subject: "A question", message: "Is the lamp back soon?" } }).body, {});
      const [hina, , junk] = await Promise.all([write("Hina", "+92 300 1234567"), write("Omar", "0321-7654321"), write("Junk", "")]);

      check((await names({ folder: "open" })) === "Hina,Junk,Omar", "new messages wait for an answer");
      check((await NotificationModel.countDocuments({ actionUrl: `/contact/${hina!.id}` })) === 1, "the notification leads to its own message");
      await markContactMessageAsRead(hina!.id, { isRead: true }, owner.id);
      check((await names({ folder: "open" })) === "Hina,Junk,Omar", "a message that was only read still waits for an answer");
      await updateContactMessageStatus(hina!.id, { status: "replied" }, owner.id);
      await updateContactMessageStatus(junk!.id, { status: "spam" }, owner.id);
      check((await names({ folder: "open" })) === "Omar" && (await names({ folder: "answered" })) === "Hina" && (await names({ folder: "spam" })) === "Junk", "every message is in one place only");
      const { summary } = await list({});
      check([summary.open, summary.answered, summary.spam, summary.unread].join() === "1,1,1,1", "the numbers say the same, and spam does not count as unread");
      check((await names({ search: "0300 1234567" })) === "Hina" && (await names({ search: "+92 321 7654321" })) === "Omar", "a phone number is found with and without the code of the country");
      check((await names({ search: "lamp", folder: "open" })) === "Omar", "a word is only looked for in the messages on screen");

      const signUp = (email: string) => subscribeNewsletter(subscribeNewsletterSchema.parse({ body: { email } }).body, {});
      const [, stopped] = await Promise.all([signUp("stays@example.invalid"), signUp("stopped@example.invalid")]);
      await updateSubscriberStatus(stopped!.id, { status: "unsubscribed" }, owner.id);
      const { subscribers } = await listActiveSubscribers(listActiveSubscribersSchema.parse({ query: { limit: "10000" } }).query);
      check(subscribers.map(({ email }) => email).join() === "stays@example.invalid", "the list to download leaves out people who stopped the news");
      check(!("ipAddress" in subscribers[0]!), "and it holds nothing that a mail program does not need");
      const { counts } = await listSubscribers(listSubscribersSchema.parse({ query: { status: "blocked" } }).query);
      check([counts.subscribed, counts.unsubscribed, counts.blocked].join() === "1,1,0", "the numbers count the whole list, not only what is on screen");
    });
  } finally {
    await removeTestStore(store);
    await disconnectDatabase();
  }
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
