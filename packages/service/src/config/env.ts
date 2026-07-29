import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function loadEnvFile() {
  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../../../../.env",
    ),
  ];

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) {
      continue;
    }

    for (const line of fs.readFileSync(candidate, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }

      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex === -1) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      const value = trimmed.slice(separatorIndex + 1).trim();
      if (!process.env[key]) {
        process.env[key] = value.replace(/^['"]|['"]$/g, "");
      }
    }

    break;
  }
}

loadEnvFile();

const useDatabaseSetting = process.env.USE_DATABASE?.toLowerCase();

export const env = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? "127.0.0.1",
  environments: (process.env.ENVIRONMENTS ?? "staging,production")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
  storeFile: process.env.STORE_FILE ?? path.resolve(process.cwd(), "data/flags.json"),
  databaseUrl:
    process.env.DATABASE_URL ??
    "postgres://postgres:postgres@localhost:5432/feature_flags",
  useDatabase: useDatabaseSetting === "true",
};
