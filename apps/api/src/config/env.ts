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
  apiPort: number;
  clientUrl: string;
  jwtSecret: string;
  mongodbUri: string;
  nodeEnv: NodeEnvironment;
};

type RequiredEnvKey = "MONGODB_URI" | "JWT_SECRET" | "CLIENT_URL";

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

export const env: EnvConfig = {
  apiPort: readApiPort(),
  clientUrl: readRequiredEnv("CLIENT_URL"),
  jwtSecret: readRequiredEnv("JWT_SECRET"),
  mongodbUri: readRequiredEnv("MONGODB_URI"),
  nodeEnv: readNodeEnv()
};
