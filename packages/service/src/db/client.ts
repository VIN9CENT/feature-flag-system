import { env } from "../config/env.js";
import fs from "node:fs/promises";
import path from "node:path";
import type { FlagDefinition, HistoryEntry } from "../engine/types.js";
import { connectDatabase } from "./postgres.js";

let store: Record<string, FlagDefinition> = {};
let history: Record<string, HistoryEntry[]> = {};

function normalizeFlag(flag: FlagDefinition): FlagDefinition {
  return {
    ...flag,
    environments: Object.fromEntries(
      Object.entries(flag.environments ?? {}).map(([name, config]) => [
        name,
        { ...config, targeting: config.targeting ?? [] },
      ]),
    ),
  };
}

async function loadStore() {
  if (!env.useDatabase) {
    try {
      const raw = await fs.readFile(env.storeFile, "utf8");
      const parsed = JSON.parse(raw);
      store = Object.fromEntries(
        Object.entries(parsed.flags ?? {}).map(([key, flag]) => [
          key,
          normalizeFlag(flag as FlagDefinition),
        ]),
      );
      history = parsed.history ?? {};
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
      store = {};
      history = {};
    }
    return;
  }

  const db = await connectDatabase();
  if (!db) {
    store = {};
    history = {};
    return;
  }

  const { rows } = await db.query(
    "SELECT key, description, created_by, environments FROM flags ORDER BY key ASC",
  );
  store = Object.fromEntries(
    rows.map((row: any) => [
      row.key,
      normalizeFlag({
        key: row.key,
        description: row.description,
        createdBy: row.created_by,
        environments: row.environments,
      }),
    ]),
  );

  const historyRows = await db.query(
    "SELECT flag_key, actor, environment, timestamp, change, before, after FROM flag_history ORDER BY id ASC",
  );
  history = Object.fromEntries(
    historyRows.rows.map((row: any) => [row.flag_key, []]),
  );
  for (const row of historyRows.rows) {
    history[row.flag_key] = [
      ...(history[row.flag_key] ?? []),
      {
        id: `${row.flag_key}-${(history[row.flag_key] ?? []).length + 1}`,
        flagKey: row.flag_key,
        actor: row.actor,
        environment: row.environment,
        timestamp: row.timestamp,
        change: row.change,
        before: row.before,
        after: row.after,
      },
    ];
  }
}

await loadStore();

export async function resetStoreForTests() {
  if (env.useDatabase) {
    const db = await connectDatabase();
    if (db) {
      await db.query("DELETE FROM flag_history");
      await db.query("DELETE FROM flags");
    }
  }

  store = {};
  history = {};
  if (!env.useDatabase) {
    await persistStore();
  }
}

export async function listFlags(): Promise<FlagDefinition[]> {
  return Object.values(store);
}

export async function getFlag(
  key: string,
): Promise<FlagDefinition | undefined> {
  return store[key];
}

export async function createFlag(
  key: string,
  description: string,
  actor: string,
): Promise<FlagDefinition> {
  if (store[key]) {
    throw new Error("flag-exists");
  }

  const environments = Object.fromEntries(
    env.environments.map((name) => [name, { enabled: false, targeting: [] }]),
  );
  const flag: FlagDefinition = {
    key,
    description,
    createdBy: actor,
    environments,
  };
  store[key] = flag;
  await appendHistory(key, actor, "create", undefined, flag);
  await persistStore();
  return flag;
}

export async function updateFlagState(
  key: string,
  environment: string,
  enabled: boolean,
  actor: string,
): Promise<FlagDefinition> {
  const flag = await getFlag(key);
  if (!flag) throw new Error("flag-not-found");
  const previous = flag.environments[environment];
  if (!previous) throw new Error("environment-not-found");
  flag.environments[environment] = { ...previous, enabled };
  await appendHistory(
    key,
    actor,
    "state",
    previous,
    flag.environments[environment],
    environment,
  );
  await persistStore();
  return flag;
}

export async function updateFlagRollout(
  key: string,
  environment: string,
  rollout: number,
  actor: string,
): Promise<FlagDefinition> {
  const flag = await getFlag(key);
  if (!flag) throw new Error("flag-not-found");
  const previous = flag.environments[environment];
  if (!previous) throw new Error("environment-not-found");
  flag.environments[environment] = { ...previous, rollout };
  await appendHistory(
    key,
    actor,
    "rollout",
    previous,
    flag.environments[environment],
    environment,
  );
  await persistStore();
  return flag;
}

export async function updateFlagTargeting(
  key: string,
  environment: string,
  userId: string,
  actor: string,
): Promise<FlagDefinition> {
  const flag = await getFlag(key);
  if (!flag) throw new Error("flag-not-found");
  const previous = flag.environments[environment];
  if (!previous) throw new Error("environment-not-found");
  const targeting = previous.targeting.includes(userId)
    ? previous.targeting.filter((entry) => entry !== userId)
    : [...previous.targeting, userId];
  flag.environments[environment] = { ...previous, targeting };
  await appendHistory(
    key,
    actor,
    "targeting",
    previous,
    flag.environments[environment],
    environment,
  );
  await persistStore();
  return flag;
}

async function appendHistory(
  key: string,
  actor: string,
  change: string,
  before: unknown,
  after: unknown,
  environment = "staging",
) {
  const entry = {
    id: `${key}-${(history[key] ?? []).length + 1}`,
    flagKey: key,
    actor,
    environment,
    timestamp: new Date().toISOString(),
    change,
    before,
    after,
  };
  history[key] = [...(history[key] ?? []), entry];

  if (env.useDatabase) {
    const db = await connectDatabase();
    if (db) {
      await db.query(
        "INSERT INTO flag_history (flag_key, actor, environment, timestamp, change, before, after) VALUES ($1, $2, $3, $4, $5, $6, $7)",
        [
          key,
          actor,
          environment,
          entry.timestamp,
          change,
          JSON.stringify(before),
          JSON.stringify(after),
        ],
      );
    }
  }
}

async function persistStore() {
  if (!env.useDatabase) {
    await fs.mkdir(path.dirname(env.storeFile), { recursive: true });
    await fs.writeFile(
      env.storeFile,
      JSON.stringify({ flags: store, history }, null, 2),
      "utf8",
    );
    return;
  }

  const db = await connectDatabase();
  if (!db) {
    return;
  }

  for (const flag of Object.values(store)) {
    await db.query(
      "INSERT INTO flags (key, description, created_by, environments) VALUES ($1, $2, $3, $4) ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description, created_by = EXCLUDED.created_by, environments = EXCLUDED.environments",
      [
        flag.key,
        flag.description,
        flag.createdBy,
        JSON.stringify(flag.environments),
      ],
    );
  }
}

export async function getHistory(key: string): Promise<HistoryEntry[]> {
  return history[key] ?? [];
}
