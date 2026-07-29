import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";
import { resetStoreForTests } from "../src/db/client";

const app = createApp();

describe("evaluation", () => {
  beforeEach(async () => {
    await resetStoreForTests();
  });

  it("returns off for unknown flags and toggles globally", async () => {
    const missing = await request(app)
      .get("/evaluate")
      .query({ flag: "missing", user: "user-1" });
    expect(missing.status).toBe(200);
    expect(missing.body.enabled).toBe(false);
    expect(missing.body.reason).toBe("flag-not-found");

    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "beta", description: "Beta test" });

    const off = await request(app)
      .patch("/flags/beta/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: false });
    expect(off.status).toBe(200);

    const result = await request(app)
      .get("/evaluate")
      .query({ flag: "beta", user: "user-1", environment: "staging" });
    expect(result.body.enabled).toBe(false);
    expect(result.body.reason).toBe("environment-disabled");
  });

  it("returns on for everyone when enabled with no rollout", async () => {
    await request(app)
      .post("/flags")
      .set("x-actor-id", "alice")
      .send({ key: "plain-on", description: "Plain on" });

    await request(app)
      .patch("/flags/plain-on/state")
      .set("x-actor-id", "alice")
      .send({ environment: "staging", enabled: true });

    const result = await request(app)
      .get("/evaluate")
      .query({ flag: "plain-on", user: "user-1", environment: "staging" });

    expect(result.body.enabled).toBe(true);
    expect(result.body.reason).toBe("default-on");
  });
});
