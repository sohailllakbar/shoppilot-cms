/**
 * Makes the platform admin, who creates the stores, or gives this admin a new password. It asks for the
 * email and the password. A second step at sign-in is switched off then: set it up again afterwards. Also switches off the old admin whose password was in the public code.
 *
 *   pnpm --filter @shoppilot/api run create-admin
 *
 * Without a keyboard, for example on GitHub, set PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD.
 */
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { publicLogin } from "../config/public-login.js";
import { UserModel } from "../models/user.model.js";
import { endSessions } from "../services/adminSession.service.js";
import { clearSecondStepOf } from "../services/secondStep.service.js";

const ask = async (question: string, isSecret = false) => {
  if (!stdin.isTTY) throw new Error("Set PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD, or run this in a terminal");
  // What is typed goes through here, so a password can stay off the screen.
  let isHidden = false;
  const screen = new Writable({
    write: (text, _encoding, done) => {
      if (!isHidden) stdout.write(text);
      done();
    }
  });
  const reader = createInterface({ input: stdin, output: screen, terminal: true });
  const answering = reader.question(question);
  isHidden = isSecret;
  const answer = await answering;
  reader.close();
  if (isSecret) stdout.write("\n");
  return answer;
};

const readEmail = async () => {
  const email = (process.env.PLATFORM_ADMIN_EMAIL || (await ask("Email: "))).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("This is not an email address");
  if (email === publicLogin.email) throw new Error("Please use your own email address");
  return email;
};

const readPassword = async () => {
  const given = process.env.PLATFORM_ADMIN_PASSWORD;
  const password = given || (await ask("Password (it stays invisible while you type): ", true));
  if (password.length < 12) throw new Error("The password needs at least 12 characters. This account can open every store.");
  if (password === publicLogin.password) throw new Error("This password is in the public code. Please choose another one.");
  if (!given && password !== (await ask("The same password again: ", true))) throw new Error("The two passwords are not the same");
  return password;
};

const switchOffPublicLogin = async () => {
  const old = await UserModel.findOne({ email: publicLogin.email, isActive: true }).setOptions({ skipTenantScope: true });
  if (!old) return;
  old.isActive = false;
  await old.save();
  await endSessions(old.id);
  console.log(`Switched off ${old.email}: its password was in the public code.`);
};

const run = async () => {
  const email = await readEmail();
  const password = await readPassword();
  await connectDatabase().catch((error: unknown) => {
    throw new Error(`The database cannot be reached. Check MONGODB_URI and the Network Access of the database. (${error instanceof Error ? error.message : String(error)})`);
  });

  const existing = await UserModel.findOne({ email, role: { $ne: "customer" } }).setOptions({ skipTenantScope: true });
  if (existing && existing.role !== "platform_admin") throw new Error("This email already belongs to somebody who works in a store. Please use another one.");

  if (existing) {
    existing.password = password;
    existing.passwordChangedAt = new Date();
    existing.isActive = true;
    await existing.save();
    // Whoever runs this has the keys of the server, so it is also the way back in after a lost phone.
    if (existing.secondStepSince) await clearSecondStepOf(existing);
    await endSessions(existing.id);
    console.log(`${email} has a new password. Everybody who was signed in with this account has to sign in again.`);
  } else {
    await UserModel.create({ name: "Platform Admin", email, password, role: "platform_admin", storeId: null, isActive: true });
    console.log(`${email} can now sign in to the admin and create stores.`);
  }

  await switchOffPublicLogin();
};

run()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(disconnectDatabase);
