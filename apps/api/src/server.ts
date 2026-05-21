import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

const app = createApp();

const startServer = async () => {
  try {
    await connectDatabase();

    const server = app.listen(env.apiPort, () => {
      logger.info("ShopPilot API listening", {
        nodeEnv: env.nodeEnv,
        port: env.apiPort
      });
    });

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
