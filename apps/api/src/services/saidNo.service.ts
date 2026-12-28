import { CustomerProfileModel } from "../models/customerProfile.model.js";
import { comparablePhone, isSamePhone } from "../utils/phone-search.js";

type Reached = { person?: string | null; customerEmail?: string | null; customerPhone?: string | null };

/** The key of somebody's notes: their email, or the digits of the phone when nobody ever gave one. */
export const profileKeyOf = ({ person, customerEmail, customerPhone }: Reached) => person || customerEmail || comparablePhone(customerPhone ?? "");

/** Tells who does not want messages, by their email or their phone. Somebody the shop has blocked gets none either. */
export const readWhoSaidNo = async () => {
  const profiles = await CustomerProfileModel.find({ $or: [{ "saidNo.at": { $exists: true } }, { status: "blocked" }] }).select("email phone saidNo").lean();
  const keys = new Set(profiles.map(({ email }) => email));
  const phones = new Set(profiles.flatMap(({ email, phone, saidNo }) => [phone, saidNo?.phone, email.includes("@") ? "" : email]).map((phone) => comparablePhone(phone ?? "")).filter((phone) => phone.length >= 7));
  return (who: Reached) => Boolean((who.person && keys.has(who.person)) || (who.customerEmail && keys.has(who.customerEmail)) || phones.has(comparablePhone(who.customerPhone ?? "")));
};

/** From now on this person gets no more messages that they did not ask for. News about their own orders still comes. */
export const sayNo = async (who: Reached) => {
  const email = profileKeyOf(who);
  if (!email) return;
  await CustomerProfileModel.findOneAndUpdate({ email }, { $set: { saidNo: { at: new Date(), phone: who.customerPhone ?? "" } }, $setOnInsert: { email } }, { upsert: true, runValidators: true });
};

/** They changed their mind, and told the shop. The same phone may have said no under another email. */
export const allowMessages = async ({ email, phone }: { email: string; phone: string }) => {
  const profiles = await CustomerProfileModel.find({ "saidNo.at": { $exists: true } }).select("email saidNo").lean();
  const same = profiles.filter((profile) => profile.email === email || isSamePhone(profile.saidNo?.phone ?? "", phone));
  await CustomerProfileModel.updateMany({ _id: { $in: same.map(({ _id }) => _id) } }, { $unset: { saidNo: 1 } });
};
