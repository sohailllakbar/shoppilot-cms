import { createServer } from "node:http";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { startAddressClock } from "./services/ownAddress.service.js";
import { startSaleClock } from "./services/sale.service.js";
import { logger } from "./utils/logger.js";

const app = createApp();

const connectAttempts = 10;
const retryDelayMs = 5000;
// Longer than the front servers of hosting companies wait (usually 60 seconds). When this one hangs up first,
// a request that is just on its way is lost, and the shopper sees "502". It also saves phones a new call each time.
const keepLineOpenMs = 65_000;
// So many may wait until their line is opened. More are turned away, and try again only seconds later.
const mostWaitingLines = 2048;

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

    const server = createServer({ keepAliveTimeout: keepLineOpenMs, headersTimeout: keepLineOpenMs + 1000 }, app).listen({ port: env.apiPort, backlog: mostWaitingLines }, () => {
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
