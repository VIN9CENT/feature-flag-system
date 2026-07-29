import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetStoreForTests } from "../src/db/client";

const app = createApp();

describe("environments", () => {
  beforeEach(async () => {
    await resetStoreForTests();
  });

  it("keeps configuration isolated per environment", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "env-flag", description: "Environment flag" });

    await request(app)
      .patch("/flags/env-flag/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });

    await request(app)
      .patch("/flags/env-flag/state")
      .set("x-actor-id", "alice")
      .send({ environment: "production", enabled: false });

    const staging = await request(app)
      .get("/evaluate")
      .query({ flag: "env-flag", user: "a", environment: "staging" });
    const production = await request(app)
      .get("/evaluate")
      .query({ flag: "env-flag", user: "a", environment: "production" });

    expect(staging.body.enabled).toBe(true);
    expect(production.body.enabled).toBe(false);
  });
});
