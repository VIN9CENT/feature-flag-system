import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetStoreForTests } from "../src/db/client";
import { isInRollout } from "../src/engine/hash";

const app = createApp();

describe("rollout", () => {
  beforeEach(async () => {
    await resetStoreForTests();
  });

  it("keeps rollout deterministic and independent across flags", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "new-checkout", description: "New checkout" });

    await request(app)
      .patch("/flags/new-checkout/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });

    await request(app)
      .patch("/flags/new-checkout/rollout")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", rollout: 50 });

    const first = await request(app)
      .get("/evaluate")
      .query({ flag: "new-checkout", user: "user-1", environment: "staging" });
    const second = await request(app)
      .get("/evaluate")
      .query({ flag: "new-checkout", user: "user-1", environment: "staging" });
    expect(first.body.enabled).toBe(second.body.enabled);

    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "another-rollout", description: "Another rollout" });

    await request(app)
      .patch("/flags/another-rollout/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });

    await request(app)
      .patch("/flags/another-rollout/rollout")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", rollout: 50 });

    const sameUserDifferentFlag = await request(app)
      .get("/evaluate")
      .query({
        flag: "another-rollout",
        user: "user-1",
        environment: "staging",
      });
    expect(sameUserDifferentFlag.body.enabled).not.toBe(first.body.enabled);
  });

  it("retains included users when rollout percentage increases", () => {
    const users = Array.from({ length: 1000 }, (_, index) => `user-${index}`);
    const at20 = users.filter((user) => isInRollout(user, "gradual", 20));
    const at30 = new Set(users.filter((user) => isInRollout(user, "gradual", 30)));

    expect(at20.length).toBeGreaterThan(0);
    expect(at20.every((user) => at30.has(user))).toBe(true);
  });

  it("approximates configured rollout percentage across a large population", () => {
    const users = Array.from({ length: 10000 }, (_, index) => `user-${index}`);
    const included = users.filter((user) => isInRollout(user, "distribution", 25));
    const percentage = (included.length / users.length) * 100;

    expect(percentage).toBeGreaterThan(22);
    expect(percentage).toBeLessThan(28);
  });

  it("does not use per-user storage for repeated decisions", () => {
    const decisions = Array.from({ length: 100 }, () =>
      isInRollout("stable-user", "stable-flag", 35),
    );

    expect(new Set(decisions)).toHaveLength(1);
  });
});
