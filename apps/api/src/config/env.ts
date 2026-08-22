import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const envFilePath = resolve(dirname(fileURLToPath(import.meta.url)), "../../.env");

config({
  path: envFilePath
});

const nodeEnvironments = ["development", "test", "production"] as const;

type NodeEnvironment = (typeof nodeEnvironments)[number];

type EnvConfig = {
  adminUrl: string;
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
  const rawPort = process.env.API_PORT ?? "4000";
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
  return rawOrigins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env: EnvConfig = {
  adminUrl: process.env.ADMIN_URL ?? "http://localhost:3001",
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
  smtpFrom: process.env.SMTP_FROM ?? "ShopPilot CMS <no-reply@shoppilot.local>",
  smtpHost: process.env.SMTP_HOST ?? "",
  smtpPassword: process.env.SMTP_PASSWORD ?? "",
  smtpPort: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : null,
  smtpUser: process.env.SMTP_USER ?? ""
};
