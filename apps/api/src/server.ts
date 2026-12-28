import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { startAddressClock } from "./services/ownAddress.service.js";
import { startSaleClock } from "./services/sale.service.js";
import { logger } from "./utils/logger.js";

const app = createApp();

const connectAttempts = 10;
const retryDelayMs = 5000;

// The database is often briefly out of reach when a machine or network has only just come up.
// After a couple of minutes it is a real problem, and exiting lets the host report and restart us.
// On a developer's computer nobody restarts it, so there it keeps trying.
const connectWithRetry = async () => {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await connectDatabase();
    } catch (error) {
      if (env.nodeEnv === "production" && attempt >= connectAttempts) throw error;
      logger.warn("Database not reachable, trying again", { attempt, error: error instanceof Error ? error.message : String(error) });
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
};

const startServer = async () => {
  try {
    await connectWithRetry();

    const server = app.listen(env.apiPort, () => {
      logger.info("ShopPilot API listening", {
        nodeEnv: env.nodeEnv,
        port: env.apiPort
      });
    });

    startSaleClock();
    startAddressClock();

    const shutdown = async (signal: NodeJS.Signals) => {
      logger.info("Shutdown signal received", { signal });

      server.close(async (error) => {
        if (error) {
          logger.error("Error while closing HTTP server", { error: error.message });
          process.exit(1);
        }

        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    logger.error("Failed to start ShopPilot API", {
      error: error instanceof Error ? error.message : error
    });
    process.exit(1);
  }
};

void startServer();
