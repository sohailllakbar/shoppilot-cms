import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Made-up values, so the tests run on any computer and can never reach a real database or mail
    // server, even when a .env file is present.
    env: {
      NODE_ENV: "test",
      CLIENT_URL: "http://localhost:3000",
      JWT_SECRET: "test-only-secret-that-signs-nothing-real",
      MONGODB_URI: "mongodb://127.0.0.1:1/tests-must-not-connect",
      SMTP_HOST: "",
      SMTP_PORT: ""
    },
    include: ["src/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000
  }
});
