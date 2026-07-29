import { AppError } from "../errors/index.js";
import {
  createFlag,
  getFlag,
  getHistory,
  listFlags,
  updateFlagRollout,
  updateFlagState,
  updateFlagTargeting,
} from "../db/client.js";

export class FlagsService {
  async createFlag(key: string, description: string, actor: string) {
    validateActor(actor);
    if (!isValidKey(key)) {
      throw new AppError(
        "Flag key is required and may contain letters, numbers, dots, dashes, and underscores",
        400,
        "invalid-flag-key",
      );
    }
    if (!description || typeof description !== "string") {
      throw new AppError(
        "Flag description is required",
        400,
        "invalid-description",
      );
    }

    try {
      return await createFlag(key, description, actor);
    } catch (error) {
      throw mapStoreError(error);
    }
  }

  async listFlags() {
    return await listFlags();
  }

  async getFlag(key: string) {
    const flag = await getFlag(key);
    if (!flag) {
      throw new AppError("Flag not found", 404, "flag-not-found");
    }
    return flag;
  }

  async updateState(
    key: string,
    environment: string,
    enabled: boolean,
    actor: string,
  ) {
    validateActor(actor);
    validateEnvironment(environment);
    if (typeof enabled !== "boolean") {
      throw new AppError("Enabled must be a boolean", 400, "invalid-enabled");
    }
    try {
      return await updateFlagState(key, environment, enabled, actor);
    } catch (error) {
      throw mapStoreError(error);
    }
  }

  async updateRollout(
    key: string,
    environment: string,
    rollout: number,
    actor: string,
  ) {
    validateActor(actor);
    validateEnvironment(environment);
    if (!Number.isFinite(rollout) || rollout < 0 || rollout > 100) {
      throw new AppError(
        "Rollout must be a number from 0 to 100",
        400,
        "invalid-rollout",
      );
    }
    try {
      return await updateFlagRollout(key, environment, rollout, actor);
    } catch (error) {
      throw mapStoreError(error);
    }
  }

  async updateTargeting(
    key: string,
    environment: string,
    userId: string,
    actor: string,
  ) {
    validateActor(actor);
    validateEnvironment(environment);
    validateUserId(userId);
    try {
      return await updateFlagTargeting(key, environment, userId, actor);
    } catch (error) {
      throw mapStoreError(error);
    }
  }

  async removeTargeting(
    key: string,
    environment: string,
    userId: string,
    actor: string,
  ) {
    validateActor(actor);
    validateEnvironment(environment);
    validateUserId(userId);
    try {
      const flag = await getFlag(key);
      if (!flag) throw new Error("flag-not-found");
      const current = flag.environments[environment];
      if (!current) throw new Error("environment-not-found");
      if (!current.targeting.includes(userId)) {
        return flag;
      }
      return await updateFlagTargeting(key, environment, userId, actor);
    } catch (error) {
      throw mapStoreError(error);
    }
  }

  async getHistory(key: string) {
    return await getHistory(key);
  }
}

function validateActor(actor: string) {
  if (!actor) {
    throw new AppError("Actor identity is required", 400, "missing-actor");
  }
}

function validateEnvironment(environment: string) {
  if (!environment || typeof environment !== "string") {
    throw new AppError("Environment is required", 400, "invalid-environment");
  }
}

function validateUserId(userId: string) {
  if (!userId || typeof userId !== "string") {
    throw new AppError("User ID is required", 400, "invalid-user-id");
  }
}

function isValidKey(key: string) {
  return typeof key === "string" && /^[A-Za-z0-9._-]+$/.test(key);
}

function mapStoreError(error: unknown): Error {
  if (error instanceof AppError) return error;
  if (error instanceof Error && error.message === "flag-exists") {
    return new AppError("Flag already exists", 409, "flag-exists");
  }
  if (error instanceof Error && error.message === "flag-not-found") {
    return new AppError("Flag not found", 404, "flag-not-found");
  }
  if (error instanceof Error && error.message === "environment-not-found") {
    return new AppError("Environment not found", 404, "environment-not-found");
  }
  return error instanceof Error ? error : new Error("Unexpected error");
}
