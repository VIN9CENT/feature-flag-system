import { Client } from "pg";
import { env } from "../config/env.js";

let client: Client | null = null;

export async function connectDatabase() {
  if (!env.useDatabase) {
    return null;
  }

  if (client) {
    return client;
  }

  try {
    const pgClient = new Client({ connectionString: env.databaseUrl });
    await pgClient.connect();
    client = pgClient;
    await pgClient.query(`
      CREATE TABLE IF NOT EXISTS flags (
        key TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        created_by TEXT NOT NULL,
        environments JSONB NOT NULL
      );
    `);
    await pgClient.query(`
      CREATE TABLE IF NOT EXISTS flag_history (
        id SERIAL PRIMARY KEY,
        flag_key TEXT NOT NULL,
        actor TEXT NOT NULL,
        environment TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        change TEXT NOT NULL,
        before JSONB,
        after JSONB
      );
    `);
    return pgClient;
  } catch {
    client = null;
    return null;
  }
}

export async function disconnectDatabase() {
  if (client) {
    await client.end();
    client = null;
  }
}
