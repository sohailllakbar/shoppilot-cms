import { env } from "../config/env.js";
import { requireStoreId } from "../context/tenant-context.js";
import { PaymentAccountModel } from "../models/paymentAccount.model.js";
import { ApiError } from "../utils/api-error.js";
import { logger } from "../utils/logger.js";
import { lockSecret, openSecret } from "../utils/second-step.js";
import { recordAuditLog } from "./audit-log.service.js";
import { allCompanies, companyOf, CompanySaysNo, type CompanyKeys, type PaymentCompany } from "./paymentCompanies.js";

/** With the shop and the company in it, a locked text that is moved to another shop opens nothing there. */
const purposeOf = (company: string) => `shoppilot payment keys ${requireStoreId()} ${company}`;
const lockKeys = (company: string, keys: CompanyKeys) => lockSecret(Buffer.from(JSON.stringify(keys)), env.jwtSecret, purposeOf(company));

/** Null when the server has another secret than on the day they were locked. */
const openKeys = (company: string, locked: string): CompanyKeys | null => {
  const opened = openSecret(locked, env.jwtSecret, purposeOf(company));
  return opened ? (JSON.parse(opened.toString("utf8")) as CompanyKeys) : null;
};

export type OpenAccount = { company: PaymentCompany; keys: CompanyKeys; isTest: boolean };

const withKeys = async (wanted: { company: string } | { isOn: true }): Promise<OpenAccount | null> => {
  const account = await PaymentAccountModel.findOne(wanted).select("+locked").lean();
  const company = account && companyOf(account.company);
  if (!account || !company) return null;
  const keys = openKeys(account.company, account.locked);
  if (!keys) {
    logger.error("The keys of a payment company do not open any more. The owner has to type them again.", { company: account.company, storeId: String(account.storeId) });
    throw new ApiError(503, "Paying by card does not work right now. Please try again later, or choose another way to pay.");
  }
  return { company, keys, isTest: account.isTest };
};

/** The one where shoppers pay now. */
export const accountInUse = () => withKeys({ isOn: true });
/** Also one that is switched off: a shopper may still be on its page. */
export const accountAt = (company: string) => withKeys({ company });

export const takesCards = async () => Boolean(await PaymentAccountModel.exists({ isOn: true }));

type Actor = { userId: string; email: string; storeId: string | null };

const writeDown = (actor: Actor, company: string, what: string) =>
  recordAuditLog({ action: "store.card_account_changed", actorId: actor.userId, actorEmail: actor.email, storeId: actor.storeId, metadata: { company, what } });

const knownCompany = (id: string) => {
  const company = companyOf(id);
  if (!company) throw new ApiError(404, "We do not know this payment company");
  return company;
};

/** What the owner sees. Never the keys, only how each one ends. */
export const listPaymentCompanies = async () => {
  const accounts = await PaymentAccountModel.find({}).lean();
  return allCompanies().map(({ id, name, keyFields }) => {
    const account = accounts.find(({ company }) => company === id);
    return {
      id,
      name,
      keys: keyFields.map((field) => ({ id: field.id, name: field.name, ending: account?.endings.find(({ key }) => key === field.id)?.ending ?? "" })),
      isConnected: Boolean(account),
      isOn: account?.isOn ?? false,
      isTest: account?.isTest ?? false,
      savedAt: account?.savedAt ?? null,
      /** The owner gives this address to the company, so that it can tell us about payments. */
      messagesTo: `/api/card-payments/messages/${id}/${requireStoreId()}`
    };
  });
};

/** An empty field keeps the key from before. */
const mergeKeys = (company: PaymentCompany, typed: CompanyKeys, before: CompanyKeys | null) =>
  Object.fromEntries(
    company.keyFields.map(({ id, name, looksRight }) => {
      const key = typed[id]?.trim() || before?.[id] || "";
      if (!key) throw new ApiError(400, `Please fill in “${name}”`);
      // Never with the key itself in the answer: answers are seen, and written down, in more places than we know.
      if (!looksRight.test(key)) throw new ApiError(400, `This does not look like the “${name}” of ${company.name}. Please copy it again.`);
      return [id, key];
    })
  );

const askAboutKeys = async (company: PaymentCompany, keys: CompanyKeys) => {
  try {
    return await company.tryKeys(keys);
  } catch (error) {
    if (error instanceof CompanySaysNo) throw new ApiError(400, `${company.name} does not know these keys. Please copy them again.`);
    logger.warn("A payment company did not answer about keys", { company: company.id, error: error instanceof Error ? error.message : String(error) });
    throw new ApiError(503, `${company.name} does not answer right now. Please try again in a few minutes.`);
  }
};

/** `endAll` ends every page where somebody could still pay: with other keys we would never hear about that money. */
export const saveKeys = async (id: string, typed: CompanyKeys, actor: Actor, endAll: (company: string) => Promise<void>) => {
  const company = knownCompany(id);
  const account = await PaymentAccountModel.findOne({ company: id }).select("+locked").lean();
  const keys = mergeKeys(company, typed, account ? openKeys(id, account.locked) : null);
  const { isTest } = await askAboutKeys(company, keys);
  if (account) {
    // Switched off meanwhile, so that nobody opens a page with the old keys at the last moment.
    await PaymentAccountModel.updateOne({ company: id }, { isOn: false });
    try {
      await endAll(id);
    } catch (error) {
      await PaymentAccountModel.updateOne({ company: id }, { isOn: account.isOn });
      throw error;
    }
  }

  const endings = company.keyFields.map((field) => ({ key: field.id, ending: keys[field.id]!.slice(-4) }));
  await PaymentAccountModel.updateOne(
    { company: id },
    // Nobody pays with keys for trying out, so with those the card is not offered.
    { $set: { locked: lockKeys(id, keys), endings, isTest, savedAt: new Date(), isOn: !isTest && (account?.isOn ?? false) }, $setOnInsert: { storeId: requireStoreId() } },
    { upsert: true }
  );
  await writeDown(actor, id, account ? "keys changed" : "keys saved");
  return listPaymentCompanies();
};

export const switchCompany = async (id: string, isOn: boolean, actor: Actor) => {
  const company = knownCompany(id);
  const account = await PaymentAccountModel.findOne({ company: id }).lean();
  if (!account) throw new ApiError(409, `Please save your keys of ${company.name} first`);
  if (isOn && account.isTest) throw new ApiError(409, "These keys are only for trying out. Nobody can really pay with them. Please save the real ones first.");

  // Pages that are open at the other company stay good. Its messages are still read.
  if (isOn) await PaymentAccountModel.updateMany({ company: { $ne: id }, isOn: true }, { isOn: false });
  await PaymentAccountModel.updateOne({ company: id }, { isOn });
  await writeDown(actor, id, isOn ? "switched on" : "switched off");
  return listPaymentCompanies();
};

export const removeKeys = async (id: string, actor: Actor, endAll: (company: string) => Promise<void>) => {
  knownCompany(id);
  if (await PaymentAccountModel.exists({ company: id })) {
    await PaymentAccountModel.updateOne({ company: id }, { isOn: false });
    await endAll(id);
    await PaymentAccountModel.deleteOne({ company: id });
    await writeDown(actor, id, "keys removed");
  }
  return listPaymentCompanies();
};
