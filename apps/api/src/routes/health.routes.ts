import { Router } from "express";
import { getDatabaseStatus } from "../config/database.js";

export const healthRouter = Router();

healthRouter.get("/", (_req, res) => {
  const database = getDatabaseStatus();

  res.status(200).json({
    database,
    service: "shoppilot-api",
    status: "ok",
    timestamp: new Date().toISOString()
  });
});
