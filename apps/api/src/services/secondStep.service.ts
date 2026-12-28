import { env } from "../config/env.js";
import { UserModel, type UserDocument } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { accountNoticeEmail } from "../utils/email-templates.js";
import { logger } from "../utils/logger.js";
import { sendEmail } from "../utils/mailer.js";
import { codeAppAddress, hashSpareCode, lockSecret, matchingStep, newSecret, newSpareCodes, openSecret, tidyCode, toBase32 } from "../utils/second-step.js";
import { endSessions } from "./adminSession.service.js";

const everywhere = { skipTenantScope: true };
const setUpMinutes = 30;
/** After so many wrong codes in a row somebody else is typing, and they know the password. */
const mostWrong = 10;
const pauseMs = 12 * 60 * 60 * 1000;

const findUser = async (userId: string) => {
  const user = await UserModel.findById(userId).select("+password +secondStep").setOptions(everywhere);
  if (!user || !user.isActive) throw new ApiError(401, "Authentication required");
  return user;
};

const checkPassword = async (user: UserDocument, password: string) => {
  if (!(await user.comparePassword(password))) throw new ApiError(400, "This is not your password");
};

const mail = (user: UserDocument, title: string, text: string) =>
  void sendEmail({ to: user.email, ...accountNoticeEmail({ title, text }) }).catch((error: unknown) => logger.error("Could not email about an account", { error: error instanceof Error ? error.message : String(error) }));

/** Counts a try before it is looked at, so that a thousand guesses at the same moment do not all go through. */
const countTry = async (user: UserDocument) => {
  const longAgo = new Date(Date.now() - pauseMs);
  await UserModel.updateOne({ _id: user._id, "secondStep.wrong": { $gte: mostWrong }, "secondStep.wrongAt": { $lt: longAgo } }, { $set: { "secondStep.wrong": 0 } }).setOptions(everywhere);
  const counted = await UserModel.findOneAndUpdate({ _id: user._id, "secondStep.wrong": { $lt: mostWrong } }, { $inc: { "secondStep.wrong": 1 }, $set: { "secondStep.wrongAt": new Date() } }, { returnDocument: "after" })
    .select("+secondStep")
    .setOptions(everywhere);
  if (!counted) throw new ApiError(429, "Too many wrong codes. Please use one of your spare codes, or try again tomorrow.");
  return counted.secondStep?.wrong ?? 1;
};

/**
 * Six numbers from the app, or a spare code. Each is good for one time, also when two people send the same one at
 * the same moment: only the first change of the record counts.
 */
export const checkCode = async (user: UserDocument, typed: string) => {
  const own = user.secondStep;
  const code = tidyCode(typed);
  const isAppCode = /^\d{6}$/.test(code);
  if (!own?.secret) throw new ApiError(400, "The second step is not switched on");

  if (!isAppCode) {
    const { modifiedCount } = await UserModel.updateOne({ _id: user._id, "secondStep.codes": hashSpareCode(code) }, { $pull: { "secondStep.codes": hashSpareCode(code) }, $set: { "secondStep.wrong": 0 } }).setOptions(everywhere);
    if (!modifiedCount) throw new ApiError(400, "This code is not right. Type the 6 numbers from your code app, or a spare code that you have not used yet.");
    return;
  }

  const secret = openSecret(own.secret, env.jwtSecret);
  if (!secret) throw new ApiError(400, "The codes of your app do not work anymore, because the server has new keys. Please use one of your spare codes, then set it up again.");

  const tries = await countTry(user);
  const step = matchingStep(secret, code);
  if (step === null) {
    if (tries === mostWrong) mail(user, "Somebody may know your password", "Somebody typed your right password, and then ten wrong codes. If it was not you, please sign in and change your password now. Nobody got in.");
    throw new ApiError(400, "This code is not right. Please type the newest one from your code app.");
  }

  const { modifiedCount } = await UserModel.updateOne({ _id: user._id, "secondStep.lastStep": { $lt: step } }, { $set: { "secondStep.lastStep": step, "secondStep.wrong": 0 } }).setOptions(everywhere);
  if (!modifiedCount) throw new ApiError(400, "This code was used already. Please wait for the next one.");
};

export const readSecondStep = async (userId: string) => {
  const user = await findUser(userId);
  return { isOn: Boolean(user.secondStepSince), since: user.secondStepSince ?? null, spareCodesLeft: user.secondStep?.codes?.length ?? 0 };
};

/** Asks for the password: a computer that was left open must not be enough to lock its owner out. */
export const startSecondStep = async (userId: string, password: string) => {
  const user = await findUser(userId);
  await checkPassword(user, password);
  if (user.secondStepSince) throw new ApiError(409, "The second step is on already");
  const secret = newSecret();
  await UserModel.updateOne({ _id: user._id }, { $set: { secondStep: { pending: lockSecret(secret, env.jwtSecret), pendingAt: new Date() } } }).setOptions(everywhere);
  return { secret: toBase32(secret), address: codeAppAddress(secret, user.email) };
};

/** On only after a first right code, so nobody is locked out by a picture that was not read. */
export const confirmSecondStep = async (userId: string, typed: string) => {
  const user = await findUser(userId);
  const { pending, pendingAt } = user.secondStep ?? {};
  const secret = pending && Date.now() - (pendingAt?.getTime() ?? 0) < setUpMinutes * 60 * 1000 ? openSecret(pending, env.jwtSecret) : null;
  if (!secret || user.secondStepSince) throw new ApiError(409, "This took too long. Please start again.");
  const step = matchingStep(secret, tidyCode(typed));
  if (step === null) throw new ApiError(400, "This code is not right. Please type the newest one from your code app.");

  const spareCodes = newSpareCodes();
  const { modifiedCount } = await UserModel.updateOne(
    { _id: user._id, secondStepSince: null, "secondStep.pending": pending },
    { $set: { secondStepSince: new Date(), secondStep: { secret: pending, lastStep: step, wrong: 0, codes: spareCodes.map(hashSpareCode) } } }
  ).setOptions(everywhere);
  if (!modifiedCount) throw new ApiError(409, "This took too long. Please start again.");
  return { spareCodes };
};

const clear = (user: UserDocument) => UserModel.updateOne({ _id: user._id }, { $set: { secondStepSince: null }, $unset: { secondStep: 1 } }).setOptions(everywhere);

export const stopSecondStep = async (userId: string, password: string, code: string) => {
  const user = await findUser(userId);
  await checkPassword(user, password);
  await checkCode(user, code);
  await clear(user);
  mail(user, "The second step is off", "Your password alone is enough to sign in now. If this was not you, please change your password at once.");
};

/** The old ones stop working. */
export const renewSpareCodes = async (userId: string, password: string, code: string) => {
  const user = await findUser(userId);
  await checkPassword(user, password);
  await checkCode(user, code);
  const spareCodes = newSpareCodes();
  await UserModel.updateOne({ _id: user._id }, { $set: { "secondStep.codes": spareCodes.map(hashSpareCode) } }).setOptions(everywhere);
  return { spareCodes };
};

/** Somebody has lost their phone and the spare codes, and another person helps. Whoever has that phone is signed out. */
export const clearSecondStepOf = async (user: UserDocument) => {
  await clear(user);
  await endSessions(user.id);
  mail(user, "The second step is off", "Somebody who looks after your shop has switched it off, so that you can sign in without your code app. Please sign in and set it up again. If you did not ask for this, talk to them.");
};
