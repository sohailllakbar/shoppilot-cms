import express from "express";
import { errorMiddleware } from "./middleware/error.middleware.js";
import { notFoundMiddleware } from "./middleware/not-found.middleware.js";
import { authRouter } from "./routes/auth.routes.js";
import { healthRouter } from "./routes/health.routes.js";

export const createApp = () => {
  const app = express();

  app.use(express.json());

  app.use("/api/auth", authRouter);
  app.use("/health", healthRouter);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
