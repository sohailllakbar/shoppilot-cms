/**
 * Runs every verify-*.ts check against the database in MONGODB_URI, three at a time, and starts its
 * own copy of the API for the ones that call it. Every check uses its own temporary store and
 * deletes it afterwards.
 *
 *   pnpm --filter @shoppilot/api run verify            all of them
 *   pnpm --filter @shoppilot/api run verify money rbac  only the ones with these words in the name
 */
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const folder = dirname(fileURLToPath(import.meta.url));
const port = process.env.VERIFY_API_PORT ?? "4199";
const apiUrl = `http://localhost:${port}`;
const atOnce = 3;
const timeLimitMs = 3 * 60 * 1000;
const environment = { ...process.env, API_BASE_URL: apiUrl, API_PORT: port };

const startFile = (file: string) => spawn(process.execPath, ["--import", "tsx", file], { cwd: join(folder, "../.."), env: environment });

const waitForApi = async () => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const ready = await fetch(`${apiUrl}/health`).then((response) => response.ok, () => false);
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("The API did not start within a minute");
};

const runCheck = (name: string) =>
  new Promise<boolean>((resolve) => {
    const startedAt = Date.now();
    const check = startFile(join(folder, `${name}.ts`));
    let output = "";
    check.stdout.on("data", (chunk) => (output += chunk));
    check.stderr.on("data", (chunk) => (output += chunk));
    const timer = setTimeout(() => {
      output += `\nStopped: still running after ${timeLimitMs / 1000} seconds.`;
      check.kill();
    }, timeLimitMs);

    check.on("close", (code) => {
      clearTimeout(timer);
      const passed = output.split("PASSED").length - 1;
      console.log(`${code === 0 ? "ok    " : "FAILED"} ${name} (${passed} checks, ${Math.round((Date.now() - startedAt) / 1000)} s)`);
      if (code !== 0) console.log(output.split("\n").slice(-15).join("\n"));
      resolve(code === 0);
    });
  });

const run = async () => {
  const words = process.argv.slice(2);
  const waiting = readdirSync(folder)
    .filter((file) => file.startsWith("verify-") && file.endsWith(".ts"))
    .map((file) => file.replace(".ts", ""))
    .filter((name) => words.length === 0 || words.some((word) => name.includes(word)));
  if (waiting.length === 0) throw new Error("No check has that name");

  const total = waiting.length;
  const api = startFile(join(folder, "../server.ts"));
  let failures = 0;

  try {
    await waitForApi();
    await Promise.all(
      Array.from({ length: atOnce }, async () => {
        for (let name = waiting.shift(); name; name = waiting.shift()) if (!(await runCheck(name))) failures += 1;
      })
    );
  } finally {
    api.kill();
  }

  console.log(failures ? `\n${failures} of ${total} failed` : `\nAll ${total} passed`);
  process.exitCode = failures ? 1 : 0;
};

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
