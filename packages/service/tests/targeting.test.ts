import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetStoreForTests } from "../src/db/client";

const app = createApp();

describe("targeting", () => {
  beforeEach(async () => {
    await resetStoreForTests();
  });

  it("targets a user and lets off flags win over targeting", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "beta-customers", description: "Beta customers" });

    await request(app)
      .patch("/flags/beta-customers/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });

    await request(app)
      .post("/flags/beta-customers/targeting")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", userId: "user-42" });

    const targeted = await request(app)
      .get("/evaluate")
      .query({
        flag: "beta-customers",
        user: "user-42",
        environment: "staging",
      });
    expect(targeted.body.enabled).toBe(true);
    expect(targeted.body.reason).toBe("targeting");

    await request(app)
      .patch("/flags/beta-customers/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: false });

    const offResult = await request(app)
      .get("/evaluate")
      .query({
        flag: "beta-customers",
        user: "user-42",
        environment: "staging",
      });
    expect(offResult.body.enabled).toBe(false);
    expect(offResult.body.reason).toBe("environment-disabled");
  });

  it("lets targeted users override an excluding rollout", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "target-over-rollout", description: "Target beats rollout" });
    await request(app)
      .patch("/flags/target-over-rollout/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });
    await request(app)
      .patch("/flags/target-over-rollout/rollout")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", rollout: 0 });
    await request(app)
      .post("/flags/target-over-rollout/targeting")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", userId: "vip" });

    const result = await request(app)
      .get("/evaluate")
      .query({ flag: "target-over-rollout", user: "vip", environment: "staging" });
    expect(result.body.enabled).toBe(true);
    expect(result.body.reason).toBe("targeting");
  });

  it("removes targeted users through an explicit endpoint", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "remove-target", description: "Remove target" });
    await request(app)
      .patch("/flags/remove-target/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });
    await request(app)
      .patch("/flags/remove-target/rollout")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", rollout: 0 });
    await request(app)
      .post("/flags/remove-target/targeting")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", userId: "former-vip" });

    const removed = await request(app)
      .delete("/flags/remove-target/targeting/former-vip")
      .set("x-actor-id", "alice")
      .query({ environment: "staging" });
    expect(removed.status).toBe(200);
    expect(removed.body.flag.environments.staging.targeting).not.toContain("former-vip");

    const result = await request(app)
      .get("/evaluate")
      .query({ flag: "remove-target", user: "former-vip", environment: "staging" });
    expect(result.body.enabled).toBe(false);
  });

  it("keeps targeting isolated by environment", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "env-target", description: "Environment target" });
    await request(app)
      .patch("/flags/env-target/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });
    await request(app)
      .post("/flags/env-target/targeting")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", userId: "user-1" });

    const flag = await request(app).get("/flags/env-target");
    expect(flag.body.flag.environments.staging.targeting).toContain("user-1");
    expect(flag.body.flag.environments.production.targeting).not.toContain("user-1");
  });

  it("rejects empty targeted user IDs", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "bad-target", description: "Bad target" });

    const response = await request(app)
      .post("/flags/bad-target/targeting")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", userId: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("invalid-user-id");
  });
});
