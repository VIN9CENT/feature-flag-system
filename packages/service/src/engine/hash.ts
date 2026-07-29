import { createHash } from "node:crypto";

export function computeRolloutBucket(userId: string, flagKey: string): number {
  const digest = createHash("sha256")
    .update(`${userId}:${flagKey}`)
    .digest("hex");
  return Number.parseInt(digest.slice(0, 8), 16) / 0xffffffff;
}

export function isInRollout(
  userId: string,
  flagKey: string,
  rollout: number,
): boolean {
  if (rollout <= 0) return false;
  if (rollout >= 100) return true;
  return computeRolloutBucket(userId, flagKey) * 100 <= rollout;
}
