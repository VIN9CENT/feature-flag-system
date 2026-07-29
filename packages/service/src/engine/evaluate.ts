import type {
  EnvironmentName,
  EvaluationResult,
  FlagDefinition,
} from "./types.js";
import { isInRollout } from "./hash.js";

export function evaluateFlag(
  flag: FlagDefinition | undefined,
  userId: string,
  environment: EnvironmentName,
): EvaluationResult {
  if (!flag) {
    return { flag: "", enabled: false, reason: "flag-not-found", environment };
  }

  const envConfig = flag.environments[environment];
  if (!envConfig) {
    return {
      flag: flag.key,
      enabled: false,
      reason: "environment-not-found",
      environment,
    };
  }

  if (!envConfig.enabled) {
    return {
      flag: flag.key,
      enabled: false,
      reason: "environment-disabled",
      environment,
    };
  }

  if (envConfig.targeting.includes(userId)) {
    return { flag: flag.key, enabled: true, reason: "targeting", environment };
  }

  if (envConfig.rollout !== undefined) {
    return {
      flag: flag.key,
      enabled: isInRollout(userId, flag.key, envConfig.rollout),
      reason:
        envConfig.rollout === 0
          ? "rollout-zero"
          : envConfig.rollout === 100
            ? "rollout-full"
            : "rollout",
      environment,
    };
  }

  return { flag: flag.key, enabled: true, reason: "default-on", environment };
}
