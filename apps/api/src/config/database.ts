import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "../utils/logger.js";

type DatabaseStatus = {
  state: "disconnected" | "connected" | "connecting" | "disconnecting" | "unknown";
  readyState: number;
};

const readyStateLabels: Record<number, DatabaseStatus["state"]> = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting"
};

export const getDatabaseStatus = (): DatabaseStatus => {
  const readyState = mongoose.connection.readyState;

  return {
    state: readyStateLabels[readyState] ?? "unknown",
    readyState
  };
};

export const connectDatabase = async () => {
  mongoose.set("strictQuery", true);

  await mongoose.connect(env.mongodbUri, {
    serverSelectionTimeoutMS: 10000
  });

  logger.info("MongoDB connected");
};

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
  logger.info("MongoDB disconnected");
};
