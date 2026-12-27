import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";
import { withLocalShops } from "../utils/allowed-origin.js";

const envFilePath = resolve(dirname(fileURLToPath(import.meta.url)), "../../.env");

config({
  path: envFilePath
});

const nodeEnvironments = ["development", "test", "production"] as const;

type NodeEnvironment = (typeof nodeEnvironments)[number];

type EnvConfig = {
  adminUrl: string;
  anthropicApiKey: string;
  anthropicModel: string;
  apiPort: number;
  clientUrl: string;
  cloudinaryApiKey: string;
  cloudinaryApiSecret: string;
  cloudinaryCloudName: string;
  corsOrigins: string[];
  defaultStoreId: string | null;
  jwtSecret: string;
  mongodbUri: string;
  nodeEnv: NodeEnvironment;
  smtpFrom: string;
  smtpHost: string;
  smtpPassword: string;
  smtpPort: number | null;
  smtpUser: string;
  storefrontUrl: string;
};

type RequiredEnvKey =
  | "CLIENT_URL"
  | "JWT_SECRET"
  | "MONGODB_URI";

const isNodeEnvironment = (value: string): value is NodeEnvironment => {
  return nodeEnvironments.includes(value as NodeEnvironment);
};

const readRequiredEnv = (key: RequiredEnvKey) => {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
};

const readApiPort = () => {
  // Most hosting companies say in PORT where the API has to listen.
  const rawPort = process.env.API_PORT || process.env.PORT || "4000";
  const port = Number(rawPort);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("API_PORT must be a valid TCP port number");
  }

  return port;
};

const readNodeEnv = () => {
  const nodeEnv = process.env.NODE_ENV ?? "development";

  if (!isNodeEnvironment(nodeEnv)) {
    throw new Error("NODE_ENV must be one of: development, test, production");
  }

  return nodeEnv;
};

const readCorsOrigins = () => {
  const rawOrigins = process.env.CORS_ORIGIN ?? process.env.CLIENT_URL ?? "";
  const origins = rawOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return readNodeEnv() === "production" ? origins : withLocalShops(origins);
};

export const env: EnvConfig = {
  adminUrl: process.env.ADMIN_URL ?? "http://localhost:3001",
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? "",
  anthropicModel: process.env.ANTHROPIC_MODEL ?? "claude-haiku-4-5-20251001",
  apiPort: readApiPort(),
  clientUrl: readRequiredEnv("CLIENT_URL"),
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? "",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? "",
  corsOrigins: readCorsOrigins(),
  defaultStoreId: process.env.DEFAULT_STORE_ID ?? null,
  jwtSecret: readRequiredEnv("JWT_SECRET"),
  mongodbUri: readRequiredEnv("MONGODB_URI"),
  nodeEnv: readNodeEnv(),
  // An empty SMTP_FROM= line counts as not set. Most mail providers only accept the signed-in address anyway.
  smtpFrom: process.env.SMTP_FROM || (process.env.SMTP_USER?.includes("@") ? process.env.SMTP_USER : "ShopPilot CMS <no-reply@shoppilot.local>"),
  smtpHost: process.env.SMTP_HOST ?? "",
  smtpPassword: process.env.SMTP_PASSWORD ?? "",
  smtpPort: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : null,
  smtpUser: process.env.SMTP_USER ?? "",
  storefrontUrl: process.env.STOREFRONT_URL || readRequiredEnv("CLIENT_URL")
};
